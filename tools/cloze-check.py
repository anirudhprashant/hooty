#!/usr/bin/env python3
"""Does the sentence on a "finish the sentence" card read like a sentence?

The extractor cut glossary quotes at the term, so a cloze card could print half a sentence, a bare matra
standing as its own word ("____ ी को बल"), or a bare consonant where की belongs ("पेटी ____ क ओर से").
hindi-scan.py could not see any of it: a lone matra is not a "word shape", and न/क/व are treated as real
words there. This measures the card itself, which is what a child reads.

  python3 tools/cloze-check.py            # every pack in public/content/packs
  python3 tools/cloze-check.py --live     # the packs hooty.org serves
  python3 tools/cloze-check.py --self-test  # prove each rule still fires
Exit 1 on any hit, so text-gate / the publish check can use it.
"""
import glob, json, os, re, sys, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MARK_ONLY = re.compile('^[\\u0900-\\u0903\\u093A-\\u094F\\u0951-\\u0957\\u0962\\u0963\\u200c\\u200d]+$')
# a bare consonant standing as a word, before an independent vowel or a particle: only "की" fits there
CUT_LETTER = re.compile('(?<![\\u0900-\\u097F\\u200c\\u200d])(?![नव])[\\u0915-\\u0939\\u0958-\\u095F]'
                        '(?![\\u0900-\\u097F\\u200c\\u200d]) (?:[\\u0905-\\u0914]|भी|को|से|में|पर|का|की|के|ने|तो|ही|और|या)')
WORD = re.compile('[\\u0900-\\u097F\\u200c\\u200d]+')
END_OK = ('.', '!', '?', '\\u0964', '\\u0965')
FINITE = re.compile('(है|हैं|था|थी|थे|गा|गी|गे|या|यी|ये|ता|ती|ते|रहा|रही|रहे|चला|चली|चले|सकते|देते|लेते|जानते|कहते|लगाया)$')
CUT_AFTER = set('''a an the and or but of to in on at with from for by as than that which who whom whose when where
while if because his her its their our my your would had has have was were is are will can could should must may
might do does did there then so'''.split())


def shapes(text):
    """Which damage shapes this string carries."""
    out = set()
    for m in WORD.finditer(text or ''):
        if MARK_ONLY.match(m.group(0)):
            out.add('orphan-mark')
    if CUT_LETTER.search(text or ''):
        out.add('cut-letter')
    return out


def tail_shape(after):
    """A sentence that stops mid-clause."""
    t = re.sub(r'\s+', ' ', after or '').strip()
    if not t:
        return 'empty-tail'
    if re.search('[,\\u2013\\u2014-]$', t):
        return 'cut-tail'
    if WORD.search(t) and not re.search('[.!?\\u0964\\u0965]$', t):
        last = t.split()[-1]
        if not FINITE.search(last):
            return 'cut-tail-hi'
    words = re.findall('[A-Za-z]+', t)
    if words and words[-1].lower() in CUT_AFTER and not re.search('[.!?]$', t):
        return 'cut-tail'
    return None


def scan_pack(data, label):
    rows = []
    for unit in data.get('units', []):
        for chapter in unit.get('chapters', []):
            for lesson in chapter.get('lessons', []):
                hits = []
                for act in lesson.get('activities', []):
                    if act.get('widget') != 'clozeline':
                        continue
                    for i, item in enumerate((act.get('params') or {}).get('items', [])):
                        found = shapes(item.get('before', '')) | shapes(item.get('after', ''))
                        tail = tail_shape(item.get('after', ''))
                        if tail:
                            found.add(tail)
                        if found:
                            hits.append({'item': i, 'shapes': sorted(found),
                                         'text': f"{item.get('before', '')} ____ {item.get('after', '')}"[:200]})
                if hits:
                    rows.append({'book': label, 'lesson': lesson.get('id'), 'hits': hits})
    return rows


def self_test():
    """One positive per rule, and the real Hindi/English lines that are NOT damage."""
    bad = ['चूँकि पेटी ____ क ओर से लाई गई है', 'राजा ने उसी समय अपने ____ ी को बल',
           'आसमान भी नीला था और ____ र भी।', 'ड्रॉपर की सहायता से रंग की ____ ों को']
    cases = [(s, True) for s in bad] + [
        ('मंत्री तुरंत ____ के बाहर चला गया', False),
        ('लाल, ____ और नीला!', False),
        ('ऐसे रूपों को ____ या परसर्ग कहते हैं।', False),
        ('तब बस तीन ही ____ थे।', False),
        ('He grows ____ in his', True),                # dangling tail
        ('You are an ____ boy,” he praised him.', False),
        ('A lizard ____ between the lines.', False),
    ]
    ok = 0
    for text, should in cases:
        if ' ____ ' in text:
            before, after = text.split(' ____ ', 1)
        else:
            before, after = text, ''
        got = bool(shapes(before) | shapes(after) | {tail_shape(after)} - {None})
        if got == should:
            ok += 1
        else:
            print(f'SELF-TEST FAIL: {text!r} expected {should} got {got}')
    print(f'self-test {ok}/{len(cases)}')
    return ok == len(cases)


def main():
    args = sys.argv[1:]
    if '--self-test' in args:
        sys.exit(0 if self_test() else 1)
    rows, total = [], 0
    if '--live' in args:
        # hooty.org 403s urllib's default agent on the index as well as on the packs, which left this
        # gate blind on live (defect #247). One UA for both halves of the fetch.
        def fetch(url):
            return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})))
        index = fetch('https://hooty.org/content/index.json')
        books = [p['id'] for p in index.get('packs', [])]
        for b in books:
            rows += scan_pack(fetch(f'https://hooty.org/content/packs/{b}/pack.json'), b)
    else:
        for f in sorted(glob.glob(f'{ROOT}/public/content/packs/*/pack.json')):
            rows += scan_pack(json.load(open(f, encoding='utf-8')), os.path.basename(os.path.dirname(f)))
    for r in rows:
        for h in r['hits']:
            total += 1
            print(f"{r['book']} {r['lesson']} item {h['item']}: {', '.join(h['shapes'])} | {h['text']}")
    print(f'\n{total} broken cloze items in {len(rows)} lessons')
    sys.exit(1 if total else 0)


if __name__ == '__main__':
    main()
