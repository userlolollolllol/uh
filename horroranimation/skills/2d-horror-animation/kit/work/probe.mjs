// node work/probe.mjs "<js expression run after window.ready>"  -> prints the result (debug helper)
import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
const root = path.resolve('web');
const { W, H } = await import(pathToFileURL(path.join(root, 'config.js')).href);
const types = { '.js': 'text/javascript', '.html': 'text/html' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
const args = process.env.SWIFTSHADER ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--ignore-gpu-blocklist', '--enable-gpu'];
const b = await chromium.launch({ args });
const pg = await b.newPage({ viewport: { width: W, height: H } });
pg.on('pageerror', (e) => console.log('PAGEERR', e.message));
pg.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 300)); });
await pg.goto(`http://localhost:${srv.address().port}/index.html${[process.env.MODE && "mode=" + process.env.MODE, process.env.STORY && "story=" + process.env.STORY].filter(Boolean).map((x, i) => (i ? "&" : "?") + x).join("")}`);
await pg.waitForFunction('window.ready', null, { timeout: 180000 });
console.log(JSON.stringify(await pg.evaluate(process.argv[2])));
await b.close(); srv.close();
