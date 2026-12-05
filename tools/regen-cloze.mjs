#!/usr/bin/env node
// Rebuild one lesson's "finish the sentence" card (clozeline) from the chapter's own glossary, so a card whose
// sentences the extractor cut can be repaired without hand-writing a sentence. The kit in tools/explore-kits.mjs
// owns the rules: the answer appears exactly once, the words around the gap pin it down, and a sentence the
// extractor broke (an orphan matra, a bare consonant for की, an English tail that stops on "would") is refused.
//
//   node tools/regen-cloze.mjs hindi-g7 --ch=2 --lesson=2
//   node tools/regen-cloze.mjs english-g10 --ch=1 --lesson=2 --dry
//
// It writes work/<book>/chNN/explore.json (which the build merges into the pack) and refuses to write a card
// with fewer than two items, because three options per item still make a real choice and two items make a card.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { KITS } from './explore-kits.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SUBJECTS = JSON.parse(execFileSync('python3', ['-c', 'import sys,json; sys.path.insert(0, "tools"); from subjects import SUBJECTS; print(json.dumps(SUBJECTS))'], { cwd: ROOT, encoding: 'utf8' }));
const argv = process.argv.slice(2);
const book = argv.find((a) => !a.startsWith('--'));
const chapter = Number((argv.find((a) => a.startsWith('--ch=')) || '').slice(5));
const lesson = Number((argv.find((a) => a.startsWith('--lesson=')) || '').slice(9));
const dry = argv.includes('--dry');
if (!book || !chapter || !lesson) { console.error('usage: regen-cloze.mjs <book> --ch=N --lesson=K [--dry]'); process.exit(2); }
const sub = SUBJECTS[book];
if (!sub) { console.error(`unknown book ${book}`); process.exit(2); }
const lang = sub.language || 'en';
const grade = Number(sub.grade) || 6;
const work = join(ROOT, sub.work, `ch${String(chapter).padStart(2, '0')}`);
const out = join(work, 'explore.json');
const packGloss = join(ROOT, 'public/content/packs', sub.pack, 'glossary.json');
const workGloss = join(work, 'glossary.json');
// The chapter's own glossary first: the built pack's copy can lag the source, and a card is only as good
// as the sentence the book gives the word.
const glossFile = existsSync(workGloss) ? workGloss : packGloss;
const gloss = existsSync(glossFile) ? (JSON.parse(readFileSync(glossFile, 'utf8')).terms || []) : [];

// The glossary of the chapter being repaired: a card may only use a word the book itself defines here.
const words = gloss.filter((t) => (t.src || []).some((x) => x && Number(x.ch) === chapter));
const kit = KITS.clozeline;
const params = kit.params('', [], chapter, grade, lang, words);
if (!kit.usable(params)) {
  // No usable sentence is a real answer: the honest card is no card. Removing the old entry is what makes
  // the build drop it, instead of leaving the sentence the gate just refused on the page.
  const have = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {};
  const key = String(lesson);
  delete have[key];
  if (!dry) writeFileSync(out, JSON.stringify(have, null, 1));
  console.error(`${book} ch${chapter} lesson ${lesson}: only ${params.items ? params.items.length : 0} usable items, card dropped`);
  process.exit(1);
}
const tasks = kit.tasks(params, lang);
const have = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {};
const key = String(lesson);
console.log(`${book} ch${chapter} l${lesson}: ${params.items.length} items`);
for (const it of params.items) console.log(`  ${it.before} ____ ${it.after}   [${it.options[it.answer]}]`);
have[key] = { widget: 'clozeline', params, title: kit.title[lang] || kit.title.en, tasks, takeaway: kit.takeaway[lang] || kit.takeaway.en, auto: true };
if (dry) { console.log('(dry run, nothing written)'); process.exit(0); }
writeFileSync(out, JSON.stringify(have, null, 1));
console.log(`wrote ${out}`);
