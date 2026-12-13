#!/usr/bin/env python3
"""Export cut Kannada KTBS lessons into sources/<slug>/chapters/chNN.txt + index.json for new-chapter.py.

Each chapter file uses `=== BOOK PAGE <N> ===` markers so `tools/lib/source.mjs`, `fact-pages.mjs`,
and `verify-sources.mjs` resolve evidence phrases and page numbers accurately.

  python3 tools/ktbs-export-sources.py --book kannada-g3 --register
  python3 tools/ktbs-export-sources.py --all
"""
import argparse
import glob
import importlib.util
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SUBJECTS_JSON = f'{HERE}/subjects.json'

spec = importlib.util.spec_from_file_location('ktbs_book', f'{HERE}/ktbs-book.py')
ktbs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ktbs)


def book_meta(slug):
    m = re.match(r'^kannada-(sl-)?g(\d+)$', slug)
    if not m:
        raise ValueError(f'unexpected Kannada slug: {slug}')
    is_sl = bool(m.group(1))
    grade = m.group(2)
    name = 'Kannada (2nd Language)' if is_sl else 'Kannada'
    return {
        'name': name,
        'source': slug,
        'pack': slug,
        'work': f'work/{slug}',
        'grade': grade,
        'language': 'kn',
        'calc': False,
    }


def export_book(slug, min_lines=5):
    kn_idx_path = f'{ROOT}/work/{slug}/kn/index.json'
    if not os.path.exists(kn_idx_path):
        print(f'{slug}: missing {kn_idx_path}; run ktbs-book.py first')
        return 0
    kn_lessons = json.load(open(kn_idx_path))['lessons']

    # Build ordered page list with exact clean lines per page.
    pages = []
    for path in sorted(glob.glob(f'{ROOT}/work/kn/{slug}/*.txt')):
        part = re.search(r'/(p[0-9]+)-[0-9]+-p([0-9]+)[.]txt$', path)
        if part:
            pages.append((path, part.group(1), int(part.group(2))))
    pages.sort(key=lambda item: (item[1], item[2]))

    # Map lesson ranges using (part, from) of each cut lesson.
    ranges = []
    for i, item in enumerate(kn_lessons):
        start_part, start_page = item['part'], item['from']
        end_part, end_page = (kn_lessons[i + 1]['part'], kn_lessons[i + 1]['from']) if i + 1 < len(kn_lessons) else (start_part, 10 ** 6)
        ranges.append((item, start_part, start_page, end_part, end_page))

    src_dir = f'{ROOT}/sources/{slug}'
    ch_dir = f'{src_dir}/chapters'
    os.makedirs(ch_dir, exist_ok=True)
    for old in glob.glob(f'{ch_dir}/ch*.txt'):
        os.remove(old)

    chapters_meta = []
    ch_num = 0
    for item, sp, spg, ep, epg in ranges:
        ch_json = json.load(open(f"{ROOT}/work/{slug}/kn/ch{item['lesson']:02d}.json"))
        if ch_json['clean_lines'] < min_lines:
            continue
        ch_num += 1
        page_blocks = []
        seq_page = 0
        for path, pp, pg in pages:
            if not (sp <= pp <= ep):
                continue
            if (pp, pg) < (sp, spg):
                continue
            if (pp, pg) >= (ep, epg) and epg != 10 ** 6:
                continue
            cleaned = [c for c in (ktbs.clean_line(ln) for ln in open(path).read().splitlines()) if c]
            if cleaned:
                seq_page += 1
                # Use PDF page number (offset +1000 for part 2 so page keys stay unique across parts).
                bpage = pg if pp == 'p1' else 1000 + pg
                page_blocks.append(f'=== BOOK PAGE {bpage} ===\n' + '\n'.join(cleaned))
        if not page_blocks:
            ch_num -= 1
            continue
        fname = f'chapters/ch{ch_num:02d}.txt'
        open(f'{src_dir}/{fname}', 'w').write('\n\n'.join(page_blocks) + '\n')
        chapters_meta.append({
            'chapter': ch_num,
            'title': item['title'],
            'theme': 'A',
            'themeTitle': 'ಪಾಠಗಳು',
            'firstPage': item['from'],
            'bookPages': [item['from'], item['from']],
            'file': fname,
        })

    meta = book_meta(slug)
    json.dump({
        'book': meta['name'],
        'grade': meta['grade'],
        'chapters': chapters_meta,
    }, open(f'{src_dir}/index.json', 'w'), indent=1, ensure_ascii=False)
    print(f'{slug:16} exported {len(chapters_meta):>2} chapters -> sources/{slug}/')
    return len(chapters_meta)


def register_books(slugs):
    data = json.load(open(SUBJECTS_JSON))
    for slug in slugs:
        data[slug] = book_meta(slug)
    json.dump(data, open(SUBJECTS_JSON, 'w'), indent=1, ensure_ascii=False)
    print(f'Registered {len(slugs)} book(s) in tools/subjects.json')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--book', action='append', default=[])
    parser.add_argument('--all', action='store_true')
    parser.add_argument('--register', action='store_true')
    args = parser.parse_args()

    slugs = list(args.book)
    if args.all:
        slugs += sorted(os.path.basename(p) for p in glob.glob(f'{ROOT}/work/kannada-*')
                        if os.path.exists(f'{p}/kn/index.json'))
    exported = [s for s in slugs if export_book(s) > 0]
    if args.register and exported:
        register_books(exported)


if __name__ == '__main__':
    main()
