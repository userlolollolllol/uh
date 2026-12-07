// node work/beasts.mjs <preset,preset|all|'{json spec}'> out.png [t]   contact sheet of monsters: 5 camera angles each (rows), tentacles posed at time t seconds
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve('web'), [names, out, t] = [process.argv[2] || 'all', process.argv[3] || 'beasts.png', process.argv[4] || '0'];
const srv = http.createServer((q, r) => { fs.readFile(path.join(root, q.url.split('?')[0]), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': q.url.includes('.js') ? 'text/javascript' : 'text/html' }); r.end(d); }); }).listen(0);
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1500, height: 400 } });
pg.on('pageerror', (e) => { console.log('PAGEERR', e.message); process.exit(2); }); pg.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); });
await pg.goto(`http://localhost:${srv.address().port}/beasttest.html?n=${encodeURIComponent(names)}&t=${t}`); await pg.waitForFunction('window.done', null, { timeout: 120000 });
const h = await pg.evaluate('document.body.scrollHeight'); await pg.setViewportSize({ width: 1500, height: h });
await pg.screenshot({ path: out, fullPage: true }); await b.close(); srv.close(); console.log('wrote', out);
