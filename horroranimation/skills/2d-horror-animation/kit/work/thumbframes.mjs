// node work/thumbframes.mjs  -> thumb/bg_A.jpg, thumb/bg_B.jpg (story frames re-shot with thumbnail cameras)
import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve('web');
import { pathToFileURL } from 'url';
const { W, H } = await import(pathToFileURL(path.join(root, 'config.js')).href);
const types = { '.js': 'text/javascript', '.html': 'text/html' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
const b = await chromium.launch({ args: process.env.SWIFTSHADER ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--ignore-gpu-blocklist', '--enable-gpu'] });
const pg = await b.newPage({ viewport: { width: W, height: H } });
pg.on('pageerror', (e) => console.log('PAGEERR', e.message));
await pg.goto(`http://localhost:${srv.address().port}/index.html${[process.env.MODE && "mode=" + process.env.MODE, process.env.STORY && "story=" + process.env.STORY].filter(Boolean).map((x, i) => (i ? "&" : "?") + x).join("")}`);
await pg.waitForFunction('window.ready', null, { timeout: 120000 });
const SHOTS = {
  A: { f: 1550, cam: { pos: [-0.2, 1.5, 0.35], look: [-1.3, 1.55, -2.6], fov: 34, roll: 0 } },   // the figure behind her, room above for text
  B: { f: 700, cam: { pos: [-1.7, 1.28, -0.65], look: [-2.0, 1.1, -1.25], fov: 30, roll: 0 } },   // the bell in the dark
};
for (const [k, s] of Object.entries(SHOTS)) {
  const data = await pg.evaluate(({ f, cam }) => { window.camOverride = cam; window.noUI = true; window.renderFrame(f); window.renderFrame(f); return document.querySelector('canvas').toDataURL('image/jpeg', 0.95); }, s);
  fs.writeFileSync(`thumb/bg_${k}.jpg`, Buffer.from(data.split(',')[1], 'base64'));
  console.log('wrote', k);
}
await b.close(); srv.close();
