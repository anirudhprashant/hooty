#!/usr/bin/env node
// Measure defect #169: after a checkpoint's answer is revealed, is Next still on the phone screen?
// usage: node tools/probe-169.mjs <book> <lesson> [label]
import { chromium, devices } from 'playwright';
import { existsSync, readdirSync } from 'node:fs';

function findChrome() {
  const root = `${process.env.HOME}/.cache/ms-playwright`;
  if (!existsSync(root)) return undefined;
  for (const d of readdirSync(root).filter((x) => /^chromium-\d+$/.test(x)).sort().reverse()) {
    const bin = `${root}/${d}/chrome-linux/chrome`;
    if (existsSync(bin)) return bin;
  }
  return undefined;
}

const BASE = process.env.BASE || 'http://127.0.0.1:8141/';
const book = process.argv[2];
const lesson = process.argv[3];
const label = process.argv[4] || 'probe';
const url = `${BASE}#/lesson/${book}/${lesson}`;

const browser = await chromium.launch({ executablePath: findChrome() });
const ctx = await browser.newContext({
  viewport: { width: Number(process.env.VW || 390), height: Number(process.env.VH || 844) }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  userAgent: devices['iPhone 13'].userAgent,
});
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);

const where = () => page.evaluate(() => ({
  kind: document.querySelector('.activity')?.className || '(none)',
  prompt: (document.querySelector('.activity__prompt, .explain__box') ? (document.querySelector('.activity__prompt')?.textContent || '').trim().slice(0, 60) : ''),
}));

for (let i = 0; i < 8; i++) {
  const st = await where();
  const isExplain = /activity--explain/.test(st.kind);
  if (isExplain) {
    const ta = page.locator('.explain__box').first();
    if (await ta.count()) {
      await ta.fill('I think the answer is that they travelled from place to place with their animals and goods.');
      await page.waitForTimeout(300);
    }
    // scroll to the top of the card, the way a child arrives
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);
    const before = await page.evaluate(() => {
      const bar = document.querySelector('.activity__actions');
      return { bar: bar ? Math.round(bar.getBoundingClientRect().bottom - innerHeight) : null, scroll: Math.round(scrollY), doc: document.documentElement.scrollHeight };
    });
    const btn = page.locator('.activity__actions button').first();
    const btnText = (await btn.textContent()).trim();
    console.log(`explain found: "${st.prompt}" | button "${btnText}" | before reveal: bar ${before.bar}px vs fold, scroll ${before.scroll}, docH ${before.doc}`);
    await btn.click();
    await page.waitForTimeout(1200); // smooth scroll settles
    const after = await page.evaluate(() => {
      const bar = document.querySelector('.activity__actions');
      const rev = document.querySelector('.explain__reveal');
      const head = document.querySelector('.topbar, .lesson__top, header');
      return {
        bar: bar ? Math.round(bar.getBoundingClientRect().bottom - innerHeight) : null,
        barTop: bar ? Math.round(bar.getBoundingClientRect().top) : null,
        revTop: rev ? Math.round(rev.getBoundingClientRect().top) : null,
        revBottom: rev ? Math.round(rev.getBoundingClientRect().bottom) : null,
        scroll: Math.round(scrollY),
        doc: document.documentElement.scrollHeight,
        headerBottom: head ? Math.round(head.getBoundingClientRect().bottom) : 0,
        lessonBarBottom: Math.round((document.querySelector('.lesson__bar')?.getBoundingClientRect().bottom) ?? -1),
        navShown: !!document.querySelector('.nav') && getComputedStyle(document.querySelector('.nav')).display !== 'none',
        barH: bar ? Math.round(bar.getBoundingClientRect().height) : 0,
        btn: bar ? (bar.querySelector('button')?.textContent || '').trim() : '',
      };
    });
    console.log(`  lesson bar bottom ${after.lessonBarBottom}px, bottom nav ${after.navShown ? 'visible' : 'hidden'}, actions height ${after.barH}px`);
    console.log(`  after reveal: Next bar bottom ${after.bar > 0 ? '+' + after.bar : after.bar}px vs the 844 fold, bar top ${after.barTop}, scrollY ${after.scroll}, reveal top ${after.revTop} (header bottom ${after.headerBottom}), docH ${after.doc}, button "${after.btn}"`);
    console.log(after.bar <= 0 && after.revTop >= after.headerBottom ? '  VERDICT: good - reveal starts under the header and Next is on screen' : '  VERDICT: BAD - ' + (after.bar > 0 ? `Next is ${after.bar}px below the fold` : '') + (after.revTop < after.headerBottom ? ' reveal top tucks under the header' : ''));
    await page.screenshot({ path: `/tmp/${label}-after-reveal.png`, fullPage: false });
    console.log(`  shot /tmp/${label}-after-reveal.png`);
    break;
  }
  // get past an mcq / truefalse on the way in: pick anything, then advance
  const opt = page.locator('.option:not([disabled]), .tf-btn:not([disabled])').first();
  if (await opt.count()) { await opt.click().catch(() => {}); await page.waitForTimeout(500); }
  const next = page.locator('.activity__actions button').last();
  if (!(await next.count())) { console.log('no next button at', JSON.stringify(st)); break; }
  const t = (await next.textContent()).trim();
  await next.click().catch(() => {});
  await page.waitForTimeout(700);
  if (i === 0) console.log(`first step: ${st.kind} -> next "${t}"`);
}
if (errs.length) console.log('page errors:', errs.slice(0, 3));
await browser.close();
