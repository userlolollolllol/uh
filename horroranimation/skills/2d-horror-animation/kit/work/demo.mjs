// node work/demo.mjs <outdir>   demo stills: doll + ball + seated person seen from several camera positions (shows the view switching)
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve('web'), out = process.argv[2] || 'stills/demo'; fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, r) => { fs.readFile(path.join(root, q.url.split('?')[0]), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': q.url.includes('.js') ? 'text/javascript' : 'text/html' }); r.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
pg.on('pageerror', (e) => { console.log('PAGEERR', e.message); process.exit(2); });
await pg.goto(`http://localhost:${srv.address().port}/index.html`); await pg.waitForFunction('window.ready', null, { timeout: 180000 });
const C0 = [-0.3, 0, -2.0], R = 1.9, shots = [['front', 25], ['side', 85], ['back', 150]].map(([n, a]) => [n, [C0[0] + R * Math.sin(a * Math.PI / 180), 1.25, C0[2] + R * Math.cos(a * Math.PI / 180)]]);
for (const [name, cp] of shots) {
  const data = await pg.evaluate(async ([cp]) => {
    const S = await import('./sprites.js'); const P = [-0.3, 0, -2.0]; window.ONLY_EXTRA = true;
    window.EXTRA = [S.spriteActor('doll', 'doll', [P[0] - 0.55, 0, P[2] + 0.2], { heading: 0.0, dress: '#6a2a3a' }), S.spriteActor('ball', 'ball', [P[0] + 0.55, 0, P[2] + 0.3], { roll: 0.8 }),
      { id: 'sit', kind: 'char', pos: [P[0], 0, P[2] - 0.5], res: 'hi', seed: 3, s: 0.9, heading: 0.0, ground: 0, spec: { outfit: 'mara', expr: 'nervous', armL: 'seat', armR: 'seat', sit: true, seed: 5 } }];
    window.camOverride = { pos: cp, look: [P[0], 0.9, P[2]], fov: 46, roll: 0 }; window.renderFrame(200, { noUI: true });
    return document.querySelector('canvas').toDataURL('image/jpeg', 0.92); }, [cp]);
  fs.writeFileSync(path.join(out, name + '.jpg'), Buffer.from(data.split(',')[1], 'base64')); console.log(name);
}
await b.close(); srv.close();
