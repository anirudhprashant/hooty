#!/usr/bin/env node
/**
 * Does a concept card fit a phone? Mounts every concept card straight from a pack and clicks through its
 * conversation at 390x844, measuring the stage's own overflow at each spoken step.
 *
 *   node tools/fold-concept.mjs [url] [--book <slug>] [--shots DIR] [--all] [--progress 0.5]
 *
 * Why this exists: a concept card shows one blank-line paragraph per step (`public/engine/activities/
 * concept.js`), and once a lesson is past a third of its way through it shows two paragraphs together.
 * A sentence merged into an existing paragraph therefore lengthens a single step until the card scrolls
 * inside `.lesson__stage` and the way forward sits under the phone's edge. Playing whole lessons finds
 * that, but at two minutes a lesson it is too slow to check 55 changes; this measures the card itself.
 *
 * `progress` is the lesson's position, because it decides whether one or two paragraphs are shown at a
 * time; the default 0.5 is the worst case. Exits 1 while any card overflows.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

async function playwright() {
  for (const p of ['playwright', '/home/ubuntu/node_modules/playwright/index.mjs']) {
    try { return await import(p); } catch { /* try the next */ }
  }
  throw new Error('playwright not found');
}

const args = process.argv.slice(2);
const url = (args.find((a) => a.startsWith('http')) || 'http://127.0.0.1:8127').replace(/\/$/, '');
const BOOK = args.includes('--book') ? args[args.indexOf('--book') + 1] : null;
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : '';
const ALL = args.includes('--all');
const PROGRESS = args.includes('--progress') ? Number(args[args.indexOf('--progress') + 1]) : 0.5;

const packsDir = join(process.cwd(), 'public/content/packs');
const books = BOOK ? [BOOK] : readdirSync(packsDir).filter((d) => existsSync(join(packsDir, d, 'pack.json')));
const cards = [];
for (const b of books) {
  const pack = JSON.parse(readFileSync(join(packsDir, b, 'pack.json'), 'utf8'));
  for (const u of pack.units || []) for (const c of u.chapters || []) for (const l of c.lessons || []) {
    for (const a of l.activities || []) {
      if (a.type === 'concept' && a.body) cards.push({ book: b, lesson: l.id, activity: a });
    }
  }
}
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const { chromium } = await playwright();
const root = `${process.env.HOME}/.cache/ms-playwright`;
const bin = existsSync(root)
  ? readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse()
    .map((d) => `${root}/${d}/chrome-linux/chrome`).find((p) => existsSync(p))
  : undefined;
const browser = await chromium.launch({ executablePath: bin, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
await page.goto(`${url}/?x=1`, { waitUntil: 'networkidle' });

const rows = await page.evaluate(async ({ cards, PROGRESS, SHOTS }) => {
  const mod = (await import('/engine/activities/concept.js')).default;
  const out = [];
  for (const { book, lesson, activity } of cards) {
    const r = mod.render(activity, {
      submit: () => {}, say: () => {}, sfx: () => {}, markWords: () => {},
      locale: 'en', bookLang: 'en', canGoBack: () => true, progress: () => PROGRESS,
    });
    // Stand in the live shell: the progress bar sits above the stage and steals 59px of the screen.
    const bar = document.createElement('div'); bar.style.height = '59px'; bar.setAttribute('aria-hidden', 'true');
    const stage = document.createElement('div'); stage.className = 'lesson__stage';
    const lesson = document.createElement('div'); lesson.className = 'lesson'; stage.append(r.root); lesson.append(bar, stage);
    const host = document.createElement('div'); host.className = 'app__main'; host.append(lesson);
    document.body.replaceChildren(host);
    // Jump to the top of the conversation and click through every line, measuring each one. The card's own
    // text is what matters: the action bar is pinned, so a bubble that runs under it hides words from the child.
    const next = () => document.querySelector('.activity__actions .btn--primary, .activity__actions .btn--block');
    let worst = 0, worstStep = 0, steps = 0;
    for (;;) {
      const geo = (() => {
        const bar = document.querySelector('.activity__actions');
        const shrink = document.documentElement.scrollHeight - window.innerHeight;
        const off = bar ? bar.getBoundingClientRect().bottom - window.innerHeight : 0;
        return Math.round(Math.max(shrink, off));
      })();
      if (geo > worst) { worst = geo; worstStep = steps; }
      const b = next();
      if (!b || steps > 24) break;
      const label = (b.textContent || '').trim();
      b.click();
      await new Promise((res) => setTimeout(res, 30));
      steps += 1;
      if (!next() || (label.startsWith('Got it'))) break;
    }
    out.push({ book, lesson, id: activity.id, title: activity.title || '', worst, worstStep, steps,
      paragraphs: String(activity.body).split(/\n\s*\n/).length });
  }
  return out;
}, { cards: cards.map((c) => ({ book: c.book, lesson: c.lesson, activity: c.activity })), PROGRESS, SHOTS });

await browser.close();
const bad = rows.filter((r) => r.worst > 4);
if (ALL) for (const r of rows) console.log(`${r.book}/${r.lesson} [${r.id}] steps=${r.steps} paras=${r.paragraphs} overflow=${r.worst}`);
console.log(`concept cards measured: ${rows.length}  over the fold: ${bad.length}  (390x844, progress=${PROGRESS})`);
for (const r of bad.sort((a, b) => b.worst - a.worst)) {
  console.log(`  ${r.book}/${r.lesson} [${r.id}] "${r.title}" step ${r.worstStep}: +${r.worst}px (${r.paragraphs} paragraphs)`);
}
if (errors.length) console.log(`page errors: ${errors.slice(0, 3).join(' | ')}`);
process.exit(bad.length ? 1 : 0);
