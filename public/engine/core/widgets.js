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
export const HOOK_ART = { position: { place: 2 }, soundtravel: { air: 60 } };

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
