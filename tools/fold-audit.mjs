#!/usr/bin/env node
/**
 * Fold audit for explore cards: does a child have to swipe to find Next?
 *
 *   node tools/fold-audit.mjs [url] [--shots DIR] [--all] [--min-controls 3]
 *
 * Mounts every simulation widget's explore card in the app's own shell at 390x844 (iPhone 13), measures the
 * Next button's bottom against the viewport, and prints any card that sits below the fold. A card is meant to
 * be playable without a swipe: the drawing, its controls, the challenges and the way forward all on one screen.
 *
 * Reports `controls` (visible controls, tray chips or slider rows), the card's height against the space a
 * phone leaves under its progress bar, and how far Next sits from the fold. Every card is meant to fit: a
 * simulation a child has to scroll to finish reads as a form. `--all` prints every card, not only the
 * offenders. Exits 1 while any card is taller than the screen (or, with `--min-controls N`, while a card
 * with N+ controls is), so a publish gate can refuse on it.
 *
 * The measure is the card alone, mounted at the top of the stage: the live lesson adds the progress bar above
 * it, so a live number is roughly 50px worse. A card that passes here still leaves room for that bar.
 */
import { existsSync, mkdirSync, readdirSync } from 'node:fs';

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
const minControls = args.includes('--min-controls') ? Number(args[args.indexOf('--min-controls') + 1]) : 0;
if (shots) mkdirSync(shots, { recursive: true });

const { chromium } = await playwright();
const browser = await chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox'] });
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1',
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
await page.goto(`${url}/?x=1`, { waitUntil: 'networkidle' });

const rows = await page.evaluate(async () => {
  const mod = (await import('/engine/activities/explore.js')).default;
  const { loadWidgets } = await import('/engine/core/widgets.js');
  await loadWidgets();
  const { WIDGETS } = await import('/engine/core/explorables.js');
  const out = [];
  for (const [id, w] of Object.entries(WIDGETS)) {
    // The card every lesson of this widget gets: its own default params and its first challenge, if any.
    const act = { type: 'explore', id: 'probe', widget: id, title: w.about ? 'Playing with it' : 'Try it', params: {}, tasks: [] };
    let r;
    try { r = mod.render(act, { submit: () => {}, say: () => {}, sfx: () => {}, locked: false, locale: 'en' }); }
    catch (e) { out.push({ id, err: String(e).slice(0, 100) }); continue; }
    // The live lesson carries its progress bar above the stage; stand it in so the numbers compare with a phone.
    const bar = document.createElement('div'); bar.style.height = '59px'; bar.setAttribute('aria-hidden', 'true');
    const stage = document.createElement('div'); stage.className = 'lesson__stage';
    const lesson = document.createElement('div'); lesson.className = 'lesson'; stage.append(r.root); lesson.append(bar, stage);
    const host = document.createElement('div'); host.className = 'app__main'; host.append(lesson);
    document.body.replaceChildren(host);
    const controls = document.querySelectorAll('.explore__control, .explore__chip').length;
    const next = document.querySelector('.activity__actions .btn');
    const nb = next ? next.getBoundingClientRect().bottom : null;
    out.push({
      id,
      sliders: document.querySelectorAll('.explore__range').length,
      controls,
      tray: !!document.querySelector('.explore__tray'),
      below: nb == null ? null : Math.round(nb - window.innerHeight),
      cardH: Math.round(document.querySelector('.activity')?.getBoundingClientRect().height || 0),
      // The Next bar is pinned for explore cards, so "is the button on screen" is now always yes; what still
      // varies is whether the card itself fits, and the card is what the child has to read.
      pinned: getComputedStyle(document.querySelector('.activity__actions') || document.body).position === 'sticky',
      avail: window.innerHeight - 59,
    });
  }
  return out;
});

// Every card is meant to land on one phone screen: the drawing, its controls, the challenges and Next.
const over = (r) => (r.cardH || 0) > (r.avail || 785);
const bad = rows.filter((r) => r.err || (r.controls >= minControls && over(r)));
const shown = all ? rows : bad;
const scrolling = rows.filter((r) => !r.err && over(r));
console.log(`fold audit at 390x844 (${rows[0]?.avail ? 844 - rows[0].avail : 59}px of progress bar allowed for): ${rows.length} widgets, ${minControls ? `${rows.filter((r) => r.controls >= minControls).length} with ${minControls}+ controls` : 'all cards'}, ${scrolling.length} taller than one screen, ${bad.length} failing`);
for (const r of shown.sort((a, b) => (b.below || 0) - (a.below || 0))) {
  console.log(`  ${r.id.padEnd(18)} controls=${String(r.controls ?? '-').padEnd(2)} tray=${r.tray ? 'y' : 'n'} card=${String(r.cardH ?? '-').padStart(4)}px avail=${r.avail} next=${r.pinned ? 'pinned' : 'in flow'} (${r.below > 0 ? '+' : ''}${r.below}px)${r.err ? ` ERR ${r.err}` : ''}`);
  if (shots && (all || r.below > 0)) await page.screenshot({ path: `${shots}/${r.id}.png` });
}
if (errors.length) console.log('page errors:', errors.slice(0, 3).join(' | '));
await browser.close();
process.exit(bad.length ? 1 : 0);
