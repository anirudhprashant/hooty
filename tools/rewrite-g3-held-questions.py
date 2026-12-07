#!/usr/bin/env python3
"""Rewrite the 15 the-world-around-us-g3 questions whose wrong picks had no honest feedback (#279).

Each entry: prompt, options, answer index, explanation, and a why line keyed by the exact wrong
option text. Every answer and every why line is a fact the lesson's own page carries (fact ids
named in the record). Applied to the chapter source (ship/) and the lessons/ mirror so a chapter
rebuild cannot revert it.
"""
import json, glob, os, sys

ROOT = '/home/ubuntu/agent-workspace/hooty-wt/teach'

def why(pairs):
    return {o: w for o, w in pairs}

NEW = {
 'ch1-l4-a6': dict(
   facts=['4.11', '4.10', '4.3'],
   prompt="The page says some animals can be part of a family too. Which animals does it name?",
   options=["Parrots, cats and goats", "Parrots, trees and plants", "Cats, grandparents and plants",
            "Trees, plants and grandparents"],
   answer=0,
   explanation="The page names parrots, cats and goats as the animals that can be part of a family. This is because a family also loves and cares for the animals that live with it.",
   why=why([
     ("Parrots, trees and plants", "Trees and plants are cared for too, but they are not animals. The animals the page names are parrots, cats and goats."),
     ("Cats, grandparents and plants", "Grandparents are people in the family and plants are not animals. Parrots, cats and goats are the animals the page names."),
     ("Trees, plants and grandparents", "Trees and plants are cared for, and grandparents are people. The animals the page names are parrots, cats and goats."),
   ])),
 'ch2-l1-a9': dict(
   facts=['1.11', '1.9', '1.4', '1.12'],
   prompt="Which detail best shows that Nita's father will care for Dadiji?",
   options=["He promises to look after Dadiji",
            "He says many people are coming along",
            "He says the mela is very near their home",
            "He tells Dadiji to leave her bottles"],
   answer=0,
   explanation="Nita's father promises that they will look after Dadiji. This is because her legs hurt, so the family plans to care for her on the trip.",
   why=why([
     ("He says many people are coming along", "That line tells you how big the group is, not that he will look after Dadiji."),
     ("He says the mela is very near their home", "The mela is a little far from home, so he does not say this; he promises to look after her."),
     ("He tells Dadiji to leave her bottles", "Dadiji is the one who asks about the water bottles. Nobody asks her to leave them."),
   ])),
 'ch2-l3-a8': dict(
   facts=['3.8', '3.7', '3.10'],
   prompt="The step is high and Dadiji walks slowly. The conductor holds the door while Nita's father takes her arm. What does this show?",
   options=["Both are helping her get on the bus",
            "The conductor is checking Dadiji's ticket.",
            "Dadiji is getting off the bus, not on it.",
            "Dadiji can get on without help."],
   answer=0,
   explanation="One person holds the door and another steadies her arm. This is because the step is high and she walks slowly, so Dadiji needs help to climb it.",
   why=why([
     ("The conductor is checking Dadiji's ticket.", "The conductor is holding the door for her, and Rohit's father buys the tickets. Nobody is checking Dadiji's ticket here."),
     ("Dadiji is getting off the bus, not on it.", "Bus 401 has just stopped and she is climbing the high step, so she is getting on, not off."),
     ("Dadiji can get on without help.", "Two people are helping her because the step is high and she walks slowly, so she cannot get on alone."),
   ])),
 'ch4-l1-a7': dict(
   facts=['1.10', '1.6'],
   prompt="What can you do with a leaf to learn about it?",
   options=["Touch it and smell it", "Feel the trunk of the tree", "Cook it and eat it", "Pick the jamun fruits"],
   answer=0,
   explanation="The page says we can touch and smell leaves. This is because your hands feel whether a leaf is rough or smooth, and your nose tells you how it smells.",
   why=why([
     ("Feel the trunk of the tree", "The trunk is the tree's thick woody stem, not a leaf. For a leaf, the page says to touch and smell it."),
     ("Cook it and eat it", "The page never asks you to cook leaves. It says you can touch and smell them to learn about them."),
     ("Pick the jamun fruits", "The jamun fruits are what the tree gives later. To learn about a leaf, touch it and smell it."),
   ])),
 'ch5-l5-a8': dict(
   facts=['5.9', '5.10', '5.11', '5.7'],
   prompt="At the end of the story, what did the butterfly do?",
   options=["It flew away gently", "It went back into the cocoon", "It ate more tender leaves",
            "It became a caterpillar again"],
   answer=0,
   explanation="The butterfly came out of its cocoon and flew away gently. This is because the caterpillar had changed completely, so it did not go back into the cocoon.",
   why=why([
     ("It went back into the cocoon", "It had already come out of the cocoon as a butterfly, so it did not go back in."),
     ("It ate more tender leaves", "The caterpillar stopped eating before it made the cocoon, and the butterfly did not eat leaves."),
     ("It became a caterpillar again", "The change goes one way here: the caterpillar became a butterfly and flew away."),
   ])),
 'ch7-l1-a2': dict(
   facts=['1.3', '1.2', '1.5', '1.8'],
   prompt="What can raindrops be like?",
   options=["Big or small", "Heavy or light", "Clean or dirty", "Underground or above"],
   answer=0,
   explanation="Some raindrops are big and some are small. This is because the page describes the drops by their size, while it is the rain itself that can be heavy or light.",
   why=why([
     ("Heavy or light", "The page says rain can be heavy or light. It is the raindrops that can be big or small."),
     ("Clean or dirty", "You check whether collected rainwater looks clean or dirty. That is about the water you gather, not the size of the drops."),
     ("Underground or above", "Rain falls from the sky. Underground water is stored between rocks and soil, not in a raindrop."),
   ])),
 'ch8-l1-a7': dict(
   facts=['1.7', '1.8', '1.9', '1.12'],
   prompt="Chhappan bhog has 56 kinds of food. What do all these foods form?",
   options=["A good mixture of six tastes", "A meal with only one taste", "A sweet drink for guests",
            "A single dish of vegetables"],
   answer=0,
   explanation="The 56 foods of chhappan bhog form a good mixture of six tastes. This is because a festival plate needs sweet, spicy, astringent, sour, salty and bitter tastes together.",
   why=why([
     ("A meal with only one taste", "Chhappan bhog has six tastes, not one. Its foods are sweet, spicy, astringent, sour, salty and bitter."),
     ("A sweet drink for guests", "Milk, lassi and juice are drinks the page names, but chhappan bhog is food with six tastes, not a drink."),
     ("A single dish of vegetables", "Chhappan bhog is 56 varieties of food, so it is a mixture of many dishes, not one dish."),
   ])),
 'ch8-l5-a9': dict(
   facts=['5.10', '5.2', '5.4', '5.5'],
   prompt="Which pair contains foods that come from animals?",
   options=["Cheese and honey", "Spinach and cabbage", "Carrot and beetroot", "Mango and sapota"],
   answer=0,
   explanation="Cheese and honey come from animals. This is because the page lists cheese with milk, curd, ghee and paneer, and honey with them, while spinach, carrots and mangoes are parts of plants.",
   why=why([
     ("Spinach and cabbage", "Spinach and cabbage are leaves of plants, listed under leaves, so they do not come from animals."),
     ("Carrot and beetroot", "Carrot and beetroot are roots of plants, so they do not come from animals."),
     ("Mango and sapota", "Mango and sapota are fruits of plants, so they do not come from animals."),
   ])),
 'ch9-l2-a9': dict(
   facts=['2.5', '2.4', '2.12', '2.6', '2.3'],
   prompt="Dadu's twig removes food particles from between his teeth. What else does it do?",
   options=["Gives his gums a good massage", "Washes his hair with reetha and shikakai",
            "Turns the neem twig sweet to taste", "Cleans only the front of his teeth"],
   answer=0,
   explanation="Dadu's twig gives his gums a good massage after it removes food particles. This is because the chewed end of the twig is soft enough to rub the gums, so it does more than clean between the teeth.",
   why=why([
     ("Washes his hair with reetha and shikakai", "Reetha and shikakai are natural alternatives for the hair. Dadu's twig is for his teeth, and it massages his gums."),
     ("Turns the neem twig sweet to taste", "Moyna found the neem twig very bitter, and chewing does not change its taste into something sweet."),
     ("Cleans only the front of his teeth", "The twig removes food particles stuck between his teeth, and it gives his gums a good massage too, so it does more than the front."),
   ])),
 'ch9-l3-a9': dict(
   facts=['3.12', '3.9', '3.11', '3.6', '3.7'],
   prompt="What can we do to learn about animal and insect cleaning?",
   options=["Watch how they clean themselves", "Strain the liquid after two weeks",
            "Keep them in a sunny place", "Use a transparent container"],
   answer=0,
   explanation="We can observe how animals and insects clean themselves. This is because monkeys groom each other and birds use their beaks on their feathers, so watching them shows us how they do it.",
   why=why([
     ("Strain the liquid after two weeks", "Straining the liquid after two weeks is a step in making the orange cleaner. To learn about animal cleaning, you observe the animals."),
     ("Keep them in a sunny place", "The cleaner's container is kept in a sunny place. Animals and insects clean themselves where they live, so you watch them there."),
     ("Use a transparent container", "A transparent container is for the homemade cleaner. For animals, you watch how they clean themselves."),
   ])),
 'ch11-l2-a9': dict(
   facts=['2.9', '2.8', '2.4'],
   prompt="The leaves on the branches of a neem tree have a pattern. What does this show?",
   options=["Patterns can be seen on plants and animals", "Patterns are made only by artists",
            "Patterns can be seen only on pots", "Leaves never have a pattern"],
   answer=0,
   explanation="Patterns can be seen on plants and animals. This is because the page shows a neem tree's leaves in a pattern, a leopard's spots and a squirrel's stripes, so nature makes patterns too.",
   why=why([
     ("Patterns are made only by artists", "Artists do get ideas from nature, but this leaf pattern grew on the tree itself, so nature makes patterns too."),
     ("Patterns can be seen only on pots", "Pot patterns are the artist's work, but the page shows patterns on plants and animals around us as well."),
     ("Leaves never have a pattern", "The page says the leaves on a neem tree's branches have a pattern, so this cannot be true."),
   ])),
 'ch11-l3-a8': dict(
   facts=['3.11', '3.4', '3.3', '3.1'],
   prompt="What did the wall become after a few months?",
   options=["A big building", "A brick kiln", "A clay pot", "A brick mould"],
   answer=0,
   explanation="The wall became a big building after a few months. This is because Rohan watched it grow brick by brick until the whole building stood there.",
   why=why([
     ("A brick kiln", "A kiln is where bricks are baked hard. The wall itself grew into a building, not a kiln."),
     ("A clay pot", "Appooppan makes pots from mud, but this wall was built of bricks and became a building."),
     ("A brick mould", "A mould gives a brick its shape. The wall was made of many bricks and became a building."),
   ])),
 'ch12-l1-a8': dict(
   facts=['1.12', '1.9', '1.11', '1.2'],
   prompt="What can wastewater carry?",
   options=["Germs", "Harmful gases", "Mosquitoes", "Old clothes"],
   answer=0,
   explanation="Wastewater can carry germs that cause diseases. This is because dirty water flows through the roads, so germs travel with it and make people ill.",
   why=why([
     ("Harmful gases", "Burning plastic releases harmful gases. Wastewater is different: it carries germs that cause diseases."),
     ("Mosquitoes", "Wastewater flowing through the roads can lead to more mosquitoes, but what the water carries is germs."),
     ("Old clothes", "Old clothes are thrown-away waste. Wastewater carries germs, not clothes."),
   ])),
 'ch12-l6-a3': dict(
   facts=['6.9', '6.7', '1.9', '1.7'],
   prompt="What helps you keep your room clean?",
   options=["Keeping it tidy", "Burning the waste in the room", "Throwing waste on the road",
            "Waiting for someone else to sweep it"],
   answer=0,
   explanation="Keeping your room tidy helps you keep it clean. This is because each of us can put things away, so the room does not fill up with waste.",
   why=why([
     ("Burning the waste in the room", "Burning plastic releases harmful gases, so it makes the air worse instead of cleaning the room."),
     ("Throwing waste on the road", "Waste thrown on roadsides makes places dirty and can make people ill, so it does not clean your room."),
     ("Waiting for someone else to sweep it", "The page says each of us can help keep our home and neighbourhood clean, so you do not wait for someone else."),
   ])),
}

DELETED = {
 'ch2-l3-a9': "removed, not rewritten: the deep card the-world-around-us-g3-ch2-l3-d5 already asks the same two facts "
              "(3.10, five full and four half tickets) in the same words, so rewriting a9 made a duplicate in one child's lesson",
}

def main():
    records = []
    touched = 0
    for ch in sorted(os.listdir(f'{ROOT}/work/the-world-around-us-g3')):
        if not ch.startswith('ch'): continue
        for path in glob.glob(f'{ROOT}/work/the-world-around-us-g3/{ch}/ship/*.json') + \
                    glob.glob(f'{ROOT}/work/the-world-around-us-g3/{ch}/lessons/*.json'):
            d = json.load(open(path))
            changed = False
            for a in d.get('activities', []):
                new = NEW.get(a.get('id'))
                if not new: continue
                before = {k: a.get(k) for k in ('prompt', 'options', 'answer', 'explanation', 'why')}
                a['prompt'] = new['prompt']
                a['options'] = new['options']
                a['answer'] = new['answer']
                a['explanation'] = new['explanation']
                a['why'] = new['why']
                changed = True
                if '/ship/' in path:
                    touched += 1
                    records.append({'book': 'the-world-around-us-g3', 'id': a['id'], 'file': path.split(ROOT + '/')[-1],
                                    'facts': new['facts'], 'before': before,
                                    'after': {k: a[k] for k in ('prompt', 'options', 'answer', 'explanation', 'why')}})
            if changed:
                with open(path, 'w') as f:
                    json.dump(d, f, ensure_ascii=False, indent=1)
    seen = {r['id'] for r in records}
    missing = set(NEW) - seen
    print(f'ship cards rewritten: {touched}; missing: {sorted(missing) or "none"}')
    rec_path = f'{ROOT}/work/qa/g3-unanswerable-fixes.json'
    if os.path.exists(rec_path):
        old = {q['id']: q['before'] for q in json.load(open(rec_path)).get('questions', [])}
        for r in records:
            if r['id'] in old:      # keep the pre-pass state, not the half-rewritten one
                r['before'] = old[r['id']]
    json.dump({'book': 'the-world-around-us-g3', 'defect': 279,
               'deleted': DELETED,
               'note': 'questions rewritten so every wrong pick has an honest line; each answer and why line traces to the lesson facts named',
               'questions': records},
              open(f'{ROOT}/work/qa/g3-unanswerable-fixes.json', 'w'), ensure_ascii=False, indent=1)
    return 1 if missing else 0

if __name__ == '__main__':
    sys.exit(main())
