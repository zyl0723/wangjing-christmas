import { chromium } from 'file:///E:/Projects/ChristmasGift-WangJing/working/browser/node_modules/playwright-core/index.mjs';
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
page.on('console', m => console.log('CONSOLE', m.type(), m.text()));
page.on('pageerror', e => console.log('PAGEERROR', e.stack || e.message));
await page.goto('http://127.0.0.1:4173/#cover', { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
const result = await page.evaluate(() => {
  const e = document.querySelector('#cover-title');
  const anims = e.getAnimations();
  return {
    class: e.className,
    opacity: getComputedStyle(e).opacity,
    transform: getComputedStyle(e).transform,
    anim: anims.map(a => ({playState:a.playState,currentTime:a.currentTime,startTime:a.startTime,rate:a.playbackRate,keyframes:a.effect.getKeyframes(),timing:a.effect.getTiming(),composite:a.effect.composite, target:a.effect.target?.id}))
  };
});
console.log(JSON.stringify(result,null,2));
await browser.close();
