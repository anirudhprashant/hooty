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
# A reporting verb that takes the child as its object ("tells the child to sit", "asks the child to
# answer") is the reader being instructed, not a line of the book being described; the lookahead keeps
# those out of the exemption (found on the 5 Dec pass, #233).
REPORTED = re.compile(r"\b(?:(?:says|said|asks|asked|reads|read|tells|told|writes|wrote)\b"
                      r"(?![^.!?]{0,4}(?:the|a) child)|story|poem|song|rhyme|text|line)\b"
                      r"[^.!?]{0,40}\b(?:the|a) child\b", re.I)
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
    'answers': 'answer', 'brushes': 'brush',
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

# ---- #233: the pronoun half of the same family ---------------------------------------------
# "A child has 13 toy blocks. She gives 5 blocks to a friend. How many toy blocks does she have
# now?" is a scenario card about the reader: the child and "she" are the same person, and the
# card must speak to the child. The hard part is the referent, not the swap: "A child asks
# Meenakshi about her home state" is a character; "in the poem the child lies on his back" is
# the book's own words; "the children are in the park, they throw stones" is a cast. Those are
# held and named, never guessed.
CAST2 = re.compile(r"\b(?:children|first child|second child|third child|another child|"
                   r"the other child|other child|each child|every child|Find the child|"
                   r"the child who|a child who|the child with|the child before|the child after)\b", re.I)
BOOKISH = re.compile(r"\b(?:poem|song|rhyme)\b", re.I)
NAMES = re.compile(r"\b(?:Meenakshi|Lina|Pihu|Munna|Naveen|Riya|Sarah|Ritu|Chirag|Nandini|"
                   r"Mala|Meera|Nani Maa)\b")
# A possessive that can only belong to the reader: a part of the body or of a child's own things.
# "their names" (birds) and "their total" (triangles) are deliberately absent: they are objects.
PART = (r"(?:eyes|teeth|tooth|toothbrush|name|arms?|fingers|hands?|hair|head|face|ears?|body|"
        r"friends?|family|home|house|school|class|bag|books|toys|blocks|marbles|coins|clothes|"
        r"shoes|uniform|handwriting|pencils?|notebooks?|drawings?|response|knowledge|own|"
        r"favourite|mother tongue)")
POSS = re.compile(r"\b(?:his|her|their)\s+(" + PART + r")\b", re.I)


def reader_is_nearest(head):
    """True when the closest referent before this position is the reader, not a named character."""
    kinds = []
    for rx in (CHILD, NAMES):
        for m in rx.finditer(head):
            kinds.append((m.start(), 'child' if rx is CHILD else 'name'))
    for m in re.finditer(r"\bYou\b|\byou\b|\byour\b", head):
        kinds.append((m.start(), 'you'))
    if not kinds:
        return False
    return max(kinds)[1] != 'name'


def convert_person_pronouns(s, force=False):
    """Pronouns that resolve to the reader once the child reference is gone."""
    def nearby(m):
        return force or reader_is_nearest(s[:m.start()])

    def poss(m):
        if not nearby(m):
            return m.group(0)
        return ('Your' if m.group(0)[0].isupper() else 'your') + ' ' + m.group(1)
    s = POSS.sub(poss, s)
    s = re.sub(r"\bthemself\b", 'yourself', s, flags=re.I)

    def modal(m):
        if not nearby(m):
            return m.group(0)
        return {'does': 'do', 'is': 'are', 'was': 'were', 'has': 'have'}[m.group(1).lower()] + ' you'
    s = re.sub(r"\b(does|is|was|has)\s+(?:she|he)\b", modal, s, flags=re.I)

    def verb0(m):
        if not nearby(m):
            return m.group(0)
        return 'You ' + (VERB_3P.get(m.group(1).lower()) or de3(m.group(1)))

    def verb1(m):
        if not nearby(m):
            return m.group(0)
        return 'you ' + (VERB_3P.get(m.group(1).lower()) or de3(m.group(1)))
    # a sentence that opens "He/She ..." starts with a capital "You"
    s = re.sub(r"(?<=[.!?] )(?:He|She)\s+([A-Za-z]+)", verb0, s)
    s = re.sub(r"^(?:He|She)\s+([A-Za-z]+)", lambda m: verb0(m) if nearby(m) else m.group(0), s)
    s = re.sub(r"\b(?:she|he)\s+([A-Za-z]+)", verb1, s, flags=re.I)
    return s


def convert_they(s):
    """Third-person plural that is the child's singular they, in the shapes that cannot be an object."""
    s = re.sub(r"\bwhat\s+they\b", 'what you', s, flags=re.I)
    s = re.sub(r"\b(where|how)\s+(?:are|were)\s+they\b",
               lambda m: m.group(0).replace('they', 'you'), s, flags=re.I)
    s = re.sub(r"\b(?:do|does|did|can|should|would|could|will)\s+they\b(?!\s+differ)",
               lambda m: m.group(0).replace('they', 'you'), s, flags=re.I)
    s = re.sub(r"\b(when|if|because|before|after)\s+they\s+"
               r"(?!are\b|were\b|have\b|has\b|will\b|would\b|can\b|could\b)([A-Za-z]+)",
               lambda m: m.group(1) + ' you ' + m.group(2), s, flags=re.I)
    return s


def start_they(s):
    """A sentence that opens 'They ...' after a sentence about the reader is the reader."""
    parts, out = sentences(s), []
    for p in parts:
        if re.match(r"They\b", p) and out and out[-1].startswith('You '):
            p = 'You ' + p[5:]
        out.append(p)
    return ' '.join(out)


def personal_rewrite(s, bookish=False):
    """#233: rewrite a reader string whose pronouns are the child as well. None = leave it."""
    if not CHILD.search(s) or not PERSONAL.search(s):
        return None
    if bookish or CAST2.search(s) or BOOKISH.search(s):
        return None
    if QUOTE.search(s) or REPORTED.search(s) or SOURCE.search(s) or OTHER.search(s) or is_a_child(s):
        return None
    quotes = []

    def stash(m):
        quotes.append(m.group(0))
        return f'\x01{len(quotes) - 1}\x02'

    body = re.sub(r"([‘“\"][^’”\"]*[’”\"])", stash, s)
    out = convert_reader(body)
    out = convert_person_pronouns(out)
    out = start_they(convert_they(out))
    for i, q in enumerate(quotes):
        out = out.replace(f'\x01{i}\x02', q)
    out = fix_agreement(out)
    return out if out != s else None
# a comma-joined verb list under the new subject ("you bounce it, throws it"): reporting verbs with an
# inverted subject (", says Mother") are excluded because they keep their -s.
COMMA = re.compile(r"(,\s*)(?!says\b|asks\b|writes\b|tells\b|reads\b)([A-Za-z]+)\b", re.I)
COORD = re.compile(r"(?<![A-Za-z])((?:and|or|then|but|so|still))\s+"
                   r"((?:also|often|then|now|later|first|next|still|always|usually|sometimes|never|just|"
                   r"really|quickly|slowly|both)\s+)?([A-Za-z]+)\b", re.I)


def is_reader_string(s):
    """A child reference that is the reading child, written in the third person."""
    if not CHILD.search(s) or RELATIVE.search(s) or PERSONAL.search(s):
        return False
    # a comparison card ("another child", "the child with the longest name") is a cast, not the reader
    if CAST2.search(s):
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
    # "A girl is a child" defines the word. "The monkey does the same as the child" is a comparison:
    # the bare "as the child" used to be read as a definition and left a reader card in third person.
    # the copula must close the clause ("a girl is a child.") — "was the child born?" is a question
    # about the reader, not a definition (found on the 5 Dec pass, the birth-certificate cards)
    return bool(re.search(r"\b(?:is|are|was|were)\s+(?:a|the)\s+child(?=[\s]*[.,;:!?]|[\s]*$)|"
                          r"\bas a child\b|\bbeing\s+(?:a|the)\s+child\b", s, re.I))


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


def words(o):
    """Every string under one card field, in order (a hint can be a list, steps a list of lists)."""
    if isinstance(o, str):
        yield o
    elif isinstance(o, list):
        for v in o:
            yield from words(v)
    elif isinstance(o, dict):
        for v in o.values():
            yield from words(v)


def cards_in(o):
    """(id, card) for every activity card inside a pack or a chapter file."""
    if isinstance(o, dict):
        if is_card(o) and o.get('type'):
            yield o.get('id', '?'), o
            for v in o.values():          # nested cards (an activity inside a groups card)
                yield from cards_in(v)
        else:
            for v in o.values():
                yield from cards_in(v)
    elif isinstance(o, list):
        for v in o:
            yield from cards_in(v)


MIDCAP = re.compile(r"(?<![.!?] )(?<!^)\b[A-Z][a-z]{2,}\b")
SAFE_KEY = ('explanation', 'hint', 'steps', 'gen')


def has_proper_text(s):
    """A capitalised word that is not the first word of its sentence: a name in this card."""
    for sent in sentences(s):
        words = sent.split()
        if any(re.match(r"[A-Z][a-z]{2,}$", w.strip('“”"')) for w in words[1:]):
            return True
    return False


def card_has_proper(c):
    if NAMES.search(json.dumps(c, ensure_ascii=False)):
        return True
    for _, s in strings(c):
        if has_proper_text(s):
            return True
    return False


def force_pronouns(o, hits):
    """A card whose own text moved to "you" has no other referent: the leftover she/he/they lines in
    its explanation, steps, hint and gen strings belong to the same reader (#233, the gen cards)."""
    if isinstance(o, str):
        if CHILD.search(o) or not PERSONAL.search(o):
            return o
        if QUOTE.search(o) or BOOKISH.search(o) or CAST2.search(o) or NAMES.search(o):
            return o
        new = start_they(convert_they(convert_person_pronouns(o, force=True)))
        new = fix_agreement(new)
        if new != o:
            hits.append({'before': o, 'after': new})
        return new
    if isinstance(o, dict):
        return {k: force_pronouns(v, hits) for k, v in o.items()}
    if isinstance(o, list):
        return [force_pronouns(v, hits) for v in o]
    return o


READER_COUNTS = {'multi_card': 0, 'relative': 0, 'pronoun': 0, 'pronoun_converted': 0,
                 'pronoun_held': 0, 'exempt': 0, 'converted': 0}
READER_HOLDS = set()
READER_POSTS = []
READER_POST_HITS = {}


def reader_walk(o, multi, hits, bookish=False):
    """Convert reader-facing strings inside `o`, card by card, and re-key a card's `why` when an option moves."""
    if isinstance(o, str):
        if multi:
            if CHILD.search(o):
                READER_COUNTS['multi_card'] += 1
            return o
        if not CHILD.search(o):
            return o
        if o in READER_HOLDS:  # a held string is held whichever path would rewrite it
            READER_COUNTS['pronoun_held'] += 1
            return o
        if RELATIVE.search(o):
            READER_COUNTS['relative'] += 1
            return o
        if PERSONAL.search(o):
            new = personal_rewrite(o, bookish)
            if new is None:
                READER_COUNTS['pronoun_held'] += 1
                return o
            for i, (find, rep) in enumerate(READER_POSTS):
                if find in new:
                    READER_POST_HITS[i] = READER_POST_HITS.get(i, 0) + 1
                    new = new.replace(find, rep)
            READER_COUNTS['pronoun_converted'] += 1
            hits.append({'before': o, 'after': new})
            return new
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
        bk = bookish or bool(BOOKISH.search(o.get('passage', '')) if isinstance(o.get('passage'), str) else False)
        if is_card(o):
            bk = bk or bool(BOOKISH.search(json.dumps(o, ensure_ascii=False)))
        start = len(hits)
        new = {k: reader_walk(v, m, hits, bk) for k, v in o.items()}
        if is_card(o) and not m and not bk:
            pr = o.get('prompt') if isinstance(o.get('prompt'), str) else ''
            if pr and YOU.search(pr) and not card_has_proper(o):
                # the prompt speaks to the reader, so the lines that describe the same working
                # (explanation, hint, steps, gen) cannot still be about "she"/"he" (#233)
                for k in SAFE_KEY:
                    if k in new:
                        new[k] = force_pronouns(new[k], hits)
        # keys of a why dict are option texts: a moved option must keep its feedback line
        if isinstance(o.get('options'), list) and isinstance(o.get('why'), dict):
            mapping = {}
            for a, b in zip(o['options'], new.get('options', [])):
                if isinstance(a, str) and isinstance(b, str) and a != b:
                    mapping[a] = b
            new['why'] = {mapping.get(k, k): v for k, v in (new.get('why') or {}).items()}
        return new
    if isinstance(o, list):
        return [reader_walk(v, multi, hits, bookish) for v in o]
    return o


def reader_pass(books, apply_, list_, dry, json_path):
    global READER_HOLDS, READER_POSTS, READER_POST_HITS
    for k in READER_COUNTS:
        READER_COUNTS[k] = 0
    ov = load_overrides()
    READER_HOLDS = set(ov.get('reader_hold', []))
    READER_POSTS = [tuple(x) for x in ov.get('reader_post', [])]
    READER_POST_HITS = {}
    present = set()
    report, total = {}, 0
    for b in books:
        rows = []
        for p in book_paths(b):
            d = json.load(open(p))
            for _, s in strings(d):
                present.add(s)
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
    dead = [h for h in READER_HOLDS if h not in present]
    dead_posts = [READER_POSTS[i] for i in range(len(READER_POSTS)) if not READER_POST_HITS.get(i)]
    for h in dead:
        print(f'DEAD HOLD (matches nothing): {h[:120]}')
    for f, _ in dead_posts:
        print(f'DEAD POST (matches nothing): {f[:120]}')
    print(f"\n#192/#233 reader pass: {total} strings rewritten; " +
          ', '.join(f"{k} {v}" for k, v in READER_COUNTS.items() if v))
    if dead or dead_posts:
        return 1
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
                d = json.load(open(p))
                for path, s in strings(d):
                    if re.search(r"\b(?:does|is|was)\s+you\b", s, re.I):
                        resid += 1
                        print(f'GRAMMAR {b} {os.path.relpath(p, ROOT)} {path}: {s[:120]}')
                    if is_flip(s):
                        resid += 1
                        print(f'MIXED   {b} {os.path.relpath(p, ROOT)} {path}: {s[:120]}')
                # a card whose question talks about "the child" cannot then answer the reader as "you":
                # the two persons inside one card disagree and a young reader loses who is being asked (5 Dec)
                for cid, body in cards_in(d):
                    pr = body.get('prompt')
                    if not (isinstance(pr, str) and CHILD.search(pr) and not YOU.search(pr)):
                        continue
                    lines = [s for k in ('explanation', 'hint', 'steps') if k in body
                             for s in words(body[k])]
                    if any(YOU.search(s) and not CHILD.search(s) for s in lines):
                        resid += 1
                        print(f'COHERENCE {b} {os.path.relpath(p, ROOT)} {cid}: prompt third person, '
                              f'explanation/steps second person ({pr[:80]})')
        print(f'{resid} strings still mixed or ungrammatical')
        if resid:
            return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
