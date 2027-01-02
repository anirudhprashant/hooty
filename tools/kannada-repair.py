#!/usr/bin/env python3
"""Repair the lines the Kannada converter could not finish, and prove how many are left.

`tools/ktbs-book.py` parks every line it could not convert in the lesson's `damaged` list instead of deleting
it. This works that list: it cleans out the alphabet band, puts back the letters and vowel signs the font tore
off (in the order Unicode wants, not the order the font drew), applies the current glyph overrides, and puts a
line back into its paragraph the moment it converts whole and reads as words the books already use. What it
cannot fix it reports with the raw context around each stray glyph, because that context is what tells a
reader which Kannada the glyph stands for — and the answer goes into `work/qa/kannada-overrides.json`, which
makes the next pass fix every occurrence at once.

  python3 tools/kannada-repair.py --report               # where the damage is, worst first, with context
  python3 tools/kannada-repair.py --apply                # repair what the current rules cover
  python3 tools/kannada-repair.py --polish               # clean the alphabet band out of lines that converted
  python3 tools/kannada-repair.py --join --book kannada-g3   # stitch lines pdftotext split in two
  python3 tools/kannada-repair.py --normalize            # fix the font's sign order in the pages themselves
  python3 tools/kannada-repair.py --fixups               # write the overrides file into pages already extracted
  python3 tools/kannada-repair.py --apply --book kannada-g1

Exit 0 only when nothing is left. A line that cannot be repaired stays in `damaged`: it is never dropped.

A repair has to be proved, not guessed. Every token the torn-key rules rebuild (see BASE, ASPIRATE and
DOUBTFUL below) must be a word the books already print; a line holding a rebuild no book supports is left in
`damaged` for the next pass. A repaired line that would come out under three Kannada word tokens is joined
onto the paragraph before it, in the cut and in the page, because ktbs-book's clean_line() drops a shorter
line without even parking it as damaged (defect #481); the kannada-g8 p080 glossary tail is the case that
found this. Two behaviours worth knowing:
   --polish is not safe on the alphabet lessons. The book prints single letters there as the exercise itself
   ("ಅಗಲ ಕಲರವ ... ಈಗ ಈರ ಈಚಲ ಊಟ"), and the band test deletes those as page furniture. Defect #26 covers it;
   that is why the aggressive run test is switched on only inside `--apply`.
   The report shows a Latin letter inside a Kannada word (`g`, `U`, `z`) as damage too. It used to show only
   the latin-1 residue, so the letter that actually blocked a line was never named.
   Re-extracting the pages (`kannada-text.py --book ...`) rebuilds every page line from the PDF and wipes the
   lines `--apply` wrote back into them, so run `--apply` again after any re-extraction, before the cut.
"""
import argparse
import collections
import glob
import itertools
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OVERRIDES = f'{ROOT}/work/qa/kannada-overrides.json'
# Invisible white-span junk, kept here and not in the overrides file on purpose. kannada-g8 p080 prints the
# glossary's last line as `ಸಾಧನ-ಸಹಾಯ.`, and the span that follows it in the PDF is Nudi01kBold in colour
# 0xffffff: white on white, never printed on the page, so its glyphs are not text and dropping them removes
# nothing a child can see (read off the page image). Its conversion is `sಾ್ಯಸ`, and tidy()'s sign swap turns
# that into `s್ಯಾಸ` before the overrides run, so both forms are listed. It cannot go in the overrides file:
# kannada-text.py applies that file at extraction too, and with the junk gone the line would stand alone as
# the two-word `ಸಾಧನ-ಸಹಾಯ.`, which ktbs-book's clean_line() refuses without even parking it as damaged
# (defect #481) — the glossary tail would vanish on the next re-extraction. In the repair it is safe because
# apply() joins a repaired line that is too short for the cut onto the glossary line above it, so the printed
# words land as `…ಸಂಪನ್ನ-ಗುಣಶಾಲಿ; ಸಾಧನ-ಸಹಾಯ.` and a re-extraction heals on the next pass instead of losing it.
WHITE_JUNK = {'sಾ್ಯಸ': '', 's್ಯಾಸ': ''}

# One exact glyph word that can be proved from its own printed context but cannot live in the shared overrides
# file: kannada-g10 p084 prints `CªÀÄ¼ÎÀ¼ï` for ಅಮಳ್ಗಳ್, the same word as the clean `zÀªÀÄ¼ÀÎ¼ï` (ದಮಳ್ಗಳ್)
# with the font's head stroke copied after the ಗ vattakshara (`¼ÎÀ` instead of `¼ÀÎ`). `¼` is ಳ in the Nudi
# table and the only Kannada reading is ಅಮಳ್ಗಳ್, so the repair is certain; the corpus cannot prove it because
# the line's own page is the only place the word is printed. It stays out of work/qa/kannada-overrides.json
# because at page level the override would turn the line into the two-word `ಅಮಳ್ಗಳ್ ನಯವಿಕ್ರಮಗುಣ |`, which
# ktbs-book's clean_line() drops without even parking it as damaged (defect #481). Here apply() joins a short
# repaired line onto the next paragraph, so the printed poem lands whole instead of vanishing.
REPAIR_ONLY = {'ಅಮ¼್ಗಳ್': 'ಅಮಳ್ಗಳ್'}


def repair_fixups():
    """The overrides file plus the invisible white-span forms: the repair's own fixed-up table."""
    table = json.load(open(OVERRIDES)) if os.path.exists(OVERRIDES) else {}
    table.update(WHITE_JUNK)
    table.update(REPAIR_ONLY)
    return table


# The book's own "opposite of" mark: `ಮಾದರಿ : ಭಯ x ಅಭಯ`, `ಮಾದರಿ : ಜಾಗ್ರತೆ x ಅಜಾಗ್ರತೆ`. A standalone
# Latin `x` between two Kannada words is typography the textbook prints (the same lines already ship in
# kannada-g7 ch03 and kannada-sl-g5 ch02/ch08), not a Nudi key: every Nudi consonant key is glued to its
# vowel/tail glyph (`xÀ` is ಥ), so a bare `x` token with Kannada on both sides can only be this mark.
OPPOSITE_X = re.compile(r'(?<=[\u0C80-\u0CFF])\s+x\s+(?=[\u0C80-\u0CFF])')


RESIDUE = re.compile(r'[\u0080-\u00FF]')
WORD = re.compile(r'[\u0C80-\u0CFF]{2,}')

from importlib import import_module

kannada_text = import_module('kannada-text'.replace('-', '_')) if False else None


def load_converter():
    import importlib.util
    spec = importlib.util.spec_from_file_location('ktext', f'{os.path.dirname(os.path.abspath(__file__))}/kannada-text.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def lessons(slug=None):
    pattern = f'{ROOT}/work/*/kn/ch*.json'
    for path in sorted(glob.glob(pattern)):
        if slug and f'/work/{slug}/' not in path:
            continue
        yield path, json.load(open(path))


MARK = re.compile(r'[\u0CBE-\u0CD6\u0CE2-\u0CE3]')
VOWELS = '\u0C85-\u0C94'
# Numbers and punctuation carry meaning (question numbers, page years, list marks) and are never chart glyphs.
NUMBERING = re.compile(r'^[\d\s.)\-(–—,/:%"\'\u2018\u2019\u201C\u201D\u2022_\u2026]+$')
# Punctuation the page prints glued to a word. It is not part of the word, so the vocabulary gate looks at the
# word inside it: `ಮಾನª,` is ಮಾನವ followed by a comma, and `ಸ್ಥಾ£,` is ಸ್ಥಾನ, both of which the books print.
PUNCT = '.,;:!?"\'\u2018\u2019\u201c\u201d()[]{}\u2026`|\u2022'

_corpus = None

# Consonant keys of the Nudi table whose tail got torn off, so the table never saw them: `£À` is ನ, `¼À` is
# ಳ, `¸À` is ಸ, `¨sÀ` is ಭ and `¥À` is ಪ. When only the bare key survives, the letter it stood for is what the
# page printed. These live here and not in the overrides file on purpose: at page level a bare letter would
# also let a torn vowel order through as "clean", while in this tool the vowel-order swap in tidy() runs first
# and the corpus check below refuses anything that is not a word the books already use. `ª` is left out
# because it stands for both ಮ (`ªÀÄ`) and ವ (`ªÀÅ`) and the context does not always say which.
TORN = {'£': 'ನ', '¼': 'ಳ', '¸': 'ಸ', '¨': 'ಬ', '¥': 'ಪ'}

# The same tear, but as the font's own base keys rather than a handful of exceptions. Every Nudi consonant is a
# base key plus a tail stroke (`UÀ` ಗ, `£À` ನ, `gÀ` ರ, `vÀ` ತ). pdftotext tears the tail off and sometimes
# splits the two across a space ("U À ¼ À" is ಗಳ), so a base key can stand bare inside a Kannada word. A bare
# base key is never a Kannada word by itself, so inside Kannada text it can only be the consonant the table
# gives for base+À. Six bases print two different letters and are listed separately: those are tried both ways
# and only the reading whose words the books already print is kept.
BASE = {'P': 'ಕ', 'U': 'ಗ', 'W': 'ಘ', 'Z': 'ಚ', 'b': 'ಛ', 'o': 'ಠ', 'v': 'ತ', 'x': 'ಥ', 't': 'ಣ', '£': 'ನ',
        'µ': 'ಷ', '±': 'ಶ', '¸': 'ಸ', 'º': 'ಹ', '¯': 'ಲ', '¼': 'ಳ', 'R': 'ಖ', 'S': 'ಖ',
        # The table has no `uÀ` or `mÀ` key at all: its ಣ is `uï`/`uÁ`/`uÉ`/`uË` (ಣ್/ಣಾ/ಣೆ/ಣೌ) and its ಟ
        # is `mï`/`mÁ`/`mÉ`/`mË`. Every reading that starts with `u` is ಣ and every one that starts with `m`
        # is ಟ, so a bare `u` or `m` left when the tail stroke tore can only be that letter (`ದಿನಾಚgu` is
        # ದಿನಾಚರಣೆ, `ಪmೇ ಲ್` is ಪಟೇಲ್).
        'u': 'ಣ', 'm': 'ಟ',
        # `Y` and `k` are the two Nudi keys the table has no `À` form for: Y prints ಙ (ವಾಙ್ಮಯ reads
        # `ವಾY್ಮಯ`, `ದಿY್ನಾಗ` is ದಿಙ್ನಾಗ, the alphabet row prints `Y್`) and k prints ಞ (`ಕಿk್ಞಣ್ಣ` is
        # ಕಿಞ್ಞಣ್ಣ, `ಕk್ಚು` is ಕಞ್ಚು, the row prints `k್`). Both are never a latin letter inside a Kannada
        # word — the survey of all 20 books found no other context — so inside a keyed Kannada token they
        # can only be that letter.
        'Y': 'ಙ', 'k': 'ಞ'}
# base + `s` prints the aspirated letter (zs ಧ, ¥s ಫ, ¨s ಭ), so that pair is read before the bare base.
# `b` belongs here too: b alone is ಛ, but the page prints the same letter as `bsÀ` (`bsÀತ್ರಪತಿ` is ಛತ್ರಪತಿ,
# `bsÁಯಾಚಿತ್ರ` is ಛಾಯಾಚಿತ್ರ); and `qs` is ಢ as the table says (`q` alone is ಡ or ಢ, so the pair fixes it).
ASPIRATE = {'z': 'ಧ', '¥': 'ಫ', '¨': 'ಭ', 'b': 'ಛ', 'q': 'ಢ'}
# Bases that print two different letters. Each reading is tried and the one that makes words the books already
# print wins; a line where both readings survive is left alone rather than guessed.
DOUBTFUL = {'g': ('ರ', 'ಝ'), 'z': ('ದ', 'ಧ'), '¥': ('ಪ', 'ಫ'), 'q': ('ಡ', 'ಢ'), '¨': ('ಬ', 'ಭ'), 'ª': ('ವ', 'ಮ')}
# Characters of the font that can stand inside a torn word but are never a word on their own.
# `s` belongs here because it is the second half of the four aspirate keys and nothing else: the table's
# only keys carrying it are qs (ಢ), zs (ಧ), ¥s (ಫ) and ¨s (ಭ). pdftotext splits those keys often
# (`¨ s É` for ಭೆ), and while `s` was left out of this set shards() would not put the halves back together,
# so the aspirate came out as its unaspirated letter (¨ alone is ಬ) with the s side dropped — a wrong letter
# in a child's book, which is worse than a line still waiting.
GLYPH = set(BASE) | set(ASPIRATE) | set(DOUBTFUL) | set('ÀÁÉËïÄÅÃÈÆÊs')
# The font's stand-alone vowel-sign glyphs (see rebuild_signs). They carry no letter, so a short token holding
# them plus Kannada letters is a word fragment and not a chart shape.
SIGNKEYS = {ord(char): None for char in 'ÀÁÉÇË'}
# Kannada marks that may sit inside a torn glyph run without making it a word.
MARKSIGNS = '\u0CBE\u0CBF\u0CC0\u0CC1\u0CC2\u0CC3\u0CC6\u0CC7\u0CC8\u0CCA\u0CCB\u0CCC\u0CCD\u0CD5\u0CD6\u0C82\u0C83'
# The only two-mark pairs the font prints as one sign: ೆ + ಾ is ೊ, ೆ + ೀ is ೇ, ೆ + ೈ is ೈ.
LEGAL_PAIRS = {('\u0CC6', '\u0CBE'), ('\u0CC6', '\u0CC0'), ('\u0CC6', '\u0CC8')}
# Common endings, so a repaired word counts as known when only its case ending is new.
# The ಳ family and the ಗಳೂ/ಗಳೇ forms were missing, and they are ordinary Kannada: `ಮಾತನಾಡಿಸಿದಳು`
# is proven by the book's own `ಮಾತನಾಡಿಸಿದ`, `ಗುರುಗಳೂ` by `ಗುರುಗಳ`, and a line stayed in `damaged`
# only because the ending it carries was not on this list.
ENDINGS = ('ಗಳನ್ನು', 'ಗಳಿಂದ', 'ಗಳಲ್ಲಿ', 'ಗಳಿಗೆ', 'ಗಳಿಗೂ', 'ಗಳೂ', 'ಗಳೇ', 'ಗಳ', 'ಳನ್ನು', 'ಳಿಂದ', 'ಳಲ್ಲಿ',
           'ಳಿಗೆ', 'ಳೂ', 'ಳು', 'ಳೇ', 'ಳ', 'ಕ್ಕೆ', 'ಗೆ', 'ನ್ನು', 'ಿಂದ', 'ಲ್ಲಿ', 'ನು', 'ಯ', 'ದಿಂದ',
           'ರಿಂದ', 'ಗೂ', 'ಿಗೆ', 'ಯಿಂದ', 'ದ', 'ರು')



def known(word):
    """True when the books already print this word, allowing one common case ending to be new.

    The ending is allowed in both directions: `ಮಕ್ಕಳ` is proven by the book's `ಮಕ್ಕಳನ್ನು`, and
    `ಮಕ್ಕಳನ್ನು` by the book's `ಮಕ್ಕಳ`. A stem the book only ever prints with its case ending is still a word
    the book prints, and the old one-way test kept `ಪದವ` (proven by `ಪದವನ್ನು`) waiting for no reason.

    Punctuation glued to the word is stripped first. A comma, a full stop or a bracket is the page's, not the
    word's, and the page prints it tight against the word (`ಮಾನª,À` is ಮಾನವ, `ಸ್ಥಾ£,À` is ಸ್ಥಾನ,); before this
    the gate read the comma as part of the word and refused two lines whose every letter was already right.
    """
    word = word.strip(PUNCT)
    words = corpus()
    if word in words:
        return True
    # A hyphen is a word break the book prints between compound pairs (`ಪಲ್ಯ-ತರಕಾರಿ`, `ಮೂಲ; ಅನೀತಿ - ಅನ್ಯಾಯ`).
    # The page glues it to the words either side, so ತರಕಾರಿಯಿಂದ could never be proven while it sat in
    # `ಪಲ್ಯ-ತgಕಾರಿಯಿಂದ`; each half is judged on its own, and both halves must be printed words.
    if '-' in word:
        parts = [part for part in word.split('-') if part]
        if len(parts) > 1 and all(known(part) for part in parts):
            return True
    for ending in ENDINGS:
        if word.endswith(ending) and len(word) - len(ending) >= 2 and word[:-len(ending)] in words:
            return True
        if len(word) >= 2 and word + ending in words:
            return True
    return False


def join_tails(text):
    """Close the gap pdftotext opens inside a key: `U À` is the one key `UÀ`, never a letter and a space."""
    return re.sub(r'(?<=[' + re.escape(''.join(BASE)) + re.escape(''.join(DOUBTFUL)) + r'])\s+(?=À)', '', text)


def torn_token(token):
    """True when this token still carries a glyph of the font, a base key or a latin-1 residue."""
    return any(char in LETTERKEYS or '\u0080' <= char <= '\u00FF' for char in token)


def shards(text, fixups=None):
    """Give the glyph shards of one torn word back to the word.

    A Kannada word cannot end on a bare font key, so when a token ends in one and the token after it is nothing
    but font keys, tails and marks, the two are the same word (`ಅಕ್ಷರU À ¼ À` is ಅಕ್ಷರಗಳ). Only pure-glyph
    tokens are absorbed, so a real word is never swallowed.

    A token made only of head strokes (`À`, the font's `ಗÀ`-style tail, which maps to nothing) is not a word
    either, and it never stands next to one: the page sets it between two halves of the same word
    (`ಪಾಠಗಳ À £ À ುÀ ್ನ` is ಪಾಠಗಳನ್ನು). Absorbing it into the token before it is what stops the wound from
    healing as two words with a space in the middle ("ಪಾಠಗಳ ನ್ನು"). It carries no letter, so nothing that
    could be a word is lost by it.
    """
    tokens = text.split()
    index = 0
    while index < len(tokens) - 1:
        tail = tokens[index + 1]
        # `À` is the head stroke the font prints in front of every consonant. It carries no letter, so a token
        # made of glyph keys, tails and head strokes is still a fragment of the word before it — `U À ¼ À £ À`
        # is ಗಳನ and never three words. Leaving `À` out of the test kept `¸UÀ ¼À £À` apart, so ಸಗಳನ್ನು stayed
        # unread and whole lines waited on a space the page had opened inside the word.
        pure = tail and not WORD.search(tail) and all(char in GLYPH or char in MARKSIGNS or char == 'À' for char in tail)
        head_stroke = tail and set(tail) == {'À'}
        key_end = any(tokens[index].endswith(key) for key in list(BASE) + list(DOUBTFUL) + ['À'])
        if pure and ((key_end and any(char in GLYPH for char in tail)) or (head_stroke and tokens[index])):
            tokens[index] += tail
            del tokens[index + 1]
            continue
        # The same tear, one step later: pdftotext broke the word after a key and the rest of it arrived already
        # converted (`ಕ£À್ನ` + `ಡ` is ಕನ್ನಡ, `ಕೊಳ್ಳುªುÀ` + `ದು` is ಕೊಳ್ಳುವುದು). The converted fragment is not a
        # pure-glyph token, so the test above never sees it. It is joined only when the finished word is one the
        # books already print, which is the same proof the rest of this tool demands: a wrong join is refused.
        converted_tail = (tail and 1 <= len(tail) <= 4 and re.fullmatch('[\u0C80-\u0CFF]+', tail)
                          and not any(char in LETTERKEYS for char in tail))
        if (converted_tail and torn_token(tokens[index])
                and any(known(reading.replace('À', '')) for reading in readings(tokens[index] + tail, fixups))):
            tokens[index] += tail
            del tokens[index + 1]
            continue
        index += 1
    return ' '.join(tokens)


def expand(token):
    """One reading per letter each doubtful base could stand for."""
    for pair, letter in ASPIRATE.items():
        token = token.replace(pair + 's', letter)
    for key, letter in BASE.items():
        token = token.replace(key, letter)
    holes = [index for index, char in enumerate(token) if char in DOUBTFUL]
    if not holes:
        return [token]
    if len(holes) > 3:
        return []
    readings = []
    for combo in itertools.product(*[DOUBTFUL[token[index]] for index in holes]):
        chars = list(token)
        for index, letter in zip(holes, combo):
            chars[index] = letter
        readings.append(''.join(chars))
    return readings


def corpus():
    """Every prose word the books already print, used to prove a repair is real Kannada.

    Two sources: the cut lessons' clean paragraphs, and the converted pages (only their undamaged lines).

    Only words of three or more letters with no bare vowel letter inside them are taken: the alphabet chart
    that leaks into some clean lines contributes single letters and stacked vowels, and those must not become
    evidence that a repaired word is real.

    Anusvara words are taken too. They used to be thrown away alongside the visarga words, and that cost
    12,134 real words: `ಅಂದು`, `ಬಂದ`, `ಸಂಬಂಧ`, `ಬುದ್ಧಿವಂತ` are prose the books print, and without them the
    gate refused repairs whose letters were already right (and refused `ತಂದುಕೊಟ್ಟರು`, because the stem it
    proves the ರು ending on is `ತಂದುಕೊಟ್ಟ`). The visarga is still excluded, and for the reason the whole test
    exists: the alphabet band prints its shapes as a letter, a sign and a visarga (`ಖಿಃ`, `ಃಇ`), so taking
    visarga words in would make the band's own shapes "words the books print" and authorise the very lines the
    gate is there to refuse. The chart's anusvara shapes (`ಅಂ`, `ಅಃ`) are two letters, below the length bar.
    """
    global _corpus
    if _corpus is not None:
        return _corpus
    seen = set()
    for path in glob.glob(f'{ROOT}/work/*/kn/ch*.json'):
        try:
            lesson = json.load(open(path))
        except (ValueError, OSError):
            continue
        for paragraph in lesson.get('paragraphs', []):
            for word in WORD.findall(paragraph):
                if len(word) >= 3 and not re.search(f'[{VOWELS}]', word[1:]) and '\u0C83' not in word:
                    seen.add(word)
    # The converted pages are sixteen times larger than the cut lessons, and a word the book set in type is a
    # word of the book before that page is cut into a lesson. Without them the gate knew 3,372 words and held
    # back repairs it could read perfectly well (`ತರಕಾರಿ`, which the book prints, was not in the list).
    for path in glob.glob(f'{ROOT}/work/kn/*/*.txt'):
        try:
            page = open(path, encoding='utf-8', errors='replace').read()
        except OSError:
            continue
        # Only lines with no damage of their own may contribute: a page's own mangled token would otherwise
        # become "a word the book prints" and authorise the very reading it came from.
        for line in page.splitlines():
            if RESIDUE.search(line) or re.search('[A-Za-z]', line):
                continue
            for word in WORD.findall(line):
                if len(word) >= 3 and not re.search(f'[{VOWELS}]', word[1:]) and '\u0C83' not in word:
                    seen.add(word)
    _corpus = seen
    return _corpus


def debris(token):
    """True for a piece of page furniture, not a word.

    Every page carries a decorative alphabet band, and pdftotext often leaves a slice of it inside a prose
    line. `band_free` used to delete whole runs of short tokens, which swallowed real sentences whenever the
    band sat mid-line. Judging token by token keeps the prose: a chart letter is a bare vowel, or a broken
    glyph holding both a Latin letter and Kannada, or a bare mark.
    """
    if token == '\u2022':
        return False                                  # a list bullet, which the book itself prints
    if token == 'x':
        return False                                  # the book's "opposite of" mark (see OPPOSITE_X), not band furniture
    if NUMBERING.match(token):
        return False
    if all('\u0CBE' <= char <= '\u0CD6' or '\u0CE2' <= char <= '\u0CE3' for char in token):
        # A token of nothing but vowel signs and viramas is never a word: every one of those marks hangs off
        # the letter before it, so a sign with no letter cannot stand alone in Kannada. What prints them bare
        # is the page's alphabet band (`... ಖಿ ಖಿಔ ೃ ಅಭ್ಯಾಸ`), and leaving them in place let tidy()'s "a space
        # in front of a sign is never right" rule weld the mark onto the word before it -- the Class 1 drill
        # `ಜೂಲು ೂ ಕಡೂರು` came out as `ಜೂಲುೂ` (defect #164). Dropping the bare mark cannot lose a word, because
        # a mark is not a word, and the anusvara/visarga are below U+0CBE so a real `ಂ` glued to its word
        # (`ಕೊ ಂಬಿನಿಳಿ`) is a token with letters in it and is untouched by this test.
        return True
    has_kannada = re.search('[\u0C80-\u0CFF]', token)
    has_latin = re.search(r'[A-Za-z@|!~`\\]', token)
    if not has_kannada:
        # A token with no letter in it at all (`?`, `;`, `*`, `=`, `||`, `!`) is punctuation the page
        # printed, not furniture: the old test dropped every one of them, which cut the question mark off
        # "ಏನು ?", the exclamation mark off "ಎಲ್ಲಿದೆ !" and the verse mark `||` off the end of every poem
        # line. Only a letter or a torn-key mark makes a shape furniture, so the punctuation marks are left
        # out of this test and the token is kept.
        return bool(re.search(r'[A-Za-z@~`\\]', token))
    body = ''.join(char for char in token if '\u0C80' <= char <= '\u0CFF')
    if has_latin and re.search(r"[.,;:!?'\"()\[\]{}]", token):
        # The band prints letters, never punctuation. A token carrying a full stop is a word torn inside an
        # abbreviation (`ಪಿ.` is ಪಂಡಿತ, which the Class 3 poem's credit line prints), and the chart's shapes
        # (`ಖಿ`, `ಘಿ`) never carry one. Without this, polish dropped ಪಿ. from the poet's name.
        return False
    if has_latin and body and '\u0CBE' <= body[0] <= '\u0CD6':
        # A torn word, not furniture: the alphabet chart draws only independent letters and whole shapes, so a
        # shape that opens on a dependent vowel sign (Áರಿ, ಾ + ರಿ) is the tail of a word whose letter was torn
        # off. Calling it furniture cut `ತgಕ Áರಿ` down to `ತgಕ` and threw the rest of ತರಕಾರಿ away.
        return False
    if has_latin and len(body) >= 2:
        # A chart shape is one letter with an optional torn key beside it (`ಇP`, `Sಊ`); the band never prints
        # two Kannada letters in a row. Two letters plus a key is a word whose tail key tore off (`ಆಚgu` is
        # ಆಚರಣೆ, `ಎಚg` is ಎಚ್ಚರ), and calling that furniture deleted the word from a paragraph that then
        # shipped short. Dropping a printed word is the one thing this lane must never do.
        return False
    if has_latin and len(body) == 1 and re.search('[A-Za-z@|!]', token):
        # ...and the single letter has to be a vowel to be a shape: the chart opens on a vowel (`ಇP`), a sign
        # (`Sಊ`) or a Latin key, while a word never starts on a bare vowel or a sign, so `ಪzª` (ಪದವ with two
        # keys torn) is a torn word, not furniture.
        return not ('\u0C95' <= body[0] <= '\u0CB9')
    if body in ('\u0C96\u0CBF', '\u0C98\u0CBF'):
        # ಖಿ, ಘಿ: the alphabet band's own two shapes. The band prints `ಖಿ` 2,763 times and `ಘಿ` 123 across
        # the twenty pages, and no other two-letter token ending in the i-sign comes near that frequency
        # (the rest are fragments of a torn word: `ಲಿ` 224, `ರಿ` 113, `ಸಿ` 97). The old test called every
        # one of those furniture, and that is how `--polish` came to delete ಛೀ from "ಮುಂದಾಗಿರುವೆಯಲ್ಲಾ. ಛೀ
        # ಅವಿವೇಕಿ!" — the fox's disgust in the Class 3 dialogue — on 3 Dec: ಛೀ ends in the long ೀ, is a word
        # the book prints, and appeared once, so no corpus test could defend it. Naming the two shapes the
        # band actually prints is the only test that tells them apart from a short word.
        return True
    if len(body) <= 3 and re.search(f'[\u0CBE-\u0CD6\u0CE2-\u0CE3][{VOWELS}]|[{VOWELS}]{{2}}', body):
        return True                                   # chart debris such as ಇಆ or ಖಿಔ: a vowel sign can never
                                                      # be followed by an independent vowel in real Kannada. The
                                                      # old test fired on any sign after the first letter, which
                                                      # called "ಬಾ", "ನಾ" and "ಅದು" furniture and cut them out.
    if len(body) <= 3 and '\u0C83' in body and body not in corpus():
        return True                                   # a lone visarga mark. Longer words keep it:
                                                      # ಅಂತಃಪುರ is a word the books print.
    return False


def band_free(text, chart_debris=False):
    """Drop the page furniture tokens from a line; prose, numbering and blanks stay.

    The band is a run of one- and two-letter chart tokens sitting together on the page ("ಓ ಔ ಖಿ ಖಿಔ",
    "ಃಇ @ಏ ಖ"). A run like that is dropped whole.

    A single short token standing on its own is left alone. `ಈ`, `ಆ`, `ಪದ`, `ಕೈ` and `ಮರ` are words the
    books actually print, and an earlier version of this test deleted every short token that was not in the
    corpus — which quietly rewrote 245 clean paragraphs ("ಈ ವಾಕ್ಯಗಳನ್ನು" became "ವಾಕ್ಯಗಳನ್ನು"). Losing a word
    the book printed is worse than leaving a chart letter behind, so the test now needs a run before it
    calls a token furniture. `debris` still catches the Latin fragments and bare marks on their own.
    """
    keep = []
    tokens = text.split()
    index = 0
    while index < len(tokens):
        run = index
        while run < len(tokens) and len(tokens[run]) <= 2:
            run += 1
        band = tokens[index:run]
        # The band's letters are chart shapes, and the tell is structural: a Latin fragment (Sಊ, ಇP), a
        # visarga (ಃಇ), a vowel sign carrying an independent vowel after it (ಖಿಔ), or two independent
        # vowels in one token (ಇಆ). None of those can occur inside a real word. A run with none of those
        # tells is left alone: "ಬಾ ಬಾ", "ಗಜ ಅಜ" and "ಅ) ಬ" are the book's prose, and an earlier test that
        # only looked at length cut them out of the poem.
        tell = re.compile(f'[\u0CBE-\u0CD6\u0CE2-\u0CE3][{VOWELS}]|[{VOWELS}]{{2}}|\u0C83|[A-Za-z@|!]')
        chart = any(tell.search(t) for t in band)
        if chart_debris:
            # Only the repair path asks for this. A chart letter `debris` already refuses (ಖಿ, which carries the
            # i-sign) is the same evidence, and it is what finishes a band run the structural test alone leaves
            # behind: "ಓ ಔ ಖಿ" has no Latin and no stacked vowel, but ಖಿ is chart furniture and says so.
            # `polish` does not use it: on the alphabet lessons the book prints single letters as the exercise
            # itself ("ಅಗಲ ಕಲರವ ... ಈಗ ಈರ ಈಚಲ ಊಟ"), and widening the run test there would delete the lesson.
            chart = chart or any(debris(t) for t in band)
        if (run - index >= 2 and chart and all(not NUMBERING.match(t) for t in band)
                and not any(known(t.strip(PUNCT)) for t in band)):
            # Two things are not the chart, whatever a chart tell says. A band run that follows a torn word
            # continues the word (below). And a run that holds a word the books print is prose the font set
            # one syllable to a token (`ಕೆ ೈ ಬರೆ ... ಗ ು ರ ು ತಿಸ ಲ ು` is ಕೈ ಬರೆಯಲು ... ಗುರುತಿಸಲು), not
            # the alphabet band: the band prints chart letters like ಖಿ and ಇಆ, and none of those is a word
            # any book prints. Dropping such a run deleted a whole printed sentence and left the line in
            # `damaged` (the `refused` line of the 6 Dec report came back as `ಬರೆ ಒಂದ ತಿಸ`). Keeping it can
            # only hold a line back, never authorise one: a surviving Latin key still fails accepts().
            # A band run that follows a torn word is not the chart: the font sets a broken word as a scatter
            # of one- and two-letter pieces (`¸ÀqUÀgÀ` reached the page as `ಸqU À g À`), and the chart shapes
            # never continue a word. Dropping the run there threw the rest of the word away — the Class 1
            # sentence `ಸಡಗರವೋ ಸಡಗರ` came back as nothing but `ಆ ದಿನ`, and with the pieces kept it reads.
            # Keeping the fragments can only give the vocabulary gate more to refuse, never authorise a line:
            # a chart shape that slips in here becomes a Latin-stained token and accepts() rejects the line.
            if keep and torn_token(keep[-1]):
                keep.extend(band)
                index = run
                continue
            # The same word the other way round: the font set `ಮಾಡು` as its glyph runs and the token after
            # the run is the rest of that word (`ತ್ತಿgು ವೆ`). A run before a torn token continues
            # it, so keeping the run gives the repair more letters to prove, never a wrong word.
            if run < len(tokens) and torn_token(tokens[run]):
                keep.extend(band)
                index = run
                continue
            index = run
            continue
        token = tokens[index]
        if not debris(token):
            keep.append(token)
        elif (chart_debris and keep and re.fullmatch('[\u0CBE-\u0CD6\u0CE2-\u0CE3]+', token)
              and re.search('[\u0C95-\u0CB9]$', keep[-1].strip(PUNCT))):
            # A lone dependent vowel sign the font printed as its own run is the sign of the consonant just
            # before it: a word is set as separate glyph runs, so `ಮಾಡು` reaches the page as `ಮಾಡ` +
            # `ು`, and tidy()'s weld puts the sign back on that consonant. Only the repair path keeps it:
            # on the alphabet lessons a bare sign is chart furniture, and polish() must not weld one into
            # the paragraph it is cleaning (defect #164).
            keep.append(token)
        elif keep and torn_token(keep[-1]) and re.fullmatch('[\u0C80-\u0CFF]{1,4}', token.translate(SIGNKEYS)):
            # A short Kannada fragment right after a torn token is the tail of that word, not chart furniture.
            # `ಪಲ್ಯ-ತgಕ Áರಿ` is ಪಲ್ಯ-ತರಕಾರಿ: the band's shapes are single letters standing in a run, never a
            # two-letter syllable glued to a broken word. The repair's own vocabulary gate still decides whether
            # the finished word is real, so keeping the fragment can only add text, never authorise it.
            keep.append(token)
        index += 1
    return ' '.join(keep)


def tidy(text):
    """Rules that hold for every line, learned from the corpus rather than guessed per word.

    - `À` is the head-stroke glyph of the font: wherever it survived the mapping it is a leftover mark, not a
      letter, so it goes.
    - A space in front of a vowel sign or a virama can never be right: those marks attach to the letter before
      them, so the space is closed up.
    - U+00AD is a soft hyphen the typesetter uses as a dash between example words ("ಮ್ಮ ­ ಅಮ್ಮ"); it is a
      formatting character, never a letter, and the book prints a plain hyphen in the same place elsewhere
      ("ಮೂಲ; ಅನೀತಿ - ಅನ್ಯಾಯ"), so it becomes one. U+00B7 is the middle dot the book prints at the head of a
      list item; that is punctuation and becomes a real bullet.
    """
    text = text.replace('\u00ad', '-').replace('·', '\u2022')
    # Two private-use glyphs stand at the head of a paragraph in kannada-g6 (U+F048 before `ವಚನಗಳು :`,
    # U+F06C before `ಇಲ್ಲಿ ದೇಶೀಯ ಮತ್ತು ಅನ್ಯದೇಶೀಯ ಪದಗಳನ್ನು`): they are the symbol font's list bullets,
    # the same mark the book prints as `•` at 161 other list heads and that the middle dot above already
    # becomes. A private-use codepoint has no Kannada reading and can never be a letter, so each becomes
    # the real bullet; no other private-use glyph occurs in the twenty books' cuts.
    text = text.replace('\uf048', '\u2022').replace('\uf06c', '\u2022')
    # U+2030 is the symbol font's laghu mark, not a per-mille sign: kannada-g10 prints `ಲಘುವನ್ನು ‘‰’`
    # and kannada-g7 `ಲಘು(‰)ವಿಗೆ ಒಂದು` where kannada-g7 and kannada-g8 print the same sentence with the
    # mark as `‘U’` (`ಲಘುವನ್ನು ‘U’ ಎಂತಲೂ ಗುರುವನ್ನು`), and no book prints a per-mille quantity. The
    # U-shaped mark is what the other books already show, so it becomes that letter; these are its only
    # two occurrences in the twenty books' cuts.
    text = text.replace('\u2030', 'U')
    # A backtick is never a letter, and no Kannada book prints one as punctuation: all 284 in the twenty
    # books' cuts stand at the head of a quotation (201 single runs, 40 double, 1 triple nested; every run
    # before a Kannada letter, a ‘ or the guru mark __), and the quotation closes with ’, ’’ or two ascii
    # apostrophes. The opening quote the books themselves print is ‘ (3,040 times, ‘‘ for a double quote):
    # kannada-g10 sets `ವೂಲವರ್ಥ’ in the same sentence as ‘ಸ್ಟೇಷನರಿ’, and ``ಸಾಮಾಜಿಕ ಕಾನೂನುಗಳ ಹರಿಕಾರ.’’
    # closing ’’. So each backtick becomes ‘; a double run becomes ‘‘ and the triple nested run ‘‘‘ by the
    # same per-character map, and no letter is touched.
    text = text.replace('`', '\u2018')
    # An ascii apostrophe is the same quotation mark in its other dress, and its place says which end it
    # is: all 115 in the twenty books' cuts stand against Kannada text, never inside a Latin word, so no
    # possessive is touched. Seven open a quotation -- after a space or a bracket, before a Kannada
    # letter (`'ಪೋಲಿಯೋ'`, `('ಬಾರ್ಬರಾ'`, and one doubled `''ಇಲ್ಲ` for speech) -- and the other 108 close
    # one, after a Kannada letter or sentence punctuation (`‘ನನ್ನ ದೇವರು'`, `ತಂದದ್ದು?'`, `ಬಾ''` closing
    # the `“` the sentence opened with). The marks the books themselves print are ‘ (3,324 times, ‘‘
    # 136) and ’ (3,308, ’’ 164, and ’ before a Kannada suffix 161 times, as in `‘ಗುಣಿತಾಕ್ಷರ'ಗಳು`);
    # kannada-g6 prints `‘ಇ-ಮೇಲ್’` seven times beside the one `'ಇ-ಮೇಲ್’`. So an opening apostrophe
    # becomes ‘ and a closing one ’, each doubled run by the same per-character map; a context-free
    # override cannot say this, which is why the rule lives here and only the six opening forms are
    # word overrides in work/qa/kannada-overrides.json.
    text = re.sub(r"(^|[\s(])''(?=[\u0C80-\u0CFF])", r'\1‘‘', text)
    text = re.sub(r"(^|[\s(])'(?=[\u0C80-\u0CFF])", r'\1‘', text)
    text = re.sub(r"(?<=[\u0C80-\u0CFF?!.'\u2019])'", '’', text)
    # An ascii double quote is the same quotation mark in its straight dress, and its place says which
    # end it is: all 143 in the twenty books' cuts stand against Kannada text (kannada-g2/g4/g5/g6
    # only), never after a digit or inside a Latin word, so no inch mark or ditto is touched. Seventy
    # open a quotation -- at a line head or after a space, before a Kannada letter (`"ನೇಗಿಲಯೋಗಿ"`,
    # `"ಓಂ ನಮಃ ಶಿವಾಯ"`) -- and the other 73 close one, after a Kannada letter or sentence punctuation
    # (`"ನೇಗಿಲಯೋಗಿ" ಎಂಬ`, `ಮಕ್ಕಳೆ?"`, and `“ಹೌದು"` in kannada-g5, where the curly opening mark in
    # the same sentence proves the straight one is its closing pair). The marks the books themselves
    # print are “ (1,426 times, opening before a Kannada letter) and ” (1,344, closing after one), in
    # the same places. So an opening straight quote becomes “ and a closing one ”; a context-free
    # override cannot say which end a `"` is, and its 63 distinct opening word forms are not a glyph
    # table, so the rule lives here only and no override is added for it.
    text = re.sub(r'(^|[\s(])"(?=[\u0C80-\u0CFF])', r'\1“', text)
    text = re.sub(r'(?<=[\u0C80-\u0CFF?!. )])"', '”', text)
    # A colon inside `ದು:ಖ` is the visarga's two dots set as punctuation, not a colon: the word is
    # ದುಃಖ, which the books print 119 times with the real visarga (ದುಃಖದ 11 times, ದುಃಖಿತನಾದ
    # twice), and its six colon forms in the cuts (ದು:ಖದ, ದು:ಖವೆಂಬ, ದು:ಖಿತನಾದ, ದು:ಖದಲಿ, ದು:ಖ)
    # read as no other word. No general colon rule is safe -- a speaker's colon stands the same way
    # against Kannada (`ಸುಗುಣ ಪಾಟೀಲ:ಕೆಂಪ`, `ಶಿಕ್ಷಕರು:ಮಕ್ಕಳೇ`) -- so only this proved stem is
    # rewritten, here and as a word override in work/qa/kannada-overrides.json for page text.
    text = text.replace('ದು:ಖ', 'ದುಃಖ')
    text = text.replace('À', '')
    # A comma never stands off the word before it with a space: of the 15,039 commas in the twenty
    # books' cuts, 14,366 sit tight against a Kannada letter and only 11 have a space in front
    # (`ಸಾಹಿತ್ಯ , ಸಂಗೀತ, ವಾಸ್ತುಶಿಲ್ಪಗಳ`, `ಇ, ಈ , ಉ, ಊ, ಋ`, `“ಮಗು , ಹತ್ತಿರದಲ್ಲಿ`), and in seven of
    # those eleven lines the other commas in the same line are tight, so the space is the page's
    # glyph-run gap, not printed punctuation. This is not the books' spaced style for `:`/`;`/`?`
    # (1,857 / 260 / 135 spaced in the cuts, a printed habit left alone): the comma is the one mark
    # they set tight. Closing the gap after a Kannada letter adds and drops no letter; the eleven
    # word forms are overrides in work/qa/kannada-overrides.json for page text.
    text = re.sub(r'(?<=[\u0C80-\u0CFF])\s+,', ',', text)
    # A full stop never stands off the word before it with a space either: of the full stops after a
    # Kannada letter in the twenty books' cuts, 26,286 sit tight and 284 have a space in front, and
    # 268 of those 284 are an ellipsis or a dotted leader, where another dot follows tight or spaced
    # (`ನಾ . . .`, `ಮಂಡಲ ........`). The other sixteen stand alone (`ಹರಡಿತ್ತು .` at a line's end,
    # `ಸಾ .ಶ.` where the books print `ಸಾ.ಶ.` 33 times, `ಒ .ಓ.` in a vowel list whose other letters
    # are tight, `ಎನ್ .ಜಯಗೋಪಾಲ`), so the space is the page's glyph-run gap, not printed punctuation.
    # This is not the books' spaced style for `:`/`;`/`?`/`!` (1,766 / 256 / 119 / 84 spaced after a
    # Kannada letter, a printed habit left alone): the full stop, like the comma, is set tight. The
    # guard is what keeps the ellipsis out: a dot followed by another dot, tight or spaced, is not
    # touched. Closing the gap adds and drops no letter; the sixteen word forms are overrides in
    # work/qa/kannada-overrides.json for page text, two of them lengthened where the bare form also
    # opens an ellipsis (`ಬೇಡ . ಪಗಡಿ`, not the `ಬೇಡ . .` that trails off; `ಅ .ಇ.`, not the dotted
    # blank `ಅ ....... ಮಾನ`).
    text = re.sub(r'(?<=[\u0C80-\u0CFF]) \.(?!\.| \.)', '.', text)
    # A space inside a quotation mark is the same glyph-run gap: of the opening quotes in the twenty
    # books' cuts, 3,163 `‘` and 1,483 `“` sit tight against the Kannada word they open and only
    # 6 + 6 have a space after them (`‘ ನನ್ನ ದೇವರು’`, `“ ನಮ್ಮ ಆರ್ಥಿಕ ದುಃಸ್ಥಿತಿ”`, `‘ ಮೊದಲು ನೀರು
    # ಕೊಡುವ’`), and at the closing end 3,077 `’` and 808 `”` sit tight against the last Kannada
    # letter with only two spaced (`ಬಂದಿರಪ್ಪೊಡೆ ”`, `ಸಲಹಿದರು ”`, the second in the line that also
    # opens `“ ಕಾಯಕವನೆ`). In three of the twelve opening lines another quotation in the same line
    # is tight at both ends. The symbol displays are not touched: `‘ ’` and `“ ”` in the punctuation
    # lessons have no Kannada letter on the space's far side, so neither rule reaches them. Closing
    # the gap adds and drops no letter; the fourteen word forms are overrides in
    # work/qa/kannada-overrides.json for page text.
    text = re.sub(r'([‘“])\s+(?=[\u0C80-\u0CFF])', r'\1', text)
    text = re.sub(r'(?<=[\u0C80-\u0CFF])\s+([’”])', r'\1', text)
    # A space inside a bracket is the same glyph-run gap: of the brackets in the twenty books' cuts,
    # 1,263 opening brackets sit tight against the Kannada word they open and only three have a space
    # after them (`( ಕೃಷ್ಣನ ಅರಮನೆ`, `( ಅಷ್ಟು ದೂರ`, `( ನಿಬಿಡ, ನಿಗೂಢ`), and 2,785 closing brackets
    # sit tight against the last Kannada letter with only three spaced (`(ದಿಗ್ಭ್ರಾಂತಳಾಗಿ )`,
    # `(ಮಾವಿನಹಣ್ಣು, ..., ಬಾಳೆಹಣ್ಣು )`, and `( ್ರ )`, where the space-before-sign weld below has
    # already closed the opening gap and left `(್ರ )`). The empty-bracket displays are not touched:
    # `( )` in the punctuation lessons and tick-box exercises has no Kannada letter on the space's
    # far side, so neither rule reaches it. Closing the gap adds and drops no letter; the word forms
    # are overrides in work/qa/kannada-overrides.json for page text.
    text = re.sub(r'(\()\s+(?=[\u0C80-\u0CFF])', r'\1', text)
    text = re.sub(r'(?<=[\u0C80-\u0CFF])\s+(\))', r'\1', text)
    # A space on one side only of a joining mark is the same glyph-run gap: the books set `/`, `=` and
    # `+` between Kannada words either tight on both sides (75, 103 and 248 times in the twenty books'
    # cuts) or spaced on both (39, 218 and 1,230), and the half-spaced forms stand against those: 8
    # slashes (`ಕೇಳಿ/ ಓದಿ`, `ಸನ್ನಿವೇಶ/ ಘಟನೆಯನ್ನು`), 8 equals (`ಕ್+ಅ= ಕ` in the line that then prints
    # `ಕ್+ಆ=ಕಾ ; ಯ್+ಉ=ಯು` tight, `ಅನ್ನು =ಗೂಡನ್ನು` inside its bracket) and 24 pluses in the sandhi
    # splits (`ಆದುದು+ ಅರಿವಿಲ್ಲ`, `ಗಡಣವು +ಇದಿರಲಿ`, each in a line whose other pluses are tight or
    # spaced on both sides). A mark joining two words cannot be spaced on one side only, so the gap
    # closes; no letter is added or dropped. The one plus left alone is the grade mark in
    # `ಎ+ ಶ್ರೇಣಿ` (kannada-sl-g5): a lone vowel before the plus is a grade, not a sandhi split, so the
    # plus rules need a word of two or more Kannada letters on the left. The 38 word forms are
    # overrides in work/qa/kannada-overrides.json for page text.
    text = re.sub(r'(?<=[\u0C80-\u0CFF])([/=]) (?=[\u0C80-\u0CFF])', r'\1', text)
    text = re.sub(r'(?<=[\u0C80-\u0CFF]) ([/=])(?=[\u0C80-\u0CFF])', r'\1', text)
    text = re.sub(r'(?<=[\u0C80-\u0CFF]{2})\+ (?=[\u0C80-\u0CFF])', '+', text)
    text = re.sub(r'(?<=[\u0C80-\u0CFF]{2}) \+(?=[\u0C80-\u0CFF])', '+', text)
    # The verse pipe is the same half-spaced joining mark: between Kannada words the books set a
    # single `|` tight on both sides 43 times in the twenty books' cuts (the scansion in
    # kannada-g7 ch08, `ಕೋ|ಳಿ|ಕೂ|ಗಿ|ತು`) or spaced on both 206 times (`ನಿಂತಿರುವೆ | ರಾಮಾ`), and
    # against those stand 16 half-spaced: 13 `word| word` (`ಅಮ್ಮ| ಅಯ್ಯ` in a list whose other
    # pipes are spaced on both sides, `ಜಮೀನಿತ್ತು| ಬ್ರಿಟಿಷರ`) and 3 `word |word`
    # (`ನೆಂತು |ಸೈರಿಸ`, `ಬಿರಿದು |ಸುತ್ತ|`), with `ರುಷವು |ನಿನಗುಂ| ಟೆಂದು` carrying both halves in
    # one line. A mark joining two words cannot be spaced on one side only, so the gap closes;
    # no letter is added or dropped. The double pipe is untouched: a verse-end or verse-number
    # `||` never has a Kannada letter tight against the single pipe these rules reach, so
    # `||2||` and the spaced `||` at a line's end stand as printed. The 16 word forms are
    # overrides in work/qa/kannada-overrides.json for page text.
    text = re.sub(r'(?<=[\u0C80-\u0CFF])\| (?=[\u0C80-\u0CFF])', '|', text)
    text = re.sub(r'(?<=[\u0C80-\u0CFF]) \|(?=[\u0C80-\u0CFF])', '|', text)
    # A space missing after punctuation is the same glyph-run gap, dropped instead of doubled: the
    # books set a space after a full stop, comma, question mark and colon before the next Kannada word
    # 18,407, 12,891, 750 and 2,196 times in the twenty books' cuts, and against those stand 16 glued
    # joins between whole words: six full stops (`ನೋಡುತ್ತಿದ್ದವು.ಇವೆಲ್ಲವನ್ನೂ`, `ಮಾತಾಡಬಾರದು.ಇತರರ`,
    # in lines whose other sentences are spaced), seven commas in word lists whose other commas are
    # spaced (`ದಂಡು,ಸೈನ್ಯ;`, `ಕಛೇರಿ,ಜಾನುವಾರು, ಆಟ`, `ಬಚ್ಚಿ,ಬೆಟ್ಟ,`), one question mark
    # (`ಬಯಸುತ್ತಾರೆ?ವಿವರಿಸಿ.`) and two speaker colons (`ಸುಗುಣ ಪಾಟೀಲ:ಕೆಂಪ`, `ಶಿಕ್ಷಕರು:ಮಕ್ಕಳೇ`,
    # where dialogue elsewhere prints `ರಾಮ : ...`). The guards are what keep the printed tight forms
    # out: a full stop after a word of four or more Kannada codepoints that does not itself follow a
    # full stop cannot be an initial or abbreviation -- those are at most three codepoints (`ಎಸ್.`,
    # `ಎಲ್.`, `ಕ್ರಿ.ಶ.`) or follow one (`ಹಿ.ಪ್ರಾ.ಶಾಲೆ`) -- and the next word must run to three
    # codepoints, so `ಕೆ.ಆರ್.ಎಸ್.ಗೆ` and the gana lists (`ಮ,ಸ,ಜ,ಸ,ತ,ತ`) are untouched; the comma
    # needs three codepoints before it for the same gana reason. Restoring the space adds and drops
    # no letter; the sixteen word forms are overrides in work/qa/kannada-overrides.json for page text.
    text = re.sub(r'((?<![\u0C80-\u0CFF.])[\u0C80-\u0CFF]{4,})([.?:])(?=[\u0C80-\u0CFF]{3})', r'\1\2 ', text)
    text = re.sub(r'((?<![\u0C80-\u0CFF.])[\u0C80-\u0CFF]{3,})(,)(?=[\u0C80-\u0CFF]{3})', r'\1\2 ', text)
    # The same dropped space stands beside four other printed marks, and each mark's other side
    # proves it: a list bullet is spaced from its first word 161 times in the twenty books' cuts
    # and glued once (`•ಸಂಯುಕ್ತಾಕ್ಷರದ`, in a chapter whose other four bullets are spaced); the
    # analogy mark `::` is spaced on both sides 41 times and glued to the word before it twice
    # (`ಮಾತಾ: ತಾಯಿ:: ಪಿತ:`, items 3 and 4 of an exercise whose items 1 and 2 print
    # `ಅಮರಾವತಿ :: ಕೇರಳ:`); the list intro `:-` is spaced from the word after it 86 times and
    # glued three times, all in kannada-sl-g4 (`ಸಾಮರ್ಥ್ಯ:-ಪರಿಚಿತ`, `ಮಾದರಿ:-ಹಣ್ಣು`), a book
    # whose other sixteen `:-` are spaced after; and an opening `“` follows a space before a
    # Kannada word 1,096 times and stands glued to the speaker's name twice
    # (`ಅಧ್ಯಾಪಕರು“ಉತ್ತರನ`, `ಟೀಚರ್“ಯಾಕಿರಲಿಲ್ಲ`, in a chapter that also prints
    # `ಕೇಳಿದ “ನಮ್ಮ` and `ಸಿಂಧು “ಅದನ್ನು`). None of these marks is part of a word, so restoring
    # the space adds and drops no letter. The guards keep the printed tight forms out: `::`
    # needs a spaced Kannada word after it, so a verse-end mark is untouched; the single
    # opening quote glued to a stem (`ದಿಂದ‘ಳ’`, `ವಿದ್ಯಾಗಿರಿಯ‘ಹೂಮನೆ’ಯಲ್ಲಿ`) is a title
    # inside its word and is not reached; and `:-` before the mark is left as printed, tight
    # 46 times and spaced 51, because only the side after it is always spaced. The eight word
    # forms are overrides in work/qa/kannada-overrides.json for page text.
    text = re.sub(r'•(?=[\u0C80-\u0CFF])', '• ', text)
    text = re.sub(r'(?<=[\u0C80-\u0CFF])::(?= [\u0C80-\u0CFF])', ' ::', text)
    text = re.sub(r':-(?=[\u0C80-\u0CFF])', ':- ', text)
    text = re.sub(r'(?<=[\u0C80-\u0CFF])“(?=[\u0C80-\u0CFF])', ' “', text)
    # A quotation mark facing the wrong way is the same glyph set in its other dress, and its place
    # says which end it is: in the twenty books' cuts 3,169 `‘` sit tight before a Kannada letter and
    # 3,077 `’` tight after one, 1,489 `“` before and 810 `”` after, and the double opening mark is
    # `‘‘` 136 times before a Kannada letter. Against those stand twelve turned round: five `’` in
    # opening place, after a space or comma and before a Kannada word that a `’` then closes
    # (`‘ಅ’, ’ಆ’-ಕಾರಗಳ`, `’ಕಾನೂನು ಹೆಗ್ಗಡಿತಿ’`, `’ಸಮೂಹ’` in a row of `‘…’` titles), one `”` the same
    # way (`ಹೇಳಿದನು: ”ಒಬ್ಬ ತರುಣ`), four `‘` in closing place, tight after a Kannada word and before
    # a comma or the line's end where a `‘` opened the title (`‘ತನ್ನಾದೇವಿ‘, ‘ಗುಬ್ಬಿ’`,
    # `‘ಚೆನ್ನಭೈರಾದೇವಿ‘`), and two `‘’` before a Kannada word (`‘’ಸಕ್ಕದಮಂ`, `‘’ಹರನೆಂಬುದೇ`), the
    # double opening mark with its second stroke turned. The place is what proves each one, so the
    # rules key on it and reach nothing else: a `’` tight after a Kannada letter is a closing mark or
    # a suffix (`‘ಗುಣಿತಾಕ್ಷರ’ಗಳು`, 155 of them) and is not touched, a closing mark glued to the next
    # word (`?”ಎಂದನು`, `’’ಎಂದರು`) follows punctuation, not a space or comma, a `‘` tight after a
    # Kannada letter and before one is a nested opening (`ದಿಂದ‘ಳ’`, `ಗಿರಿಯ‘ಹೂಮನೆ’`), and the symbol
    # display `(‘’…………”)` has no Kannada letter after the pair. Turning the mark round adds and
    # drops no letter; the twelve word forms are overrides in work/qa/kannada-overrides.json for
    # page text.
    text = re.sub(r'‘’(?=[\u0C80-\u0CFF])', '‘‘', text)
    text = re.sub(r'(^|[\s,;:(\[])’(?=[\u0C80-\u0CFF])', r'\1‘', text)
    text = re.sub(r'(^|[\s,;:(\[])”(?=[\u0C80-\u0CFF])', r'\1“', text)
    text = re.sub(r'(?<=[\u0C80-\u0CFF])‘(?=[\s,.;:!?)\]]|$)', '’', text)
    # The same dropped space stands between sentence punctuation and an opening quote: the books
    # set a space there 1,737 times in the twenty books' cuts (1,025 after a full stop, 628 after
    # a comma, 62 after a colon, 15 after a semicolon, 4 after `!`, 3 after `?`) and glued five
    # times: two commas (`ನಿಟ್ಟುಸಿರುಬಿಟ್ಟು,“ಪಾಪ!`, in a chapter whose other 21 punctuation-plus-
    # quote joins are spaced, and `‘ಇ’,‘ಈ’` in a list whose other comma is spaced, `‘ಉ’, ‘ಊ’`)
    # and three full stops (`ನಿಧನರಾದರು.‘ಜೀವಲಹರಿ’`, `ಲಭಿಸಿವೆ.‘ಹೋರಾಟದ ಹಾದಿ’`, and
    # `ಹೇಳಿದರು.“` at a paragraph's end, the speech opening in the next). A closing mark glued to
    # the word after it (`?”ಎಂದನು`) is not reached: this mark faces the other way, and an opening
    # quote cannot be part of the sentence before it. The dot rule needs a dot that does not
    # itself follow a dot, so an ellipsis or dotted leader before a quote is untouched. Restoring
    # the space adds and drops no letter; the five word forms are overrides in
    # work/qa/kannada-overrides.json for page text.
    text = re.sub(r'([,;:!?])([‘“])(?=[\u0C80-\u0CFF]|$)', r'\1 \2', text)
    text = re.sub(r'(?<!\.)(\.)([‘“])(?=[\u0C80-\u0CFF]|$)', r'\1 \2', text)
    # A space inside a printed date is the same glyph-run gap: the books set a dotted date tight
    # eight times in the twenty books' cuts (`23.11.2019`, and `29.09.1934` in the same kannada-g7
    # ch05 that prints `20.02. 2002`) and a hyphen date tight thirty-five times (`27-07-2015`,
    # `05-02-1936`), and against those stand three spaced inside: that `20.02. 2002`, `29. 10.` at
    # a paragraph's end in kannada-g8 ch02 with the year opening the next paragraph (`1936ರಲ್ಲಿ
    # ಶಿವಮೊಗ್ಗದಲ್ಲಿ ಜನಿಸಿದರು`), and `16- 1929ರಲ್ಲಿ` in kannada-g8 ch05, the March 16-1929 birth
    # date whose month ends the paragraph above. A date is one printed form, so the gap inside it
    # closes; no digit is added or dropped. The guards keep list numbering out: both dotted rules
    # need a two-digit day and month, which a list number never carries, the month rule needs the
    # line to end or a year to follow, and the hyphen rule needs a year with its Kannada suffix
    # glued to it (`1929ರಲ್ಲಿ`), so a numbered item before a year is untouched. The three date
    # forms are overrides in work/qa/kannada-overrides.json for page text.
    text = re.sub(r'(\d{2}\.\d{2}\.) (\d{4})', r'\1\2', text)
    text = re.sub(r'(\d{2}\.) (\d{2}\.)(?=$| \d{4})', r'\1\2', text)
    text = re.sub(r'(\d{1,2}-) (\d{4})(?=[\u0C80-\u0CFF])', r'\1\2', text)
    # A double quotation opened in one dress and closed in the other is the same pair set mismatched:
    # the books print the double quote two ways, `“…”` (1,497 openings and 1,416 closings in the
    # twenty books' cuts) and `‘‘…’’` (139 openings, 178 closings), and a pair must match. Against
    # those stand 36 paragraphs where the opening and the closing in the same paragraph are in
    # different dresses and no other double mark is present to pair with either: 29 open `“` and
    # close `’’` (`“ನನ್ನಿಂದ ಆಗದು’’`, `“ಲಘು’’`, and the punctuation lesson's own display
    # `“ ’’`, which the other books print `(“ ”)`), and 7 open `‘‘` and close `”`
    # (`‘‘ಓ ಇದೇನಾ! ಭತ್ತದ ಪೈರು?”`, `‘‘ಶ್”`). The opening mark sets the dress, so the closing
    # mark is turned to match it; no letter is added or dropped. A closing mark that stands before
    # any opening in the paragraph is left alone: it closes speech opened in the paragraph above,
    # whose dress this paragraph cannot prove (`ಆಗದು’’ ಎಂದಿತು … ಅದೂ “ನನ್ನಿಂದ`), and a paragraph
    # carrying both dresses (`“…”` beside `‘‘…’’`, as kannada-g4 prints them) is left whole.
    # The word forms are overrides in work/qa/kannada-overrides.json for page text, lengthened
    # where the bare form also closes a matched pair (`ರಾಗಿ ಕೊಡು’’`, not the `ಬಿಟ್ಟುಕೊಡು’’`
    # that closes a `‘‘`; `ಅರಸ ಯಾರು?’’`, not the three `‘‘…ಯಾರು?’’`).
    if '“' in text and '”' not in text and '‘‘' not in text:
        first = text.index('“')
        text = text[:first] + text[first:].replace('’’', '”')
    if '‘‘' in text and '“' not in text and '’’' not in text:
        first = text.index('‘‘')
        text = text[:first] + text[first:].replace('”', '’’')
    # A closing quote printed tight against a virama can never close the quotation there: the virama
    # joins the letter before it to the consonant after it, so the conjunct is inside the quoted word
    # and the quote can only belong after it, as with the exclamation below. Five stand in the twenty
    # books' cuts, each proved by the word the books already print: `‘ಸ್ವತಂತ್ರ ಹಳಿ’್ಳ` (ಹಳ್ಳಿ 154
    # times), `‘ಧನುರ್ಯಜ’್ಞ` beside `ಧನುರ್ಯಜ್ಞದ` in the same chapter, `‘ರಮ್ಯಸೃಷಿ’್ಟ` where questions
    # 1 and 5 of the same exercise print `‘ರಮ್ಯಸೃಷ್ಟಿ’`, `ಚರಿತೆ’್ರ` (ಚರಿತ್ರೆ 70 times) and `‘ಶು’್ಚ`
    # where the next paragraph prints `‘ಶ್ಚು’`. A vowel sign in front of the quote belongs to the
    # consonant after the virama, as in swap_marks() below, which puts it there once the quote has
    # moved. A conjunct that does not end the word is left alone: there the quote could belong
    # further on, and only the word says where. The one other punctuation-before-virama in the cuts,
    # the sign display `(್ರ)`, has no quote and no Kannada letter before it, and the one quote before
    # a bare vowel sign (`‘ಗುಹೇಶ್ವರಾ’ೆ`) is left: no printed form proves that sign's letter. The
    # five word forms are overrides in work/qa/kannada-overrides.json for page text.
    text = re.sub(r'(?<=[\u0C80-\u0CFF])([’”])\u0CCD([\u0C95-\u0CB9])(?=[^\u0C80-\u0CFF]|$)',
                  lambda m: '\u0CCD' + m.group(2) + m.group(1), text)
    # A full stop printed tight against a virama can never be punctuation: the virama joins the letter before it
    # to one after it, so no word has a sentence break inside it. The font sets `ತ್ತು` as `ತು` + `.` + `್ತ`,
    # which put `ಕುಳಿತಿತು.್ತ` in prose (it is ಕುಳಿತಿತ್ತು); dropping the dot lets swap_marks() put the pair back.
    # A comma tight against a virama is the same artifact and can never be punctuation either: a list comma
    # stands after a whole conjunct (`ಕ್,ಚ್`), never between a consonant and the virama that joins it to the
    # next one. The cuts print `ಮೊಟೆ,್ಟ` in the line that already prints `ಮೊಟ್ಟೆಯಿಡು`, `ಕಟಿ,್ಟ` beside
    # `ಕಟ್ಟಿ`, `ತೂಳ,್ವ` in a list of `ತಾಳ್ವ`-forms and `ಬೀರಬಲ,್ಲ` for ಬೀರಬಲ್ಲ; dropping the comma lets
    # swap_marks() put each pair back, and no letter is added or dropped.
    text = re.sub(r'[.,](?=\u0CCD)', '', text)
    # An exclamation tight against a virama is the same misplacement, but it is real punctuation, so it
    # moves instead of dropping: the virama joins the consonant before it to the one after it, so no
    # sentence break sits inside that conjunct, and where the conjunct ends the word the `!` can only
    # belong after it. The cuts print `ಇಲಾ!್ಲ` in the line that already prints `ಇಲ್ಲಾ!` next to it, and
    # `ನುಡಿವುದಲ!್ಲ` quoting the same chapter's `ನುಡಿವುದಲ್ಲ!`; a vowel sign in front of the `!` belongs
    # to the consonant after the virama, as in swap_marks(). A conjunct that does not end the word is
    # left alone: there the `!` could belong further on, and only the word says where.
    text = re.sub(r'([\u0C95-\u0CB9])([\u0CBE-\u0CCC\u0CCE-\u0CD6])?!\u0CCD([\u0C95-\u0CB9])(?=[^\u0C80-\u0CFF]|$)',
                  lambda m: m.group(1) + '\u0CCD' + m.group(3) + (m.group(2) or '') + '!', text)
    # The same dot before a vowel sign is the same artifact: a dependent vowel sign hangs off the letter before
    # it, so a sentence break can never sit between a letter and its sign. The font prints `ಪೊದರ` as `ಪೆ.Çದರ`
    # and `ಆಚರಣೆ` as `ಆಚ gu .É`, where the dot arrives on its own after the sign's letter; `ಆಚರಣೆ` stayed
    # damaged for that dot alone. Dropping it can only weld the sign to its letter, which is the fix.
    text = re.sub(r'\.(?=[\u0CBE-\u0CD6\u0CE2-\u0CE3])', '', text)
    text = re.sub(r'\s+(?=[\u0CBE-\u0CD6\u0CE2-\u0CE3])', '', text)
    # A dependent vowel sign can never follow punctuation. Every sign in Kannada hangs off the consonant
    # before it, so a comma, semicolon or colon printed in front of one was set before the sign's letter,
    # not between two words: the Class 1 word list prints `ಸೆ¼,É` for ಸೆಳೆ, and the Class 5 glossary prints
    # `ಜುಲ್ಮಾ£;É` for ಜುಲ್ಮಾನೆ;. Moving the mark after the sign keeps the word whole and keeps the page's
    # punctuation where it belongs. It adds no letter and drops none, and a comma can never be the letter a
    # sign hangs on, so the move is right wherever the pair occurs.
    text = re.sub(r'([,;:])([\u0CBE-\u0CCC\u0CCE-\u0CD6\u0CE2-\u0CE3]+)', r'\2\1', text)
    # No Kannada word writes the same dependent vowel sign twice: a doubled one is the font's two copies of
    # the same stroke (ವೀಣಾ + ಾ from the fragment after it). The one pair that is real, ೆ + ಾ (= ೇ), is two
    # different signs and is left alone.
    text = re.sub('([\u0CBE-\u0CCC\u0CCE-\u0CD6])\\1+', r'\1', text)
    # ೊ + ೀ is one sign, ೋ (U+0CCB): a letter carries one vowel sign, so a long ೀ printed after ೊ cannot be a
    # second syllable's stroke. The font splits ೋ into its two halves and pdftotext often lands them on either
    # side of a space (`ಸqUª ೊ ೀ` is ಸಡಗರವೋ), so the pair only becomes adjacent after the weld above and has
    # to be collapsed here, after it. ೆ + ೀ (= ೇ) is handled in COMPOUND, which runs earlier.
    text = re.sub('\u0CCA\u0CC0', '\u0CCB', text)
    # The font splits a compound sign across a space too (`U ೂ ೆ` reached the page as ಗ + ೂ + ೆ, and it is
    # ಗೊ: the table prints ೊ as ೆ + ೂ in either order). The halves only become adjacent after the weld
    # above, so this runs after it. A consonant carries one vowel sign, so two signs touching are always the
    # font's two halves of one compound and never two syllables: `pairsign` in accepts() already refuses
    # every pair that is not one of these, so this can only finish a word that was stuck, never invent one.
    for (first, second), compound in COMPOUND.items():
        text = text.replace(first + second, compound)
    # The collapses above can make the pair the earlier collapse was for: the font splits ೋ three ways, and
    # `ಪೊೀರ್ಚ್ಗೀಸ್` (ಪೋರ್ಚ್ಗೀಸ್) only becomes ೊ + ೀ after ೆ + ೂ has collapsed to ೊ, by which time the
    # ೊ + ೀ collapse has already run. A letter carries one vowel sign, so the pair left standing is still
    # the font's halves of ೋ and never two syllables. ೆ + ೈ is the same shape: ೈ is drawn with the ೆ
    # stroke in front of it, so `ಅರ್ಥೆೈಸುವ` is ಅರ್ಥೈಸುವ and `ದುರ್ದೆೈವ` is ದುರ್ದೈವ (the form the books
    # print elsewhere); dropping the ೈ instead would leave ಅರ್ಥೆಸುವ, which no book prints.
    text = re.sub('\u0CCA\u0CC0', '\u0CCB', text)
    text = text.replace('\u0CC6\u0CC8', '\u0CC8')
    # A dependent vowel sign printed in front of a virama cannot be read: a consonant that carries a sign can
    # never take a virama (the virama removes the vowel), so the sign was drawn before the consonant it
    # belongs to. `ು ್ನ` is the `ನ್ನು` ending, torn at a glyph-run boundary; moving the sign past the virama
    # and onto that consonant is the only reading Kannada has for it. It adds no letter and drops none.
    text = re.sub('([\u0CBE-\u0CCC-\u0CCE-\u0CD6\u0CE2-\u0CE3])\u0CCD([\u0C95-\u0CB9])',
                  lambda m: chr(0x0CCD) + m.group(2) + m.group(1), text)
    # That swap can also assemble a compound the collapses above never saw: `ಪೆ್ರೂೀತ್ಸಾಹ` is ಪ್ರೋತ್ಸಾಹ,
    # and only after the ೆ moves past the ರ does it stand as ೆ + ೂ + ೀ on one letter. Run the same
    # collapses once more on the swapped text; on text already in Unicode order they are no-ops.
    for (first, second), compound in COMPOUND.items():
        text = text.replace(first + second, compound)
    text = re.sub('\u0CCA\u0CC0', '\u0CCB', text)
    text = text.replace('\u0CC6\u0CC8', '\u0CC8')
    # The font draws a vowel sign before the consonant it belongs to when they are joined: C + u + virama + C
    # means C + virama + C + u in Unicode. The same swap the converter makes inside one word, applied when the
    # PDF split the pair across tokens. font_order() also moves a word-final virama beside its consonant, which
    # is the same class of fix (see DOUBLE_VIRAMA below).
    # A doubled virama mid-word is the font's one stroke printed twice (see DOUBLE_VIRAMA), and where the
    # second consonant already carries a vowel sign the extra stroke cannot belong after it — a virama
    # removes the vowel a sign writes, so `ಆಕ್್ಸೈಡ್` can only be ಆಕ್ಸೈಡ್, in the line that prints
    # `ಸಲ್ಫೈಡ್ಗಳು` beside it. The same holds where the second consonant is already joined onward by its
    # own virama: moving the stroke after it would only double it again, so `ಟ್ವೆಲ್್ಫ್ತ` (ಶೇಕ್ಸ್ಪೀಯರ್
    # “ಟ್ವೆಲ್್ಫ್ತ ನೈಟ್”, Twelfth Night) can only be ಟ್ವೆಲ್ಫ್ತ. ರ as the second consonant is left out of
    # both, as in DOUBLE_VIRAMA: there the stroke may be a reph belonging before the first consonant
    # (`ವಡ್್ರ್ಸವರ್ತ್` is ವರ್ಡ್ಸವರ್ತ್), and only the word says which, so those stay word overrides.
    text = re.sub('([\u0C95-\u0CB9])\u0CCD\u0CCD([\u0C95-\u0CAF\u0CB1-\u0CB9][\u0CBE-\u0CCC\u0CCE-\u0CD6])',
                  lambda m: m.group(1) + '\u0CCD' + m.group(2), text)
    text = re.sub('([\u0C95-\u0CB9])\u0CCD\u0CCD([\u0C95-\u0CAF\u0CB1-\u0CB9]\u0CCD[\u0C95-\u0CB9])',
                  lambda m: m.group(1) + '\u0CCD' + m.group(2), text)
    return font_order(text)


def swap_marks(text):
    """Put a vowel sign back after the consonant it hangs on, inside a conjunct (ಸ + ು + ್ + ಸ -> ಸ + ್ + ಸ + ು).

    Its own function because the glyph overrides run *after* tidy(): `ಮನ¸ು್ಸ` only becomes `ಮನಸು್ಸ` once `¸`
    turns into ಸ, so the swap has to be given a second chance on the finished line or the word stays unreadable.

    The virama (U+0CCD) is deliberately not in the sign class. It used to be, through the `\\u0CBE-\\u0CD6`
    range, and that made a doubled virama look like "a sign that belongs after the next consonant": the Class 5
    page's `ಸ್ಟಾಫಡ್್ರಷೈರಿನಲ್ಲಿ` (Staffordshire) came out `ಸ್ಟಾಫಡ್ರ್ಷೈರಿನಲ್ಲಿ`, and `ಮಾಚ್್ರ` (ಮಾರ್ಚ್) came out
    `ಮಾಚ್ರ್` — both wrong, and both read like Kannada. A doubled virama is the font's one stroke printed twice
    and is handled by DOUBLE_VIRAMA below, deliberately, where a word-final pair can be placed with proof.
    """
    swap = re.compile('([\u0C95-\u0CB9])([' + '\u0CBE-\u0CCC\u0CCE-\u0CD6\u0CE2-\u0CE3' + '])\u0CCD([\u0C95-\u0CB9])')
    previous = None
    while previous != text:
        previous = text
        text = swap.sub(lambda m: m.group(1) + '\u0CCD' + m.group(3) + m.group(2), text)
    return text


# The font draws a word-final virama in front of the consonant it closes instead of after it, and where the
# word ends in a consonant cluster it prints the stroke twice: `ಆಗಸ್್ಟ` is ಆಗಸ್ಟ್, `ಫೀಲ್್ಡ` is ಫೀಲ್ಡ್,
# `ಈಸ್್ಟ` is ಈಸ್ಟ್. The double virama is not a guess and cannot be one — two viramas in a row cannot occur in
# Kannada, because a virama already joins its consonant to the next one and there is no second consonant
# between them. So a word-final pair is always one stroke printed twice, and it belongs beside the last
# consonant. Moving it there changes no letter, adds none and drops none (the character count is identical),
# which is why it is safe over the page text itself (--normalize) and not only inside the repair.
# Words where the second consonant is followed by anything else in the Kannada block are left alone: there the
# extra stroke starts another glyph run, not a word-final mark. ರ is left out for the same reason: `ಮಾಚ್್ರ` can
# be ಮಾರ್ಚ್ (the ra is a reph and belongs before the ಚ) or a ಸ್ರ-style conjunct (`ಹೆಸ್್ರ`), the two readings
# need different letters and only the word says which, so a ರ pair stays as the page printed it (defect #49).
DOUBLE_VIRAMA = re.compile('([\u0C95-\u0CB9])\u0CCD\u0CCD([\u0C95-\u0CAF\u0CB1-\u0CB9])(?=[^\u0C80-\u0CFF]|$)')


def font_order(text):
    """The two order fixes the Nudi font needs on already-converted Kannada: word-final virama, then signs.

    Both are provable from Unicode alone and both are no-ops on text already in the right order, so this is
    safe to run over every page line. swap_marks runs last because the moved virama can make a sign/virama
    pair that only then needs putting back in order.
    """
    text = DOUBLE_VIRAMA.sub(lambda m: m.group(1) + '\u0CCD' + m.group(2) + '\u0CCD', text)
    return swap_marks(text)


def close_tails(text, fixups=None):
    """Put the two halves of a torn word back together when the page broke it after the head stroke.

    `À` is the stroke the font draws in front of a consonant, and pdftotext sometimes ends a token on it and
    starts the next token with the letter it belongs to (`ಚ¼ುÀ ವಳಿ` is ಚಳುವಳಿ, `ಹೊರqಲ À ು` is ಹೊರಡಲು). A
    token that ends on the stroke but whose own letters are not a printed word is the front half of what
    follows, so the two are joined and the vocabulary gate decides whether the join is real. A token that is
    already a word (`ಚಿತ್ರÀ ತೋರಿಸಿ`) is left alone: there the stroke is just a leftover and the space is the
    page's own word break.

    The stroke also ends a word that is already whole, where the space after it is a real word break: the
    page sets `ಅಧಿಕಾರಿಗ¼ುÀ ಗ್ರಾªುÀ` and `ಮಕ್ಕ¼ುÀ ಚಿಕ್ಕಂದಿನಿಂದಲೂ`, and joining those welded two printed words
    into one (`ಮಕ್ಕಳುಚಿಕ್ಕಂದಿನಿಂದಲೂ`) that no gate could read, which held back whole lines. So the join is
    made only when the finished token is a word the books already print; otherwise the stroke is dropped as a
    leftover and the space stands.
    """
    tokens = text.split()
    out = []
    index = 0
    while index < len(tokens):
        token = tokens[index]
        if (index + 1 < len(tokens) and token.endswith('À') and len(token) > 1
                and '\u0C95' <= tokens[index + 1][0] <= '\u0CB9'
                and all('\u0C80' <= char <= '\u0CFF' or 'A' <= char <= 'z' or '\u0080' <= char <= '\u00FF'
                        for char in token[:-1])
                and not any(char in PUNCT for char in token[:-1])
                and not known(token[:-1])):
            joined = token + tokens[index + 1]
            if any(known(reading) for reading in readings(joined, fixups)):
                out.append(joined)
                index += 2
                continue
        out.append(token)
        index += 1
    return ' '.join(out)


SIGNS = set(MARKSIGNS) - {'\u0C82', '\u0C83'}


def drop_stray(text):
    """Take the extra stroke off a letter that carries two vowel signs, keeping the one that reads.

    A consonant carries one vowel sign; the font's only two-stroke signs are ೊ, ೇ and ೈ, and every other pair
    is two syllables' strokes printed together. Instead of refusing the whole line, try both single-sign
    readings and keep the one that makes a word the books print — `ಕೊಂಬಿನಿಳಿೂ ಕೂಸು` keeps ಿ and drops the
    ೂ that belongs to the next word, and `ಕೊಡೊ` keeps ೆ. A pair that reads as neither stays untouched and the
    line waits, so this narrows a doubtful stroke, it never invents a word.
    """
    changed = True
    while changed:
        changed = False
        for position in range(len(text) - 1):
            first, second = text[position], text[position + 1]
            if not (first in SIGNS and second in SIGNS) or (first, second) in LEGAL_PAIRS:
                continue
            start = position
            while start > 0 and text[start - 1] != ' ':
                start -= 1
            end = position + 2
            while end < len(text) and text[end] != ' ':
                end += 1
            token = text[start:end]
            without_second = token[:position - start + 1] + token[position - start + 2:]
            without_first = token[:position - start] + token[position - start + 1:]
            pick = None
            if known(without_second):
                pick = without_second
            elif known(without_first):
                pick = without_first
            if pick:
                text = text[:start] + pick + text[end:]
                changed = True
                break
    return text


REFUSAL = None


def refuse(reason):
    """Refuse the line and remember why, so `--report` can name the rule that stopped it.

    The report used to print a bare `gate` for every line that had no glyph left and every word printed,
    which sent the next pass looking for a glyph override that did not exist. The reason is recorded here,
    one per return, because the rule that fires is the whole answer to "why does this line still wait".
    """
    global REFUSAL
    REFUSAL = reason
    return None


def accepts(text, trust=False):
    """The line as reading text, or None when a stray glyph or a broken mark order is still in it.

    `trust` marks a line that arrived with no glyph of the font in it at all (no latin-1 residue, no Latin
    key). Such a line is the converter's own reading of the page, not a repair choice: the vocabulary floors
    below exist to stop a rebuilt key from landing on a word no book prints, and they refuse the book's own
    drills whenever the drill is made of one- and two-letter words (`ಪದ ಯಮ ಉಡ ಜಡ ಪಟ ಚರ`, the `ಕ್ ಖ್ ಗ್` rows,
    the folk songs set one syllable to a token). Skipping the floors for those lines restores the printed
    exercise without loosening anything about a rebuilt glyph, which still goes through the full gate.
    """
    global REFUSAL
    REFUSAL = None
    text = ' '.join(text.split())
    if not text:
        # The band stripper can drop every token of a page line (`ಇP`, chart shapes), leaving nothing for
        # the gates below. `text.split()[0]` then raised IndexError and killed the whole repair run instead
        # of parking the line, so an empty line is refused like any other unreadable one.
        return refuse('empty')
    if RESIDUE.search(text):
        return refuse('residue')
    # A standalone `x` between two Kannada words is the book's own opposite mark, not damage; any other
    # Latin letter left inside Kannada is still damage.
    if re.search(r'[A-Za-z]', OPPOSITE_X.sub(' ', text)):
        return refuse('latin')
    if text[:1] and '\u0CBE' <= text[0] <= '\u0CD6':
        return refuse('headless')         # the line starts mid-word; its head never reached the page
    # ಅನುಸ್ವಾರ and ವಿಸರ್ಗ close a syllable that already carries its letter, so `ಂ` and `ಃ` can never stand
    # on their own: a bare one at the head of a line or after a space is a mark whose letter was lost. The
    # join in kannada-sl-g3 p026 left `ವಜ್ರದ ಂ` and this gate let it through, because both marks live below
    # U+0CBE and so were never inside MARK — the "a sign must follow a letter" test above could not see them.
    for index, char in enumerate(text):
        if char in '\u0C82\u0C83' and (index == 0 or not '\u0C80' <= text[index - 1] <= '\u0CFF'):
            return refuse('bare-mark')
    # A vowel sign only ever hangs off the letter before it. A sign that follows a space, a comma or a digit
    # is a repair that put the sign back but lost the letter it belonged to, so the line is still not text.
    for sign in MARK.finditer(text):
        if sign.start() == 0 or not ('\u0C80' <= text[sign.start() - 1] <= '\u0CFF'):
            return refuse('sign-after-gap')
    # A virama joins the letter before it to the letter after it; it can never follow a vowel sign. `ಸು್ಸ`
    # is the font's two halves of one syllable printed out of order, which the swap in tidy() did not reach.
    # Anusvara and visarga belong in the same class for the same reason: they close a syllable, and a
    # virama needs a consonant in front of it, so `ಆಶಂ್ರ` and `ಕಿನಲಿಂ್ಲ` cannot be Kannada. Every one of the
    # forty page lines that carried the pair was damage (no shipped paragraph has it), and the joins built
    # from them read as `ಆಶಂ್ರ`, which is exactly the plausible-looking noise this gate exists to refuse.
    if re.search('[\u0C82\u0C83\u0CBE-\u0CD6\u0CE2-\u0CE3]\u0CCD', text):
        return refuse('sign-then-virama')
    # A word can end on a virama: the books print `ಸೆಪ್ಟಂಬರ್`, `ಪೊಲೀಸ್`, `ಸರ್`, `ಪಟೇಲ್` and seventy more like
    # them in clean type, so "no word ends on a bare virama" was false and held back whole lines of month names.
    # What a torn line produces is a token ending in a virama that is not a word, so the vocabulary decides.
    if not trust and any(token.strip(PUNCT).endswith('\u0CCD') and not known(token.strip(PUNCT))
                         for token in text.split()):
        return refuse('bare-virama')
    # The PDF sometimes prints the same ending twice in a row ("ನನ್ನ ನ್ನು" for ನನ್ನನ್ನು). The tell is the
    # overlap: the next token opens with the conjunct the previous one closes on. A real pair of words that
    # share a start ("ಮನ ಮನೆ") does not share three characters across the space, and a real word never ends
    # on a conjunct and begins the next one either.
    tokens = text.split()
    if any(re.search('[\u0C95-\u0CB9]\u0CCD[\u0C95-\u0CB9]$', earlier)
           and later.startswith(earlier[-3:]) and len(earlier) >= 3
           for earlier, later in zip(tokens, tokens[1:])):
        return refuse('doubled-ending')
    # A consonant carries one vowel sign, never two. The font builds three compound signs out of two halves
    # (ೆ + ಾ is ೊ, ೆ + ೀ is ೇ, ೆ + ೈ is ೈ), and any other pair is the font's two strokes of different syllables
    # printed together: "ನೀನುಾಕೆ" is ು and ಾ on one letter and cannot be read.
    # ಅನುಸ್ವಾರ (ಂ) and ವಿಸರ್ಗ (ಃ) are not vowel signs: they close a syllable that already carries its sign, and
    # `ಗುಂಡ`, `ಹುಂಡ`, `ಸಂಘ` and `ದುಃಖ` are ordinary Kannada. Counting them here rejected 29 finished lines
    # (`ುಂ`, `ಿಂ`, `ೆಂ`), which is why they are left out of the pair test; they still have to hang off a letter.
    for earlier, later in zip(text, text[1:]):
        if (earlier in MARKSIGNS and later in MARKSIGNS
                and earlier not in '\u0C82\u0C83' and later not in '\u0C82\u0C83'
                and (earlier, later) not in LEGAL_PAIRS):
            return refuse('two-signs')
    words = [word for word in WORD.findall(text) if len(word) >= 2]
    if not trust and len(words) < 3:
        return refuse('too-few-words')
    # No Kannada line opens on a case ending. `ದಲ್ಲಿ ನೀಡಿರುವ ಅಕ್ಷರಗಳ` is the tail of a sentence whose head was
    # cut off at the page break, and every word in it is real; the tell is the first: a bare `ದಲ್ಲಿ`, `ಗಳ` or
    # `ನ್ನು` only ever hangs off a word before it. Without this the gate put a dozen such tails back.
    first = text.split()[0]
    if not trust and (first in ENDINGS or first.rstrip('.,;?!') in ENDINGS):
        return refuse('opens-on-ending')
    # A plural suffix cannot stand alone in prose, mid-line or not: `ಗಳು` and `ಗಳಲಿ` are the page's own space
    # printed inside a word (ಅಕ್ಷರಗಳಲ್ಲಿ reached the page as `ಅಕ್ಷರ ಗಳಲಿ`, and a join then wrote it back as
    # two words). The space is a wrong split that reads as real words and passes the corpus test, so it is
    # refused here and the line waits for a proof that puts the word back together. Only these two exact
    # tokens are named: a word may start with `ಗಳ` (ಗಳಿಸು, ಗಳಿಕೆ), so the test cannot be a prefix.
    if not trust and any(token.strip(PUNCT) in ('ಗಳು', 'ಗಳಲಿ') for token in tokens[1:]):
        return refuse('plural-split')
    if trust:
        return text
    # Three of the line's words must already stand somewhere in a clean paragraph. That is what separates a
    # repaired sentence from a plausible-looking pile of syllables: the chart debris above can never pass it.
    # Three, not two, since the corpus began taking anusvara words: a torn line could hit two by luck
    # (`ಕೈ ಬರೆ ಒಂದ ತಿಸ ಲು` did, and every letter in that line is debris), while no line the books print in
    # clean type has fewer than three.
    if sum(1 for word in words if word in corpus()) < 3:
        return refuse('few-known-words')
    # And every word of four letters or more must be one the books print. A repaired line is a series of
    # choices between readings (`ಚಚ್ರ` against `ಚರ್ಚ`, `ಕುಳ` against `ಕಳು`), and a choice that lands on a word
    # no book prints is a guess that reads like a word — the exact failure this gate exists to refuse. Three
    # printed words let such a guess ride along beside them (`ಚಚ್ರಿಸುತ್ತೇ ವೆ` got through on a line with three
    # good words), so the bar is every long word. Short words are left to the three-word floor above: a
    # two-or-three letter token can be an initial, a number word or a fragment of the alphabet band.
    if any(word not in corpus() for word in words if len(word) >= 4):
        return refuse('unprinted-long-word')
    return text


# The font's two-stroke compound signs. ೊ is ೆ + ಾ and ೇ is ೆ + ೀ in Unicode's own decomposition (U+0CCB,
# U+0CC7), and the font prints the two halves in either order, so either order is the same one sign. The page
# also prints ೊ as ೆ + ೂ (`ÉÇ`, the second half reaching the page as the ೂ sign): `ಪೆÇದರ` in the Class 1 poem
# is ಪೊದರ and `¸ÉÇ` is ಸೊ, and the converted books carry 446 ೊ against not one ೆ + ೂ, so that pair is the same
# sign and not two syllables' strokes.
COMPOUND = {('\u0CC6', '\u0CBE'): '\u0CCA', ('\u0CBE', '\u0CC6'): '\u0CCA',
            ('\u0CC6', '\u0CC0'): '\u0CC7', ('\u0CC0', '\u0CC6'): '\u0CC7',
            ('\u0CC6', '\u0CC2'): '\u0CCA', ('\u0CC2', '\u0CC6'): '\u0CCA'}

# Every character of the font that can stand inside a torn word. `s`, the second half of the qs/zs/¥s/¨s
# aspirate keys, is in the glyph set above for the reason given there; a lone `s` in Kannada text is damage.
LETTERKEYS = set(BASE) | set(ASPIRATE) | set(DOUBTFUL) | set(TORN) | {'s'}


def rebuild_signs(text):
    """Put the lost vowel signs back, and say whether every one of them could be placed.

    `Á` is ಾ, `Ç` is ೂ, `É` is ೆ, `Ë` is ೌ — all four stand alone in the table (no longer key starts with
    them), so the letter before them is already Kannada and only the sign was lost. A sign landing on a letter is
    put after it; the head stroke and the space in front of a sign are closed by tidy().

    A sign landing on another sign is one of three things: the same stroke twice (the font prints both halves
    of it), a compound (ೆ+ಾ is ೊ, ೆ+ೀ is ೇ), or two syllables' signs printed together, which cannot be read.
    The old code dropped the third kind silently and shipped the word one sign short — "ಪೊದರ" came back as
    "ಪೆದರ", and the same silence is what let "ಮೂರನೇ" through as "ಮೂರನಂ". An unplaceable sign now refuses the
    whole line, so it waits for a pass that can prove it instead of going back as readable nonsense.
    """
    out = []
    for char in text:
        sign = {'Á': '\u0CBE', 'Ç': '\u0CC2', 'É': '\u0CC6', 'Ë': '\u0CCC'}.get(char)
        if not sign:
            out.append(char)
            continue
        previous = out[-1] if out else ''
        if previous and '\u0CBE' <= previous <= '\u0CD6':
            if previous == sign:
                continue                                  # the font's two copies of one stroke
            compound = COMPOUND.get((previous, sign))
            if compound:
                out[-1] = compound
                continue
            return ''.join(out), False
        out.append(sign)
    text = ''.join(out)
    # The two halves of a compound sign also arrive as one literal sign plus one rebuilt sign (ಹ + ೆ + É + ೀ
    # is ಹೇಳಿ: the É rebuilds to ೆ and the ೀ was already on the page). Collapse them over the finished string,
    # in either order, because the font draws the pair whichever way the two strokes were copied.
    for (first, second), compound in COMPOUND.items():
        text = text.replace(first + second, compound)
    return text, True


def readings(token, fixups):
    """Every way the font's torn keys in one token could read as the Kannada the books print.

    The head stroke `À` is dropped first. It is the stroke the font draws in front of every consonant
    and it carries no letter at all (tidy() already deletes it from the finished line), but pdftotext
    often glues it to the end of a torn token: `ಗ್ರಾªುÀ` is ಗ್ರಾಮ and `ಅಧಿಕಾರಿಗ¼ುÀ` is ಅಧಿಕಾರಿಗಳು.
    The vocabulary test compared those readings with a trailing `À` still attached, which no printed
    word has, so every one of them was reported "unproven" even though the letters were already right.
    Dropping the stroke here costs nothing — it is never a letter — and lets the gate judge the word
    the page actually printed.
    """
    token = token.replace('À', '')
    fixups = fixups or {}
    out = []
    for reading in expand(token):
        for glyph, replacement in TORN.items():
            reading = reading.replace(glyph, replacement)
        for glyph, replacement in fixups.items():
            reading = reading.replace(glyph, replacement)
        reading = swap_marks(reading)
        # A full stop printed tight between a Kannada consonant and a vowel sign is a font artifact, not
        # punctuation: the sign hangs off the consonant before it, so a sentence break can never sit inside the
        # syllable. The same rule tidy() already applies to a dot before a virama, here for a dot before any
        # vowel sign because the base key it follows is only a Kannada letter once expand() has run. The Class 1
        # poem page set ಸಿದ್ಧತೆ as `ಸಿದ್ಧv.É`; after expand it is `ಸಿದ್ಧತ.ೆ`, and dropping the dot lets the sign
        # attach where it belongs. A digit before the dot (a decimal) is untouched: the lookbehind needs a
        # Kannada consonant or virama immediately before it.
        reading = re.sub(r'(?<=[\u0C95-\u0CB9\u0CCD])\.(?=[\u0CBE-\u0CCC\u0CCE-\u0CD6])', '', reading)
        if reading not in out:
            out.append(reading)
    # The reph's two possible homes, tried after the table has done its work so a token is only offered the
    # positions its letters can actually take.
    for reading in list(out):
        for variant in reph_positions(reading):
            if variant not in out:
                out.append(variant)
    # A vowel sign the page drew one syllable late, and a ು that is the next glyph's head stroke: same idea,
    # every position offered and the vocabulary gate keeps the one the books print.
    for reading in list(out):
        for variant in sign_moved(reading) + trail_u(reading) + shift_signs(reading) + conjunct_swap(reading):
            if variant not in out:
                out.append(variant)
    # A dependent vowel sign can never follow the anusvara or the visarga: those two close a syllable that
    # already carries its sign, and the next sign in real Kannada always hangs off the consonant before them
    # (`ಹುಂಡ`, `ಗುಂಡ`, `ಸಂಘ`). The font prints the sign of the letter in front of it one glyph run later, so a
    # torn word often arrives as `ಕgಂ` + `ೆ` and the tidy() weld leaves `ಂ` + `ೆ`, a pair that cannot be read.
    # The reading without the nasal is offered as an alternative — `ಕರೆ` for `ಕಂೆ` — and the vocabulary gate
    # still decides: `ಕರೆಯುತ್ತಿದ್ದರು` is printed, `ಕಂರೆಯುತ್ತಿದ್ದರು` is not. Nothing is dropped from the page by
    # this; it only adds a reading that the gate has to prove.
    for reading in list(out):
        for found in re.finditer('[\u0C82\u0C83](?=[\u0CBE-\u0CD6\u0CE2-\u0CE3])', reading):
            variant = reading[:found.start()] + reading[found.end():]
            if variant not in out:
                out.append(variant)
    return out


def read_line(text, fixups, trust=False):
    """The line as reading text, or None when a token holding a font key has no printed reading.

    A word the font set in two glyph runs reaches the page with a space inside it (`ಕರೆ` at the end of one
    line and `ಯುತ್ತಿದ್ದರು` at the head of the next), and after the keys are expanded neither half is a word on
    its own, so the whole line waited. The same proof as everywhere else applies: the two halves are joined and
    the joined token must be a word the books already print. Only one pair is tried per line — the first merge
    that makes the line read — because a second merge in the same line would be a different repair and this
    gate is not the place to guess which.
    """
    line = read_line_words(text, fixups, trust)
    if line:
        return mend_spaces(line, fixups)
    tokens = text.split()
    for index in range(len(tokens) - 1):
        joined = tokens[:index] + [tokens[index] + tokens[index + 1]] + tokens[index + 2:]
        line = read_line_words(' '.join(joined), fixups, trust)
        if line:
            return mend_spaces(line, fixups)
    return None


def mend_spaces(text, fixups):
    """Close a space the page opened inside a word, when the joined word is one the books print.

    The font is set as separate glyph runs and pdftotext sometimes opens a space at the run boundary, so a
    word arrives as two tokens (`ಒಪ್ಪಿಗೆ ಯನ್ನು`, `ಪತ್ರಿಕೆ ಯಲ್ಲಿರುವ`). After the keys are expanded both halves
    can look like words — `ಒಪ್ಪಿಗೆ` is printed and `ಯನ್ನು` reaches the page in the book's own word lists — so
    the per-token gate has nothing left to refuse and the split survives into the line.

    The only proof that the two halves are one word is the one this tool uses everywhere: the joined form must
    be printed in the books. `ಒಪ್ಪಿಗೆಯನ್ನು`, `ಪತ್ರಿಕೆಯಲ್ಲಿರುವ`, `ಕಥೆಯನ್ನು` and `ಪ್ರಶ್ನೆಗಳಿಗೆ` all are; `ಗೆಳೆ
    ಯರೇ` is not, so that one stays split rather than being invented. A tail longer than eight letters is not
    offered: at that length a join is two words the page happened to print next to each other, not one word
    torn in half.
    """
    tokens = text.split()
    index = 0
    while index < len(tokens) - 1:
        first, second = tokens[index], tokens[index + 1]
        core_first, core_second = first.strip(PUNCT), second.strip(PUNCT)
        # A punctuation mark between two tokens is the book's list separator, not a torn word: welding the
        # comma-stripped halves of `ಣ, ನ, ಮ` into `ನಮ` invented a word on 16 Dec when the nasal keys were
        # repaired. Both halves must be bare Kannada slices and at least two letters long, so two one-letter
        # list items can never join into a printed word by accident.
        if (not re.fullmatch('[\u0C80-\u0CFF]+', first) or not re.fullmatch('[\u0C80-\u0CFF]+', second)
                or len(core_first) < 2 or len(core_second) < 2):
            index += 1
            continue
        # A case tail can be welded onto the word before it, and so can a fragment that cannot stand as a word
        # at all. Welding two ordinary printed words that happen to join into a third printed word is how
        # `ನಡೆ ನುಡಿ` became `ನಡೆನುಡಿ` — two words of the book's own prose run together because the compound
        # also exists elsewhere. A tail that is a case ending (`ಯನ್ನು`, `ಗಳಿಗೆ`, `ಯಲ್ಲಿರುವ`) can never stand
        # on its own in that place, and neither can one the books never print alone (`ಹಿಸಿದ` in `ಕಳು ಹಿಸಿದ`);
        # a tail that is an ordinary word stays where the page put it.
        tail = (core_second in ENDINGS or core_second.startswith('ಯ')
                or not known(core_second) or not known(core_first))
        if (tail and len(core_second) <= 8
                and re.fullmatch('[\u0C80-\u0CFF]+', core_second)
                and re.fullmatch('[\u0C80-\u0CFF]+', core_first)
                and known(core_first + core_second)):
            tokens[index] = core_first + core_second
            del tokens[index + 1]
            continue
        index += 1
    return ' '.join(tokens)


def read_line_words(text, fixups, trust=False):
    """Put the font's keys back, and accept the line only when every rebuilt token is a word the books print.

    The gate is the books' own vocabulary: a token holding a font key is not a guess, it is one of the few
    letters that key can be, and the reading has to be a word the books already print (a new case ending is
    allowed). Requiring that per token replaces the old "at most two torn tokens in a line" cap. The cap was
    there because two rebuilt words in one line were thought indistinguishable from a coincidence; but a
    rebuilt word no book prints is exactly the coincidence it feared, and a third proven word in the same line
    is no less proof than the first two. Lines with three clean rebuilds (`ಸಾಕಿದ`, `ಬೆಳೆಸಿದ`, `ನೋಡಿದ`) sat in
    `damaged` for that reason alone.
    """
    tokens = text.split()
    holes = []
    for index, token in enumerate(tokens):
        if not re.search('[\u0C80-\u0CFF]', token) or not any(char in LETTERKEYS for char in token):
            continue
        options = [reading for reading in readings(token, fixups) if known(reading)]
        if len(options) > 1:
            # Two readings of one torn token that differ only in where the reph sits are both words the books
            # print, and nothing in the page says which one this is: the font types the reph after the
            # consonant it belongs over and Unicode puts it before, but a subscript ra is the same two
            # characters the other way and only the word itself says which (defect #49). The corpus cannot
            # settle it either, because the converter reads every reph the same way, so the wrong side of the
            # pair is itself in the corpus (`ಸವ್ರ` for ಸರ್ವ, `ಕತ್ರವ್ಯ` for ಕರ್ತವ್ಯ — 210 page lines each).
            # Choosing whichever side the corpus happens to hold would put a wrong word in a child's book, so
            # a line like that waits for the page, the same way a doubtful base does.
            for earlier, later in itertools.combinations(options, 2):
                if later in reph_positions(earlier) or earlier in reph_positions(later):
                    return None
        if not options:
            # The word's last vowel sign was printed one line further on, so the letters are certain and the
            # sign is the only thing missing: `ಪ್ರಾಮಾಣಿಕತ` for ಪ್ರಾಮಾಣಿಕತೆ, `ದಿನಾಚರಣ` for ದಿನಾಚರಣೆ,
            # `ಆಚರಣ` for ಆಚರಣೆ. The font sets a sign as its own glyph run and pdftotext carried it to the next
            # page line, so the token here cannot be completed from inside itself. Each sign the page can print
            # is offered and only one whose finished word the books print is kept — that is the same proof
            # known() makes everywhere, and a stem no book completes stays in `damaged` rather than closing as
            # a word nobody wrote.
            options = [reading + sign for reading in readings(token, fixups) for sign in SIGNTAIL
                       if known(reading + sign)]
        if not options:
            return None                               # a key no printed word supports: wait, do not guess
        holes.append((index, options))
    if not holes:
        return accepts(swap_marks(' '.join(tokens)), trust)
    for combo in itertools.product(*[options for _, options in holes]):
        trial = list(tokens)
        for (index, _), reading in zip(holes, combo):
            trial[index] = reading
        candidate = accepts(swap_marks(' '.join(trial)), trust)
        if candidate:
            return candidate
    return None


# The font draws ಮ, ಯ and the compound sign ೇ out of a base and two strokes, and on some pages pdftotext copies
# the strokes in the other order. `ª` followed by the i-stroke is the ಮ key: the table's only `ª`+i keys are
# `ªÀÄ` (ಮ), `ªÀiÁ` (ಮಾ), `ªÀiï` (ಮ್) and `ªÀiË` (ಮೌ), all of them ಮ, so the i cannot be any other letter
# there (`ಪ್ರಾªiಾಣಿಕ` is ಪ್ರಾಮಾಣಿಕ, `ವ್ಯಾಯಾವಿ` is ವ್ಯಾಯಾಮ). `iÀು` is the same tear on ಯ (`AiÀÄ` with its `A`
# torn off). ೆ + ೀ is ೇ; the font prints that pair as ೀ + ೆ in the same breath as it prints it the other way
# round, so `ªೀÉ` is ವೇ. Each rewrite is applied before the table's own reading, and the vocabulary gate below
# still decides whether the finished line comes back — the rewrite narrows the glyph, it never accepts a line
# by itself.
#
# `ªುÀ` used to be rewritten to ಮ here, on the theory that it was `ªÀÄ` with its strokes swapped. It is not:
# `ªÀÅ` is the font's ವು, the À belongs to the head stroke of the glyph that follows, and the rewrite turned
# `ವೊದಲಾದªುÀ ಗಳಿಂದ` into "ವೊದಲಾದಮ ಗಳಿಂದ" — plausible noise the gate then shipped. The ವ/ಮ question is already
# answered by the doubtful-base list (`ª` is tried both ways and only a reading that makes words the books
# print survives), so the special case is gone.
REORDER = (('ªi', 'ಮ'), ('iÀ\u0cc1', 'ಯ'), ('ª\u0cc0É', 'ವೇ'),
           # `ವi` is the same ಮ key one step later in the pipeline: the converter had already turned the
           # `ª` into ವ (its doubtful-base reading) and left the i-stroke behind, so the token reads
           # `ವ್ಯಾಯಾವi` for ವ್ಯಾಯಾಮ in the Class 1 exercise page (kannada-g1 ch04). The i is a font stroke
           # and never a letter, and no clean paragraph in the twenty books prints `ವi`, so nothing already
           # converted can be touched by this; the vocabulary gate still has to accept the finished line,
           # which is why the repair lands only where the result is a word the books print.
           ('ವi', 'ಮ'),
           # The font's torn aspirate key, one step after conversion: `¨sÀ` (ಭ), `zsÀ` (ಧ) and `¥sÀ` (ಫ)
           # lost their `s` half, so the base was converted (`ಬ`, `ದ`, `ಪ`) and the `s` left as a latin
           # letter right beside it. Every occurrence in the twenty books is one of these three (`ಬಿs` is
           # ಭಿ in ಅಭಿಮನ್ಯು, ಅಭಿವೃದ್ಧಿ, ಸ್ವಾಭಿಮಾನ, ಪಟ್ಟಾಭಿಷೇಕ; `ದಿs` is ಧಿ in ಅಧಿಕ, ಸಂಬಂಧಿಸಿದ, ಗಾಂಧೀಜಿ;
           # `ಪಿs` is ಫಿ in ಕಾಫಿ), so the pair is read before the table and the vocabulary gate still decides
           # whether the line comes back. `ದಿsೀ` and `ಬಿsೀ` are the same tear with the long ೀ sign, which
           # has no short ಿ: `ದಿsೀರ` is ಧೀರ and `ಗಂಬಿsೀರ` is ಗಂಭೀರ, so the short sign is dropped with the s.
           ('ಬಿsೀ', 'ಭೀ'), ('ಬಿs', 'ಭಿ'), ('ದಿsೀ', 'ಧೀ'), ('ದಿs', 'ಧಿ'), ('ಪಿs', 'ಫಿ'),
           # `e` is the ಜ key's first half (`eÀ`), and it only survives beside the lost `್ಞ` of ಜ್ಞ: `ವಿe್ಞÁನಿ`
           # is ವಿಜ್ಞಾನಿ, `e್ಞÁನಪೀಠ` is ಜ್ಞಾನಪೀಠ. It is not mapped alone because the one other bare `e`
           # in the books is `ಕ್ರೋಮೋeೋಮು` (ಕ್ರೋಮೋಸೋಮು), where it is a different glyph — handled by its
           # own exact override instead.
           ('e್ಞ', 'ಜ್ಞ'))


def reorder(text):
    for glyph, replacement in REORDER:
        text = text.replace(glyph, replacement)
    return text


# The ra-reph. The font draws it as a stroke hanging off a letter, and pdftotext sometimes copies that stroke
# one letter late: `ಪಶ್ರ್ನಿಸಿದ` is ಪ್ರಶ್ನಿಸಿದ, `ಮಾಗ್ರದ` is ಮಾರ್ಗದ, `ಪತಿP್ರ` is ಪತ್ರಿಕ. Nothing here decides
# which position is right — a reph and a following ರ are the same two Unicode characters (್ + ರ against ರ + ್)
# and only the word says which it is. So every position is offered as a reading and the vocabulary gate keeps
# the one whose word the books already print; a reph that no book supports changes nothing at all. The sign
# sits between the two letters in the source (`ತ` + `ಿ` + `ಕ್ರ` for ಪತ್ರಿಕ), so it is allowed to travel with
# them, and it needs a consonant on both sides to be the reph of either.
REPH = re.compile(r'([\u0C95-\u0CB9])([\u0CBE\u0CBF\u0CC0\u0CC1\u0CC2\u0CC3\u0CC6\u0CC7\u0CC8\u0CCA\u0CCB\u0CCC]?)'
                  r'([\u0C95-\u0CB9])\u0CCD\u0CB0')


def reph_positions(reading):
    """The same reading with the reph moved one letter forward, in both orders Kannada can write it.

    `A B ್ರ` reads A + ್ + ರ + B when the reph hangs on the letter before (ಪ್ರಶ, ತ್ರಿಕ) and A + ರ + ್ + B
    when it is a plain ra joining the letter after (ಮಾರ್ಗ, ದರ್ಶನ). Both are offered; the gate chooses.
    """
    extra = []
    for match in REPH.finditer(reading):
        first, sign, second = match.group(1), match.group(2), match.group(3)
        for moved in (first + '\u0CCD\u0CB0' + sign + second,
                      first + sign + '\u0CB0\u0CCD' + second):
            variant = reading[:match.start()] + moved + reading[match.end():]
            if variant != reading and variant not in extra:
                extra.append(variant)
    return extra


# A dependent vowel sign the page drew one syllable late. The font sets a word as separate glyph runs, so
# `ಬೆಳೆಸಿ` arrived as `ಬೆ¼ಸಿ É` — the ೆ belonging to ಳ printed after ಸಿ. Any consonant inside the token
# without a sign of its own can be the one it hangs on; the gate keeps only a word the books print, so a
# wrong home is refused rather than shipped (`ಬೆಳೆಸಿ` is printed, `ಬೆಳಸೆಿ` is not).
SIGNCHARS = '\u0CBE\u0CBF\u0CC0\u0CC1\u0CC2\u0CC3\u0CC6\u0CC7\u0CC8\u0CCA\u0CCB\u0CCC\u0CD5\u0CD6'

# The vowel signs a word can be missing when its last one was printed on the next page line. The set is the
# signs the font sets on their own (`Á` ಾ, `É` ೆ, ...) plus the two the page draws as a stroke (ಿ, ು): those
# are the ones pdftotext carries past a line break, and a tail nobody prints is refused by the gate.
SIGNTAIL = '\u0CBE\u0CBF\u0CC0\u0CC1\u0CC2\u0CC6\u0CCA\u0CCC'


def sign_moved(reading):
    """The same word with its trailing vowel sign hung on an earlier consonant."""
    if not reading or reading[-1] not in SIGNCHARS:
        return []
    sign, body = reading[-1], reading[:-1]
    out = []
    for index, char in enumerate(body):
        if ('\u0C95' <= char <= '\u0CB9'
                and (index + 1 == len(body) or body[index + 1] not in SIGNCHARS)):
            variant = body[:index + 1] + sign + body[index + 1:]
            if variant not in out:
                out.append(variant)
    return out


def trail_u(reading):
    """The same word without a trailing ು.

    ಂ is set as `ªÀÄ` and the head stroke of the glyph after it makes `ªÀÄÀ`, which reaches this tool as
    `ª` + ು: `ಗ್ರಾಮಕ್ಕೆ` arrived as `ಗ್ರಾªುÀ ಕ್ಕೆ`. Offered as an alternative only, after the reading that
    keeps the sign, so a word that really ends in ು (`ಮಕ್ಕಳು`) is never touched.
    """
    if reading.endswith('\u0CC1') and len(reading) > 3:
        return [reading[:-1]]
    return []


CONJUNCT = re.compile(r'([\u0C95-\u0CB9])([\u0CBE-\u0CCC\u0CCE-\u0CD6\u0CE2-\u0CE3]?)'
                      r'([\u0C95-\u0CB9])\u0CCD([\u0C95-\u0CB9])')


def conjunct_swap(reading):
    """Swap the two halves of a half-form the font printed in reverse: ಸನ್ತ -> ಸ್ತನ.

    The Nudi font builds a conjunct out of its two letters and then the virama, so `ಬೆಸ್ತನು` reached the
    page as `ಬೆಸನ್ತ` (ಸ + ನ + ್ + ತ) instead of ಸ + ್ + ತ + ನ. The letters are all there and only their
    order is wrong, which is why the word failed the gate while every glyph in it was certain. Only the
    nearest reading is offered and the vocabulary gate keeps it: `ಕನ್ನಡ` swaps into `ಕ್ಡನ`, which no book
    prints and is refused.
    """
    out = []
    for match in CONJUNCT.finditer(reading):
        first, sign, second, third = match.group(1), match.group(2), match.group(3), match.group(4)
        variant = (reading[:match.start()] + first + sign + '\u0CCD' + third + second
                   + reading[match.end():])
        if variant != reading and variant not in out:
            out.append(variant)
    return out


def shift_signs(reading):
    """Move a dependent vowel sign back onto the nearest letter before it that carries none.

    The font sets a word as separate glyph runs, so a sign can reach the page after the letter that follows
    it: `ತೆಗೆದುಕೊಂಡು` arrived as `ತೆಗದೆು` (ತ + ೆ + ಗ + ದ + ೆ + ು), where the second ೆ belongs to ಗ.
    Every sign is offered one home earlier, and only a reading whose word the books print is kept, so
    `ತೆಗೆದು` (printed) survives and a move that makes no printed word is refused.
    """
    out = []
    for position, char in enumerate(reading):
        if char not in SIGNCHARS:
            continue
        for earlier in range(position - 2, -1, -1):
            letter = reading[earlier]
            if not ('\u0C95' <= letter <= '\u0CB9'):
                continue
            following = reading[earlier + 1] if earlier + 1 < len(reading) else ''
            if following in SIGNCHARS or following == '\u0CCD':
                continue
            variant = (reading[:earlier + 1] + char + reading[earlier + 1:position]
                       + reading[position + 1:])
            if variant != reading and variant not in out:
                out.append(variant)
            break
    return out


def merge_torn(text, fixups):
    """Join a torn token to the clean fragments either side when the joined word is one the books print.

    The font sets a word as separate glyph runs and pdftotext opens a space at the run boundary, so a torn
    word can arrive as `ಮಾಡು` + `ತ್ತಿgು` + `ವೆ`: the middle token holds the key, and neither it nor the pair is a
    printed word, while the three together are (`ಮಾಡುತ್ತಿರುವೆ`). Only a window holding a token with a font key is offered
    -- two clean words that happen to join into a third printed word is the `ನಡೆ ನುಡಿ` mistake mend_spaces()
    documents -- and only a joined reading the books print is kept, so a wrong window changes nothing.
    The window covering the most tokens wins: a shorter one can close on a real but different inflection
    (`ಮಾಡುತ್ತಿರು`) and leave the rest of the word orphaned.
    """
    tokens = text.split()
    best = None
    for index, token in enumerate(tokens):
        core = token.strip(PUNCT)
        if not any(char in LETTERKEYS for char in core):
            continue
        if any(known(reading) for reading in readings(core, fixups)):
            continue
        for left in (0, 1, 2):
            for right in (0, 1, 2):
                if left == 0 and right == 0:
                    continue
                start, end = index - left, index + right + 1
                if start < 0 or end > len(tokens):
                    continue
                chunk = ''.join(part.strip(PUNCT) for part in tokens[start:end])
                if len(chunk) < 4 or not re.search('[ಀ-೿]', chunk):
                    continue
                if best and end - start <= best[0]:
                    continue
                for reading in readings(chunk, fixups):
                    if known(reading):
                        best = (end - start, index, start, end, reading)
                        break
    if not best:
        return []
    _, index, start, end, reading = best
    return [' '.join(tokens[:start] + [reading] + tokens[end:])]


# The alphabet lesson's dead-consonant rows print the halant form with the virama copied before the letter
# (`ïP ïQ` becomes `್ಕ ್ಖ`), because the Nudi font draws the dead consonant from its subscript sign. A line
# that is nothing but three or more of those tokens is the book's own chart, and Unicode writes each dead
# letter consonant first (`ಕ್`); no word of Kannada prose opens on a virama, so the swap is safe when the
# whole line is the chart and cannot touch a torn tail inside a sentence.
DEAD_ROW = re.compile(r'^(?:\s*\u0CCD[\u0C95-\u0CB9]){3,}\s*$')


def clean_candidate(text, fixups, chart=True, band=True):
    """A repaired line, or None while a stray glyph is still in it, or when the result is not real Kannada.

    `chart` switches the alphabet-band stripper on. It is on for a damaged line of the cut, where a slice of
    the chart does land inside prose. A joined line turns both strippers off (`band=False`): the stripper
    drops runs of short tokens, and a torn word is a run of short tokens, so it can eat the very fragment the
    join exists to recover. `ಎಚg ್ಚ U` + `À ೂ` came back as nothing at all with it on, and dropping a word is
    worse than leaving the line damaged.
    """
    # A line with no stray glyph of the font in it is the converter's own reading of the page, not a rebuild.
    # Its vocabulary floors may be skipped (see accepts); a line carrying any residue or Latin key still has
    # to prove every rebuilt word against the books. An exact override is the same kind of certainty: once
    # the file's own replacements leave no stray glyph behind, nothing in the line was guessed.
    # The two Nudi keys the table has no `À` form for survive as plain `Y` and `k` (BASE documents that they
    # are ಙ and ಞ everywhere in these books, and the alphabet rows print them as `ಅಂ ಅಃ Y k`), so the bare
    # tokens (and the keys inside a torn token) become the two letters before the gate looks at the line.
    if re.search('[\u0C80-\u0CFF]', text):
        text = re.sub(r'(?<![A-Za-z])Y(?![A-Za-z])', '\u0C99', text)
        text = re.sub(r'(?<![A-Za-z])k(?![A-Za-z])', '\u0C9E', text)
    probe = text
    for glyph, replacement in (fixups or {}).items():
        probe = probe.replace(glyph, replacement)
    # The book's standalone `x` opposite mark (see OPPOSITE_X) is not a font key, so it must not make a
    # line look like it was rebuilt from torn glyphs and send it through the vocabulary floors that refuse
    # the short `ಮಾದರಿ : ಭಯ x ಅಭಯ` exercise line (ಭಯ is a two-letter word the corpus does not list).
    trust = not re.search(r'[A-Za-z\u0080-\u00FF]', OPPOSITE_X.sub(' ', probe))
    if DEAD_ROW.match(text):
        text = re.sub(r'\u0CCD([\u0C95-\u0CB9])', lambda m: m.group(1) + '\u0CCD', text)
    if band:
        text = band_free(text, chart_debris=chart)
    text, certain = rebuild_signs(reorder(text))
    if not certain:
        return None
    # join_tails() before the head stroke is dropped, so `£ À` closes into the one key `£À` instead of leaving
    # a bare `£` that the vocabulary gate then has to read as a whole letter on its own.
    text = close_tails(text, fixups)
    text = shards(join_tails(text), fixups).replace('À', '')
    text = drop_stray(tidy(text))
    # The overrides file is defined as exact strings that always stand for the same Kannada, and
    # fixups_into_pages() already writes it into the page text under that contract. A converted form
    # can only exist *after* rebuild_signs has put the lost vowel signs back (`ಪಾಠಪÇವ್ರ` is
    # ಪಾಠಪೂವ್ರ, and only then does the file's `ಪೂವ್ರ` -> `ಪೂರ್ವ` rule match), so the same
    # substitution is applied to the whole line here. Without it a damaged line kept the wrong reph
    # order the corpus had already learned, and the vocabulary gate refused the right word.
    for glyph, replacement in (fixups or {}).items():
        text = text.replace(glyph, replacement)
    line = read_line(text, fixups, trust)
    if not line:
        for variant in merge_torn(text, fixups):
            line = read_line(variant, fixups, trust)
            if line:
                break
    if line:
        # read_line() closes a space the page opened inside a word. Two printed words joined into one printed
        # word is the only proof it accepts, but the join still costs a word of the line, and accepts() wants
        # three of them, so the finished line goes back through the gate rather than past it.
        merged = mend_spaces(line, fixups)
        return accepts(merged, trust)
    return None


def residual(text):
    """The line as the repair sees it: alphabet band out, torn tails closed, the head stroke dropped.

    A damaged page carries two different things: the font's stray keys, and the decorative alphabet band
    every page prints. The band is page furniture the repair throws away; it is not a word with a glyph in
    it, and it is the wrong thing to read when you are trying to decide what a glyph stands for. Reporting
    the raw line put `ಇP S U ಃಐ` at the top of the list on every run, so the shapes that actually block a
    line sat below the noise. This strips the band first so the context printed is the one that has to be
    explained.
    """
    text, _ = rebuild_signs(reorder(band_free(text, chart_debris=True)))
    fixups = repair_fixups()
    return tidy(shards(join_tails(text), fixups).replace('À', ''))


def mid_word(text):
    """True when this reading line starts in the middle of a word.

    A Kannada line can never open on a dependent vowel sign, a virama or the font's head stroke: every one of
    them hangs off a letter that was printed before it. So a line that does is not a line at all, it is the
    tail of the line above — pdftotext broke one printed line in two when the font set it as separate glyph
    runs.

    The head stroke is tested on the *raw* line, before tidy() runs. residual() calls tidy(), which deletes
    `À` as a leftover mark, so a line that opens on the stroke came back looking like it opened on a letter and
    `--join` skipped it. That is the commonest shape a torn word's tail takes (`À ುÀ ್ನ` for the last two
    letters of a word), and the skip is why the join found 3 lines where this proves 88: the stroke is the one
    piece of evidence that says the tail belongs to the line before, and it was being erased before the test.
    """
    raw = text.split()
    if raw and (raw[0].startswith('À') or raw[0].startswith('\u0CCD')):
        return True
    text = residual(text)
    if not text:
        return False
    return ('\u0CBE' <= text[0] <= '\u0CD6') or text[0] in 'À\u0CCD'


def torn_tail(text, fixups=None):
    """True when the line's last token is a word fragment, i.e. its tail sat on the line below.

    mid_word() is the same wound at the other end. Both are needed to explain the pass count, and the count
    is the whole reason this function exists: a page that splits one printed sentence over three or four
    physical lines leaves damage at *both* ends of every line in the middle, and `--join` merges a torn line
    with the line above, so the merged line then carries the next line's fragment at its own end, fails the
    gate, and the join reports 0. Measured on 10 Dec: of the 90 lines waiting, 50 open mid-word, 44 end on a
    torn word, 28 are torn at both ends, and raising every lever at once (all thirty Nudi single-letter keys,
    four more case endings, the reph orders) repairs none of them. A mapping cannot close a line boundary;
    that needs the run stitched, which is the cut's job (defect #334).

    The test is the residual reading, so the alphabet band and the head stroke are already gone: what is
    left at the end is either a token still holding a font key (`ಹೆg¼`), or one made only of vowel signs
    (`¨`, `À`), and neither can stand at the end of a printed word.
    """
    tokens = residual(text).split()
    if not tokens:
        return False
    last = tokens[-1].strip(PUNCT)
    if not last:
        return False
    if any(char in LETTERKEYS for char in last):
        return True
    return all('\u0CBE' <= char <= '\u0CD6' or char == 'À' for char in last)


def is_torn(line):
    """True when this raw page line still holds a glyph of the font, a Latin key or a latin-1 residue.

    The join below closes one tear, and a tear has damage on both sides: the head of the word stops in the
    middle of a key and the tail picks it up. A line with no damage of its own is not the other half of
    anything — if a mid-word line follows it, that line's head never reached the page at all, and gluing it
    to an unrelated sentence would put a stray fragment inside real prose. Twelve of the first sixteen joins
    tried without this test were exactly that.
    """
    return bool(re.search('[\u0080-\u00FF]|[A-Za-z]', line))


LETTER = re.compile('[\u0C85-\u0CB9]')


def keeps_letters(text, candidate):
    """True when the repair did not throw away the line's Kannada letters.

    A shredded page line is a pile of fragments, and a repair can pass the vocabulary gate while dropping most
    of them: `ಕೈ ಬರೆ ಒಂದ ತಿಸ ಲು` came back out of a line that also held `ಅಕ್ಷರಗಳನ್ನು ಗುರುತಿಸಲು`, which reads as
    words but is not the sentence the book printed. Letters are the one thing a repair only ever turns glyphs
    into — it reorders vowel signs, it never removes a letter — so a candidate holding far fewer letters than
    the page printed has lost text. Under three quarters it is refused and the line stays in `damaged`.
    """
    return len(LETTER.findall(candidate)) >= 0.75 * len(LETTER.findall(text))


def keeps_words(text, candidate):
    """True when every already-clean Kannada word of `text` is still in `candidate`.

    The join is allowed to rebuild the torn words, and it is not allowed to lose anything else. A word with
    no font glyph in it is a word the page printed plainly; if the repaired line does not contain it, the
    repair threw text away (`ಸೇರಿಸಿ ಹೇಳಿಸಿ ಮತ್ತು ಬರೆಯಿಸಿ` came back as four words short after a three-line
    join, which is the one thing this lane must never do). Comparing on the substring is enough because the
    cleanup only ever joins or replaces glyph runs, never reorders whole words.
    """
    for token in text.split():
        core = token.strip('.,;:!?"\'()[]{}`')
        if not core or re.search('[A-Za-z\u0080-\u00FF]', core):
            continue
        # A chart shape is page furniture, not a word the page printed: `ಖಿಔ` and `ಖಿಃ` stand in the
        # alphabet band every page carries, and counting them as words refused the Class 1 poem line that
        # had just been repaired around them. The stripper may remove what `debris` already calls furniture.
        if debris(core):
            continue
        if re.search('[\u0C80-\u0CFF]{3,}', core) and core not in candidate:
            return False
    return True


def leading_fragment(tokens):
    """How many tokens at the head of a line are a word fragment and nothing else.

    They carry no Kannada letter: head strokes, the font's vowel signs and the keys whose letter was printed
    on the line before. A word cannot open on those, so a line that does is the tail of the previous line.

    A token that opens on a virama or a vowel sign is a fragment for the same reason, even though it carries
    letters after the mark: no Kannada word begins with `್` or with `ಾ`. The font prints the tail of a torn
    word that way (`À ುÀ ್ನ` is the end of ಅನ್ನು, `್ರ ್ನÉ` is the end of ಪ್ರಶ್ನೆ), and leaving those out of the
    count kept whole lines waiting on a head that only needed the line before it. Nothing is carried on this
    test alone: carry_head() still puts the pair through the repair and the vocabulary gate.
    """
    count = 0
    for token in tokens:
        if token[0] in MARKSIGNS or token[0] == '\u0CCD':
            count += 1
            continue
        if re.search('[\u0C85-\u0CB9]', token):
            break
        if not re.search('[\u00C0\u0CBE-\u0CD6]|[A-Za-z\u0080-\u00FF]', token):
            break
        count += 1
    return count


def carry_head(out, line, fixups):
    """Give the fragment a line opens with back to the end of the line before it.

    `ಕನಸನ್ನು` reaches the page as `ಕ£¸` at the end of one line and `À ುÀ ್ನ` at the head of the next, because
    the font is set as separate glyph runs. The fragment goes back onto the previous line and the pair is
    put through the same repair and the same vocabulary gate as any other damaged line; the rest of the line
    goes on as its own line, to be repaired by `--apply` in the cut. Nothing is written unless the finished
    line keeps every word the page printed and a printed word supports the rebuild, so a fragment that
    cannot be placed is left exactly where it was.
    """
    tokens = line.split()
    if not out or not tokens:
        return line
    count = leading_fragment(tokens)
    if not count:
        return line
    head = ' '.join(tokens[:count])
    joined = out[-1] + ' ' + head
    repaired = clean_candidate(joined, fixups, band=False)
    if not (repaired and not mid_word(repaired) and keeps_words(joined, repaired)
            and keeps_letters(joined, repaired)):
        return line
    # The point of the carry is to finish the word the previous line stopped in the middle of, so that word
    # has to be one the books print. Without this test the join could close on a shape that reads but is not
    # a word (`ಕನಸೂ` for ಕನಸು), which is exactly the plausible-looking damage this lane exists to refuse.
    if not known(repaired.split()[-1].strip(PUNCT)):
        return line
    # The fragment is only the end of the previous line's word when the rest of this line is a new word. If
    # what remains still carries a font key it is the same torn word (`ಎಂದು ಕgಂ` + `É iÀುುತ್ತಿz್ದÀ`), and
    # carrying just the sign up would leave `ಎಂದು ಕರೆ` on one line and `ಯುತ್ತಿದ್ದರು` cut in two on the next —
    # a word that reads but is wrong, which is exactly what this lane must not ship. That pair is the join's
    # job (both lines go through it whole), never the carry's.
    rest = tokens[count:]
    if rest and torn_token(rest[0]):
        return line
    # And the carried head is only the end of the previous line's word when what stays behind is a word of
    # its own. If the remainder opens on a vowel sign or a virama, the head was not the previous word's tail
    # at all: the same word continues into what is left (`ಕ¯ೂ` + `É ್ಲೀ ಮಣ್ಣೋ` carried the ೆ up and left
    # `್ಲೀ` behind, writing `ಕೊಲೆ` for a game name that is not that word). mid_word() is the tool's own
    # statement of that rule, so a carry that leaves a mid-word remainder is refused rather than guessed.
    if rest and mid_word(' '.join(rest)):
        return line
    out[-1] = repaired
    return ' '.join(rest) if rest else None


SUFFIX_START = set(ENDINGS) | {'ನನ್ನ', 'ನ್ನ', 'ಯನ್ನು', 'ಗಳು', 'ಗಳ', 'ಲ್ಲ'}


def whole_start(candidate, counts):
    """True when a joined line opens on a whole printed word, not the tail of the line before.

    A join that starts mid-word writes wrong text that still reads: `ನ್ನ ತದ್ಭವ ಎಂದು` and `ಸಿದ ಸಮಿತಿಯ` have
    only real words, so the vocabulary gate cannot see the wound. The head word has to be one the lessons
    print twice (a fragment or a name typed once is not a sentence opening), may not be a bare case
    ending, and a single letter is only a word when it is an independent vowel (`ಈ`, `ಆ` are words; a lone
    consonant is a torn glyph).
    """
    for token in candidate.split():
        core = token.strip(PUNCT + '`‘’“”')
        if not re.search('[\u0C80-\u0CFF]', core):
            continue
        if core.isdigit():
            return True
        if len(core) == 1:
            return 'ಅ' <= core <= 'ಔ'
        if core in SUFFIX_START:
            return False
        return counts.get(core, 0) >= 2
    return False


def join_pages(fixups, slug=None, dry=False, depth=3):
    """Put a printed line back together after pdftotext cut it in two.

    The Nudi font is set as separate glyph runs, so one printed line often arrives as two: the head ends in
    the middle of a key and the next line opens on the sign that belongs to it. Nothing is guessed here — the
    two halves are joined and handed to the same repair (and the same vocabulary gate) as any other damaged
    line, and only a join that reads as words the books already print is written back.

    Three lines back. A word is cut once in these books, but the page also breaks a *sentence* across three
    physical lines, and the middle one is a run of signs with no letter of its own (`À ್ಲ ಸೂಕª` / `್ತ Àದುದ£ುÀ ್ನ
    ಗುರುತಿಸಿ`), so a two-line window never sees a whole word and the run stays damaged. At three, 25 lines come
    back as real sentences (`ಹಿಂದಿನ, ಮುಂದಿನ ಪದಗಳನ್ನು`, `ಜಲಚರಗಳನ್ನು ನೋಡಿ ದೋಣಿ, ಹಡಗ`) against 6 at two. Every
    candidate still has to pass keeps_words, keeps_letters and the vocabulary gate, and only lines that are
    torn on every part are joined, so reaching further only ever offers more text to the same proof. Beyond
    three it starts to bridge two separate blocks: at four it welded the stray `ಂ` of the next block onto
    `ವಜ್ರದ` (kannada-sl-g3 p026), which is why the window stops here.

    Joining forward — a line whose tail is torn onto the line below it — was measured on 11 Dec and is not
    the answer either. With it open, five boundaries in the three cut books closed, and three of them were
    wrong: two welded a case tail on with a space (`ಕವನ` + `ವನ್ನು` printed as `ಕವನ ವನ್ನು`) and one chain of
    depth-1 joins collapsed a ten-line run to two lines (`ಡಾಕ್ಟರ್ : ಪುಟ್ಟಿ, ಹೆದರಿ`), because keeps_letters()
    lets each pair give up a quarter of its letters and nine such steps leave almost nothing. The run has to
    be stitched whole, which is the cut's job (defect #334).

    A short Kannada line inside the window is a glyph run of the same sentence (`ಲಿ`, `À ್ಲ ಸೂಕª`), not a
    line of its own, so it may stand beside the torn lines. Without that allowance the commonest shape of the
    damage — one sentence broken over four physical lines — can never be closed. The guard that keeps the
    join honest is the line's opening: a joined line must begin on a whole printed word (whole_start), or
    the join has put the tail of the previous sentence at the head of a new one.

    The page is what gets rewritten, so the cut has to be rebuilt for the book afterwards:
      python3 tools/kannada-repair.py --join --book kannada-g3
      python3 tools/ktbs-book.py --book kannada-g3
      python3 tools/kannada-repair.py --apply --book kannada-g3
    """
    joined = collections.Counter()
    carried = collections.Counter()
    books = collections.Counter()
    # The lessons' own clean text says which words open a sentence: a token printed twice is a word, a
    # fragment printed once is not. Built once, because whole_start() runs on every candidate.
    counts = collections.Counter()
    for _path, lesson in lessons():
        for paragraph in lesson.get('paragraphs', []):
            counts.update(WORD.findall(paragraph))
    for page in sorted(glob.glob(f'{ROOT}/work/kn/*/*.txt')):
        book = page.split('/work/kn/')[1].split('/')[0]
        if slug and book != slug:
            continue
        with open(page, encoding='utf-8') as handle:
            lines = handle.read().splitlines()
        out = []
        changed = False
        for line in lines:
            # The fragment a line opens with goes back to the line before it before anything else is tried:
            # it is the tail of that line's last word, and it is the commonest shape of the damage left.
            before = line
            line = carry_head(out, line, fixups)
            if line != before:
                carried[book] += 1
                books[book] += 1
                changed = True
            if line is None:
                continue
            if out and mid_word(line) and is_torn(out[-1]):
                for back in range(1, depth + 1):
                    if len(out) < back:
                        break
                    head = ' '.join(out[-back:])
                    if back > 1 and not all(
                            is_torn(part) or (len(part.strip()) <= 3 and re.search('[\u0C80-\u0CFF]', part)
                                              and not part.strip().isdigit())
                            for part in out[-back:]):
                        continue
                    candidate = clean_candidate(head + ' ' + line, fixups, band=False)
                    if (candidate and not mid_word(candidate) and whole_start(candidate, counts)
                            and keeps_words(head + ' ' + line, candidate)):
                        del out[-back:]
                        out.append(candidate)
                        joined[book] += 1
                        books[book] += 1
                        changed = True
                        break
                else:
                    out.append(line)
            else:
                out.append(line)
        if changed and not dry:
            with open(page, 'w', encoding='utf-8') as handle:
                handle.write('\n'.join(out) + '\n')
    total = sum(joined.values())
    heads = sum(carried.values())
    print(f'{total} torn lines rejoined, {heads} heads carried back onto the line before'
          + (' (dry run)' if dry else ''))
    for book, count in books.most_common():
        print(f'  {count:4} {book}')
    return total + heads


def blockers(text, fixups):
    """Why this damaged line still waits, in the one word that says what would have to change.

    The report used to print the stray glyphs left in each line, which reads as "learn these glyphs" even
    when there is no glyph left to learn: 73 of the 124 lines waiting on 30 Nov are blocked by a rebuilt
    word no book prints (`ಗ್ರಾಮು` for ಗ್ರಾಮಕ್ಕೆ, `ಮಾತನಾಡಿಸಿದಳು`), and the rest by a head that sat on the
    previous page break. Both were re-derived by hand every pass, so each one is named here instead:

      fragment   the line opens on a vowel sign or a virama: its head was printed before the page break and
                 never reached this line. No mapping can rebuild it; it needs the page, not the font.
      unproven   a token holding a font key has no reading the books print. The glyph is certain (the table
                 gives one letter) but the word it makes is not in the corpus, so the repair refuses it
                 rather than invent a word. A glyph override cannot help; the corpus or the page is what is
                 missing.
      refused    the line reads, but the repair's own guards threw it out (keeps_words, keeps_letters): the
                 candidate dropped a word the page printed, which is the one thing this lane must not do.
      gate       the line has no glyph left and every token is a printed word, yet accepts() still refuses
                 it: too few printed words in the line, or a mark in a place Kannada never puts one.
    """
    if not text.strip():
        return 'empty', ''
    candidate = clean_candidate(text, fixups)
    if candidate:
        if not keeps_words(text, candidate) or not keeps_letters(text, candidate):
            return 'refused', candidate
        return 'ok', candidate
    shaped = residual(text)
    if shaped and ('\u0CBE' <= shaped[0] <= '\u0CD6' or shaped[0] in 'À\u0CCD'):
        return 'fragment', shaped
    # Same walk read_line() makes: a token with a key and no printed reading is what blocks the line.
    tokens = drop_stray(tidy(shards(join_tails(close_tails(
        rebuild_signs(reorder(band_free(text, chart_debris=True)))[0], fixups)), fixups).replace('À', '')))
    for token in tokens.split():
        if not re.search('[\u0C80-\u0CFF]', token) or not any(char in LETTERKEYS for char in token):
            continue
        options = [reading for reading in readings(token, fixups) if known(reading)]
        if not options:
            # read_line_words() offers the signs a word can be missing when its last one was printed on the
            # next page line, so the same offer is made here. A token that only needs its final sign is
            # blocked by the line gate, never by a glyph a mapping could supply, and calling it `unproven`
            # sent earlier passes looking for an override that cannot exist (7 lines on 9 Dec).
            options = [reading + sign for reading in readings(token, fixups)
                       for sign in SIGNTAIL if known(reading + sign)]
        if not options:
            guesses = readings(token, fixups)
            return 'unproven', f'{token} → {" / ".join(guesses[:2])}'
    # Every token reads; what is left is the line test, so name the rule that fired (accepts() records it
    # in REFUSAL). The reading of each keyed token is put in place first: judging the raw page line made
    # accepts() stop on its Latin key and every such line was reported `gate:latin`, which named a glyph that
    # was already read instead of the rule that actually stops the line.
    resolved = []
    for token in tokens.split():
        core = token.strip(PUNCT)
        if re.search('[\u0C80-\u0CFF]', token) and any(char in LETTERKEYS for char in core):
            options = [reading for reading in readings(core, fixups) if known(reading)]
            if not options:
                options = [reading + sign for reading in readings(core, fixups)
                           for sign in SIGNTAIL if known(reading + sign)]
            if options:
                token = token.replace(core, options[0])
        resolved.append(token)
    reading = swap_marks(' '.join(resolved))
    accepts(reading)
    return 'gate:' + (REFUSAL or 'unknown'), reading


def key_damage(text):
    """True when a word that is Kannada still holds a Nudi key: a Latin letter or a latin-1 glyph.

    `tools/ktbs-book.py` drops a line only when it carries the converter's latin-1 residue, so a key that came
    through as a plain Latin letter (`g` for ರ, `U` for ಗ, `z` for ದ, `P` for ಕ) passes every test and the line
    is filed as clean reading text. These lines were invisible to `--report`: the site's damage count said 95
    while eleven more paragraphs, already in the cut, still print a font key inside a Kannada word (on 4 Dec:
    `ಮೈದಾನzಲಿ`, `ಪತಿP್ರ ಂ`, `ಕೋಪUೂ`). A token holding both Kannada and Latin is damage in every book here,
    and no shipped paragraph has one except these, so the test is exact: an all-Latin token (a code, a name)
    is left alone, a mixed one is not.

    Two exceptions the corpus itself proves. The textbook's pluta/elongation mark is a Latin `s` (or `ss`)
    printed in a Latin font and named in the book's own words ("ಇಲ್ಲಿ (s) ಎಂದು ಗುರುತಿಸಲ್ಪಟ್ಟ ಆ, ಏ ಅಕ್ಷರಗಳು",
    ಮಗ್ಗದ ಸಾಹೇಬ p23), so a token whose only Latin is `s` is notation, not a key. And the two Nudi keys
    `Y`/`k` stand alone as letters in the alphabet rows and nasal lists (`Y, k, ಣ, ನ, ಮ`), which is the
    same damage as a torn key inside a word and is repaired with it (`clean_candidate` maps them to ಙ/ಞ).
    """
    has_kannada = bool(re.search('[\u0C80-\u0CFF]', text))
    for token in text.split():
        core = token.strip(PUNCT)
        if not any('\u0C80' <= char <= '\u0CFF' for char in core):
            if has_kannada and core in ('Y', 'k'):
                return True
            continue
        stripped = core.replace('s', '')
        # A token that opens on `s`, or joins `s` to a vowel sign/virama (`sಾ್ಯಸ`, the glossary's broken
        # `ವ್ಯಾಸ`), is not the pluta mark: the mark hangs after a Kannada letter (`ಅಣ್ಣಾs`, `ತನ್ನssನ`) and
        # never carries a sign itself, so those stay damage and are reported.
        if (core.startswith('s') or re.search('s[\u0CBE-\u0CD6]', core)
                or re.search('[A-Za-z\u0080-\u00FF]', stripped)):
            return True
    return False


def report(slug=None):
    totals = collections.Counter()
    keyed = []
    contexts = collections.Counter()
    # Half the damage is not a latin-1 glyph at all: the font's base key survives as a plain letter (`U` for
    # ಗ, `g` for ರ) inside an otherwise Kannada word. `--report` used to show only the latin-1 residue, so
    # those lines looked like a nearby `À` problem and the letter that actually blocks them was never named.
    stray = re.compile(r'[\u0080-\u00FF]|[A-Za-z]')
    headless = 0
    tails = 0
    both = 0
    fixups = repair_fixups()
    why = collections.Counter()
    unproven = collections.Counter()
    for path, lesson in lessons(slug):
        for item in lesson.get('damaged', []):
            totals[lesson['title']] += 1
            text = residual(item['text'])
            # A line that opens on a sign or the head stroke lost its head: the letters in front of it were
            # printed on the line above and never reached this line. mid_word() reads the raw line for this
            # (residual() deletes the stroke), and after that fix the count is 55, not the 41 the report said
            # while the stroke was invisible. The head is on the preceding *line*, not the preceding page, and
            # `--join` has already tried that pair and refused it — the line above is torn as well, so no
            # joined word can be proved. What would move these is a reading for the token that blocks the
            # join, not a mapping here.
            if mid_word(item['text']):
                headless += 1
            tail = torn_tail(item['text'], fixups)
            if tail:
                tails += 1
            if tail and mid_word(item['text']):
                both += 1
            for found in stray.finditer(text):
                start = max(0, found.start() - 10)
                contexts[text[start:found.start()] + '⟦' + found.group(0) + '⟧'
                         + text[found.end():found.end() + 10]] += 1
            kind, detail = blockers(item['text'], fixups)
            why[kind] += 1
            if kind == 'unproven':
                unproven[detail] += 1
        # A paragraph filed as clean can still carry a font key (see key_damage). Those lines are damage the
        # count above cannot see, so they are counted here instead of being left out of the total.
        for paragraph in lesson.get('paragraphs', []):
            if key_damage(paragraph):
                keyed.append((lesson['title'], paragraph))
    damaged = sum(totals.values())
    print(f'{damaged} damaged lines waiting')
    for title, count in totals.most_common(10):
        print(f'  {count:4} {title}')
    print(f'{headless} of them open mid-word: the letters before the first sign sat on the line above, and '
          f'that line is torn too, so the join has no printed word to prove it')
    # The other end of the same wound, and the reason `--join` reports 0: a line torn at its tail hands the
    # next line's fragment back to the merged line, which then fails the same gate. Naming it stops the next
    # pass looking for a mapping that does not exist.
    print(f'{tails} of them end on a torn word too ({both} torn at both ends): the page split one printed '
          f'sentence over three or four lines, so a pairwise join always inherits the next fragment and no '
          f'mapping can close it. That needs the run stitched in the cut (defect #334)')
    print('most common damage left once the alphabet band is stripped, text either side of the stray glyph:')
    for context, count in contexts.most_common(20):
        print(f'  {count:4} {context!r}')
    # What would have to change for each line, so a pass does not re-derive it. `unproven` is not a glyph
    # problem and an override cannot fix it; `fragment` needs the page.
    print(f'why they wait ({len(corpus())} words in the corpus):')
    for kind, count in why.most_common():
        print(f'  {count:4} {kind}')
    if why.get('ok'):
        print(f'  {why["ok"]} read clean already: --apply puts them back, and ktbs-book re-parks them on every '
              f'cut because its own line test refuses them (defect #514)')
    if unproven:
        print('  the words no book prints, most common first (a glyph override cannot make these read):')
        for detail, count in unproven.most_common(8):
            print(f'    {count:3} {detail}')
    if keyed:
        print(f'{len(keyed)} more lines are filed as clean but still print a font key inside a Kannada word '
              f'(the cut only drops the latin-1 residue, not a key that survived as a plain letter):')
        for title, paragraph in keyed[:12]:
            print(f'    {title}: {paragraph[:90]!r}')
    return damaged + len(keyed)


def keeps_printed(text, candidate):
    """True when the cleaned paragraph still holds every word the page printed.

    The band stripper is allowed to drop a chart shape (`ಖಿ`, `ಇP`) and pure marks; it is not allowed to drop a
    word. A token of two or more Kannada letters that `debris` does not call furniture is a word the page
    printed, so its absence from the candidate means the clean took text out. The token is looked for as
    printed and after the font's vowel-sign swap, because tidy() rewrites a sign set before its virama
    (`ತಪು್ಪ` becomes ತಪ್ಪು, which is the repair) and that rewrite is a fix, not a loss. It is also looked
    for with its stacked vowel signs collapsed, for the same reason: tidy() collapses them
    (`ಅರ್ಥೆೈಸುವ` becomes ಅರ್ಥೈಸುವ, `ಪೊೀರ್ಚ್ಗೀಸ್` becomes ಪೋರ್ಚ್ಗೀಸ್), and without this the clean
    that made the repair was refused for losing the unrepaired spelling, so polish left the stacked
    sign standing. Only that collapse is allowed here, not tidy() whole: tidy() also moves a word-final
    virama (`ಆಗಸ್್ಟ` becomes ಆಗಸ್ಟ್), and accepting that form let polish through on paragraphs where
    the band stripper had also dropped a printed Latin gloss (`(sumer)`, `Poet's Corner`), which is a
    word lost, not a repair.
    """
    for token in text.split():
        core = token.strip(PUNCT)
        if len(re.findall('[\u0C80-\u0CFF]', core)) < 2:
            continue
        if debris(core):
            continue
        if core in candidate or swap_marks(core).strip(PUNCT) in candidate:
            continue
        # The sign can also stand in front of the virama it belongs after (`ಪೆ್ರೂೀತ್ಸಾಹ` is ಪ್ರೋತ್ಸಾಹ):
        # move it past the consonant first, as tidy() does, then collapse what that assembles.
        collapsed = re.sub('([\u0CBE-\u0CCC-\u0CCE-\u0CD6\u0CE2-\u0CE3])\u0CCD([\u0C95-\u0CB9])',
                           lambda m: chr(0x0CCD) + m.group(2) + m.group(1), core)
        for (first, second), compound in COMPOUND.items():
            collapsed = collapsed.replace(first + second, compound)
        collapsed = collapsed.replace('\u0CCA\u0CC0', '\u0CCB').replace('\u0CC6\u0CC8', '\u0CC8')
        if collapsed != core and collapsed in candidate:
            continue
        # A closing quote can also stand in front of the virama that completes its word (`ಹಳಿ’್ಳ` is
        # ಹಳ್ಳಿ, `‘ಶು’್ಚ` is ‘ಶ್ಚು’): tidy() moves the quote after the conjunct and the sign in front
        # of it onto that consonant, and that rewrite is a fix, not a loss. Only that move is allowed
        # here, for the same reason as the collapse above: without it the clean that made the repair
        # was refused for losing the unrepaired spelling, so polish left the quote standing inside
        # the conjunct.
        quoted = re.sub(r'([’”])\u0CCD([\u0C95-\u0CB9])$', '್' + r'\2\1', core)
        if quoted != core and swap_marks(quoted) in candidate:
            continue
        return False
    return True


def polish(slug=None, dry=False):
    """Clean the page furniture out of paragraphs that already converted, and fix the mark order inside them.

    These lines are not damaged — they carry no stray glyph — but the alphabet band that sits on every page
    often lands inside one of them, so a lesson's first paragraph can open with "ಖಿಔ ಖಿಃ ... ಓ ಔ ಖಿ". The
    band is page furniture, not reading: it is dropped here with the same token test the repair uses, and the
    vowel-order swap that the converter makes inside one word is applied where the PDF split a pair. The token
    test only ever removes furniture, so a paragraph cannot lose a word it had; a line that was nothing but
    the band and a page number keeps the page number.

    A paragraph the clean would shorten is left exactly as it was (`keeps_printed`): dropping a printed word is
    the one thing this lane must never do. The clean lives in the cut only, and the note at the end of this
    function records why it cannot be written into the page text.
    """
    changed = 0
    for path, lesson in lessons(slug):
        out, touched = [], False
        for paragraph in lesson['paragraphs']:
            cleaned = ' '.join(tidy(band_free(paragraph)).split())
            if cleaned == paragraph or not cleaned:
                cleaned = paragraph
            elif keeps_printed(paragraph, cleaned):
                touched = True
            else:
                cleaned = paragraph
            out.append(cleaned)
        changed += sum(1 for before, after in zip(lesson['paragraphs'], out) if before != after)
        if touched and not dry:
            lesson['paragraphs'] = out
            lesson['clean_lines'] = len(out)
            json.dump(lesson, open(path, 'w'), ensure_ascii=False, indent=1)
    # The clean stays in the cut. It cannot be written into the page text, and this was measured, not assumed:
    # `ktbs-book.py` joins several printed lines into one paragraph, so `write_pages` matches 0 of 139. Cleaning
    # the page lines directly was tried on 2 Dec and reverted: the band test drops a run of short tokens when
    # one of them carries a chart tell, and `ಪ್ರೊ. ಜಿ ಎಸ್ ಮುಡಂಬಡಿತ್ತಾಯ` lost its initial (`ಜಿ` ends in the
    # i-sign, which is also how the chart prints `ಖಿ`), so the poet's name came out one letter short. A
    # two-letter shape and a two-letter initial are the same shapes, and only the line's surroundings say which
    # it is, so the page is left as printed. That is why 139 paragraphs still carry band shapes after every cut:
    # they come from damaged page lines, and cleaning those is the ktbs lane's job (defect #170).
    print(f'{changed} paragraphs polished' + (' (dry run)' if dry else ''))
    return changed


def fixups_into_pages(slug=None, dry=False):
    """Write the overrides file into the pages that are already on disk.

    `tools/kannada-text.py` applies the overrides at conversion time, but the pages on disk were
    converted before a mapping existed, and re-extracting a book rebuilds every line from the PDF and
    wipes the lines `--apply` has written back into them (see the note under polish()). So an override
    added later never reaches the cut unless every affected book is extracted again, and a book whose
    pages carry a hundred earlier repairs pays for its one mapping with a full re-extract.

    This does the same replacement in place. It cannot lose a repaired line: it only ever replaces the
    exact strings in the overrides file, and an override is only allowed into that file when the same
    string stands for the same Kannada everywhere it occurs in the twenty books (that standard is what
    the context list in `--report` is read for). A line is written only when it changed.

    The font's reph was printed after the letter it belongs over, so the converted text carries
    `ಸಕ್ರಾರ`, `ಪೂವ್ರ`, `ಅಥ್ರ`, `ಕನ್ರಾಟಕ` for ಸರ್ಕಾರ, ಪೂರ್ವ, ಅರ್ಥ, ಕರ್ನಾಟಕ. Those are not glyphs this
    table could place, they are whole words in the wrong mark order, and the vocabulary gate cannot
    correct them: `corpus()` is built from the same converted pages, so the wrong form is the only
    form it has ever seen and the right one is refused as unproven. The mappings correct the page
    first; after the next cut the corpus carries the right forms, and the repair gate can prove words
    it used to refuse.

    One hazard learned on 16 Dec: an override that removes the last latin-1 glyph from a short damaged
    line can drop it below ktbs-book's ">= 3 WORD tokens" bar for `damaged` (clean_line needs 3 too), so
    the next cut neither reads it nor parks it and the line vanishes from the lesson. Seen with
    'ಅಮ¼್ಗಳ್ ನಯವಿಕ್ರಮಗುಣ |' → 'ಅಮಳ್ಗಳ್ …' (2 words), reverted; defect #481. Before overriding the
    only glyph of a line, count its Kannada words: three are needed for the cut to keep it either way.
    """
    fixups = json.load(open(OVERRIDES)) if os.path.exists(OVERRIDES) else {}
    files = lines = replacements = 0
    books = collections.Counter()
    examples = []
    for page in sorted(glob.glob(f'{ROOT}/work/kn/*/*.txt')):
        book = page.split('/work/kn/')[1].split('/')[0]
        if slug and book != slug:
            continue
        with open(page, encoding='utf-8') as handle:
            original = handle.read()
        out = []
        changed = False
        for line in original.splitlines():
            fixed, count = line, 0
            for glyph, replacement in fixups.items():
                if glyph in fixed:
                    count += fixed.count(glyph)
                    fixed = fixed.replace(glyph, replacement)
            if fixed != line:
                lines += 1
                replacements += count
                books[book] += 1
                changed = True
                if len(examples) < 10:
                    examples.append((book, line, fixed))
            out.append(fixed)
        if changed:
            files += 1
            if not dry:
                with open(page, 'w', encoding='utf-8') as handle:
                    handle.write('\n'.join(out) + '\n')
    print(f'{replacements} replacements on {lines} page lines in {files} files'
          + (' (dry run)' if dry else ''))
    for book, count in books.most_common(8):
        print(f'  {count:4} {book}')
    for book, before, after in examples:
        print(f'  {book}: {before[:70]!r}')
        print(f'  {"":>{len(book)}}  -> {after[:70]!r}')
    return lines


def normalize(slug=None, dry=False):
    """Write the font's two order fixes into the page text, so no cut or repair has to redo them.

    `--polish` cleans the cut, but `tools/ktbs-book.py` rebuilds every lesson from `work/kn/<book>/*.txt` on
    each run, so a fix that lives only in the cut is gone by the next pass (defect #85). The pages are the
    source, and both rules in font_order() only move a stroke that is already in the line: the letters, the
    signs and the number of characters are unchanged, so nothing the page printed can be lost here. A line is
    left exactly as it was when the fix is a no-op, which is every line already in Unicode order.
    """
    files = 0
    lines = 0
    examples = []
    for page in sorted(glob.glob(f'{ROOT}/work/kn/*/*.txt')):
        book = page.split('/work/kn/')[1].split('/')[0]
        if slug and book != slug:
            continue
        with open(page, encoding='utf-8') as handle:
            original = handle.read()
        out = []
        changed = False
        for line in original.splitlines():
            fixed = font_order(line)
            if fixed != line and sorted(fixed) == sorted(line):
                lines += 1
                changed = True
                if len(examples) < 5:
                    examples.append((book, line, fixed))
            elif fixed != line:
                # A fix that would not preserve every character is not this rule's business: leave the line.
                fixed = line
            out.append(fixed)
        if changed:
            files += 1
            if not dry:
                with open(page, 'w', encoding='utf-8') as handle:
                    handle.write('\n'.join(out) + '\n')
    print(f'{lines} page lines normalized in {files} files' + (' (dry run)' if dry else ''))
    for book, before, after in examples:
        print(f'  {book}: {before[:60]!r} -> {after[:60]!r}')
    return lines


def write_pages(fixes):
    """Put every repaired line back into the page it came from, so the next cut keeps it.

    `tools/ktbs-book.py` rebuilds each lesson from `work/kn/<book>/*.txt` on every run, and the morning cut
    runs before the publish. A paragraph written only into `work/<book>/kn/chNN.json` is therefore gone by the
    time anything ships (defect #51): the repair lane was rewriting the cut the publisher never read. The
    damaged item records its text but not its page, so the page line is found by its own words — the cut
    normalises whitespace and changes nothing else, so the normalised line matches exactly, and two pages that
    print the same line carry the same damage and take the same repair.

    The line inserted is one the vocabulary gate has already accepted (three words, two of them words the
    books print), so it can never be a line of unknown shapes.
    """
    wanted = {}
    for book, text, candidate in fixes:
        wanted.setdefault(book, {})[' '.join(text.split())] = candidate
    written = present = 0
    for book, table in wanted.items():
        for page in sorted(glob.glob(f'{ROOT}/work/kn/{book}/*.txt')):
            with open(page, encoding='utf-8') as handle:
                lines = handle.read().splitlines()
            out, changed = [], False
            for line in lines:
                key = ' '.join(line.split())
                if key in table and table[key] != line:
                    out.append(table[key])
                    changed = True
                    written += 1
                else:
                    if key in table:
                        # The page already prints exactly the line the repair accepted. Nothing to write,
                        # but it is not a missing page either: ktbs-book parked it for its own line test
                        # (defect #514), so the next cut will park it again whatever this lane writes.
                        present += 1
                    out.append(line)
            if changed:
                with open(page, 'w', encoding='utf-8') as handle:
                    handle.write('\n'.join(out) + '\n')
    return written, present


def apply(slug=None, dry=False):
    fixups = repair_fixups()
    repaired = remaining = keyed_left = 0
    fixes = []
    for path, lesson in lessons(slug):
        book = path.split('/work/')[1].split('/')[0]
        keep = []
        touched = False
        paragraphs = list(lesson['paragraphs'])
        for item in lesson.get('damaged', []):
            candidate = clean_candidate(item['text'], fixups)
            # A repair may rebuild the torn words and it may not lose anything else. `keeps_words` refuses a
            # candidate that dropped a word the page had already printed in clean type — the alphabet lesson
            # lines, where a slice of the chart sits in the middle of the sentence, lost their exercise words
            # ("ವನ ವರ ಮನ ಮರ") to the band stripper and still passed the vocabulary gate. Dropping a printed
            # word is the one thing this lane must never do, so such a line stays in `damaged` instead.
            if candidate and not keeps_words(item['text'], candidate):
                candidate = None
            if candidate and not keeps_letters(item['text'], candidate):
                candidate = None
            merged_ok = False
            if candidate and len(WORD.findall(candidate)) < 3:
                # ktbs-book keeps only page lines with three or more Kannada word tokens, and a line written
                # back under that bar is dropped by the next cut without even being parked as damaged
                # (defect #481). Joining it onto the printed line next to it keeps every word and clears the
                # bar: the g10 p084 poem line `ಅಮಳ್ಗಳ್ ನಯವಿಕ್ರಮಗುಣ |` belongs with the `ದಮಳ್ಗಳ್ … ||` line
                # right below it. The next paragraph is tried first (it is the following printed line), the
                # line before only when there is no next one. Both halves already passed the repair gate, so
                # the joined line is re-checked structurally and never re-imposes the word floors that the
                # repair-only fixup legitimately skips.
                place = min(item['at'], len(paragraphs))
                if place < len(paragraphs):
                    following = paragraphs[place]
                    joined = candidate + ' ' + following
                    if (len(WORD.findall(joined)) >= 3 and keeps_words(following, joined)
                            and accepts(joined, trust=True)):
                        paragraphs[place] = joined
                        fixes.append((book, following, joined))
                        fixes.append((book, item['text'], ''))
                        merged_ok = True
                if not merged_ok and place > 0:
                    before = paragraphs[place - 1]
                    joined = before + ' ' + candidate
                    if (len(WORD.findall(joined)) >= 3 and keeps_words(before, joined)
                            and accepts(joined, trust=True)):
                        paragraphs[place - 1] = joined
                        fixes.append((book, before, joined))
                        fixes.append((book, item['text'], ''))
                        merged_ok = True
                if merged_ok:
                    repaired += 1
                    touched = True
                    continue
                candidate = None
            if candidate:
                place = min(item['at'], len(paragraphs))
                paragraphs.insert(place, candidate)
                repaired += 1
                touched = True
                fixes.append((book, item['text'], candidate))
            else:
                keep.append(item)
                remaining += 1
        # A paragraph filed as clean that still carries a font key is repaired here in place. Without this the
        # count lied: the cut only drops latin-1 residue, so eleven lines on 4 Dec were printing a stray `g`,
        # `U` or `P` inside a Kannada word and the report called them clean. The same proof decides: a
        # candidate that cannot keep every printed word stays exactly as it was.
        index = 0
        while index < len(paragraphs):
            paragraph = paragraphs[index]
            if not key_damage(paragraph):
                index += 1
                continue
            candidate = clean_candidate(paragraph, fixups, chart=False, band=False)
            if candidate and not keeps_words(paragraph, candidate):
                candidate = None
            if candidate and not keeps_letters(paragraph, candidate):
                candidate = None
            if not candidate:
                keyed_left += 1
                index += 1
                continue
            # A repaired line that is too short for the cut joins the paragraph before it instead of standing
            # alone. ktbs-book's clean_line() keeps only lines with three or more Kannada word tokens, so the
            # two-word line written back to the page would be dropped by the next cut without even being
            # parked as damaged (defect #481). The case that found this is kannada-g8 p080: the glossary's
            # last entry prints `ಸಾಧನ-ಸಹಾಯ.` on a line of its own (its tail in the PDF is invisible white
            # text, see WHITE_JUNK), and the glossary line above it ends on the `;` of the same list. The two
            # page lines are rewritten — the line above becomes the joined text, this one becomes blank — so
            # the printed words survive the next cut as one line.
            if len(WORD.findall(candidate)) < 3:
                if index == 0:
                    keyed_left += 1
                    index += 1
                    continue
                before = paragraphs[index - 1]
                joined = before.rstrip() + ' ' + candidate
                if not (keeps_words(paragraph, joined) and keeps_letters(paragraph, joined)):
                    keyed_left += 1
                    index += 1
                    continue
                paragraphs[index - 1] = joined
                del paragraphs[index]
                repaired += 1
                touched = True
                fixes.append((book, before, joined))
                fixes.append((book, paragraph, ''))
                continue
            paragraphs[index] = candidate
            repaired += 1
            touched = True
            fixes.append((book, paragraph, candidate))
            index += 1
        # Write this lesson when it changed. The old test asked whether *any* lesson had been repaired yet,
        # so a damaged line that was the only one in its lesson never went back: 53 lines were put back while
        # four stayed in `damaged` even though the rules could read them.
        if touched and not dry:
            lesson['paragraphs'] = paragraphs
            lesson['damaged'] = keep
            lesson['clean_lines'] = len(paragraphs)
            lesson['dropped_lines'] = len(keep)
            json.dump(lesson, open(path, 'w'), ensure_ascii=False, indent=1)
    if fixes and not dry:
        written, present = write_pages(fixes)
        print(f'{written} of them written back into the page text, so the next cut keeps them')
        if present:
            print(f'  {present} were already on the page unchanged: the cut parked them for the line test in '
                  f'ktbs-book, not for a glyph the repair rewrites (defect #514)')
        if written + present != len(fixes):
            print(f'  {len(fixes) - written - present} had no page line left to match: they live in the cut only')
    print(f'{repaired} lines put back, {remaining} still damaged'
          + (f', {keyed_left} clean-labelled lines still carry a font key' if keyed_left else ''))
    return remaining + keyed_left


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--report', action='store_true')
    parser.add_argument('--apply', action='store_true')
    parser.add_argument('--polish', action='store_true')
    parser.add_argument('--join', action='store_true')
    parser.add_argument('--normalize', action='store_true')
    parser.add_argument('--fixups', action='store_true')
    parser.add_argument('--book')
    parser.add_argument('--dry', action='store_true')
    args = parser.parse_args()
    if args.normalize:
        normalize(args.book, args.dry)
        sys.exit(0)
    if args.fixups:
        fixups_into_pages(args.book, args.dry)
        sys.exit(0)
    if args.join:
        fixups = repair_fixups()
        join_pages(fixups, args.book, args.dry)
        sys.exit(0)
    if args.polish:
        polish(args.book, args.dry)
        if not args.apply:
            damaged = report(args.book)
            sys.exit(0 if damaged == 0 else 1)
    if args.apply:
        remaining = apply(args.book, args.dry)
        sys.exit(0 if remaining == 0 else 1)
    damaged = report(args.book)
    sys.exit(0 if damaged == 0 else 1)


if __name__ == '__main__':
    main()
