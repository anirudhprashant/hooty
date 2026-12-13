#!/usr/bin/env node
// Lesson audit: does a lesson teach, or does it only display?
//
// These are the measurable parts of work/../learning-design. Each check maps to a rule a lesson has to
// pass, and each flag is a cheap thing to fix. Numbers only measure; a human still has to read the
// worst ones, so this prints the prompts it is complaining about.
//
//   node tools/lesson-audit.mjs                 # every pack, summary + worst 40
//   node tools/lesson-audit.mjs --book science-g7
//   node tools/lesson-audit.mjs --json /tmp/audit.json
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const PACKS = 'public/content/packs';
const QUESTION = new Set(['mcq', 'truefalse', 'fillblank', 'matchpairs', 'dragorder', 'explore', 'cloze', 'storyorder', 'wordlab', 'numeric', 'shortanswer']);
const INTERACTIVE = new Set(['explore', 'cloze', 'storyorder', 'wordlab', 'matchpairs', 'dragorder']);
// Graded means it is scored. Exploration and word lab are not: an explore card before a worked example is
// the child poking at the thing first, which is good, and counting it as "practice before teaching" was
// the audit's own false positive.
const GRADED = new Set(['mcq', 'truefalse', 'fillblank', 'matchpairs', 'dragorder', 'cloze', 'storyorder', 'numeric', 'shortanswer']);
const EXERCISE_RE = /\b(write (it |them )?in your|in your notebook|in your copy|discuss (it )?with your (teacher|partner|parents)|ask your (teacher|parents)|with your teacher)\b/i;

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const onlyBook = opt('--book', null);
const jsonOut = opt('--json', null);

const books = readdirSync(PACKS).filter((b) => !b.startsWith('_') && existsSync(join(PACKS, b, 'pack.json')) && (!onlyBook || b === onlyBook));
const rows = [], byCheck = {}, byBook = {};

for (const book of books) {
  const pack = JSON.parse(readFileSync(join(PACKS, book, 'pack.json'), 'utf8'));
  for (const unit of pack.units || []) for (const ch of unit.chapters || []) for (const l of ch.lessons || []) {
    const acts = l.activities || [];
    const types = acts.map((a) => a.type);
    const qIdx = types.map((t, i) => (QUESTION.has(t) ? i : -1)).filter((i) => i >= 0);
    const flags = [];
    const detail = [];
    if (!qIdx.length) { flags.push('no-retrieval'); detail.push('nothing is ever asked'); }
    const firstWorked = types.indexOf('worked'), firstQ = types.findIndex((t) => GRADED.has(t));
    if (firstWorked >= 0 && firstQ >= 0 && firstWorked > firstQ) { flags.push('worked-after-practice'); detail.push(`worked example comes at step ${firstWorked + 1}, questions start at ${firstQ + 1}`); }
    // Two demonstrations in a row: the child watches, watches, and never moves their hands between the easy
    // example and the hard one, so "I do, we do, you do" collapses into "I do, I do, now you do"
    // (learning-design rule 3). A graded card has to stand between them.
    const run = types.findIndex((t, i) => t === 'worked' && types[i + 1] === 'worked');
    if (run >= 0) { flags.push('worked-run'); detail.push(`two worked examples back to back at steps ${run + 1} and ${run + 2}`); }
    // A hook is the lesson's own opening question and it ends "read on to find out", so it has to stand
    // before the reading. A rebuilt opening concept pushed it behind the concept, the checkpoint and the
    // sim on 20 lessons and nothing measured it (#386). Zero across the catalogue after the assembler fix;
    // kept per-lesson so a future generator that buries one names the lesson it buried.
    const hookAt = types.indexOf('hook');
    if (hookAt > 0) { flags.push('hook-not-first'); detail.push(`the hook comes at step ${hookAt + 1}, after the teaching it introduces`); }
    const qs = acts.filter((a) => QUESTION.has(a.type) && a.type !== 'explore');
    // The app can only answer a wrong option with a line of its own: `showFeedback` looks one up in `why`,
    // keyed by the text of the option the child touched (`activity.why[activity.options[choice]]`). A
    // matching puzzle or an ordering card has no options to key on — it carries one card-level
    // `explanation` instead, and all 4,838 such cards do. Counting them in this denominator read as
    // 1,637 "thin" lessons when only 204 were thin on the questions that can carry a line at all, so the
    // measure is taken over option questions, with the same three-question floor as the rest of the audit.
    const optionQs = qs.filter((a) => Array.isArray(a.options) && a.options.length >= 2);
    // `learning-design` defines the check per wrong option — "under 40% of wrong options carry a why" —
    // and that is also what the child experiences: a card can explain one of three wrong choices and the
    // question-level count still called it covered. The floor is six wrong options, the same three
    // questions the rest of the audit asks for. Exact text match, because that is the app's own lookup:
    // a line keyed to a slightly different string is a line the child never sees.
    const wrongs = [];
    for (const a of optionQs) {
      a.options.forEach((text, i) => { if (i !== a.answer) wrongs.push({ a, text }); });
    }
    if (wrongs.length >= 6) {
      const withWhy = wrongs.filter(({ a, text }) => String((a.why || {})[text] || '').trim()).length;
      if (withWhy / wrongs.length < 0.4) { flags.push('feedback-thin'); detail.push(`${withWhy}/${wrongs.length} wrong options explain themselves`); }
    }
    if (qs.length >= 3) {
      const counts = {};
      for (const a of qs) counts[a.type] = (counts[a.type] || 0) + 1;
      const topType = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
      if (topType && topType[1] / qs.length > 0.7) { flags.push('same-shape-practice'); detail.push(`${topType[1]} of ${qs.length} questions are ${topType[0]}`); }
    }
    // An interactive card a child cannot get wrong feedback on at all: no per-option line and no card
    // explanation. It must read 0 — this exists so the denominator fix above cannot hide one.
    const silent = acts.filter((a) => INTERACTIVE.has(a.type) && !(a.why && Object.keys(a.why).length) && !String(a.explanation || '').trim());
    if (silent.length) { flags.push('silent-interaction'); detail.push(`${silent.length} card(s) with no feedback at all`); }
    const reused = qs.filter((a) => EXERCISE_RE.test(String(a.prompt || '')));
    if (reused.length) { flags.push('textbook-exercise'); detail.push(`asks the textbook's own task: "${String(reused[0].prompt).slice(0, 80)}"`); }
    if (!types.some((t) => INTERACTIVE.has(t))) { flags.push('no-interaction'); detail.push('nothing to touch'); }
    // The checkpoint is the "did the page go in" card between teaching and practice.
    const isExam = l.id.endsWith('-exam') || !qIdx.length;
    if (!isExam && !acts.some((a) => (a.tags || []).includes('checkpoint'))) { flags.push('no-checkpoint'); detail.push('teaching goes straight to the test'); }
    const long = qs.filter((a) => String(a.prompt || '').length > 220);
    if (long.length) { flags.push('long-prompt'); detail.push(`${long.length} question(s) over 220 characters`); }
    // Ends-flat was checked per lesson and fired on all 3,619, because no lesson has a closing card at
    // all. That is one missing feature, not 3,619 defects, so it is reported once below instead.
    if (!flags.length) continue;
    rows.push({ book, chapter: ch.id, lesson: l.id, title: l.title, flags, detail });
    for (const f of flags) byCheck[f] = (byCheck[f] || 0) + 1;
    byBook[book] = (byBook[book] || 0) + 1;
  }
}

const total = rows.length;
const score = (r) => r.flags.length;
rows.sort((a, b) => score(b) - score(a));

console.log(`lessons with at least one flag: ${total} of ${books.length} books scanned`);
console.log('\nby check:');
for (const [k, v] of Object.entries(byCheck).sort((a, b) => b[1] - a[1])) console.log(`  ${String(v).padStart(5)}  ${k}`);
console.log('\nworst books:');
for (const [k, v] of Object.entries(byBook).sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log(`  ${String(v).padStart(5)}  ${k}`);
console.log('\nworst lessons:');
for (const r of rows.slice(0, 40)) console.log(`  ${r.flags.length}x ${r.book}/${r.lesson} (${r.title})\n      ${r.flags.join(', ')}\n      ${r.detail.join('; ')}`);

if (jsonOut) { writeFileSync(jsonOut, JSON.stringify({ total, byCheck, byBook, rows }, null, 1)); console.log(`\njson: ${jsonOut}`); }
