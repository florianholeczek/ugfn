// Thumbnails for the "Structure of the article" slide (learning path), captured from the article itself:
//   front/public/present/path/{tetris,flow,reward,continuous}.jpg, the sections' main figures at 2x.
// The other stops use existing images (path/tldr.svg from the poster, run3-final.png, pg-flow.png).
// Usage: node article-assets.mjs   (needs the site at BASE_URL, default http://localhost:8000)
import { launch, sleep, BASE_URL } from './lib.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public/present/path');
fs.mkdirSync(OUT, { recursive: true });

const page = await launch({ width: 1600, height: 900, dpr: 2 });
await page.goto(BASE_URL + '/', 7000);

// ---- thumbnails ----
async function grab(name, selector, pad = 10) {
  await page.evaluate(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center'})`);
  await sleep(800);
  const r = await page.evaluate(`(()=>{const b=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return {x:b.x,y:b.y+scrollY,width:b.width,height:b.height};})()`);
  const s = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 90,
    clip: { x: r.x - pad, y: r.y - pad, width: r.width + 2 * pad, height: r.height + 2 * pad, scale: 1 } });
  fs.writeFileSync(path.join(OUT, name), Buffer.from(s.data, 'base64'));
  console.log(name, Math.round(r.width), '×', Math.round(r.height));
}
await grab('flow.jpg', '.dag-svg');
await grab('reward.jpg', '#chart');

// Tetris: start the game and let a few pieces land
await page.evaluate(`document.querySelector('.A_centerwrap').scrollIntoView({block:'center'})`);
await sleep(800);
const start = await page.center(`[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Start Game')`);
await page.click(start.x, start.y, 10);
await sleep(9000);
await page.evaluate(`[...document.querySelectorAll('button')].find(b=>/pause game/i.test(b.textContent))?.click()`);
await sleep(500);
await grab('tetris.jpg', '.A_centerwrap');

// Continuous plane in the "sampling" view, mid-trajectory
await page.evaluate(`document.querySelector('#DC_discrete_plot').scrollIntoView({block:'start'}); window.scrollBy(0,-60)`);
await sleep(800);
const next = await page.evaluate(`(()=>{const r=document.querySelectorAll('.DC-side-button')[1].getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+300};})()`);
await page.click(next.x, next.y, 10);
await sleep(5500);
await grab('continuous.jpg', '#DC_continuous_plot', 0);
page.close();
