// node work/floor.mjs '<json spec>' <outdir>    preview a floor plan: plan.jpg (from above) + walk.jpg (down the corridor) + a printed list of every size / layout warning.
// spec: {"rooms":[{"id":"r1","kind":"bedroom","w":4,"d":4,"small":"why","end":"w"}], "corridor":{"kind":"hallway","width":2}, "seed":3, "mood":"abandoned"}
// Fix every "ROOM TOO SMALL" / "LAYOUT" line before building the real set (STRICT-RULES G).
import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve('web'), spec = process.argv[2] || '{"rooms":[{"id":"lobby","kind":"lobby","end":"w"},{"id":"r1","kind":"bedroom"},{"id":"r2","kind":"bedroom"},{"id":"bath","kind":"bathroom"},{"id":"office","kind":"office"},{"id":"closet","kind":"closet","side":"s"}]}', out = process.argv[3] || 'stills/floor';
fs.mkdirSync(out, { recursive: true });
const types = { '.js': 'text/javascript', '.html': 'text/html' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
const args = process.env.SWIFTSHADER ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--ignore-gpu-blocklist', '--enable-gpu'];
const b = await chromium.launch({ args }); const pg = await b.newPage({ viewport: { width: 1600, height: 1000 } });
pg.on('pageerror', (e) => { console.log('PAGEERR', e.message); process.exit(2); }); pg.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 300)); });
await pg.goto(`http://localhost:${srv.address().port}/floorview.html`); await pg.waitForFunction('window.ready', null, { timeout: 120000 });
const res = await pg.evaluate((s) => window.buildPlan(JSON.parse(s)), spec);
console.log('rooms:', res.rooms.map((r) => `${r.id} (${r.kind}) ${r.size[0]} x ${r.size[1]} m`).join(' | '));
for (const w of res.warnings) console.log(w.slice(0, 400)); for (const l of res.layout) console.log(l);
for (const [name, fn] of [['plan', 'showPlan'], ['walk', 'showWalk']]) { const d = await pg.evaluate((f) => window[f](), fn); fs.writeFileSync(path.join(out, name + '.jpg'), Buffer.from(d.split(',')[1], 'base64')); }
console.log('wrote', path.join(out, 'plan.jpg'), path.join(out, 'walk.jpg')); await b.close(); srv.close();
