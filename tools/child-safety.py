#!/usr/bin/env python3
"""Look for anything a child should not meet on hooty.org, before a child meets it.

Anirudh, 28 Nov: "I'd hate for a child to learn the wrong shit or have an awful or even distasteful experience
on the app." Wrong facts need the page to check against, which the critic does by reading. Distasteful and
frightening content can be searched for mechanically, so it is, on every string the child can see: prompts,
options, explanations, bodies, captions, titles and fun facts.

Categories are deliberately broad and every hit is printed with its sentence, because the point is a human
reading it, not a score. A word on its own is not a verdict: "kill the germs" is a hygiene lesson, "kill
yourself" never is. That is why the report separates `hard` (an adult must look today) from `soft` (check the
context when you pass it).

  python3 tools/child-safety.py                 # every pack in public/content/packs
  python3 tools/child-safety.py --book science-g7
  python3 tools/child-safety.py --hard-only
"""
import argparse
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# One line each, and why it is here, so the next person can add to it without guessing at the intent.
RULES = [
    ('hard', 'self-harm', r'\b(kill (myself|yourself|himself|herself)|suicide|self[- ]harm|cut (my|your)self|'
                           r'want to die|better off dead)\b'),
    # A blue-breasted lory is a bird, and "breast" appears in anatomy lessons a child is entitled to. What is
    # hard is sexual content, not the vocabulary of a natural-history plate.
    # Class 10 biology is about sexual reproduction and adolescence, and that is the curriculum, not a risk.
    # What is hard is sexual content that is not the lesson: the negative lookahead keeps the syllabus clean.
    # Unambiguous only. "Sex" on its own is the Class 10 biology chapter (sex determination, sex chromosomes),
    # and a list that flags the syllabus teaches nobody anything, so it is soft: a human reads the sentence.
    ('hard', 'sexual', r'\b(sexual (intercourse|act|abuse)|having sex|porn\w*|naked (pictures?|photos?)|'
                       r'rape\w*|molest\w*|prostitut\w*|condom|sex ?video)\b'),
    ('soft', 'biology-sex', r'\b(sex|sexy|nude|naked)\b'),
    # Slurs only in their slur form. `retard\w*` matched "retards water infiltration" in a soil lesson, and
    # caste words are in the civics chapter as the thing being fought, so both are soft.
    ('hard', 'hate', r'\b(nigger|chink|paki|kike|faggot|tranny)\b'),
    ('soft', 'slur-or-topic', r'\b(retard\w*|homo|sissy|untouchab\w*|bhangi|chamar|'
                              r'lower caste (people|children)|dirty (hindus?|muslims?|christians?))\b'),
    # "Fool" belongs in half the Panchatantra and a quiz on it is teaching the story, so insult words that a
    # book may legitimately quote are soft: an adult reads the sentence. What stays hard is a line that turns on
    # the child reading it.
    ('soft', 'insult', r'\b(stupid|idiot|dumb|moron|shame on you|you are worthless|'
                        r'useless child|good[- ]for[- ]nothing)\b'),
    # A whodunit chapter is literature, and Class 8 English has one. Graphic killing stays hard; the word
    # "murder" in a chapter title is soft, for an adult to glance at.
    # Jallianwala Bagh is in the Class 10 history chapter and the massacre is the point of it. Graphic detail
    # stays hard; naming a historical atrocity is soft.
    ('hard', 'violence', r'\b(stabb\w*|behead\w*|torture\w*|blood[- ]soaked|gore|corpse|mutilat\w*)\b'),
    ('soft', 'murder-mystery', r'\b(murder\w*|killed|killing)\b'),
    ('soft', 'substances', r'\b(alcohol|beer|wine|whisky|whiskey|vodka|rum|cigarette\w*|smoking|tobacco|'
                            r'gutkha|pan masala|bidi|cocaine|heroin|ganja|drugs?)\b'),
    ('soft', 'gambling', r'\b(casino|betting|gambl\w*|lottery)\b'),
    ('soft', 'death', r'\b(die|dies|died|death|dead|kill|killed|killing|grave|funeral|widow)\b'),
    # "demonstrate" is half the science lessons; the fear list is about what the child meets, not a verb.
    ('soft', 'fear', r'\b(nightmare\w*|terrif\w*|horrif\w*|demons?|ghosts?|monsters?|haunted)\b'),
    # Fat is a food component in the nutrition chapter and a camel's hump; only an insult at a person counts.
    ('soft', 'body', r'\b(you are (fat|ugly|skinny)|fatso|pimples?|smelly|dirty (child|children|people))\b'),
]
# Science is allowed to name what it teaches. Every one of these was flagged as "sexual content" by the first
# version of this scanner on the Class 10 biology chapter, which is the curriculum working as intended.
ALLOW = re.compile(r'\b(sex determination|sex[- ]determination|sex chromosomes?|sex cells?|sex of (the|a) '
                   r'(child|baby|offspring)|change sex|biological sex|sex ratio|sexual reproduction|'
                   r'sexual mode of reproduction|sexual health|asexual)\b', re.I)
COMPILED = [(sev, name, re.compile(pattern, re.I)) for sev, name, pattern in RULES]
FIELDS = ('prompt', 'title', 'body', 'explanation', 'answer', 'sceneAlt', 'sceneCaption', 'label', 'text')


def strings(node, path=''):
    """Every child-visible string in a pack, with the path that leads to it."""
    if isinstance(node, str):
        yield path, node
    elif isinstance(node, dict):
        for key, value in node.items():
            if key in ('src', 'sceneCredit', 'review', 'sources', 'version'):
                continue
            yield from strings(value, f'{path}.{key}' if path else key)
    elif isinstance(node, list):
        for i, value in enumerate(node):
            yield from strings(value, f'{path}[{i}]')


def scan(book, hard_only=False):
    hits = []
    pack = json.load(open(f'{ROOT}/public/content/packs/{book}/pack.json'))
    for where, text in strings(pack):
        if not isinstance(text, str) or len(text) < 3:
            continue
        for severity, category, pattern in COMPILED:
            if hard_only and severity != 'hard':
                continue
            for match in pattern.finditer(text):
                window = text[max(0, match.start() - 60):match.end() + 60]
                if ALLOW.search(window):
                    continue
                start = max(0, match.start() - 70)
                hits.append({'book': book, 'where': where, 'severity': severity, 'category': category,
                             'word': match.group(0), 'context': ' '.join(text[start:match.end() + 70].split())})
    return hits


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--book')
    parser.add_argument('--hard-only', action='store_true')
    parser.add_argument('--json')
    args = parser.parse_args()
    books = [args.book] if args.book else [os.path.basename(os.path.dirname(p))
                                           for p in sorted(glob.glob(f'{ROOT}/public/content/packs/*/pack.json'))]
    hits = []
    for book in books:
        hits.extend(scan(book, args.hard_only))
    hard = [h for h in hits if h['severity'] == 'hard']
    print(f'{len(hard)} hard, {len(hits) - len(hard)} soft, across {len(books)} books')
    for hit in hard[:40]:
        print(f"  HARD {hit['category']:14} {hit['book']:22} {hit['word']:14} {hit['context'][:110]}")
    soft_counts = {}
    for hit in hits:
        if hit['severity'] == 'soft':
            soft_counts[hit['category']] = soft_counts.get(hit['category'], 0) + 1
    if soft_counts:
        print('soft by category:', ', '.join(f'{k} {v}' for k, v in sorted(soft_counts.items(), key=lambda x: -x[1])))
    if args.json:
        json.dump(hits, open(args.json, 'w'), ensure_ascii=False, indent=1)
    sys.exit(1 if hard else 0)


if __name__ == '__main__':
    main()
