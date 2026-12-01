/**
 * How tall is one concept step? Mounts a concept card with a body of a given length and reports how far the
 * page scrolls at 390x844. Used to set STEP_BUDGET in tools/fact-coverage.py.
 *
 *   node tools/step-budget-probe.mjs        # 300/400/460/520/560/650 chars
 *
 * Measured 2026-12-01: 300/400/460 -> 0px, 520 -> 39px, 560 -> 69px, 650 -> 161px. So one spoken step fits
 * to roughly 460 characters; past that a child scrolls to find Next.
 */
import { chromium } from '/home/ubuntu/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1228/chrome-linux/chrome', args: ['--no-sandbox'] }).catch(async () => {
  const { readdirSync, existsSync } = await import('node:fs');
  const root = process.env.HOME + '/.cache/ms-playwright';
  const d = readdirSync(root).filter((x) => /^chromium-\d+$/.test(x)).sort().reverse()[0];
  return chromium.launch({ executablePath: `${root}/${d}/chrome-linux/chrome`, args: ['--no-sandbox'] });
});
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:8127/?x=1', { waitUntil: 'networkidle' });
const words = 'India industrial production boomed during the war British mills supplied goods cotton cloth yarn workers'.
  split(' ');
const body = (n) => { let s = '', i = 0; while (s.length < n) { s += (s ? ' ' : '') + words[i % words.length]; i++; } return s + '.'; };
const out = await page.evaluate(async ({ lens }) => {
  const mod = (await import('/engine/activities/concept.js')).default;
  const words = 'India industrial production boomed during the war British mills supplied goods cotton cloth yarn workers'.split(' ');
  const body = (n) => { let s = '', i = 0; while (s.length < n) { s += (s ? ' ' : '') + words[i % words.length]; i++; } return s + '.'; };
  const res = [];
  for (const n of lens) {
    const r = mod.render({ type: 'concept', id: 'p', title: 'Progress before factories', body: body(n), keyPoints: [] },
      { submit: () => {}, say: () => {}, sfx: () => {}, markWords: () => {}, locale: 'en', bookLang: 'en', canGoBack: () => true, progress: () => 0.5 });
    const bar = document.createElement('div'); bar.style.height = '59px';
    const stage = document.createElement('div'); stage.className = 'lesson__stage';
    const lesson = document.createElement('div'); lesson.className = 'lesson'; stage.append(r.root); lesson.append(bar, stage);
    const host = document.createElement('div'); host.className = 'app__main'; host.append(lesson);
    document.body.replaceChildren(host);
    res.push({ n, h: Math.round(document.documentElement.scrollHeight - window.innerHeight) });
  }
  return res;
}, { lens: [300, 400, 460, 520, 560, 650] });
console.log(out.map((r) => `${r.n} chars -> ${r.h}px`).join('\n'));
await b.close();
