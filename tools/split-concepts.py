#!/usr/bin/env python3
"""Split the worst concept cards into one-idea cards (#276).

A concept card is Hooty's Remember page for a lesson. The summariser that writes them
turns a section's fact list into one paragraph, so 141 cards in the live packs carry a
single 10-12 sentence wall in one speech bubble: eleven sentences and six ideas on one
card, and a child has nothing to hold (defect #276, measured 6 Dec).

This tool fixes the class in three deliberate moves, none of which invents a fact:

  split     a card that carries two or more ideas becomes two or three cards. The body
            is cut at a sentence that starts the next idea, every sentence is kept
            verbatim, and each new card gets the key points and explanation that belong
            to its own half.
  paragraph one idea told as a long list (a family's jobs, vowel words, a village
            council) stays one card but its body is broken into 2-4 sentence paragraphs.
            `concept.js` shows one paragraph per step, so the wall becomes a conversation.
  drop      a concept card that recites the textbook's own classroom instructions (who
            sits in group B, make a chart) loses those sentences: they teach nothing a
            question can ask. Only used where the lesson's questions carry their own
            context, and recorded in the recipe.

The body is taken from the pack the child reads now, not from the older source text,
because for the seven packs in `tools/plain.py` the pack body is the accepted plain-English
rewrite. Baking that text into the chapter source keeps the simpler wording; the plain
store simply has no entry for the new text and leaves it alone.

Usage:
  python3 tools/split-concepts.py --list 10   # every concept card with 10+ sentences
  python3 tools/split-concepts.py --apply     # write the recipes into chapter sources
  python3 tools/split-concepts.py --check     # recipes applied? 12+ cards left?
"""

import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PACKS = os.path.join(ROOT, 'public', 'content', 'packs')
WORK = os.path.join(ROOT, 'work')

ABBR = re.compile(r'\b(?:Mr|Mrs|Ms|Dr|St|Prof|No|vs|etc|e\.g|i\.e)\.$')


def sentences(text):
    """Sentence split that does not cut after Mr/Mrs/Dr and handles the Devanagari danda."""
    text = re.sub(r'\s+', ' ', text or '').strip()
    if not text:
        return []
    parts = re.split(r'(?<=[.!?।])\s+', text)
    out = []
    for p in parts:
        if out and ABBR.search(out[-1]):
            out[-1] += ' ' + p
        else:
            out.append(p)
    return [p for p in out if p.strip()]


def normal(t):
    return ' '.join(str(t or '').split())


def card_index(pack, act_id):
    path = os.path.join(PACKS, pack, 'pack.json')
    d = json.load(open(path, encoding='utf-8'))
    for u in d.get('units', []):
        for c in u.get('chapters', []):
            for lesson in c.get('lessons', []) + ([c['boss']] if c.get('boss') else []):
                for a in lesson.get('activities', []):
                    if a.get('type') != 'concept':
                        continue
                    if a.get('id') == act_id or str(a.get('id', '')).endswith('-' + act_id):
                        return a
    return None


# ---------------------------------------------------------------------------------------
# Recipes. `at` is the exact first sentence of the next idea; it must appear once in the
# shipped body. `kp` indexes the card's shipped keyPoints. `drop` lists sentences that are
# classroom instructions, not knowledge, and are removed (english-g4 only).
# `paragraph_after` keeps one card and only inserts blank lines after the named sentences.
RECIPES = [
    dict(pack='social-science-g10', work='social-science-g10', ch='ch03', file='2', id='ch3-l2-a1',
         parts=[
             dict(at=None, title='Growth Raises Water Needs', kp=[0, 1],
                  exp='Factories and cities raise the need for water and energy, and heavy groundwater use lowers water levels.'),
             dict(at='Conservation means using water carefully.', title='Using Water Carefully', kp=[2, 3, 4],
                  exp='Growth can harm water, so conservation and smart management matter.'),
         ]),
    dict(pack='class6-science', work='science', ch='ch01', file='6', id='ch1-l6-a1',
         parts=[
             dict(at=None, title='Curiosity and Teamwork', kp=[0, 1, 2],
                  exp='Curiosity, careful watching and working together are how science gets done.'),
             dict(at='Science helps us find solutions and solve big problems.', title='Why Science Matters', kp=[3],
                  exp='Science helps us solve big problems, explore the universe and enjoy the journey.'),
         ]),
    dict(pack='class6-science', work='science', ch='ch02', file='4', id='ch2-l4-a1',
         parts=[
             dict(at=None, title='Animals Move in Different Ways', kp=[0, 1],
                  exp='Animals move in many ways, using different body parts.'),
             dict(at='Grouping animals helps us understand their variety.', title='A Variety of Life', kp=[2],
                  exp='Animals live in different places, and that variety of life is worth protecting.'),
         ]),
    dict(pack='class6-science', work='science', ch='ch04', file='1', id='ch4-l1-a1',
         parts=[
             dict(at=None, title='Magnets Old and New', kp=[0, 1],
                  exp='A compass, lodestones and magnets made from iron all use the same force.'),
             dict(at='Magnets can have many shapes.', title='What Magnets Attract', kp=[2],
                  exp='A magnet pulls some materials, and those that stick to it are magnetic materials.'),
         ]),
    dict(pack='class6-science', work='science', ch='ch07', file='6', id='ch7-l6-a1',
         parts=[
             dict(at=None, title='Measuring Water Temperature', kp=[0],
                  exp='Hold the thermometer straight up. Read it after the liquid column stops rising.'),
             dict(at='A room thermometer gives a rough idea of room temperature.', title='Air Temperature Around You', kp=[1, 2],
                  exp="Weather reports give the day's highest and lowest air temperatures, and they change with the seasons."),
         ]),
    dict(pack='class6-sst', work='sst6', ch='ch02', file='3', id='ch2-l3-a1',
         parts=[
             dict(at=None, title='Rain and Cyclones', kp=[0, 1],
                  exp='Clouds bring rain, and the monsoon can also bring cyclones that damage the coast.'),
             dict(at='Earthquakes or volcanoes cause tsunamis.', title='Tsunamis and Disaster Management', kp=[2],
                  exp='A tsunami is a huge wave caused by an earthquake or volcano, and disaster management helps people afterwards.'),
         ]),
    dict(pack='class6-sst', work='sst6', ch='ch05', file='6', id='ch5-l6-a1',
         parts=[
             dict(at=None, title="Xuanzang's Journey to India", kp=[0],
                  exp='Xuanzang travelled to India for 17 years, met scholars and carried Buddhist texts home.'),
             dict(at='Tianzhu came from Sindhu.', title='How India Got Its Names', kp=[1, 2],
                  exp='Tianzhu came from Sindhu, and Hindustān first appeared in a Persian inscription.'),
         ]),
    dict(pack='class6-sst', work='sst6', ch='ch07', file='3', id='ch7-l3-a1',
         parts=[
             dict(at=None, title='Ideas from the Upanishads', kp=[0, 1],
                  exp='The Upanishads taught rebirth, karma, Brahman and Ātman, and that everything is connected.'),
             dict(at='Some schools grew from the Vedas.', title='From the Vedas to Yoga', kp=[2],
                  exp='Schools that grew from the Vedas became the base of Hinduism, and Yoga developed ways to know brahman.'),
         ]),
    dict(pack='class6-sst', work='sst6', ch='ch09', file='3', id='ch9-l3-a1',
         paragraph_after=['He also helps with housework.',
                          'When she is busy, his father helps clean the house.',
                          'He also does social work (helps people) in the colony.']),
    dict(pack='class6-sst', work='sst6', ch='ch11', file='1', id='ch11-l1-a1',
         paragraph_after=["About two-thirds of India's people live in rural areas.",
                          'It brings government closer to villages.',
                          'They can help development (making life better) grow.']),
    dict(pack='class6-sst', work='sst6', ch='ch12', file='3', id='ch12-l3-a1',
         parts=[
             dict(at=None, title='How urban local bodies help your area', kp=[0, 1],
                  exp='Urban local bodies look after infrastructure, collect taxes and plan how the area grows.'),
             dict(at='Citizens must do their duties.', title='What Citizens Must Do', kp=[2],
                  exp='Citizens help by separating waste, following rules and reporting problems like leaking pipes.'),
         ]),
    dict(pack='english-g4', work='english-g4', ch='ch11', file='6', id='ch11-l6-a1',
         parts=[
             dict(at=None, title='Body-part Names', kp=[0],
                  exp='A table has legs, a clock has hands and a bottle has a neck: body-part names describe objects.'),
             dict(at='Conjunctions join words, phrases or sentences.', title='Conjunctions Join Ideas', kp=[1],
                  exp='Conjunctions join ideas: AND adds, OR offers a choice, BUT shows contrast and BECAUSE gives a reason.'),
         ],
         drop=['The speaking activity has groups A and B.',
               'A child from group B completes the sentence.',
               'The writing activity uses a dictionary.',
               'Children make colourful charts.']),
    dict(pack='english-g7', work='english-g7', ch='ch02', file='6', id='ch2-l6-a1',
         parts=[
             dict(at=None, title="Mary's Unkind Visit", kp=[0],
                  exp='Mary says unkind and untrue things, then gives the wrong farewell when the guests leave.'),
             dict(at='Suffixes are word endings added to root words.', title='Suffixes, Say and Tell, Intonation', kp=[1, 2],
                  exp='A suffix ends a root word, say focuses on the message, tell on the receiver, and intonation is the rise and fall of pitch.'),
         ]),
    dict(pack='hindi-g1', work='hindi-g1', ch='ch19', file='4', id='ch19-l4-a1',
         paragraph_after=['इमली खट्टी और ईख मीठी होती है।',
                          'ॠ संस्कृत में मिलता है।',
                          'औषधि रोग का इलाज करती है।']),
    dict(pack='mathematics-g6', work='mathematics-g6', ch='ch07', file='6', id='ch7-l6-a1',
         parts=[
             dict(at=None, title='A Helpful Fraction Plan', kp=[0, 1],
                  exp='These steps help you compare, add and subtract fractions.'),
             dict(at='In Sanskrit, a fraction was called bhinna.', title='Where the Word Fraction Comes From', kp=[2],
                  exp='Bhinna meant broken, and bhaga and ansha meant a part or piece.'),
         ]),
    dict(pack='social-science-g9', work='social-science-g9', ch='ch14', file='4', id='ch14-l4-a1',
         parts=[
             dict(at=None, title='Fixed Deposits', kp=[0],
                  exp='A fixed deposit keeps your money for a fixed period at an interest rate that does not change.'),
             dict(at='Bonds let you lend to governments or companies.', title='Bonds and Shares', kp=[1, 2],
                  exp='Bonds lend your money for regular interest, while shares make you part-owner and can rise or fall.'),
             dict(at='Mutual funds collect money from many investors.', title='Mutual Funds Spread the Risk', kp=[3],
                  exp='A mutual fund puts money in different assets, so one fall does not sink everything.'),
         ]),
    # -- class6-sst, the 10-11 sentence band (#276, pass 3): every lesson in the book that
    #    still held one 10-11 sentence wall. Split at the sentence that starts the next idea;
    #    a single idea told as a list is paragraphed instead so the tap-through reads as steps.
    dict(pack='class6-sst', work='sst6', ch='ch04', file='6', id='ch4-l6-a1',
         parts=[
             dict(at=None, title='Farming and Settled Life', kp=[0, 1],
                  exp='People settled down, grew cereals and kept animals, and more food helped communities grow.'),
             dict(at='Chieftains were in charge of community well-being, meaning health and happiness.', title='Village Life and Trade', kp=[2],
                  exp='Chieftains led the community, land was worked together, and villages traded goods and made new inventions.'),
         ]),
    dict(pack='class6-sst', work='sst6', ch='ch05', file='1', id='ch5-l1-a1',
         parts=[
             dict(at=None, title='Many Names, Changing Borders', kp=[0],
                  exp='Long ago India had many names and borders that kept changing.'),
             dict(at="We learn about India's past from old texts.", title="How We Learn About India's Past", kp=[1, 2],
                  exp="Old texts, travellers' accounts, pilgrims' accounts and inscriptions tell us about India's past, and the Rig Veda is the oldest text."),
         ]),
    dict(pack='class6-sst', work='sst6', ch='ch06', file='4', id='ch6-l4-a1',
         parts=[
             dict(at=None, title='Bathing Areas and Drains', kp=[0, 1],
                  exp='Harappans cared about cleanliness: bathing areas joined drains under the streets that carried waste water away.'),
             dict(at='Mohenjo-daro had hundreds of wells made of bricks.', title='Wells and Reservoirs', kp=[2, 3],
                  exp='Mohenjo-daro had hundreds of brick wells, and Dholavira had at least six large reservoirs joined by underground drains.'),
         ]),
    dict(pack='class6-sst', work='sst6', ch='ch06', file='5', id='ch6-l5-a1',
         parts=[
             dict(at=None, title='Farming and Food', kp=[0, 1],
                  exp='River soil was richer, and Harappans grew crops, kept animals and fished.'),
             dict(at='They made ploughs.', title='Tools, Crafts and Trade', kp=[2],
                  exp='Harappans made ploughs and worked with copper and bronze, and traders travelled by land, river and sea from places like Lothal.'),
         ]),
    dict(pack='class6-sst', work='sst6', ch='ch06', file='6', id='ch6-l6-a1',
         paragraph_after=['They made games and toys for adults and children.',
                          'But it still broke down.',
                          'People left the cities one by one.']),
    dict(pack='class6-sst', work='sst6', ch='ch07', file='1', id='ch7-l1-a1',
         parts=[
             dict(at=None, title='Roots and Schools of Thought', kp=[0, 1],
                  exp='Indian culture goes back thousands of years, and schools of thought are groups of thinkers who share ideas.'),
             dict(at='The four Vedas are the Rig Veda, Yajur Veda, Sama Veda and Atharva Veda.', title='The Four Vedas', kp=[2],
                  exp='The four Vedas hold thousands of hymns that people learned by heart and passed on with very few changes.'),
         ]),
    dict(pack='class6-sst', work='sst6', ch='ch07', file='4', id='ch7-l4-a1',
         paragraph_after=['It did not accept Vedic authority.',
                          'He left the palace.']),
    dict(pack='class6-sst', work='sst6', ch='ch09', file='2', id='ch9-l2-a1',
         parts=[
             dict(at=None, title='Why Families Grow Close', kp=[0],
                  exp='Love, care, cooperation and interdependence bring families close.'),
             dict(at='Parents must raise happy, responsible children.', title='Duties and Traditions', kp=[1, 2],
                  exp='Children learn duties by doing them, families pass on traditions and values, and members share what they have.'),
         ]),
    dict(pack='class6-sst', work='sst6', ch='ch09', file='5', id='ch9-l5-a1',
         parts=[
             dict(at=None, title='Halma: Serving Mother Earth', kp=[0, 1],
                  exp='In the Halma tradition the Bhils dug trenches to save rainwater without pay, as their duty to the community and the environment.'),
             dict(at='Kamal Parmar taught children every evening.', title='Kamal Parmar Helps Children', kp=[2],
                  exp='Kamal Parmar taught children every evening and gave them dinner, and older students later helped as volunteers.'),
         ]),
    dict(pack='class6-sst', work='sst6', ch='ch10', file='1', id='ch10-l1-a1',
         parts=[
             dict(at=None, title='Why Communities Need Rules', kp=[0],
                  exp='Living together can cause arguments, so communities need rules for society to work.'),
             dict(at='Governance means making decisions and organising society.', title='Governance and Government', kp=[1],
                  exp='Governance means making decisions, organising society and making sure rules are followed, and a government makes those rules.'),
             dict(at='Laws are very important rules.', title='Laws and Citizens', kp=[2],
                  exp='Laws are very important rules, and citizens can have a say about rules and laws that change.'),
         ]),
    dict(pack='class6-sst', work='sst6', ch='ch10', file='4', id='ch10-l4-a1',
         paragraph_after=['The Central Government can help with huge floods.',
                          'Nominal means head in name only.']),
    dict(pack='class6-sst', work='sst6', ch='ch12', file='2', id='ch12-l2-a1',
         parts=[
             dict(at=None, title='Decentralised Local Government', kp=[0, 1],
                  exp='Urban local bodies are decentralised, so decisions are made near local people who have a direct say.'),
             dict(at='Cities and towns are divided into smaller areas.', title='Wards and Ward Committees', kp=[2, 3],
                  exp='Cities and towns are divided into wards, where committees plan activities and report problems to the authorities.'),
         ]),
    dict(pack='class6-sst', work='sst6', ch='ch12', file='5', id='ch12-l5-a1',
         paragraph_after=['It is called a Mahanagar Nigam.',
                          'Small towns and cities have a Nagar Panchayat.']),
    dict(pack='class6-sst', work='sst6', ch='ch12', file='6', id='ch12-l6-a1',
         paragraph_after=['They may not know their neighbours.',
                          'They checked for people stuck inside.']),
    dict(pack='class6-sst', work='sst6', ch='ch13', file='1', id='ch13-l1-a1',
         paragraph_after=['Geeta Aunty is a pilot in the Indian Air Force.',
                          "Anu's parents sell uniforms and ready-made clothes.",
                          'Rohan is a software engineer.']),
    dict(pack='class6-sst', work='sst6', ch='ch13', file='4', id='ch13-l4-a1',
         parts=[
             dict(at=None, title='Rajesh Adds ₹400 of Value', kp=[0, 1],
                  exp='Rajesh buys wood for ₹600 and sells each chair for ₹1,000, so his skill, time and effort add ₹400.'),
             dict(at='Buying and selling are economic activities.', title='Economic Activities and Payment', kp=[2],
                  exp='Buying and selling are economic activities that involve payment, and payment in kind is payment that is not cash.'),
         ]),
    dict(pack='class6-sst', work='sst6', ch='ch14', file='3', id='ch14-l3-a1',
         parts=[
             dict(at=None, title='Repairs and Services', kp=[0, 1],
                  exp='The tertiary sector is the service sector, where technicians, mechanics and electricians repair and service things.'),
             dict(at='Mobile and internet services are part of this sector.', title='More Service Jobs', kp=[2],
                  exp='Mobile, internet, software, hotel and restaurant services are also tertiary activities.'),
         ]),
    dict(pack='class6-sst', work='sst6', ch='ch14', file='4', id='ch14-l4-a1',
         paragraph_after=['He also told them to be independent.',
                          'They built a factory in Anand.']),
]


def cut(body, markers):
    """Cut body at each marker sentence; every character is kept."""
    parts, rest = [], body
    for m in markers:
        if rest.count(m) != 1:
            raise SystemExit(f'marker found {rest.count(m)} times, need 1: {m!r}')
        i = rest.index(m)
        parts.append(rest[:i].strip())
        rest = rest[i:]
    parts.append(rest.strip())
    if normal(' '.join(parts)) != normal(body):
        raise SystemExit('cut changed the text; refusing to write')
    return parts


def paragraph(body, after):
    """Insert a blank line after each named sentence; text is unchanged."""
    out = body
    for m in after:
        if out.count(m) != 1:
            raise SystemExit(f'paragraph marker found {out.count(m)} times, need 1: {m!r}')
        i = out.index(m) + len(m)
        out = out[:i] + '\n\n' + out[i:].lstrip()
    if normal(out) != normal(body):
        raise SystemExit('paragraphing changed the text; refusing to write')
    return out


def apply_recipe(r):
    path = os.path.join(WORK, r['work'], r['ch'], 'ship', r['file'] + '.json')
    lesson = json.load(open(path, encoding='utf-8'))
    acts = lesson['activities']
    idx = next((i for i, a in enumerate(acts)
                if a.get('type') == 'concept'
                and (a.get('id') == r['id'] or str(a.get('id', '')).endswith('-' + r['id']))), None)
    if idx is None:
        return f"SKIP {r['pack']} {r['id']}: source card not found"

    base = card_index(r['pack'], r['id'])
    if base is None:
        return f"SKIP {r['pack']} {r['id']}: not in the pack (rebuild first)"

    # Re-running after a split: the new second card proves the recipe landed. Only repair the
    # first card's id, which must stay in source form so assemble-pack prefixes it exactly once.
    if any(a.get('id') in (r['id'] + 'b', r['id'] + 'c') for a in acts):
        changed = False
        for a in acts:
            if a.get('type') == 'concept' and (a.get('id') == r['id'] or str(a.get('id', '')).endswith('-' + r['id'])):
                if a.get('id') != r['id']:
                    a['id'] = r['id']
                    changed = True
        if changed:
            save(path, lesson)
            return f"FIXID {r['pack']} {r['id']}: source id restored"
        return f"SKIP {r['pack']} {r['id']}: already split"

    body = base.get('body') or ''
    kps = base.get('keyPoints') or []

    if 'paragraph_after' in r:
        want = paragraph(body, r['paragraph_after'])
        if '\n\n' in body:
            return f"SKIP {r['pack']} {r['id']}: body already paragraphed"
        acts[idx]['body'] = want
        acts[idx]['title'] = base.get('title') or acts[idx].get('title')
        acts[idx]['keyPoints'] = kps
        acts[idx]['explanation'] = base.get('explanation') or acts[idx].get('explanation')
        save(path, lesson)
        return f"PARA {r['pack']} {r['id']}: {len(sentences(body))} sentences -> {len(want.split(chr(10)+chr(10)))} paragraphs"

    markers = [p['at'] for p in r['parts'][1:]]
    pieces = cut(body, markers)

    # the recipe's drop list applies to the final piece before it is assigned
    if r.get('drop'):
        dropped = []
        for piece in r['drop']:
            if body.count(piece) != 1:
                raise SystemExit(f'drop sentence not found once: {piece!r}')
            dropped.append(piece)
        # remove them from the body before cutting, then re-assert
        body2 = body
        for piece in dropped:
            i = body2.index(piece)
            body2 = (body2[:i] + body2[i + len(piece):]).strip()
            body2 = re.sub(r'\s{2,}', ' ', body2)
        pieces = cut(body2, markers)

    new_cards = []
    for n, (p, piece) in enumerate(zip(r['parts'], pieces)):
        card = dict(base)
        card['id'] = r['id'] if n == 0 else r['id'] + ('b' if n == 1 else 'c')
        card['title'] = p['title']
        card['body'] = piece
        card['keyPoints'] = [kps[i] for i in p['kp']]
        card['explanation'] = p['exp']
        if n > 0:
            card['id'] = r['id'] + ('b' if n == 1 else 'c')
            card.pop('image', None)
            card.pop('alt', None)
        new_cards.append(card)

    # replace the old card and insert the new ones directly after it
    acts[idx:idx + 1] = new_cards
    save(path, lesson)
    return (f"SPLIT {r['pack']} {r['id']}: {len(pieces)} cards "
            f"({', '.join(str(len(sentences(p))) + 's' for p in pieces)})"
            + (f", dropped {len(r['drop'])} instruction sentences" if r.get('drop') else ''))


def save(path, lesson):
    with open(path, 'w', encoding='utf-8') as fh:
        json.dump(lesson, fh, ensure_ascii=False, indent=1)
        fh.write('\n')


def list_cards(minimum=10):
    rows = []
    for p in sorted(glob.glob(os.path.join(PACKS, '*', 'pack.json'))):
        pack = os.path.basename(os.path.dirname(p))
        d = json.load(open(p, encoding='utf-8'))
        for u in d.get('units', []):
            for c in u.get('chapters', []):
                for lesson in c.get('lessons', []) + ([c['boss']] if c.get('boss') else []):
                    for a in lesson.get('activities', []):
                        if a.get('type') != 'concept':
                            continue
                        ss = sentences(a.get('body'))
                        paras = [len(sentences(x)) for x in re.split(r'\n\s*\n', a.get('body') or '') if x.strip()]
                        if len(ss) >= minimum:
                            rows.append((len(ss), max(paras or [0]), pack, lesson['id'], a['id'], paras))
    rows.sort(reverse=True)
    print(f'concept cards with {minimum}+ sentences: {len(rows)}')
    for r in rows:
        print(f'  {r[0]:2d} sentences, longest para {r[1]:2d}  {r[2]}/{r[3]}  {r[4]} {r[5]}')
    print(f'  at 12+: {sum(1 for r in rows if r[0] >= 12)}   at 10-11: {sum(1 for r in rows if r[0] < 12)}')


def pack_lesson(pack, act_id):
    path = os.path.join(PACKS, pack, 'pack.json')
    d = json.load(open(path, encoding='utf-8'))
    for u in d.get('units', []):
        for c in u.get('chapters', []):
            for lesson in c.get('lessons', []) + ([c['boss']] if c.get('boss') else []):
                for a in lesson.get('activities', []):
                    if a.get('type') == 'concept' and (a.get('id') == act_id or str(a.get('id', '')).endswith('-' + act_id)):
                        return lesson
    return None


def check():
    bad = []
    for r in RECIPES:
        path = os.path.join(WORK, r['work'], r['ch'], 'ship', r['file'] + '.json')
        lesson = json.load(open(path, encoding='utf-8'))
        ids = {a.get('id') for a in lesson['activities']}
        if r.get('paragraph_after'):
            a = next((x for x in lesson['activities'] if x.get('id') == r['id']), None)
            if not a or '\n\n' not in (a.get('body') or ''):
                bad.append(f"{r['pack']} {r['id']}: not paragraphed")
        else:
            for suffix in ['b', 'c'][:len(r['parts']) - 1]:
                if r['id'] + suffix not in ids:
                    bad.append(f"{r['pack']} {r['id']}{suffix}: missing")
            # the cards only teach as a pair if the build keeps them together
            built = pack_lesson(r['pack'], r['id'])
            if built:
                ci = [i for i, a in enumerate(built['activities']) if a.get('type') == 'concept']
                if ci and ci != list(range(ci[0], ci[0] + len(ci))):
                    bad.append(f"{r['pack']} {built['id']}: concept cards are not adjacent in the pack")
                elif not any('checkpoint' in (a.get('tags') or []) for a in built['activities']):
                    bad.append(f"{r['pack']} {built['id']}: no checkpoint after the split")
    list_cards(10)
    if bad:
        print('\nNOT APPLIED:')
        for b in bad:
            print('  ' + b)
        return 1
    print('\nall recipes applied')
    return 0


def main():
    if '--apply' in sys.argv:
        for r in RECIPES:
            print(apply_recipe(r))
        return 0
    if '--check' in sys.argv:
        return check()
    n = 10
    if '--list' in sys.argv:
        i = sys.argv.index('--list')
        if i + 1 < len(sys.argv) and sys.argv[i + 1].isdigit():
            n = int(sys.argv[i + 1])
    list_cards(n)
    return 0


if __name__ == '__main__':
    sys.exit(main())
