#!/usr/bin/env python3
"""Apply the question critic's fixes to the lesson sources that build the packs.

The critic reads questions and writes work/qa/question-fixes/<book>/<question-id>.json. Nothing used to
read those files, so a written fix could sit there forever and never reach a child. This is the missing
step: it copies each fix into the lesson source, refusing to touch a question whose current text is not
the text the critic saw.

Four source shapes carry a pack question:
  work/<book>/chNN/ship/<n>.json        a card as written (ids ch1-l1-a5)
  work/<book>/chNN/deep.json[<n>].questions[j]        pack id <lesson>-d{j+1}
  work/<book>/chNN/deep.json[<n>].extras.case.questions[j]   pack id <lesson>-x{j+1}
  work/<book>/chNN/deep.json[<n>].extras.assertion[j]        pack id <lesson>-r{j+1}

Deep and case questions carry a per-option `why`, which is what the app shows a child who picks a wrong
option, so a fix for one of those may carry `after.why` (one line per option, the correct slot may be
null and falls back to `after.explanation`).

  python3 tools/apply-question-fixes.py english-g10 --dry     # say what would change
  python3 tools/apply-question-fixes.py english-g10           # write the lesson sources
  python3 tools/apply-question-fixes.py --all                 # every book with fixes waiting

It edits sources only. Publishing is the integrator's job: tools/publish.py rebuilds every book from
work/, so an applied fix goes live on the next publish and the critic checks it there.

The build reshuffles options with a seeded shuffle per question id (assemble-pack.py), so the option
order written here is not the order a child sees; the answer index is what matters.

Exit codes: 0 every fix applied or already applied, 1 something did not match (nothing written for it),
2 usage.
"""
import argparse
import glob
import json
import os
import re
import sys
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIXES = f'{ROOT}/work/qa/question-fixes'
# Three books replay work/plain/<pack>.json on every build; an edit only in ship/ is reverted there.
PLAIN = ('class6-science', 'class6-sst', 'mathematics-g6')
# A pack id is not always the directory name: the Class 6 books were built under short names
# (tools/subjects.py `work`) and kept them, so class6-science writes to work/science.
WORK_DIR = {'class6-science': 'science', 'class6-sst': 'sst6'}
# The build rewrites a few phrases in prose ("in this lesson" -> "in this text"). Normalise before comparing.
BUILD_PHRASES = ((r'\bin this lesson\b', 'in this text'), (r'\bthe lesson says\b', 'the text says'))


def work_dir(book):
    """The directory this pack's sources actually live in (see WORK_DIR)."""
    name = WORK_DIR.get(book, book)
    return f'{ROOT}/work/{name}'


def source_files(book):
    files = sorted(glob.glob(f'{work_dir(book)}/ch*/ship/*.json'))
    if book in PLAIN:
        plain = f'{ROOT}/work/plain/{book}.json'
        if os.path.exists(plain):
            files.append(plain)
    return files


def normalise(text):
    text = (text or '').strip()
    # The pack build writes Devanagari in NFC; a source file may hold the same word as a base letter
    # plus a combining nukta (बड़ा against बड़ा). They are the same word, and refusing a fix over that
    # difference lost two of the 24 hindi-g1 fixes on 4 Dec (defect 226).
    text = unicodedata.normalize('NFC', text)
    for pattern, replacement in BUILD_PHRASES:
        text = re.sub(pattern, replacement, text, flags=re.I)
    return text


def walk(node, out):
    if isinstance(node, dict):
        if isinstance(node.get('id'), str):
            out.append(node)
        for value in node.values():
            walk(value, out)
    elif isinstance(node, list):
        for value in node:
            walk(value, out)


def short_id(book, qid):
    """The lesson-local id a source file uses (`ch4-l6-a7`), whatever prefix the pack carries.

    Class 6 science numbers its questions `science-ch4-l6-a7` while the pack is called
    `class6-science`, so stripping the pack name alone leaves the whole id alone and every fix
    reports 'missing'.
    """
    for prefix in (f'{book}-', f'{WORK_DIR.get(book, book)}-'):
        if qid.startswith(prefix):
            return qid[len(prefix):]
    match = re.match(r'^[a-z][a-z-]*-?(ch\d+.*)$', qid)
    return match.group(1) if match else qid


def deep_slots(book, short):
    """Every deep.json record that can hold this pack id: (path, container, key, kind)."""
    match = re.match(r'^(?P<lesson>ch\d+-l\d+|ch\d+)(?P<kind>-[dxr])(?P<num>\d+)$', short)
    if not match:
        return []
    lesson, kind, num = match.group('lesson'), match.group('kind'), int(match.group('num')) - 1
    chapter = int(re.match(r'ch(\d+)', lesson).group(1))
    out = []
    for path in (f'{work_dir(book)}/ch{chapter:02d}/deep.json',):
        if not os.path.exists(path):
            continue
        data = json.load(open(path))
        key = lesson.split('-l')[-1] if '-l' in lesson else None
        record = data.get(key) if key else None
        if not isinstance(record, dict):
            continue
        extras = record.get('extras') or {}
        if kind == '-d':
            out.append((path, data, (record, 'questions', num), 'deep'))
        elif kind == '-x':
            case = extras.get('case') or {}
            out.append((path, data, (case, 'questions', num), 'case'))
        else:
            out.append((path, data, (extras, 'assertion', num), 'assertion'))
    return out


def exam_slots(book, short, before):
    """A chapter-exam question (`ch2-exam-x1`) is assembled from a lesson's case record.

    The pack id says `exam`, so it cannot be counted back to a lesson. The chapter's deep.json holds
    every lesson's case and deep questions, so find the one whose prompt is the text the critic saw.
    That is a stronger match than an index anyway: it cannot land on a different question.
    """
    match = re.match(r'^ch(\d+)-(?:exam|boss)(?P<kind>-[dxr])\d+$', short)
    if not match:
        return []
    chapter, kind = int(match.group(1)), match.group('kind')
    path = f'{work_dir(book)}/ch{chapter:02d}/deep.json'
    if not os.path.exists(path):
        return []
    data = json.load(open(path))
    wanted = normalise((before or {}).get('prompt'))
    out = []
    for key, record in data.items():
        if not isinstance(record, dict):
            continue
        extras = record.get('extras') or {}
        if kind == '-x':
            container, field, label = extras.get('case') or {}, 'questions', 'case'
        elif kind == '-r':
            container, field, label = extras, 'assertion', 'assertion'
        else:
            container, field, label = record, 'questions', 'deep'
        for item in container.get(field) or []:
            if isinstance(item, dict) and normalise(item.get('prompt')) == wanted:
                out.append((path, data, (container, field, container[field].index(item)), label))
    return out


def current_of(shape):
    """The dict holding prompt/options/answer for a located slot."""
    item = shape['item']
    return item


def locate(book, qid, before=None):
    """Every place this pack question's source lives: list of dicts with kind, item, save."""
    short = short_id(book, qid)
    found = []
    for path in source_files(book):
        data = json.load(open(path))
        nodes = []
        walk(data, nodes)
        for activity in nodes:
            if activity.get('id') in (qid, short) and activity.get('type') in ('mcq', 'truefalse', 'fillblank'):
                found.append({'kind': 'card', 'item': activity, 'save': (path, data)})
    for path, data, (container, key, index), kind in deep_slots(book, short):
        items = container.get(key) or []
        if 0 <= index < len(items) and isinstance(items[index], dict):
            found.append({'kind': kind, 'item': items[index], 'save': (path, data)})
    if not found and before:
        for path, data, (container, key, index), kind in exam_slots(book, short, before):
            items = container.get(key) or []
            if 0 <= index < len(items) and isinstance(items[index], dict):
                found.append({'kind': kind, 'item': items[index], 'save': (path, data)})
    return found


def after_kind(after):
    """Which card shape an `after` block is written for.

    mcq       - after.options (2-4 strings) + after.answer (int index)
    truefalse - after.answer is JSON true/false, no options
    fillblank - after.answers (list of accepted strings), blank marked `______` in the prompt,
                optional after.hint
    A truefalse pack card carries a real bool and a fillblank card a list, so the shape is read off
    the record itself and never guessed from the id.
    """
    if isinstance(after.get('options'), list):
        return 'mcq'
    if isinstance(after.get('answers'), list):
        return 'fillblank'
    if isinstance(after.get('answer'), bool):
        return 'truefalse'
    return 'mcq'


def same_answers(current, wanted):
    cur = [str(x).strip().casefold() for x in (current or [])]
    want = [str(x).strip().casefold() for x in (wanted or [])]
    return bool(want) and sorted(cur) == sorted(want)


def answers_same(item, after):
    """Does the source card already carry the answer the fix asks for, in its own card type?"""
    kind = after_kind(after)
    if kind == 'truefalse':
        return isinstance(item.get('answer'), bool) and item['answer'] == after.get('answer')
    if kind == 'fillblank':
        return same_answers(item.get('answers'), after.get('answers'))
    return (same_options(item, after.get('options') or [])
            and (item.get('options') or [None])[item.get('answer')] == after['options'][after['answer']])


def same_options(item, wanted):
    current = item.get('options') or []
    if len(current) != len(wanted):
        return False
    return sorted(map(str, current)) == sorted(map(str, wanted))


def overlap(item, wanted):
    """How many of the critic's options survive in the source word for word.

    A PLAIN book keeps two copies of a card: the ship source as written, and work/plain/<pack>.json,
    which the build replays over the pack after the 'plain English' pass has rewritten words inside
    options ("One huge map on a wall" -> "One big map on a wall"). Both copies carry the same card, so
    the strict all-options test refused every fix in class6-sst on 30 Nov while the question was
    plainly the right one. The prompt and the correct answer still have to match exactly.
    """
    current = {str(x).strip() for x in (item.get('options') or [])}
    return sum(1 for x in (wanted or []) if str(x).strip() in current)


def matches(item, before):
    if normalise(item.get('prompt')) != normalise(before.get('prompt')):
        return False
    ctype = item.get('type')
    if ctype == 'truefalse':
        return isinstance(before.get('answer'), bool) and item.get('answer') == before.get('answer')
    if ctype == 'fillblank':
        return same_answers(item.get('answers'), before.get('answers'))
    wanted = before.get('options') or []
    if len(item.get('options') or []) != len(wanted):
        return False
    options = item.get('options') or []
    answer = item.get('answer')
    if not isinstance(answer, int) or not 0 <= answer < len(options):
        return False
    if options[answer] != wanted[before.get('answer')]:
        return False
    # Same prompt, same correct option, same option count: the rest must still be recognisably this
    # card, not a different question that happens to share a stem.
    return overlap(item, wanted) * 2 >= len(wanted)


def already(item, after):
    kind = after_kind(after)
    if kind != 'mcq':
        if (normalise(item.get('prompt')) != normalise(after.get('prompt'))
                or not answers_same(item, after)):
            return False
        if kind == 'fillblank' and after.get('hint') and normalise(item.get('hint')) != normalise(after['hint']):
            return False
        return normalise(item.get('explanation')) == normalise(after['explanation'])
    if (normalise(item.get('prompt')) != normalise(after.get('prompt'))
            or not same_options(item, after.get('options') or [])
            or (item.get('options') or [None])[item.get('answer')] != after['options'][after['answer']]):
        return False
    why = item.get('why')
    if isinstance(why, list):      # deep and case cards: the correct slot must carry the explanation
        return why[item['answer']] == after['explanation']
    if isinstance(why, str):       # assertion-reason cards carry the explanation as one why line
        return normalise(why) == normalise(after['explanation'])
    # A ship card carries its feedback in `explanation`, and the first apply can land while a later pass
    # corrects only that line: compare it too, or the correction is reported "already in place" and dropped.
    if 'explanation' in item:
        if normalise(item.get('explanation')) != normalise(after['explanation']):
            return False
        why = after.get('why')
        if isinstance(why, dict):
            want = {option: why[option] for option in after['options']
                    if option != after['options'][after['answer']] and why.get(option)}
            return (item.get('why') or {}) == want
        if isinstance(item.get('why'), dict):
            valid = set(after['options']) - {after['options'][after['answer']]}
            return all(k in valid and v for k, v in item['why'].items())
        return True
    return True


def explanation_rewritten(item, record):
    """Card already holds the fix's question, answer and per-option lines, and its explanation has since
    been rewritten by another pass (plain English, a richer-reason run) into something other than the
    card the fix was written against. The fix is in place; re-writing its shorter line would undo the
    later improvement on every run (#450: 4 fixes re-applied each publish for exactly this)."""
    after, before = record['after'], record.get('before') or {}
    kind = after_kind(after)
    if kind != 'mcq':
        if (normalise(item.get('prompt')) != normalise(after.get('prompt'))
                or not answers_same(item, after)):
            return False
        cur = normalise(item.get('explanation') or '')
        return cur != normalise(after['explanation']) and cur != normalise(before.get('explanation') or '')
    if (normalise(item.get('prompt')) != normalise(after.get('prompt'))
            or not same_options(item, after.get('options') or [])
            or (item.get('options') or [None])[item.get('answer')] != after['options'][after['answer']]):
        return False
    why = item.get('why')
    if isinstance(why, list):
        ans = item.get('answer')
        if not isinstance(ans, int) or not 0 <= ans < len(why):
            return False
        current = why[ans]
    elif isinstance(why, str):
        current = why
    else:
        want_why = after.get('why')
        if isinstance(want_why, dict):
            want = {option: want_why[option] for option in after['options']
                    if option != after['options'][after['answer']] and want_why.get(option)}
            if (item.get('why') or {}) != want:
                return False
        current = item.get('explanation') or ''
    cur = normalise(current)
    return cur != normalise(after['explanation']) and cur != normalise(before.get('explanation') or '')


def explanation_in_place(item, after):
    """Is this slot already carrying the fix's feedback, even if the card's words have drifted since?

    A plain-English pass and a later option edit can leave the source with the right explanation but a
    prompt or options the fix file never saw; `already()` then says no and the file is refused on every
    run forever (7 g7 files did exactly this). Same question, same feedback line: nothing left to write.
    """
    why = item.get('why')
    if after_kind(after) != 'mcq':
        return normalise(item.get('explanation') or '') == normalise(after['explanation'])
    if isinstance(why, list):
        answer = item.get('answer')
        if not isinstance(answer, int) or not 0 <= answer < len(why):
            return False
        return why[answer] == after['explanation']
    if isinstance(why, str):
        return normalise(why) == normalise(after['explanation'])
    return normalise(item.get('explanation') or '') == normalise(after['explanation'])


def write(slot, after):
    item = slot['item']
    kind = after_kind(after)
    if kind == 'truefalse':
        item['prompt'] = after['prompt']
        item['answer'] = bool(after['answer'])
        item['explanation'] = after['explanation']
        item.pop('options', None)
        item.pop('why', None)
        json.dump(slot['save'][1], open(slot['save'][0], 'w'), indent=1, ensure_ascii=False)
        return
    if kind == 'fillblank':
        item['prompt'] = after['prompt']
        item['answers'] = [str(a).strip() for a in after['answers']]
        if isinstance(after.get('hint'), str) and after['hint'].strip():
            item['hint'] = after['hint']
        item['explanation'] = after['explanation']
        item.pop('options', None)
        item.pop('why', None)
        json.dump(slot['save'][1], open(slot['save'][0], 'w'), indent=1, ensure_ascii=False)
        return
    item['prompt'] = after['prompt']
    item['options'] = list(after['options'])
    item['answer'] = after['answer']
    if slot['kind'] == 'card':
        item['explanation'] = after['explanation']
        # In-lesson cards can carry the same per-option `why` a deep card does, keyed by the wrong
        # option's text; the app shows that line under the option a child picked. The critic writes the
        # lines for a rewritten card so a new distractor is not left with no feedback at all.
        why = after.get('why')
        if isinstance(why, dict):
            item['why'] = {option: why[option] for option in after['options']
                           if option != after['options'][after['answer']] and why.get(option)}
        elif isinstance(item.get('why'), dict):
            valid = set(after['options']) - {after['options'][after['answer']]}
            kept = {k: v for k, v in item['why'].items() if k in valid and v}
            if kept:
                item['why'] = kept
            else:
                item.pop('why', None)
    elif slot['kind'] == 'assertion':
        item['why'] = after['explanation']
    else:
        why = after.get('why')
        if isinstance(why, dict):
            # One line per option, keyed by the option text; a missing line falls back to the summary and
            # the correct slot always carries it. A dict must be turned into a list here: the length check
            # below counts keys, and enumerate() over a dict yields its keys, which would have written the
            # option text itself into the child's feedback (defect 118, 30 Nov).
            why = [why.get(option) or (after['explanation'] if i == after['answer'] else '')
                   for i, option in enumerate(after['options'])]
        if not why:
            keep = {option: item.get('why', [])[i] for i, option in enumerate(item.get('options') or [])
                    if i < len(item.get('why') or []) and option in after['options']}
            why = [after['explanation'] if i == after['answer'] else keep.get(option, '')
                   for i, option in enumerate(after['options'])]
        if len(why) != len(after['options']):
            raise SystemExit(f'after.why must have one line per option: {after["prompt"]!r}')
        why = [after['explanation'] if i == after['answer'] else (line or '') for i, line in enumerate(why)]
        item['why'] = list(why)
    path, data = slot['save']
    json.dump(data, open(path, 'w'), indent=1, ensure_ascii=False)


def holds_after(item, after):
    if after_kind(after) != 'mcq':
        return normalise(item.get('prompt')) == normalise(after.get('prompt')) and answers_same(item, after)
    return (normalise(item.get('prompt')) == normalise(after.get('prompt'))
            and same_options(item, after.get('options') or [])
            and (item.get('options') or [None])[item.get('answer')] == after['options'][after['answer']])


def plain_store(book):
    """(path, data) for work/plain/<pack>.json, the rewrites assemble-pack replays after the build."""
    path = f'{ROOT}/work/plain/{book}.json'
    if not os.path.exists(path):
        return None, None
    return path, json.load(open(path))


def plain_rewrote(book, item, before):
    """True when this source card's text was rewritten by the plain-English pass into the text the critic read.

    work/plain/<pack>.json is keyed by the card's own prompt as written, and its value carries the prompt the
    pack actually ships. So a card whose ship prompt is P and whose plain entry {P: {prompt: B}} is the card
    the critic saw as B. Without this check every fix to a PLAIN book was refused as 'not the text the critic
    saw' on 30 Nov, even though ship and plain were the same question twice.
    """
    _, store = plain_store(book)
    if not store:
        return False
    entry = (store.get('cards') or {}).get(item.get('prompt') or '')
    return bool(entry) and normalise(entry.get('prompt')) == normalise(before.get('prompt'))


def drop_plain(book, prompts):
    """Remove the plain-English rewrites keyed by these prompts, so a replaced card cannot be reverted at build."""
    path, store = plain_store(book)
    if not store or not path:
        return 0
    cards = store.get('cards') or {}
    gone = [key for key in prompts if key in cards]
    for key in gone:
        del cards[key]
    if gone:
        json.dump(store, open(path, 'w'), indent=0, ensure_ascii=False)
    return len(gone)


def unfair_after(after):
    kind = after_kind(after)
    if kind == 'truefalse':
        if not isinstance(after.get('answer'), bool):
            return 'truefalse answer must be JSON true or false'
        if after.get('options'):
            return 'truefalse must carry no options'
        return None
    if kind == 'fillblank':
        ans = after.get('answers')
        if not ans or not all(isinstance(a, str) and a.strip() for a in ans):
            return 'fillblank needs a non-empty answers list of non-empty strings'
        if '_' not in (after.get('prompt') or ''):
            return 'fillblank prompt has no blank (use ______)'
        if after.get('options'):
            return 'fillblank must carry no options'
        return None
    opts = after.get('options') or []
    ans = after.get('answer')
    if not isinstance(ans, int) or not 0 <= ans < len(opts):
        return 'bad answer index'
    right = opts[ans]
    rest = [x for i, x in enumerate(opts) if i != ans]
    if rest and len(right) > 25 and len(right) > 1.6 * max(map(len, rest)):
        return 'answer is the longest by far (>1.6x, assemble-pack will drop this card)'
    return None


def apply_fix(book, record, dry):
    qid = record['id']
    if record.get('after') is None:
        # A card the lesson's own source cannot support: the critic writes what is missing instead of
        # inventing a question. Nothing to apply, and not a failure.
        return 'needs-source', f'{qid}: {record["lesson"]} ({record.get("needs-source", "")[:80]})'
    bad_reason = unfair_after(record['after'])
    if bad_reason:
        return 'unfair', f'{qid}: {bad_reason}'
    slots = locate(book, qid, record.get('before'))
    if not slots:
        return 'missing', f'{qid}: no source question with this id in {os.path.relpath(work_dir(book), ROOT)}'
    kind = after_kind(record['after'])
    for slot in slots:
        if slot['kind'] == 'card' and slot['item'].get('type') in ('mcq', 'truefalse', 'fillblank') \
                and slot['item']['type'] != kind:
            return 'shapemismatch', (f'{qid}: record is written for {kind} but the card on main is '
                                     f'{slot["item"]["type"]}')
        if slot['kind'] != 'card' and kind != 'mcq':
            return 'shapemismatch', f'{qid}: a {kind} record can only rewrite an in-lesson card'
    # A computed card is rendered from `gen.template` with fresh parameters (d, gaps, ...) filled in, so the
    # options and answer a child sees are regenerated for that instance. Writing the critic's static prompt,
    # options and why over it leaves the old template in place with numbers for one instance: the why keys
    # then no longer match the options and the card is dropped at assemble (mathematics-g6-ch1-l1-c7,
    # 17 Dec, took the build from 39,279 to 39,278 questions). Leave computed cards alone until a fix can
    # rewrite the template itself; the critic should not be asked to score them statically.
    if any(slot['kind'] == 'card' and slot['item'].get('gen') for slot in slots):
        return 'computed', f'{qid}: computed card (gen template) — static rewrite would go stale, skipped'
    if all(already(slot['item'], record['after']) for slot in slots):
        return 'already', f'{qid}: {record["lesson"]}'
    if all(normalise(slot['item'].get('prompt')) == normalise(record['after']['prompt'])
           and explanation_in_place(slot['item'], record['after']) for slot in slots):
        return 'already', f'{qid}: {record["lesson"]} (feedback already in place; card wording drifted since)'
    if all(explanation_rewritten(slot['item'], record) for slot in slots):
        return 'already', f'{qid}: {record["lesson"]} (card holds the fix; explanation rewritten richer since)'
    # Either the critic's text is still there, or an earlier run already wrote the question and left only
    # the per-option feedback to fill in. A source holding neither is somebody else's edit: refuse it.
    #
    # One id can live in two files for a PLAIN book (the ship card as written, and the same card after
    # work/plain's 'plain English' pass, which is the copy the build actually ships). The two differ in
    # wording, so only one of them can equal the text the critic read. It is enough that one does: the
    # question is then confirmed, and every copy of it must be written or the stale one wins at build.
    ok = [slot for slot in slots
          if holds_after(slot['item'], record['after']) or matches(slot['item'], record['before'])
          or plain_rewrote(book, slot['item'], record['before'])]
    if not ok:
        bad = slots[0]
        return 'mismatch', (f'{qid}: {os.path.relpath(bad["save"][0], ROOT)} does not hold the text '
                            f'the critic saw; refusing to overwrite')
    stale = [slot['item'].get('prompt') for slot in slots if slot['kind'] == 'card']
    if not dry:
        for slot in slots:
            write(slot, record['after'])
        drop_plain(book, stale)
    return 'applied', f'{qid}: {record["lesson"]} ({len(slots)} source)'


def books_with_fixes():
    if not os.path.isdir(FIXES):
        return []
    return sorted(name for name in os.listdir(FIXES) if os.path.isdir(os.path.join(FIXES, name)))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('book', nargs='?')
    parser.add_argument('--all', action='store_true')
    parser.add_argument('--dry', action='store_true')
    args = parser.parse_args()
    if bool(args.book) == bool(args.all):
        parser.error('name one book, or --all')

    books = books_with_fixes() if args.all else [args.book]
    tally = {'applied': 0, 'already': 0, 'missing': 0, 'mismatch': 0, 'needs-source': 0, 'unfair': 0,
             'computed': 0, 'shapemismatch': 0}
    for book in books:
        records = [json.load(open(path)) for path in sorted(glob.glob(f'{FIXES}/{book}/*.json'))]
        if not records:
            continue
        print(f'{book}: {len(records)} fix(es)')
        for record in records:
            state, detail = apply_fix(book, record, args.dry)
            tally[state] += 1
            print(f'  {state:8} {detail}')
    verb = 'would apply' if args.dry else 'applied'
    print(f'{verb} {tally["applied"]}, already in place {tally["already"]}, '
          f'needs source {tally["needs-source"]}, '
          f'missing {tally["missing"]}, refused {tally["mismatch"]}, unfair {tally["unfair"]}, '
          f'computed {tally["computed"]}, shape mismatch {tally["shapemismatch"]}')
    return 1 if (tally['missing'] or tally['mismatch'] or tally['unfair']
                or tally['shapemismatch']) else 0


if __name__ == '__main__':
    sys.exit(main())
