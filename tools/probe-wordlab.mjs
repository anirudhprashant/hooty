#!/usr/bin/env node
/**
 * Word-lab probe (#370): open a lesson, walk to its word-lab card, read what the card actually says.
 *
 *   BASE=http://127.0.0.1:8161 node tools/probe-wordlab.mjs <pack> <lesson> [wordIndex]
 *
 * Prints, per word page: the read-out line a child reads, then taps a wrong meaning and prints the
 * line that follows, with a screenshot of each. A sentence that is not on the card shows up as a
 * "here" with nothing above it and a "read the sentence again" that points at nothing.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';

async function playwright() {
  for (const p of ['playwright', '/home/ubuntu/scrapers/node_modules/playwright/index.mjs']) {
    try { return await import(p); } catch { /* next */ }
  }
  throw new Error('playwright not found');
}
function findChrome() {
  const root = `${process.env.HOME}/.cache/ms-playwright`;
  if (!existsSync(root)) return undefined;
  for (const d of readdirSync(root).filter((x) => /^chromium-\d+$/.test(x)).sort().reverse()) {
    for (const arch of ['chrome-linux/chrome', 'chrome-linux-arm64/chrome']) {
      const bin = `${root}/${d}/${arch}`;
      if (existsSync(bin)) return bin;
    }
  }
  return undefined;
}

const [pack, lesson, idxArg] = process.argv.slice(2);
if (!pack || !lesson) { console.error('usage: probe-wordlab.mjs <pack> <lesson> [wordIndex]'); process.exit(2); }
const BASE = (process.env.BASE || 'http://127.0.0.1:8161').replace(/\/$/, '');
const VW = Number(process.env.VW || 390), VH = Number(process.env.VH || 844);
const OUT = process.env.SHOTS || '/tmp/wordlab';
mkdirSync(OUT, { recursive: true });

// Everything before the target lesson is marked done, so the home call-to-action is the lesson we want:
// a deep link is refused on a fresh device (the pack index is not in memory yet), which is why the walker
// and this probe both enter through the button rather than the address bar.
const pk = JSON.parse(readFileSync(`${process.env.SITE || '.'}/public/content/packs/${pack}/pack.json`, 'utf8'));
const done = {};
outer: for (const u of pk.units || []) {
  for (const c of u.chapters || []) {
    for (const l of c.lessons || []) {
      if (l.id === lesson) break outer;
      done[l.id] = true;
    }
    if (c.boss?.id) done[c.boss.id] = true;   // a chapter's challenge is its own lesson on the trail
  }
}

const { chromium } = await playwright();
const browser = await chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox'] });
const page = await (await browser.newContext({ viewport: { width: VW, height: VH } })).newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
// The app wants a learner on the device before it will show a lesson, the way play-lesson.mjs seeds one.
await page.addInitScript(([pk, dn]) => {
  try {
    localStorage.setItem('sparkle-state-v1', JSON.stringify({
      learners: { me: { name: 'Learner', grade: '3', packId: pk, xp: 0, lessonsDone: dn } },
      activeLearnerId: 'me', savedAt: Date.now(),
    }));
  } catch { /* ignore */ }
}, [pack, done]);
await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1800);
await page.evaluate(() => { const cta = document.querySelector('.big-cta'); if (cta) cta.click(); });
await page.waitForTimeout(1600);

const say = () => page.evaluate(() => {
  const p = document.querySelector('.explore__say:not(.explore__say--sr)');
  return p ? p.textContent.trim() : null;
});

// Walk to the word-lab card. Answer cards first (an option/tile), then press the main button.
let reached = false;
for (let i = 0; i < 80; i++) {
  if (await page.locator('.explore__say').count()) { reached = true; break; }
  if (process.env.TRACE) {
    const st = await page.evaluate(() => {
      const a = document.querySelector('.activity');
      const b = a?.querySelector('.activity__actions .btn--primary, .activity__actions .btn');
      return `${a ? [...a.classList].find((c) => c.startsWith('activity--')) : '(no card)'} | ${(b?.textContent || '').trim()} | ${(a?.querySelector('.activity__prompt')?.textContent || '').trim().slice(0, 40)}`;
    });
    console.log(`  step ${i}: ${st}`);
  }
  const option = page.locator('.option:not([disabled]), .tf-btn:not([disabled]), [data-choice]').first();
  if (await option.count() && await option.isVisible().catch(() => false)) {
    await option.click({ timeout: 1500 }).catch(() => {});
    await page.waitForTimeout(200);
  }
  const main = page.locator('button.btn--primary, button.btn--block, .activity button.btn').last();
  if (await main.count() && await main.isVisible().catch(() => false)) {
    await main.click({ timeout: 2000 }).catch(() => {});
  } else {
    const anyBtn = page.locator('.activity button.btn').last();
    if (await anyBtn.count()) await anyBtn.click({ timeout: 2000 }).catch(() => {});
  }
  await page.waitForTimeout(300);
}
if (!reached) { console.log('never reached a word-lab card'); await browser.close(); process.exit(1); }

const pages = await page.evaluate(() => {
  const n = document.querySelectorAll('.explore__pager').length;
  return n;
});
console.log(`word-lab card reached, pagers=${pages}, viewport ${VW}x${VH}`);

const target = idxArg == null ? null : Number(idxArg);
const seen = [];
const wordPager = page.locator('.explore__pager').first();
const nextTurn = wordPager.locator('.explore__step[aria-label$="next"]').first();
const maxTurns = 4;
for (let w = 0; w < maxTurns; w++) {
  const before = await say();
  seen.push(before);
  if (target == null || w === target) {
    await page.screenshot({ path: `${OUT}/${pack}-${lesson}-word${w}.png` });
    // a wrong meaning: any tile that is not the right one shows the wrong line
    const tiles = page.locator('[data-choice^="meaning:"]');
    const n = await tiles.count();
    let wrongLine = null;
    for (let j = 0; j < n; j++) {
      await tiles.nth(j).click({ timeout: 1500 }).catch(() => {});
      await page.waitForTimeout(250);
      const after = await say();
      if (after && after !== before && /Not this one|यह नहीं/.test(after)) { wrongLine = after; break; }
    }
    console.log(`\nword ${w}\n  card:  ${before}`);
    console.log(`  wrong: ${wrongLine}`);
    await page.screenshot({ path: `${OUT}/${pack}-${lesson}-word${w}-wrong.png` });
    break;
  }
  const dots = await wordPager.locator('.explore__dot').count();
  const active = await page.evaluate(() => {
    const d = [...document.querySelectorAll('.explore__pager')][0];
    const dots = [...(d?.querySelectorAll('.explore__dot') || [])];
    return dots.findIndex((x) => x.getAttribute('aria-current') === 'true' || x.classList.contains('is-on') || x.classList.contains('is-active'));
  });
  await nextTurn.click({ timeout: 1500 }).catch(() => {});
  await page.waitForTimeout(300);
}
console.log('\n', JSON.stringify(seen, null, 1).slice(0, 1200));
if (errors.length) console.log('console errors:', errors.slice(0, 3));
await browser.close();
