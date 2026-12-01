#!/usr/bin/env python3
"""Questions that test a fact the lesson never teaches.

#134: a Class 3 lesson asked which flower is the biggest and where it grows, while its only concept card
talked about bark. The facts stage had recorded the page's nine facts; the concept card carried five and the
questions drew on all nine, so a child could not answer from what they had read. Learning-design rule: "A
question is answerable from what the child just read, not from general knowledge."

This measures that gap from the chapter sources, not from memory:

  * a lesson's facts live in work/<book>/chNN/facts_raw.json, one entry per lesson with a title;
  * a lesson's cards live in work/<book>/chNN/ship/<n>.json;
  * a question is *covered* when the fact it tests is present in a concept/explain/passage card of the same
    lesson. The fact it tests is the chapter fact that best matches the question's answer or claim.

Repair is deterministic and only for the safe shape: one or two missing facts are appended to the last
concept card in the book's own words (the fact's `say`), **as their own paragraph**, with a key point
each. The paragraph break is load-bearing: `public/engine/activities/concept.js` turns each blank-line
paragraph into one spoken step of the card, so a sentence merged into an existing paragraph lengthens
that step until the way forward sits under the phone's edge (measured live: a 651-character paragraph
cut mid-sentence at 390x844). Three or more missing facts mean the lesson needs a new concept card,
which is written by hand from the fact list this tool prints — a machine should not invent a card title.

Usage:
  python3 tools/fact-coverage.py                 # whole catalogue, counts + worst lessons
  python3 tools/fact-coverage.py --book the-world-around-us-g3
  python3 tools/fact-coverage.py --apply --book the-world-around-us-g3   # safe appends only
  python3 tools/fact-coverage.py --json /tmp/fc.json
  python3 tools/fact-coverage.py --self-test     # fixtures prove it catches and spares
"""
import argparse
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK = os.path.join(ROOT, 'work')

STOP = set("""the a an and or but if then this that these those is are was were be been being it its of in on
at to for with from by as not no do does did has have had can could may might will would shall should you
your we our they their he him she her them there here what which who whom when where why how all any some
more most other another such only own same so than too very just also into over under after before between
during through above below up down out off again further once both each few many much s t don now d ll m o
re ve y ain aren couldn didn doesn hadn hasn haven isn ma mightn mustn needn shan shouldn wasn weren won
wouldn one two three four five six seven eight nine ten child children book page pages text picture see look
shows show because called call kind kinds type types thing things""".split())


def content(s):
    return [w for w in re.findall(r"[a-z]+", (s or '').lower()) if w not in STOP and len(w) >= 3]


def covered(word, concept_words):
    """A word counts as present when it, or a word sharing its first five letters, is on the cards."""
    if word in concept_words:
        return True
    p = word[:5]
    return any(c.startswith(p) or (len(c) >= 5 and word.startswith(c[:5])) for c in concept_words if len(c) >= 4)


def overlap(words, concept_words):
    if not words:
        return 0.0
    return sum(1 for w in words if covered(w, concept_words)) / len(words)


def card_text(activities):
    parts = []
    for a in activities:
        if a.get('type') in ('concept', 'explain', 'passage'):
            for k in ('title', 'body', 'keyPoints', 'points'):
                v = a.get(k)
                if isinstance(v, str):
                    parts.append(v)
                elif isinstance(v, list):
                    parts.extend(x if isinstance(x, str) else json.dumps(x, ensure_ascii=False) for x in v)
    return set(content(' '.join(parts)))


def claim_of(activity):
    """The statement the question expects a child to have read."""
    t = activity.get('type')
    if t == 'mcq' and isinstance(activity.get('answer'), int):
        opts = activity.get('options') or []
        if 0 <= activity['answer'] < len(opts):
            return opts[activity['answer']]
    elif t == 'fillblank':
        return ' '.join(activity.get('answers') or [])
    elif t == 'truefalse':
        return activity.get('explanation') or ''
    elif t == 'matchpairs':
        return ' '.join(f'{l} {r}' for l, r in (activity.get('pairs') or []))
    elif t == 'dragorder':
        return ' '.join(activity.get('items') or [])
    return ''


def best_fact(claim_words, facts):
    best, score = None, 0.0
    for f in facts:
        fw = set(content(f.get('say', '')))
        if not fw:
            continue
        s = sum(1 for w in claim_words if covered(w, fw)) / max(1, len(claim_words))
        if s > score:
            best, score = f, s
    return best, score


def analyse_lesson(activities, facts, min_score=0.6, min_cover=0.3):
    """Return [(activity_id, claim, fact)] for questions whose fact is not on any card."""
    cw = card_text(activities)
    missing = []
    for a in activities:
        if a.get('type') not in ('mcq', 'fillblank', 'truefalse', 'matchpairs', 'dragorder'):
            continue
        claim = claim_of(a)
        cwords = content(claim)
        if not cwords:
            continue
        fact, score = best_fact(cwords, facts)
        if not fact or score < min_score:
            continue
        fw = content(fact.get('say', ''))
        if overlap(fw, cw) < min_cover:
            missing.append((a.get('id'), claim, fact))
    # one row per fact, keep the first activity that needed it
    seen, uniq = set(), []
    for aid, claim, fact in missing:
        fid = fact.get('id') or fact.get('say')
        if fid in seen:
            continue
        seen.add(fid)
        uniq.append((aid, claim, fact))
    return uniq


def load_chapter(chdir):
    facts_path = os.path.join(chdir, 'facts_raw.json')
    if not os.path.exists(facts_path):
        return None
    try:
        facts = json.load(open(facts_path, encoding='utf-8')).get('lessons') or []
    except (json.JSONDecodeError, OSError):
        return None
    lessons = []
    for sp in sorted(glob.glob(os.path.join(chdir, 'ship', '*.json'))):
        try:
            d = json.load(open(sp, encoding='utf-8'))
        except (json.JSONDecodeError, OSError):
            continue
        if isinstance(d, dict) and d.get('activities'):
            lessons.append((sp, d))
    return {'facts': facts, 'lessons': lessons}


def facts_for_lesson(lesson, facts_list):
    title = (lesson.get('title') or '').strip().lower()
    for fl in facts_list:
        if (fl.get('title') or '').strip().lower() == title:
            return fl.get('facts') or []
    return []


def iter_books(only=None):
    for b in sorted(os.listdir(WORK)):
        if only and b != only:
            continue
        for chd in sorted(glob.glob(os.path.join(WORK, b, 'ch[0-9]*'))):
            if not os.path.isdir(chd):
                continue
            ch = load_chapter(chd)
            if ch:
                yield b, os.path.basename(chd), ch


def norm_sentence(s):
    return re.sub(r'[^a-z0-9]+', ' ', s.lower()).strip()


META_FACT = re.compile(
    r'\b(example table|the table|this table|the chart|the text|the page|the book|the lesson|'
    r'worksheet|the exercise|exercise \d|the activity|the picture)\b', re.I)

# A concept card speaks one paragraph per step, and once a lesson is past a third of its way through it shows
# two paragraphs together. Measured at 390x844 with tools/len-probe.mjs: 300/400/460 characters fit exactly,
# 520 costs 39 px of scroll, 560 costs 69 and 650 costs 161. So a card whose body passes ~480 characters starts
# asking a child to scroll, and --apply reports those instead of quietly making a tall card taller.
STEP_BUDGET = 480


def is_meta_fact(say):
    """A fact about the book's own furniture is not content: appending it would teach the worksheet."""
    return bool(META_FACT.search(say or ''))


def apply_append(lesson, facts):
    """Append up to two missing facts to the last concept card. Returns a description or None."""
    concepts = [a for a in lesson['activities'] if a.get('type') == 'concept']
    if not concepts:
        return None
    card = concepts[-1]
    body = card.get('body') or ''
    have = norm_sentence(body + ' ' + ' '.join(card.get('keyPoints') or []))
    added = []
    for f in facts:
        say = (f.get('say') or '').strip()
        if not say:
            continue
        if norm_sentence(say) and norm_sentence(say) in have:
            continue
        body = (body.rstrip() + '\n\n' + say).strip()
        kp = card.setdefault('keyPoints', [])
        if norm_sentence(say) not in ' '.join(norm_sentence(k) for k in kp):
            kp.append(say)
        have = norm_sentence(body + ' ' + ' '.join(kp))
        added.append(say)
    if not added:
        return None
    card['body'] = re.sub(r'[ \t]+', ' ', body).strip()
    card['body'] = re.sub(r'\n{3,}', '\n\n', card['body'])
    return added


def run(only=None, apply=False, as_json=None, quiet=False):
    report = {'lessons': 0, 'flagged': 0, 'questions': 0, 'applied': 0, 'needs_card': [], 'books': {}}
    rows = []
    for book, ch, data in iter_books(only):
        for sp, lesson in data['lessons']:
            facts = facts_for_lesson(lesson, data['facts'])
            if not facts:
                continue
            report['lessons'] += 1
            miss = analyse_lesson(lesson['activities'], facts)
            if not miss:
                continue
            report['flagged'] += 1
            report['questions'] += len(miss)
            report['books'][book] = report['books'].get(book, 0) + 1
            row = {'book': book, 'chapter': ch, 'lesson': lesson.get('id'), 'title': lesson.get('title'),
                   'file': os.path.relpath(sp, ROOT), 'missing': [
                       {'activity': aid, 'claim': claim, 'fact': f.get('id'), 'say': f.get('say')}
                       for aid, claim, f in miss]}
            rows.append(row)
            if apply:
                meta = [f for _, _, f in miss if is_meta_fact(f.get('say'))]
                if meta or len(miss) > 2:
                    report['needs_card'].append(row)
                else:
                    added = apply_append(lesson, [f for _, _, f in miss])
                    if added:
                        cards = [x for x in lesson['activities'] if x.get('type') == 'concept']
                        body = cards[-1].get('body') or ''
                        # The step is one blank-line paragraph, not the whole card: concept.js speaks a
                        # paragraph per step, so `max` is the honest measure and `len(body)` over-reports
                        # every card that already had two short paragraphs.
                        row['body_len'] = len(body)
                        row['step_len'] = max((len(p) for p in body.split('\n\n')), default=0)
                        with open(sp, 'w', encoding='utf-8') as fh:
                            json.dump(lesson, fh, ensure_ascii=False, indent=1)
                            fh.write('\n')
                        report['applied'] += 1
                        if not quiet:
                            print(f'  appended to {row["file"]}: {" | ".join(added)}')
    rows.sort(key=lambda r: -len(r['missing']))
    report['worst'] = rows[:12]
    if apply:
        report['tall'] = [r for r in rows if r.get('step_len', 0) > STEP_BUDGET]
    if as_json:
        json.dump(report, open(as_json, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    if not quiet:
        print(f"lessons checked: {report['lessons']}  flagged: {report['flagged']}  unanswerable questions: {report['questions']}")
        for b, n in sorted(report['books'].items(), key=lambda kv: -kv[1])[:12]:
            print(f'  {b}: {n}')
        print('worst first:')
        for r in rows[:10]:
            print(f"  {r['file']}  {r['lesson']}  ({len(r['missing'])})")
            for m in r['missing'][:3]:
                print(f"     {m['activity']}: {m['fact']} - {m['say']}")
        if apply:
            print(f"applied: {report['applied']} lessons, needs a new card: {len(report['needs_card'])}")
            for r in report['needs_card']:
                print(f"  needs card: {r['file']}  {r['lesson']}  facts {[m['fact'] for m in r['missing']]}")
            tall = report.get('tall') or []
            if tall:
                print(f"tall after append (one spoken step over {STEP_BUDGET} chars — measured to scroll at "
                      f"390x844; write a second card when quality allows): {len(tall)}")
                for r in tall:
                    print(f"  tall: {r['lesson']}  longest paragraph {r['step_len']} chars (card {r['body_len']})")
    return report


def self_test():
    facts = [{'id': '6.1', 'say': 'The main parts of a plant include roots, stems, leaves, flowers, fruits and seeds.'},
             {'id': '6.6', 'say': 'Sugar is produced from the sugar cane stem.'},
             {'id': '6.7', 'say': 'Bamboo is the tallest kind of grass.'},
             {'id': '6.8', 'say': 'A Rafflesia flower is found in Mizoram.'}]
    taught = {'type': 'concept', 'id': 'a1', 'title': 'Plants and Their Bark',
              'body': 'The main parts of a plant are roots, stems, leaves, flowers, fruits and seeds. Bark is the hard outer covering of a tree trunk.',
              'keyPoints': ['Bark covers a tree trunk.']}
    q_ok = {'type': 'mcq', 'id': 'a2', 'prompt': 'Which one is a main part of a plant?',
            'options': ['Bark', 'Sugar', 'Roots', 'Umbrella'], 'answer': 2}
    q_bad = {'type': 'mcq', 'id': 'a9', 'prompt': 'Which statement about bamboo or the Rafflesia is true?',
             'options': ['Rafflesia is the tallest kind of grass.', 'Bamboo is the tallest kind of grass.',
                         'Bamboo is the biggest kind of flower.', 'Rafflesia is the biggest kind of grass.'], 'answer': 1}
    miss = analyse_lesson([taught, q_ok, q_bad], facts)
    ids = {m[0] for m in miss}
    assert 'a9' in ids, 'self-test: the bamboo card was not caught'
    assert 'a2' not in ids, 'self-test: a taught fact was flagged'
    # after the fix the same card is clean
    fixed = dict(taught)
    fixed['body'] = taught['body'] + ' Sugar is produced from the sugar cane stem. Bamboo is the tallest kind of grass. A Rafflesia flower is found in Mizoram.'
    assert not analyse_lesson([fixed, q_ok, q_bad], facts), 'self-test: a repaired card is still flagged'
    # An append must land as its own paragraph: a concept card speaks one paragraph per step, so a merged
    # sentence makes one overlong step and pushes Next under the fold (measured at 390x844).
    card = {'type': 'concept', 'id': 'x', 'title': 'Bark',
            'body': 'Bark is the hard outer covering of a tree trunk.', 'keyPoints': ['Bark covers a tree trunk.']}
    added = apply_append({'activities': [card]}, [{'say': 'Bamboo is the tallest kind of grass.'}])
    assert added == ['Bamboo is the tallest kind of grass.'], added
    assert card['body'].endswith('\n\nBamboo is the tallest kind of grass.'), card['body']
    print('self-test ok: 1/1 unanswerable caught, 1/1 taught left alone, repaired card clean, append is its own paragraph')
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--book')
    ap.add_argument('--apply', action='store_true')
    ap.add_argument('--json')
    ap.add_argument('--self-test', action='store_true')
    ap.add_argument('--quiet', action='store_true')
    args = ap.parse_args()
    if args.self_test:
        return self_test()
    report = run(only=args.book, apply=args.apply, as_json=args.json, quiet=args.quiet)
    if args.apply:
        return 0
    return 1 if report['flagged'] else 0


if __name__ == '__main__':
    sys.exit(main())
