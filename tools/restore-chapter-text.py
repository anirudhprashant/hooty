#!/usr/bin/env python3
"""Rebuild one chapter's page-tagged text from the PDF already on this box.

The chapter texts under `sources/<slug>/chapters/` are derived, git-ignored, and were deleted in a disk
cleanup (found 10 Dec: 121 source folders, none with a `chapters/` directory, while the per-chapter PDFs in
`<slug>-download/` survived). Without the text a missing chapter cannot be built at all - the facts stage
has nothing to check an evidence phrase against - so `hindi-g8/ch03` and `hindi-g10/ch09` had been failing
with "too few lessons survived" when the real fault was "no book text on disk".

  python3 tools/restore-chapter-text.py hindi-g8 3
  python3 tools/restore-chapter-text.py hindi-g10 9 --check   # report only

Page tags follow the same `=== BOOK PAGE n ===` convention ingest-book.py writes; page numbers are PDF
order, which is what the existing index entries carry (firstPage 0).
"""
import argparse
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOOTER = re.compile(r'^.*\.indd\s+\d+.*$|^\s*Reprint 20\d\d-\d\d\s*$|^\s*\d+/\d+/\d{4} [\d:]+ ?[AP]M\s*$', re.M)


def pdf_for(slug, chapter):
    """The per-chapter PDF in <slug>-download/, matched on the chapter number in its name."""
    folder = f'{ROOT}/sources/{slug}-download'
    if not os.path.isdir(folder):
        raise SystemExit(f'no {folder}: this book was never downloaded here')
    wanted = f'{chapter:02d}'
    named = [f for f in sorted(os.listdir(folder))
             if f.lower().endswith('.pdf') and re.search(rf'(?:^|\D)0*{chapter}(?:\.pdf|\D)', f)]
    if named:
        return os.path.join(folder, named[0])
    every = sorted(f for f in os.listdir(folder) if f.lower().endswith('.pdf'))
    if len(every) >= chapter:
        return os.path.join(folder, every[chapter - 1])       # one PDF per chapter, in order
    raise SystemExit(f'cannot tell which PDF in {folder} is chapter {chapter} (no "{wanted}" in any name)')


def repair_with_hindi(tools_dir, text, path):
    """Run the Hindi repair rules over extracted text, reusing tools/hindi-repair.py exactly.

    The Hindi PDFs the NCERT prints carry a font whose extractor reorders matras one consonant to the
    right and doubles vowel signs (59% of the lines in these two chapters). Live packs are clean because
    this repair runs before a card is written, and the facts stage needs clean text: an evidence phrase
    copied from the book is compared character for character, so a broken source drops nearly every fact
    ("kept 45, dropped 37" in run-ch03.log) and the chapter can never reach the lesson minimum.
    """
    import importlib.util
    spec = importlib.util.spec_from_file_location('hindi_repair', os.path.join(tools_dir, 'hindi-repair.py'))
    if spec is None or spec.loader is None:
        raise SystemExit('cannot load tools/hindi-repair.py')
    hr = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(hr)
    dictionary = set()
    words = os.path.join(os.path.dirname(tools_dir), 'work', 'qa', 'hindi-words.txt')
    if os.path.exists(words):
        for line in open(words, encoding='utf-8'):
            token = line.strip().split()[0] if line.strip() else ''
            if token:
                dictionary.add(token)
    phrases, cases = hr.load_cases()
    books = [f'hindi-g{i}' for i in range(1, 11) if os.path.isdir(os.path.join(os.path.dirname(tools_dir), 'work', f'hindi-g{i}'))]
    vocab = hr.load_vocabulary(books)
    anagrams, by_length = hr.index(vocab, dictionary)
    log = {'repaired': [], 'review': [], 'files': 0}
    fixed = hr.repair_text(text, vocab, anagrams, by_length, log, path, dictionary, cases, phrases)
    return fixed, log


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('slug')
    ap.add_argument('chapter', type=int)
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--repair', action='store_true', help='also run the Hindi repair rules over the text')
    ap.add_argument('--ocr', action='store_true',
                    help='read the pages with tesseract instead of the PDF text layer (legacy Hindi fonts)')
    args = ap.parse_args()
    out = f'{ROOT}/sources/{args.slug}/chapters/ch{args.chapter:02d}.txt'
    pdf = pdf_for(args.slug, args.chapter)
    info = subprocess.run(['pdfinfo', pdf], capture_output=True, text=True).stdout
    found = re.search(r'Pages:\s+(\d+)', info)
    if not found:
        raise SystemExit(f'pdfinfo did not report a page count for {pdf}')
    pages = int(found.group(1))
    blocks = []
    if args.ocr:
        # A legacy Hindi font (Kruti Dev and friends) extracts as Latin nonsense: "dk tUe lu~~ 1903 esa
        # iatkc" for "का जन्म सन् 1903 में पंजाब". The repair rules cannot help because there is no
        # Devanagari to repair, so the page has to be read as a picture.
        import glob as globmod
        import shutil
        import tempfile
        tmp = tempfile.mkdtemp(prefix='hooty-ocr-')
        try:
            subprocess.run(['pdftoppm', '-r', '300', '-png', pdf, os.path.join(tmp, 'pg')], check=True)
            for p, image in enumerate(sorted(globmod.glob(os.path.join(tmp, 'pg-*.png'))), 1):
                text = subprocess.run(['tesseract', image, 'stdout', '-l', 'hin'],
                                      capture_output=True, text=True).stdout
                text = '\n'.join(line for line in text.splitlines() if line.strip())
                if text:
                    blocks.append(f'=== BOOK PAGE {p} ===\n{text}')
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
    else:
        for p in range(1, pages + 1):
            text = subprocess.run(['pdftotext', '-f', str(p), '-l', str(p), pdf, '-'],
                                  capture_output=True, text=True).stdout
            text = FOOTER.sub('', text).strip()
            if text:
                blocks.append(f'=== BOOK PAGE {p} ===\n{text}')
    body = '\n'.join(blocks)
    if args.repair:
        matra = re.compile(r'([\u093E-\u094C])\1')
        before = sum(1 for line in body.splitlines() if matra.search(line))
        body, log = repair_with_hindi(os.path.dirname(os.path.abspath(__file__)), body, f'{args.slug}/ch{args.chapter:02d}')
        after = sum(1 for line in body.splitlines() if matra.search(line))
        distinct = {(r['from'], r['to'], r['how']) for r in log['repaired']}
        print(f'repair: {len(distinct)} word forms fixed, {len(log["repaired"])} places; lines with a '
              f'doubled vowel sign {before} -> {after}; {len({r["word"] for r in log["review"]})} words left for review')
        for row in sorted(distinct)[:8]:
            print(f'  [{row[2]}] {row[0]} -> {row[1]}')
    chars = len(re.sub(r'\s+', '', body))
    print(f'{args.slug} ch{args.chapter:02d}: {pdf.split("/")[-1]}, {pages} pages, {len(blocks)} with '
          f'text, {chars} characters')
    if args.check:
        return 0
    if chars < 2000:
        raise SystemExit('refusing to write: too little text came out of that PDF')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, 'w').write(body)
    print(f'wrote {out}')
    index = json.load(open(f'{ROOT}/sources/{args.slug}/index.json'))
    listed = [c for c in index['chapters'] if c['chapter'] == args.chapter]
    print('index entry:', json.dumps(listed[0], ensure_ascii=False) if listed else 'NOT LISTED')
    return 0


if __name__ == '__main__':
    sys.exit(main())
