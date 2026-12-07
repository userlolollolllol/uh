// Texture pack 3 (v9): 41 more surfaces + 22 more decals. Same house style as paint.js / paint2.js:
// flat colour, dark seams, layered wear (grime blooms, specks, streaks, scratches, grain). Surfaces TILE (wear is drawn wrapped
// so there is no visible seam); decals have alpha. Registered automatically in dress.js: use surface(kind, {color, seed, ...}) and decal(kind, {...}).
import { rnd, shade, mixHex, cv, speck } from './paint.js';

const S = 512;
const ctx = (w = S, h = S) => { const c = cv(w, h); return [c, c.getContext('2d')]; };
const FONT_HAND = '"Comic Sans MS", "Bradley Hand", "DejaVu Sans", cursive';
const grain = (g, w, h, amt = 10, seed = 1) => { const d = g.getImageData(0, 0, w, h), p = d.data; for (let i = 0; i < p.length; i += 4) { const n = (rnd(seed + i * 0.013) - 0.5) * amt; p[i] += n; p[i + 1] += n; p[i + 2] += n; } g.putImageData(d, 0, 0); };
const blotch = (g, x, y, r, col, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; };
/** blotch that wraps around the tile edges so the texture stays seamless */
const wblot = (g, x, y, r, col, a, w = S, h = S) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) if (x + dx > -r && x + dx < w + r && y + dy > -r && y + dy < h + r) blotch(g, x + dx, y + dy, r, col, a); };
const scratch = (g, w, h, n, col, a, seed = 1, len = 60) => { g.strokeStyle = col; g.lineCap = 'round'; for (let i = 0; i < n; i++) { g.globalAlpha = a * (0.4 + 0.6 * rnd(seed + i)); g.lineWidth = 0.7 + rnd(seed + i * 2) * 1.6; const x = rnd(seed + i * 3) * w, y = rnd(seed + i * 5) * h, an = rnd(seed + i * 7) * 6.28, l = len * (0.3 + rnd(seed + i * 11)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke(); } g.globalAlpha = 1; };
const streaks = (g, w, h, n, col, a, seed = 1, len = 0.5) => { g.strokeStyle = col; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = rnd(seed + i * 3.3) * w, y0 = rnd(seed + i * 5.1) * h * 0.3, l = (0.15 + rnd(seed + i * 7.7) * len) * h; g.globalAlpha = a * (0.4 + 0.6 * rnd(seed + i)); g.lineWidth = 1 + rnd(seed + i * 9) * 5; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (rnd(i) - 0.5) * 6, y0 + l); g.stroke(); } g.globalAlpha = 1; };
/** the standard wear pass: grime blooms (wrapped), specks, optional streaks/scratches, grain */
const wear = (g, base, seed, { grime = 0.4, bloom = 4, spk = 90, strk = 0, scr = 0, amt = 11 } = {}) => {
  for (let i = 0; i < bloom; i++) wblot(g, rnd(seed + i * 5) * S, rnd(seed + i * 8) * S, 90 + rnd(seed + i) * 110, shade(base, 0.3), grime * 0.7);
  if (spk) speck(g, S, S, spk, shade(base, 0.55), 0.4, 1, 3, seed);
  if (strk) streaks(g, S, S, strk, shade(base, 0.4), 0.3, seed, 0.8);
  if (scr) scratch(g, S, S, scr, shade(base, 1.5), 0.2, seed, 70);
  grain(g, S, S, amt, seed);
};
const fill = (g, col, w = S, h = S) => { g.fillStyle = col; g.fillRect(0, 0, w, h); };
// small drawing helper: run `fn(g, ox, oy)` for the tile and its wrapped copies so shapes crossing an edge continue on the other side
const wrapDraw = (g, x, y, r, fn) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) if (x + dx > -r && x + dx < S + r && y + dy > -r && y + dy < S + r) fn(x + dx, y + dy); };

// ================================================================= FLOORS
/** herringbone wood floor: zig-zag planks, dark gaps, sun-faded patch */
export function herringbone(base = '#7a5634', seed = 101) {
  const [c, g] = ctx(); fill(g, shade(base, 0.3)); const L = 64, Wd = 16, n = 8;
  for (let r = -1; r < n + 1; r++) for (let k = -1; k < n + 1; k++) { const x = k * Wd * 4 / 2 * 1, y = r * Wd * 2; /* one chevron pair per cell */
    for (let i = 0; i < 4; i++) { const px = k * 64 + i * 16, py = r * 64; g.fillStyle = shade(base, 0.72 + 0.5 * rnd(seed + r * 13 + k * 7 + i)); g.save(); g.translate(px, py); g.rotate(Math.PI / 4); g.fillRect(1, 1, 14, 62); g.restore(); g.save(); g.translate(px + 32, py + 32); g.rotate(-Math.PI / 4); g.fillRect(1, 1, 14, 62); g.restore(); } }
  wear(g, base, seed, { grime: 0.45, scr: 40 }); return c;
}
/** black-and-white checker lino (diner, asylum, 50s kitchen), scuffed and yellowed */
export function checker(a = '#d8d2bc', b = '#1c1b1f', seed = 102) {
  const [c, g] = ctx(); const n = 8, s = S / n; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) { g.fillStyle = (r + k) % 2 ? shade(b, 0.9 + 0.3 * rnd(seed + r * 9 + k)) : shade(a, 0.88 + 0.2 * rnd(seed + r * 9 + k)); g.fillRect(k * s, r * s, s, s); }
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, S); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(S, i * s); g.stroke(); }
  wear(g, a, seed, { grime: 0.5, scr: 50, spk: 140 }); return c;
}
/** small hexagonal bathroom tile with black grout */
export function hexTile(base = '#d4d6cc', grout = '#3a3c36', seed = 103) {
  const [c, g] = ctx(); fill(g, grout); const r = 21, h = r * Math.sqrt(3), cols = Math.ceil(S / (r * 1.5)) + 1, rows = Math.ceil(S / h) + 1;
  for (let i = -1; i < cols; i++) for (let j = -1; j < rows; j++) { const cx = i * r * 1.5, cy = j * h + (i % 2 ? h / 2 : 0); g.fillStyle = shade(base, 0.82 + 0.28 * rnd(seed + i * 17 + j)); g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k; g.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2)); } g.closePath(); g.fill(); }
  wear(g, base, seed, { grime: 0.5, spk: 100 }); return c;
}
/** terrazzo: pale poured floor with coloured chips (school, hospital lobby, mausoleum) */
export function terrazzo(base = '#b8b2a2', seed = 104) {
  const [c, g] = ctx(); fill(g, base); const cols = ['#4a4a46', '#8a6a5a', '#d8d0c0', '#6a7a76', '#2a2a2c'];
  for (let i = 0; i < 520; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = 0.85; g.beginPath(); const x = rnd(seed + i) * S, y = rnd(seed + i * 2.1) * S, r = 2 + rnd(seed + i * 3) * 6; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28 + rnd(i + k) * 0.8, rr = r * (0.6 + rnd(seed + i + k * 3) * 0.6); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
  g.globalAlpha = 1; g.strokeStyle = 'rgba(30,30,26,0.55)'; g.lineWidth = 3; for (const p of [0, 256]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, S); g.stroke(); g.beginPath(); g.moveTo(0, p); g.lineTo(S, p); g.stroke(); }
  wear(g, base, seed, { grime: 0.4, scr: 30 }); return c;
}
/** veined marble slabs (church, morgue, grand hall) */
export function marble(base = '#cfd0cc', seed = 105) {
  const [c, g] = ctx(); fill(g, base);
  for (let i = 0; i < 9; i++) { g.strokeStyle = i % 3 ? '#6a6c70' : '#9a9ca0'; g.globalAlpha = 0.45; g.lineWidth = 0.8 + rnd(seed + i) * 2.4; g.beginPath(); let x = rnd(seed + i * 2) * S, y = -10; g.moveTo(x, y); for (let k = 0; k < 14; k++) { x += (rnd(seed + i * 31 + k) - 0.42) * 70; y += 40 + rnd(seed + i * 17 + k) * 12; g.lineTo(x, y); } g.stroke(); }
  g.globalAlpha = 1; g.strokeStyle = 'rgba(20,20,24,0.6)'; g.lineWidth = 3; g.strokeRect(0, 0, S, S); g.beginPath(); g.moveTo(256, 0); g.lineTo(256, S); g.moveTo(0, 256); g.lineTo(S, 256); g.stroke();
  wear(g, base, seed, { grime: 0.3, spk: 60 }); return c;
}
/** irregular flagstones with mortar, moss in the joints (crypt, cellar, garden path) */
export function flagstone(base = '#8a8880', seed = 106) {
  const [c, g] = ctx(); fill(g, shade(base, 0.35)); const rows = [0, 150, 300, 420, 512];
  for (let r = 0; r < rows.length - 1; r++) { let x = -rnd(seed + r) * 60; while (x < S) { const w = 90 + rnd(seed + r * 7 + x) * 90; g.fillStyle = shade(base, 0.75 + 0.45 * rnd(seed + r * 13 + x)); g.beginPath(); g.roundRect(x + 3, rows[r] + 3, w - 6, rows[r + 1] - rows[r] - 6, 12); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 2; g.stroke(); x += w; } }
  for (let i = 0; i < 30; i++) { g.fillStyle = '#2f4a2a'; g.globalAlpha = 0.5; g.beginPath(); g.arc(rnd(seed + i) * S, [0, 150, 300, 420][i % 4] + 2, 4 + rnd(seed + i * 3) * 9, 0, 7); g.fill(); }
  g.globalAlpha = 1; wear(g, base, seed, { grime: 0.5, spk: 120, scr: 18 }); return c;
}
/** round cobblestones (old street, courtyard) */
export function cobble(base = '#7c7a74', seed = 107) {
  const [c, g] = ctx(); fill(g, shade(base, 0.22)); const n = 8, s = S / n;
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) { const cx = (k + (r % 2) * 0.5) * s + (rnd(seed + r * 9 + k) - 0.5) * 8, cy = r * s + s / 2 + (rnd(seed + r + k * 5) - 0.5) * 8, rad = s * 0.46, col = shade(base, 0.72 + 0.45 * rnd(seed + r * 7 + k * 3)), rot = rnd(seed + k + r) * 6.28;
    for (const ox of [-S, 0, S]) { g.fillStyle = col; g.beginPath(); for (let v = 0; v < 8; v++) { const a = rot + v / 8 * 6.283, rr = rad * (0.82 + rnd(seed + r * 31 + k * 17 + v) * 0.2); g.lineTo(cx + ox + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.88); } g.closePath(); g.fill(); g.strokeStyle = shade(col, 0.55); g.lineWidth = 2; g.stroke(); g.fillStyle = shade(col, 1.18); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(cx + ox - rad * 0.2, cy - rad * 0.25, rad * 0.45, rad * 0.25, -0.3, 0, 7); g.fill(); g.globalAlpha = 1; } }
  wear(g, base, seed, { grime: 0.5, spk: 150 }); return c;
}
/** concrete paving slabs with cracks, gum spots and weeds (pavement, car park walkway) */
export function pavers(base = '#8e8d88', seed = 108) {
  const [c, g] = ctx(); fill(g, shade(base, 0.3)); for (let r = 0; r < 2; r++) for (let k = 0; k < 2; k++) { g.fillStyle = shade(base, 0.85 + 0.3 * rnd(seed + r * 3 + k)); g.fillRect(k * 256 + 3, r * 256 + 3, 250, 250); }
  g.strokeStyle = '#1a1a18'; g.globalAlpha = 0.6; g.lineWidth = 1.5; for (let i = 0; i < 3; i++) { g.beginPath(); let x = rnd(seed + i) * 500, y = rnd(seed + i * 2) * 500; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd(seed + i * 9 + k) - 0.5) * 50; y += (rnd(seed + i * 5 + k) - 0.3) * 40; g.lineTo(x, y); } g.stroke(); }
  g.globalAlpha = 0.6; g.fillStyle = '#4a4a44'; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(rnd(seed + i * 4) * S, rnd(seed + i * 6) * S, 2 + rnd(i) * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1; g.strokeStyle = '#3c5a30'; g.lineWidth = 2; for (let i = 0; i < 14; i++) { const x = [3, 256][i % 2] + rnd(seed + i) * 240, y = (i % 2 ? 3 : 256); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd(i) - 0.5) * 10, y - 8 - rnd(seed + i * 3) * 10); g.stroke(); }
  wear(g, base, seed, { grime: 0.5, spk: 160, strk: 6 }); return c;
}
/** wet mud with footprints-sized ruts and puddle shine */
export function mud(base = '#3c2e22', seed = 109) {
  const [c, g] = ctx(); fill(g, base);
  for (let i = 0; i < 18; i++) wblot(g, rnd(seed + i * 3) * S, rnd(seed + i * 7) * S, 40 + rnd(seed + i) * 70, i % 3 ? shade(base, 1.5) : shade(base, 0.45), 0.5);
  for (let i = 0; i < 6; i++) { g.strokeStyle = shade(base, 0.35); g.lineWidth = 8; g.globalAlpha = 0.5; g.beginPath(); const y = rnd(seed + i) * S; g.moveTo(0, y); g.bezierCurveTo(150, y + 30, 300, y - 30, S, y + 6); g.stroke(); }
  g.globalAlpha = 0.5; g.fillStyle = '#8aa0b0'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(rnd(seed + i * 11) * S, rnd(seed + i * 13) * S, 20 + rnd(i) * 30, 6 + rnd(i * 2) * 8, 0, 0, 7); g.fill(); }
  g.globalAlpha = 1; speck(g, S, S, 90, '#1a120a', 0.5, 1, 4, seed); grain(g, S, S, 14, seed); return c;
}
/** studded black rubber flooring (gym, playground, school corridor) */
export function rubber(base = '#2c2e32', seed = 110) {
  const [c, g] = ctx(); fill(g, base); const s = 16; for (let r = 0; r < S / s; r++) for (let k = 0; k < S / s; k++) { const x = k * s + s / 2, y = r * s + s / 2; const gr = g.createRadialGradient(x - 2, y - 2, 1, x, y, 7); gr.addColorStop(0, shade(base, 2.2)); gr.addColorStop(1, shade(base, 0.6)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
  wear(g, '#6a6c70', seed, { grime: 0.2, spk: 100, scr: 30 }); return c;
}
/** painted garage / warehouse epoxy floor with oil stains, tyre marks and a safety line */
export function epoxy(base = '#6a6e70', seed = 111) {
  const [c, g] = ctx(); fill(g, base); g.fillStyle = '#c8b030'; g.globalAlpha = 0.85; g.fillRect(0, 238, S, 22); g.globalAlpha = 1;
  for (let i = 0; i < 6; i++) wblot(g, rnd(seed + i * 5) * S, rnd(seed + i * 9) * S, 20 + rnd(seed + i) * 40, '#0a0a0c', 0.6);
  g.strokeStyle = '#222428'; g.globalAlpha = 0.35; g.lineWidth = 14; g.beginPath(); g.moveTo(60, 0); g.bezierCurveTo(120, 160, 40, 340, 90, S); g.stroke(); g.globalAlpha = 1;
  wear(g, base, seed, { grime: 0.35, spk: 120, scr: 60 }); return c;
}
/** weathered outdoor deck / dock boards, grey, splintered, nail heads */
export function deck(base = '#7a7468', seed = 112) {
  const [c, g] = ctx(); fill(g, shade(base, 0.22)); const n = 6, h = S / n;
  for (let r = 0; r < n; r++) { g.fillStyle = shade(base, 0.7 + 0.5 * rnd(seed + r)); g.fillRect(0, r * h + 2, S, h - 4); g.strokeStyle = shade(base, 0.5); g.globalAlpha = 0.5; g.lineWidth = 1; for (let i = 0; i < 9; i++) { const y = r * h + 6 + rnd(seed + r * 9 + i) * (h - 12); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(150, y + (rnd(i + r) - 0.5) * 6, 340, y + (rnd(i * 2 + r) - 0.5) * 6, S, y); g.stroke(); } g.globalAlpha = 1; for (const x of [18, 494]) { g.fillStyle = '#2a2824'; g.beginPath(); g.arc(x, r * h + h / 2, 3, 0, 7); g.fill(); } }
  wear(g, base, seed, { grime: 0.4, spk: 80, strk: 8 }); return c;
}
/** loose straw / hay (barn, scarecrow field, kennel) */
export function hay(base = '#b8a050', seed = 113) {
  const [c, g] = ctx(); fill(g, shade(base, 0.45)); g.lineCap = 'round';
  for (let i = 0; i < 900; i++) { g.strokeStyle = shade(base, 0.7 + 0.6 * rnd(seed + i)); g.globalAlpha = 0.85; g.lineWidth = 1 + rnd(seed + i * 3) * 1.6; const x = rnd(seed + i * 2) * S, y = rnd(seed + i * 5) * S, a = rnd(seed + i * 7) * 3.14, l = 20 + rnd(seed + i * 9) * 50; wrapDraw(g, x, y, l, (px, py) => { g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke(); }); }
  g.globalAlpha = 1; wear(g, base, seed, { grime: 0.5, spk: 0, amt: 8 }); return c;
}

// ================================================================= WALLS
/** horizontal shiplap boards (farmhouse, cabin, beach shack) */
export function shiplap(base = '#a8a498', seed = 114) {
  const [c, g] = ctx(); fill(g, shade(base, 0.3)); const n = 8, h = S / n;
  for (let r = 0; r < n; r++) { g.fillStyle = shade(base, 0.82 + 0.3 * rnd(seed + r)); g.fillRect(0, r * h + 1, S, h - 4); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, r * h + h - 3, S, 3); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1; for (let i = 0; i < 5; i++) { const y = r * h + 6 + rnd(seed + r * 5 + i) * (h - 14); g.beginPath(); g.moveTo(0, y); g.lineTo(S, y + (rnd(i) - 0.5) * 4); g.stroke(); } }
  wear(g, base, seed, { grime: 0.4, strk: 10, spk: 90 }); return c;
}
/** beadboard wainscot: vertical grooved panels (old house, bathroom lower wall) */
export function beadboard(base = '#c4c0ae', seed = 115) {
  const [c, g] = ctx(); fill(g, base); const w = 32; for (let k = 0; k < S / w; k++) { g.fillStyle = 'rgba(0,0,0,0.38)'; g.fillRect(k * w + w - 4, 0, 3, S); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(k * w + w - 1, 0, 1, S); g.fillStyle = shade(base, 0.9 + 0.2 * rnd(seed + k)); g.globalAlpha = 0.3; g.fillRect(k * w, 0, w - 4, S); g.globalAlpha = 1; }
  wear(g, base, seed, { grime: 0.5, strk: 14, spk: 80 }); return c;
}
/** faded floral wallpaper, brown water-stain and torn corner (grandmother's house) */
export function floral(base = '#b8a888', accent = '#8a4a5a', seed = 116) {
  const [c, g] = ctx(); fill(g, base); const cell = 128;
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const x = k * cell + cell / 2 + (r % 2) * 0, y = r * cell + cell / 2; g.fillStyle = shade('#4a5a3a', 1.1); for (let i = 0; i < 4; i++) { g.save(); g.translate(x, y); g.rotate(i * 1.57 + 0.4); g.beginPath(); g.ellipse(0, 28, 7, 16, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = accent; for (let i = 0; i < 6; i++) { g.save(); g.translate(x, y); g.rotate(i * 1.047); g.beginPath(); g.ellipse(0, -13, 9, 14, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#d8c070'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
  g.fillStyle = shade(base, 0.9); g.globalAlpha = 0.25; for (let k = 0; k < 4; k++) g.fillRect(k * cell + cell - 3, 0, 3, S); g.globalAlpha = 1;
  wear(g, base, seed, { grime: 0.5, strk: 10, spk: 90 }); wblot(g, 120, 40, 90, '#5a3a1a', 0.45); return c;
}
/** damask: ornate two-tone repeating pattern (haunted manor, hotel hall) */
export function damask(base = '#4a1c28', accent = '#7a3a48', seed = 117) {
  const [c, g] = ctx(); fill(g, base); const cell = 128;
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const x = k * cell + 64, y = r * cell + 64 + (k % 2) * 0; g.fillStyle = accent; g.beginPath(); g.moveTo(x, y - 46); g.bezierCurveTo(x + 34, y - 20, x + 30, y + 20, x, y + 46); g.bezierCurveTo(x - 30, y + 20, x - 34, y - 20, x, y - 46); g.fill(); g.fillStyle = base; g.beginPath(); g.ellipse(x, y, 10, 22, 0, 0, 7); g.fill(); g.fillStyle = accent; g.beginPath(); g.arc(x, y - 56 + 0, 5, 0, 7); g.arc(x - 44, y, 5, 0, 7); g.arc(x + 44, y, 5, 0, 7); g.fill(); }
  wear(g, base, seed, { grime: 0.55, strk: 12, spk: 70 }); return c;
}
/** stucco / rough render: bumpy exterior plaster with water runs (motel, villa) */
export function stucco(base = '#b4ac98', seed = 118) {
  const [c, g] = ctx(); fill(g, base); for (let i = 0; i < 1400; i++) { g.fillStyle = rnd(seed + i * 1.3) > 0.5 ? shade(base, 1.18) : shade(base, 0.8); g.globalAlpha = 0.4; g.beginPath(); g.arc(rnd(seed + i) * S, rnd(seed + i * 2.7) * S, 1 + rnd(seed + i * 5) * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1; wear(g, base, seed, { grime: 0.5, strk: 18, spk: 120 }); return c;
}
/** clapboard / vinyl siding with peeling paint and green algae at the bottom edge */
export function siding(base = '#8a9aa0', seed = 119) {
  const [c, g] = ctx(); fill(g, base); const n = 8, h = S / n;
  for (let r = 0; r < n; r++) { const gr = g.createLinearGradient(0, r * h, 0, r * h + h); gr.addColorStop(0, shade(base, 1.18)); gr.addColorStop(0.8, shade(base, 0.9)); gr.addColorStop(1, shade(base, 0.4)); g.fillStyle = gr; g.fillRect(0, r * h, S, h); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, r * h + h - 2, S, 2); }
  for (let i = 0; i < 24; i++) { g.fillStyle = '#c8c4b0'; g.globalAlpha = 0.6; g.beginPath(); const x = rnd(seed + i) * S, y = rnd(seed + i * 3) * S; g.moveTo(x, y); g.lineTo(x + 8 + rnd(i) * 14, y + 2); g.lineTo(x + 5, y + 9 + rnd(i * 3) * 6); g.fill(); }
  g.globalAlpha = 1; wblot(g, 256, 512, 280, '#2c4a2a', 0.35); wear(g, base, seed, { grime: 0.4, strk: 12, spk: 80 }); return c;
}
/** rough irregular castle / dungeon stone blocks with wet streaks */
export function castleWall(base = '#6e6e68', seed = 120) {
  const [c, g] = ctx(); fill(g, shade(base, 0.22)); const rows = 5, h = S / rows;
  for (let r = 0; r < rows; r++) { let x = -rnd(seed + r) * 80; while (x < S) { const w = 70 + rnd(seed + r * 11 + x) * 110; const col = shade(base, 0.68 + 0.5 * rnd(seed + r * 13 + x)); const gr = g.createLinearGradient(0, r * h, 0, r * h + h); gr.addColorStop(0, shade(col, 1.2)); gr.addColorStop(1, shade(col, 0.8)); g.fillStyle = gr; g.beginPath(); g.roundRect(x + 4, r * h + 4, w - 8, h - 8, 10); g.fill(); x += w; } }
  wear(g, base, seed, { grime: 0.55, strk: 22, spk: 150, scr: 14 }); return c;
}
/** small mosaic tile (pool, shower, church apse) in mixed shades of one colour */
export function mosaic(base = '#4a8a9a', seed = 121) {
  const [c, g] = ctx(); fill(g, '#c8c8c0'); const s = 16; for (let r = 0; r < S / s; r++) for (let k = 0; k < S / s; k++) { g.fillStyle = shade(base, 0.6 + 0.7 * rnd(seed + r * 31 + k)); g.fillRect(k * s + 1, r * s + 1, s - 2, s - 2); }
  for (let i = 0; i < 40; i++) { g.fillStyle = '#c8c8c0'; g.globalAlpha = 0.7; g.fillRect(Math.floor(rnd(seed + i) * 32) * s, Math.floor(rnd(seed + i * 2) * 32) * s, s, s); } g.globalAlpha = 1;
  wear(g, base, seed, { grime: 0.5, strk: 10, spk: 70 }); return c;
}
/** acoustic ceiling tile: fissured board with pin holes in a grid, sagging stain */
export function acoustic(base = '#c8c4b0', seed = 122) {
  const [c, g] = ctx(); fill(g, base); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, 0, S, 2); g.fillRect(0, 0, 2, S); g.fillRect(255, 0, 2, S); g.fillRect(0, 255, S, 2);
  for (let i = 0; i < 700; i++) { g.fillStyle = shade(base, 0.5); g.globalAlpha = 0.5; g.fillRect(rnd(seed + i) * S, rnd(seed + i * 3) * S, 1 + rnd(i) * 5, 1); } g.globalAlpha = 1;
  g.fillStyle = shade(base, 0.35); for (let r = 4; r < 64; r += 8) for (let k = 4; k < 64; k += 8) if (rnd(seed + r * 9 + k) > 0.3) { g.beginPath(); g.arc(k * 4 + 2, r * 4 + 2, 1.6, 0, 7); g.fill(); }
  wblot(g, 360, 140, 110, '#6a4a1a', 0.5); wear(g, base, seed, { grime: 0.3, spk: 60 }); return c;
}
/** quilted padded-cell wall: buttoned diamonds in off-white canvas, stained */
export function padded(base = '#d4d0bc', seed = 123) {
  const [c, g] = ctx(); fill(g, shade(base, 0.45)); const s = 64;
  for (let r = -1; r < 9; r++) for (let k = -1; k < 9; k++) { const x = k * s + (r % 2) * s / 2, y = r * s * 0.5; const gr = g.createRadialGradient(x, y, 2, x, y, s * 0.55); gr.addColorStop(0, shade(base, 0.8)); gr.addColorStop(0.5, shade(base, 1.08)); gr.addColorStop(1, shade(base, 0.7)); g.fillStyle = gr; g.beginPath(); g.moveTo(x, y - s / 2); g.lineTo(x + s / 2, y); g.lineTo(x, y + s / 2); g.lineTo(x - s / 2, y); g.closePath(); g.fill(); g.fillStyle = shade(base, 0.4); g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); }
  streaks(g, S, S, 14, '#5a3a1a', 0.3, seed, 0.7); wear(g, base, seed, { grime: 0.5, spk: 100 }); return c;
}
/** wired safety glass, frosted; for hospital doors, factory windows, shower screens (alpha-free: reads as milky glass) */
export function frosted(base = '#9ab0b0', seed = 124) {
  const [c, g] = ctx(); fill(g, base); const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0.25)'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  g.strokeStyle = '#5a6666'; g.lineWidth = 1.6; g.globalAlpha = 0.85; for (let i = 0; i <= S; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 32, 32); g.stroke(); } for (let k = -S; k <= S; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + S, S); g.stroke(); g.beginPath(); g.moveTo(k + S, 0); g.lineTo(k, S); g.stroke(); }
  g.globalAlpha = 1; wear(g, base, seed, { grime: 0.3, spk: 140, scr: 20 }); return c;
}
/** pressed-tin ceiling / wall: embossed squares and rosettes, flaking paint over rust */
export function tin(base = '#b8b4a0', seed = 125) {
  const [c, g] = ctx(); fill(g, base); const s = 128;
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const x = k * s, y = r * s; g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 3; g.strokeRect(x + 8, y + 8, s - 16, s - 16); g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 2; g.strokeRect(x + 11, y + 11, s - 22, s - 22); for (let a = 0; a < 8; a++) { g.save(); g.translate(x + s / 2, y + s / 2); g.rotate(a * 0.785); g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(0, -22, 6, 14, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.arc(x + s / 2, y + s / 2, 8, 0, 7); g.fill(); }
  for (let i = 0; i < 14; i++) { g.fillStyle = '#6a3a1a'; g.globalAlpha = 0.6; g.beginPath(); g.arc(rnd(seed + i) * S, rnd(seed + i * 3) * S, 4 + rnd(i) * 12, 0, 7); g.fill(); }
  g.globalAlpha = 1; wear(g, base, seed, { grime: 0.4, strk: 6, spk: 80 }); return c;
}
/** unfinished drywall: grey-white sheets, taped seams, screw dimples, scribbled measurements (renovation, abandoned build) */
export function drywall(base = '#b8b6aa', seed = 126) {
  const [c, g] = ctx(); fill(g, base); g.fillStyle = shade(base, 1.18); g.globalAlpha = 0.9; g.fillRect(0, 252, S, 12); g.fillRect(250, 0, 12, S); g.globalAlpha = 1; g.fillStyle = shade(base, 0.6);
  for (let y = 40; y < S; y += 64) for (const x of [20, 100, 180, 300, 380, 460]) { g.beginPath(); g.arc(x + rnd(seed + y + x) * 4, y, 2.4, 0, 7); g.fill(); }
  g.fillStyle = '#2a2a2a'; g.globalAlpha = 0.7; g.font = `bold 22px ${FONT_HAND}`; g.fillText('2.4m', 60, 130); g.fillText('STUD', 330, 400); g.globalAlpha = 1;
  wear(g, base, seed, { grime: 0.4, strk: 8, spk: 100 }); return c;
}
/** painted metal locker / cabinet doors with louvre vents, dents and rust bleeding at the seams */
export function lockerMetal(base = '#4a6a7a', seed = 127) {
  const [c, g] = ctx(); fill(g, base); const w = 128;
  for (let k = 0; k < 4; k++) { g.fillStyle = shade(base, 0.8 + 0.3 * rnd(seed + k)); g.fillRect(k * w + 2, 0, w - 4, S); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(k * w, 0, 3, S); for (let v = 0; v < 6; v++) { g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(k * w + 28, 28 + v * 9, 72, 4); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(k * w + 28, 32 + v * 9, 72, 1); } g.fillStyle = '#c8c8c0'; g.fillRect(k * w + 54, 240, 20, 8); }
  for (let i = 0; i < 8; i++) wblot(g, rnd(seed + i) * S, rnd(seed + i * 4) * S, 20 + rnd(i) * 30, '#7a3a1a', 0.35);
  wear(g, base, seed, { grime: 0.35, strk: 10, spk: 110, scr: 40 }); return c;
}
/** brushed stainless steel (elevator, morgue drawers, kitchen) with smudged prints */
export function steel(base = '#a8adb0', seed = 128) {
  const [c, g] = ctx(); fill(g, base); g.strokeStyle = 'rgba(255,255,255,0.18)'; for (let i = 0; i < 260; i++) { g.lineWidth = 1; g.globalAlpha = 0.25 + rnd(seed + i) * 0.4; const y = rnd(seed + i * 3) * S; g.beginPath(); g.moveTo(0, y); g.lineTo(S, y + (rnd(i) - 0.5) * 3); g.stroke(); } g.globalAlpha = 1;
  const gr = g.createLinearGradient(0, 0, S, 0); gr.addColorStop(0, 'rgba(0,0,0,0.25)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.15)'); gr.addColorStop(1, 'rgba(0,0,0,0.25)'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 7; i++) wblot(g, rnd(seed + i * 5) * S, rnd(seed + i * 8) * S, 30 + rnd(i) * 30, '#ffffff', 0.15);
  wear(g, base, seed, { grime: 0.2, spk: 40, scr: 40 }); return c;
}
/** cork board: speckled tan with pin holes and old paper ghost rectangles */
export function cork(base = '#b88c58', seed = 129) {
  const [c, g] = ctx(); fill(g, base); for (let i = 0; i < 1600; i++) { g.fillStyle = rnd(seed + i * 1.7) > 0.5 ? shade(base, 1.3) : shade(base, 0.6); g.globalAlpha = 0.5; g.beginPath(); g.arc(rnd(seed + i) * S, rnd(seed + i * 2.3) * S, 1 + rnd(seed + i * 4) * 3, 0, 7); g.fill(); }
  g.globalAlpha = 0.18; g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) g.fillRect(40 + (i % 2) * 230, 40 + Math.floor(i / 2) * 230, 160, 190); g.globalAlpha = 1;
  g.fillStyle = '#d83030'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(rnd(seed + i * 9) * S, rnd(seed + i * 13) * S, 3, 0, 7); g.fill(); }
  wear(g, base, seed, { grime: 0.3, spk: 0 }); return c;
}
/** egg-crate acoustic foam (studio, basement band room, asylum) */
export function foam(base = '#34363a', seed = 130) {
  const [c, g] = ctx(); fill(g, base); const s = 64; for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) { const x = k * s + s / 2, y = r * s + s / 2; const gr = g.createRadialGradient(x - 8, y - 8, 2, x, y, s * 0.55); gr.addColorStop(0, shade(base, 2.2)); gr.addColorStop(0.7, shade(base, 1)); gr.addColorStop(1, shade(base, 0.35)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, s * 0.48, 0, 7); g.fill(); }
  wear(g, '#8a8c90', seed, { grime: 0.2, spk: 120 }); return c;
}
/** chain-link fence over a dark void-ish background (use on a tall plane) */
export function chainlink(col = '#a8aeb2', seed = 131) {
  const [c, g] = ctx(); fill(g, '#14161a'); g.strokeStyle = col; g.lineWidth = 2.4; const s = 32;
  for (let k = -S; k < 2 * S; k += s) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + S, S); g.stroke(); g.beginPath(); g.moveTo(k + S, 0); g.lineTo(k, S); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 1; for (let k = -S; k < 2 * S; k += s) { g.beginPath(); g.moveTo(k + 1, 0); g.lineTo(k + S + 1, S); g.stroke(); }
  for (let i = 0; i < 6; i++) wblot(g, rnd(seed + i) * S, rnd(seed + i * 3) * S, 20 + rnd(i) * 30, '#6a3a1a', 0.35); grain(g, S, S, 8, seed); return c;
}
/** crushed velvet (theatre seats, curtains, old sofas): sheen patches, worn pile, bald rubbed spots */
export function velvet(base = '#5a1a2a', seed = 132) {
  const [c, g] = ctx(); fill(g, base); for (let i = 0; i < 22; i++) { const x = rnd(seed + i * 3) * S, y = rnd(seed + i * 5) * S, r = 40 + rnd(seed + i) * 80; wblot(g, x, y, r, i % 2 ? shade(base, 1.9) : shade(base, 0.4), 0.45); }
  scratch(g, S, S, 120, shade(base, 1.6), 0.15, seed, 40); for (let i = 0; i < 3; i++) wblot(g, rnd(seed + i * 17) * S, rnd(seed + i * 19) * S, 36, mixHex(base, '#8a6a5a', 0.6), 0.55);
  grain(g, S, S, 14, seed); return c;
}
/** patchwork quilt: squares of printed fabric with hand stitching (bed, nursery, grandma) */
export function quilt(base = '#8a4a4a', seed = 133) {
  const [c, g] = ctx(); const cols = [base, '#d8c8a0', '#4a6a7a', '#c89050', '#5a7a4a', '#e0d8c8']; const s = 64;
  for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) { g.fillStyle = cols[Math.floor(rnd(seed + r * 9 + k) * cols.length)]; g.fillRect(k * s, r * s, s, s); g.fillStyle = 'rgba(255,255,255,0.18)'; if (rnd(seed + r + k * 3) > 0.5) { g.beginPath(); g.moveTo(k * s, r * s); g.lineTo(k * s + s, r * s); g.lineTo(k * s, r * s + s); g.fill(); } else for (let i = 0; i < 4; i++) g.fillRect(k * s + 6, r * s + 8 + i * 14, s - 12, 4); }
  g.strokeStyle = 'rgba(40,30,20,0.55)'; g.setLineDash([5, 4]); g.lineWidth = 1.4; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * s + 3, 0); g.lineTo(i * s + 3, S); g.stroke(); g.beginPath(); g.moveTo(0, i * s + 3); g.lineTo(S, i * s + 3); g.stroke(); } g.setLineDash([]);
  wear(g, base, seed, { grime: 0.4, spk: 80 }); return c;
}

// ================================================================= HORROR / ORGANIC
/** ivy-choked wall: dark leaf mass over stone, a few bare vines */
export function ivy(base = '#5a6a44', seed = 134) {
  const [c, g] = ctx(); fill(g, shade('#6a685c', 0.6)); g.strokeStyle = '#2a2418'; g.lineWidth = 2; for (let i = 0; i < 12; i++) { g.beginPath(); let x = rnd(seed + i) * S, y = S; g.moveTo(x, y); for (let k = 0; k < 10; k++) { x += (rnd(seed + i * 9 + k) - 0.5) * 60; y -= 50; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 900; i++) { const x = rnd(seed + i * 1.3) * S, y = rnd(seed + i * 2.9) * S, s = 6 + rnd(seed + i * 4) * 9; g.fillStyle = shade(base, 0.45 + 0.9 * rnd(seed + i * 7)); g.save(); g.translate(x, y); g.rotate(rnd(seed + i * 5) * 6.28); g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s, -s * 0.2, 0, s * 0.8); g.quadraticCurveTo(-s, -s * 0.2, 0, -s); g.fill(); g.restore(); }
  wear(g, base, seed, { grime: 0.4, spk: 0, amt: 8 }); return c;
}
/** tangled tree roots / twisted wood (forest floor, cellar floor, overgrown set piece) */
export function roots(base = '#4a3826', seed = 135) {
  const [c, g] = ctx(); fill(g, shade(base, 0.35)); g.lineCap = 'round';
  for (let i = 0; i < 16; i++) { const x0 = rnd(seed + i) * S, y0 = rnd(seed + i * 3) * S; const a = rnd(seed + i * 5) * 6.28, l = 120 + rnd(seed + i * 7) * 200, wd = 8 + rnd(seed + i * 9) * 16; for (const [col, k] of [['#1a120a', 1.3], [shade(base, 1), 1], [shade(base, 1.4), 0.4]]) { g.strokeStyle = col; g.lineWidth = wd * k; g.beginPath(); wrapDraw(g, x0, y0, l, (px, py) => { g.moveTo(px, py); g.bezierCurveTo(px + Math.cos(a) * l * 0.3, py + Math.sin(a + 1) * l * 0.4, px + Math.cos(a + 1) * l * 0.6, py + Math.sin(a) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); }); g.stroke(); } }
  wear(g, base, seed, { grime: 0.4, spk: 120 }); return c;
}
/** old bones: scattered ribs, long bones and a skull fragment on dark soil (ossuary, catacomb floor) */
export function bone(base = '#d8d0b4', seed = 136) {
  const [c, g] = ctx(); fill(g, '#241c14'); g.lineCap = 'round';
  for (let i = 0; i < 26; i++) { const x = rnd(seed + i) * S, y = rnd(seed + i * 3) * S, a = rnd(seed + i * 5) * 6.28, l = 40 + rnd(seed + i * 7) * 60; wrapDraw(g, x, y, l, (px, py) => { g.strokeStyle = shade(base, 0.75 + 0.35 * rnd(seed + i * 9)); g.lineWidth = 6 + rnd(i) * 3; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke(); g.fillStyle = g.strokeStyle; for (const e of [0, 1]) { g.beginPath(); g.arc(px + Math.cos(a) * l * e, py + Math.sin(a) * l * e, 6, 0, 7); g.fill(); } }); }
  for (let i = 0; i < 4; i++) { const x = rnd(seed + i * 41) * S, y = rnd(seed + i * 43) * S; wrapDraw(g, x, y, 30, (px, py) => { g.fillStyle = shade(base, 0.9); g.beginPath(); g.ellipse(px, py, 22, 26, 0, 0, 7); g.fill(); g.fillStyle = '#1a140e'; g.beginPath(); g.arc(px - 8, py - 3, 6, 0, 7); g.arc(px + 8, py - 3, 6, 0, 7); g.fill(); g.fillRect(px - 8, py + 12, 16, 9); }); }
  wear(g, '#5a5040', seed, { grime: 0.35, spk: 140 }); return c;
}
/** veined living flesh wall (creature lair): pink-red membrane, branching veins, wet highlights */
export function flesh(base = '#8a3a3a', seed = 137) {
  const [c, g] = ctx(); fill(g, base); for (let i = 0; i < 14; i++) wblot(g, rnd(seed + i * 3) * S, rnd(seed + i * 7) * S, 60 + rnd(seed + i) * 90, i % 2 ? shade(base, 1.4) : shade(base, 0.5), 0.5);
  g.lineCap = 'round'; const vein = (x, y, a, w, d) => { if (d > 4 || w < 0.8) return; const l = 50 + rnd(seed + x + y) * 50; const nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l; g.strokeStyle = '#3a0a14'; g.globalAlpha = 0.7; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + nx) / 2 + (rnd(x * 3 + y) - 0.5) * 30, (y + ny) / 2 + (rnd(y * 5 + x) - 0.5) * 30, nx, ny); g.stroke(); vein(nx, ny, a + 0.5 + rnd(nx) * 0.3, w * 0.7, d + 1); vein(nx, ny, a - 0.5 - rnd(ny) * 0.3, w * 0.7, d + 1); };
  for (let i = 0; i < 5; i++) vein(rnd(seed + i * 11) * S, rnd(seed + i * 13) * S, rnd(seed + i * 17) * 6.28, 7, 0);
  g.globalAlpha = 0.5; g.fillStyle = '#ffd8d0'; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(rnd(seed + i * 5) * S, rnd(seed + i * 9) * S, 3 + rnd(i) * 8, 1.5 + rnd(i * 2) * 3, rnd(i * 3) * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1; grain(g, S, S, 10, seed); return c;
}
/** cracked blue-white ice / frozen lake (snow horror, freezer, ice cave) */
export function ice(base = '#a8c8dc', seed = 138) {
  const [c, g] = ctx(); fill(g, base); for (let i = 0; i < 10; i++) wblot(g, rnd(seed + i * 3) * S, rnd(seed + i * 7) * S, 70 + rnd(i) * 80, i % 2 ? '#ffffff' : '#4a7a9a', 0.35);
  g.lineCap = 'round'; for (let i = 0; i < 14; i++) { g.strokeStyle = i % 3 ? '#e8f4ff' : '#2a5a7a'; g.globalAlpha = 0.6; g.lineWidth = 0.8 + rnd(seed + i) * 1.6; g.beginPath(); let x = rnd(seed + i * 2) * S, y = rnd(seed + i * 5) * S; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd(seed + i * 9 + k) - 0.5) * 120; y += (rnd(seed + i * 7 + k) - 0.5) * 120; g.lineTo(x, y); } g.stroke(); }
  g.globalAlpha = 1; speck(g, S, S, 160, '#ffffff', 0.7, 1, 2, seed); grain(g, S, S, 8, seed); return c;
}
/** burnt wood / charred beams: black alligator-skin cracks with orange ember glow underneath */
export function charred(base = '#1e1a18', seed = 139) {
  const [c, g] = ctx(); fill(g, base); const s = 36;
  for (let r = 0; r < S / s + 1; r++) for (let k = 0; k < S / s + 1; k++) { const x = k * s + (rnd(seed + r * 9 + k) - 0.5) * 14, y = r * s + (rnd(seed + r + k * 7) - 0.5) * 14; g.fillStyle = shade('#3a3430', 0.6 + 0.7 * rnd(seed + r * 5 + k)); g.beginPath(); g.roundRect(x + 2, y + 2, s - 4, s - 4, 6); g.fill(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = '#d85a1a'; g.globalAlpha = 0.35 + rnd(seed + i) * 0.4; g.beginPath(); g.arc(rnd(seed + i * 3) * S, rnd(seed + i * 5) * S, 1.5 + rnd(i) * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1; wear(g, '#8a8480', seed, { grime: 0.15, spk: 160 }); return c;
}
/** slick green-black slime / sewer ooze with bubbles and sheen */
export function ooze(base = '#2a4a26', seed = 140) {
  const [c, g] = ctx(); fill(g, shade(base, 0.5)); for (let i = 0; i < 16; i++) wblot(g, rnd(seed + i * 3) * S, rnd(seed + i * 7) * S, 50 + rnd(i) * 80, i % 2 ? shade(base, 1.8) : shade(base, 0.35), 0.5);
  for (let i = 0; i < 50; i++) { const x = rnd(seed + i * 5) * S, y = rnd(seed + i * 9) * S, r = 3 + rnd(seed + i) * 12; g.strokeStyle = '#c8f0a0'; g.globalAlpha = 0.5; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.fillStyle = '#e8ffd0'; g.globalAlpha = 0.6; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.22, 0, 7); g.fill(); }
  g.globalAlpha = 1; grain(g, S, S, 10, seed); return c;
}
/** white-painted brick: thick flaking paint, red showing through, soot at the top */
export function paintedBrick(base = '#c8c4b8', seed = 141) {
  const [c, g] = ctx(); fill(g, shade(base, 0.45)); const w = 128, h = 64; for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) { g.fillStyle = shade(base, 0.9 + 0.2 * rnd(seed + r * 9 + k)); g.fillRect(k * w + (r % 2) * 64 + 3, r * h + 3, w - 6, h - 6); }
  for (let i = 0; i < 40; i++) { g.fillStyle = '#8a3a2a'; g.globalAlpha = 0.7; const x = rnd(seed + i) * S, y = rnd(seed + i * 3) * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + rnd(i) * 18, y + 3); g.lineTo(x + 8, y + 8 + rnd(i * 3) * 10); g.lineTo(x - 3, y + 6); g.fill(); }
  g.globalAlpha = 1; wear(g, base, seed, { grime: 0.5, strk: 16, spk: 100 }); return c;
}

export const SURFACES3 = {
  herringbone: (o) => herringbone(o.color || '#7a5634', o.seed || 101), checker: (o) => checker(o.color || '#d8d2bc', o.accent || '#1c1b1f', o.seed || 102), hextile: (o) => hexTile(o.color || '#d4d6cc', o.grout || '#3a3c36', o.seed || 103),
  terrazzo: (o) => terrazzo(o.color || '#b8b2a2', o.seed || 104), marble: (o) => marble(o.color || '#cfd0cc', o.seed || 105), flagstone: (o) => flagstone(o.color || '#8a8880', o.seed || 106), cobble: (o) => cobble(o.color || '#7c7a74', o.seed || 107),
  pavers: (o) => pavers(o.color || '#8e8d88', o.seed || 108), mud: (o) => mud(o.color || '#3c2e22', o.seed || 109), rubber: (o) => rubber(o.color || '#2c2e32', o.seed || 110), epoxy: (o) => epoxy(o.color || '#6a6e70', o.seed || 111),
  deck: (o) => deck(o.color || '#7a7468', o.seed || 112), hay: (o) => hay(o.color || '#b8a050', o.seed || 113), shiplap: (o) => shiplap(o.color || '#a8a498', o.seed || 114), beadboard: (o) => beadboard(o.color || '#c4c0ae', o.seed || 115),
  floral: (o) => floral(o.color || '#b8a888', o.accent || '#8a4a5a', o.seed || 116), damask: (o) => damask(o.color || '#4a1c28', o.accent || '#7a3a48', o.seed || 117), stucco: (o) => stucco(o.color || '#b4ac98', o.seed || 118), siding: (o) => siding(o.color || '#8a9aa0', o.seed || 119),
  castlewall: (o) => castleWall(o.color || '#6e6e68', o.seed || 120), mosaic: (o) => mosaic(o.color || '#4a8a9a', o.seed || 121), acoustic: (o) => acoustic(o.color || '#c8c4b0', o.seed || 122), padded: (o) => padded(o.color || '#d4d0bc', o.seed || 123),
  frosted: (o) => frosted(o.color || '#9ab0b0', o.seed || 124), tin: (o) => tin(o.color || '#b8b4a0', o.seed || 125), drywall: (o) => drywall(o.color || '#b8b6aa', o.seed || 126), lockermetal: (o) => lockerMetal(o.color || '#4a6a7a', o.seed || 127),
  steel: (o) => steel(o.color || '#a8adb0', o.seed || 128), cork: (o) => cork(o.color || '#b88c58', o.seed || 129), foam: (o) => foam(o.color || '#34363a', o.seed || 130), chainlink: (o) => chainlink(o.color || '#a8aeb2', o.seed || 131),
  velvet: (o) => velvet(o.color || '#5a1a2a', o.seed || 132), quilt: (o) => quilt(o.color || '#8a4a4a', o.seed || 133), ivy: (o) => ivy(o.color || '#5a6a44', o.seed || 134), roots: (o) => roots(o.color || '#4a3826', o.seed || 135),
  bone: (o) => bone(o.color || '#d8d0b4', o.seed || 136), flesh: (o) => flesh(o.color || '#8a3a3a', o.seed || 137), ice: (o) => ice(o.color || '#a8c8dc', o.seed || 138), charred: (o) => charred(o.color || '#1e1a18', o.seed || 139),
  ooze: (o) => ooze(o.color || '#2a4a26', o.seed || 140), paintedbrick: (o) => paintedBrick(o.color || '#c8c4b8', o.seed || 141),
};

// ================================================================= DECALS (alpha, 256x256 unless noted)
const dctx = (w = 256, h = 256) => ctx(w, h);
/** a long dragged smear of blood running down/across, with a handprint at the start */
export function decalBloodSmear(seed = 1, col = '#5a0a0a') {
  const [c, g] = dctx(); g.lineCap = 'round'; g.strokeStyle = col;
  for (let i = 0; i < 26; i++) { g.globalAlpha = 0.08 + rnd(seed + i) * 0.16; g.lineWidth = 26 + rnd(seed + i * 3) * 34; g.beginPath(); g.moveTo(60 + rnd(seed + i * 5) * 40, 24 + rnd(i) * 20); g.bezierCurveTo(70 + rnd(seed + i) * 50, 90, 120 + rnd(seed + i * 7) * 40, 150, 100 + rnd(seed + i * 9) * 60, 200 + rnd(i * 3) * 30); g.stroke(); }
  g.globalAlpha = 0.9; g.fillStyle = col; g.beginPath(); g.ellipse(112, 40, 38, 20, 0.1, 0, 7); g.fill(); for (let i = 0; i < 5; i++) { const x = 84 + i * 14 + rnd(seed + i) * 6, l = 20 + rnd(seed + i * 3) * 60; g.fillRect(x, 40, 6, l); g.beginPath(); g.arc(x + 3, 40 + l, 4.5, 0, 7); g.fill(); } g.globalAlpha = 1; return c;
}
/** thick congealed pool with a wet highlight, for floors */
export function decalBloodPool(seed = 2, col = '#4a0808') {
  const [c, g] = dctx(); const N = 12, pts = []; for (let k = 0; k < N; k++) { const a = k / N * 6.283, r = 62 + rnd(seed + k) * 42; pts.push([128 + Math.cos(a) * r, 128 + Math.sin(a) * r * 0.82]); }
  g.fillStyle = col; g.globalAlpha = 0.92; g.beginPath(); for (let k = 0; k < N; k++) { const p0 = pts[k], p1 = pts[(k + 1) % N], mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2; if (k === 0) g.moveTo(mx, my); const p2 = pts[(k + 1) % N], p3 = pts[(k + 2) % N]; g.quadraticCurveTo(p2[0], p2[1], (p2[0] + p3[0]) / 2, (p2[1] + p3[1]) / 2); } g.closePath(); g.fill();
  g.fillStyle = '#ff6a5a'; g.globalAlpha = 0.25; g.beginPath(); g.ellipse(108, 104, 30, 10, -0.5, 0, 7); g.fill(); g.globalAlpha = 0.9; g.fillStyle = col; for (let i = 0; i < 7; i++) { const a = rnd(seed + i * 5) * 6.283, d = 100 + rnd(seed + i * 3) * 24; g.beginPath(); g.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d * 0.8, 1.5 + rnd(i) * 4, 0, 7); g.fill(); } g.globalAlpha = 1; return c;
}
/** ceiling leak: a ring of damp with dripping streaks running down a wall */
export function decalDrips(seed = 3) {
  const [c, g] = dctx(); blotch(g, 128, 40, 90, '#2a1a08', 0.55); g.strokeStyle = '#2a1c0c'; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { g.globalAlpha = 0.25 + rnd(seed + i) * 0.4; g.lineWidth = 2 + rnd(seed + i * 3) * 5; const x = 50 + rnd(seed + i * 5) * 156; g.beginPath(); g.moveTo(x, 30); g.lineTo(x + (rnd(i) - 0.5) * 12, 90 + rnd(seed + i * 7) * 160); g.stroke(); } g.globalAlpha = 1; return c;
}
/** tide-line from an old flood: a horizontal brown band with scum, fading below */
export function decalWaterline(seed = 4) {
  const [c, g] = dctx(256, 128); const gr = g.createLinearGradient(0, 40, 0, 128); gr.addColorStop(0, 'rgba(60,40,20,0.7)'); gr.addColorStop(1, 'rgba(60,40,20,0.2)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 128); for (let x = 0; x <= 256; x += 8) g.lineTo(x, 40 + (rnd(seed + x) - 0.5) * 8); g.lineTo(256, 128); g.fill(); g.strokeStyle = 'rgba(20,12,4,0.7)'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= 256; x += 8) g.lineTo(x, 40 + (rnd(seed + x) - 0.5) * 8); g.stroke(); return c;
}
/** a cluster of bullet holes with cracked plaster around them */
export function decalBulletHoles(seed = 5) {
  const [c, g] = dctx(); for (let i = 0; i < 6; i++) { const x = 60 + rnd(seed + i * 3) * 140, y = 60 + rnd(seed + i * 5) * 140; blotch(g, x, y, 16, '#d8d0c0', 0.8); g.fillStyle = '#0a0a0a'; g.beginPath(); g.arc(x, y, 4 + rnd(i) * 2, 0, 7); g.fill(); g.strokeStyle = '#1a1a1a'; g.lineWidth = 1; for (let k = 0; k < 5; k++) { const a = rnd(seed + i * 9 + k) * 6.28; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (10 + rnd(k + i) * 16), y + Math.sin(a) * (10 + rnd(k * 2 + i) * 16)); g.stroke(); } } return c;
}
/** many small eyes scratched / painted in the dark (wall, closet door) */
export function decalEyes(seed = 6, col = '#d8d8c0') {
  const [c, g] = dctx(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 2; for (let i = 0; i < 12; i++) { const x = 30 + rnd(seed + i * 3) * 196, y = 30 + rnd(seed + i * 5) * 196, s = 8 + rnd(seed + i) * 12; g.globalAlpha = 0.5 + rnd(seed + i * 7) * 0.5; g.beginPath(); g.ellipse(x, y, s, s * 0.5, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, s * 0.32, 0, 7); g.fill(); } g.globalAlpha = 1; return c;
}
/** gouged tally marks (days counted, scratched into wood/plaster) */
export function decalTally(seed = 7, col = '#1a1410') {
  const [c, g] = dctx(); g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = 3; let gx = 20, gy = 30; for (let n = 0; n < 14; n++) { const x0 = gx; for (let i = 0; i < 4; i++) { g.globalAlpha = 0.85; g.beginPath(); g.moveTo(gx, gy + rnd(seed + n * 5 + i) * 3); g.lineTo(gx + 1, gy + 30); g.stroke(); gx += 7; } g.beginPath(); g.moveTo(x0 - 4, gy + 26); g.lineTo(gx - 2, gy + 4); g.stroke(); gx += 14; if (gx > 210) { gx = 20; gy += 52; } } g.globalAlpha = 1; return c;
}
/** occult sigil: double circle, pentagram, runes (chalk or paint) */
export function decalSigil(seed = 8, col = '#8a1010') {
  const [c, g] = dctx(); g.strokeStyle = col; g.lineWidth = 4; g.lineCap = 'round'; g.globalAlpha = 0.85; for (const r of [112, 100]) { g.beginPath(); g.arc(128, 128, r + rnd(seed) * 2, 0, 7); g.stroke(); }
  g.lineWidth = 3.5; g.beginPath(); for (let k = 0; k <= 5; k++) { const a = -Math.PI / 2 + k * 4 * Math.PI / 5; g.lineTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); } g.stroke(); g.lineWidth = 2.5; for (let k = 0; k < 10; k++) { const a = k * 0.628, x = 128 + Math.cos(a) * 106, y = 128 + Math.sin(a) * 106; g.beginPath(); g.moveTo(x - 4, y - 5); g.lineTo(x + 3 + rnd(seed + k) * 4, y); g.lineTo(x - 3, y + 6); g.stroke(); }
  for (let i = 0; i < 14; i++) { g.lineWidth = 2; g.beginPath(); const x = 128 + (rnd(seed + i * 3) - 0.5) * 150, y = 128 + (rnd(seed + i * 5) - 0.5) * 150; g.moveTo(x, y); g.lineTo(x + 3, y + 14 + rnd(i) * 40); g.stroke(); } g.globalAlpha = 1; return c;
}
/** broken-through wall hole: ragged plaster ring, lath, black void with a few bricks */
export function decalHole(seed = 9) {
  const [c, g] = dctx(); g.fillStyle = '#c8c0a8'; g.beginPath(); for (let k = 0; k <= 22; k++) { const a = k / 22 * 6.283, r = 96 + rnd(seed + k) * 22; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r * 0.9); } g.closePath(); g.fill();
  g.fillStyle = '#080606'; g.beginPath(); for (let k = 0; k <= 22; k++) { const a = k / 22 * 6.283, r = 66 + rnd(seed + k * 3) * 22; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r * 0.88); } g.closePath(); g.fill();
  g.fillStyle = '#6a3a2a'; for (let i = 0; i < 6; i++) g.fillRect(70 + rnd(seed + i) * 80, 150 + rnd(seed + i * 3) * 24, 22, 11); g.fillStyle = '#7a5a3a'; for (let i = 0; i < 5; i++) { g.save(); g.translate(128 + (i - 2) * 30, 50 + rnd(seed + i) * 6); g.rotate((rnd(i) - 0.5) * 0.3); g.fillRect(-2, 0, 4, 40); g.restore(); } return c;
}
/** muddy boot-print trail walking across a floor (wet earth) */
export function decalMudPrints(seed = 10, col = '#2a1c12') {
  const [c, g] = dctx(); g.fillStyle = col; for (let i = 0; i < 4; i++) { const x = i % 2 ? 150 : 90, y = 220 - i * 58; g.globalAlpha = 0.85 - i * 0.1; g.beginPath(); g.ellipse(x, y, 20, 32, 0, 0, 7); g.fill(); g.fillStyle = '#000'; g.globalAlpha = 0.18; for (let k = 0; k < 5; k++) g.fillRect(x - 16, y - 24 + k * 11, 32, 3); g.fillStyle = col; g.globalAlpha = 0.5; g.beginPath(); g.arc(x + (rnd(seed + i) - 0.5) * 50, y + 30, 4, 0, 7); g.fill(); } g.globalAlpha = 1; return c;
}
/** ivy creeping into a corner: tendrils with leaves, for walls and window frames */
export function decalIvy(seed = 11) {
  const [c, g] = dctx(); g.lineCap = 'round'; const branch = (x, y, a, l, d) => { if (d > 3) return; const nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l; g.strokeStyle = '#2a3a1c'; g.lineWidth = 3 - d * 0.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + nx) / 2 + (rnd(x + y) - 0.5) * 20, (y + ny) / 2 + (rnd(x * 2 + y) - 0.5) * 20, nx, ny); g.stroke(); for (let k = 0; k < 4; k++) { const t = (k + 1) / 5, lx = x + (nx - x) * t, ly = y + (ny - y) * t; g.fillStyle = k % 2 ? '#3a5a2a' : '#4a6a30'; g.save(); g.translate(lx, ly); g.rotate(a + (k % 2 ? 1.2 : -1.2)); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(9, -6, 18, 0); g.quadraticCurveTo(9, 7, 0, 0); g.fill(); g.restore(); } branch(nx, ny, a + 0.5, l * 0.7, d + 1); branch(nx, ny, a - 0.6, l * 0.65, d + 1); };
  branch(8, 248, -0.9, 70, 0); branch(8, 248, -0.3, 60, 0); return c;
}
/** scattered dead leaves (porches, floors of abandoned rooms) */
export function decalLeaves(seed = 12) {
  const [c, g] = dctx(); const cols = ['#7a4a1a', '#5a3a14', '#8a6a24', '#4a2a10']; for (let i = 0; i < 26; i++) { const x = rnd(seed + i * 3) * 256, y = rnd(seed + i * 5) * 256, s = 8 + rnd(seed + i) * 10; g.fillStyle = cols[i % 4]; g.globalAlpha = 0.9; g.save(); g.translate(x, y); g.rotate(rnd(seed + i * 7) * 6.28); g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s * 0.8, -s * 0.2, 0, s); g.quadraticCurveTo(-s * 0.8, -s * 0.2, 0, -s); g.fill(); g.strokeStyle = '#2a1808'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -s); g.lineTo(0, s); g.stroke(); g.restore(); } g.globalAlpha = 1; return c;
}
/** fallen plaster, brick chunks and dust on a floor */
export function decalDebris(seed = 13) {
  const [c, g] = dctx(); blotch(g, 128, 128, 120, '#b8b0a0', 0.4); for (let i = 0; i < 40; i++) { const x = 128 + (rnd(seed + i * 3) - 0.5) * 210, y = 128 + (rnd(seed + i * 5) - 0.5) * 210, s = 3 + rnd(seed + i) * 12; g.fillStyle = i % 4 ? '#c8c0ac' : '#8a4a3a'; g.globalAlpha = 0.9; g.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28 + rnd(i + k) * 0.7; g.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s * 0.75); } g.closePath(); g.fill(); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - s * 0.2, y + s * 0.5, s * 0.8, 1.4); } g.globalAlpha = 1; return c;
}
/** broken glass shards that catch the light */
export function decalGlass(seed = 14) {
  const [c, g] = dctx(); for (let i = 0; i < 38; i++) { const x = 128 + (rnd(seed + i * 3) - 0.5) * 220, y = 128 + (rnd(seed + i * 5) - 0.5) * 220, s = 3 + rnd(seed + i) * 14; g.fillStyle = 'rgba(200,225,235,0.55)'; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1; g.beginPath(); const a0 = rnd(seed + i * 7) * 6.28; g.moveTo(x + Math.cos(a0) * s, y + Math.sin(a0) * s); g.lineTo(x + Math.cos(a0 + 2.1) * s * 0.7, y + Math.sin(a0 + 2.1) * s * 0.7); g.lineTo(x + Math.cos(a0 + 3.6) * s * 0.4, y + Math.sin(a0 + 3.6) * s * 0.4); g.closePath(); g.fill(); g.stroke(); } return c;
}
/** loose paper sheets strewn on the floor, some with scribbles */
export function decalPaperPile(seed = 15) {
  const [c, g] = dctx(); for (let i = 0; i < 9; i++) { g.save(); g.translate(40 + rnd(seed + i * 3) * 176, 40 + rnd(seed + i * 5) * 176); g.rotate((rnd(seed + i * 7) - 0.5) * 1.6); g.fillStyle = i % 3 ? '#e8e2cc' : '#d4cca8'; g.fillRect(-26, -34, 52, 68); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.strokeRect(-26, -34, 52, 68); g.strokeStyle = '#2a2a3a'; g.globalAlpha = 0.6; g.lineWidth = 1.2; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(-20, -24 + k * 10); g.lineTo(-20 + 20 + rnd(seed + i + k) * 18, -24 + k * 10); g.stroke(); } g.globalAlpha = 1; g.restore(); } return c;
}
/** pile of grey ash / soot with a faint footprint */
export function decalAsh(seed = 16) {
  const [c, g] = dctx(); blotch(g, 128, 128, 112, '#2a2826', 0.85); blotch(g, 120, 118, 70, '#6a6864', 0.5); g.fillStyle = '#14120f'; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(132, 140, 14, 26, 0.2, 0, 7); g.fill(); g.globalAlpha = 1; speck(g, 256, 256, 80, '#8a8884', 0.6, 1, 2, seed); return c;
}
/** candle-wax drips and a puddle (altars, tables, floors) */
export function decalWax(seed = 17, col = '#e8dcb8') {
  const [c, g] = dctx(); g.fillStyle = col; g.globalAlpha = 0.95; g.beginPath(); g.ellipse(128, 160, 56, 32, 0, 0, 7); g.fill(); for (let i = 0; i < 5; i++) { const x = 92 + i * 17 + rnd(seed + i) * 6, l = 14 + rnd(seed + i * 3) * 60, w = 7 + rnd(seed + i * 5) * 6; g.beginPath(); g.moveTo(x - w / 2, 120); g.lineTo(x + w / 2, 120); g.lineTo(x + w * 0.35, 130 + l); g.arc(x, 130 + l, w * 0.55, 0, Math.PI); g.lineTo(x - w * 0.35, 130 + l); g.closePath(); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(112, 150, 16, 6, 0, 0, 7); g.fill(); g.globalAlpha = 1; return c;
}
/** a line of salt on a threshold with spilled grains */
export function decalSalt(seed = 18) {
  const [c, g] = dctx(256, 128); g.fillStyle = '#f0f0ea'; for (let i = 0; i < 700; i++) { const x = rnd(seed + i * 2) * 256, y = 64 + (rnd(seed + i * 3) - 0.5) * (14 + (i % 7 === 0 ? 40 : 0)); g.globalAlpha = 0.5 + rnd(seed + i) * 0.5; g.fillRect(x, y, 1 + rnd(i) * 1.6, 1 + rnd(i * 2) * 1.6); } g.globalAlpha = 1; return c;
}
/** shattered mirror / glass: radial cracks from an impact point */
export function decalMirrorCrack(seed = 19) {
  const [c, g] = dctx(); const cx = 100 + rnd(seed) * 60, cy = 100 + rnd(seed + 1) * 60; g.strokeStyle = 'rgba(235,245,250,0.9)'; g.lineWidth = 1.6; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 + rnd(seed + i) * 0.3, l = 90 + rnd(seed + i * 3) * 80; g.beginPath(); g.moveTo(cx, cy); let x = cx, y = cy; for (let k = 1; k <= 5; k++) { x += Math.cos(a + (rnd(seed + i * 9 + k) - 0.5) * 0.3) * l / 5; y += Math.sin(a + (rnd(seed + i * 7 + k) - 0.5) * 0.3) * l / 5; g.lineTo(x, y); } g.stroke(); }
  g.lineWidth = 1; for (const r of [24, 46, 74]) { g.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.28; const rr = r * (0.9 + rnd(seed + i + r) * 0.2); g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.stroke(); } g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill(); return c;
}
/** glistening slime trail with a few drips (wall or floor) */
export function decalSlimeTrail(seed = 20, col = '#7ab84a') {
  const [c, g] = dctx(); g.lineCap = 'round'; g.strokeStyle = col; g.globalAlpha = 0.45; g.lineWidth = 22; g.beginPath(); g.moveTo(10, 200); g.bezierCurveTo(90, 120, 150, 230, 246, 70); g.stroke(); g.globalAlpha = 0.6; g.lineWidth = 10; g.stroke(); g.strokeStyle = '#eaffd0'; g.globalAlpha = 0.55; g.lineWidth = 2.5; g.beginPath(); g.moveTo(10, 196); g.bezierCurveTo(90, 116, 150, 226, 246, 66); g.stroke();
  g.fillStyle = col; g.globalAlpha = 0.6; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(30 + i * 38, 190 - i * 14 + 16 + rnd(seed + i) * 20, 3, 8 + rnd(i) * 6, 0, 0, 7); g.fill(); } g.globalAlpha = 1; return c;
}
/** two boards nailed in an X over a window or door (boarded up) */
export function decalBoardX(seed = 21) {
  const [c, g] = dctx(); for (const s of [1, -1]) { g.save(); g.translate(128, 128); g.rotate(s * 0.62 + (rnd(seed + s) - 0.5) * 0.08); const gr = g.createLinearGradient(0, -20, 0, 20); gr.addColorStop(0, '#7a6244'); gr.addColorStop(1, '#4a3822'); g.fillStyle = gr; g.fillRect(-170, -18, 340, 36); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-170, -12 + i * 6); g.lineTo(170, -12 + i * 6 + (rnd(seed + i) - 0.5) * 5); g.stroke(); } g.fillStyle = '#1a1a1a'; for (const x of [-140, 140, 0]) { g.beginPath(); g.arc(x, 0, 3.5, 0, 7); g.fill(); } g.restore(); } return c;
}
/** child-height handprints in paint (colourful, small, a row of them) */
export function decalPaintHands(seed = 22) {
  const [c, g] = dctx(); const cols = ['#d84a4a', '#4a8ad8', '#e0c040', '#58b058']; for (let i = 0; i < 6; i++) { const x = 40 + (i % 3) * 78, y = 70 + Math.floor(i / 3) * 110 + (rnd(seed + i) - 0.5) * 14; g.fillStyle = cols[i % 4]; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(x, y + 14, 15, 16, 0, 0, 7); g.fill(); for (let f = 0; f < 5; f++) { g.beginPath(); g.ellipse(x - 14 + f * 7, y - 8 - (f === 0 || f === 4 ? -4 : 0) - (f === 2 ? 4 : 0), 3.6, 10, (f - 2) * 0.12, 0, 7); g.fill(); } } g.globalAlpha = 1; return c;
}

export const DECALS3 = {
  bloodsmear: (s, o) => decalBloodSmear(s, o.col), bloodpool: (s, o) => decalBloodPool(s, o.col), drips: (s) => decalDrips(s), waterline: (s) => decalWaterline(s), bulletholes: (s) => decalBulletHoles(s),
  eyes: (s, o) => decalEyes(s, o.col), tally: (s, o) => decalTally(s, o.col), sigil: (s, o) => decalSigil(s, o.col), hole: (s) => decalHole(s), mudprints: (s, o) => decalMudPrints(s, o.col),
  ivydecal: (s) => decalIvy(s), leaves: (s) => decalLeaves(s), debris: (s) => decalDebris(s), glass: (s) => decalGlass(s), paperpile: (s) => decalPaperPile(s), ash: (s) => decalAsh(s),
  wax: (s, o) => decalWax(s, o.col), salt: (s) => decalSalt(s), mirrorcrack: (s) => decalMirrorCrack(s), slimetrail: (s, o) => decalSlimeTrail(s, o.col), boardx: (s) => decalBoardX(s), painthands: (s) => decalPaintHands(s),
};
