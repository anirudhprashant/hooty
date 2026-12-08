#!/usr/bin/env python3
"""Which paragraph of the page actually answers the checkpoint's question?

A checkpoint card asks the lesson's own opening question back and reveals the page's own text as the
good answer. The old assembler revealed whatever the LAST concept card happened to say, so on pages
whose sections build differently the child read a question about clocks and a reveal about India's
latitude range (class6-sst ch1-l6, #266). It revealed the answer to a different question.

This module is the one rule, used by tools/assemble-pack.py (to build the card) and
tools/checkpoint-match.py (to measure the built card). It scores every paragraph of the lesson's own
page text -- concept bodies and the reading passage -- against the question, and returns the paragraph
that best answers it, with its card's key points. When no paragraph shares a content word with the
question, the question itself is what changes: the checkpoint asks the child to explain the section the
page does teach, and reveals that section. Never a new sentence: every character comes from the page.
"""
import re

STOP = set("""a an the and or but if then than that this these those of in on at to for from by with without
as is are was were be been being it its it's they them their he she his her you your we our us i me my
do does did done can could would should may might must will shall not no nor so such very too also just
what which who whom whose when where why how there here about into over under between among during
one two three four five six seven eight nine ten first second next last other another more most much
many few all each every both some any own same only again once up down out off
said says say tell tells told show shows shown see sees seen look looks looked read reads page pages
text book chapter lesson answer question""".split())
# Devanagari/Kannada function words of three letters or more. Shorter ones are dropped by the length rule.
HSTOP = set("""और नहीं किंतु लेखिन जब तब अब यह वह ये वे इस उस इन उन हम आप तुम मैं क्या कैसे क्यों कहाँ
कहां पर ऊपर नीचे साथ लिए बारे तरह कुछ सब बहुत अधिक होना होता होती होते करना करते कहा कहते बताइए देखिए
पढ़िए पढ़ें लिखिए अपने अपनी अपना उसके इसके जिसके जो कि भी तो ही था थी थे हैं है गया गई गए सकता सकती सकते
ಅದು ಇದು ಆದರೆ ಎಂದು ಇದೆ ಇದರ ಒಂದು ಎರಡು ಮತ್ತು""".split())

PUNCT = '.,;:!?()[]"\'“”‘’—–-।॥|/*_'


def tokens(s):
    out = []
    for w in (s or '').lower().split():
        w = w.strip(PUNCT + '*')
        if len(w) < 3 or not any(ch.isalpha() for ch in w):
            continue
        if w.isascii() and w in STOP:
            continue
        if w in HSTOP:
            continue
        out.append(w)
    return out


def stem(w):
    """Light English stem so 'clock/clocks', 'hour/hours', 'spin/spins' are one idea."""
    if not w.isascii() or len(w) < 5:
        return w
    for suf in ('ing', 'ed', 'es', 's', 'ly'):
        if w.endswith(suf) and len(w) - len(suf) >= 4:
            return w[:-len(suf)]
    return w


def key(w):
    return w if not w.isascii() else stem(w)


def overlap(question, text):
    """How many distinct ideas the question and the text share."""
    q = {key(w) for w in tokens(question)}
    t = {key(w) for w in tokens(text)}
    return len(q & t)


def paragraphs(card):
    body = (card.get('body') or '').strip()
    if not body:
        return []
    parts = [p.strip() for p in re.split(r'\n{2,}', body) if p.strip()]
    return parts or [body]


def _split(text):
    """Sentences including short ones: a two-word question still has to be recognised as a question."""
    parts = re.split(r'(?<=[.?!\u0964])\s+|\n+', text or '')
    return [p.strip() for p in parts if p.strip()]


def _is_ask(s):
    """The page's own question. A page often opens a section by asking the very thing the card asks,
    and the old picker scored that sentence highest (it shares every content word with the hook), so
    the child wrote an answer and was shown their question back: science-g7-ch1-l3 revealed "Why are
    some fruits sour, and what happens when a haldi stain is washed?" as the good answer (#275)."""
    t = (s or '').strip().rstrip('"\'”’)] ')
    return t.endswith('?') or t.endswith('\uff1f')


def answers_only(text):
    """The page's text with its own questions removed: only statements can answer a question.
    Returns '' when the passage is nothing but questions -- then it cannot be the reveal."""
    sents = [s for s in _split(text) if not _is_ask(s)]
    return ' '.join(sents).strip()


def after_ask(text, question):
    """The page's statements, starting with the one that follows the question the page itself asks.
    When the answer shares no word with the question ("why do organisms reproduce?" / "reproduction
    makes copies of the blueprints of body design"), the sentence after the question is the answer,
    and the reveal is trimmed from the page's order -- so put that sentence first."""
    sents = _split(text)
    best, bi = 0, -1
    for i, s in enumerate(sents):
        if _is_ask(s):
            sc = overlap(question, s)
            if sc > best:
                best, bi = sc, i
    if bi < 0:
        return answers_only(text)
    after = [s for s in sents[bi + 1:] if not _is_ask(s)]
    before = [s for s in sents[:bi] if not _is_ask(s)]
    return ' '.join(after + before).strip()


def _nplain(s):
    return re.sub(r'[^a-z0-9 ]', ' ', (s or '').lower())


def choose(acts, hook_prompt, say_back='In your own words: ', later_answers=None):
    """Return {'prompt','answer','points','card'} for the checkpoint, or None if the page has no text.

    The question stays the lesson's own hook when some paragraph of the page answers it. When nothing
    does, asking the hook would test an answer the page never gives, so the checkpoint asks the child
    to explain the section the page does teach instead -- and still reveals the page's own words.

    `later_answers` are the texts of graded cards that come after the checkpoint; a paragraph carrying
    one of them verbatim gives that card away, so among equally good answers a clean one wins.
    """
    later = [_nplain(x).strip() for x in (later_answers or []) if len(_nplain(x).strip()) >= 12]
    cards = [a for a in acts if a.get('type') in ('concept', 'passage') and (a.get('body') or '').strip()]
    if not cards:
        return None
    hook = (hook_prompt or '').strip()
    orig = hook  # the question the child has to answer, whatever the card ends up asking
    # A paragraph is scored exactly as before -- on its WHOLE text, because the page often signals
    # which section it is by asking the hook there -- but only its statements may be revealed: a
    # question is not an answer (#275). A passage that is nothing but questions cannot be the reveal.
    cands = []
    for a in cards:
        for para in paragraphs(a):
            sc = overlap(hook, para) if hook else 0
            if not sc:
                continue
            body = answers_only(para)
            if not body:
                continue
            clean = 0 if any(x in _nplain(body) for x in later) else 1
            cands.append((sc, clean, -len(para), a, body, para))
    title = (cards[-1].get('title') or '').strip()
    pick = max(cands, key=lambda c: c[:3]) if cands else None
    if pick:
        a, para = pick[3], pick[4]
        if hook and not overlap(orig, para):
            name = (a.get('title') or '').strip()
            if not name:
                return None
            hook = say_back + name
            # Nothing in the section repeats the question's words: lead with the sentence the page
            # gives after it asks that question, which is where the answer lives.
            para = after_ask(pick[5], orig) or para
    else:
        # Nothing on the page touches the hook at all: explain the section the page does teach.
        rich = max(cards, key=lambda c: (len(c.get('keyPoints') or []), len(c.get('body') or '')))
        a = rich
        paras = sorted((p for p in (answers_only(x) for x in paragraphs(a)) if p), key=len, reverse=True)
        para = paras[0] if paras else answers_only(a.get('body', ''))
        name = (a.get('title') or rich.get('title') or title).strip()
        if name:
            hook = say_back + name
        elif not hook:
            return None
    return _finish(hook, a, para, title, acts)


def _sentences(text):
    out = []
    for s in re.split(r'(?<=[.?!।])\s+|\n+', text or ''):
        s = s.strip(' -\t')
        if len(s) >= 12 and any(ch.isalpha() for ch in s):
            out.append(s)
    return out


def _trim(para, question, cap=130):
    """A reveal that answers the question and still fits a phone: the best-scoring sentence plus its
    neighbours, in the order the page wrote them, up to a character cap. 130 characters is roughly
    four lines at 390 wide -- the reveal plus two ticks and the Next button fit the card."""
    if len(para) <= cap:
        return para
    sents = _sentences(para)
    if len(sents) <= 1:
        return para[:cap].rsplit(' ', 1)[0] + '…'
    best = max(range(len(sents)), key=lambda i: overlap(question, sents[i]))
    lo = hi = best
    while True:
        grew = False
        for cand in (lo - 1, hi + 1):
            if 0 <= cand < len(sents) and len(' '.join(sents[min(lo, cand):max(hi, cand) + 1])) <= cap:
                lo, hi = min(lo, cand), max(hi, cand)
                grew = True
        if not grew:
            break
    return ' '.join(sents[lo:hi + 1])


def _finish(hook, card, para, title, acts=None, question=None):
    """The card needs at least two points (validate-pack refuses an explain with fewer). Authored key
    points are kept; when the chosen section has fewer than two, its own other sentences top it up to
    two -- no more, because the reveal plus a long tick list is what pushes Next off a phone screen.

    `question` is the hook the child must answer; when the card asks them to explain a section instead,
    the reveal is still trimmed around the sentence that answers the original question."""
    q = question or hook
    para = _trim(para, q)
    pts = [p.strip() for p in (card.get('keyPoints') or []) if p.strip()][:4]
    if len(pts) < 2:
        # Top up with the section's OWN other sentences, never the ones already revealed: a tick list that
        # repeats the answer word for word is a second copy of the card, and it is what pushed Next off a
        # phone screen. Distinct sentences keep the list worth ticking.
        extra = [s for s in _sentences(card.get('body') or '') if s not in _sentences(para)]
        for s in sorted(extra, key=lambda s: (-(2 * overlap(q, s) + overlap(para, s)), len(s))):
            if s not in pts:
                pts.append(s)
            if len(pts) >= 2:
                break
    if len(pts) < 2 and acts:
        # A one-sentence section has no spare sentences: borrow the nearest card that has key points.
        for other in acts:
            if other.get('keyPoints') and len(other['keyPoints']) >= 2:
                for p in other['keyPoints']:
                    if p not in pts:
                        pts.append(p)
                    if len(pts) >= 2:
                        break
            if len(pts) >= 2:
                break
    if len(pts) < 2:
        return None
    return {'prompt': hook, 'answer': para, 'points': pts[:4], 'card': card}


if __name__ == '__main__':
    acts = [{'type': 'hook', 'prompt': 'Why might clocks look different as you travel around the world?'},
            {'type': 'passage', 'title': 'A Journey Through Time', 'body':
             'Imagine standing on the Earth while it turns beneath you.\nIt spins from west to east, making a full turn every 24 hours.\n'
             'A full turn covers 360 degrees, or 15 degrees each hour.\n\nNow, begin at Greenwich with the clock showing noon.\n'
             'Moving east, you add one hour for every 15 degrees.\nAt 15 degrees east, it is 1 pm; at 30 degrees east, 2 pm.'},
            {'type': 'concept', 'title': 'Where is India on the globe?', 'body':
             'India’s **latitudes** go from about **8°N to 37°N**.\n\nIts **longitudes** go from about **68°E to 97°E**.'}]
    c = choose(acts, acts[0]['prompt'])
    assert c, 'self-test: no checkpoint chosen'
    print(c['prompt'])
    print('---')
    print(c['answer'][:300])
    print('overlap', overlap(c['prompt'], c['answer']))
