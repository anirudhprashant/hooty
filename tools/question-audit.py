#!/usr/bin/env python3
"""Measure every question on hooty.org, and hand the worst ones to a reviewer.

38,996 questions is too many to read one at a time, and "it has an answer key" is not the standard. This
walks every pack, pulls every question, and scores each one on the things that can be checked without
opinion: is there feedback, is the feedback a reason, does the right answer sit in a predictable slot, is the
correct option the obvious longest one, does the same prompt appear twice, is the question just a definition
recall. Questions that pass all of that still need a reader, so `--sample` prints the ones a reviewer should
judge first, worst first.

  python3 tools/question-audit.py                     # whole site, summary per book
  python3 tools/question-audit.py --book maths-g4     # one book, with counts per fault
  python3 tools/question-audit.py --sample maths-g4 25    # 25 prompts to judge, worst first
  python3 tools/question-audit.py --json work/qa/questions.json

A fault here is a starting point for a human judgement, not a verdict. The lane that reads them decides.
"""
import argparse
import collections
import glob
import json
import os
import re
import statistics

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PACKS = f'{ROOT}/public/content/packs'
QUESTION_TYPES = {'mcq', 'fillblank', 'truefalse', 'matchpairs', 'dragorder'}

PLATITUDE = re.compile(r'^(try again|not quite|incorrect|wrong|no\b|read (it )?again|think again|'
                       r'better luck|oops|nope)[.!]?$', re.I)
RECALL = re.compile(r'^(what is|what are|which is|which (group|body|pair|name|organ|term|part|type|kind|state|country|city|river|planet|layer|unit|force|gas|metal|vitamin|mineral)\b|who is|who was|when (did|was|is)|where is|'
                    r'how many|how much|define|name the)\b', re.I)
# "What is half of 18?" and "How many do 5 children make?" open like a recall question but ask for a
# sum, and 87 of the 401 recall-only flags were of that kind. A digit plus an operation is arithmetic.
ARITH = re.compile(r'\b(add|adds|added|adding|subtract|subtracts|minus|plus|sum|total|altogether|'
                   r'half|double|twice|times|multiply|multiplied|divide|divided|multiplies)\b', re.I)
# The books are in English and Hindi. A Hindi explanation says "क्योंकि", not "because", so an English-only
# list scored every Hindi answer as giving no reason: hindi-g9 read as 100 faults per 100 questions.
REASON = re.compile(r'\b(because|since|so that|this means|that means|which means|this is why|that is why|'
                    r'which is why|therefore|as a result|'
                    r'for example|reason)\b|,\s*so\b|\.\s*so\b|'
                    r'क्योंकि|इसलिए|इसीलिए|इस कारण|कारण|अतः|जिससे|ताकि|'
                    r'ಏಕೆಂದರೆ|ಆದ್ದರಿಂದ|ಕಾರಣ', re.I)
# A sentence that says the answer is the answer is not a reason. tools/fix-right-why.py appended
# "That is why it is the answer." to 1,553 answers, and the word "why" inside it made REASON accept a
# card that explained nothing (V1 of the 22:00 verify pass). The stamp is cut out before the test, so
# no card can pass this check on it again.
CIRCULAR = re.compile(r'that is why it is the answer\.?', re.I)
# An assertion-reason item offers the same four lines to every child; two of them are the long "Both A and R
# are true" pair, so the longest-option test cannot tell the answer from the shape.
ASSERTION = re.compile(r'^(both a and r|a is (true|false)|a और r|a सही|a गलत)', re.I)

# A question that asks about order, sequence, a poem line or a letter/sound deliberately offers the same
# words in a different order: "पहले खाना, फिर कमाल" against "पहले कमाल, फिर खाना" is the whole skill, not
# a giveaway. Flagging those as permutations punished the Hindi-g1 poetry and phonics cards whose options
# are correct by design (11 flags in that book, 4 of them real order questions). 50 site-wide.
ORDERED = re.compile(r'क्रम|अक्षर|ध्वनि|सुनाई|कौन-सी पंक्ति|पहले.{0,30}फिर|'
                     r'which order|word order|\bsequence\b|\barrange\b|\bsteps?\b', re.I)

# For a comprehension question the reason for the answer often *is* the text: "The text says jets,
# helicopters and troop carriers roared over the Union Buildings." That teaches a child to point at
# the evidence, so it is not the same fault as a bare "Correct!" — but it is also not a causal
# explanation, so it is counted separately rather than waved through. Books are in English, Hindi
# and Kannada, so the evidence phrase is recognised in all three.
EVIDENCE = re.compile(
    r'\b(?:the|this) (?:text|passage|story|poem|chapter|line|paragraph|author|poet) '
    r'(?:says|states|tells|mentions|shows|describes|makes clear)\b'
    r'|\baccording to the (?:text|passage|story|poem|chapter|author)\b'
    r'|\b(?:in|from) the (?:text|passage|story|poem|chapter)\b'
    r'|पाठ में|कविता में|कहानी में|पाठ के अनुसार|कवि कहते|लेखक कहते'
    r'|ಪಾಠದಲ್ಲಿ|ಕವನದಲ್ಲಿ|ಕಥೆಯಲ್ಲಿ|ಪಾಠದ ಪ್ರಕಾರ', re.I)

# The book is not on the screen. A dragorder card whose ordering key is a page or a book position cannot
# be answered by a child holding a phone: 39 such cards shipped ("the order shown on page 6"), and
# figure-refs counts Table/Figure numbers, not page numbers, so neither gate saw them.
BOOK_ORDER = re.compile(r"\bpage\s*\d+\b|\bin (?:your|the) book\b|\bbook['\u2019]s? (?:instructions|page order)\b"
                        r'|\bpage order\b', re.I)
# The book as a speaker ("your book says", "the book asks you to") turns a teaching card into a pointer
# at a page the child does not have. Same family as #272's "the text says", which the tools did not
# cover for "book". Counted in its own section: it measures the remaining sweep, not one card's fault.
BOOK_VOICE = re.compile(r'\b(?:the|your|this) book (?:says|tells|asks|shows|uses|mentions|calls|gives|names|'
                        r'describes|lists|compares|marks|warns|divides|explains)\b'
                        r"|(?:the|your) book['\u2019]s (?:instructions|other name|page order|history)\b", re.I)


def questions(pack):
    for unit in pack.get('units', []):
        for chapter in unit.get('chapters', []):
            for lesson in chapter.get('lessons', []):
                for activity in lesson.get('activities', []):
                    kind = activity.get('type')
                    if kind in QUESTION_TYPES:
                        yield chapter.get('id'), lesson.get('id'), activity


def words(text):
    return len(re.findall(r'\S+', text or ''))


def per_option_why(activity, options):
    """The `why` lines the app shows under the option a child actually picked.

    Deep and case cards carry one line per option (a list, or a dict keyed by option text) and the app
    shows the chosen option's line; the explanation is the summary. Judging such a card by its
    explanation alone called 7 of 30 science-g10 questions faultless-but-flagged, so take the whole set.
    Returns a list aligned to options, or [] when the card has no usable per-option feedback.
    """
    why = activity.get('why')
    if isinstance(why, dict):
        lines = [why.get(option) for option in options]
    elif isinstance(why, list):
        lines = [why[i] if i < len(why) else None for i in range(len(options))]
    else:
        return []
    if len(lines) != len(options):
        return []
    # The build keeps the correct option's line in `explanation` and drops it from `why` (16,632 of
    # 16,763 cards carry no line for the answer slot), so an absent answer line is normal, not missing
    # feedback: fill it from the explanation, or every deep and case card is judged on the explanation
    # alone and counted as feedback-ignores-the-answer.
    answer = activity.get('answer')
    if isinstance(answer, int) and 0 <= answer < len(options) and not (lines[answer] or '').strip():
        lines[answer] = (activity.get('explanation') or '').strip() or None
    if not all(isinstance(line, str) and line.strip() for line in lines):
        return []
    return lines


def missing_wrong_lines(activity, options):
    """How many wrong options have no `why` line of their own.

    `per_option_why` gives up and returns [] as soon as one line is missing, so a card that explains
    its answer but nothing else read as fully covered and the child who picks a wrong option saw only
    the generic try-again sheet. The verifier found 557 of 1,655 wrong picks in the first Class 3 book
    with no line at all (verify 2026-12-07 19:00) while every audit read the card as covered. Counted
    per wrong option, the unit the child meets, and never for the answer slot: the build keeps that
    line in `explanation` by design.
    """
    why = activity.get('why')
    answer = activity.get('answer')
    if isinstance(answer, int) and 0 <= answer < len(options):
        if isinstance(why, dict):
            lines = [why.get(option) for option in options]
        elif isinstance(why, list):
            lines = [why[i] if i < len(why) else None for i in range(len(options))]
        else:
            return len(options) - 1
        return sum(1 for i, line in enumerate(lines)
                   if i != answer and not (isinstance(line, str) and line.strip()))
    return 0


def faults(activity, grade):
    """Every checkable thing wrong with one question. Empty list means nothing obvious is wrong."""
    out = []
    prompt = (activity.get('prompt') or activity.get('title') or '').strip()
    explanation = (activity.get('explanation') or '').strip()
    options = activity.get('options') or []

    if activity.get('type') == 'dragorder' and BOOK_ORDER.search(prompt):
        items = [str(i).strip() for i in activity.get('items') or []]
        # "Put these page numbers in order" gives the numbers on the card, so the order is answerable.
        if not items or not all(re.fullmatch(r'-?\d+', i) for i in items):
            out.append('page-order-key-offscreen')

    if activity.get('type') == 'mcq':
        answer = activity.get('answer')
        whys = per_option_why(activity, options)
        if not isinstance(answer, int) or not 0 <= answer < len(options):
            out.append('no-answer-key')
        # What the child sees after answering: the explanation, and on deep/case cards the line under
        # the option they picked. A card whose explanation is empty but whose option lines are all
        # there does give feedback.
        seen = explanation or ''
        if whys and isinstance(answer, int) and 0 <= answer < len(options):
            seen = ((explanation or '') + ' ' + (whys[answer] or '')).strip()
        if not seen:
            out.append('no-feedback')
        elif not explanation and whys:
            pass   # per-option lines only: judged on the chosen option's line below
        elif PLATITUDE.match(explanation) or words(explanation) < 6:
            out.append('feedback-is-not-a-reason')
        elif answer is not None and isinstance(answer, int) and options:
            key_words = [w.lower() for w in re.findall(r'[A-Za-z\u0900-\u097F\u0C80-\u0CFF]{4,}',
                                                       options[answer] if 0 <= answer < len(options) else '')]
            # Templated options (assertion-reason) share their words with every question of the type,
            # so word overlap there measures the template, not whether the feedback explains.
            templated_options = sum(1 for o in options if ASSERTION.match(str(o).strip())) >= 3
            if (key_words and not templated_options and not whys
                    and not any(w in explanation.lower() for w in key_words)
                    and not REASON.search(CIRCULAR.sub('', explanation))):
                out.append('feedback-ignores-the-answer')
        if seen and 'feedback-is-not-a-reason' not in out and not REASON.search(CIRCULAR.sub('', seen)):
            out.append('evidence-only' if EVIDENCE.search(seen) else 'no-reason-given')
        # A card can explain the right answer and still leave a wrong pick with nothing: the app
        # shows `why[option]`, so that child only meets the generic hint. Counted on its own line
        # so the hole the per-lesson 40% floor hid cannot hide again.
        if explanation and missing_wrong_lines(activity, options):
            out.append('no-line-on-wrong-option')
        lengths = [len(o) for o in options]
        templated = sum(1 for o in options if ASSERTION.match(str(o).strip())) >= 3
        # Bare numbers measure digit count, not wording. "12" against 6, 8 and 6 is the odd one out
        # and a child can spot it without doing the sum, so it still counts; but "13" against 1, 3 and
        # 11 is two digits like 11, and no shape gives it away. Same root as defect 29 (bare names).
        numeric = bool(options) and all(re.fullmatch(r'-?\d+(?:\.\d+)?', str(o).strip()) for o in options)
        if (not templated and answer is not None and isinstance(answer, int)
                and 0 <= answer < len(lengths) and lengths):
            others = [l for i, l in enumerate(lengths) if i != answer]
            if numeric:
                digit_sets = {len(str(o).strip().lstrip('-')) for o in options}
                if len(digit_sets) == 2 and len(str(options[answer]).strip().lstrip('-')) not in {
                        len(str(o).strip().lstrip('-')) for i, o in enumerate(options) if i != answer}:
                    out.append('answer-is-the-longest-option')
            # Compare the answer with the longest alternative, not the median of them: a child judging
            # "the longest option" compares it with the longest other choice. The median flagged cards
            # whose answer is not longest at all whenever two distractors were short — 816 of the 1,243
            # live flags at the 3 Dec build had a distractor longer than the keyed answer (46-char answer
            # beside a 44-char distractor, e.g.), because the median of three others sits on a short one.
            elif others and lengths[answer] > 1.4 * max(others):
                out.append('answer-is-the-longest-option')
        if len(set(o.strip().lower() for o in options)) < len(options):
            out.append('duplicate-options')
        # A multiple-choice card whose options are the same tokens in a different order ("2 × 2 × 2 × 7"
        # against "7 × 2 × 2") is not a question: every option is the same product, and only the shape
        # tells a child which one the key points at. Found live on mathematics-g6 ch5 l4. Right answers
        # that happen to be permutations are not caught by the duplicate-option test because the strings
        # differ.
        if (not templated and not ORDERED.search(prompt)
                and 2 <= len(options) <= 4 and all(str(o).strip() for o in options)):
            bags = {}
            for o in options:
                # Operators are tokens too: "19 + 54 = 73" and "54 − 19 = 73" have the same numbers but
                # are different calculations, and dropping +/− made the check call them a permutation
                # (mathematics-g3 ch4-l3-x1, 72 such option sets site-wide).
                toks = re.findall(r'[a-z0-9\u0900-\u097F]+|[+\-−–—×÷*/=<>]', str(o).lower())
                if len(toks) >= 2:
                    bags.setdefault(tuple(sorted(toks)), []).append(o)
            if any(len(v) > 1 for v in bags.values()):
                out.append('options-are-permutations')
        if any(not o.strip() for o in options):
            out.append('blank-option')
        if len(options) not in (2, 3, 4):
            out.append(f'{len(options)}-options')
    else:
        if not explanation:
            out.append('no-feedback')
        elif PLATITUDE.match(explanation) or words(explanation) < 6:
            out.append('feedback-is-not-a-reason')

    if (RECALL.match(prompt) and not REASON.search(prompt)
            and not (re.search(r'\d', prompt) and ARITH.search(prompt))):
        out.append('recall-only')
    if grade and grade.isdigit() and int(grade) <= 3 and words(prompt) > 24:
        out.append('too-long-for-the-grade')
    if words(prompt) > 60:
        out.append('very-long-prompt')
    return out


def corpus_voice(activity):
    """Child-facing text that speaks as the book instead of about the thing being taught."""
    fields = [activity[k] for k in ('prompt', 'title', 'body', 'hint', 'explanation')
              if isinstance(activity.get(k), str)]
    for k in ('items', 'options', 'steps', 'points', 'keyPoints'):
        fields += [v for v in activity.get(k) or [] if isinstance(v, str)]
    for pair in activity.get('pairs') or []:
        if isinstance(pair, list):
            fields += [str(x) for x in pair]
    why = activity.get('why')
    if isinstance(why, dict):
        fields += [v for v in why.values() if isinstance(v, str)]
    elif isinstance(why, list):
        fields += [v for v in why if isinstance(v, str)]
    return ['book-voice'] if any(BOOK_VOICE.search(f) for f in fields) else []


def audit(book_filter=None):
    rows, all_faults, all_voice = [], collections.Counter(), collections.Counter()
    for path in sorted(glob.glob(f'{PACKS}/*/pack.json')):
        pack = json.load(open(path))
        book = pack.get('id') or os.path.basename(os.path.dirname(path))
        if book_filter and book != book_filter:
            continue
        grade = str(pack.get('grade') or '')
        counts = collections.Counter()
        seen = collections.Counter()
        answers = collections.Counter()
        total = 0
        voice = collections.Counter()
        for chapter_id, lesson_id, activity in questions(pack):
            total += 1
            counts.update(faults(activity, grade))
            voice.update(corpus_voice(activity))
            # A repeat only matters inside one lesson: "match each thing with its description" is the
            # instruction for a different matchpairs card in every lesson, and counting it book-wide
            # reported 17 duplicates in english-g10 that a child never meets twice.
            prompt = (activity.get('prompt') or '').strip().lower()
            if prompt:
                seen[(lesson_id, prompt)] += 1
            if activity.get('type') == 'mcq' and isinstance(activity.get('answer'), int):
                answers[activity['answer']] += 1
        repeated = sum(n - 1 for n in seen.values() if n > 1)
        if repeated:
            counts['repeated-prompt'] = repeated
        if total:
            top = max(answers, key=answers.get) if answers else None
            if top is not None and answers[top] / max(1, sum(answers.values())) > 0.45:
                counts['answer-slot-bias'] = answers[top]
        all_faults.update(counts)
        all_voice.update(voice)
        rows.append({'book': book, 'grade': grade, 'questions': total, 'faults': dict(counts),
                     'voice': dict(voice)})
    return rows, all_faults, all_voice


def sample(book, limit):
    path = f'{PACKS}/{book}/pack.json'
    pack = json.load(open(path))
    grade = str(pack.get('grade') or '')
    scored = []
    for chapter_id, lesson_id, activity in questions(pack):
        problems = faults(activity, grade)
        scored.append((len(problems), chapter_id, lesson_id, activity, problems))
    scored.sort(key=lambda row: -row[0])
    for count, chapter_id, lesson_id, activity, problems in scored[:limit]:
        prompt = (activity.get('prompt') or '').strip()
        print(f'--- {activity.get("id")} ({lesson_id}) · {activity.get("type")} · {count} faults: '
              f'{", ".join(problems) or "none"}')
        print(f'    {prompt}')
        for index, option in enumerate(activity.get('options') or []):
            mark = '*' if index == activity.get('answer') else ' '
            print(f'  {mark} {option}')
        if activity.get('explanation'):
            print(f'    feedback: {activity["explanation"]}')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--book')
    parser.add_argument('--sample', nargs=2, metavar=('BOOK', 'N'))
    parser.add_argument('--json')
    args = parser.parse_args()

    if args.sample:
        sample(args.sample[0], int(args.sample[1]))
        return

    rows, totals, voice_totals = audit(args.book)
    if args.json:
        json.dump({'books': rows, 'totals': dict(totals), 'voice': dict(voice_totals)},
                  open(args.json, 'w'), indent=1)
    if args.book:
        for name, count in totals.most_common():
            print(f'{count:6} {name}')
        print(f'{sum(voice_totals.values()):6} book-voice (counted separately)')
        return
    questions_total = sum(row['questions'] for row in rows)
    print(f'{"book":22}{"Q":>6}{"faults":>8}{"per 100":>9}')
    for row in sorted(rows, key=lambda r: -sum(r['faults'].values())):
        faulted = sum(row['faults'].values())
        per100 = 100 * faulted / row['questions'] if row['questions'] else 0
        print(f'{row["book"]:22}{row["questions"]:>6}{faulted:>8}{per100:>8.0f}')
    print(f'{"TOTAL":22}{questions_total:>6}{sum(totals.values()):>8}')
    print()
    for name, count in totals.most_common():
        print(f'{count:7} {name}')
    if voice_totals:
        worst = sorted(((sum(r['voice'].values()), r['book']) for r in rows), reverse=True)
        print(f'\nbook-voice, counted separately ({sum(voice_totals.values())} cards site-wide; '
              f'worst {", ".join(f"{b} {n}" for n, b in worst[:5] if n)})')


if __name__ == '__main__':
    main()
