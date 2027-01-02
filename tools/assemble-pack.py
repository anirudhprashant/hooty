#!/usr/bin/env python3
"""Merge every finished chapter (work/sst6/chNN/ship) into the live pack and glossary. No AI, safe to re-run.
Chapter 1 and any chapter already in the pack keep their id, summary and position; new ones are added.
Then run tools/make-audio.py (from a home network) and rsync to oracle."""
import glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from subjects import S as SUBJ, KEY
from meta_questions import is_meta   # one rule for 'questions that ask about the task, not the subject'
from checkpoint_text import choose   # one rule for 'the revealed paragraph must answer the question asked'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = f"{ROOT}/public/content/packs/{SUBJ['pack']}/"
# The words the scaffolding adds around the model's own text. A Hindi book must not say them in English.
FILLER = {
    'hook': {'en': 'Now read on to find out.', 'hi': 'आगे पढ़िए, उत्तर मिल जाएगा।', 'kn': 'ಮುಂದೆ ಓದಿ, ಉತ್ತರ ತಿಳಿಯುತ್ತದೆ.'},
    'passage': {'en': 'Reading first helps the ideas stick.', 'hi': 'पहले पढ़ने से विचार पक्के होते हैं।', 'kn': 'ಮೊದಲು ಓದುವುದರಿಂದ ವಿಷಯ ಮನಸ್ಸಿನಲ್ಲಿ ಗಟ್ಟಿಯಾಗುತ್ತದೆ.'},
    'think_kicker': {'en': 'Let us think it through', 'hi': 'आइए, सोचकर समझें', 'kn': 'ಬನ್ನಿ, ಯೋಚಿಸಿ ತಿಳಿಯೋಣ'},
    'think': {'en': 'Think it through with Hooty.', 'hi': 'हूटी के साथ मिलकर सोचिए।', 'kn': 'ಹೂಟಿಯ ಜೊತೆಗೆ ಯೋಚಿಸಿ.'},
    'exam': {'en': 'Compare your answer with the points a teacher looks for.', 'hi': 'अपने उत्तर को उन बिंदुओं से मिलाइए जो जाँचने वाला देखता है।', 'kn': 'ಶಿಕ್ಷಕರು ನೋಡುವ ಮುಖ್ಯಾಂಶಗಳೊಂದಿಗೆ ನಿಮ್ಮ ಉತ್ತರವನ್ನು ಹೋಲಿಸಿ ನೋಡಿ.'},
    'explore': {'en': 'Play with it and see what changes.', 'hi': 'इसे चलाकर देखिए क्या बदलता है।', 'kn': 'ಇದನ್ನು ಆಡಿ ನೋಡಿ, ಏನು ಬದಲಾಗುತ್ತದೆ ಗಮನಿಸಿ.'},
    'say_back': {'en': 'In your own words: ', 'hi': 'अपने शब्दों में: ', 'kn': 'ನಿಮ್ಮದೇ ಮಾತುಗಳಲ್ಲಿ: '},
    'say_aloud': {'en': 'Say it out loud first.', 'hi': 'पहले ज़ोर से बोलिए।', 'kn': 'ಮೊದಲು ಗಟ್ಟಿಯಾಗಿ ಹೇಳಿ.'},
    'check_note': {'en': 'Compare what you said with the page.', 'hi': 'आपने जो कहा, उसकी तुलना पृष्ठ से कीजिए।', 'kn': 'ನೀವು ಹೇಳಿದ್ದನ್ನು ಪಾಠದ ಪುಟದೊಂದಿಗೆ ಹೋಲಿಸಿ.'},
    'write_first': {'en': 'Write a line or two first, then compare.', 'hi': 'पहले एक-दो पंक्तियाँ लिखिए, फिर मिलाइए।', 'kn': 'ಮೊದಲು ಒಂದು-ಎರಡು ಸಾಲು ಬರೆಯಿರಿ, ನಂತರ ಹೋಲಿಸಿ.'},
}
WLANG = SUBJ.get('language', 'en')
W = lambda k: FILLER[k].get(WLANG) or FILLER[k]['en']
os.makedirs(P, exist_ok=True)
WORK = f"{ROOT}/{SUBJ['work']}"
if not os.path.exists(P + 'pack.json'):  # a new subject starts from the Social Science pack's shape
    base = json.load(open(f'{ROOT}/public/content/packs/class6-sst/pack.json'))
    src_board = 'KTBS Karnataka' if WLANG == 'kn' else 'NCERT'
    src_url = 'https://ktbs.karnataka.gov.in/' if WLANG == 'kn' else 'https://ncert.nic.in/textbook.php'
    json.dump({**base, 'id': SUBJ['pack'], 'title': f"{SUBJ['name']}, Class {SUBJ.get('grade', '6')}", 'grade': str(SUBJ.get('grade', '6')), 'subject': SUBJ['name'], 'language': SUBJ.get('language', 'en'), 'units': [],
               'description': f"{src_board} Grade {SUBJ.get('grade', '6')} {SUBJ['name']}, chapter by chapter.", 'sources': [{'title': f"{src_board} Grade {SUBJ.get('grade', '6')} {SUBJ['name']} textbook.", 'url': src_url}]}, open(P + 'pack.json', 'w'), indent=1)
    json.dump({'terms': []}, open(P + 'glossary.json', 'w'))
pack = json.load(open(P + 'pack.json')); gloss = json.load(open(P + 'glossary.json'))
# The glossary is a build artefact like the pack: rebuilt from the chapter sources every run. Merging into
# the old copy kept a term alive after its source was repaired or removed, so a child could still be shown
# a word the source no longer has — and publish rebuilds every book, so it never healed.
gloss = {**gloss, 'terms': []}
index = {c['chapter']: c for c in json.load(open(f'{ROOT}/sources/{SUBJ["source"]}/index.json'))['chapters']}
UNIT = {'A': 'geography', 'B': 'history', 'C': 'culture', 'D': 'civics', 'E': 'economics'} if KEY == 'sst6' else {'A': KEY}

SECTIONS = {}
if KEY != 'sst6' and os.path.exists(f'{WORK}/sections.json'):  # tools/group-chapters.py: themed sections for a flat book
    for k, sec in enumerate(json.load(open(f'{WORK}/sections.json'))['sections'], 1):
        for n in sec['chapters']: SECTIONS[n] = (f'{KEY}-s{k}', sec['title'])

def unit_of(theme, title, n=None):
    if n in SECTIONS:
        uid, utitle = SECTIONS[n]
        u = next((u for u in pack['units'] if u['id'] == uid), None)
        if not u: u = {'id': uid, 'title': utitle, 'chapters': []}; pack['units'].append(u)
        u['title'] = utitle
        return u
    u = next((u for u in pack['units'] if u['id'] == UNIT[theme]), None)
    if not u: u = {'id': UNIT[theme], 'title': title, 'chapters': []}; pack['units'].append(u)
    return u

def num(c): return int(re.match(r'ch(\d+)', c['id']).group(1))
# A heading copied whole says "Lesson 3: ..." or "Chapter 7: ..."; on a card the number is noise.
# A vowel sign doubled inside a word is never spelled that way in Hindi: "हरी-भरीी" shipped in the
# hindi-g8 Haridwar summary for weeks because the summary is carried over from the previous pack and no
# gate looked inside a word for it (found 10 Dec by scanning all 9,549 strings in the live pack).
DOUBLED_MATRA = re.compile(r'([\u093E-\u094C\u0962-\u0963])\1+')
LESSON_NUM = re.compile(r'^\s*(?:Lesson|पाठ|ಪಾಠ|ಘಟಕ)\s+\d+(?:\.\d+)?\s*[:\-–—]\s*', re.I)
CHAPTER_NUM = re.compile(r'^\s*(?:Chapter|अध्याय|ಪಾಠ|ಘಟಕ)\s*\d+\s*[:\-–—]\s*', re.I)
have = {num(c): c for u in pack['units'] for c in u['chapters']}
# Rebuilt from the chapter sources every run. Keeping the shipped list and only appending is how a
# meaning corrected in work/<book>/chNN/glossary.json stayed wrong on the celebration screen.
gloss = {'terms': []}
seen = set()
for d in sorted(glob.glob(f'{WORK}/ch*/ship')):
    n = int(re.search(r'ch(\d+)/ship', d).group(1))
    if n < 2 and KEY == 'sst6': continue  # Social Science chapter 1 was assembled by hand
    ch = index[n]; L = lambda f: json.load(open(f'{d}/{f}.json'))
    lessons = [json.load(open(f)) for f in sorted(glob.glob(d + '/[0-9]*.json'), key=lambda f: int(os.path.basename(f)[:-5]))]
    for l in lessons: l['title'] = LESSON_NUM.sub('', l['title'])
    old = have.get(n)
    slug_tail = re.sub(r'[^a-z0-9]+', '-', ch['title'].lower()).strip('-')[:40]
    sum_lead = {'hi': 'इस अध्याय में: ', 'kn': 'ಈ ಪಾಠದಲ್ಲಿ: '}.get(WLANG, 'In this chapter: ')
    chapter = {'id': old['id'] if old else (f"ch{n:02d}-{slug_tail}" if slug_tail else f"ch{n:02d}"),
               'title': CHAPTER_NUM.sub('', ch['title']),
               'summary': DOUBLED_MATRA.sub(r'\1', old['summary'] if old else sum_lead + '; '.join(l['title'] for l in lessons[:4]) + '.'),
               'lessons': lessons, 'boss': L('boss')}
    unit = unit_of(ch['theme'], ch['themeTitle'], n)
    for u in pack['units']: u['chapters'] = [c for c in u['chapters'] if num(c) != n]
    unit['chapters'].append(chapter)
    g = json.load(open(f'{d}/../glossary.json'))
    gloss['terms'] += [t for t in g['terms'] if t['term'].lower() not in seen and not seen.add(t['term'].lower())]
# pictures (tools/find-images.py): a credited, accurate topic picture for every lesson and the chapter challenge.
# A picture belongs to the lesson it was found for (#423/#424): the old default lent the chapter's first good
# picture to every lesson that had none, so 679 lessons showed a classmate's picture (Rutherford captioned
# with Acharya Kanada's illustration, a forest story with a tin trumpet). A lesson with no picture of its own
# shows none: `"none"` in images.json is an explicit refusal, and only a picture marked `"share": true`
# (a genuinely chapter-wide map or chart) is shown on a lesson that has no entry of its own.
def _own_picture(v):
    return v if isinstance(v, dict) and v.get('file') else None

for u in pack['units']:
    for c in u['chapters']:
        f = f'{WORK}/ch{num(c):02d}/images.json'
        if not os.path.exists(f): continue
        imgs = json.load(open(f))
        shared = next((v for k, v in sorted(imgs.items())
                       if k != 'boss' and _own_picture(v) and v.get('share') and os.path.exists(P + v['file'])), None)
        for lesson in c['lessons'] + [c['boss']]:
            key = 'boss' if lesson is c['boss'] else lesson['id'].split('-l')[-1]
            if key in imgs:  # explicit "none", null or a picture: never borrow for a lesson that answered
                im = _own_picture(imgs[key])
                if im and not os.path.exists(P + im['file']):
                    print('picture file missing, skipped:', im['file']); im = None
            else:
                im = shared
            if im:
                lesson.update({'topicScene': im['file'], 'sceneAlt': im['alt'], 'sceneCaption': im['caption'], 'sceneCredit': im['credit']})

# reading extras (tools/add-reading.py): a hook question, and where written a passage, open each lesson
for u in pack['units']:
    for c in u['chapters']:
        f = f'{WORK}/ch{num(c):02d}/reading.json'
        if not os.path.exists(f): continue
        extras = json.load(open(f))
        for lesson in c['lessons']:
            rec = extras.get(lesson['id'].split('-l')[-1])
            if not rec: continue
            acts = [a for a in lesson['activities'] if a['type'] not in ('hook', 'passage')]
            front = [{'type': 'hook', 'id': lesson['id'] + '-hook', 'difficulty': 1, 'tags': ['hook'], 'prompt': rec['hook'], 'explanation': W('hook')}]
            if rec.get('passage'):
                pa = rec['passage']; seen_src = []
                for x in pa['src']:
                    if x not in seen_src: seen_src.append(x)
                front.append({'type': 'passage', 'id': lesson['id'] + '-read', 'difficulty': 1, 'tags': ['reading'], 'title': pa['title'], 'body': pa['body'], 'explanation': W('passage'), 'src': seen_src})
            lesson['activities'] = front + acts
# explorables (tools/add-explore.py): a simulation to play with, right after the lesson's opening explanation
EXPLORE = {}
for u in pack['units']:
    for c in u['chapters']:
        f = f'{WORK}/ch{num(c):02d}/explore.json'
        if os.path.exists(f): EXPLORE[num(c)] = json.load(open(f))

# The deep pass keeps the lesson short by capping recall at six. That cap used to sort by type (every
# true/false last), so a lesson's best misconception card could be cut while a definition with no feedback
# stayed — 2,620 written cards left the site that way with only their names recorded (defect #261). The
# cards that survive are now the six that teach most, and every cut names its value and why.
def unfair(a):
    t, pr = a['type'], a.get('prompt') or ''
    if re.search(r'(?<![1\d])[123]th\b', pr): return 'broken ordinal'
    if 'computed' in a.get('tags', []) and re.search(r'formula|expression|equation|variable', pr, re.I): return 'teacher talk in a practice problem'
    if t == 'mcq':
        o = a.get('options') or []
        if not all(isinstance(x, str) for x in o): return 'an option is not text'
        if len({x.lower() for x in o}) < len(o): return 'repeated options'
        if not isinstance(a.get('answer'), int) or not 0 <= a['answer'] < len(o): return 'bad answer index'
        r, rest = o[a['answer']], [x for i, x in enumerate(o) if i != a['answer']]
        if rest and len(r) > 25 and len(r) > 1.6 * max(map(len, rest)): return 'answer is the longest by far'
        if re.search(r'all of the above|none of the above', ' '.join(o), re.I): return 'all/none of the above'
    if t == 'fillblank':
        if '__' not in pr and 'computed' not in a.get('tags', []): return 'no blank'   # a computed problem asks for a number
        # A word-boundary test, not a substring one: 'ports' is not given away by 'airports', and a
        # checker that says it is deletes a good question (7 of the 78 were this shape).
        # A `computed` card prints the generated value in its own stem by design (copy-the-number,
        # read-the-price), so the answer is in the prompt on purpose: reading is the exercise. Exempt
        # it, exactly as the blank rule above is exempted.
        if 'computed' not in a.get('tags', []) and any(len(x) > 3 and re.search(r'(?<!\w)' + re.escape(x) + r'(?!\w)', pr, re.I) for x in a.get('answers', [])):
            return 'prompt contains the answer'
    if t == 'matchpairs' and not all(isinstance(x, str) for pair in a.get('pairs', []) for x in pair): return 'a pair is not text'
    # \blogical\b, because 'chronological' contains 'logical': the old test threw out every sound
    # chronology card (7 of them) for saying "chronological order".
    if t == 'dragorder' and re.search(r'\blogical\b|\bbroad\b|\bdetail\b|most important|\bspecific\b', pr, re.I): return 'no single true order'
    return None
# A card the plain-English pass has already judged broken (work/plain/<pack>.json) never reaches a child, so the
# cap must not spend one of its six slots on it: class6-sst ch2-l4's a9 took a slot and the plain pass then removed
# it, leaving the lesson with five. Reads the same store and the same key as tools/plain.py.
try:
    import plain as _plain
    _BROKEN = _plain.load(SUBJ['pack']).get('broken', {})
except Exception:
    _plain, _BROKEN = None, {}
def _is_broken(a):
    if not _plain or not _BROKEN: return False
    try: return _plain.key(a) in _BROKEN
    except Exception: return False

_VAL_PRAISE = re.compile(r'^\s*(yes\b|no\b|keep going|well done|good job|correct\b|right\b|great\b)', re.I)
_VAL_DEFINE = re.compile(r'^\s*(what (is|are|do you mean by)|define\b|which is the (meaning|definition)|give the (meaning|definition))', re.I)
_VAL_APPLY = re.compile(r'\b(why|how (do|does|did|can|would)|what happens|what would|what should|suppose)\b', re.I)

def card_value(a):
    """How much one recall card teaches, with the reasons named so a cut can be read rather than trusted.

    Worth a place among the six: it explains every wrong answer, it makes the child produce or handle
    something instead of picking a label, it asks why or how rather than what-is, and its explanation is a
    reason rather than praise.
    """
    v, why = 0.0, []
    t = a.get('type') or ''
    opts = a.get('options') or []
    ans = a.get('answer')
    whys = a.get('why') or {}
    if t == 'mcq' and opts:
        wrong = [o for i, o in enumerate(opts) if i != ans]
        got = sum(1 for o in wrong if (whys.get(o) or '').strip())
        if wrong and got == len(wrong):
            v += 2.0; why.append('every wrong option explains itself')
        elif got:
            v += 0.75; why.append(f'{got} of {len(wrong)} wrong options explained')
        else:
            why.append('no per-option feedback')            # the sheet still shows the card's explanation
    if t in ('matchpairs', 'dragorder'):
        v += 1.5; why.append('the child does something with the pieces')
    if t == 'fillblank':
        v += 1.0; why.append('the child writes the answer')
    if t == 'truefalse':
        why.append('a guess is worth half, kept only for variety')
    d = a.get('difficulty', 2) or 2
    if d >= 2:
        v += 0.5; why.append(f'difficulty {d}')
    ex = (a.get('explanation') or '').strip()
    if len(ex) >= 40 and not _VAL_PRAISE.match(ex):
        v += 0.5; why.append('the explanation gives a reason')
    pr = (a.get('prompt') or '').strip()
    if _VAL_DEFINE.match(pr):
        v -= 0.5; why.append('asks for a definition rather than the idea')
    elif _VAL_APPLY.search(pr):
        v += 0.5; why.append('asks why or how, not just what')
    return round(v, 2), why


def keep_best(recall, cap=6):
    """Keep the lesson's own idea first, then the cards that teach most, in a mixed set.

    Value decides within a type, and a type the set does not have yet gets a half-point nudge, but no
    type may take more than two of the six recall slots while another kind is still in the pool.
    True/false is a hard limit of two, because past two a set is half guessable, and the same ceiling
    now covers every type: after the distractor-why sweep filled mcq `why` lines (each fully explained
    mcq is worth 2.0 more than a bare one) value alone ranked mcq above every true/false and the cap
    filled the set with mcq until the lesson's practice set was 8 of 11 mcq — defect #483, and
    learning-design rule 5 (a practice set of one shape is a design fault). A type ceiling is only
    skipped when nothing else is left to fill a slot, so the set still reaches six.
    """
    idea = sorted((a for a in recall if 'concept-practice' in (a.get('tags') or [])),
                  key=lambda a: a.get('difficulty', 2))[:4]
    idea_ids = {id(a) for a in idea}
    ranked = sorted((a for a in recall if id(a) not in idea_ids and not unfair(a) and not _is_broken(a)),
                    key=lambda a: (-card_value(a)[0], a.get('difficulty', 2)))
    # A cap of six asks for three kinds: two slots each is the mixed set rule 5 describes. With the
    # deep reasoning block (5-6 mcq, not cap-controlled) in front of it, three mcq of six put the
    # lesson's whole set at 73-75% one shape; two keeps it under the audit's 70% line.
    type_cap = max(2, cap // 3)
    # The lint below drops a card whose prompt repeats one already on the lesson, so choosing a duplicate
    # would waste a slot and leave the lesson a card short (seen in five class6-sst lessons).
    def prompt_key(a): return re.sub(r'\W+', ' ', (a.get('prompt') or '').lower()).strip()
    kept = list(idea); types = {}
    for a in idea:
        types[a.get('type')] = types.get(a.get('type'), 0) + 1
    kept_keys = {prompt_key(a) for a in kept}
    remaining = list(ranked)
    while remaining and len(kept) < cap:
        pool = [i for i in range(len(remaining)) if prompt_key(remaining[i]) not in kept_keys] or list(range(len(remaining)))
        roomy = [i for i in pool if types.get(remaining[i].get('type'), 0) < type_cap]
        if roomy: pool = roomy
        best_i = max(pool, key=lambda i: (card_value(remaining[i])[0] + (0.5 if remaining[i].get('type') not in types else 0.0), remaining[i].get('difficulty', 2)))
        a = remaining.pop(best_i)
        t = a.get('type')
        if t == 'truefalse' and types.get(t, 0) >= 2:
            continue
        kept.append(a); types[t] = types.get(t, 0) + 1; kept_keys.add(prompt_key(a))
    if len(kept) < min(cap, len(recall)):   # a set made only of true/false must not shrink
        for a in ranked:
            if id(a) in {id(x) for x in kept}: continue
            kept.append(a)
            if len(kept) >= cap: break
    others = sorted((a for a in kept if id(a) not in idea_ids), key=lambda a: a.get('difficulty', 2))
    return idea + others


trim_log = []
# understanding (tools/deepen.py): a think-it-through card after the opening explanation, then the recall questions (capped),
# then reasoning questions whose wrong options each explain the misunderstanding behind them.
for u in pack['units']:
    for c in u['chapters']:
        f = f'{WORK}/ch{num(c):02d}/deep.json'
        if not os.path.exists(f) or (KEY == 'sst6' and num(c) == 1): continue   # sst6 chapter 1 numbers its lessons differently from its facts
        deep = json.load(open(f))
        fp = f'{WORK}/ch{num(c):02d}/facts.json'
        pages = {x['id']: x.get('p') for l in json.load(open(fp))['lessons'] for x in l['facts']} if os.path.exists(fp) else {}
        src = lambda ids: [{'ch': num(c), 'p': pages[i]} for i in ids if pages.get(i)]
        for lesson in c['lessons'] + [c['boss']]:
            acts = lesson.get('activities') or []
            lean = [a for a in acts if not is_meta(a.get('prompt'))]
            if len(lean) >= 8:   # never leave a lesson too thin to validate
                lesson['activities'] = lean
        for lesson in c['lessons']:
            rec = deep.get(lesson['id'].split('-l')[-1])
            if not rec: continue
            acts = [a for a in lesson['activities'] if 'deep' not in a.get('tags', []) and a['type'] != 'worked' or 'computed' in a.get('tags', [])]
            teach = [a for a in acts if a['type'] in ('hook', 'passage', 'concept', 'media')]
            recall = [a for a in acts if a not in teach and 'computed' not in a.get('tags', [])]
            comp = [a for a in acts if 'computed' in a.get('tags', [])]
            qs = rec.get('questions', [])
            if len(qs) >= 3 and len(recall) > 6:      # keep the six that teach most, not the six that came first
                kept = keep_best(recall)
                kept_ids = {id(a) for a in kept}
                # A written question that never reaches a child is a content loss, not a tidy-up. Name every one.
                for a in recall:
                    if id(a) not in kept_ids:
                        _v, _w = card_value(a)
                        trim_log.append((lesson['id'], a.get('id'), a.get('type'), _v, '; '.join(_w) or 'nothing to recommend it'))
                recall = kept
            cards = [{'type': 'mcq', 'id': f"{lesson['id']}-d{j}", 'difficulty': 3, 'tags': ['deep', q.get('skill') or 'reasoning'], 'prompt': q['prompt'], 'options': q['options'], 'answer': q['answer'],
                      'why': {o: q['why'][i] for i, o in enumerate(q['options']) if i != q['answer'] and i < len(q.get('why', []))},
                      'explanation': (q['why'][q['answer']] if q['answer'] < len(q.get('why', [])) else '') or 'Think about why, using the idea from the lesson.', 'f': q.get('f', []), 'src': src(q.get('f', []))} for j, q in enumerate(qs, 1) if not is_meta(q.get('prompt'))]
            if rec.get('think'):
                th = rec['think']
                # after the whole teaching block, not after the first concept card: a split lesson
                # has two concept cards and an example wedged between them breaks the pair (#276).
                at = max((i for i, a in enumerate(teach) if a['type'] == 'concept'), default=len(teach) - 1) + 1
                teach.insert(at, {'type': 'worked', 'id': f"{lesson['id']}-t1", 'difficulty': 1, 'tags': ['deep', 'think'], 'kicker': W('think_kicker'), 'prompt': th['problem'], 'steps': th['steps'], 'explanation': W('think'), 'f': th.get('f', []), 'src': src(th.get('f', []))})
            lesson['activities'] = teach + recall + comp + cards
        # Test practice: one extra stop per chapter with the styles of question school papers use. Lessons stay about learning.
        exam, hi = [], pack.get('language') == 'hi'
        for lesson in c['lessons']:
            ex = (deep.get(lesson['id'].split('-l')[-1]) or {}).get('extras') or {}
            base = lesson['id']
            cs = ex.get('case')
            if cs:
                exam += [{'type': 'mcq', 'id': f'{base}-x{j}', 'difficulty': 3, 'tags': ['exam', 'case'], 'context': cs['passage'], 'prompt': q['prompt'], 'options': q['options'], 'answer': q['answer'],
                          'why': {o: q['why'][i] for i, o in enumerate(q['options']) if i != q['answer'] and i < len(q.get('why', []))}, 'explanation': (q['why'][q['answer']] if q['answer'] < len(q.get('why', [])) else '') or 'Read the case again and use the idea from the lesson.'} for j, q in enumerate(cs['questions'], 1) if not is_meta(q.get('prompt'))]
            exam += [{'type': 'mcq', 'id': f'{base}-r{j}', 'difficulty': 3, 'tags': ['exam', 'assertion'], 'prompt': q['prompt'], 'options': q['options'], 'answer': q['answer'], 'explanation': q.get('why') or 'Check each statement on its own first, then ask whether the reason explains the assertion.'} for j, q in enumerate(ex.get('assertion', []), 1) if not is_meta(q.get('prompt'))]
            exam += [{'type': 'explain', 'id': f'{base}-e{j}', 'difficulty': 3, 'tags': ['exam', 'written'], 'prompt': q['prompt'], 'answer': q['answer'], 'points': q['points'], 'explanation': W('exam')} for j, q in enumerate([q for q in ex.get('explain', []) if not is_meta(q.get('prompt'))][:1], 1)]
        exam = [a for a in exam if not is_meta(a.get('prompt'))]
        # A test should ask enough questions to practise with: when a chapter's own extras are thin, top it up with
        # questions the chapter already teaches, before the written cards so the test still ends with writing.
        scored = ('mcq', 'truefalse', 'fillblank')
        if sum(1 for a in exam if a['type'] in scored) < 6:
            used = {a.get('prompt', '').strip().lower() for a in exam}
            top = []
            for lesson in c['lessons']:
                if lesson['id'].endswith(('-exam', '-boss')): continue
                for a in lesson['activities']:
                    if sum(1 for x in exam + top if x['type'] in scored) >= 6: break
                    if a['type'] not in scored or is_meta(a.get('prompt')): continue
                    p = a.get('prompt', '').strip().lower()
                    if not p or p in used: continue
                    copy = {k: v for k, v in a.items() if k not in ('anchor', 'focus')}
                    copy['id'] = f"{lesson['id']}-q{len([x for x in top if x['id'].startswith(lesson['id'] + '-q')]) + 1}"
                    top.append(copy); used.add(p)
            if top:
                at = next((i for i, a in enumerate(exam) if a['type'] == 'explain'), len(exam))
                exam = exam[:at] + top + exam[at:]
        if len(exam) >= 4:
            first = c['lessons'][0]
            at = c['lessons'][0]['id'].rsplit('-l', 1)[0]
            c['lessons'] = [l for l in c['lessons'] if not l['id'].endswith('-exam')]
            scene = {k: c['boss'][k] for k in ('topicScene', 'sceneAlt', 'sceneCaption', 'sceneCredit') if k in c['boss']}
            c['lessons'].append({'id': f'{at}-exam', 'title': 'टेस्ट की तैयारी' if hi else 'Test practice', 'estimatedMinutes': 10, **scene, 'activities': exam[:18]})
for u in pack['units']:
    for c in u['chapters']:
        for lesson in c['lessons']:
            lesson['activities'] = [x for x in lesson['activities'] if x['type'] != 'explore']   # a chapter can persist between builds
            rec = EXPLORE.get(num(c), {}).get(lesson['id'].split('-l')[-1])
            if not rec or not rec.get('widget'): continue
            # after the whole teaching block: a split lesson has two concept cards and a simulation
            # between them breaks the pair (#276).
            at = max((i for i, a in enumerate(lesson['activities']) if a['type'] == 'concept'), default=-1) + 1
            lesson['activities'].insert(at, {'type': 'explore', 'id': f"{lesson['id']}-play", 'difficulty': 1, 'tags': ['explore'], 'widget': rec['widget'], 'params': rec.get('params') or {}, 'title': rec.get('title', ''), 'tasks': rec.get('tasks', []), 'takeaway': rec.get('takeaway', ''), 'explanation': rec.get('takeaway') or W('explore')})
pack['units'] = [u for u in pack['units'] if u['chapters']]
for u in pack['units']: u['chapters'].sort(key=num)
order = ['geography', 'history', 'culture', 'civics', 'economics', 'science']
pack['units'].sort(key=lambda u: order.index(u['id']) if u['id'] in order else (int(re.search(r's(\d+)$', u['id']).group(1)) if re.search(r's(\d+)$', u['id']) else 99))

# ---- content lint: mechanical problems in what the model wrote. Text is cleaned; an unfair question is dropped,
# as long as its lesson keeps at least 5 questions. Hand-written Social Science chapter 1 is left alone.
LEAK = [(re.compile(r'\b(in|from|on) the fact sheet\b', re.I), r'\1 the text'), (re.compile(r'\bthe fact sheet\b', re.I), 'the text'),
        (re.compile(r'\bfact sheet\b', re.I), 'text'),
        # A citation used as the subject of its own sentence left a verb with nothing in front of it: "Fact 1.8 says
        # visitors sit, talk..." became " says visitors sit, talk...", and 59 lines in the packs opened with a bare
        # verb. A citation followed by a lower-case word is doing the job of a subject, so it is replaced by what the
        # child is reading, with a capital only at the start of a sentence; a bare bracketed citation is still deleted.
        (re.compile(r'\bFACT\s+\d+\.\d+\s+(?=[a-z])', re.I),
         lambda m: ('The text ' if m.start() == 0 or re.search(r'[.!?]\s+$', m.string[:m.start()]) else 'the text ')),
        (re.compile(r'\s*\(?\bFACT \d+\.\d+\)?', re.I), '')]
def clean(o):
    if isinstance(o, str):
        for rx, to in LEAK: o = rx.sub(to, o)
        return o
    if isinstance(o, list): return [clean(x) for x in o]
    if isinstance(o, dict): return {k: (v if k in ('id', 'type', 'src', 'tags', 'gen') else clean(v)) for k, v in o.items()}
    return o
GRADED = lambda a: a['type'] not in ('concept', 'hook', 'passage', 'media', 'worked', 'explore', 'explain')


def _stem(text):
    return {w for w in re.findall(r'[a-z0-9]+', (text or '').lower()) if len(w) > 2}


def _same_question(a, b):
    """Cheap twin test: a demonstration and its own question in other words teaches the child to copy."""
    wa, wb = _stem(a.get('prompt')), _stem(b.get('prompt'))
    return bool(wa and wb) and len(wa & wb) / len(wa | wb) > 0.6


def separate_worked(acts):
    """No child watches two worked examples in a row.

    Two demonstrations back to back collapse the fade into "I do, I do, now you do": the hands never move,
    and the child has no attempt of their own between the easy example and the hard one. The first card
    stays where it is; the second goes in front of the first graded question after it — never in front of
    the same question in other words, which would let the child copy the answer they just watched — so
    every demonstration is followed by something the child does, and nothing that was built is thrown away.
    Measured over the 299 lessons that had the pair: placing it by shared tag instead dragged the card to
    the deep block and put it in front of its twin 30 times; this rule leaves it near the teaching (average
    step 5) and next to a near-twin 3 times.
    """
    for _ in range(4):
        pair = next((i for i in range(len(acts) - 1) if acts[i].get('type') == 'worked' and acts[i + 1].get('type') == 'worked'), None)
        if pair is None:
            return acts
        moved = acts.pop(pair + 1)
        after = [i for i, a in enumerate(acts) if GRADED(a) and i > pair + 1]   # at least one graded card must stand between the two
        pick = (next((i for i in after if not _same_question(moved, acts[i])), None)
                or (after[0] if after else len(acts)))
        acts.insert(pick, moved)
    return acts
dropped = {}
drop_log = []   # every lint-drop by card, not just a count: a card that never reaches a child must be nameable
for u in pack['units']:
    for c in u['chapters']:
        n = num(c)
        if n == 1 and KEY == 'sst6': continue
        facts_path = f'{WORK}/ch{n:02d}/facts.json'
        facts = json.load(open(facts_path)) if os.path.exists(facts_path) else None
        for lesson in c['lessons'] + [c['boss']]:
            lesson['activities'] = [clean(a) for a in lesson['activities']]
            seen = set(); keep = list(lesson['activities'])
            for a in list(keep):
                why = unfair(a)
                pr = (a.get('prompt') or '').lower()
                if not why and pr and GRADED(a) and pr in seen: why = 'repeated in this lesson'
                seen.add(pr)
                if why and (not GRADED(a) or sum(GRADED(x) for x in keep) > 5):
                    keep.remove(a); dropped[why] = dropped.get(why, 0) + 1
                    drop_log.append((why, a.get('id'), lesson.get('id')))
            lesson['activities'] = keep
            # Mathematics is learned by doing sums: where a lesson has a good set of computed problems, they lead and
            # recall questions are capped, so the lesson is mostly numbers and word problems and not definitions.
            if SUBJ.get('calc') and lesson is not c['boss']:
                comp = [a for a in keep if 'computed' in a.get('tags', [])]
                if len(comp) >= 4:
                    teach = [a for a in keep if not GRADED(a)]
                    recall = [a for a in keep if GRADED(a) and 'computed' not in a.get('tags', []) and 'deep' not in a.get('tags', [])]
                    reasoned = [a for a in keep if GRADED(a) and 'deep' in a.get('tags', [])]
                    score = lambda a: (0 if a['type'] in ('matchpairs', 'dragorder') or re.search(r'\d', a.get('prompt') or '') else 1)
                    # A maths lesson's sums are arithmetic; the lesson's own idea needs its own questions. A card tagged
                    # 'concept-practice' asks about the idea (which angle is greater, what more turning does) instead of
                    # computing a number, so it is kept ahead of the definition cards and never squeezed out by the cap:
                    # mathematics-g6-ch2-l2 taught "more turning makes a greater angle" with seven subtraction sums and
                    # no question that used the idea (defect #153). Up to four, then the cap fills with the other cards.
                    idea = sorted((a for a in recall if 'concept-practice' in (a.get('tags') or [])), key=lambda a: a.get('difficulty', 2))[:4]
                    other = [a for a in recall if 'concept-practice' not in (a.get('tags') or [])]
                    # Without idea cards this is the four the lesson kept before; idea cards buy their own room, up to six.
                    cap = 6 if idea else 4
                    recall = idea + sorted(other, key=score)[:max(2, cap - len(idea))]
                    # I do, we do, you do: the first easy problem becomes a worked example (watched, step by step) and a hard
                    # one becomes a second; each is drawn with fresh numbers every time, so the practice that follows is not a repeat.
                    def worked(src, n):
                        ans = (src.get('answers') or [src['options'][src['answer']] if src.get('options') else ''])[0]
                        return {'type': 'worked', 'id': f"{lesson['id']}-w{n}", 'difficulty': src.get('difficulty', 1), 'tags': ['worked'], 'prompt': src['prompt'],
                                'steps': src['steps'], 'modelSpec': src.get('modelSpec'), 'result': ans, 'gen': src['gen'], 'explanation': 'Watch how it is solved.',
                                'f': src.get('f', []), 'derived': src.get('derived', [])}
                    stepped = [a for a in comp if a.get('steps')]
                    w1 = next((a for a in stepped if a.get('difficulty', 2) == 1), None) or (stepped[0] if stepped else None)
                    w2 = next((a for a in reversed(stepped) if a.get('difficulty', 2) == 3 and a is not w1), None)
                    comp = [a for a in comp if a is not w1 and a is not w2]
                    rest = sorted(recall + comp, key=lambda a: a.get('difficulty', 2)) + reasoned   # easy first, stable
                    if w2:
                        at = next((i for i, a in enumerate(rest) if a.get('difficulty', 2) >= 3), len(rest))
                        rest.insert(at, worked(w2, 2))
                    if w1:
                        at = max((i for i, a in enumerate(teach) if a['type'] == 'concept'), default=-1) + 1
                        teach.insert(at, worked(w1, 1))
                    dropped['recall questions trimmed for problems'] = dropped.get('recall questions trimmed for problems', 0) + len(keep) - len([x for x in teach if x['type'] != 'worked']) - len([x for x in rest if x['type'] != 'worked'])
                    lesson['activities'] = keep = teach + rest
            # I do, we do, you do belongs to every subject, not only maths: a worked example that arrives after the
            # questions has already made the child struggle blind. Move the first worked card in front of the first
            # graded question. This is the fix that survived a publish; editing pack.json directly does not, because
            # this script rebuilds every pack from the chapter sources.
            if lesson is not c['boss']:
                wi = next((i for i, a in enumerate(lesson['activities']) if a.get('type') == 'worked'), -1)
                qi = next((i for i, a in enumerate(lesson['activities']) if GRADED(a)), -1)
                if wi > qi >= 0:
                    worked_card = lesson['activities'].pop(wi)
                    qi = next((i for i, a in enumerate(lesson['activities']) if GRADED(a)), -1)
                    lesson['activities'].insert(qi, worked_card)
                # ...and the second demonstration is never glued to the first: the fade is watch, do, watch harder, do.
                lesson['activities'] = keep = separate_worked(lesson['activities'])
            key = lesson['id'].split('-l')[-1]
            if lesson is not c['boss'] and facts and not any(a['type'] == 'concept' for a in keep):
                fl = next((l['facts'] for l in facts['lessons'] if l['id'] == 'l' + key), None)
                if fl:
                    hi = pack.get('language') == 'hi'
                    # The hook and the passage open the lesson; an opening concept rebuilt from facts belongs
                    # after them, not in front. Inserting it at 0 pushed the hook behind the concept, and then
                    # behind the checkpoint and the sim this same build inserts after the last concept, so 20
                    # lessons told a child "Now read on to find out" after the reading (#386).
                    at = 0
                    while at < len(lesson['activities']) and lesson['activities'][at].get('type') in ('hook', 'passage'):
                        at += 1
                    lesson['activities'].insert(at, {'type': 'concept', 'id': lesson['id'] + '-a0', 'difficulty': 1, 'tags': ['intro'], 'title': lesson['title'],
                        'body': '\n\n'.join(f['say'] for f in fl[:3]), 'keyPoints': [f['say'] for f in fl[3:5]],
                        'explanation': 'अब कुछ सवाल करते हैं।' if hi else 'Now try some questions.',
                        'src': [{'ch': n, 'p': f['p']} for f in fl[:5]]})
                    dropped['opening card rebuilt'] = dropped.get('opening card rebuilt', 0) + 1
            # The checkpoint card is built in the post-pass below (refresh_checkpoints), not here: chapter 1 of
            # class6-sst is hand-assembled and skipped by this loop, and it kept a checkpoint that asked about
            # clocks and revealed India's latitude range. A pack-level pass reaches every lesson in the book.
if dropped:
    print('lint:', dropped)
    for why, aid, lid in drop_log: print(f'lint dropped: {aid} in {lid} — {why}')
if trim_log:
    # Name them, but keep the build log readable: the full list goes to a file, the log gets the count and eight.
    # Each entry carries the card's value and the reasons, so a cut can be read rather than trusted (#261).
    _tf = f"{ROOT}/work/qa/recall-trimmed-{SUBJ['pack']}.json"
    json.dump([{'lesson': l, 'card': c, 'type': t, 'value': v, 'because': b} for l, c, t, v, b in trim_log], open(_tf, 'w'), indent=1, ensure_ascii=False)
    _ids = ', '.join(f'{c} in {l}' for l, c, t, v, b in trim_log[:8])
    if len(trim_log) > 8: _ids += f' … (+{len(trim_log) - 8} more)'
    _n = sum(1 for x in trim_log if x[2] == 'truefalse')
    _weak = sum(1 for x in trim_log if x[3] <= 1.0)
    print(f'recall cap trimmed {len(trim_log)} written cards ({_n} true/false, {_weak} valued at 1.0 or less) ({_tf}): {_ids}')

# a chapter cannot cite a page past its own end (answer-key pages at the back of a PDF have no printed number)
if KEY != 'sst6':
    firsts = sorted(c['firstPage'] for c in index.values())
    for u in pack['units']:
        for c in u['chapters']:
            start = index[num(c)]['firstPage']; later = [f for f in firsts if f > start]
            if later:
                for lesson in c['lessons'] + [c['boss']]:
                    for a in lesson['activities']:
                        for x in a.get('src', []):
                            if x.get('p', 0) >= later[0]: x['p'] = later[0] - 1

# A child who skimmed the page should be caught at the teaching, not at the test. Straight after the last
# concept card comes a checkpoint: the lesson's own opening question, answered in the child's words, with the
# paragraph of the page that actually answers it revealed as the good answer and its points to tick off.
# This is a pack-level pass, not a per-chapter one: class6-sst chapter 1 is hand-assembled and skipped by the
# loop above, and it shipped a checkpoint that asked why clocks differ and revealed India's latitude range,
# an answer to a different question (#266). Every checkpoint in every pack is ours (id ends -chk), so
# rebuilding them all is idempotent and no hand-written card can be clobbered.
GRADE = int(str(SUBJ.get('grade', '6')).split('.')[0] or 6)


def refresh_checkpoints(pack):
    counts = {'kept': 0, 'rebuilt': 0, 'added': 0, 'none': 0}
    for u in pack['units']:
        for c in u['chapters']:
            for lesson in c['lessons']:
                if lesson.get('id', '').endswith('-exam'):
                    continue
                acts = lesson['activities']
                last_concept = max((i for i, a in enumerate(acts) if a.get('type') == 'concept'), default=-1)
                if last_concept < 0:
                    continue
                cps = [(i, a) for i, a in enumerate(acts) if 'checkpoint' in (a.get('tags') or [])]
                cpi = cps[0][0] if cps else -1
                hook = next((a for a in acts if a.get('type') == 'hook' and a.get('prompt')), None)
                later = []
                for x in acts[(cpi + 1) if cpi >= 0 else (last_concept + 1):]:
                    if x.get('type') not in ('fillblank', 'mcq', 'truefalse', 'matchpairs', 'dragorder', 'short'):
                        continue
                    for k in ('answer', 'answers', 'correct'):
                        v = x.get(k)
                        for y in (v if isinstance(v, (list, tuple)) else [v]):
                            if isinstance(y, str) and len(y) >= 12:
                                later.append(y)
                pick = choose(acts, hook.get('prompt') if hook else None, W('say_back'), later)
                if not pick:
                    counts['none'] += 1
                    continue
                if (cpi >= 0 and cps[0][1].get('prompt') == pick['prompt'] and cps[0][1].get('answer') == pick['answer']
                        and cps[0][1].get('points') == pick['points']):
                    counts['kept'] += 1
                    continue
                # The kicker already says 'in your own words', so the question is the hook's own question,
                # not that phrase stacked twice.
                card = {'type': 'explain', 'id': f"{lesson['id']}-chk", 'difficulty': 1, 'tags': ['checkpoint'],
                        'kicker': W('say_aloud') if GRADE <= 3 else None,
                        'prompt': pick['prompt'], 'answer': pick['answer'], 'explanation': W('check_note'),
                        'hint': W('write_first'), 'points': pick['points']}
                if GRADE <= 3: card['spoken'] = True
                card = {k: v for k, v in card.items() if v is not None}
                if cpi >= 0:
                    acts[cpi] = card
                    for _, old in cps[1:]: acts.remove(old)
                    counts['rebuilt'] += 1
                else:
                    acts.insert(last_concept + 1, card)
                    counts['added'] += 1
    return counts


# every book but the first needs its own ids: progress is stored by lesson id, and "ch1-l1" exists in every book
if KEY != 'sst6':
    for u in pack['units']:
        for c in u['chapters']:
            for lesson in c['lessons'] + [c['boss']]:
                if not lesson['id'].startswith(KEY + '-'):
                    lesson['id'] = f"{KEY}-{lesson['id']}"
                    for a in lesson['activities']: a['id'] = f"{KEY}-{a['id']}"

# Honest time labels: a passage takes a couple of minutes, a worked example about a minute, a question about half a minute.
COST = {'passage': 2.0, 'worked': 1.0, 'concept': 0.8, 'hook': 0.2, 'explore': 1.5, 'explain': 2.5}
for u in pack['units']:
    for c in u['chapters']:
        for lesson in c['lessons'] + [c['boss']]:
            lesson['estimatedMinutes'] = max(3, round(sum(COST.get(a['type'], 0.5) for a in lesson['activities'])))

# Structural safety net: an activity the validator rejects (a matching question with repeated answers, a card
# with no body) is dropped here rather than shipped, so one bad question never breaks a chapter.
import subprocess
def write(): json.dump(pack, open(P + 'pack.json', 'w'), indent=1, ensure_ascii=False)
import plain   # plain-English rewrites and removal of questions confirmed broken: work/plain, made by tools/plain.py
print('plain English:', *plain.apply(SUBJ['pack'], pack))
import funfacts; print('lessons with fun facts:', funfacts.apply(SUBJ['pack'], pack))

# ...and once more at the end: the plain-English pass and the fun-fact pass both remove cards, and a removal can
# leave two demonstrations touching again (mathematics-g6 ch6 l2: a dropped mcq was the only card between them).
for u in pack['units']:
    for c in u['chapters']:
        for lesson in c['lessons'] + [c['boss']]:
            lesson['activities'] = separate_worked(lesson['activities'])
# Checkpoints last, so the revealed paragraph is copied AFTER the plain-English rewrite: a checkpoint built
# earlier kept the pre-rewrite wording and stopped matching the page it quotes.
print('checkpoints:', refresh_checkpoints(pack))

# The hook asks the question the teaching answers, so it is the first thing a child meets. The opening concept
# above is now placed after it, but any card a later pass inserts in front of the teaching would bury it again.
# Normalise once, before the shuffle: no lesson ships its hook after the reading it introduces (#386).
for u in pack['units']:
    for c in u['chapters']:
        for lesson in c['lessons'] + [c['boss']]:
            acts = lesson.get('activities') or []
            hi = next((i for i, a in enumerate(acts) if a.get('type') == 'hook'), -1)
            if hi > 0:
                lesson['activities'] = [acts[hi]] + acts[:hi] + acts[hi + 1:]
                # In three lessons the hook had been the only thing between two worked examples; moving it
                # to the front made them touch, so the no-two-demonstrations rule runs again now that the
                # real order is known (mathematics-g5 ch9-l2, g7 ch8-l3, g8 ch8-l4).
                lesson['activities'] = separate_worked(lesson['activities'])

# The right answer was the first option in nearly three quarters of multiple-choice cards, so a child could score
# without reading. Shuffle the options per activity id (stable across rebuilds) and move the answer index with them.
# This must run AFTER plain.apply: a plain rewrite replaces a card's options in their original order and leaves the
# answer slot alone, so shuffling first made the stored index point at a different, often wrong, option.
# The `why` map is keyed by option text, so it needs no change.
import random as _random
for u in pack['units']:
    for c in u['chapters']:
        canon = (KEY == 'sst6' and num(c) < 2)  # chapter 1 is preserved from pack.json, so sort before shuffling to stay idempotent
        for lesson in c['lessons'] + [c['boss']]:
            for a in lesson['activities']:
                if a['type'] != 'mcq': continue
                o = a.get('options') or []
                if not isinstance(a.get('answer'), int) or not 0 <= a['answer'] < len(o) or len(o) < 2: continue
                right = o[a['answer']]
                if canon: o = sorted(o)
                order = list(range(len(o)))
                _random.Random(f"{a['id']}|{len(o)}").shuffle(order)
                a['options'] = [o[i] for i in order]
                a['answer'] = a['options'].index(right)
# Every question learns which card taught it and which line of it the question tests, so a second miss is met with that
# one line and then a different question about the same idea (tools/concepts.py). Links are recomputed on every build.
import concepts; print('concept links:', concepts.apply(pack, WORK))
write()
for _ in range(3):
    out = subprocess.run(['node', f'{ROOT}/tools/validate-pack.mjs', P + 'pack.json'], capture_output=True, text=True).stdout
    bad = set(re.findall(r'^\s+x .*> ([\w-]+): ', out, re.M))
    if not bad: break
    print('dropping invalid activities:', sorted(bad))
    for u in pack['units']:
        for c in u['chapters']:
            for l in c['lessons'] + [c['boss']]: l['activities'] = [a for a in l['activities'] if a['id'] not in bad]
    write()
json.dump(gloss, open(P + 'glossary.json', 'w'), indent=1, ensure_ascii=False)
# make the app list the pack
idx_path = f'{ROOT}/public/content/index.json'
idx = json.load(open(idx_path))
entry = {'id': pack['id'], 'title': pack['title'], 'subject': pack['subject'], 'grade': pack.get('grade', '6'), 'language': pack.get('language', 'en'),
         'description': f"{pack['subject']}: {sum(len(u['chapters']) for u in pack['units'])} chapters so far."}
if any(x['id'] == pack['id'] for x in idx['packs']): idx['packs'] = [entry if x['id'] == pack['id'] else x for x in idx['packs']]
else: idx['packs'].append(entry)  # new books go after the ones already there, so the first book stays the default
json.dump(idx, open(idx_path, 'w'), indent=2, ensure_ascii=False)
print('chapters:', [(u['id'], [num(c) for c in u['chapters']]) for u in pack['units']], 'glossary', len(gloss['terms']))
