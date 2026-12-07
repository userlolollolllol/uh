// node work/views.mjs "<name | sprite:name>" out.png [sit]   contact sheet of one character/sprite from every camera angle (0,45,90,135,180 and mirrored)
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve('web'), [name, out, sit] = [process.argv[2], process.argv[3], process.argv[4]];
const srv = http.createServer((q, r) => { fs.readFile(path.join(root, q.url.split('?')[0]), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': q.url.includes('.js') ? 'text/javascript' : 'text/html' }); r.end(d); }); }).listen(0);
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 3000, height: 500 } });
pg.on('pageerror', (e) => { console.log('PAGEERR', e.message); process.exit(2); });
await pg.goto(`http://localhost:${srv.address().port}/viewtest.html?${name.includes(',') ? 'row=' : 'n='}${encodeURIComponent(name)}${sit ? '&sit=1' : ''}`); await pg.waitForFunction('window.done');
await pg.screenshot({ path: out, clip: { x: 0, y: 0, width: 3000, height: 500 } }); await b.close(); srv.close();
