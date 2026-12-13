#!/usr/bin/env python3
"""Cut a Kannada KTBS book into its lessons, from the book's own page headers, and write the reading text.

A lesson starts on the page whose header carries `ಪಾಠ <number>`; the words before it are the lesson's title.
Everything between one start and the next belongs to that lesson. Damaged lines (a Nudi glyph the converter
could not place) are dropped rather than shipped, and each lesson records how much of it survived, so a thin
lesson is visible instead of quietly bad.

  python3 tools/ktbs-book.py --book kannada-g1        # cut it, write work/kannada-g1/kn/chNN.json
  python3 tools/ktbs-book.py --book kannada-g1 --show 3

Output is deliberately plain: one json per lesson with a title, the part and page range it came from, the clean
paragraph list, and clean/dropped line counts. Turning that into cards is the generator's job, not this one's.
"""
import argparse
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TEXT = f'{ROOT}/work/kn'
KANNADA_DIGITS = '೦೧೨೩೪೫೬೭೮೯'
RESIDUE = re.compile(r'[\u0080-\u00FF]')
WORD = re.compile(r'[\u0C80-\u0CFF]{2,}')

# The four page shapes a lesson start takes across the 26 KTBS books. Only the first was recognised until
# 13 Dec, which is why fifteen books cut to zero lessons:
#   A  ಪಾಠ - 1 ಬಣ್ಣದ ಹಕ್ಕಿ (ಪದ್ಯ)          the word ಪಾಠ, a dash (or soft hyphen) and the number
#   B  1. ದೊಡ್ಡವರ ದಾರಿ - ಬೆ.ಗೋ. ರಮೇಶ್       a numbered title line followed by ಪ್ರವೇಶ, no ಪಾಠ anywhere
#   C  ಪದ್ಯ-1 ಕನ್ನಡ ನಾಡು                    a genre tag and the number, used by the class 1-5 readers
# The dash between ಪಾಠ and the number is often a soft hyphen, which no amount of looking at the rendered page
# reveals; it is invisible in the extracted text too, hence the explicit character class.
DASH = r'\s*(?:[-–—‐‑\u00ad\u200b\u2060]\s*)*'
HEADER = re.compile(r'ಪಾಠ' + DASH + r'([0-9' + KANNADA_DIGITS + r']+)(?![\u0C80-\u0CFF])')
GENRE = re.compile(r'(ಪದ್ಯ|ಗದ್ಯ)\s*' + DASH + r'([0-9' + KANNADA_DIGITS + r']+)\s*[.):]?\s')
NUMBERED = re.compile(r'(?<![\d])([0-9]{1,2})\s*[.)]\s')
# ಪ್ರವೇಶ ('introduction') is the line every lesson-start page carries under the author. The converter tears it
# in three different ways, so all three count as the marker.
INTRO = re.compile(r'ಪ್ರವೇಶ|ಪ\s*ª\s*್ರ|ಪ್ರ\s*ೀÉ\s*ಶ')
GENRE_TAG = re.compile(r'\((?:ಪದ್ಯ|ಗದ್ಯ|ನಾಟಕ|ಕಿರು\s*ನಾಟಕ|ಕಥೆ)[^)]*\)?')
SECTION = re.compile(r'^(?:ಭಾಗ|ಪೂರಕ|ಪಠ್ಯಪೂರಕ|ಸೇತು|ಪಾಠಗಳು|ಗದ್ಯ\s*ಭಾಗ|ಪದ್ಯ\s*ಭಾಗ)[\s\-–:0-9]*$')


def title_of(text):
    """The lesson title from the words that follow the number (or precede ಪಾಠ): cut at the genre tag, at the
    author credit that follows the title on these pages, or at the intro marker."""
    text = text.split('ಪ್ರವೇಶ')[0]
    text = re.split(r'\s[-–—]\s', text)[0]
    text = GENRE_TAG.split(text)[0]
    text = re.sub(r'[^\u0C80-\u0CFF\s0-9.,!?]', '', text)
    text = re.sub(r'^\s*[0-9]+\s*[.)]\s*', '', text)
    words, previous = [], ''
    for word in text.split():
        # The alphabet band sits in the middle of these headings; a lone letter or two is band, not title.
        if not WORD.search(word):
            break
        if len(word) <= 2 and len(previous) <= 2:
            break
        words.append(word)
        previous = word
        if len(words) == 5 or word.endswith((':', '|')):
            break
    return ' '.join(words).strip(' -–:.,')


def kn_number(text):
    digits = ''.join(str(KANNADA_DIGITS.index(char)) if char in KANNADA_DIGITS else char for char in text)
    return int(digits) if digits.isdigit() else None


def is_band(line):
    # Every page carries a decorative band of single letters from the alphabet chart. A line made almost
    # entirely of one- and two-letter tokens is that band, not a sentence.
    tokens = line.split()
    if not tokens or len(tokens) > 24:
        return False
    short = sum(1 for token in tokens if len(token) <= 2)
    return short / len(tokens) >= 0.6 and len(WORD.findall(line)) < 3


def drop_inline_band(line):
    """Remove the alphabet band when it sits inside a line: a run of four or more one/two-letter tokens that
    contains at least one ascii or @ token. Real prose never produces that; the band always does."""
    tokens = line.split()
    out, index = [], 0
    while index < len(tokens):
        run = index
        while run < len(tokens) and len(tokens[run]) <= 2:
            run += 1
        if run - index >= 2 and any(re.search(r'[A-Za-z@|!]', token) for token in tokens[index:run]):
            index = run
            continue
        out.append(tokens[index])
        index += 1
    return ' '.join(out)


def clean_line(line):
    line = drop_inline_band(' '.join(line.split()))
    if is_band(line):
        return None
    header = HEADER.search(line)
    if header and header.start() < 60:
        # A page header is the lesson title, the number, the poet and an instruction to the teacher. It is
        # not part of the reading, so it is cut off the front of the first line it appears on.
        line = line[header.end():]
        line = re.sub(r'^\s*[-–:]?\s*', '', line)
        if len(WORD.findall(line)) < 2:
            return None
    if len(WORD.findall(line)) < 3:
        return None                     # a heading fragment or a page number, not reading text
    if RESIDUE.search(line):
        return None                     # a glyph the converter could not place: dropped, and counted
    return line


def lessons_of(slug):
    pages = []
    for path in sorted(glob.glob(f'{TEXT}/{slug}/*.txt')):
        part = re.search(r'/(p[0-9]+)-[0-9]+-p([0-9]+)[.]txt$', path)
        if part:
            pages.append((path, part.group(1), int(part.group(2))))
    pages.sort(key=lambda item: (item[1], item[2]))

    starts = []
    for path, part, number in pages:
        head = ' '.join(open(path).read().split())
        found, lesson_number, title = None, None, ''
        header = HEADER.search(head[:200])
        if header:
            lesson_number = kn_number(header.group(1))
            before = head[:header.start()].strip(' -–:()')
            after = head[header.end():header.end() + 120]
            # Class 1-4 books put the title before ಪಾಠ ("ವಂದನೆ (ಪದ್ಯ) ಪಾಠ 1 ಕವಿ : …"); the rest put it after.
            pre = title_of(before)
            if SECTION.match(' '.join(pre.split())) or pre in ('ಭಾಗ', 'ಪೂರಕ'):
                pre = ''
            title = pre or title_of(after)
            found = True
        else:
            # No ಪಾಠ on the page at all: a numbered title line with ಪ್ರವೇಶ under it, or a genre tag and number.
            numbered = NUMBERED.search(head[:200])
            if numbered and INTRO.search(head[:200]) and numbered.start() < 170:
                lesson_number = int(numbered.group(1))
                title = title_of(head[numbered.end():numbered.end() + 120])
                found = True
            else:
                genre = GENRE.search(head[:200])
                if genre and genre.start() < 110:
                    lesson_number = kn_number(genre.group(2))
                    title = title_of(head[genre.end():genre.end() + 120])
                    found = True
        if not found or lesson_number is None:
            continue
        expected = (starts[-1][0] + 1) if starts else 1
        if lesson_number != expected:
            # Front matter talks about lessons ("from lesson 11 onwards") and running heads repeat one, so
            # only a number that continues the sequence actually starts a lesson.
            continue
        starts.append((lesson_number, title, part, number, path))

    out = []
    for index, (number, title, part, page, _path) in enumerate(starts):
        end_part, end_page = part, 10 ** 6
        if index + 1 < len(starts):
            end_part, end_page = starts[index + 1][2], starts[index + 1][3]
        # Keep the exact place each damaged line came from, so a repair puts it back in the paragraph it
        # belongs to instead of appending it at the end.
        paragraphs, damaged, dropped, kept = [], [], 0, 0
        for path, page_part, page_number in pages:
            if page_part != part and page_part != end_part:
                if not (part <= page_part <= end_part):
                    continue
            if (page_part, page_number) < (part, page):
                continue
            if (page_part, page_number) >= (end_part, end_page) and end_page != 10 ** 6:
                continue
            head_page = (path == _path)
            first_line = True
            for line in open(path).read().splitlines():
                squashed = ' '.join(line.split())
                if head_page and squashed and not paragraphs:
                    # The page opens with the lesson's own heading: section label, title, number, author.
                    # None of it is reading, and leaving it in taught the title line as the first paragraph.
                    marker = (HEADER.search(squashed[:90]) or GENRE.search(squashed[:90])
                              or NUMBERED.search(squashed[:90]) or squashed[0] in '-–')
                    if first_line or marker:
                        first_line = False
                        continue
                if squashed:
                    first_line = False
                cleaned = clean_line(line)
                if cleaned:
                    if not paragraphs:
                        cleaned = re.sub(r'^(?:ಪ\s*ª?\s*್ರ\s*ೀ?\s*É?\s*ಶ|ಪ್ರವೇಶ)\s*[:：]?\s*', '', cleaned)
                        if len(WORD.findall(cleaned)) < 3:
                            continue
                    paragraphs.append(cleaned)
                    kept += 1
                elif len(WORD.findall(line)) >= 3:
                    # Nothing is thrown away: a line the converter could not finish is kept here so the repair
                    # pass can work on it, and so a lesson can never quietly lose a paragraph.
                    damaged.append({'at': len(paragraphs), 'text': ' '.join(line.split())})
                    dropped += 1
        out.append({'lesson': number, 'title': title or f'ಪಾಠ {number}', 'part': part,
                    'from': page, 'paragraphs': paragraphs, 'damaged': damaged,
                    'clean_lines': kept, 'dropped_lines': dropped})
    return out


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--book', action='append', default=[])
    parser.add_argument('--all', action='store_true')
    parser.add_argument('--show', type=int, default=0)
    args = parser.parse_args()

    slugs = args.book
    if args.all:
        slugs += sorted(os.path.basename(path) for path in glob.glob(f'{TEXT}/*'))
    if not slugs:
        print(__doc__)
        return

    total_lessons = 0
    for slug in slugs:
        lessons = lessons_of(slug)
        target = f'{ROOT}/work/{slug}/kn'
        os.makedirs(target, exist_ok=True)
        for lesson in lessons:
            json.dump(lesson, open(f"{target}/ch{lesson['lesson']:02d}.json", 'w'), ensure_ascii=False, indent=1)
        json.dump({'slug': slug, 'lessons': [{k: v for k, v in l.items() if k not in ('paragraphs', 'damaged')}
                                             for l in lessons]},
                  open(f'{target}/index.json', 'w'), ensure_ascii=False, indent=1)
        total_lessons += len(lessons)
        clean = sum(l['clean_lines'] for l in lessons)
        dropped = sum(l['dropped_lines'] for l in lessons)
        thin = [l['lesson'] for l in lessons if l['clean_lines'] and l['dropped_lines'] / (l['clean_lines'] + l['dropped_lines']) > 0.3]
        print(f'{slug:16} {len(lessons):>2} lessons, {clean} clean lines, {dropped} dropped'
              + (f', thin: {thin}' if thin else ''))
        if args.show:
            for lesson in lessons[:args.show]:
                print(f"  ಪಾಠ {lesson['lesson']} · {lesson['title']} · {lesson['clean_lines']} lines")
                print('   ' + (lesson['paragraphs'][0][:110] if lesson['paragraphs'] else '(no clean text)'))
    print(f'{total_lessons} lessons across {len(slugs)} books')


if __name__ == '__main__':
    main()
