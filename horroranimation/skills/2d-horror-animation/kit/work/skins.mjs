// node work/skins.mjs [frame] [mode]  -> stills/skins/<skin>.jpg : the same rule moment in every on-screen rule skin (pick the one that fits the setting)
import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
const root = path.resolve('web'), { W, H } = await import(pathToFileURL(path.join(root, 'config.js')).href);
const frame = Number(process.argv[2] || 235), types = { '.js': 'text/javascript', '.html': 'text/html' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
const b = await chromium.launch({ args: process.env.SWIFTSHADER ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--ignore-gpu-blocklist', '--enable-gpu'] });
const pg = await b.newPage({ viewport: { width: W, height: H } });
pg.on('pageerror', (e) => console.log('PAGEERR', e.message));
await pg.goto(`http://localhost:${srv.address().port}/index.html${[process.env.MODE && "mode=" + process.env.MODE, process.env.STORY && "story=" + process.env.STORY].filter(Boolean).map((x, i) => (i ? "&" : "?") + x).join("")}`); await pg.waitForFunction('window.ready', null, { timeout: 180000 });
fs.mkdirSync('stills/skins', { recursive: true });
const names = await pg.evaluate(() => window.SKINS);
for (const s of names) { const d = await pg.evaluate(([s, f]) => { window.UI_SKIN = s; window.renderFrame(f); return document.querySelector('canvas').toDataURL('image/jpeg', 0.9); }, [s, frame]); fs.writeFileSync(`stills/skins/${s}.jpg`, Buffer.from(d.split(',')[1], 'base64')); console.log('skin', s); }
await b.close(); srv.close();
