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


# --- what the question asks for ---------------------------------------------------
# Word overlap alone cannot tell an answer from a restatement: "Some objects float in water, while others
# sink" shares more words with "What makes some objects float while others sink?" than the sentence that
# answers it ("Objects that float are lighter than the liquid"), so the reveal handed the child back the
# question dressed as an answer (#326). Nor is a step of the investigation an explanation: on
# class6-science ch7-l1 the reveal began "Next, you place both hands together in the tap water."
#
# The marks below are deliberately few. A first version also counted "when", "if", "so" and "with" and
# moved 559 reveals, a third of them for the worse ("We can make an eco-friendly cleaner with orange
# peels" was chosen to answer "How do homes stay clean?"). Only a word that is nearly always a cause or a
# means earns a point, and the point only decides between sentences in the paragraph the page's own words
# already pointed at -- so a page whose answer carries no mark is revealed exactly as before.
MECH = ('by', 'through', 'using', 'help', 'helps', 'allows', 'allow', 'lets', 'let')
CAUSE = ('because', 'since', 'therefore', 'hence', 'due', 'causes', 'cause', 'makes', 'leads', 'lead')
PHRASES = ('so that', 'as a result', 'than the', 'than it', 'than they')
# A "when" question is answered by the sentence that names the time, so the months are its evidence.
MONTHS = ('january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october',
          'november', 'december', 'week', 'month', 'year', 'morning', 'evening', 'summer', 'winter',
          'जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्तूबर', 'अक्टूबर',
          'नवंबर', 'दिसंबर', 'सप्ताह', 'महीने', 'महीना', 'साल', 'वर्ष', 'सुबह', 'शाम', 'गर्मी', 'सर्दी')
# Hindi कब always asks a time; English "when" often does not ("when is a rounded number more helpful?"),
# so only the unambiguous asks count, or a "when" question about rounding would be answered by a month.
WHEN_Q = re.compile(r'कब\b|किस समय|किस महीने|किन महीनों|which month|what time|what year', re.I)
HIN_MARK = ('क्योंकि', 'इसलिए', 'द्वारा', 'क्यों कि')
KAN_MARK = ('ಕಾರಣ', 'ಆದ್ದರಿಂದ')
# A "how many" question is answered by the sentence that states the count, so a number is its
# evidence. ask_kind() used to read "How many friends..." as a "how" (means) question, scored every
# sentence on word overlap alone and trimmed the reveal around the first sentence of the story -- on
# mathematics-g1 ch3 l1 that was "The birds watch a squirrel eating a mango. One bird joins, so two of
# them eat it. More birds join, and the number eating grows.", stopping at the 130-character cap just
# before the page's own "At the end, nine birds and animals had eaten the mango". The prompt asked how
# many and the reveal never said (#495).
COUNT_Q = re.compile(r'\bhow (?:many|much|old|far|long|tall|heavy|fast)\b', re.I)
HOWCAN_Q = re.compile(r'\bhow (?:can|could|do|does|would|should|will|might)\b', re.I)
HIN_COUNT = re.compile(r'कितने|कितनी|कितना')
NUM_WORD = {
    'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9,
    'ten': 10, 'eleven': 11, 'twelve': 12, 'thirteen': 13, 'fourteen': 14, 'fifteen': 15,
    'sixteen': 16, 'seventeen': 17, 'eighteen': 18, 'nineteen': 19, 'twenty': 20, 'thirty': 30,
    'forty': 40, 'fifty': 50, 'sixty': 60, 'seventy': 70, 'eighty': 80, 'ninety': 90,
    'hundred': 100, 'thousand': 1000, 'dozen': 12, 'half': 0,
    'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पाँच': 5, 'पांच': 5, 'छह': 6, 'सात': 7, 'आठ': 8, 'नौ': 9,
    'दस': 10, 'ग्यारह': 11, 'बारह': 12, 'तेरह': 13, 'चौदह': 14, 'पंद्रह': 15, 'सोलह': 16,
    'सत्रह': 17, 'अठारह': 18, 'उन्नीस': 19, 'बीस': 20, 'तीस': 30, 'चालीस': 40, 'पचास': 50,
    'साठ': 60, 'सत्तर': 70, 'अस्सी': 80, 'नब्बे': 90, 'सौ': 100, 'हज़ार': 1000, 'हजार': 1000,
    'लाख': 100000, 'करोड़': 10000000,
}
NUM_RE = re.compile(r'(?<![A-Za-z0-9])(\d{1,4})(?![A-Za-z0-9])|([०-९])|\b(' +
                    '|'.join(sorted(NUM_WORD, key=len, reverse=True)) + r')\b', re.I)
DEV = '०१२३४५६७८९'


def number_value(sentence):
    """The largest number a sentence states (0 when it states none). A count answer's own mark."""
    best = 0
    for m in NUM_RE.finditer(sentence or ''):
        t = m.group(0)
        if m.group(1):
            v = int(m.group(1))
        elif m.group(2):
            v = DEV.index(m.group(2))
        else:
            v = NUM_WORD.get(t.lower(), NUM_WORD.get(t, 0))
        best = max(best, v)
    return best


STEP_START = re.compile(r'^(first|second|third|next|then|now|finally|lastly|after that|before you|step\s*\d)\b',
                        re.I)
HOWTO = re.compile(r'\bhow (can|could|do|does|would|should|will|might) (you|we|i)\b.*'
                     r'\b(make|do|find|measure|test|check|separate|build|grow|keep|tell|decide|count|'
                     r'draw|use|play|write|show|learn)\b', re.I)
STEP_VERB = re.compile(r'\b(place|put|pour|take|mix|add|hold|dip|tie|cut|keep|press|touch|measure|record|'
                       r'fill|stir|lift|drop|wipe|wash|spread|beat|dry)\b', re.I)


def ask_kind(question):
    """'count' / 'how' / 'why' when the question asks for a number, a means or a cause, else 'fact'.

    A fact question ("which, who, when") is answered by any true statement, so it is not asked for
    evidence. A count question ("how many", कितने) is answered by the sentence that states the number,
    which is its evidence. Only an explanation question can be answered with a restatement or a step.
    """
    q0 = question or ''
    ql = q0.lower()
    if COUNT_Q.search(q0) and not HOWCAN_Q.search(q0):
        return 'count'
    if HIN_COUNT.search(q0) and not re.search(r'कैसे', q0):
        return 'count'
    if WHEN_Q.search(question or ''):
        return 'when'
    if re.search(r'what makes|\bwhy\b|क्यों|क्यो|क्या कारण|किस कारण|ಏಕೆ', ql):
        return 'why'
    if re.search(r'\bhow\b|कैसे|ಹೇಗೆ', ql):
        return 'how'
    return 'fact'


def is_step(sentence):
    """A step of the investigation ("Next, you place both hands in the tap water") is not an explanation."""
    s = (sentence or '').strip()
    return bool(STEP_START.match(s) and STEP_VERB.search(s))


ANAPH = re.compile(r'^(this|these|those|that|such|it|its|they|their|them|he|she|his|her|so|hence|'
                   r'therefore|वे|ये|यह|उन|इन|इस|उस)\b', re.I)

# A sentence that invites the child to imagine or picture the scene announces the topic; it states
# nothing the page can be asked to prove. "Imagine meeting fractions during this tour. You may wonder
# how each compares with one whole unit." shares the hook's words word for word and answers none of
# it (#382). Hindi and Kannada book passages open sections the same way.
SCENE = re.compile(r'^(?:now\s+)?(?:imagine|suppose|picture|let us|let\'s|'
                   r'कल्पना|सोचिए|मान लीजिए|ಮನಸ್ಸಿನಲ್ಲಿ)\b', re.I)
# The reading passages were written as a second-person tour, so a section opens by telling the
# child what they are about to see ("इस कहानी में तुम्हें सफलता का रास्ता दिखेगा।") and moves
# them to the next stop ("अब तुम उसकी शुरुआती यात्रा पर हो।"). These announce the text rather
# than state a fact: they shared the hook's own words ("सफलता", "रास्ता") and beat the sentence
# that answers it on hindi-g6 ch2 l2 (#496). A sentence that only says what the reader will be
# shown cannot be the answer; the sentence after it is where the page starts saying something.
SCENE_TOUR = re.compile(
    r'^(?:इस\s+(?:कहानी|पाठ|अध्याय|खेल|अभ्यास|पुस्तक) में\s+(?:तुम्हें|आपको|हम)\s.*'
    r'(?:दिखेगा|दिखेगी|दिखेंगे|मिलेगा|मिलेगी|सीखेंगे|पढ़ेंगे)'
    r'|यही\s+सुनावट\s+तुम्हें\s'
    r'|(?:अब\s+)?तुम्हें\s+(?:अब\s+)?.*(?:दिखेगा|दिखेगी)\s*।?$'
    r'|(?:अब\s+)?तुम\s+.*(?:पर\s+हो|पहुँचोगे|पहुँचोगी)\s*।?$'
    r'|यहाँ\s+तुम\s+.*(?:पहुँचोगे|पहुँचोगी)'
    r'|यह\s+समझो\s+कि\s)', re.I)
# The same invitation in second person: "You may wonder how each compares with one whole unit.",
# "You open your atlas and wonder how many continents you will visit." A statement ABOUT the text
# ("The speaker imagines joining the hawker") is not an invitation and stays.
SCENE_2P = re.compile(r'^you\b[^.!?]{0,90}\b(?:wonder|wonders|imagines?)\b', re.I)


def is_tour(sentence):
    """A line that narrates the reader's tour of the text, not a fact from it (#496)."""
    return bool(SCENE_TOUR.match((sentence or '').strip()))


def is_scene(sentence):
    """A scene-setting invitation, not a statement of fact. It cannot answer a question."""
    s = (sentence or '').strip()
    return bool(SCENE.match(s) or SCENE_2P.match(s))


def anaphoric(sentence):
    """A sentence that opens by pointing outside itself ("These tools helped people explore a hidden
    world") cannot be the first thing a child reads on a reveal card: the card is read on its own, so
    "these tools" names nothing. On science-g8 ch2-l1 the picker chose that sentence over the page's own
    answer ("Tools such as magnifying glasses and microscopes help us see tiny things") because it shared
    one more word with the question (#326).

    English only. Hindi and Kannada sentences open with a demonstrative as ordinary grammar ("यह कविता
    भारत की सुंदरता की तारीफ करती है"), so the same test there would move good reveals on a guess."""
    s = (sentence or '').strip()
    return bool(ANAPH.match(s)) and s.isascii()


def evidence(sentence, kind):
    """1 when the sentence names a means (how), a cause (why) or a number (count), else 0. Page words only."""
    if kind == 'count':
        return 1 if number_value(sentence) else 0
    if kind == 'when':
        words = set(re.sub(r'[^a-z\u0900-\u097F ]', ' ', (sentence or '').lower()).split())
        return 1 if words & set(MONTHS) else 0
    if kind not in ('how', 'why'):
        return 0
    s = sentence or ''
    words = set(re.sub(r'[^a-z\u0900-\u097F ]', ' ', s.lower()).split())
    if words & set(MECH if kind == 'how' else CAUSE):
        return 1
    low = ' ' + s.lower() + ' '
    if any(p in low for p in PHRASES):
        return 1
    if any(x in s for x in HIN_MARK + KAN_MARK):
        return 1
    return 0


def _states_cause(sentence):
    """A sentence that STATES a cause ("ignorance and attachment cause suffering"), as opposed to
    naming a cause as an object ("he searched for the cause of human suffering"). The second is not
    evidence for a why question even though it contains the word (#382)."""
    low = (sentence or '').lower()
    if re.search(r'\b(?:because|since|therefore|hence|due to|leads? to)\b', low):
        return True
    return bool(re.search(r'\bcauses?\s+(?!of\b)[A-Za-z\u0900-\u097F]', low))


def _section_ask(cards, hook, say_back, acts):
    """For a hook that asks two things: ask the child to explain the section whose title answers
    most of it, and reveal that section's own text. Nothing is added; the card's question changes
    to one the page can answer (#382)."""
    q = {key(w) for w in tokens(hook)}
    best = max(cards, key=lambda c: (1 if c.get('type') == 'concept' else 0,
                                     len(q & {key(w) for w in tokens(c.get('title') or '')}),
                                     len(c.get('keyPoints') or []), len(c.get('body') or '')))
    name = (best.get('title') or '').strip()
    if not name:
        return None
    paras = [p for p in (answers_only(x) for x in paragraphs(best)) if p]
    para = max(paras, key=lambda p: (overlap(hook, p), len(p))) if paras else answers_only(best.get('body', ''))
    if not (para or '').strip():
        return None
    return _finish(say_back + name, best, para, name, acts, hook)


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
    # A hook with two questions asks two things at once, and no single paragraph of the page
    # answers both. Scoring picks whichever paragraph shares more words with one half and the
    # child reads an opener ("You find that Indian culture is thousands of years old.") for a
    # question about the Vedas (#382). Ask the section the page actually teaches instead.
    if hook.count('?') >= 2:
        section = _section_ask(cards, hook, say_back, acts)
        if section:
            return section
    # A paragraph is scored exactly as before -- on its WHOLE text, because the page often signals
    # which section it is by asking the hook there -- but only its statements may be revealed: a
    # question is not an answer (#275). A passage that is nothing but questions cannot be the reveal.
    cands = []
    kind = ask_kind(hook)
    for a in cards:
        for para in paragraphs(a):
            sc = overlap(hook, para) if hook else 0
            if not sc:
                continue
            body = answers_only(para)
            if not body:
                continue
            # A paragraph whose statements are all scene-setters cannot answer anything: the child
            # would write an answer and be shown an invitation to imagine the topic (#382).
            if not any(not is_scene(x) for x in _split(body)):
                continue
            if kind != 'fact' and not HOWTO.search(hook or '') and not evidence(body, kind) \
                    and all(is_step(s) for s in _split(body)):
                # An explanation question is not answered by the steps of its investigation.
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


def _echo(sentence, question):
    """The sentence adds nothing to the question: every idea in it is one the question already stated.

    "A compass helps us find direction." for "How can a compass help you find direction when blindfolded?"
    is the question handed back as the good answer. The test is the strict one -- EVERY content word of
    the sentence appears in the question -- because a real answer must reuse the question's terms ("living
    things change over time" is part of the answer, not a restatement of it), and a looser share test
    called 300 correct answers restatements.
    """
    st = {key(w) for w in tokens(sentence)}
    q = {key(w) for w in tokens(question)}
    if not st or not q:
        return False
    return not (st - q)


def _answer_score(s, q, kind):
    """How well one sentence answers this question, on the page's own words.

    Words shared with the question are the baseline, because a page names the thing it is answering
    about. On top of that, what makes a sentence an *answer* rather than a restatement is the mark the
    ask requires: a means for "how" ("by", "through", "help"), a cause for "why" ("because", "since",
    "lighter than the"), a time for "when" (a month, a season). A step of the investigation is not an
    explanation, and a sentence that opens by pointing at something outside itself cannot be read alone
    on a reveal card (#326)."""
    if is_scene(s):
        # An invitation to imagine is never the answer; it must lose to any statement, even one
        # that shares no word with the question (#382).
        return -9
    if kind != 'fact' and _echo(s, q):
        words = 0
    else:
        words = 2 * overlap(q, s)
    if kind != 'fact':
        words += 6 * evidence(s, kind)
        if is_step(s) and not HOWTO.search(q or ''):
            words -= 8
    if anaphoric(s):
        words -= 5
    return words


def _best_idx(sents, q, kind):
    """The sentence that answers. When the page offers a sentence carrying the ask's own mark (a month for
    a "when", a cause for a "why"), the answer is among those -- a definition that merely names the topic
    is not the answer to "when do the seasons come?"."""
    if kind != 'fact':
        marked = [i for i, s in enumerate(sents) if evidence(s, kind) and overlap(q, s) >= 1]
        if marked:
            return max(marked, key=lambda i: (2 * overlap(q, sents[i]) - (5 if anaphoric(sents[i]) else 0), -i))
    return max(range(len(sents)), key=lambda i: (_answer_score(sents[i], q, kind), -i))


def _trim(para, question, cap=130):
    """A reveal that answers the question and still fits a phone: the best-scoring sentence plus its
    neighbours, in the order the page wrote them, up to a character cap. 130 characters is roughly
    four lines at 390 wide -- the reveal plus two ticks and the Next button fit the card.

    "Best" is the sentence that answers the ask, not the one that repeats it: a means for a "how"
    question, a cause for a "why", never a step of the investigation and never the question's own
    words back (#326). A restatement earns nothing on the words it shares, because sharing them is
    all it does.
    """
    if len(para) <= cap:
        return para
    sents = _sentences(para)
    if len(sents) <= 1:
        return para[:cap].rsplit(' ', 1)[0] + '…'
    kind = ask_kind(question)
    best = max(range(len(sents)), key=lambda i: overlap(question, sents[i]))
    if kind == 'why':
        # "... the cause of human suffering" names what someone searched for; "ignorance and
        # attachment cause suffering" states the cause. Among equally on-topic sentences the
        # statement is the answer, and a reveal that centres on the search drops the teaching
        # when the paragraph is trimmed to phone width (#382).
        best = max(range(len(sents)), key=lambda i: (overlap(question, sents[i]),
                                                     1 if _states_cause(sents[i]) else 0))
    s = sents[best]
    # A tour line says what the child is about to see; the sentence after it starts the content
    # ("इस कहानी में ... दिखेगा।" -> "सफलता का कोई गुरु-मंत्र नहीं है।"). Move the anchor there
    # when that sentence still touches the question; a tour line beside the answer is not part of
    # the answer (#496).
    if is_tour(s) and best + 1 < len(sents) and not is_scene(sents[best + 1]) \
            and overlap(question, sents[best + 1]) >= 1:
        best += 1
        s = sents[best]
    # A scene-setter answers nothing, whatever the ask: "Imagine meeting fractions during this tour.
    # You may wonder how each compares with one whole unit." shares the hook's words and would be
    # revealed as the answer to "How do you compare a fraction with one whole?" while the two
    # sentences that answer sit later in the same paragraph (#382). Move to the best sentence that
    # actually states something, keeping the question's words as the anchor.
    if is_scene(s):
        rival = _best_idx(sents, question, kind)
        if rival != best and overlap(question, sents[rival]) >= 1 and not is_scene(sents[rival]):
            best = rival
            s = sents[best]
    # Re-pick the answering sentence when the one the question's own words point at cannot be an
    # answer: it is the question handed back, a step of the investigation, or a "when" answer with no
    # time in it. A reveal that already answers is left alone -- a re-pick that fires everywhere trades
    # good reveals for guesses (see the note above).
    if kind != 'fact' and (_echo(s, question)
                           or (is_step(s) and not HOWTO.search(question or ''))
                           or (kind == 'when' and not evidence(s, 'when'))):
        rival = _best_idx(sents, question, kind)
        if rival != best and overlap(question, sents[rival]) >= 1:
            best = rival
    if kind == 'count' and not evidence(s, 'count'):
        # The anchor states no number: a count question's answer is the numbered sentence that shares
        # the most with the question, and the larger count when two tie (the total at the end of the
        # page's own account, math-g1 ch3 l1's "nine"). Only moves a reveal that had no number.
        marked = [i for i, x in enumerate(sents) if number_value(x) and overlap(question, x) >= 1]
        if marked:
            best = max(marked, key=lambda i: (overlap(question, sents[i]), number_value(sents[i]), -i))
            s = sents[best]
    lo = hi = best
    # A reveal anchored on a real statement keeps clear of scene-setters and tour lines around it;
    # one that is itself a scene or tour line (no statement on the page touches the question) is
    # left as it was, so the growth rule cannot turn a bad reveal into a shorter bad one.
    clean = not is_scene(sents[best]) and not is_tour(sents[best])
    while True:
        grew = False
        # The neighbour before the answer is often the procedure ("Next, you place both hands together in
        # the tap water"), and a reveal that opens on a step teaches a child to answer an explanation with
        # instructions (#326). Skip a step on the left and take the next sentence instead.
        for cand in (lo - 1, hi + 1):
            if not (0 <= cand < len(sents)):
                continue
            if cand < lo and kind != 'fact' and is_step(sents[cand]) and not HOWTO.search(question or ''):
                continue
            if clean and (is_scene(sents[cand]) or is_tour(sents[cand])):
                continue
            if len(' '.join(sents[min(lo, cand):max(hi, cand) + 1])) <= cap:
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
        # phone screen. Distinct sentences keep the list worth ticking. A scene-setter is not something the
        # child should have said: ticking it teaches that announcing the topic is part of the answer (#382).
        extra = [s for s in _sentences(card.get('body') or '')
                 if s not in _sentences(para) and not is_scene(s)]
        for s in sorted(extra, key=lambda s: (-(2 * overlap(q, s) + overlap(para, s)), len(s))):
            if s not in pts:
                pts.append(s)
            if len(pts) >= 2:
                break
    if len(pts) < 2 and acts:
        # A one-sentence section has no spare sentences: borrow the nearest cards' key points.
        # A split card may carry only one point of its own, so a sibling with one point still helps.
        for other in acts:
            for p in (other.get('keyPoints') or []):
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