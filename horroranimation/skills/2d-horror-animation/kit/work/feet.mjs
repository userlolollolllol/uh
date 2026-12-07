// node work/feet.mjs <page> <out.png>  -> screenshot a test page canvas
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve('web'), page = process.argv[2] || 'feettest.html', out = process.argv[3] || 'work/feet/out.png';
const types = { '.js': 'text/javascript', '.html': 'text/html' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 2400, height: 1000 } });
pg.on('pageerror', (e) => console.log('PAGEERR', e.message)); pg.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 300)); });
await pg.goto(`http://localhost:${srv.address().port}/${page}`); await pg.waitForFunction('window.done', null, { timeout: 60000 });
await (await pg.$('canvas')).screenshot({ path: out }); await b.close(); srv.close(); console.log('wrote', out);
