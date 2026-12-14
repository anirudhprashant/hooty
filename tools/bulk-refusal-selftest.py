#!/usr/bin/env python3
"""Prove the bulk-explanations refusal guard without spending a model call.

Four scenarios, one per path the guard added on 14 Dec:
  A a reply whose ids all match nothing -> one retry, every question cached not-in-reply
  B a good reply                        -> fixes written, nothing cached
  C an empty items list                 -> no retry, every question cached model-declined
  D a partial reply                     -> the answered question written, the omitted one cached

Exit 0 on PASS, 1 with the failing scenario otherwise. Run from anywhere:
  python3 tools/bulk-refusal-selftest.py
"""
import importlib.util
import json
import os
import pathlib
import shutil
import sys
import tempfile

LANE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = ('Water turns to steam when it boils. Steam takes more space than water, so it pushes its way out. '
        'Ice is lighter than water for the same volume, so it floats on the top.')
QUESTIONS = [
    {'id': 'fake-ch1-l1-a1', 'prompt': 'Why does ice float on water?',
     'options': ['It is lighter than water', 'It is cold', 'It is hard', 'It is white'],
     'answer': 0, 'explanation': 'Ice floats on water.'},
    {'id': 'fake-ch1-l1-a2', 'prompt': 'Why does the lid lift when water boils?',
     'options': ['Steam takes more space than water', 'The pot is hot', 'The lid is light', 'The fire is big'],
     'answer': 0, 'explanation': 'The lid lifts.'},
]
BATCH = {'lesson': 'fake-ch1-l1', 'title': 'Water', 'page': PAGE, 'questions': QUESTIONS}
PACK = {'title': 'Fake Book', 'grade': '6', 'language': 'en'}
GOOD = {'items': [
    {'id': 'fake-ch1-l1-a1',
     'explanation': 'Ice floats because it is lighter than the same volume of water. This is because its '
                    'particles spread further apart than the particles of water.'},
    {'id': 'fake-ch1-l1-a2',
     'explanation': 'Steam lifts the lid because it takes more space than the water it came from. This is '
                    'because the water turns into steam when it boils.'},
]}


def main():
    spec = importlib.util.spec_from_file_location('bulk', f'{LANE}/tools/bulk-explanations.py')
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)

    tmp = pathlib.Path(tempfile.mkdtemp(prefix='bulk-refusal-selftest-'))
    (tmp / 'work/qa/question-fixes/fake').mkdir(parents=True)
    mod.ROOT = str(tmp)
    mod.collect = lambda *a, **k: (PACK, [BATCH])

    def run(name, replies, second_read=False):
        calls = []

        def fake_ask(prompt, tries=4):
            calls.append(prompt)
            return replies[min(len(calls) - 1, len(replies) - 1)]

        mod.ask = fake_ask
        mod.VERIFY = second_read  # the bulk tool's own second-read gate, unrelated to TLS
        cache = tmp / 'work/qa/bulk-refused-fake.json'
        if cache.exists():
            cache.unlink()
        result = mod.run_book('fake', 1, None, False, False)
        cached = json.load(open(cache)) if cache.exists() else {'ids': {}}
        return result, cached, len(calls)

    def check(name, cond, detail):
        if not cond:
            print(f'FAIL {name}: {detail}')
            shutil.rmtree(tmp, ignore_errors=True)
            sys.exit(1)
        print(f'ok   {name}')

    bad = {'items': [{'id': 'zzz-1', 'explanation': 'x'}, {'id': 'zzz-2', 'explanation': 'y'}]}
    r, c, n = run('A', [bad, bad])
    check('A all-ids-unmatched', n == 2 and r['written'] == 0 and len(c['ids']) == 2
          and all(v['why'] == 'not-in-reply' for v in c['ids'].values()), (n, r, c))

    r, c, n = run('C', [{'items': []}])
    check('C model-declined', n == 1 and all(v['why'] == 'model-declined' for v in c['ids'].values()),
          (n, r, c))

    r, c, n = run('D', [{'items': [GOOD['items'][0]]}])
    check('D partial', n == 1 and r['written'] == 1 and list(c['ids'].values())[0]['why'] == 'not-in-reply',
          (n, r, c))

    r, c, n = run('B', [GOOD])
    check('B good reply', n == 1 and r['written'] == 2 and len(c['ids']) == 0, (n, r, c))

    shutil.rmtree(tmp, ignore_errors=True)
    print('PASS')


if __name__ == '__main__':
    main()
