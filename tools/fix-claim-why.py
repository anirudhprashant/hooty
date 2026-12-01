#!/usr/bin/env python3
"""Rewrite the correct-option 'why' line on claim-rejection cards (#175, rest of the family).

Each card asks a child to find the flaw in someone's claim, then answered
"This is right because ..." under a "Not quite" title, so the sheet told the child
the claim was right. Each line below names what it is rejecting instead.

Source of truth: work/<book>/chNN/deep.json -> questions[].why[answer].
Cards are located by their exact prompt as published in the pack, never guessed.
"""
import glob
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

FIX = {
 'science-ch4-l4-d4': 'The claim is wrong because iron alone does not make a magnet: pins or iron filings stick to the needle only after it has been turned into one.',
 'science-ch12-l6-d3': 'The planet is an exoplanet because it revolves around another star, not around our Sun.',
 'english-g5-ch8-l4-d3': 'Water is important, but no price can match its value.',
 'mathematics-g2-ch11-l4-d3': 'The claim is wrong because beating one game does not beat every game.',
 'mathematics-g3-ch1-l5-d2': 'The claim is wrong because different looks do not prove a common property.',
 'mathematics-g3-ch6-l6-d3': 'The claim is wrong because both numbers have two hundreds, and 9 ones are less than 9 tens.',
 'mathematics-g3-ch6-l6-d5': 'The claim is wrong because three hundreds are more than two hundreds.',
 'mathematics-g3-ch7-l1-d3': 'The claim is wrong because each Rakhi uses four beads, so ten Rakhis need forty beads.',
 'mathematics-g3-ch7-l4-d4': 'The claim is wrong because every jump adds three, not two.',
 'mathematics-g3-ch13-l1-d3': 'The claim is wrong because the children made July and wrote its Thursday dates.',
 'mathematics-g4-ch14-l2-d3': 'The claim is wrong because Arts and World Around Us both have seven children, so equal counts are allowed.',
 'mathematics-g5-ch7-l6-d2': 'The claim is wrong because the groups include cubes with fewer than three red faces.',
 'mathematics-g6-ch1-l3-d1': 'The claim is wrong because 36 counters can make both a triangle and a square.',
 'mathematics-g6-ch1-l4-d3': 'The claim is wrong because the pattern of adding odd numbers continues forever.',
 'mathematics-g6-ch9-l1-d3': 'The claim is wrong because symmetry depends on repeating parts, not on attractive colours.',
 'mathematics-g7-ch12-l5-d3': 'The claim is wrong because the same number returns with its digits cycled.',
 'mathematics-g7-ch12-l5-d4': 'The claim is wrong because dividing 128 by 0.4 gives 320, which is greater than the dividend 128.',
 'science-g7-ch3-l5-d4': 'The claim is wrong because the arrows show light and the triangle shows current.',
 'science-g8-ch7-l1-d2': 'The claim is wrong because the test compares whole chalk with ground chalk: both remain chalk, so grinding makes no new particles.',
 'science-g8-ch11-l2-d2': 'The claim is checked by watching the Moon shape over several nights, not by asking someone or moving a lamp.',
 'science-g8-ch13-l5-d3': 'The claim is wrong because asexual young are exact copies of their one parent.',
 'science-g9-ch2-l4-d5': 'The claim is wrong because ATP stores energy, while chromosomes carry inherited information.',
 'science-g9-ch3-l5-d4': 'The claim is wrong because cardiac muscle is found only in the heart, not in digestion.',
 'science-g9-ch11-l1-d5': 'The claim is wrong because a potato piece grows into a plant without making a seed.',
 'social-science-g8-ch2-l2-d6': 'The Lodis established the last Sultanate dynasty after Timur withdrew from Delhi.',
 'the-world-around-us-g3-ch3-l3-d3': 'The claim misses the grass and new leaves, because spring brings more than flowers.',
 'the-world-around-us-g3-ch3-l5-d2': 'It could be Mount Everest, because Everest is about 8,848 metres high.',
 'the-world-around-us-g3-ch3-l6-d3': 'The claim is incomplete because people also sing and dance together during Sarhul.',
 'the-world-around-us-g3-ch6-l3-d2': 'The claim is incomplete because animals also help plants grow and spread.',
 'the-world-around-us-g3-ch8-l3-d1': 'The claim is wrong because friends may find different foods when travelling.',
 'the-world-around-us-g3-ch10-l1-d5': 'The claim is wrong because steel, brass and bronze are alloys, each a mixture of metals.',
 'the-world-around-us-g3-ch11-l3-d2': 'The claim is checked by comparing shaped mud with a brick made from that mud, because baking is what hardens it.',
 'the-world-around-us-g4-ch2-l2-d5': 'The claim is too broad because a letter reply, such as Dada ji\u2019s, could take several weeks.',
 'the-world-around-us-g4-ch6-l2-d1': 'The claim is incomplete because nature, people and animals all help grain reach our plate.',
 'the-world-around-us-g4-ch6-l2-d2': 'The claim is wrong because the journey needs farmers, sellers, animals and nature.',
}

OLD = 'This is right because'


def split_id(card_id):
    parts = card_id.split('-')
    for i, p in enumerate(parts):
        if p.startswith('ch') and p[2:].isdigit():
            return '-'.join(parts[:i]), p[2:]
    raise ValueError(card_id)


def pack_prompts():
    """card id -> prompt, straight from the published pack."""
    out = {}
    for p in glob.glob(os.path.join(ROOT, 'public/content/packs/*/pack.json')):
        d = json.load(open(p))

        def walk(o):
            if isinstance(o, dict):
                if isinstance(o.get('prompt'), str) and o.get('id'):
                    yield o
                for v in o.values():
                    yield from walk(v)
            elif isinstance(o, list):
                for v in o:
                    yield from walk(v)

        for st in walk(d):
            out[st['id']] = st['prompt']
    return out


def main():
    prompts = pack_prompts()
    changed, missed = [], []
    for card_id, new in FIX.items():
        book, chnum = split_id(card_id)
        prompt = prompts.get(card_id)
        files = [f for f in glob.glob(os.path.join(ROOT, 'work', book, 'ch*', 'deep.json'))
                 if os.path.basename(os.path.dirname(f))[2:].lstrip('0') == chnum.lstrip('0')]
        hit = False
        for f in files:
            data = json.load(open(f))
            for chkey, chapter in data.items():
                for q in chapter.get('questions', []):
                    if q.get('prompt') != prompt:
                        continue
                    why = q.get('why') or []
                    ans = q.get('answer', 0)
                    if not (0 <= ans < len(why)) or not str(why[ans]).startswith(OLD):
                        continue
                    before = why[ans]
                    why[ans] = new
                    json.dump(data, open(f, 'w'), indent=1, ensure_ascii=False)
                    changed.append((card_id, f, before, new))
                    hit = True
                    break
                if hit:
                    break
            if hit:
                break
        if not hit:
            missed.append(card_id)
    for c, f, b, n in changed:
        print(f'fixed {c}  ({os.path.relpath(f, ROOT)})')
        print(f'   was: {b}')
        print(f'   now: {n}')
    if missed:
        print('\nNOT FOUND:')
        for m in missed:
            print(' ', m)
    print(f'\n{len(changed)}/{len(FIX)} rewritten')
    return 0 if len(changed) == len(FIX) else 1


if __name__ == '__main__':
    sys.exit(main())
