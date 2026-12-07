// node work/gallery.mjs <outdir> [name,name|sheets]   (SHEETS=new,newdecals to pick sheets: surfaces decals new newdecals)   renders the model + texture gallery (web/gallery.js) to JPGs so you can LOOK at what you built.
import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
const root = path.resolve('web'), out = process.argv[2] || 'stills/gallery', only = process.argv[3] || '';
const { W, H } = await import(pathToFileURL(path.join(root, 'config.js')).href);
fs.mkdirSync(out, { recursive: true });
const types = { '.js': 'text/javascript', '.html': 'text/html' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
const args = process.env.SWIFTSHADER ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--ignore-gpu-blocklist', '--enable-gpu'];
const b = await chromium.launch({ args }); const pg = await b.newPage({ viewport: { width: W, height: H } });
pg.on('pageerror', (e) => { console.log('PAGEERR', e.message); process.exit(2); }); pg.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 300)); });
await pg.goto(`http://localhost:${srv.address().port}/gallery.html${[only ? 'only=' + only : '', process.env.MODE ? 'mode=' + process.env.MODE : ''].filter(Boolean).map((q, i) => (i ? '&' : '?') + q).join('')}`);
await pg.waitForFunction('window.ready', null, { timeout: 120000 });
const n = await pg.evaluate('window.batches'), names = await pg.evaluate('window.names');
for (let i = 0; i < n; i++) { const d = await pg.evaluate((i) => window.showBatch(i), i); fs.writeFileSync(path.join(out, `props_${i}.jpg`), Buffer.from(d.split(',')[1], 'base64')); console.log(`props_${i}.jpg:`, names.slice(i * 6, i * 6 + 6).join(', ')); }
if (process.env.NOSHEETS) {} else if (!only || only === 'sheets') for (const kind of (process.env.SHEETS || 'surfaces,decals').split(',')) { const np = await pg.evaluate((k) => window.sheetPages(k), kind); for (let p = 0; p < np; p++) { const d = await pg.evaluate(([k, p]) => window.showSheet(k, p), [kind, p]); fs.writeFileSync(path.join(out, `${kind}_${p}.jpg`), Buffer.from(d.split(',')[1], 'base64')); console.log(`${kind}_${p}.jpg`); } }
if (process.env.ROOMS) { const themes = process.env.ROOMS === 'all' ? await pg.evaluate('window.themes') : process.env.ROOMS.split(','); const mood = process.env.MOOD || 'worn'; for (const t of themes) { const r = await pg.evaluate(([t, m]) => window.showRoom(t, m, 7), [t, mood]); fs.writeFileSync(path.join(out, `room_${t}.jpg`), Buffer.from(r.url.split(',')[1], 'base64')); console.log(`room_${t}.jpg placed=${r.rep.placed} skipped=${r.rep.skipped.join(',')}`); } }
if (process.env.BIOMES) { const bs = process.env.BIOMES === 'all' ? await pg.evaluate('window.biomes') : process.env.BIOMES.split(','); for (const t of bs) { const u = await pg.evaluate((t) => window.showGround(t, 3), t); fs.writeFileSync(path.join(out, `ground_${t}.jpg`), Buffer.from(u.split(',')[1], 'base64')); console.log(`ground_${t}.jpg`); } }
await b.close(); srv.close();
