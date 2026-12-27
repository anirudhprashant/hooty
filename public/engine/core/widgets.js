// The 129 simulations in explorables.js are the heaviest file in the engine (293 KB, 92 KB over the wire) and only 41% of
// chapters ever show one, so it is fetched when a lesson actually needs it instead of on every page. app.js preloads it
// as soon as a lesson that contains a simulation opens, so the file has arrived long before a child reaches that card.
let loaded = null;
let pending = null;

export const widgetsLoaded = () => !!loaded;

// A widget whose drawing is the lesson's own opening picture, with the values the hook opens it on. A chapter's
// `topicScene` is a stock cover for every lesson in it, so a Class 1 lesson asking "where is the ball hiding" opened
// on a photo of a cow and a hayrick: the first thing a child saw contradicted the first thing they read. `position`
// draws the room the question is about, and opens with the ball under the table, because that is the hiding.
// `soundtravel` opens with air in the jar, because the hook asks "could you hear a bell if all the air
// disappeared?" and the chapter's stock cover is a flute (defect #383). Air at 60% keeps the answer out
// of the picture: the bell, jar, pump and ear are all there, and the child has to decide what happens next.
// `ap` opens on the staircase 2, 5, 8, 11, 14, because the arithmetic progressions lesson opened on a
// park tunnel photograph illustrating one-point perspective, which the lesson never mentions (defect #598).
export const HOOK_ART = { position: { place: 2 }, soundtravel: { air: 60 }, ap: { a: 2, d: 3, n: 5 } };

// The same judgement for one lesson only, when the widget is shared by lessons whose own pictures are
// truer. `circuit` serves nine lessons (a metal spoon, a nail magnet, a fridge), so it cannot join
// HOOK_ART above; but science-g7-ch3-l2 ("How does a tiny cell make your torch shine?") opened on a
// numbered dry-cell cutaway with no key, under a caption calling it labelled (defect #599). That lesson
// opens on its own circuit instead: one cell, one bulb, switch closed and the bulb lit. The numbered
// topicScene, its caption and its alt are then unused on the hook and can be dropped teach-side later.
export const HOOK_ART_LESSONS = {
  'science-g7-ch3-l2': { widget: 'circuit', values: { closed: 1, cells: 1, bulbs: 1 } },
  // science-g8-ch5-l6 ("Why do some things bob on water while others sink?") opened on a floating
  // crane at the scene of the Hableány sinking, a fatal 2019 Budapest disaster showing neither a
  // floating nor a sinking object (defect #623). `floatsink` also serves science-g8-ch9-l4, whose
  // oil-on-water picture is true, so only this lesson opens on its own card: the block half in the
  // water, gravity and upthrust arrows matched. The crane topicScene, caption and alt are then
  // unused on the hook and can be dropped teach-side later.
  'science-g8-ch5-l6': { widget: 'floatsink', values: { d: 5 } },
};

export function loadWidgets() {
  if (loaded) return Promise.resolve(loaded);
  if (!pending) {
    pending = import('./explorables.js')
      .then((m) => { loaded = m; return m; })
      .catch((e) => { pending = null; throw e; });
  }
  return pending;
}

export const widgets = () => loaded;
