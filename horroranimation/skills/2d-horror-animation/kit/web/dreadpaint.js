// DREADRULES rule-object painters (v0.14): one canvas painter per object that can carry a rule. Pure 2D canvas, no three.js, so they run in a test page.
//   paint(kind, g, W, H, st)  with st = { text, rules[], typed 0..1, dmg 0..1, corrupt 0..1, glitch: null|string, f, fear 1..10, seed, off, face, reflections, hand }
// DAMAGE IS PERSISTENT: every crack / smear / stain is derived from (seed, index) so the damage at dmg=0.5 is exactly the first half of the damage at dmg=1.
import { corruptText, rr, clamp, lerp } from './dreadcore.js';

export const SIZES = { tv: [512, 384], monitor: [512, 384], clipboard: [420, 560], chalkboard: [640, 320], printer: [380, 520], mirror: [420, 560], intercom: [384, 96], doornote: [300, 400] };
const MONO = '"DejaVu Sans Mono","Courier New",monospace', HAND = '"Comic Sans MS","Segoe Print","Bradley Hand",cursive';
const noise = document.createElement('canvas'); noise.width = 128; noise.height = 96; const ng = noise.getContext('2d'), nd = ng.createImageData(128, 96);
function staticOver(g, W, H, amt, f, tint = [255, 255, 255]) {
  if (amt <= 0.01) return; const d = nd.data;
  for (let i = 0; i < d.length; i += 4) { const v = 255 * rr(i * 0.37, f * 1.7 + 3) * (0.55 + 0.45 * rr(i * 0.011, f)); d[i] = v * tint[0] / 255; d[i + 1] = v * tint[1] / 255; d[i + 2] = v * tint[2] / 255; d[i + 3] = 255 * amt; }
  ng.putImageData(nd, 0, 0); g.save(); g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.drawImage(noise, 0, 0, W, H); g.restore();
}
function lines(g, text, maxW) { const w = text.split(/\s+/), out = []; let cur = ''; for (const x of w) { const t = cur ? cur + ' ' + x : x; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = x; } else cur = t; } if (cur) out.push(cur); return out; }
/** the text the object shows right now: typed-on, corrupted (never heals), or the 2-frame word glitch */
export function shown(st) { let t = st.glitch || st.text || ''; if (!st.glitch && st.corrupt > 0) t = corruptText(t, st.corrupt, st.seed); return t.slice(0, Math.max(0, Math.floor(t.length * clamp(st.typed ?? 1)))); }
/** cracks that spread from one impact point; crack k is always the same line, growth only lengthens it */
export function cracks(g, W, H, seed, dmg, col = 'rgba(235,245,255,0.85)', shade = 'rgba(0,0,0,0.7)') {
  if (dmg <= 0.08) return; const ox = W * (0.28 + 0.44 * rr(1, seed)), oy = H * (0.3 + 0.4 * rr(2, seed)), n = Math.ceil(dmg * 9), grow = clamp(0.35 + dmg * 0.9);
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (let k = 0; k < n; k++) {
    let a = k * 2.399 + rr(k, seed) * 0.7, x = ox, y = oy; const L = (0.22 + 0.55 * rr(k + 9, seed)) * Math.max(W, H) * grow, steps = 8, pts = [[x, y]];
    for (let s = 1; s <= steps; s++) { a += (rr(k * 31 + s, seed) - 0.5) * 0.9; x += Math.cos(a) * L / steps; y += Math.sin(a) * L / steps; pts.push([x, y]); }
    for (const [c, w, o] of [[shade, 4, 1.5], [col, 1.6, 0]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px + o, py + o) : g.moveTo(px + o, py + o))); g.stroke(); }
    if (k % 2 === 0) { const [bx, by] = pts[4]; const ba = a + (rr(k, seed + 4) > 0.5 ? 1 : -1) * 0.8; g.strokeStyle = col; g.lineWidth = 1.1; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(ba) * L * 0.3, by + Math.sin(ba) * L * 0.3); g.stroke(); }
  }
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(ox, oy, 3 + dmg * 5, 0, 7); g.fill(); g.restore();
}
/** something behind the glass: a face-like pair of dark eyes + mouth, rising with damage */
function faceBehind(g, W, H, a, seed) { if (a <= 0.02) return; const cx = W * (0.45 + 0.1 * rr(3, seed)), cy = H * 0.5; g.save(); g.globalAlpha = clamp(a); g.fillStyle = '#000'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * W * 0.07, cy - H * 0.06, W * 0.032, H * 0.075, 0, 0, 7); g.fill(); } g.beginPath(); g.ellipse(cx, cy + H * 0.14, W * 0.05, H * 0.02 + a * H * 0.12, 0, 0, 7); g.fill(); g.globalAlpha = a * 0.5; g.strokeStyle = '#9ad'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy, W * 0.15, H * 0.34, 0, 0, 7); g.stroke(); g.restore(); }
function figure(g, x, y, s, a) { g.save(); g.globalAlpha = a; g.fillStyle = '#05070a'; g.beginPath(); g.ellipse(x, y - 1.55 * s, 0.17 * s, 0.22 * s, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 0.34 * s, y); g.lineTo(x - 0.26 * s, y - 1.32 * s); g.lineTo(x + 0.26 * s, y - 1.32 * s); g.lineTo(x + 0.34 * s, y); g.fill(); g.globalAlpha = a; g.fillStyle = '#e8f6ff'; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(x + e * 0.07 * s, y - 1.56 * s, 0.025 * s, 0.04 * s, 0, 0, 7); g.fill(); } g.restore(); }
const scan = (g, W, H, a = 0.28, step = 4) => { g.fillStyle = `rgba(0,0,0,${a})`; for (let y = 0; y < H; y += step) g.fillRect(0, y, W, 1.5); };
function vign(g, W, H, a = 0.55) { const r = g.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.8); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, `rgba(0,0,0,${a})`); g.fillStyle = r; g.fillRect(0, 0, W, H); }
function tearBands(g, W, H, f, amt) { if (amt <= 0.05) return; const n = 1 + Math.floor(amt * 3); for (let i = 0; i < n; i++) { const y = ((f * 13 + i * 97) % H), h = 6 + 18 * rr(i + f * 0.1), dx = (rr(i, f) - 0.5) * 60 * amt; g.drawImage(g.canvas, 0, y, W, h, dx, y, W, h); } }

const P = {
  tv(g, W, H, st) {
    g.fillStyle = st.off ? '#04060a' : '#0a1218'; g.fillRect(0, 0, W, H);
    if (!st.off) {
      const gl = g.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, W * 0.7); gl.addColorStop(0, `rgba(120,170,200,${0.22 + st.fear * 0.01})`); gl.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H);
      staticOver(g, W, H, clamp(0.05 + st.static * 0.5), st.f, [200, 225, 255]);
      g.font = `bold 20px ${MONO}`; g.fillStyle = 'rgba(200,235,255,0.7)'; g.fillText(st.fear >= 8 ? 'CH ??' : 'CH 03', 22, 34); g.fillText(st.fear >= 6 ? '▮▮ REC' : '▶ PLAY', W - 120, 34);
      const t = shown(st); g.font = `bold ${t.length > 60 ? 27 : 31}px ${MONO}`; g.textAlign = 'center'; const L = lines(g, t || ' ', W * 0.82), y0 = H / 2 - (L.length - 1) * 21;
      L.forEach((s, i) => { for (const [dx, c] of st.fear >= 4 ? [[-3, 'rgba(255,40,60,0.7)'], [3, 'rgba(40,220,255,0.7)']] : []) { g.fillStyle = c; g.fillText(s, W / 2 + dx, y0 + i * 42); } g.fillStyle = st.glitch ? '#ff5a5a' : '#eaf8ff'; g.fillText(s, W / 2, y0 + i * 42); }); g.textAlign = 'left';
      if (st.face) { g.fillStyle = '#e8f0f8'; g.fillRect(0, 0, W, H); faceBehind(g, W, H, 1, st.seed); g.fillStyle = '#000'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(W / 2 + s * 70, H * 0.4, 30, 78, 0, 0, 7); g.fill(); } g.beginPath(); g.ellipse(W / 2, H * 0.74, 26, 118, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(W / 2 + s * 70, H * 0.4, 5, 9, 0, 0, 7); g.fill(); } }
      else faceBehind(g, W, H, (st.dmg - 0.55) * 1.4 * 0.35, st.seed);
      tearBands(g, W, H, st.f, st.dmg * 0.9);
    } else { for (let k = 0; k < st.reflections; k++) figure(g, W * (0.3 + 0.2 * k + 0.05 * rr(k, st.seed)), H * (1.05 + 0.02 * k), H * 0.62, 0.22 + 0.1 * k); const rf = g.createLinearGradient(0, 0, W, H); rf.addColorStop(0, 'rgba(120,150,180,0.14)'); rf.addColorStop(0.5, 'rgba(0,0,0,0)'); rf.addColorStop(1, 'rgba(120,150,180,0.08)'); g.fillStyle = rf; g.fillRect(0, 0, W, H); }
    scan(g, W, H, 0.3); vign(g, W, H, 0.6); cracks(g, W, H, st.seed, st.dmg); if (st.dmg > 0.2) { g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(0, (st.f * 3) % H, W, 14); }
  },
  monitor(g, W, H, st) {
    g.fillStyle = st.off ? '#020503' : '#03110a'; g.fillRect(0, 0, W, H);
    if (!st.off) {
      staticOver(g, W, H, clamp(0.03 + st.static * 0.3), st.f, [120, 255, 170]);
      const tc = (n) => String(Math.floor(n)).padStart(2, '0'), s = Math.floor(st.f / 30); g.font = `bold 20px ${MONO}`; g.fillStyle = '#7dffb0'; g.fillText(`CAM 0${1 + (st.seed % 4)}   03:${tc(s / 60 % 60 + 0)}:${tc(s % 60)}:${tc((st.f % 30))}`, 18, 30); if ((st.f >> 3) & 1 || st.fear > 7) { g.fillStyle = '#ff3040'; g.beginPath(); g.arc(W - 60, 24, 7, 0, 7); g.fill(); g.fillStyle = '#7dffb0'; g.fillText('REC', W - 48, 31); }
      const past = (st.rules || []).slice(-3, -1); g.font = `16px ${MONO}`; g.fillStyle = 'rgba(125,255,176,0.45)'; past.forEach((p, i) => g.fillText('> ' + p.slice(0, 40), 18, 70 + i * 22));
      const t = shown(st); g.font = `bold ${t.length > 60 ? 22 : 26}px ${MONO}`; g.fillStyle = st.glitch ? '#ff6060' : '#b8ffd0'; const L = lines(g, '> ' + t + ((st.f >> 3) & 1 ? '█' : ''), W - 50); L.forEach((s2, i) => g.fillText(s2, 18, 150 + i * 34));
      if (st.dmg > 0.5) { g.fillStyle = 'rgba(0,0,0,0.75)'; g.fillRect(0, H * 0.78, W, 28); g.fillStyle = '#ff5050'; g.font = `bold 20px ${MONO}`; g.fillText('SIGNAL LOSS  ' + (st.fear >= 9 ? 'IT SEES YOU' : '▒▒▒▒'), 18, H * 0.78 + 21); }
      if (st.face) { g.fillStyle = '#d8ffe8'; g.fillRect(0, 0, W, H); faceBehind(g, W, H, 1, st.seed); }
      tearBands(g, W, H, st.f, st.dmg);
    } else for (let k = 0; k < st.reflections; k++) figure(g, W * (0.35 + 0.2 * k), H * 1.05, H * 0.6, 0.2);
    scan(g, W, H, 0.32, 3); vign(g, W, H, 0.55); cracks(g, W, H, st.seed + 3, st.dmg, 'rgba(210,255,225,0.8)');
  },
  clipboard(g, W, H, st) {
    g.fillStyle = '#e9e2cb'; g.fillRect(0, 0, W, H); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(70,50,20,0.16)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#1b1a18'; g.font = `bold 26px ${MONO}`; g.fillText('PATIENT INTAKE', 28, 50); g.fillRect(28, 62, W - 56, 3); g.font = `14px ${MONO}`; g.fillStyle = '#4a463a'; g.fillText('NAME: ' + (st.fear >= 6 ? '__YOU__' : '_________'), 28, 88); g.fillText('DATE: ' + (st.fear >= 8 ? 'TONIGHT' : '__/__/__'), W - 190, 88);
    const rl = [...(st.rules || [])]; if (st.text && rl[rl.length - 1] !== st.text) rl.push(st.text); let y = 126;
    rl.slice(-5).forEach((tx, i, arr) => { const cur = i === arr.length - 1, t = cur ? shown(st) : tx; g.font = `${cur ? 'bold ' : ''}17px ${MONO}`; g.fillStyle = cur ? '#1b1a18' : '#3a362c'; g.strokeStyle = '#2a2820'; g.lineWidth = 2; g.strokeRect(28, y - 15, 18, 18); if (cur || st.dmg > 0.3) { g.beginPath(); g.moveTo(31, y - 6); g.lineTo(36, y); g.lineTo(44, y - 14); g.stroke(); } const L = lines(g, t, W - 100); L.forEach((s, j) => g.fillText(s, 58, y + j * 22)); if (cur) { g.fillStyle = '#9a2a2a'; g.fillRect(58, y + L.length * 22 - 14, Math.min(W - 100, g.measureText(L[L.length - 1] || '').width), 2); } y += L.length * 22 + 26; });
    g.save(); g.filter = 'blur(2.5px)'; for (let k = 0; k < Math.ceil(st.dmg * 7); k++) { g.strokeStyle = `rgba(20,24,40,${0.18 + st.dmg * 0.4})`; g.lineWidth = 8 + rr(k, st.seed) * 10; const yy = 110 + rr(k + 3, st.seed) * (H - 200); g.beginPath(); g.moveTo(40 + rr(k, st.seed + 2) * 100, yy); g.lineTo(W - 40 - rr(k + 1, st.seed + 1) * 90, yy + (rr(k, st.seed + 5) - 0.5) * 30); g.stroke(); } g.restore();
    if (st.dmg > 0.15) { const sx = W * (0.55 + 0.25 * rr(5, st.seed)), sy = H * (0.6 + 0.2 * rr(6, st.seed)), r = 30 + st.dmg * 150, rg = g.createRadialGradient(sx, sy, 4, sx, sy, r); rg.addColorStop(0, `rgba(95,18,22,${0.35 + st.dmg * 0.55})`); rg.addColorStop(0.7, `rgba(80,20,22,${st.dmg * 0.35})`); rg.addColorStop(1, 'rgba(80,20,22,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H); }
    if (st.dmg > 0.4) { const tx = W * 0.72, ty = H * 0.82; g.strokeStyle = 'rgba(40,16,16,0.6)'; g.lineWidth = 1.5; for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(tx, ty, 8 + i * 3.2, 11 + i * 4, 0.3, 0.2, 5.2); g.stroke(); } }
    vign(g, W, H, 0.25);
  },
  chalkboard(g, W, H, st) {
    g.fillStyle = '#1d2924'; g.fillRect(0, 0, W, H); for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(210,220,210,${0.012 + 0.02 * rr(k, st.seed)})`; g.beginPath(); g.ellipse(rr(k + 1, st.seed) * W, rr(k + 2, st.seed) * H, 50 + rr(k, 3) * 120, 14 + rr(k, 4) * 30, rr(k, 5), 0, 7); g.fill(); }
    const t = shown(st); g.font = `bold ${t.length > 60 ? 34 : 40}px ${HAND}`; g.textAlign = 'center'; const L = lines(g, t || ' ', W * 0.86); L.forEach((s, i) => { for (const [dx, a] of [[0, 0.92], [1.2, 0.45]]) { g.fillStyle = `rgba(240,244,236,${a})`; g.fillText(s, W / 2 + dx + (rr(i, st.seed) - 0.5) * 4, H * 0.42 + i * 52 - (L.length - 1) * 24 + dx); } }); g.textAlign = 'left';
    g.fillStyle = 'rgba(235,240,230,0.2)'; for (let i = 0; i < 24; i++) g.fillRect(W * 0.1 + rr(i, st.seed) * W * 0.8, H * 0.5 + rr(i + 9, st.seed) * 120, 2, 8 + rr(i + 4, st.seed) * 38);
    for (let k = 0; k < Math.ceil(st.dmg * 9); k++) { const x0 = rr(k, st.seed) * W, y0 = rr(k + 5, st.seed) * H, a = rr(k + 2, st.seed) * 6.28, l = 80 + st.dmg * 240 * rr(k + 1, st.seed); for (const [c, w, o] of [['rgba(0,0,0,0.6)', 5, 2], [`rgba(235,240,230,${0.35 + st.dmg * 0.4})`, 2, 0]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0 + o, y0 + o); g.bezierCurveTo(x0 + Math.cos(a) * l * 0.3, y0 + Math.sin(a) * l * 0.5, x0 + Math.cos(a + 0.4) * l * 0.7, y0 + Math.sin(a - 0.3) * l * 0.7, x0 + Math.cos(a) * l, y0 + Math.sin(a) * l); g.stroke(); } }
    vign(g, W, H, 0.3);
  },
  printer(g, W, H, st) {
    g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, W, H); g.fillStyle = '#d9d6cc'; for (let y = 0; y < H; y += 16) { g.beginPath(); g.arc(8, y + 8, 3, 0, 7); g.arc(W - 8, y + 8, 3, 0, 7); g.fill(); }
    const t = shown(st); g.font = `bold 21px ${MONO}`; g.fillStyle = '#16181c'; g.fillText('PRINT JOB #' + (4400 + st.seed * 7), 30, 46); g.fillRect(30, 56, W - 60, 2); g.font = `bold ${t.length > 60 ? 21 : 25}px ${MONO}`; lines(g, t || ' ', W - 70).forEach((s, i) => g.fillText(s, 30, 120 + i * 36));
    for (let k = 0; k < Math.ceil(st.dmg * 6); k++) { g.fillStyle = `rgba(10,10,14,${0.05 + st.dmg * 0.13})`; g.fillRect(rr(k, st.seed) * (W - 40), 0, 3 + rr(k + 3, st.seed) * 10, H); }
    if (st.dmg > 0.55) { g.fillStyle = '#060608'; for (let k = 0; k < 7; k++) { const x = (k + 0.5) * W / 7, l = H * (0.12 + 0.3 * (st.dmg - 0.5) * 2 * rr(k, st.seed)); g.beginPath(); g.moveTo(x - 16, H); g.lineTo(x - 7, H - l); g.arc(x, H - l, 7, Math.PI, 0); g.lineTo(x + 16, H); g.fill(); } }
    faceBehind(g, W, H * 0.8, (st.dmg - 0.75) * 2.2 * 0.4, st.seed);
  },
  mirror(g, W, H, st) {
    const b = g.createLinearGradient(0, 0, W, H); b.addColorStop(0, '#2b3a46'); b.addColorStop(0.5, '#141b22'); b.addColorStop(1, '#263440'); g.fillStyle = b; g.fillRect(0, 0, W, H);
    for (let k = 0; k < st.reflections; k++) figure(g, W * (0.3 + 0.22 * k), H * 1.02, H * 0.62, 0.3 - 0.04 * k); if (st.fear >= 6 && st.reflections === 0) figure(g, W * 0.7, H * 1.02, H * 0.6, 0.18);
    const fog = mirror.fog || (mirror.fog = document.createElement('canvas')); fog.width = W; fog.height = H; const fg = fog.getContext('2d'); const fr = fg.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, H * 0.7); fr.addColorStop(0, 'rgba(210,225,235,0.55)'); fr.addColorStop(1, 'rgba(190,205,218,0.78)'); fg.fillStyle = fr; fg.fillRect(0, 0, W, H);
    fg.globalCompositeOperation = 'destination-out'; fg.fillStyle = 'rgba(0,0,0,0.92)'; const t = shown(st); fg.font = `bold 46px ${HAND}`; fg.textAlign = 'center'; lines(fg, t || ' ', W * 0.8).forEach((s, i) => { for (let j = 0; j < 3; j++) fg.fillText(s, W / 2 + (j - 1) * 1.4, H * 0.36 + i * 58 + (j - 1) * 0.8 + 2 * Math.sin(i * 3 + j)); });
    fg.lineWidth = 6; fg.strokeStyle = 'rgba(0,0,0,0.9)'; fg.lineCap = 'round'; for (let k = 0; k < Math.ceil(st.dmg * 3); k++) { fg.beginPath(); const x = W * (0.2 + 0.6 * rr(k, st.seed)); fg.moveTo(x, H * 0.62); fg.lineTo(x + 10, H * (0.7 + 0.2 * rr(k + 1, st.seed))); fg.stroke(); }
    g.drawImage(fog, 0, 0); for (let k = 0; k < 30; k++) { g.fillStyle = 'rgba(240,248,255,0.5)'; g.fillRect(rr(k, st.seed) * W, rr(k + 7, st.seed) * H * 0.3, 2, 16 + rr(k + 2, st.seed) * 60 * clamp(st.dmg + 0.3)); }
    cracks(g, W, H, st.seed + 6, st.dmg, 'rgba(235,245,255,0.9)'); vign(g, W, H, 0.3);
  },
  intercom(g, W, H, st) {
    g.fillStyle = '#080404'; g.fillRect(0, 0, W, H); const t = shown(st).toUpperCase() || ''; g.font = `bold 44px ${MONO}`; const off = st.off ? 0 : -(((st.f * 3) % (g.measureText(t).width + W)) - W);
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.fillStyle = st.glitch ? '#ff9a30' : '#ff4020'; if (!st.off) g.fillText(t, t.length * 24 < W ? (W - g.measureText(t).width) / 2 : off, H * 0.7); g.restore();
    g.fillStyle = 'rgba(0,0,0,0.65)'; for (let x = 0; x < W; x += 4) g.fillRect(x, 0, 1.4, H); for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1.4);
    for (let k = 0; k < Math.ceil(st.dmg * 30); k++) { g.fillStyle = '#000'; g.fillRect(Math.floor(rr(k, st.seed) * W / 4) * 4, Math.floor(rr(k + 5, st.seed) * H / 4) * 4, 4, 4); }
  },
  doornote(g, W, H, st) {
    g.fillStyle = '#e6dfc6'; g.fillRect(0, 0, W, H); for (let k = 0; k < 50; k++) { g.fillStyle = `rgba(120,100,60,${0.02 + 0.04 * rr(k, st.seed)})`; g.fillRect(rr(k, 1) * W, rr(k, 2) * H, 2 + rr(k, 3) * 40, 1); }
    g.fillStyle = '#1c1a16'; g.font = `bold 34px ${HAND}`; g.fillText('NOTICE', 34, 62); const t = shown(st); g.font = `bold ${t.length > 50 ? 26 : 30}px ${HAND}`; lines(g, t || ' ', W - 64).forEach((s, i) => g.fillText(s, 34, 118 + i * 42));
    for (const [x, y, r] of [[0, 0, -0.5], [W - 60, 0, 0.5]]) { g.save(); g.translate(x + 30, y + 14); g.rotate(r); g.fillStyle = 'rgba(210,200,150,0.75)'; g.fillRect(-34, -12, 68, 26); g.restore(); }
    for (let k = 0; k < Math.ceil(st.dmg * 6); k++) { const x = W * (0.15 + 0.7 * rr(k, st.seed)); for (const [c, w, o] of [['rgba(0,0,0,0.5)', 5, 2], ['rgba(60,40,30,0.85)', 2.2, 0]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x + o, 0); g.lineTo(x + 12 + o, H); g.stroke(); } }
    if (st.dmg > 0.45) { g.fillStyle = `rgba(70,16,18,${st.dmg * 0.5})`; for (let i = 0; i < 5; i++) g.fillRect(W * 0.55 + i * 16, H * 0.6, 8, 90 - i * 10); }
    vign(g, W, H, 0.35);
  },
};
export function paint(kind, g, W, H, st) { g.clearRect(0, 0, W, H); g.save(); (P[kind] || P.clipboard)(g, W, H, { rules: [], typed: 1, dmg: 0, corrupt: 0, fear: 1, seed: 1, f: 0, static: 0.2, reflections: 0, ...st }); g.restore(); }
function mirror() {} // holds the fog canvas used by P.mirror
