#!/usr/bin/env node
// Fill in the book page for each fact/glossary term from its evidence phrase, and drop any whose phrase
// is not in the chapter (or is over 12 words). Usage: node tools/fact-pages.mjs <chapter-number> <facts.json>
// Rewrites the file in place; prints how many survived. The model never gets to choose a page number.
//
// A scanned chapter's text carries OCR letter errors, and a model copying a phrase silently repairs them, so a
// strict match threw away every fact on hindi-g10 ch09 (kept 0 of 36). A phrase that fails exactly is looked up
// again with findPagesFuzzy, which accepts 80% of the words matching a window that really exists on the page and
// marks the fact `fz: true` so a loose match stays visible in the pack.
import { readFileSync, writeFileSync } from 'node:fs';
import { findPages, findPagesFuzzy } from './lib/source.mjs';

const [ch, path] = process.argv.slice(2);
const d = JSON.parse(readFileSync(path, 'utf8'));
let kept = 0, dropped = 0, fuzzy = 0;
const fix = (item) => {
  const ev = String(item.ev || '').trim();
  const words = ev.split(/\s+/).length;
  if (words < 2 || words > 12) { dropped++; return false; }
  let pages = [];
  try { pages = findPages(Number(ch), ev); } catch { pages = []; }
  if (!pages.length) {
    try { pages = findPagesFuzzy(Number(ch), ev); } catch { pages = []; }
    if (pages.length) { item.fz = true; fuzzy += 1; }
  }
  if (!pages.length) { dropped++; return false; }
  item.ev = ev; item.p = pages[0]; kept++; return true;
};
for (const l of d.lessons) l.facts = l.facts.filter(fix);
d.glossary = (d.glossary || []).filter(fix);
d.lessons = d.lessons.filter((l) => l.facts.length >= 6);
writeFileSync(path, JSON.stringify(d, null, 1));
console.log(JSON.stringify({ kept, dropped, fuzzy, lessons: d.lessons.map((l) => l.facts.length) }));
