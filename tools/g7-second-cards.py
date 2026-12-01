#!/usr/bin/env python3
"""Insert the second concept card each social-science-g7 lesson needs (#142).

Ten lessons have three or more facts their questions test and no card teaches, so
tools/fact-coverage.py refuses to append and names them `needs a new card`. The card is written
here by hand from the page's own fact list in work/social-science-g7/chNN/facts_raw.json --
nothing invented, every sentence a fact's `say` verbatim or two of them joined.

Each card lands straight after the lesson's last concept card, so the assembler's checkpoint
(inserted after the last concept) still follows all the teaching. ch5-l6 has no concept card at
all, so its card goes first, before the questions.
"""
import json
import os

BOOK = 'work/social-science-g7'

CARDS = [
    # (chapter, lesson file, title, body, keyPoints, explanation, tags, facts used)
    ('ch05', '2.json', 'How a Small Kingdom Grows into an Empire',
     "A kingdom that wanted to become the overlord first waged war against neighbouring territories to conquer them. The kingdom with stronger military power and surplus resources became the overlord.\n\n"
     "An empire keeps an army to control its tributary states. Maintaining an army is costly, because soldiers, horses and elephants all need care.\n\n"
     "Rulers also tried to control rivers and trade routes, to get resources and tax from them. Fortified settlements were built in strategic places like the borders.",
     ['A kingdom waged war on its neighbours to conquer them.',
      'The kingdom with stronger military power and surplus resources became the overlord.',
      'Maintaining an army is costly: soldiers, horses and elephants all need care.',
      'Rulers tried to control rivers and trade routes to get resources and tax.',
      'Fortified settlements were built in strategic places like the borders.'],
     'An empire was won by force and held by cost: a stronger army than the neighbours, surplus to pay for it, and tax from rivers and trade routes.',
     ['empire', 'overlord', 'army', 'tribute', 'trade routes'], ['2.8', '2.9', '2.4', '2.7', '2.6']),

    ('ch05', '6.json', 'Aśhoka and the Mauryan Peace',
     "Aśhoka was a Maurya king and Chandragupta's grandson, who ruled from 268 to 232 BCE. He expanded the empire to cover almost all of the subcontinent, and he waged a fierce war at Kalinga, which is modern Odisha. After seeing the death at Kalinga, Aśhoka chose the path of peace.\n\n"
     "Aśhoka called himself 'Devanampiya Piyadasi', meaning Beloved of the Gods. He sent emissaries to Sri Lanka, Thailand and Central Asia, and he banned hunting and cruelty to animals. Brahmi is the mother of all regional scripts of India, and messages were carried by couriers from place to place.\n\n"
     "Two crops were grown each year, so famines were rare. But a bigger empire is harder to hold together. The Mauryas built a vast empire with a legacy that lasted centuries.",
     ['Aśhoka was Chandragupta\'s grandson and ruled from 268 to 232 BCE.',
      'After the war at Kalinga he chose the path of peace.',
      'He called himself Devanampiya Piyadasi, Beloved of the Gods.',
      'Two crops a year meant famines were rare.',
      'A bigger empire is harder to hold together.'],
     'The war at Kalinga turned Aśhoka from conquest to peace, and the Mauryan empire held together on two crops a year and couriers carrying messages.',
     ['ashoka', 'maurya', 'kalinga', 'brahmi', 'couriers'], ['6.1', '6.2', '6.3', '6.4', '6.7', '6.5', '6.8', '6.6', '6.10', '6.9', '6.11', '6.12']),

    ('ch06', '1.json', 'A Weak Border, and a New Age of Art',
     "The last Maurya emperor was killed around 185 BCE, and the empire broke up into many pieces. The north-west became weak, so outsiders could invade it. Control over border areas was important to keep a kingdom safe.\n\n"
     "Kings gained control through peaceful marriage alliances or by using force, and the new kingdoms competed with each other for territory. Along with politics, art, architecture and literature also grew.",
     ['The north-west became weak, so outsiders could invade it.',
      'Control over border areas was important to keep a kingdom safe.',
      'Along with politics, art, architecture and literature also grew.',
      'Kings gained control through marriage alliances or by using force.'],
     'A weak north-west let invaders in, so borders mattered; and the same age that broke the empire up also grew art, architecture and literature.',
     ['maurya', 'border', 'invaders', 'art', 'architecture'], ['1.5', '1.10', '1.11', '1.8']),

    ('ch08', '3.json', 'One Hill, One Tribe: Niyam Dongar',
     "Niyam Dongar hill is sacred to the Dongria Khond tribe. The tribe believes Niyam Raja provides what they need. Cutting trees on Niyam Dongar is prohibited and shows disrespect to the deity.\n\n"
     "Sikkim identified several sacred mountains, caves, lakes, rocks and hot springs, and these places were protected from all kinds of damage. The Toda community of the Nilgiris regards many mountain peaks as sacred.",
     ['Niyam Dongar hill is sacred to the Dongria Khond tribe.',
      'The Dongria Khond believe Niyam Raja provides what they need.',
      'Cutting trees on Niyam Dongar is prohibited and shows disrespect to the deity.',
      'Sikkim identified sacred mountains, caves, lakes, rocks and hot springs.'],
     'A sacred hill is protected by the people who worship there: the Dongria Khond leave Niyam Dongar\'s trees alone because the hill belongs to Niyam Raja.',
     ['sacred', 'niyam dongar', 'dongria khond', 'sikkim', 'toda'], ['3.8', '3.9', '3.10', '3.11', '3.12', '3.13']),

    ('ch10', '5.json', 'What the Constitution Added Over Time',
     "Fundamental Duties were added to the Constitution in 1976. The Panchayati Raj System was added in 1992. People were once not allowed to fly the national flag at home; the rule changed in 2004, and flying the flag is part of the Fundamental Right to Freedom.\n\n"
     "Prem Behari Narain Raizada wrote the Constitution's text by hand. Nandalal Bose and his team illustrated its pages with scenes from Indian history.",
     ['Fundamental Duties were added in 1976.',
      'The Panchayati Raj System was added in 1992.',
      'The rule about flying the flag at home changed in 2004.',
      'Flying the flag is part of the Fundamental Right to Freedom.'],
     'The Constitution keeps growing by amendment: duties in 1976, Panchayati Raj in 1992, and the flag rule changed in 2004.',
     ['constitution', 'amendment', 'fundamental duties', 'panchayati raj', 'flag'], ['5.2', '5.11', '5.8', '5.9', '5.10', '5.14', '5.15']),

    ('ch12', '4.json', 'From the Field to Your Family',
     "Produce is stored in large warehouses called godowns. Cold storage facilities keep perishable goods at low temperatures. Stored produce is brought to markets called mandis.\n\n"
     "Wholesalers buy large quantities from producers or manufacturers and supply goods to nearby shops and stores. Retailers sell goods to final consumers such as our families, in smaller quantities meant for consumption rather than resale.",
     ['Cold storage keeps perishable goods at low temperatures.',
      'Stored produce is brought to markets called mandis.',
      'Retailers sell smaller quantities meant for consumption rather than resale.',
      'Wholesalers buy in large quantities and supply nearby shops.'],
     'A tomato travels godown, mandi, wholesaler, retailer: each step sells a smaller quantity, right down to the family that eats it.',
     ['market', 'mandi', 'godown', 'cold storage', 'retailer'], ['4.7', '4.8', '4.9', '4.6', '4.10', '4.11', '4.12']),

    ('ch15', '5.json', 'Trade, Records and a Flexible Society',
     "The Pāṇḍyas rose to power by the 6th century. Chola records explain how members of village sabhās were selected. West coast shipping linked India with Iran, Iraq and Africa's east coast.\n\n"
     "The varṇa and jāti system remained flexible rather than rigid, and Bhakti spread among all social layers and across India.",
     ['The Pāṇḍyas rose to power by the 6th century.',
      'Chola records explain how members of village sabhās were selected.',
      'West coast shipping linked India with Iran, Iraq and Africa\'s east coast.',
      'The varṇa and jāti system remained flexible rather than rigid.'],
     'Southern India was connected outward by west-coast shipping and inward by village sabhās, and its society stayed flexible rather than fixed.',
     ['pandya', 'chola', 'sabha', 'shipping', 'varna', 'jati'], ['5.1', '5.7', '5.9', '5.10', '5.11']),

    ('ch16', '2.json', 'Two Journeys of Knowledge',
     "Al-Bīrūnī joined Mahmūd of Ghazni on a campaign into India around 1017. He translated Patanjali's Yogasūtras into Arabic. He believed that Mahmūd's campaigns damaged India's scientific traditions.\n\n"
     "It took Europe several centuries to rediscover some of Bhāskarāchārya's pioneering techniques.",
     ['Al-Bīrūnī joined Mahmūd of Ghazni on a campaign into India around 1017.',
      'He translated Patanjali\'s Yogasūtras into Arabic.',
      'He believed Mahmūd\'s campaigns damaged India\'s scientific traditions.',
      'Europe took several centuries to rediscover Bhāskarāchārya\'s techniques.'],
     'Al-Bīrūnī carried Indian learning out in Arabic, while at home Mahmūd\'s campaigns damaged the traditions it came from.',
     ['al-biruni', 'mahmud of ghazni', 'yogasutras', 'bhaskaracharya', 'translation'],
     ['2.3', '2.7', '2.8', '2.12']),

    ('ch17', '3.json', 'The Jug of Milk',
     "Raja Jadi Rāṇā showed the Parsis a jug full of milk. The milk showed that the kingdom was full and could take no more people. A wise Parsi dissolved sugar into the milk without spilling it, and Jadi Rāṇā gave the Parsis a secure place to settle.",
     ['Raja Jadi Rāṇā showed the Parsis a jug full of milk.',
      'The milk showed that the kingdom was full and could take no more people.',
      'A wise Parsi dissolved sugar into the milk without spilling it.',
      'Jadi Rāṇā gave the Parsis a secure place to settle.'],
     'The full jug said the kingdom had no room; the sugar that dissolved without spilling it said the Parsis would blend in, so they were given a home.',
     ['parsis', 'jadi rana', 'milk', 'sugar', 'settle'], ['3.3', '3.4', '3.5', '3.6']),

    ('ch19', '6.json', 'Roads That Were Built to Last',
     "Kautilya's Arthaśhāstra says that the state, village and sabhās helped build and maintain roads and waterways. Ancient road widths were based on the amount of traffic expected. Kautilya recommended punishments and fines for people who damaged infrastructure.\n\n"
     "Good infrastructure supports other economic activities, employment and ease of living.",
     ['Ancient road widths were based on the amount of traffic expected.',
      'Good infrastructure supports other economic activities, employment and ease of living.',
      'Kautilya\'s Arthaśhāstra says the state, village and sabhās maintained roads and waterways.',
      'Kautilya recommended punishments and fines for damaging infrastructure.'],
     'Roads have been a shared job for a long time: built to the traffic they carry, maintained by the state and the village, and protected by fines.',
     ['infrastructure', 'kautilya', 'arthashastra', 'roads', 'waterways'],
     ['6.8', '6.11', '6.7', '6.9']),
]


def page_of(chdir, fact_ids):
    path = os.path.join(chdir, 'facts_raw.json')
    data = json.load(open(path, encoding='utf-8'))
    by_id = {}
    for lesson in data.get('lessons') or []:
        for f in lesson.get('facts') or []:
            by_id[f.get('id')] = f.get('p')
    pages = [by_id[i] for i in fact_ids if by_id.get(i)]
    return min(pages) if pages else None


def main():
    for ch, fname, title, body, points, explanation, tags, fact_ids in CARDS:
        chdir = os.path.join(BOOK, ch)
        path = os.path.join(chdir, 'ship', fname)
        lesson = json.load(open(path, encoding='utf-8'))
        acts = lesson['activities']
        lids = [a.get('id') for a in acts]
        prefix = lesson['id']
        # next free activity id
        n = 1
        while f'{prefix}-a{n}' in lids:
            n += 1
        new_id = f'{prefix}-a{n}'
        chnum = int(ch[2:])
        p = page_of(chdir, fact_ids)
        card = {
            'type': 'concept',
            'id': new_id,
            'difficulty': 1,
            'tags': tags,
            'title': title,
            'body': body,
            'keyPoints': points,
            'explanation': explanation,
        }
        if p:
            card['src'] = [{'ch': chnum, 'p': p}]
        concepts = [i for i, a in enumerate(acts) if a.get('type') == 'concept']
        at = concepts[-1] + 1 if concepts else 0
        acts.insert(at, card)
        with open(path, 'w', encoding='utf-8') as fh:
            json.dump(lesson, fh, ensure_ascii=False, indent=1)
            fh.write('\n')
        print(f'{path}: inserted {new_id} "{title}" at index {at} (page {p})')


if __name__ == '__main__':
    main()
