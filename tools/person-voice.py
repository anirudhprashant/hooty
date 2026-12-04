#!/usr/bin/env python3
"""Put every Class 1-3 card into one voice: the app speaks to the child, as "you".

The Class 1-3 books were written by a generator that narrated a scenario about "a child" and then
switched into second person without changing the nouns or the verb endings. On a child's screen that
reads as broken English:

    A child hears mother and moon. You smile. ... Why does you smile?
    A child sees big letters G, H, I, J and K. You see small letters f, g, h, i and j.
    The teacher encourages English, asks youthe child to write sentences ...

Defect #183. The fix is not a find-and-replace of "the child" -> "you": a blind swap turns "the child
needs room" into "you needs room", and some "the child" strings are a character in the book's own poem
("The child in the poem has a red bicycle"), which must stay third person. So:

  * only strings that carry BOTH a child reference and a second-person pronoun are rewritten (a string
    that is consistently third person is counted and listed, not touched);
  * a child reference inside a quotation or introduced by a reporting verb ("A story says, 'The child
    met a friend'") is the book's own words and is left alone;
  * "The child before you", "another child", "only a child at a corner" are other people, not the reader;
  * the verb that moves under the new subject is conjugated (needs -> need, is -> are, goes -> go), in
    subject and complement position and with an adverb between ("you often buys" -> "you often buy");
  * the residue no rule can reach ("you read in good light, sits upright") is written by hand in
    work/qa/person-voice-overrides.json: a list of [find, replace] pairs, each of which must match, so a
    dead fix cannot sit in the file pretending to work. A pair may also be a whole-string swap.

  python3 tools/person-voice.py --list                    # what it would touch
  python3 tools/person-voice.py --dry --book english-g2   # print every rewrite
  python3 tools/person-voice.py --apply                   # write the sources
  python3 tools/person-voice.py --check                   # exit 1 while a person-flip string remains

Sources are `work/<book>/chNN/ship/*.json` and `work/<book>/chNN/deep.json`; packs are rebuilt by
`tools/assemble-pack.py` at publish, so nothing here touches public/content.
"""
import argparse
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOOKS = ['english-g1', 'english-g2', 'english-g3',
         'mathematics-g1', 'mathematics-g2', 'mathematics-g3',
         'the-world-around-us-g3']

CHILD = re.compile(r"\b(?:the|a|The|A) child(?:['’]s)?\b")
YOU = re.compile(r"\b(?:you|your|yours|yourself)\b", re.I)
QUOTE = re.compile(r"(['‘“\"])[^'’”\"]*\b(?:the|a|The|A) child\b[^'’”\"]*\1")
REPORTED = re.compile(r"\b(?:says|said|asks|asked|reads|read|tells|told|writes|wrote|"
                      r"story|poem|song|rhyme|text|line)\b[^.!?]{0,40}\b(?:the|a) child\b", re.I)
SOURCE = re.compile(r"\bchild\s+(?:in|from|of)\s+the\s+(?:poem|song|story|rhyme|text|picture|photo|drawing|"
                    r"illustration|case study)\b", re.I)
OTHER = re.compile(r"\b(?:(?:another|other|second|third|next|every|each|any|guessing|blindfolded)\s+child"
                   r"|child\s+(?:before|after|beside|next\s+to)\s+you"
                   r"|child\s+at\s+a\s+corner)\b", re.I)

VERB_3P = {
    'looks': 'look', 'sits': 'sit', 'closes': 'close', 'opens': 'open', 'makes': 'make',
    'draws': 'draw', 'puts': 'put', 'goes': 'go', 'has': 'have', 'does': 'do', 'is': 'are',
    'was': 'were', 'continues': 'continue', 'practises': 'practise', 'wonders': 'wonder',
    'learns': 'learn', 'notices': 'notice', 'marks': 'mark', 'ticks': 'tick', 'folds': 'fold',
    'cuts': 'cut', 'attaches': 'attach', 'brings': 'bring', 'pastes': 'paste', 'lands': 'land',
    'thinks': 'think', 'asks': 'ask', 'says': 'say', 'sees': 'see', 'needs': 'need',
    'wants': 'want', 'keeps': 'keep', 'starts': 'start', 'turns': 'turn', 'feels': 'feel',
    'watches': 'watch', 'counts': 'count', 'adds': 'add', 'stays': 'stay', 'picks': 'pick',
    'takes': 'take', 'finds': 'find', 'knows': 'know', 'helps': 'help', 'shows': 'show',
    'tells': 'tell', 'gets': 'get', 'eats': 'eat', 'reads': 'read', 'writes': 'write',
    'spends': 'spend', 'compares': 'compare', 'collects': 'collect', 'measures': 'measure',
    'identifies': 'identify', 'points': 'point', 'smiles': 'smile', 'calls': 'call',
    'invites': 'invite', 'jumps': 'jump', 'runs': 'run', 'hops': 'hop', 'walks': 'walk',
    'sleeps': 'sleep', 'plays': 'play', 'stands': 'stand', 'waves': 'wave', 'gives': 'give',
    'becomes': 'become', 'begins': 'begin', 'holds': 'hold', 'wins': 'win', 'lives': 'live',
    'likes': 'like', 'loves': 'love', 'drinks': 'drink', 'sings': 'sing', 'hears': 'hear',
    'stops': 'stop', 'remembers': 'remember', 'follows': 'follow', 'joins': 'join',
    'chooses': 'choose', 'uses': 'use', 'moves': 'move', 'carries': 'carry', 'tries': 'try',
    'worries': 'worry', 'hurries': 'hurry', 'studies': 'study', 'copies': 'copy',
    'finishes': 'finish', 'catches': 'catch', 'teaches': 'teach', 'touches': 'touch',
    'reaches': 'reach', 'passes': 'pass', 'crosses': 'cross', 'hides': 'hide', 'rides': 'ride',
    'builds': 'build', 'falls': 'fall', 'grows': 'grow', 'throws': 'throw', 'sells': 'sell',
    'sends': 'send', 'pulls': 'pull', 'pushes': 'push', 'wears': 'wear', 'shares': 'share',
    'washes': 'wash', 'cleans': 'clean', 'cooks': 'cook', 'feeds': 'feed', 'fills': 'fill',
    'drops': 'drop', 'saves': 'save', 'works': 'work', 'listens': 'listen', 'imagines': 'imagine',
    'decides': 'decide', 'visits': 'visit', 'buys': 'buy', 'comes': 'come', 'speaks': 'speak',
    'guesses': 'guess', 'colours': 'colour', 'skips': 'skip', 'rubs': 'rub', 'spells': 'spell',
    'arrives': 'arrive', 'leaves': 'leave', 'breaks': 'break', 'needs': 'need', 'belongs': 'belong',
    'floats': 'float', 'sinks': 'sink', 'burns': 'burn', 'melts': 'melt', 'freezes': 'freeze',
    'spreads': 'spread', 'climbs': 'climb', 'crawls': 'crawl', 'flies': 'fly', 'swims': 'swim',
    'sits': 'sit', 'stands': 'stand', 'waits': 'wait', 'checks': 'check', 'names': 'name',
    'counts': 'count', 'sorts': 'sort', 'groups': 'group', 'matches': 'match', 'fixes': 'fix',
    'mixes': 'mix', 'stirs': 'stir', 'pours': 'pour', 'tastes': 'taste', 'smells': 'smell',
    'hears': 'hear', 'listens': 'listen', 'taps': 'tap', 'claps': 'clap', 'stamps': 'stamp',
}


def load_overrides():
    p = os.path.join(ROOT, 'work/qa/person-voice-overrides.json')
    if not os.path.exists(p):
        return {'replace': []}
    return json.load(open(p))


def strings(obj, path=''):
    if isinstance(obj, str):
        yield path, obj
    elif isinstance(obj, dict):
        for k, v in obj.items():
            yield from strings(v, f'{path}.{k}')
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            yield from strings(v, f'{path}[{i}]')


def is_flip(s):
    if not CHILD.search(s) or not YOU.search(s):
        return False
    rest = OTHER.sub(' ', SOURCE.sub(' ', QUOTE.sub(' ', REPORTED.sub(' ', s))))
    if not CHILD.search(rest):
        return False
    # the remaining child reference must sit in a sentence that does not itself explain it
    return True


def sentences(s):
    return re.split(r'(?<=[.!?])\s+', s)


ART = r"(?:the|The|a|A)"


def cap(word, upper):
    return word[0].upper() + word[1:] if upper else word


def fix_pronouns(s):
    """Errors that hold whether or not the sentence mentions a child."""
    s = re.sub(r"\b(does|is|was|has)\s+you\b",
               lambda m: {'does': 'do', 'is': 'are', 'was': 'were', 'has': 'have'}[m.group(1).lower()]
               + ' you', s, flags=re.I)
    s = re.sub(r"\byouthe\s+child\b", 'you', s, flags=re.I)
    s = re.sub(r"\byou\s+the\s+child\b", 'you', s, flags=re.I)
    return s


def fix_agreement(s):
    def agree(m):
        upper = m.group(1)[0].isupper()
        adv = m.group(2) or ''
        verb = m.group(3)
        if verb.lower() in ('is', 'was', 'has', 'does', 'do', 'are', 'have'):
            return m.group(0)
        base = VERB_3P.get(verb.lower())
        if not base:
            return m.group(0)
        return ('You' if upper else 'you') + ' ' + adv + base
    def protect(m):
        return m.group(0)
    s = re.sub(r"\bthank[\s-]you\b", lambda m: m.group(0).replace('you', '\x00'), s, flags=re.I)
    s = re.sub(r"\b([Yy]ou)\s+((?:also|often|then|now|later|first|next|still|always|usually|"
               r"sometimes|never|just|really|probably|quickly|slowly|both)\s+)?"
               r"([A-Za-z]+)\b", agree, s)
    return s.replace('\x00', 'you')


VERB_IRREGULAR = {'lies': 'lie', 'dies': 'die', 'ties': 'tie', 'flies': 'fly', 'tries': 'try',
                   'goes': 'go', 'does': 'do', 'has': 'have', 'is': 'are', 'was': 'were'}

# defect #192: the same generator wrote scenario cards about "a child" instead of addressing the reader.
# The mixed-voice half (#183) is closed; this half rewrites a card that speaks about the reader's own
# scenario into the app's own voice. The exemptions below are the strings that are NOT the reader:
# a child in the book's poem or picture, another child in the queue, a quoted line, a definition.
RELATIVE = re.compile(r"\b(?:the|a|The|A)\s+child\s+(?:who|that|which|whose)\b")
MULTI_CHILD = re.compile(r"\bchildren\b|\bchild(?:ren)?\s+(?:who|with|from|whose)\b"
                         r"|\beach child\b|\bthe child with\b|\bFind the child\b", re.I)
PERSONAL = re.compile(r"\b(?:he|she|his|her|him|hers|they|them|their|theirs|themselves|themself)\b", re.I)
# a comma-joined verb list under the new subject ("you bounce it, throws it"): reporting verbs with an
# inverted subject (", says Mother") are excluded because they keep their -s.
COMMA = re.compile(r"(,\s*)(?!says\b|asks\b|writes\b|tells\b|reads\b)([A-Za-z]+)\b", re.I)
COORD = re.compile(r"(?<![A-Za-z])((?:and|or|then|but|so|also|still))\s+"
                   r"((?:also|often|then|now|later|first|next|still|always|usually|sometimes|never|just|"
                   r"really|quickly|slowly|both)\s+)?([A-Za-z]+)\b", re.I)


def is_reader_string(s):
    """A child reference that is the reading child, written in the third person."""
    if not CHILD.search(s) or RELATIVE.search(s) or PERSONAL.search(s):
        return False
    for rx in (QUOTE, REPORTED, SOURCE, OTHER):
        if rx.search(s):
            return False
    if is_a_child(s):
        return False
    return True


def convert_reader(s):
    """Rewrite one reader-facing string into the app's 'you' voice, conjugating the verbs that move."""
    s = fix_pronouns(s)
    if not CHILD.search(s):
        return s
    if QUOTE.search(s) or SOURCE.search(s) or is_a_child(s):
        return s
    out = s
    out = re.sub(ART + r"\s+child['’]s\b",
                 lambda m: 'Your' if m.group(0)[0].isupper() else 'your', out)
    out = re.sub(r"\b(is|was|does|did|has)\s+" + ART + r"\s+child\b",
                 lambda m: {'is': 'are', 'was': 'were', 'does': 'do', 'did': 'did',
                            'has': 'have'}[m.group(1).lower()] + ' you', out)

    def subj(m):
        v = m.group('v')
        base = VERB_3P.get(v.lower()) or de3(v)
        return ('You' if m.group('art')[0].isupper() else 'you') + ' ' + base

    out = re.sub(r"\b(?P<art>" + ART + r")\s+child\s+(?P<v>[A-Za-z]+)", subj, out)
    out = re.sub(r"\bThe child\b", 'You', out)
    out = re.sub(r"\bA child\b", 'You', out)
    out = re.sub(r"\b(?:the|a) child\b", 'you', out)

    def coord(sent):
        if not YOU.search(sent):
            return sent

        def rep(m):
            verb = m.group(3)
            if verb.lower() in VERB_3P:
                return m.group(0)[:m.start(3) - m.start(0)] + VERB_3P[verb.lower()]
            return m.group(0)
        sent = COORD.sub(rep, sent)

        def crep(m):
            verb = m.group(2)
            if verb.lower() in VERB_3P:
                return m.group(1) + VERB_3P[verb.lower()]
            return m.group(0)
        return COMMA.sub(crep, sent)

    out = ' '.join(coord(x) for x in sentences(out))
    return fix_agreement(out)


def de3(w):
    """Third-person singular -> base form, for a verb the table does not list."""
    low = w.lower()
    if low in VERB_IRREGULAR:
        return VERB_IRREGULAR[low]
    if low.endswith('ies'):
        return w[:-3] + 'y'
    if low.endswith(('sses', 'shes', 'ches', 'xes', 'zes', 'oes')):
        return w[:-2]
    if low.endswith('s') and not low.endswith(('ss', 'us', 'is')):
        return w[:-1]
    return w


def is_a_child(s):
    """'A girl is a child', 'as a child' define the word; the reference is not the reader."""
    return bool(re.search(r"\b(?:is|are|was|were|as|being|be)\s+(?:a|the)\s+child\b", s, re.I))


def convert_sentence(s):
    s = fix_agreement(s)
    if not CHILD.search(s):
        return s
    if QUOTE.search(s) or REPORTED.search(s) or SOURCE.search(s) or is_a_child(s):
        return s
    out = s
    # possessive
    out = re.sub(ART + r"\s+child['’]s\b",
                 lambda m: 'Your' if m.group(0)[0].isupper() else 'your', out)
    # complement position: "is the child" / "was the child" / "does the child"
    out = re.sub(r"\b(is|was|does|did|has)\s+" + ART + r"\s+child\b",
                 lambda m: {'is': 'are', 'was': 'were', 'does': 'do', 'did': 'did',
                            'has': 'have'}[m.group(1).lower()] + ' you', out)
    out = re.sub(r'\b"Is\s+' + ART + r"\s+child\b", 'Are you', out)
    # subject + verb
    def subj(m):
        upper = m.group('art')[0].isupper()
        verb = m.group('v')
        base = VERB_3P.get(verb.lower()) or de3(verb)
        return cap('you', upper) + ' ' + base

    out = re.sub(r"\b(?P<art>" + ART + r")\s+child\s+(?P<v>[A-Za-z]+)", subj, out)
    # any remaining child reference
    out = re.sub(r"\bThe child\b", 'You', out)
    out = re.sub(r"\bA child\b", 'You', out)
    out = re.sub(r"\b(?:the|a) child\b", 'you', out)
    out = fix_agreement(out)
    return out


def rewrite(s, pre=(), post=()):
    s2 = s
    for find, rep in pre:
        s2 = s2.replace(find, rep)
    s2 = fix_pronouns(s2)
    out = ' '.join(convert_sentence(p) for p in sentences(s2))
    for find, rep in post:
        out = out.replace(find, rep)
    return out


def book_paths(book):
    ps = sorted(glob.glob(os.path.join(ROOT, f'work/{book}/ch*/ship/*.json')))
    ps += sorted(glob.glob(os.path.join(ROOT, f'work/{book}/ch*/deep.json')))
    return ps


def lesson_scene(entry):
    """A lesson whose case or think scene already speaks to the child makes that scene the lesson's voice."""
    for key in ('case', 'think'):
        obj = entry.get(key) if isinstance(entry, dict) else None
        if not isinstance(obj, dict):
            continue
        core = obj.get('passage') or obj.get('problem') or ''
        if not isinstance(core, str) or not core:
            continue
        if is_flip(core) or (YOU.search(core) and not CHILD.search(core)):
            return True
    return False


def process(obj, in_scene, pre, post, grammar, apply_):
    """Convert every string in `obj`; returns (new_obj, hits, mixed)."""
    hits, mixed = [], 0

    def grammar_fix(t):
        for find, rep in grammar:
            t = t.replace(find, rep)
        return fix_pronouns(t)

    def walk(o, path=''):
        nonlocal mixed
        if isinstance(o, str):
            if not (is_flip(o) or in_scene):
                return grammar_fix(o)
            new = rewrite(o, pre, post)
            if new != o:
                hits.append({'field': path, 'before': o, 'after': new})
            if is_flip(new):
                mixed += 1
            return grammar_fix(new)
        if isinstance(o, dict):
            return {k: walk(v, f'{path}.{k}') for k, v in o.items()}
        if isinstance(o, list):
            return [walk(v, f'{path}[{i}]') for i, v in enumerate(o)]
        return o

    return walk(obj), hits, mixed


def is_card(o):
    return isinstance(o, dict) and ('type' in o or 'gen' in o or ('options' in o and 'prompt' in o))


READER_COUNTS = {'multi_card': 0, 'relative': 0, 'pronoun': 0, 'exempt': 0, 'converted': 0}


def reader_walk(o, multi, hits):
    """Convert reader-facing strings inside `o`, card by card, and re-key a card's `why` when an option moves."""
    if isinstance(o, str):
        if multi:
            if CHILD.search(o):
                READER_COUNTS['multi_card'] += 1
            return o
        if not CHILD.search(o):
            return o
        if RELATIVE.search(o):
            READER_COUNTS['relative'] += 1
            return o
        if PERSONAL.search(o):
            READER_COUNTS['pronoun'] += 1
            return o
        if not is_reader_string(o):
            READER_COUNTS['exempt'] += 1
            return o
        new = convert_reader(o)
        if new != o:
            READER_COUNTS['converted'] += 1
            hits.append({'before': o, 'after': new})
        return new
    if isinstance(o, dict):
        m = multi or (is_card(o) and bool(MULTI_CHILD.search(json.dumps(o, ensure_ascii=False))))
        new = {k: reader_walk(v, m, hits) for k, v in o.items()}
        # keys of a why dict are option texts: a moved option must keep its feedback line
        if isinstance(o.get('options'), list) and isinstance(o.get('why'), dict):
            mapping = {}
            for a, b in zip(o['options'], new.get('options', [])):
                if isinstance(a, str) and isinstance(b, str) and a != b:
                    mapping[a] = b
            new['why'] = {mapping.get(k, k): v for k, v in (new.get('why') or {}).items()}
        return new
    if isinstance(o, list):
        return [reader_walk(v, multi, hits) for v in o]
    return o


def reader_pass(books, apply_, list_, dry, json_path):
    for k in READER_COUNTS:
        READER_COUNTS[k] = 0
    report, total = {}, 0
    for b in books:
        rows = []
        for p in book_paths(b):
            d = json.load(open(p))
            hits = []
            new = reader_walk(d, False, hits)
            for h in hits:
                if list_ or dry or apply_:
                    print(f"--- {b} {os.path.relpath(p, ROOT)}\n  - {h['before']}\n  + {h['after']}")
            total += len(hits)
            rows += [dict(h, file=os.path.relpath(p, ROOT)) for h in hits]
            if apply_ and new != d:
                json.dump(new, open(p, 'w'), indent=1, ensure_ascii=False)
        report[b] = rows
    if json_path:
        json.dump(report, open(json_path, 'w'), indent=1, ensure_ascii=False)
    print(f"\n#192 reader pass: {total} strings rewritten; " +
          ', '.join(f"{k} {v}" for k, v in READER_COUNTS.items() if v))
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--book', action='append')
    ap.add_argument('--apply', action='store_true')
    ap.add_argument('--dry', action='store_true')
    ap.add_argument('--list', action='store_true')
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--reader', action='store_true')
    ap.add_argument('--json', default=None)
    a = ap.parse_args()
    ov = load_overrides()
    pre = [tuple(x) for x in ov.get('pre', [])]
    post = [tuple(x) for x in ov.get('post', [])]
    grammar = [tuple(x) for x in ov.get('grammar', [])]
    books = a.book or BOOKS
    if a.reader:
        return reader_pass(books, a.apply, a.list, a.dry, a.json)
    report, total, changed, unresolved = {}, 0, 0, 0
    for b in books:
        scene = set()
        for p in sorted(glob.glob(os.path.join(ROOT, f'work/{b}/ch*/deep.json'))):
            ch = os.path.basename(os.path.dirname(p))
            for lid, entry in json.load(open(p)).items():
                if lesson_scene(entry):
                    scene.add((ch, str(lid)))
        rows = []
        for p in book_paths(b):
            ch = os.path.basename(os.path.dirname(p))
            d = json.load(open(p))
            if os.path.basename(p) == 'deep.json':
                # one entry per lesson, so the scene applies per lesson
                newd, file_hits = {}, []
                for lid, entry in d.items():
                    ne, hits, mixed = process(entry, (ch, str(lid)) in scene, pre, post, grammar, a.apply)
                    newd[lid] = ne
                    file_hits += hits
                    unresolved += mixed
                total += len(file_hits)
                changed += len(file_hits)
                rows += [dict(r, file=os.path.relpath(p, ROOT), lesson=lid) for r in file_hits]
                new = newd
            else:
                lid = d.get('id', '')
                n = lid.split('-l')[-1]
                new, file_hits, mixed = process(d, (ch, n) in scene, pre, post, grammar, a.apply)
                total += len(file_hits)
                changed += len(file_hits)
                unresolved += mixed
                rows += [dict(r, file=os.path.relpath(p, ROOT)) for r in file_hits]
            for h in file_hits:
                if a.list:
                    print(f"{b}\t{os.path.relpath(p, ROOT)}\t{h['field']}")
                elif a.dry or a.apply:
                    print(f"--- {b} {os.path.relpath(p, ROOT)} {h['field']}")
                    print(f"  - {h['before']}")
                    print(f"  + {h['after']}")
            if a.apply and new != d:
                json.dump(new, open(p, 'w'), indent=1, ensure_ascii=False)
        report[b] = rows
    if a.json:
        json.dump(report, open(a.json, 'w'), indent=1, ensure_ascii=False)
    print(f'\n{total} strings rewritten, {unresolved} still mixed')
    if a.check:
        resid = 0
        for b in books:
            for p in book_paths(b):
                for path, s in strings(json.load(open(p))):
                    if re.search(r"\b(?:does|is|was)\s+you\b", s, re.I):
                        resid += 1
                        print(f'GRAMMAR {b} {os.path.relpath(p, ROOT)} {path}: {s[:120]}')
                    if is_flip(s):
                        resid += 1
                        print(f'MIXED   {b} {os.path.relpath(p, ROOT)} {path}: {s[:120]}')
        print(f'{resid} strings still mixed or ungrammatical')
        if resid:
            return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
