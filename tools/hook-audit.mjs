#!/usr/bin/env node
/**
 * Hook audit: does the opening screen of each book give a child the way forward without a swipe?
 *
 *   node tools/hook-audit.mjs [url] [--shots DIR] [--all] [--book english-g1]
 *
 * The explore cards have fold-audit. The hook — the first screen of a lesson, hero picture, caption and
 * credit, then the question — had nothing, and 17 of 43 books put "Let's find out" under the 844 fold
 * (#81). This opens the first lesson of every book at 390x844 (iPhone 13), measures the action bar's
 * bottom against the viewport, and prints any screen that sits below the fold, plus how many lines the
 * picture credit takes (the credit block is the usual reason a screen overruns).
 *
 * `--all` prints every book, not only the offenders. Exits 1 while any opening screen is taller than the
 * screen, so a publish gate can refuse on it. `--shots DIR` writes a PNG of each offending screen.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';

async function playwright() {
  for (const p of ['playwright', '/home/ubuntu/node_modules/playwright/index.mjs']) {
    try { return await import(p); } catch { /* try the next */ }
  }
  throw new Error('playwright not found: npm i playwright in ~ or in the project');
}

function findChrome() {
  const root = `${process.env.HOME}/.cache/ms-playwright`;
  if (!existsSync(root)) return undefined;
  for (const d of readdirSync(root).filter((x) => /^chromium-\d+$/.test(x)).sort().reverse()) {
    const bin = `${root}/${d}/chrome-linux/chrome`;
    if (existsSync(bin)) return bin;
  }
  return undefined;
}

const args = process.argv.slice(2);
const url = args.find((a) => /^https?:\/\//.test(a)) || 'http://127.0.0.1:8137/';
const shots = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : '';
const all = args.includes('--all');
const only = args.includes('--book') ? args[args.indexOf('--book') + 1] : '';
if (shots) mkdirSync(shots, { recursive: true });

// The book list and its first lesson come from the index the app itself loads, not from a hard-coded list.
const index = await (await fetch(`${url.replace(/\/$/, '')}/content/index.json`)).json();
const books = [];
const root = new URL('../', import.meta.url).pathname;   // tools/ -> repo root
for (const entry of index.books || index.packs || []) {
  const id = entry.id || entry.pack || entry.packId;
  if (!id) continue;
  if (only && id !== only) continue;
  const pack = JSON.parse(readFileSync(`${root}public/content/packs/${id}/pack.json`, 'utf8'));
  const first = pack.units?.[0]?.chapters?.[0]?.lessons?.[0];
  if (!first) continue;
  books.push({ id, lesson: first.id });
}
if (!books.length) { console.error('no books found in', url); process.exit(2); }

const { chromium } = await playwright();
const browser = await chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox'] });
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1',
});
const page = await ctx.newPage();
const rows = [];
for (const b of books) {
  const errors = [];
  const onErr = (e) => errors.push(String(e).slice(0, 120));
  page.on('pageerror', onErr);
  await page.goto(`${url.replace(/\/$/, '')}/?x=1#/lesson/${b.id}/${b.lesson}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  const m = await page.evaluate(() => {
    const vis = (n) => n && n.getBoundingClientRect().height > 0;
    const btns = [...document.querySelectorAll('button, a.btn')].filter(vis);
    const bar = document.querySelector('.activity__actions, .stage__actions, .lesson__bar');
    const barBottom = bar ? bar.getBoundingClientRect().bottom : Math.max(...btns.map((x) => x.getBoundingClientRect().bottom), 0);
    // the way forward: the last visible primary button on the screen
    const nextBtn = btns.filter((x) => /next|continue|start|find out|let's|चलिए|आगे/i.test(x.textContent)).pop();
    const nb = nextBtn ? nextBtn.getBoundingClientRect() : null;
    const credit = document.querySelector('.credit-note');
    const cr = credit ? credit.getBoundingClientRect() : null;
    const lh = credit ? parseFloat(getComputedStyle(credit).lineHeight) || 0 : 0;
    return {
      title: (document.querySelector('.activity__prompt, h1, h2')?.textContent || '').trim().slice(0, 60),
      docH: document.documentElement.scrollHeight,
      barBottom: Math.round(barBottom),
      nextBottom: nb ? Math.round(nb.bottom) : null,
      nextText: nextBtn ? nextBtn.textContent.trim().slice(0, 24) : '',
      creditLines: cr ? Math.max(1, Math.round(cr.height / (lh || 20))) : 0,
      creditChars: credit ? credit.textContent.length : 0,
      creditText: credit ? credit.textContent.trim().slice(0, 90) : '',
    };
  });
  page.off('pageerror', onErr);
  rows.push({ ...b, ...m, errors });
}
await browser.close();

const over = (r) => (r.nextBottom ?? r.barBottom) > 844;
rows.sort((a, b) => (b.nextBottom ?? 0) - (a.nextBottom ?? 0));
let bad = 0;
const await_shots = [];
for (const r of rows) {
  if (!over(r) && !all) continue;
  if (over(r)) bad++;
  const delta = (r.nextBottom ?? r.barBottom) - 844;
  const tag = delta > 0 ? `+${delta}px BELOW FOLD` : `${delta}px clear`;
  console.log(`${r.id.padEnd(24)} ${String(r.lesson).padEnd(22)} next:${String(r.nextBottom).padStart(4)} ${tag.padEnd(18)} credit ${r.creditLines} line(s), ${r.creditChars} chars  "${r.creditText}"`);
  if (r.errors.length) console.log(`   errors: ${r.errors.join(' | ')}`);
  if (shots && over(r)) await_shots.push({ file: `${shots}/hook-${r.id}.png`, id: r.id });
}
// Screenshots need the pages again: reopen only the offenders, so a clean run costs nothing.
if (shots && await_shots.length) {
  const b2 = await chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox'] });
  const c2 = await b2.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p2 = await c2.newPage();
  for (const s of await_shots) {
    const row = rows.find((r) => r.id === s.id);
    await p2.goto(`${url.replace(/\/$/, '')}/?x=1#/lesson/${s.id}/${row.lesson}`, { waitUntil: 'networkidle' });
    await p2.waitForTimeout(900);
    await p2.screenshot({ path: s.file });
  }
  await b2.close();
  console.log(`shots: ${await_shots.length} in ${shots}`);
}
console.log(`\n${rows.length} books measured, ${bad} opening screen(s) below the fold at 390x844`);
process.exit(bad ? 1 : 0);
