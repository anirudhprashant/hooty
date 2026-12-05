#!/usr/bin/env python3
"""Corpus talk in feedback: "The text says the bird nests on the tree" is what an author writes when
the child has already met the bird. Defect #254: the child is told about a text they were never shown
as an object, so the line should state the fact.

Rewrites the mechanical forms — "The text says …", "Yes/No, the text says …", "The text says, …",
"because the text says …" — in the chapter sources that feed a pack, then prints every mention of
"the text" that is left so the few needing a human wording are visible instead of silently counted.

  python3 tools/text-talk.py english-g1          # rewrite that book's sources, print what is left
  python3 tools/text-talk.py --check english-g1  # read-only: exit 1 if "the text says" survives
  python3 tools/text-talk.py --self-test
"""
import glob
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
WORK = f'{ROOT}/work'
PACKS = f'{ROOT}/public/content/packs'


def _upper_first(s):
    for i, c in enumerate(s):
        if c.isalpha():
            return s[:i] + c.upper() + s[i + 1:]
    return s


# The same corpus voice in teaching prose: "In this text, you learn parts of the body from a song"
# (verify 6 Dec 03:00, finding 2). A child has never been shown a "text" as an object, so the card
# speaks about the thing itself — the song, the story, the steps — or says the fact and lets it stand.
START = r'(["“]|[.!?]\s)'
PHRASES = [
    # sentence-initial openers: "In this text, you learn" -> "You learn"
    (START + r'In this text,? ([a-z])', lambda m: m.group(1) + m.group(2).upper()),
    # "This text helps you speak clearly" -> "You speak clearly" (infinitive after help you)
    (START + r'This text helps you (\w)', lambda m: m.group(1) + 'You ' + m.group(2)),
    (START + r'This text gives (?:you|us) ', lambda m: m.group(1) + 'You learn '),
    (START + r'This text ', lambda m: m.group(1) + 'It '),
    # mid-sentence "in this text" that only names the container
    (r' in this text,? ', ' '),
    (r'\s+in this text\.', '.'),
    (r'\s+in this text!', '!'),
    (r'\s+in this text\?', '?'),
    (r' in this text (?=(?:is|are|end|ends|has|have|comes|come|begins|begin|includes|include|appears|appear|means|works|work)\b)',
     ' '),
    (r'this text sentence', 'this sentence'),
    (r' for this text', ''),
    (r"this text(?:'|’)?s", 'its'),
]


def clean_this(raw):
    for pat, rep in PHRASES:
        raw = re.sub(pat, rep, raw)
    # the sentence-initial opener leaves "In this text you will meet ..." (no comma)
    raw = re.sub(r'(["“]|[.!?]\s)In this text ([a-z])', lambda m: m.group(1) + m.group(2).upper(), raw)
    raw = re.sub(r'In this text,? ', '', raw)
    return raw


def clean_text(raw):
    # Yes/No first: "Yes, the text says …" must not be hit by the sentence-initial rule.
    raw = re.sub(r'"(\s*)(Yes|No), the text says ', lambda m: '"' + m.group(1) + m.group(2) + ', ', raw)
    raw = re.sub(r'"(\s*)The text says, ', lambda m: '"' + m.group(1), raw)
    raw = re.sub(r'"(\s*)The text says ([\s\S])',
                 lambda m: '"' + m.group(1) + _upper_first(m.group(2)), raw)
    raw = re.sub(r'(because|since) the text says ', lambda m: m.group(1) + ' ', raw)
    return clean_this(raw)


DEFECT = re.compile(r'this text', re.I)


def sources(book):
    for ch in sorted(glob.glob(f'{WORK}/{book}/ch*')):
        for pat in ('ship/*.json', 'deep.json', 'explore.json', 'facts.json'):
            yield from sorted(glob.glob(f'{ch}/{pat}'))


def fix(book):
    changed = 0
    for path in sources(book):
        raw = open(path, encoding='utf-8').read()
        n = len(re.findall(r'(?:the|The) text says', raw)) + len(DEFECT.findall(raw))
        if not n:
            continue
        out = clean_text(raw)
        if out != raw:
            open(path, 'w', encoding='utf-8').write(out)
            left = len(re.findall(r'(?:the|The) text says', out)) + len(DEFECT.findall(out))
            print(f'{os.path.relpath(path, ROOT)}: {n} → {left} left')
            changed += 1
    print(f'{changed} files rewritten')
    return changed


def check(book):
    bad = 0
    targets = list(sources(book)) + [f'{PACKS}/{book}/pack.json']
    for path in targets:
        if not os.path.exists(path):
            continue
        raw = open(path, encoding='utf-8').read()
        for m in re.finditer(r'[^"\n]{0,70}(?:the|The) text says[^"\n]{0,90}', raw):
            bad += 1
            print(f'{os.path.relpath(path, ROOT)}: …{m.group(0).strip()}')
        for m in DEFECT.finditer(raw):
            bad += 1
            print(f'{os.path.relpath(path, ROOT)}: …{raw[max(0, m.start() - 70):m.end() + 80].strip()}')
    print(f'text talk: {bad} left' if bad else 'text talk: none')
    return 0 if bad == 0 else 1


def dry(book):
    total = 0
    for path in sources(book):
        raw = open(path, encoding='utf-8').read()
        out = clean_text(raw)
        if out == raw:
            continue
        for m in re.finditer(r'[^\n]{0,75}this text[^\n]{0,85}', raw, re.I):
            old = m.group(0).strip()
            new = clean_text(old)
            if new != old:
                print(f'{os.path.relpath(path, ROOT)}')
                print(f'  - {old}')
                print(f'  + {new}')
                total += 1
    print(f'{total} passages would change')
    return total


def self_test():
    cases = [
        ('"The text says the bird nests on the tree."', '"The bird nests on the tree."'),
        ('"Yes, the text says the squirrel runs up the tree."', '"Yes, the squirrel runs up the tree."'),
        ('"No, the text says the hen makes cluck-cluck here and there."', '"No, the hen makes cluck-cluck here and there."'),
        ('" The text says we get milk from cows."', '" We get milk from cows."'),
        ('"The text says \'I eat my food.\' Eat tells what you do."', '"\x27I eat my food.\x27 Eat tells what you do."'),
        ('"This is right because the text says Anandi was sleeping deeply."',
         '"This is right because Anandi was sleeping deeply."'),
        ('"a plain sentence with no text talk"', '"a plain sentence with no text talk"'),
        ('"The text says, \'One clothes word is cap.\' Which word?"', '"\x27One clothes word is cap.\x27 Which word?"'),
        ('"In this text, you learn parts of the body from a song."',
         '"You learn parts of the body from a song."'),
        ('"Action words tell what someone does. In this text, hide is an action."',
         '"Action words tell what someone does. Hide is an action."'),
        ('"People say faith can move mountains. In this text you will meet Lencho."',
         '"People say faith can move mountains. You will meet Lencho."'),
        ('"These are the senses in this text. The steps use the tap and water."',
         '"These are the senses. The steps use the tap and water."'),
        ('"Some words in this text end with ed."', '"Some words end with ed."'),
        ('"This text helps you speak clearly and listen carefully."',
         '"You speak clearly and listen carefully."'),
        ('"This text shows how different children choose and buy different toys."',
         '"It shows how different children choose and buy different toys."'),
        ('"Which word completes this text sentence: \'A bicycle has a ___\'?"',
         '"Which word completes this sentence: \'A bicycle has a ___\'?"'),
        ('"yes, the text says that they go to school after breakfast."',
         '"yes, the text says that they go to school after breakfast."'),
    ]
    ok = 0
    for before, want in cases:
        got = clean_text(before)
        flag = 'ok' if got == want else 'FAIL'
        ok += got == want
        print(f'  {flag}: {before!r} -> {got!r}' + ('' if got == want else f' (want {want!r})'))
    print(f'{ok}/{len(cases)}')
    return ok == len(cases)


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if '--self-test' in sys.argv:
        sys.exit(0 if self_test() else 1)
    if not args:
        print('usage: text-talk.py [--check|--dry-run] <book>'); sys.exit(2)
    book = args[0]
    if '--dry-run' in sys.argv:
        sys.exit(0 if dry(book) else 0)
    if '--check' in sys.argv:
        sys.exit(check(book))
    fix(book)
    check(book)
