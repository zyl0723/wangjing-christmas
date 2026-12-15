import { chromium } from 'file:///E:/Projects/ChristmasGift-WangJing/working/browser/node_modules/playwright-core/index.mjs';
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
page.on('console', m => console.log('CONSOLE', m.type(), m.text()));
page.on('pageerror', e => console.log('PAGEERROR', e.stack || e.message));
await page.goto('http://127.0.0.1:4173/#cover', { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
const info = await page.evaluate(() => {
  const sel = s => { const e=document.querySelector(s); if(!e) return null; const c=getComputedStyle(e), r=e.getBoundingClientRect(); return {cls:e.className, display:c.display, visibility:c.visibility, opacity:c.opacity, position:c.position, inset:c.inset, z:c.zIndex, rect:[r.x,r.y,r.width,r.height], color:c.color, overflow:c.overflow, transform:c.transform, anim:c.animationName, delay:c.animationDelay, dur:c.animationDuration, play:c.animationPlayState, timelines:(document.getAnimations?.()||[]).map(a=>({state:a.playState,time:a.currentTime,effect:a.effect?.getComputedTiming?.()})).slice(0,8)}; };
  return {inner:[innerWidth,innerHeight], scene:sel('#scene-cover'), grid:sel('.cover-grid'), title:sel('#cover-title'), main:sel('#scenes'), sound:sel('#soundToggle'), body:document.body.dataset.scene, html:document.querySelector('#scene-cover')?.outerHTML.slice(0,200)};
});
console.log(JSON.stringify(info,null,2));
await page.screenshot({ path: 'E:/Projects/ChristmasGift-WangJing/previews/pw-cover.png' });
await browser.close();

