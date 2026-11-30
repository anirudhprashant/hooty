#!/usr/bin/env python3
"""Concept cards that promise a drawing the lesson does not have.

A concept card is read aloud by Hooty and nothing else: there is no page under it. So a card that says
"look at the picture", "read the words below", "complete the table" or "look at the garden picture" sends a
child looking for something the app never drew (#102). 47 concept bodies carried that shape; the wording is
now carried by the card itself.

Two tiers, because not every sentence that names a picture is a promise:
  strict  - an imperative pointing at a drawing (look at the picture / read the words below / complete the
            table ...). This is a defect, and --check exits 1 while any is left.
  loose   - any sentence with a look/see/read verb and a picture/table word. Narration lands here ("her mother
            looked at the table"), so it is printed for a human to read, never failed on.

Usage:
  python3 tools/concept-refs.py                # strict list + loose count
  python3 tools/concept-refs.py --check        # exit 1 if a strict card is left
  python3 tools/concept-refs.py --loose        # print the loose ones too
  python3 tools/concept-refs.py --book english-g2
"""
import json
import argparse
import glob
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# An imperative pointing at a drawing. "in the picture" alone is not enough: a card may teach what a
# picture sentence *is* ("names who is in the picture") without promising a drawing, so the instruction
# verb has to sit in the same sentence as the phrase.
# The verb list missed "Search for the people and objects in the street picture" (english-g3-ch10-l1,
# 30 Nov): the card promised the same missing drawing as its sibling and the gate read it as clean.
STRICT = re.compile(
    r'(look at (?:the|each|these|those|this|that|a)? ?(?:\w+ ){0,2}(picture|pictures|image|images|photo|photographs?|diagram|chart|table|column|drawing|scene)'
    r'|read the words below|see in the picture|complete the table and blanks|fill in the table with'
    r'|\b(?:look at|observe|study|see|count|read|complete|fill in|find|search|hunt|spot|notice|look for|point at|mark|circle|tick|identify)\b[^.]*\bin the (?:\w+ )?(?:picture|pictures|image|images|photo|photographs?|diagram|chart|table|drawing|scene)\b'
    r'|\bfind\b[^.]*\bfrom the (?:picture|pictures|image|images|diagram|table|figure)\b)',
    re.I)
LOOSE = re.compile(
    r'\b(look at|look closely|see|observe|study|complete|count|read|find|fill in)\b[^.]*'
    r'\b(picture|pictures|image|images|photo|photographs?|diagram|diagrams|poster|table|tables|chart|charts|column|columns|figure|figures)\b',
    re.I)


def lesson_has_media(lesson):
    if lesson.get('scene') or lesson.get('media'):
        return True
    return any(a.get('media') or a.get('image') or a.get('scene') for a in lesson.get('activities', []))


def walk(node, book, out):
    if isinstance(node, dict):
        if 'activities' in node and 'id' in node:
            media = lesson_has_media(node)
            for a in node['activities']:
                if a.get('type') != 'concept':
                    continue
                if media:
                    continue
                # #102 survived the body rewrite because the instruction had moved into the key
                # points, which this gate did not read. A key point is on the same Remember page
                # as the body, so it promises a drawing the same way.
                pieces = [('body', a.get('body') or '')]
                pieces += [('keyPoints', kp) for kp in (a.get('keyPoints') or [])]
                hit = None
                for where, text in pieces:
                    m = STRICT.search(text)
                    if m:
                        hit = ('strict', book, node['id'], a['id'] + '/' + where, m.group(0), text)
                        break
                if hit:
                    out.append(hit)
                    continue
                for where, text in pieces:
                    m = LOOSE.search(text)
                    if m:
                        out.append(('loose', book, node['id'], a['id'] + '/' + where, m.group(0), text))
                        break
        for v in node.values():
            walk(v, book, out)
    elif isinstance(node, list):
        for v in node:
            walk(v, book, out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true', help='exit 1 while a strict card is left')
    ap.add_argument('--loose', action='store_true', help='print the loose (human review) list')
    ap.add_argument('--book', help='one book id')
    args = ap.parse_args()

    out = []
    pattern = os.path.join(ROOT, 'public/content/packs', '*' if not args.book else args.book, 'pack.json')
    for path in sorted(glob.glob(pattern)):
        book = os.path.basename(os.path.dirname(path))
        walk(json.load(open(path, encoding='utf-8')), book, out)

    strict = [r for r in out if r[0] == 'strict']
    loose = [r for r in out if r[0] == 'loose']
    for r in strict:
        print(f'STRICT {r[1]:20} {r[3]:26} "{r[4]}"  {r[5][:90]}')
    if args.loose:
        for r in loose:
            print(f'loose  {r[1]:20} {r[3]:26} "{r[4]}"')
    print(f'\nstrict: {len(strict)} concept card(s) promise a drawing the lesson does not have')
    print(f'loose:  {len(loose)} concept card(s) mention a drawing in prose (read, do not fail)')
    if args.check and strict:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
