// node work/dread_paint.mjs out.png [kinds] [dmg list] [text]   proof sheet of the rule-object painters (2D canvas only, no WebGL needed)
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve('web'), [out, kinds = '', dmg = '0,0.5,1', text = ''] = process.argv.slice(2), types = { '.js': 'text/javascript', '.html': 'text/html' };
const srv = http.createServer((q, r) => { fs.readFile(path.join(root, q.url.split('?')[0]), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1400, height: 1000 } }); pg.on('pageerror', (e) => { console.log('PAGEERR', e.message); process.exit(2); });
await pg.goto(`http://localhost:${srv.address().port}/dreadtest.html?dmg=${dmg}${kinds ? '&kinds=' + kinds : ''}${text ? '&text=' + encodeURIComponent(text) : ''}`); await pg.waitForFunction('window.done', null, { timeout: 30000 });
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); await (await pg.$('canvas')).screenshot({ path: out }); await b.close(); srv.close(); console.log('wrote', out);
