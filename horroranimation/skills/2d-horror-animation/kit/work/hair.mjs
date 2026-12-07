// node work/hair.mjs <out.png> [styles] [view] [detail] [extra query]   hair line-up (heads). Styles = comma list (default: all). view 0|45|90|135|180. detail 0|1|2 = close-up level.
// e.g.  node work/hair.mjs stills/hair.png braid,sidebraid,twinbraids,crownbraid 0 2 "cols=4&col=%232a1a12"
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve('web'), [out, styles = '', view = '0', detail = '0', extra = ''] = process.argv.slice(2);
const types = { '.js': 'text/javascript', '.html': 'text/html' };
const srv = http.createServer((q, r) => { fs.readFile(path.join(root, q.url.split('?')[0]), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 2400, height: 1400 } });
pg.on('pageerror', (e) => { console.log('PAGEERR', e.message); process.exit(2); }); pg.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 300)); });
await pg.goto(`http://localhost:${srv.address().port}/hairtest.html?view=${view}&detail=${detail}${styles ? '&styles=' + styles : ''}${extra ? '&' + extra : ''}`); await pg.waitForFunction('window.done', null, { timeout: 90000 });
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); await (await pg.$('canvas')).screenshot({ path: out }); await b.close(); srv.close(); console.log('wrote', out);
