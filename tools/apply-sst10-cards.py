#!/usr/bin/env python3
"""Teach pass: social-science-g10 fact coverage — hand-written cards + honest why lines.

Three lessons had three or more facts on no card, so fact-coverage.py refused to append:
ch2-l5 (Sariska / Sonchuri rules / chemical-free farming), ch2-l6 (the sacred trees and temple
animals), ch8-l6 (groundwater overuse, the 300 districts, oil imports).

Also repairs what the append pass left behind: three sentences with no full stop, one dangling
"MNCs do this", a Manchester-labels sentence on the war-industry card instead of the advertising
card, and the Reji compensation fact that question ch12-l3-a8 asks for.
"""
import json
import sys

BASE = 'work/social-science-g10/'

def load(p):
    with open(BASE + p, encoding='utf-8') as fh:
        return json.load(fh)

def save(p, d):
    with open(BASE + p, 'w', encoding='utf-8') as fh:
        json.dump(d, fh, ensure_ascii=False, indent=1)
        fh.write('\n')

def act(d):
    return {a['id']: a for a in d['activities']}

def insert_before_first_question(d, card):
    for i, a in enumerate(d['activities']):
        if a['type'] not in ('concept', 'explain', 'passage', 'explore'):
            d['activities'].insert(i, card)
            return
    d['activities'].append(card)

changed = []

# ---------------------------------------------------------------- ch2-l5
p = 'ch02/ship/5.json'
d = load(p)
card = {
    'type': 'concept',
    'id': 'ch2-l5-a10',
    'difficulty': 1,
    'tags': ['sariska', 'sonchuri', 'organic farming', 'alwar'],
    'title': 'Villagers Who Won by Their Own Rules',
    'body': ('In Sariska Tiger Reserve, villagers fought against mining using the Wildlife Protection Act. '
             'In Alwar, five villages declared 1,200 hectares of land as Bhairodev Dakav \u2018Sonchuri\u2019. '
             'The villagers of the Sonchuri made rules that do not allow hunting and protect wildlife from '
             'encroachments. Farmers and citizen\u2019s groups showed that diversified crop production without '
             'synthetic chemicals is viable.'),
    'keyPoints': [
        'In Sariska, villagers used the Wildlife Protection Act against mining.',
        'Five villages in Alwar declared 1,200 hectares as Bhairodev Dakav Sonchuri.',
        'Farmers and citizens\u2019 groups showed farming without synthetic chemicals can work.',
    ],
    'explanation': 'Communities have won real protection for forests and wildlife, and some have farmed without chemicals.',
    'src': [{'ch': 2, 'p': 16}],
}
insert_before_first_question(d, card)
a = act(d)
a['ch2-l5-a2']['why'] = {
    'A new village school': 'In Sariska the villagers used the Wildlife Protection Act against mining, not a school.',
    'A ban on tree planting': 'A ban on planting would stop the community afforestation the page says can succeed. The villagers used the Wildlife Protection Act.',
    'A ban on all farming': 'Farming bans are not what the page records. The villagers used the Wildlife Protection Act against the mining.',
}
a['ch2-l5-a4']['explanation'] = ('The rules of the Sonchuri do not allow hunting, so the wildlife is protected from '
                                  'hunting and from encroachments.')
a['ch2-l5-a9']['why'] = {
    'Illegal': 'No law made chemical-free farming illegal. The page says these farmers showed it is viable.',
    'Impossible': 'The page records the opposite: farmers and citizens\u2019 groups showed this farming is viable.',
    'Harmful': 'The page treats it as a success, not as harm. Diversified farming without synthetic chemicals is viable.',
}
save(p, d)
changed.append(p)

# ---------------------------------------------------------------- ch2-l6
p = 'ch02/ship/6.json'
d = load(p)
card = {
    'type': 'concept',
    'id': 'ch2-l6-a10',
    'difficulty': 1,
    'tags': ['sacred trees', 'mahua', 'kadamba', 'peepal', 'banyan', 'temple animals'],
    'title': 'The Trees and Animals People Hold Sacred',
    'body': ('Some societies revere one particular tree, kept from time immemorial. The Mundas and the Santhal '
             'worship the mahua tree and the kadamba tree. Tribals of Odisha and Bihar worship the tamarind and '
             'the mango tree during weddings. The peepal and the banyan are considered sacred. Around temples, '
             'macaques and langurs are fed every day and treated as devotees.'),
    'keyPoints': [
        'The Mundas and the Santhal worship mahua and kadamba.',
        'Tribals of Odisha and Bihar worship tamarind and mango at weddings.',
        'Peepal and banyan are considered sacred.',
        'Macaques and langurs around temples are fed daily and treated as devotees.',
    ],
    'explanation': 'Nature worship is not only about whole groves: particular trees and animals are held sacred too.',
    'src': [{'ch': 2, 'p': 17}],
}
insert_before_first_question(d, card)
a = act(d)
a['ch2-l6-a4']['explanation'] = 'The Mundas and the Santhal worship the mahua tree along with the kadamba tree.'
a['ch2-l6-a5']['why'] = {
    'Tamarind and mango': 'Tamarind and mango are worshipped by tribals of Odisha and Bihar at weddings. The pair called sacred is peepal and banyan.',
    'Mahua and kadamba': 'Mahua and kadamba are the trees the Mundas and the Santhal worship. The pair called sacred is peepal and banyan.',
    'Kadamba and mango': 'Kadamba belongs to the Mundas and Santhal, mango to Odisha and Bihar weddings. The pair called sacred is peepal and banyan.',
}
a['ch2-l6-a9']['why'] = {
    'They guard the temple gate': 'Nothing on the page gives them a guarding job. They are fed because they are treated as devotees.',
    'They carry offerings for priests': 'The page gives them no task as temple helpers. They are fed daily and treated as devotees.',
    'They perform tricks for visitors': 'The page is not describing a show. These monkeys are treated as devotees, which is why they are fed daily.',
}
save(p, d)
changed.append(p)

# ---------------------------------------------------------------- ch8-l6
p = 'ch08/ship/6.json'
d = load(p)
card = {
    'type': 'concept',
    'id': 'ch8-l6-a10',
    'difficulty': 1,
    'tags': ['groundwater', 'overuse', 'oil imports', 'non-renewable'],
    'title': 'What India\u2019s Resources Are Doing',
    'body': ('Nearly one-third of the country was overusing its groundwater reserves. About 300 districts '
             'reported a groundwater decline of more than four metres. India depends on importing oil because '
             'it does not have enough oil reserves of its own.'),
    'keyPoints': [
        'Nearly one-third of the country was overusing its groundwater.',
        'About 300 districts reported groundwater falling by more than four metres.',
        'India imports oil because its own reserves are not enough.',
    ],
    'explanation': 'The present level of development is already using some resources faster than nature can replace them.',
    'src': [{'ch': 8, 'p': 15}],
}
insert_before_first_question(d, card)
a = act(d)
a['ch8-l6-a3']['explanation'] = ('Nearly one-third of the country was drawing on its groundwater faster than '
                                 'it is replaced.')
a['ch8-l6-a5']['why'] = {
    'A groundwater rise over four metres': 'The report is of groundwater falling, not rising: about 300 districts saw a decline of more than four metres.',
    'A steady groundwater rise in reserves': 'The page reports a fall, not a rise. In about 300 districts groundwater declined by more than four metres.',
}
a['ch8-l6-a9']['why'] = {
    'It has more oil reserves than needed': 'India does not have enough of its own oil, which is why it imports it.',
    'Oil is renewable and never runs out': 'Oil is a non-renewable resource with a fixed stock. India imports it because its own reserves are too small.',
    'Fixed oil stocks never run out': 'A fixed stock does run out. India\u2019s own oil reserves are not enough, so it imports oil.',
}
save(p, d)
changed.append(p)

# ---------------------------------------------------------------- ch12-l3: the Reji compensation fact
p = 'ch12/ship/3.json'
d = load(p)
a = act(d)
body = a['ch12-l3-a1']['body']
old = 'Improper anaesthesia caused Reji to develop brain abnormalities and remain crippled.'
new = old + ' The National Commission directed the hospital to pay compensation.'
if old in body and 'National Commission' not in body:
    a['ch12-l3-a1']['body'] = body.replace(old, new)
    a['ch12-l3-a1']['keyPoints'].append('The National Commission directed the hospital to pay Reji compensation.')
save(p, d)
changed.append(p)

# ---------------------------------------------------------------- ch16-l6: labels belong with advertising
p = 'ch16/ship/6.json'
d = load(p)
a = act(d)
lab = 'Manchester labels used familiar gods and goddesses to gain customers\u2019 trust.'
war = a['ch16-l6-a6']
adv = a['ch16-l6-a1']
if lab in (war.get('body') or ''):
    war['body'] = war['body'].replace(' ' + lab, '').replace(lab, '').strip()
    war['keyPoints'] = [k for k in war['keyPoints'] if 'label' not in k.lower()]
if lab not in (adv.get('body') or ''):
    adv['body'] = (adv.get('body') or '').strip() + ' ' + lab
    adv.setdefault('keyPoints', []).append('Manchester labels used familiar gods and goddesses to win trust.')
save(p, d)
changed.append(p)

# ---------------------------------------------------------------- punctuation / pronoun repairs from the append pass
FIXES = {
    'ch08/ship/1.json': [('Something that helps one person may harm another person',
                          'Something that helps one person may harm another person.')],
    'ch08/ship/2.json': [('the ability to obtain more of what people need',
                          'the ability to obtain more of what people need.')],
    'ch08/ship/4.json': [('About one-third of 15\u201317-year-olds in Bihar were not attending school',
                          'About one-third of 15\u201317-year-olds in Bihar were not attending school.')],
    'ch11/ship/1.json': [('They do this so that production costs are low and their profits are higher.',
                          'MNCs spread production this way so that production costs are low and their profits are higher.')],
}
for p, pairs in FIXES.items():
    d = load(p)
    hit = False
    for a in d['activities']:
        body = a.get('body') or ''
        for old, new in pairs:
            if old in body and new not in body.replace(old, new):
                a['body'] = body.replace(old, new)
                hit = True
    if hit:
        save(p, d)
        changed.append(p)

print('changed:', len(changed))
for c in changed:
    print(' ', c)
