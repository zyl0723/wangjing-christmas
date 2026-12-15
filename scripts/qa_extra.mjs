import { chromium } from 'file:///E:/Projects/ChristmasGift-WangJing/working/browser/node_modules/playwright-core/index.mjs';
const OUT='E:/Projects/ChristmasGift-WangJing/previews';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const report={};

// 1. Interaction edge cases over HTTP
{
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const page=await ctx.newPage(); const errors=[];
  page.on('pageerror',e=>errors.push(e.message)); page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.goto('http://127.0.0.1:4173/#globe',{waitUntil:'networkidle'}); await page.waitForTimeout(900);
  const fortunes=[];
  for(let i=0;i<4;i++){ await page.locator('#shakeButton').click(); await page.waitForTimeout(1050); fortunes.push(await page.locator('#fortuneText').innerText()); }
  report.globe={fortunes,unique:new Set(fortunes).size};
  await page.locator('#soundToggle').click(); await page.waitForTimeout(300);
  report.sound={pressed:await page.locator('#soundToggle').getAttribute('aria-pressed')};
  await page.locator('#soundToggle').click();
  await page.locator('[data-go="letter"]').click(); await page.waitForTimeout(750);
  await page.locator('#letterButton').click(); await page.waitForTimeout(900);
  await page.locator('#replayLetterButton').click(); await page.waitForTimeout(250);
  report.letter={openAfterReplay:await page.locator('#letterButton').evaluate(e=>e.classList.contains('is-open')),treeDisabled:await page.locator('#toTreeButton').isDisabled()};
  await page.locator('#letterButton').click(); await page.waitForTimeout(800);
  await page.locator('#toTreeButton').click(); await page.waitForTimeout(850);
  await page.locator('#lightTreeButton').click(); await page.waitForTimeout(3300);
  const bulbs=await page.locator('.bulb').evaluateAll(els=>els.slice(0,4).map(e=>({fill:getComputedStyle(e).fill,opacity:getComputedStyle(e).opacity,filter:getComputedStyle(e).filter})));
  await page.screenshot({path:`${OUT}/mobile390-tree-lit-final.png`});
  await page.locator('.naiwa-one').click({force:true}); await page.waitForTimeout(250);
  report.tree={lit:await page.locator('#treeStage').evaluate(e=>e.classList.contains('is-lit')),bulbs,toast:await page.locator('#naiwaToast').innerText()};
  await page.locator('#wishButton').click(); await page.waitForTimeout(500);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  report.modal={closedByEscape:!(await page.locator('#wishModal').evaluate(e=>e.classList.contains('is-open')))};
  report.errors=errors; await ctx.close();
}

// 2. Local file:// load
{
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const page=await ctx.newPage(); const errors=[];
  page.on('pageerror',e=>errors.push(e.message)); page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('requestfailed',r=>errors.push(r.url()));
  await page.goto('file:///E:/Projects/ChristmasGift-WangJing/site/index.html#cover'); await page.waitForTimeout(1200);
  await page.screenshot({path:`${OUT}/file-preview-cover.png`});
  report.file={title:await page.title(),coverVisible:await page.locator('#cover-title').isVisible(),naiwaLoaded:await page.locator('.naiwa-one img').evaluate(img=>img.complete&&img.naturalWidth>0),errors};
  await ctx.close();
}

// 3. Offline PWA shell after install
{
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const page=await ctx.newPage(); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'});
  await page.evaluate(async()=>{ if('serviceWorker' in navigator) await navigator.serviceWorker.ready; });
  await page.waitForTimeout(800); await page.reload({waitUntil:'networkidle'}); await page.waitForTimeout(500);
  await ctx.setOffline(true); await page.reload({waitUntil:'domcontentloaded'}); await page.waitForTimeout(1200);
  report.offline={title:await page.title(),coverVisible:await page.locator('#cover-title').isVisible(),naiwaLoaded:await page.locator('.naiwa-one img').evaluate(img=>img.complete&&img.naturalWidth>0),errors};
  await ctx.close();
}
console.log(JSON.stringify(report,null,2));
await browser.close();
