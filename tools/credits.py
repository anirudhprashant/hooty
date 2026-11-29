#!/usr/bin/env python3
"""The attribution line under a picture, written the way a child should read it.

Commons gives us a file name, an Artist field that is sometimes a whole paragraph of template courtesy
text, and a licence name that is sometimes a sentence. tools/find-images.py used to press all three into
one string with a hard `[:70]` on the title and `[:80]` on the author, so 438 lessons opened on a credit
cut mid-word ("…play during ne by Lance Cpl. Diamond Peden") and a few ended in a raw id
("DPM - f2407be757c03937a82bac3d9"). A child reads that as broken text, and it is the tail of the line
that decides whether the way forward fits on the screen (#80, #81).

What this module guarantees:

  text    "<author>, <licence>, via <source>" — attribution, short enough to be two lines on a phone.
          The caption above it already says what the picture shows, so the file name is not repeated there.
  title   the work's own title, cleaned and un-truncated, for the grown-ups' credits page and for anyone
          who needs to find the file again. Never shown on a card.
  creator the author, cleaned of template noise and cut on a word boundary.

Every string is cut at a word boundary, never inside a word, and id-shaped tokens (hashes, archive
numbers, DPLA ids) are dropped rather than printed. tools/credit-repair.py applies this to the pictures
already on disk; tools/find-images.py applies it to every new one.
"""
import re

MAX_AUTHOR = 30
MAX_TEXT = 66          # "<author>, <licence>, via <source>" — two lines at 1rem on a 390px phone
SOURCE_DEFAULT = 'Wikimedia Commons'

# Author fields on Commons carry template courtesy text more often than they carry a name.
_STRIP_AUTHOR = [
    (r'^this (?:photo|image|file|picture|photograph) (?:was|is) taken by\s*', ''),
    (r'^this (?:photo|image|file|picture|photograph) was (?:made|created) by\s*', ''),
    (r'^photo(?:graph)? by\s*', ''),
    (r'^picture by\s*', ''),
    (r'^no machine-readable author provided\.?\s*', ''),
    (r'\bassumed \(based on copyright claims\)\.?', ''),
    (r'^(?:original|derivative)(?: (?:text|work|upload))?\s*:?\s*', ''),
    (r'\s+assumed\b.*$', ''),
    (r'\bfeel free to use my photos?.*$', ''),
    (r',?\s*author of the (?:photo|image|file).*$', ''),
    (r'\b(?:en|de|fr|hi):\s*', ''),
    (r'\b(?:user|u|benutzer|utente)\s*:\s*', ''),
    (r'\((?:talk|talk page|contribs)[^)]*\)', ''),
    (r'\[\s*talk\s*\]', ''),
    (r'\s*;\s*(?:derivative|retouched|vector|svg).*$', ''),
    (r'\bconverted to svg by\b.*$', ''),
]
_LICENCE_SENTENCE = re.compile(r'(licensed under|this file is|see below|copyright|all rights reserved|^\s*$)', re.I)
_ID_TOKEN = re.compile(r'\b(?:[0-9a-f]{12,}|[A-Z]{2,4}[- ]?\d{4,}(?:-\d+)*)\b')
_HEX = re.compile(r'[0-9a-f]{12,}', re.I)


def _squash(s):
    s = re.sub(r'<[^>]+>', ' ', s or '')
    s = (s.replace('&amp;', '&').replace('&quot;', '"').replace('&#39;', "'")
          .replace('&nbsp;', ' ').replace('&lt;', '<').replace('&gt;', '>'))
    return re.sub(r'\s+', ' ', s).strip()


def cut_words(s, limit, at_comma=False):
    """Cut to `limit` characters on a word boundary, never inside a word."""
    s = _squash(s)
    if len(s) <= limit:
        return s
    head = s[:limit + 1]
    # prefer a clause boundary — ", " or " - " — if it keeps most of the line
    if at_comma:
        best = max(head.rfind(', '), head.rfind(' - '), head.rfind('; '))
        if best >= int(limit * 0.55):
            return head[:best].rstrip(' ,;-')
    sp = head.rfind(' ')
    out = head[:sp] if sp > 0 else head[:limit]
    if len(out) < len(s):        # this is a cut: drop a trailing dangling particle
        out = re.sub(r'\s+(?:and|of|the|a|an|in|on|at|to|for|with|by|from|de|la|el)$', '', out, flags=re.I)
    return out.rstrip(' ,;:-–—(&')


def _strip_connectors(s):
    """Never leave a line hanging on 'of', 'the', 'and' — that is the shape of a cut, not a name."""
    conn = r'(?:and|or|of|the|an|in|on|at|to|for|with|by|from|de|da|la|le|el|von|der|die|das)$'
    while True:
        t = re.sub(r'[\s,;:\-–—]+' + conn, '', s, flags=re.I).strip(' ,;:-–—(&')
        if t == s:
            return s
        s = t


def _first_sentence(s):
    """The attribution ends at the first full stop — but not at an initial ("Timothy A.") or a title
    abbreviation ("Coll.", "Dr."), which only look like one."""
    for m in re.finditer(r'\.\s+', s):
        before = s[:m.start()].split()
        if not before:
            continue
        if len(before[-1]) >= 5 and not before[-1].endswith('.'):
            return s[:m.start()]
    return s


def clean_author(raw):
    s = _squash(raw)
    if not s:
        return 'unknown author'
    low = s.lower()
    if re.fullmatch(r'(unknown( author)?|anonymous|anon|n/?a|not known)(\s+(unknown( author)?|anonymous|\d+))*', low):
        return 'unknown author'
    for pat, rep in _STRIP_AUTHOR:
        s = re.sub(pat, rep, s, flags=re.I)
    s = _squash(s)
    # Commons talk-page username suffix ("Dore chakravarty~commonswiki") is not part of a name
    s = re.sub(r'~[a-z]{2,10}wiki\b', '', s, flags=re.I)
    # a leading catalogue number before the name ("159766 - dr. Tibor Duliskovich")
    s = re.sub(r'^\d{3,}\s*[-–]\s*', '', s)
    # URLs are never a name; neither is the courtesy text that follows one
    s = re.sub(r'\bon\s+https?://\S+.*$', '', s, flags=re.I)
    s = re.sub(r'https?://\S+', '', s)
    s = re.sub(r'\s+at\s+(?:the\s+)?(?:[A-Z][\w]*\s+)?Wikipedia\b.*$', '', s, flags=re.I)
    s = re.sub(r'\s*(?:many )?thanks? (?:to|for)\b.*$', '', s, flags=re.I)
    s = re.sub(r'\s*=\s*.*$', '', s)
    s = _squash(s)
    # the first sentence is the attribution; the rest is template boilerplate. A sentence that ends on a
    # single initial ("Timothy A. Gonsalves") is a name, not the end of a sentence.
    first = _first_sentence(s)
    if len(re.findall(r'[^\W\d_]', first)) >= 3:
        s = first
    # "Circle-trig6.svg : This is a vector graphic version of …" — the name is a file, not an author
    left = re.split(r'\s*:\s+', s)[0]
    if len(re.findall(r'[^\W\d_]', left)) >= 3 and left.lower().strip() not in ('original', 'derivative', 'source', 'author'):
        s = left
    # an unbalanced bracket is a cut, not a name
    if s.count('(') > s.count(')'):
        s = s[:s.index('(')]
    s = re.sub(r'\s*[-–]\s*\w{1,2}$', '', s)          # "dr. Tibor Duliskovich - h"
    # "McKay Savage from London, UK" -> "McKay Savage": the place is not part of the name and costs a line
    m = re.match(r'^([^,()]{2,40}?)\s+from\s+[A-Z].*$', s)
    if m and 2 <= len(m.group(1).split()) <= 4 and len(m.group(1)) >= 6:
        s = m.group(1)
    s = re.sub(r'\s+from\s+[A-Z].*$', '', s) if len(s.split()) > 3 and re.search(r'\s+from\s+[A-Z]', s) else s
    s = re.sub(r'\.(?:svg|png|jpe?g|gif|webp|tiff?)$', '', s, flags=re.I)
    s = re.sub(r'\((?:[^()]*)\)', lambda m: '' if len(m.group(0)) > 12 else m.group(0), s)
    s = _strip_connectors(_squash(s).strip(' .,;:-·|/'))
    if not s or _HEX.search(s) or len(re.findall(r'[^\W\d_]', s)) < 2:
        return 'unknown author'
    if re.match(r'(?:this|these)\s+(?:file|image|photo|picture|work)\b', s, re.I):
        return 'unknown author'
    if re.fullmatch(r'(?:unknown(?: author)?|anonymous|anon|n/?a)(?:[ ,]+(?:author|unknown|anonymous))*'
                    r'(?:[ ,]+of (?:the )?photo)?', s, re.I):
        return 'unknown author'
    if re.fullmatch(r'(?:file|image|img|dsc|dscn|dscf|p|photo)\W*\d*', s, re.I):
        return 'unknown author'
    if len(s) > MAX_AUTHOR:
        s = _strip_connectors(cut_words(s, MAX_AUTHOR, at_comma=True))
    return s or 'unknown author'


def clean_title(raw):
    """The work's title from a Commons file name or an Openverse title. '' when there is no real title."""
    s = _squash(raw)
    s = re.sub(r'^file\s*:\s*', '', s, flags=re.I)
    s = re.sub(r'\.(?:jpe?g|png|gif|tiff?|webp|svg|bmp|pdf)$', '', s, flags=re.I)
    s = s.replace('_', ' ')
    # archive and catalogue numbers are not titles: DPLA hashes, "(6207591184)", "330-PS-6179-2"
    s = re.sub(r'\s*[-–]\s*dpla\s*[-–]\s*[0-9a-f]+', '', s, flags=re.I)
    s = re.sub(r'\s*\((?:\d{4,}|[0-9a-f]{8,})\)\s*$', '', s, flags=re.I)
    s = s.replace('(', ' (').replace(' )', ')')
    s = re.sub(r'\s*\(\s*\)\s*', ' ', s)
    s = re.sub(r'\s+', ' ', s).strip(' .,;:-·|/')
    words = s.split()
    letters = sum(1 for w in words if len(re.findall(r'[^\W\d_]', w)) >= 2)
    if letters < 2:                       # "DSC 6896", "IMG 2043", "330-PS-6179-2" carry no title
        return ''
    if _HEX.search(s) and letters < 3:
        return ''
    return s


def clean_licence(raw, url=''):
    s = _squash(raw)
    if s and not _LICENCE_SENTENCE.search(s) and len(s) <= 22:
        s = re.sub(r'^cc\s+(cc0)', r'\1', s, flags=re.I)
        s = re.sub(r'\s+', ' ', s)
        return s
    # fall back to the licence URL, which is exact: /licenses/by-sa/4.0/ , /publicdomain/zero/1.0/
    u = url or ''
    m = re.search(r'creativecommons\.org/licenses/([a-z\-]+)/([0-9.]+)', u, re.I)
    if m:
        return f"CC {m.group(1).upper()} {m.group(2)}"
    if 'publicdomain/zero' in u:
        return 'CC0 1.0'
    if 'publicdomain' in u:
        return 'Public domain'
    return s if len(s) <= 22 else 'free licence'


def file_title(url):
    """The file name from a Commons description URL, unescaped and without its extension."""
    if not url:
        return ''
    tail = url.rstrip('/').rsplit('/', 1)[-1]
    if '/wiki/File:' not in url and '?' in tail:
        tail = tail.split('?')[0]
    try:
        from urllib.parse import unquote
        tail = unquote(tail)
    except Exception:
        pass
    return tail


def compose(author, licence, source=SOURCE_DEFAULT):
    bits = [b for b in (author, licence) if b]
    text = ', '.join(bits)
    if source:
        text = f'{text}, via {source}' if text else f'via {source}'
    return text


def normalise(credit, source=None):
    """Return a cleaned copy of an image credit. Accepts the pack shape {text,url,license,licenseUrl,creator}."""
    c = dict(credit or {})
    url = c.get('url') or ''
    existing = _squash(c.get('text') or '')
    if source is None:
        m = re.search(r'\bv[iy]a\s+([^,]+)\s*$', existing, re.I)
        source = _squash(m.group(1)) if m else SOURCE_DEFAULT
    if not source or source.lower() == 'openverse':
        source = 'Openverse' if 'openverse' in (c.get('text') or '').lower() else SOURCE_DEFAULT

    title_raw = c.get('title') or c.get('fileTitle') or ''
    if not title_raw:
        title_raw = file_title(url)
        if not re.search(r'/wiki/(File|Image):|/file/', url or ''):
            title_raw = ''        # an artwork page, not a file: its name is a slug, not a title
    title = clean_title(title_raw)
    if not title and c.get('_fallbackTitle'):
        title = clean_title(c['_fallbackTitle'])

    author = clean_author(c.get('creator') or '')
    licence = clean_licence(c.get('license') or '', c.get('licenseUrl') or url)
    text = compose(author, licence, source)
    if len(text) > MAX_TEXT and len(author) > 18:      # keep the name; the licence tail is fixed cost
        author = cut_words(author, max(14, MAX_TEXT - (len(text) - len(author))), at_comma=True)
        text = compose(author, licence, source)

    c['text'] = text
    c['creator'] = author
    c['license'] = licence
    c['title'] = title
    return c


def variants(credit):
    """Every form of the credit that has ever been written, so a repair can recognise its own older output."""
    out = {_squash((credit or {}).get('text') or '')}
    out.discard('')
    return out
