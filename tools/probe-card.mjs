#!/usr/bin/env node
// Read the feedback a child actually sees on a named MCQ card (#175).
// usage: node tools/probe-card.mjs <book> <lesson> "<prompt fragment>" "<option fragment>"
import { chromium, devices } from 'playwright';
import { existsSync, readdirSync } from 'node:fs';
function findChrome(){const root=`${process.env.HOME}/.cache/ms-playwright`;if(!existsSync(root))return undefined;for(const d of readdirSync(root).filter(x=>/^chromium-\d+$/.test(x)).sort().reverse()){const b=`${root}/${d}/chrome-linux/chrome`;if(existsSync(b))return b;}return undefined;}
const [book, lesson, promptFrag, optionFrag] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: findChrome() });
const ctx = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true, userAgent: devices['iPhone 13'].userAgent });
const page = await ctx.newPage();
await page.goto(`http://127.0.0.1:8141/#/lesson/${book}/${lesson}`, { waitUntil:'networkidle' });
await page.waitForTimeout(1200);
for (let i=0;i<40;i++){
  const prompt=(await page.locator('.activity__prompt').first().textContent().catch(()=>''))||'';
  const opts=await page.locator('.option:visible').allTextContents().catch(()=>[]);
  if (prompt.includes(promptFrag) && opts.length){
    const target=page.locator('.option:visible').filter({hasText:optionFrag}).first();
    await target.click(); await page.waitForTimeout(1200);
    const body=(await page.locator('.sheet__body, .sheet, .explain__answer').first().textContent().catch(()=>'(no sheet)'))||'';
    console.log('CARD:', prompt.trim());
    console.log('OPTIONS:', JSON.stringify(opts));
    console.log('FEEDBACK:', body.replace(/\s+/g,' ').trim().slice(0,320));
    await page.screenshot({ path:'/tmp/card.png' });
    console.log('shot /tmp/card.png');
    await browser.close(); process.exit(0);
  }
  // answer whatever is on screen and move on
  const o=page.locator('.option:visible, .tf-btn:visible').first();
  if (await o.count()){ await o.click().catch(()=>{}); await page.waitForTimeout(400); }
  const barText=await page.locator('.activity__actions button').last().textContent().catch(()=>'');
  const last=page.locator('.activity__actions button').last();
  if (await last.count()){ await last.click({timeout:6000}).catch(()=>{}); }
  else if (/Check|Compare|Reveal/i.test(barText||'')) { await last.click({timeout:6000}).catch(()=>{}); }
  await page.waitForTimeout(700);
}
console.log('never reached the card');
await browser.close();
