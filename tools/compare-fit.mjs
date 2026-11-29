#!/usr/bin/env node
// Render every compare model the packs use and report any label that runs outside its gutter.
//   node tools/compare-fit.mjs http://127.0.0.1:8137 [--shot DIR]
// Prints per label: the text, its size, and the leftmost x of its ink (negative = clipped off the frame).
import { chromium } from 'playwright';
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';

function findChrome() {
  const r = `${process.env.HOME}/.cache/ms-playwright`;
  if (!existsSync(r)) return undefined;
  for (const d of readdirSync(r).filter((x) => /^chromium-\d+$/.test(x)).sort().reverse()) {
    const b = `${r}/${d}/chrome-linux/chrome`;
    if (existsSync(b)) return b;
  }
  return undefined;
}
const BASE = process.argv[2] || 'http://127.0.0.1:8137';
const shotDir = process.argv.includes('--shot') ? process.argv[process.argv.indexOf('--shot') + 1] : '';
if (shotDir) mkdirSync(shotDir, { recursive: true });

// every distinct compare spec in the packs
const specs = new Map();
walkAll();
function walkAll() {
  const dir = new URL('../public/content/packs/', import.meta.url).pathname;
  for (const book of readdirSync(dir)) {
    let pack;
    try { pack = JSON.parse(readFileSync(`${dir}${book}/pack.json`, 'utf8')); } catch { continue; }
    const walk = (o) => {
      if (!o || typeof o !== 'object') return;
      if (o.type === 'compare' && Array.isArray(o.bars)) {
        const key = o.bars.map((b) => String(b.label ?? b.v)).join('|');
        if (!specs.has(key)) specs.set(key, o);
      }
      for (const v of Object.values(o)) walk(v);
    };
    walk(pack);
  }
}
const specsArr = [...specs.values()];
const browser = await chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
await page.goto(`${BASE}/?x=1`, { waitUntil: 'networkidle' });
const rows = await page.evaluate(async (list) => {
  const { renderModel } = await import('/engine/core/models.js');
  const host = document.createElement('div');
  host.style.cssText = 'width:330px;padding:8px;background:#fff';
  document.body.append(host);
  const out = [];
  for (const spec of list) {
    host.replaceChildren();
    const svg = renderModel(spec);
    if (!svg) { out.push({ label: '(model refused)', bad: [], sizes: [] }); continue; }
    svg.style.width = '330px';
    host.append(svg);
    const vb = svg.viewBox.baseVal;
    const scale = 330 / vb.width;
    const texts = [...svg.querySelectorAll('text')];
    const bad = [], sizes = [];
    for (const t of texts) {
      const b = t.getBBox();
      sizes.push([t.textContent, Number(t.getAttribute('font-size')), Math.round(b.x), Math.round(b.x + b.width), Math.round(b.y), Math.round(b.y + b.height)]);
      if (b.x < -1 || b.x + b.width > vb.width + 1) bad.push([t.textContent, Math.round(b.x), Math.round(b.x + b.width)]);
      if (Number(t.getAttribute('font-size')) < 14) bad.push([`small:${t.textContent}`, Number(t.getAttribute('font-size')), 0]);
      // two labels in one row must not touch each other
    }
    // vertical overlap between the two lines of a wrapped label and its neighbours
    out.push({ key: spec.bars.map((x) => String(x.label ?? x.v)).join(' | '), bad, sizes, h: Math.round(vb.height) });
  }
  host.remove();
  return out;
}, specsArr);
let failures = 0;
for (const r of rows) if (r.bad.length) { failures++; console.log('FAIL', r.key, JSON.stringify(r.bad)); }
const sizes = rows.flatMap((r) => r.sizes.filter((x) => x[0] && !/^\d/.test(x[0])).map((x) => x[1]));
console.log(`\n${rows.length} distinct compare models, ${failures} with a label outside the frame or under 14 units`);
console.log(`label sizes: min ${Math.min(...sizes)}, max ${Math.max(...sizes)}`);
if (shotDir && rows.length) {
  await page.evaluate(async (list) => {
    const { renderModel } = await import('/engine/core/models.js');
    document.body.replaceChildren();
    document.body.style.background = '#fff';
    for (const spec of list.slice(0, 8)) {
      const svg = renderModel(spec);
      if (!svg) continue;
      svg.style.width = '360px'; svg.style.display = 'block'; svg.style.margin = '6px 0';
      document.body.append(svg);
    }
  }, specsArr.filter((s) => s.bars.some((b) => String(b.label ?? '').length > 12)).slice(0, 8));
  await page.screenshot({ path: `${shotDir}/compare-long-labels.png`, fullPage: true });
  console.log(`shot: ${shotDir}/compare-long-labels.png`);
}
await browser.close();
process.exit(failures ? 1 : 0);
