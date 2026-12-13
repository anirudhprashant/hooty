#!/usr/bin/env python3
"""Turn a Kannada-medium KTBS PDF into clean Unicode Kannada text.

The PDFs carry Nudi ASCII fonts (`Nudi01k`, `Nudi01e`, etc.) mixed with Latin fonts (`Arial`, `TimesNewRoman`).
Using PyMuPDF (`fitz`) with `TEXTFLAGS_TEXT`, we inspect font spans directly so:
  * Mid-word font switches (`Nudi01k` <-> `Nudi01e`) join seamlessly instead of tearing words.
  * Only Nudi/Baraha/Shree/Anu spans are converted; English/Latin words stay untouched.
  * Arkavattu (`ð`) is captured with a sentinel before `ascii2unicode` runs and reordered as `ರ್` BEFORE
    the syllable cluster it sits on (fixing the post-cluster repha bug #49).
  * Two-column magazine pages are ordered left-column then right-column instead of interleaved (#48).

  python3 tools/kannada-text.py --book kannada-g1        # extract to work/kn/<slug>/p1-01-pNNN.txt
  python3 tools/kannada-text.py --all                    # extract all 20 Kannada books
  python3 tools/kannada-text.py --report                 # unknown glyphs across everything extracted
  python3 tools/kannada-text.py --page kannada-g1 12     # one page, printed
"""
import argparse
import collections
import glob
import importlib.util
import json
import os
import re
import sys

import fitz

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
VENDOR = f'{HERE}/vendor/ascii2unicode'
OUT = f'{ROOT}/work/kn'
OVERRIDES = f'{ROOT}/work/qa/kannada-overrides.json'
KANNADA = re.compile(r'[\u0C80-\u0CFF]')
FOREIGN = re.compile(r'[\u0080-\u00FF]')
NUDI_FONT = re.compile(r'nudi|baraha|shree|anu', re.I)
DECORATIVE_FONT = re.compile(r'wingdings|webdings|symbol', re.I)
WATERMARK = re.compile(r'^(?:@KTBS|NOT TO BE REPUBLISHED)\s*$', re.I)
SENTINEL = '\uE000'
# Reorder arkavattu sentinel BEFORE the preceding Kannada syllable cluster (consonant + optional vattaksharagalu + vowel/virama signs).
REPHA_RE = re.compile(r'([\u0C95-\u0CB9\u0CB1\u0CDE](?:\u0CCD[\u0C95-\u0CB9\u0CB1\u0CDE])*[\u0CBE-\u0CCD\u0CD5\u0CD6]*)' + SENTINEL)
REDUNDANT_A = re.compile(r'([\u0C80-\u0CFF])À')


def converter():
    sys.path.insert(0, f'{VENDOR}/mappings')
    spec = importlib.util.spec_from_file_location('kan_converter', f'{VENDOR}/converter.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    import nudi  # the mapping table that ships with the converter

    mappings = dict(nudi.mappings)
    # Halegannada (Old Kannada) letters used in Class 8-10 poetry (#232)
    mappings.update({
        'ªÉÆ': 'ಮೊ', 'ªÉÆÃ': 'ಮೋ',
        '¾À': 'ಱ', '¾Á': 'ಱಾ', '¾É': 'ಱೆ', '¾Ë': 'ಱೌ', '¾ï': 'ಱ್', '¾': 'ಱ',
        '¿À': 'ೞ', '¿Á': 'ೞಾ', '¿É': 'ೞೆ', '¿Ë': 'ೞೌ', '¿ï': 'ೞ್', '¿': 'ೞ',
    })

    broken_cases = dict(nudi.broken_cases)
    broken_cases.update({
        'Å': {'value': 'ು', 'mapping': {'ೆ': 'ೊ'}},
        'Ç': {'value': 'ೂ', 'mapping': {'ೆ': 'ೊ'}},
        'É': {'value': 'ೆ', 'mapping': {'ೆ': 'ೆ'}},
        'ï': {'value': '್', 'mapping': {}},
    })

    vattaksharagalu = dict(nudi.vattaksharagalu)
    vattaksharagalu.pop('ð', None)  # handled via arkavattu sentinel in convert_nudi()
    vattaksharagalu.update({'Õ': 'ಞ', 'Ð': 'ಙ'})

    ignore_list = list(nudi.ignoreList) + [c for c in ('Â', 'ó', 'ô', 'õ', 'û') if c not in nudi.ignoreList]

    module.mappings = mappings
    module.broken_cases = broken_cases
    module.dependent_vowels = nudi.dependent_vowels
    module.vattaksharagalu = vattaksharagalu
    module.ignoreList = ignore_list
    return module


def overrides():
    if os.path.exists(OVERRIDES):
        return json.load(open(OVERRIDES))
    return {}


def convert_nudi(text, convert, fixups):
    """Convert one contiguous Nudi string to Unicode Kannada with repha reordering."""
    s = text.replace('\u03BC', '\u00B5').replace('\xa0', ' ')
    # Some Nudi fonts write aspirate dot `ü` after `zÀ`/`qÀ`/`¥À`/`¨À` instead of `zs`/`qs`/`¥s`/`¨s`.
    s = re.sub(r'([zq¥¨])Àü', r'\1sÀ', s)
    s = re.sub(r'([zq¥¨])ü', r'\1s', s)
    # Collapse stray inherent `À` immediately before an explicit Nudi vowel/halanth sign.
    s = re.sub(r'À(?=[ÀÁÉËï])', '', s)
    s = s.replace('ð', SENTINEL)
    out = convert.process_line(s)
    out = REPHA_RE.sub(r'ರ್\1', out).replace(SENTINEL, 'ರ್')
    out = REDUNDANT_A.sub(r'\1', out)
    for glyph, replacement in fixups.items():
        out = out.replace(glyph, replacement)
    return out


def _order_blocks(text_blocks, page_width):
    """Order blocks top-to-bottom, or left-column then right-column on true two-column pages (#48)."""
    if len(text_blocks) < 4:
        return sorted(text_blocks, key=lambda b: (round(b['bbox'][1], 1), round(b['bbox'][0], 1)))

    mid_left = page_width * 0.53
    mid_right = page_width * 0.47
    left = [b for b in text_blocks if b['bbox'][2] <= mid_left]
    right = [b for b in text_blocks if b['bbox'][0] >= mid_right]

    def _char_count(blocks):
        return sum(len(''.join(s['text'] for l in b['lines'] for s in l['spans']).strip()) for b in blocks)

    if len(left) >= 2 and len(right) >= 2 and _char_count(left) >= 80 and _char_count(right) >= 80:
        ly0, ly1 = min(b['bbox'][1] for b in left), max(b['bbox'][3] for b in left)
        ry0, ry1 = min(b['bbox'][1] for b in right), max(b['bbox'][3] for b in right)
        overlap = min(ly1, ry1) - max(ly0, ry0)
        if overlap > 80:
            col_top = min(ly0, ry0)
            col_bot = max(ly1, ry1)
            headers, body_left, body_right, footers = [], [], [], []
            for b in text_blocks:
                x0, y0, x1, y1 = b['bbox']
                spans_mid = x0 < page_width * 0.43 and x1 > page_width * 0.57
                if spans_mid and y1 <= col_top + 10:
                    headers.append(b)
                elif spans_mid and y0 >= col_bot - 10:
                    footers.append(b)
                elif x1 <= mid_left:
                    body_left.append(b)
                elif x0 >= mid_right:
                    body_right.append(b)
                elif y0 < (col_top + col_bot) / 2:
                    headers.append(b)
                else:
                    footers.append(b)
            key = lambda b: (round(b['bbox'][1], 1), round(b['bbox'][0], 1))
            return (sorted(headers, key=key) + sorted(body_left, key=key)
                    + sorted(body_right, key=key) + sorted(footers, key=key))

    return sorted(text_blocks, key=lambda b: (round(b['bbox'][1], 1), round(b['bbox'][0], 1)))


def extract_page(page, convert, fixups):
    """Extract one PDF page to Unicode Kannada, joining mid-word font switches."""
    d = page.get_text('dict', flags=fitz.TEXTFLAGS_TEXT)
    blocks = _order_blocks([b for b in d['blocks'] if b.get('type') == 0], page.rect.width)
    lines_out = []
    for block in blocks:
        for line in block['lines']:
            buf, cur_nudi, parts, prev_x1 = '', None, [], None
            for span in line['spans']:
                if DECORATIVE_FONT.search(span['font']):
                    continue
                t = span['text']
                if not t:
                    continue
                is_nudi = bool(NUDI_FONT.search(span['font']))
                x0, _, x1, _ = span['bbox']
                gap = (x0 - prev_x1) if prev_x1 is not None else 0.0
                need_space = (prev_x1 is not None and gap > span['size'] * 0.25
                              and not buf.endswith((' ', '\t')) and not t.startswith((' ', '\t')))
                if cur_nudi is None:
                    cur_nudi, buf = is_nudi, t
                elif is_nudi == cur_nudi:
                    if need_space:
                        buf += ' '
                    buf += t
                else:
                    parts.append((cur_nudi, buf))
                    if need_space:
                        parts.append((False, ' '))
                    cur_nudi, buf = is_nudi, t
                prev_x1 = x1
            if cur_nudi is not None:
                parts.append((cur_nudi, buf))
            text = ''.join(convert_nudi(t, convert, fixups) if n else t for n, t in parts)
            if WATERMARK.match(text.strip()):
                continue
            lines_out.append(text)
    return '\n'.join(lines_out)


def extract_pdf(pdf, convert):
    """One string per page, already in Unicode Kannada."""
    fixups = overrides()
    doc = fitz.open(pdf)
    return [extract_page(page, convert, fixups) for page in doc]


def foreign_chars(text):
    return collections.Counter(FOREIGN.findall(text))


def run_book(slug, convert, quiet=False):
    folder = f'{ROOT}/sources/{slug}-download'
    if not os.path.isdir(folder):
        sys.exit(f'no sources for {slug} at {folder}')
    target = f'{OUT}/{slug}'
    os.makedirs(target, exist_ok=True)
    summary = {'slug': slug, 'parts': {}, 'unknown': collections.Counter()}
    for pdf in sorted(glob.glob(f'{folder}/*.pdf')):
        part = os.path.basename(pdf).replace('.pdf', '')
        page_texts = extract_pdf(pdf, convert)
        dirty = 0
        for index, text in enumerate(page_texts, start=1):
            found = foreign_chars(text)
            if found:
                dirty += 1
                summary['unknown'].update(found)
            with open(f'{target}/{part}-p{index:03d}.txt', 'w') as handle:
                handle.write(text)
        summary['parts'][part] = {'pages': len(page_texts), 'pages_with_unknown_glyphs': dirty}
        if not quiet:
            print(f'  {slug} {part}: {len(page_texts)} pages, {dirty} with unknown glyphs', flush=True)
    return summary


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--book', action='append', default=[])
    parser.add_argument('--all', action='store_true')
    parser.add_argument('--page')
    parser.add_argument('--report', action='store_true')
    args = parser.parse_args()

    convert = converter()

    if args.page:
        slug, number = args.page.split(':')
        pdf = sorted(glob.glob(f'{ROOT}/sources/{slug}-download/*.pdf'))[0]
        print(extract_pdf(pdf, convert)[int(number) - 1])
        return

    if args.report or not (args.book or args.all):
        counter = collections.Counter()
        files = 0
        for path in glob.glob(f'{OUT}/*/*.txt'):
            files += 1
            counter.update(foreign_chars(open(path).read()))
        print(f'{files} pages extracted')
        if not counter:
            print('no unknown glyphs')
            return
        total = sum(counter.values())
        print(f'{total} unknown glyphs, {len(counter)} distinct')
        for char, count in counter.most_common(20):
            print(f'  U+{ord(char):04X} {char!r} x{count}')
        return

    slugs = args.book
    if args.all:
        slugs += sorted(os.path.basename(p).replace('-download', '')
                        for p in glob.glob(f'{ROOT}/sources/kannada-*-download'))
    summaries = []
    for slug in slugs:
        summaries.append(run_book(slug, convert))
    unknown = collections.Counter()
    for summary in summaries:
        unknown.update(summary['unknown'])
    os.makedirs(f'{ROOT}/work/qa', exist_ok=True)
    json.dump({'books': [{k: v for k, v in s.items() if k != 'unknown'} for s in summaries],
               'unknown': {f'U+{ord(c):04X}': n for c, n in unknown.most_common()}},
              open(f'{ROOT}/work/qa/kannada-extract.json', 'w'), indent=1, ensure_ascii=False)
    total_pages = sum(p['pages'] for s in summaries for p in s['parts'].values())
    dirty = sum(p['pages_with_unknown_glyphs'] for s in summaries for p in s['parts'].values())
    print(f'{total_pages} pages, {dirty} with unknown glyphs')
    if unknown:
        print('most common: ' + ', '.join(f'U+{ord(c):04X} x{n}' for c, n in unknown.most_common(8)))


if __name__ == '__main__':
    main()
