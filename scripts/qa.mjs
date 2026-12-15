import { chromium } from 'file:///E:/Projects/ChristmasGift-WangJing/working/browser/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';

const OUT = 'E:/Projects/ChristmasGift-WangJing/previews';
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
const results = [];

async function run(name, viewport, mobile) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, reducedMotion: 'no-preference' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('requestfailed', r => errors.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));
  await page.goto('http://127.0.0.1:4173/#cover', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1300);
  await page.screenshot({ path: `${OUT}/${name}-01-cover.png` });
  results.push({ name, step: 'cover', data: await page.evaluate(() => ({ scene: document.body.dataset.scene, scrollW: document.documentElement.scrollWidth, innerW: innerWidth })) });

  await page.locator('[data-next="globe"]').click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/${name}-02-globe.png` });
  await page.locator('#shakeButton').click();
  await page.waitForTimeout(1100);
  await page.screenshot({ path: `${OUT}/${name}-03-globe-wish.png` });

  await page.locator('[data-next="letter"]').click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/${name}-04-letter-closed.png` });
  await page.locator('#letterButton').click();
  await page.waitForTimeout(1100);
  await page.screenshot({ path: `${OUT}/${name}-05-letter-open.png` });
  results.push({ name, step: 'letter', data: await page.evaluate(() => ({ expanded: document.querySelector('#letterButton').getAttribute('aria-expanded'), toTreeDisabled: document.querySelector('#toTreeButton').disabled })) });

  await page.locator('#toTreeButton').click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/${name}-06-tree-unlit.png` });
  const stageInfo = await page.evaluate(() => {
    const stage = document.querySelector('#treeStage').getBoundingClientRect();
    const scene = document.querySelector('#scene-tree');
    const controls = document.querySelector('.tree-controls').getBoundingClientRect();
    const hint = document.querySelector('.tree-hint').getBoundingClientRect();
    return { innerH: innerHeight, stage: [stage.x,stage.y,stage.width,stage.height], sceneScrollH: scene.scrollHeight, sceneClientH: scene.clientHeight, controlsBottom: controls.bottom, hintBottom: hint.bottom };
  });
  results.push({ name, step: 'tree-layout', data: stageInfo });

  await page.locator('.naiwa-four').click({ force: true });
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${OUT}/${name}-07-tree-naiwa.png` });
  await page.locator('#lightTreeButton').click();
  await page.waitForTimeout(3400);
  await page.screenshot({ path: `${OUT}/${name}-08-tree-lit.png` });
  results.push({ name, step: 'tree-lit', data: await page.evaluate(() => ({ lit: document.querySelector('#treeStage').classList.contains('is-lit'), wishDisabled: document.querySelector('#wishButton').disabled, toast: document.querySelector('#naiwaToast').textContent })) });

  await page.locator('#wishButton').click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/${name}-09-wish-modal.png` });
  results.push({ name, step: 'modal', data: await page.evaluate(() => ({ open: document.querySelector('#wishModal').classList.contains('is-open'), modalRect: (() => { const r=document.querySelector('.wish-dialog').getBoundingClientRect(); return [r.x,r.y,r.width,r.height,r.bottom,innerHeight]; })() })) });
  await page.locator('.modal-close').click();
  await page.waitForTimeout(300);
  results.push({ name, step: 'errors', data: errors });
  await context.close();
}

await run('mobile390', { width: 390, height: 844 }, true);
await run('mobile360', { width: 360, height: 640 }, true);
await run('desktop', { width: 1440, height: 900 }, false);
console.log(JSON.stringify(results, null, 2));
await browser.close();

