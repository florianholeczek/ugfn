// Fallback PDF of the talk: one page per slide (at its last build step), extra pages where a step changes
// the figure, and video slides paused at a few moments. Screenshots of the real present.html, 1.5x.
// Usage: node export-pdf.mjs [out=front/presentation-fallback.pdf]
// Needs the site running (BASE_URL, default http://localhost:8000) and `npm run build` done.
import { launch, frameDir, sleep, BASE_URL } from './lib.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(process.argv[2] || path.join(here, '../../presentation-fallback.pdf'));
const DPR = 1.5;

// Per-slide overrides (by slide id). Default: last step; videos paused at 15 %, 50 % and 90 % of their length.
//   steps:   which build steps get a page
//   seconds: video pause points in seconds (instead of the default fractions)
//   frac:    video pause points as fractions of the video length
//   wait:    ms to wait before the screenshot (e.g. let an animation run)
const PLAN = {
  rl: { steps: [0, 1] },                       // RL, then GFlowNet
  mcmc: { wait: 7000 },                        // let the MCMC chain and the GFlowNet draw some samples
  dag: { steps: [0, 1, 2] },                   // general formulas, edge s2→s4 (policy), state s4 (flow, loss)
  tetris: { seconds: [0.4, 2.2] },             // candidates shown, chosen piece falling
  continuous: { seconds: [2.6, 6.6, 10.9] },   // first step, mid-trajectory, both trajectories complete
  'pg-train': { frac: [0.1, 0.5, 0.97] },
};

const page = await launch({ width: 1920, height: 1080, dpr: DPR });
await page.goto(BASE_URL + '/present.html', 5000);
const slides = await page.evaluate('window.__present && window.__present.slides');
if (!slides) throw new Error('present.html has no window.__present hook: rebuild the front end (npm run build)');

const dir = frameDir('pdf');
const shots = [];
const shot = async (label) => {
  const file = path.join(dir, `p${String(shots.length).padStart(3, '0')}.jpg`);
  const r = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
  fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  shots.push(file);
  console.log(String(shots.length).padStart(2), label);
};

for (const [i, s] of slides.entries()) {
  const plan = PLAN[s.id] || {};
  for (const step of plan.steps || [s.steps]) {
    await page.evaluate(`window.__present.go(${i}, ${step})`);
    await sleep(plan.wait || 1200);             // fragment transitions take 0.35 s; KaTeX/images settle
    const dur = await page.evaluate(`(async () => { const v = document.querySelector('video');
      if (!v) return 0; if (!(v.duration > 0)) await new Promise(r => v.addEventListener('loadedmetadata', r, { once: true })); return v.duration; })()`);
    if (!dur) { await shot(`${s.title} (step ${step})`); continue; }
    const times = plan.seconds || (plan.frac || [0.15, 0.5, 0.9]).map(f => f * dur);
    for (const t of times) {
      await page.evaluate(`(async () => { const v = document.querySelector('video'); v.pause();
        v.currentTime = ${Math.min(t, dur - 0.05)}; await new Promise(r => v.addEventListener('seeked', r, { once: true })); })()`);
      await sleep(300);
      await shot(`${s.title} (video ${t.toFixed(1)} s)`);
    }
  }
}

// one image per 1920×1080 page; Chrome prints the PDF
const html = path.join(dir, 'pages.html');
fs.writeFileSync(html, `<!doctype html><html><head><style>
  @page { size: 1920px 1080px; margin: 0 } html, body { margin: 0 }
  img { display: block; width: 1920px; height: 1080px; break-after: page }
</style></head><body>${shots.map(f => `<img src="${pathToFileURL(f)}">`).join('')}</body></html>`);
await page.goto(pathToFileURL(html).href, 1500);
const pdf = await page.send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0 });
fs.writeFileSync(OUT, Buffer.from(pdf.data, 'base64'));
page.close();
console.log(`written ${OUT} (${shots.length} pages, ${(fs.statSync(OUT).size / 1e6).toFixed(1)} MB)`);
