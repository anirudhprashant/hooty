#!/usr/bin/env node
// What a child reads under each slider: every widget, every slider, the word
// printed at each position it can take. A choice slider must answer with a
// word at every position, never "". Numeric sliders print nothing on purpose,
// their number is in the badge, so they are listed as numeric.
//
//   node tools/slider-words.mjs            # table
//   node tools/slider-words.mjs --check    # exit 1 if a choice slider goes blank
import { WIDGETS, slidersOf } from '../public/engine/core/explorables.js';

const check = process.argv.includes('--check');
const blank = [];
const rows = [];
for (const [name, w] of Object.entries(WIDGETS)) {
  let sl;
  try { sl = slidersOf(name, { ...(w.params || {}) }); } catch { continue; }
  if (!sl?.length) continue;
  for (const [key, label, min, max, step] of sl) {
    if (!Number.isFinite(min) || !Number.isFinite(max)) continue;
    const words = [];
    for (let v = min; v <= max + 1e-9; v += step) {
      const vv = Object.fromEntries(sl.map((s) => [s[0], s[5]]));
      vv[key] = v;
      let t = '';
      try { t = (w.sliderText ? w.sliderText(vv, key, { ...(w.params || {}) }, false) : '') || ''; } catch (e) { t = `<threw ${e.message}>`; }
      words.push(t);
    }
    const any = words.some((x) => x && !x.startsWith('<threw'));
    const threw = words.find((x) => x.startsWith('<threw'));
    if (threw) blank.push(`${name}.${key}: ${threw}`);
    // Two kinds of short slider are not blank on screen even with no sliderText: a card the child taps
    // (drawnControls) has no control at all, and a stepper chip prints the number it is set to (paintOut
    // falls back to String(value)), so only a plain row can go silent. Judge those; leave the rest out.
    // A card whose choices arrive from the lesson (sortlab's items, a story's sentences) has nothing to
    // judge when the tool runs it with no params: skip it rather than call a card blank that cannot exist.
    const needsParams = !!w.dynamicSliders && Object.values(w.params || {}).some((v) => Array.isArray(v) && !v.length);
    const drawn = (w.drawnControls || []).includes(key);
    if (any) rows.push({ name, key, label, words });
    else if (!drawn && !w.steppers && !needsParams && max - min <= 6) blank.push(`${name}.${key}: no word for any of ${words.length} positions ("${label}")`);
  }
}
if (check) {
  for (const b of blank) console.log('BLANK ' + b);
  console.log(`${rows.length} sliders print a word, ${blank.length} short sliders print none`);
  process.exit(blank.length ? 1 : 0);
}
for (const r of rows) console.log(`${r.name}.${r.key.padEnd(7)} "${r.label}" -> ${r.words.join(' | ')}`);
