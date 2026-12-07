// Texture pack 2: 30+ more surfaces, 16 more decals, 10 more prop textures. Same style as paint.js:
// flat colour + dark seams + layered wear. Surfaces tile; decals have alpha. All return canvases.
// Registered automatically in dress.js (surface(kind), decal(kind)); use them via those, not directly.
import { rnd, shade, mixHex, cv, speck } from './paint.js';

const ctx = (w, h) => { const c = cv(w, h); return [c, c.getContext('2d')]; };
const grain = (g, w, h, amt = 10, seed = 1) => { const d = g.getImageData(0, 0, w, h), p = d.data; for (let i = 0; i < p.length; i += 4) { const n = (rnd(seed + i * 0.013) - 0.5) * amt; p[i] += n; p[i + 1] += n; p[i + 2] += n; } g.putImageData(d, 0, 0); };
const blotch = (g, x, y, r, col, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; };
const streaks = (g, w, h, n, col, a, seed = 1, len = 0.5) => { g.strokeStyle = col; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = rnd(seed + i * 3.3) * w, y0 = rnd(seed + i * 5.1) * h * 0.3, l = (0.15 + rnd(seed + i * 7.7) * len) * h; g.globalAlpha = a * (0.4 + 0.6 * rnd(seed + i)); g.lineWidth = 1 + rnd(seed + i * 9) * 5; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (rnd(i) - 0.5) * 6, y0 + l); g.stroke(); } g.globalAlpha = 1; };
const scratch = (g, w, h, n, col, a, seed = 1, len = 60) => { g.strokeStyle = col; g.lineCap = 'round'; for (let i = 0; i < n; i++) { g.globalAlpha = a * (0.4 + 0.6 * rnd(seed + i)); g.lineWidth = 0.7 + rnd(seed + i * 2) * 1.6; const x = rnd(seed + i * 3) * w, y = rnd(seed + i * 5) * h, an = rnd(seed + i * 7) * 6.28, l = len * (0.3 + rnd(seed + i * 11)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke(); } g.globalAlpha = 1; };
/** soft vignette darkening toward tile edges: stops tiles from reading as a repeating grid of bright centres. */
const edgeDark = (g, w, h, a = 0.25) => { const gr = g.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.75); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, '#000'); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalAlpha = 1; };
/** value-noise "mottling" so a flat colour has big soft cloud variation */
const mottle = (g, w, h, base, amt = 0.22, seed = 1, cell = 64) => { for (let y = -cell; y < h + cell; y += cell / 2) for (let x = -cell; x < w + cell; x += cell / 2) { const k = rnd(seed + x * 0.31 + y * 1.7) - 0.5; blotch(g, x + cell / 2, y + cell / 2, cell * (0.7 + rnd(seed + x + y) * 0.5), k > 0 ? shade(base, 1.35) : shade(base, 0.55), Math.abs(k) * amt * 1.6); } };
/** rust: orange-brown blooms creeping from edges and seams */
const rustBloom = (g, w, h, a = 0.5, seed = 1) => { for (let i = 0; i < 14; i++) { const x = rnd(seed + i * 2.1) * w, y = rnd(seed + i * 3.7) * h; blotch(g, x, y, 14 + rnd(seed + i) * 40, i % 3 ? '#7a3b1a' : '#4a2410', a); speck(g, w, h, 6, '#a4572a', a * 0.6, 1, 3, seed + i * 9); } };
const FONT_SANS = '"DejaVu Sans", Arial, sans-serif';
const FONT_TYPE = '"Courier New", "Liberation Mono", "DejaVu Sans Mono", monospace';
const FONT_HAND = '"Comic Sans MS", "Bradley Hand", "DejaVu Sans", cursive';
const fit = (g, text, w, size, font, weight = 'bold') => { let s = size; g.font = `${weight} ${s}px ${font}`; while (g.measureText(text).width > w && s > 8) { s *= 0.94; g.font = `${weight} ${s}px ${font}`; } return s; };

// ===================================================================== SURFACES (tile) =====
/** herringbone / parquet wood floor, waxed and worn in the traffic lane */
export function parquet(base = '#6a4a2e', seed = 31) {
  const [c, g] = ctx(512, 512), s = 64;
  g.fillStyle = shade(base, 0.35); g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) { const horiz = (r + k) % 2 === 0; g.fillStyle = shade(base, 0.78 + 0.4 * rnd(seed + r * 9 + k)); const x = k * s, y = r * s; for (let i = 0; i < 4; i++) { if (horiz) g.fillRect(x + 1, y + i * 16 + 1, s - 2, 14); else g.fillRect(x + i * 16 + 1, y + 1, 14, s - 2); } g.strokeStyle = shade(base, 0.55); g.globalAlpha = 0.4; g.lineWidth = 1; for (let i = 0; i < 4; i++) { g.beginPath(); if (horiz) { g.moveTo(x, y + i * 16 + 6 + rnd(seed + i + r) * 4); g.lineTo(x + s, y + i * 16 + 8); } else { g.moveTo(x + i * 16 + 6 + rnd(seed + i + k) * 4, y); g.lineTo(x + i * 16 + 8, y + s); } g.stroke(); } g.globalAlpha = 1; }
  blotch(g, 256, 256, 230, '#000', 0.22); scratch(g, 512, 512, 40, '#d8b888', 0.25, seed, 90);
  for (let i = 0; i < 4; i++) blotch(g, rnd(seed + i * 5) * 512, rnd(seed + i * 8) * 512, 40 + rnd(i) * 50, '#1a0c04', 0.45);
  grain(g, 512, 512, 12, seed); return c;
}
/** big old square tile floor (hospital/school/bathroom) in one colour, dirty grout, chipped corners */
export function floorTile(base = '#8a9a94', grout = '#3a3e38', seed = 32) {
  const [c, g] = ctx(512, 512), s = 128; g.fillStyle = grout; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { g.fillStyle = shade(base, 0.82 + 0.3 * rnd(seed + r * 4 + k)); g.fillRect(k * s + 3, r * s + 3, s - 6, s - 6); mottle(g, 512, 512, base, 0.02, seed + r, 64); g.fillStyle = grout; g.globalAlpha = 0.7; g.beginPath(); g.moveTo(k * s + 3, r * s + 3); g.lineTo(k * s + 3 + 10 + rnd(seed + k) * 14, r * s + 3); g.lineTo(k * s + 3, r * s + 3 + 10 + rnd(seed + r) * 14); g.fill(); g.globalAlpha = 1; }
  scratch(g, 512, 512, 30, '#1a1a16', 0.35, seed, 70); for (let i = 0; i < 6; i++) blotch(g, rnd(seed + i * 9) * 512, rnd(seed + i * 11) * 512, 50 + rnd(i) * 50, '#1a1a10', 0.3);
  grain(g, 512, 512, 10, seed); return c;
}
/** subway-style small brick tile in staggered rows, glossy highlights */
export function subwayTile(base = '#c8d0c8', grout = '#6a6e64', seed = 33) {
  const [c, g] = ctx(512, 512), w = 64, h = 32; g.fillStyle = grout; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 16; r++) for (let k = -1; k < 9; k++) { const x = k * w + (r % 2) * 32; g.fillStyle = shade(base, 0.88 + 0.2 * rnd(seed + r * 13 + k)); g.fillRect(x + 2, r * h + 2, w - 4, h - 4); g.fillStyle = '#fff'; g.globalAlpha = 0.18; g.fillRect(x + 2, r * h + 2, w - 4, 6); g.globalAlpha = 1; }
  streaks(g, 512, 512, 26, '#2a2a20', 0.35, seed, 0.8); blotch(g, 256, 512, 240, '#1a1a10', 0.4); grain(g, 512, 512, 8, seed); return c;
}
/** corrugated sheet metal: vertical ribs, rust at the seams, bullet-hole dents */
export function corrugated(base = '#7a8084', seed = 34, rust = 0.4) {
  const [c, g] = ctx(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, shade(base, 1.3)); gr.addColorStop(0.5, shade(base, 0.7)); gr.addColorStop(1, shade(base, 1.2)); g.fillStyle = gr; g.fillRect(x, 0, 16, 256); }
  streaks(g, 256, 256, 22, '#2a1a10', 0.35, seed, 0.9); rustBloom(g, 256, 256, rust, seed);
  for (let i = 0; i < 3; i++) { const x = rnd(seed + i) * 256, y = rnd(seed + i * 4) * 256; g.fillStyle = '#0a0a0a'; g.beginPath(); g.arc(x, y, 3 + rnd(i) * 2, 0, 7); g.fill(); blotch(g, x, y, 14, '#2a1a10', 0.5); }
  grain(g, 256, 256, 14, seed); return c;
}
/** diamond-plate steel floor */
export function diamondPlate(base = '#6c7278', seed = 35) {
  const [c, g] = ctx(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) { const x = k * 32 + (r % 2) * 0 + 16, y = r * 32 + 16, flip = (r + k) % 2; g.save(); g.translate(x, y); g.rotate(flip ? Math.PI / 4 : -Math.PI / 4); g.fillStyle = shade(base, 1.45); g.fillRect(-9, -2.5, 18, 5); g.fillStyle = shade(base, 0.5); g.fillRect(-9, 2.5, 18, 2); g.restore(); }
  rustBloom(g, 256, 256, 0.3, seed); scratch(g, 256, 256, 30, '#d0d6da', 0.25, seed, 40); blotch(g, 128, 128, 120, '#000', 0.25); grain(g, 256, 256, 10, seed); return c;
}
/** chain-link / wire mesh on transparent-looking dark backing (use for fences, cages, vents) */
export function wireMesh(col = '#9aa0a4', seed = 36) {
  const [c, g] = ctx(256, 256); g.fillStyle = '#0c0d10'; g.fillRect(0, 0, 256, 256); g.strokeStyle = col; g.lineWidth = 2.4; g.globalAlpha = 0.85;
  for (let i = -8; i < 24; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + 256, 256); g.stroke(); g.beginPath(); g.moveTo(i * 16 + 256, 0); g.lineTo(i * 16, 256); g.stroke(); }
  g.globalAlpha = 1; rustBloom(g, 256, 256, 0.2, seed); grain(g, 256, 256, 8, seed); return c;
}
/** corrugated cardboard / packing boxes: tape seam, printed marks, water damage */
export function cardboard(base = '#a8825a', seed = 37) {
  const [c, g] = ctx(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.globalAlpha = 0.18; g.strokeStyle = shade(base, 0.6); for (let y = 0; y < 256; y += 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } g.globalAlpha = 1;
  g.fillStyle = '#c8b890'; g.globalAlpha = 0.85; g.fillRect(118, 0, 20, 256); g.globalAlpha = 1; g.fillStyle = '#2a2018'; g.globalAlpha = 0.6; g.font = `bold 22px ${FONT_SANS}`; g.fillText('THIS SIDE UP', 20, 60); g.fillText('FRAGILE', 160, 210); g.globalAlpha = 1;
  blotch(g, 40, 220, 70, '#3a2810', 0.5); scratch(g, 256, 256, 10, '#5a4228', 0.4, seed, 50); grain(g, 256, 256, 14, seed); return c;
}
/** leather / vinyl upholstery with buttoned diamonds and cracks */
export function leather(base = '#4a2a22', seed = 38) {
  const [c, g] = ctx(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const x = k * 64 + (r % 2) * 32, y = r * 64; blotch(g, x + 32, y + 32, 44, shade(base, 1.5), 0.35); g.fillStyle = shade(base, 0.3); g.beginPath(); g.arc(x + 32, y + 32, 3.5, 0, 7); g.fill(); }
  g.strokeStyle = shade(base, 0.35); g.lineWidth = 2; g.globalAlpha = 0.6; for (let i = -4; i < 12; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 256, 256); g.stroke(); g.beginPath(); g.moveTo(i * 64 + 256, 0); g.lineTo(i * 64, 256); g.stroke(); } g.globalAlpha = 1;
  scratch(g, 256, 256, 24, shade(base, 0.25), 0.5, seed, 26); speck(g, 256, 256, 90, shade(base, 1.6), 0.18, 1, 2, seed); grain(g, 256, 256, 16, seed); return c;
}
/** plaid / tartan blanket or curtain */
export function plaid(a = '#6a2a2a', b = '#2a3a2a', seed = 39) {
  const [c, g] = ctx(256, 256); g.fillStyle = a; g.fillRect(0, 0, 256, 256);
  g.globalAlpha = 0.55; g.fillStyle = b; for (const x of [32, 96, 192]) { g.fillRect(x, 0, 24, 256); g.fillRect(0, x, 256, 24); } g.globalAlpha = 0.7; g.fillStyle = '#d8d0b0'; for (const x of [76, 172]) { g.fillRect(x, 0, 3, 256); g.fillRect(0, x, 256, 3); } g.globalAlpha = 1;
  g.globalAlpha = 0.2; g.strokeStyle = '#000'; for (let i = 0; i < 256; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); } g.globalAlpha = 1; blotch(g, 128, 128, 120, '#000', 0.25); blotch(g, 60, 200, 30, '#2a0a0a', 0.5); grain(g, 256, 256, 14, seed); return c;
}
/** knitted / woven rug: border, central medallion, threadbare patches */
export function rug(base = '#6a2a2a', accent = '#c8a060', seed = 40) {
  const [c, g] = ctx(512, 512); g.fillStyle = base; g.fillRect(0, 0, 512, 512); g.strokeStyle = accent; g.lineWidth = 8; g.strokeRect(24, 24, 464, 464); g.lineWidth = 3; g.strokeRect(46, 46, 420, 420);
  g.fillStyle = accent; g.globalAlpha = 0.7; g.beginPath(); g.moveTo(256, 120); g.lineTo(392, 256); g.lineTo(256, 392); g.lineTo(120, 256); g.closePath(); g.fill(); g.fillStyle = base; g.beginPath(); g.moveTo(256, 170); g.lineTo(342, 256); g.lineTo(256, 342); g.lineTo(170, 256); g.closePath(); g.fill(); g.globalAlpha = 1;
  g.globalAlpha = 0.35; g.strokeStyle = '#000'; for (let i = 0; i < 512; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); } g.globalAlpha = 1;
  for (let i = 0; i < 4; i++) blotch(g, rnd(seed + i) * 512, rnd(seed + i * 4) * 512, 40 + rnd(i) * 50, '#d0c0a0', 0.3); for (let i = 0; i < 3; i++) blotch(g, rnd(seed + i * 7) * 512, rnd(seed + i * 5) * 512, 28, '#1a0a08', 0.6);
  grain(g, 512, 512, 18, seed); return c;
}
/** dirt / mud with wet patches, footprints pressed in, pebbles */
export function dirt(base = '#4a3a2a', seed = 41) {
  const [c, g] = ctx(512, 512); g.fillStyle = base; g.fillRect(0, 0, 512, 512); mottle(g, 512, 512, base, 0.3, seed, 96);
  speck(g, 512, 512, 240, shade(base, 0.55), 0.6, 2, 8, seed); speck(g, 512, 512, 140, shade(base, 1.4), 0.4, 1, 4, seed + 30); speck(g, 512, 512, 40, '#8a8478', 0.8, 2, 5, seed + 60);
  for (let i = 0; i < 5; i++) blotch(g, rnd(seed + i * 5) * 512, rnd(seed + i * 8) * 512, 40 + rnd(i) * 50, '#0a0806', 0.55);
  grain(g, 512, 512, 14, seed); return c;
}
/** gravel: dense stones in several greys */
export function gravel(base = '#7a7770', seed = 42) {
  const [c, g] = ctx(256, 256); g.fillStyle = shade(base, 0.4); g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) { const x = rnd(seed + i) * 256, y = rnd(seed + i * 3) * 256, r = 2 + rnd(seed + i * 5) * 5; g.fillStyle = shade(base, 0.6 + rnd(seed + i * 7) * 0.8); g.beginPath(); g.ellipse(x, y, r, r * 0.7, rnd(i) * 3, 0, 7); g.fill(); g.fillStyle = '#000'; g.globalAlpha = 0.25; g.beginPath(); g.ellipse(x + 1, y + 1.5, r, r * 0.6, rnd(i) * 3, 0, 7); g.fill(); g.globalAlpha = 1; }
  grain(g, 256, 256, 14, seed); return c;
}
/** snow / frost: bluish white drifts with footprints and ice glints */
export function snow(base = '#c8d4e0', seed = 43) {
  const [c, g] = ctx(512, 512); g.fillStyle = base; g.fillRect(0, 0, 512, 512); mottle(g, 512, 512, base, 0.16, seed, 110); speck(g, 512, 512, 120, '#fff', 0.7, 1, 2.5, seed); speck(g, 512, 512, 50, '#8aa0b8', 0.5, 2, 9, seed + 9); grain(g, 512, 512, 6, seed); return c;
}
/** sand: dunes ripples + shell flecks */
export function sand(base = '#b89c6a', seed = 44) {
  const [c, g] = ctx(512, 512); g.fillStyle = base; g.fillRect(0, 0, 512, 512); g.strokeStyle = shade(base, 0.8); g.lineWidth = 2; g.globalAlpha = 0.5; for (let y = 8; y < 512; y += 18) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 5 + (rnd(seed + x + y) - 0.5) * 3); g.stroke(); } g.globalAlpha = 1; speck(g, 512, 512, 300, shade(base, 1.3), 0.5, 1, 2, seed); speck(g, 512, 512, 100, shade(base, 0.6), 0.5, 1, 2, seed + 5); grain(g, 512, 512, 12, seed); return c;
}
/** bark: dark vertical furrows for trunks */
export function bark(base = '#3a2c20', seed = 45) {
  const [c, g] = ctx(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { const x = rnd(seed + i) * 256, w = 3 + rnd(seed + i * 2) * 8; g.fillStyle = shade(base, 0.45); g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 256; y += 32) g.lineTo(x + Math.sin(y * 0.03 + i) * 6, y); for (let y = 256; y >= 0; y -= 32) g.lineTo(x + w + Math.sin(y * 0.03 + i) * 6, y); g.fill(); g.fillStyle = shade(base, 1.5); g.globalAlpha = 0.3; g.fillRect(x + w, 0, 1.5, 256); g.globalAlpha = 1; }
  blotch(g, 60, 80, 40, '#4a5a34', 0.3); grain(g, 256, 256, 14, seed); return c;
}
/** moss / lichen patches over a dark base (for stones, graves, north walls) */
export function moss(base = '#2a3a22', seed = 46) {
  const [c, g] = ctx(256, 256); g.fillStyle = shade(base, 0.45); g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) blotch(g, rnd(seed + i) * 256, rnd(seed + i * 3) * 256, 14 + rnd(seed + i * 5) * 40, i % 2 ? base : shade(base, 1.5), 0.7);
  speck(g, 256, 256, 260, shade(base, 1.9), 0.4, 1, 2.2, seed); grain(g, 256, 256, 14, seed); return c;
}
/** raw hospital-green / institutional glossy paint wall with scuffs at chair height and a dado line */
export function institutional(base = '#7fa08a', top = '#d8d4bc', seed = 47) {
  const [c, g] = ctx(512, 512); g.fillStyle = top; g.fillRect(0, 0, 512, 512); g.fillStyle = base; g.fillRect(0, 230, 512, 282); g.fillStyle = shade(base, 0.55); g.fillRect(0, 226, 512, 6);
  g.fillStyle = '#fff'; g.globalAlpha = 0.07; g.fillRect(0, 232, 512, 40); g.globalAlpha = 1;
  streaks(g, 512, 512, 22, '#3a3220', 0.3, seed, 0.7); scratch(g, 512, 512, 50, '#1a1a14', 0.3, seed, 40); for (let i = 0; i < 10; i++) { g.fillStyle = shade(base, 0.5); g.globalAlpha = 0.35; g.beginPath(); g.ellipse(rnd(seed + i) * 512, 340 + rnd(seed + i * 3) * 60, 20 + rnd(i) * 30, 6, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
  blotch(g, 256, 0, 200, '#3a2a10', 0.4); grain(g, 512, 512, 9, seed); return c;
}
/** school/office wall: cinderblock painted, with visible block seams */
export function cinderblock(base = '#a8a89c', seed = 48) {
  const [c, g] = ctx(512, 512), w = 128, h = 64; g.fillStyle = shade(base, 0.45); g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) { g.fillStyle = shade(base, 0.9 + 0.2 * rnd(seed + r * 9 + k)); g.fillRect(k * w + (r % 2) * 64 + 3, r * h + 3, w - 6, h - 6); }
  streaks(g, 512, 512, 20, '#2a2a22', 0.35, seed, 0.9); blotch(g, 256, 520, 260, '#14140e', 0.5); speck(g, 512, 512, 140, shade(base, 0.6), 0.4, 1, 3, seed); grain(g, 512, 512, 12, seed); return c;
}
/** wood panelling (vertical boards with groove lines) for cabins and 70s basements */
export function panelling(base = '#6a4a30', seed = 49) {
  const [c, g] = ctx(256, 256), s = 32; g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) { g.fillStyle = shade(base, 0.8 + 0.35 * rnd(seed + i)); g.fillRect(i * s, 0, s, 256); g.strokeStyle = shade(base, 0.55); g.globalAlpha = 0.5; g.lineWidth = 1; for (let k = 0; k < 4; k++) { const x = i * s + 6 + rnd(seed + i * 5 + k) * (s - 12); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 4, 80, x - 4, 170, x, 256); g.stroke(); } g.globalAlpha = 1; g.fillStyle = '#0c0804'; g.fillRect(i * s - 1, 0, 3, 256); }
  blotch(g, 128, 40, 100, '#1a0c04', 0.35); grain(g, 256, 256, 12, seed); return c;
}
/** floral / striped / nursery wallpaper variants */
export function stripes(base = '#b8a888', accent = '#8a7a5a', seed = 50, w = 32) {
  const [c, g] = ctx(512, 512); g.fillStyle = base; g.fillRect(0, 0, 512, 512); g.fillStyle = accent; for (let x = 0; x < 512; x += w * 2) g.fillRect(x, 0, w, 512);
  g.fillStyle = shade(accent, 0.7); g.globalAlpha = 0.4; for (let x = 0; x < 512; x += w * 2) g.fillRect(x + w - 2, 0, 2, 512); g.globalAlpha = 1;
  streaks(g, 512, 512, 22, shade(base, 0.35), 0.4, seed, 0.9); blotch(g, 140, 80, 150, '#3a2410', 0.5); g.fillStyle = shade(base, 1.4); g.globalAlpha = 0.7; g.beginPath(); g.moveTo(512, 400); g.lineTo(512, 512); g.lineTo(400, 512); g.quadraticCurveTo(450, 470, 512, 400); g.fill(); g.globalAlpha = 1; grain(g, 512, 512, 10, seed); return c;
}
export function nursery(base = '#c8d4c0', seed = 51) {
  const [c, g] = ctx(512, 512); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const x = k * 128 + (r % 2) * 64 + 40, y = r * 128 + 50; g.fillStyle = ['#d8a0a0', '#a0b8d8', '#d8d0a0'][(r + k) % 3]; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); g.beginPath(); g.arc(x - 12, y - 14, 8, 0, 7); g.arc(x + 12, y - 14, 8, 0, 7); g.fill(); g.fillStyle = '#2a2a2a'; g.beginPath(); g.arc(x - 5, y - 2, 2, 0, 7); g.arc(x + 5, y - 2, 2, 0, 7); g.fill(); }
  streaks(g, 512, 512, 20, '#3a3020', 0.4, seed, 0.8); blotch(g, 300, 40, 150, '#3a2410', 0.5); scratch(g, 512, 512, 20, '#6a6a5a', 0.3, seed, 60); grain(g, 512, 512, 10, seed); return c;
}
/** ceiling: popcorn stipple, with smoke staining */
export function popcorn(base = '#cfc9b4', seed = 52) {
  const [c, g] = ctx(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256); speck(g, 256, 256, 500, shade(base, 0.7), 0.55, 1, 3, seed); speck(g, 256, 256, 400, shade(base, 1.15), 0.55, 1, 2.4, seed + 4); blotch(g, 128, 128, 140, '#6a4a22', 0.35); grain(g, 256, 256, 8, seed); return c;
}
/** old plank ceiling / attic joists */
export function attic(base = '#5a4430', seed = 53) {
  const [c, g] = ctx(256, 256), s = 64; g.fillStyle = shade(base, 0.35); g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) { g.fillStyle = shade(base, 0.8 + 0.3 * rnd(seed + i)); g.fillRect(i * s + 2, 0, s - 4, 256); g.strokeStyle = shade(base, 0.5); g.globalAlpha = 0.45; for (let k = 0; k < 4; k++) { const x = i * s + 8 + rnd(seed + i * 5 + k) * (s - 16); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 5, 80, x - 5, 170, x, 256); g.stroke(); } g.globalAlpha = 1; }
  for (let i = 0; i < 6; i++) blotch(g, rnd(seed + i) * 256, rnd(seed + i * 3) * 256, 14 + rnd(i) * 28, '#d8d0b0', 0.2); speck(g, 256, 256, 80, '#d8d0b0', 0.3, 1, 3, seed); grain(g, 256, 256, 14, seed); return c;
}
/** peeling ceiling/wall paint over plaster lath: heavily decayed layered flat texture */
export function decayedPlaster(base = '#a89a80', seed = 54) {
  const [c, g] = ctx(512, 512); g.fillStyle = base; g.fillRect(0, 0, 512, 512); mottle(g, 512, 512, base, 0.25, seed, 120);
  for (let i = 0; i < 9; i++) { const x = rnd(seed + i * 2) * 460 + 20, y = rnd(seed + i * 3) * 460 + 20, r = 30 + rnd(seed + i) * 60; g.fillStyle = '#6a5c44'; g.beginPath(); g.ellipse(x, y, r, r * 0.65, rnd(i) * 3, 0, 7); g.fill(); g.strokeStyle = '#3a3020'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#3a2c20'; g.globalAlpha = 0.6; for (let k = 0; k < 4; k++) g.fillRect(x - r * 0.7, y - r * 0.3 + k * r * 0.2, r * 1.4, 3); g.globalAlpha = 1; }
  streaks(g, 512, 512, 26, '#2a1a0a', 0.4, seed, 0.9); grain(g, 512, 512, 12, seed); return c;
}
/** mouldy / bloom-stained wall: black spore blooms and green fuzz */
export function mould(base = '#8d9a8a', seed = 55) {
  const [c, g] = ctx(512, 512); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 18; i++) { const x = rnd(seed + i * 2) * 512, y = 200 + rnd(seed + i * 3) * 312; blotch(g, x, y, 20 + rnd(seed + i) * 60, i % 3 ? '#14180e' : '#3a4a22', 0.6); speck(g, 512, 512, 24, '#0a0e08', 0.5, 1, 3, seed + i * 4); }
  streaks(g, 512, 512, 20, '#2a2a1a', 0.4, seed, 0.9); blotch(g, 256, 540, 300, '#0a0e08', 0.6); grain(g, 512, 512, 10, seed); return c;
}
/** blood-red wet stains over wall (horror staple; use sparingly): drip runs + smears */
export function bloodWall(base = '#8d8a80', seed = 56) {
  const [c, g] = ctx(512, 512); g.fillStyle = base; g.fillRect(0, 0, 512, 512); g.lineCap = 'round';
  for (let i = 0; i < 12; i++) { const x = rnd(seed + i * 3) * 512, y0 = rnd(seed + i * 5) * 200, l = 80 + rnd(seed + i * 7) * 260; g.strokeStyle = i % 2 ? '#4a0a0a' : '#6a1010'; g.lineWidth = 4 + rnd(seed + i) * 10; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (rnd(i) - 0.5) * 8, y0 + l); g.stroke(); g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(x + (rnd(i) - 0.5) * 8, y0 + l, g.lineWidth * 0.7, 0, 7); g.fill(); }
  g.globalAlpha = 1; blotch(g, 200, 100, 120, '#5a0c0c', 0.7); blotch(g, 380, 60, 70, '#6a1010', 0.6); grain(g, 512, 512, 10, seed); return c;
}
/** green chalkboard / blackboard with ghost writing */
export function chalkboard(seed = 57) {
  const [c, g] = ctx(512, 256); g.fillStyle = '#1c2e26'; g.fillRect(0, 0, 512, 256); g.globalAlpha = 0.14; g.fillStyle = '#d8e0d0'; for (let i = 0; i < 40; i++) g.fillRect(rnd(seed + i) * 480, rnd(seed + i * 3) * 240, 30 + rnd(i) * 140, 10 + rnd(i * 2) * 30); g.globalAlpha = 1;
  g.fillStyle = '#e8eadc'; g.globalAlpha = 0.65; g.font = `34px ${FONT_HAND}`; g.fillText('2 + 2 =', 40, 80); g.fillText('DO NOT TURN AROUND', 40, 160); g.globalAlpha = 1; g.strokeStyle = '#6a4a2a'; g.lineWidth = 10; g.strokeRect(5, 5, 502, 246); grain(g, 512, 256, 14, seed); return c;
}
/** tarp / plastic sheeting: blue-grey with grommets, folds and tears */
export function tarp(base = '#4a6a8a', seed = 58) {
  const [c, g] = ctx(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9; i++) { const y = i * 28 + rnd(seed + i) * 10; const gr = g.createLinearGradient(0, y, 0, y + 24); gr.addColorStop(0, shade(base, 1.3)); gr.addColorStop(1, shade(base, 0.6)); g.fillStyle = gr; g.globalAlpha = 0.4; g.fillRect(0, y, 256, 24); } g.globalAlpha = 1;
  for (const [x, y] of [[12, 12], [244, 12], [12, 244], [244, 244]]) { g.fillStyle = '#c8c8c0'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  g.fillStyle = '#0a0a0a'; g.beginPath(); g.moveTo(150, 100); g.lineTo(190, 110); g.lineTo(170, 150); g.lineTo(158, 120); g.fill(); scratch(g, 256, 256, 16, '#fff', 0.18, seed, 50); blotch(g, 40, 200, 50, '#1a2a1a', 0.4); grain(g, 256, 256, 12, seed); return c;
}
/** burlap / sacking */
export function burlap(base = '#a89060', seed = 59) {
  const [c, g] = ctx(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256); g.strokeStyle = shade(base, 0.6); g.lineWidth = 1.5; g.globalAlpha = 0.5;
  for (let i = 0; i < 256; i += 5) { g.beginPath(); g.moveTo(i + rnd(seed + i) * 2, 0); g.lineTo(i + rnd(seed + i + 9) * 2, 256); g.stroke(); g.beginPath(); g.moveTo(0, i + rnd(seed + i + 3) * 2); g.lineTo(256, i + rnd(seed + i + 6) * 2); g.stroke(); } g.globalAlpha = 1;
  blotch(g, 100, 100, 90, '#2a1a08', 0.3); grain(g, 256, 256, 22, seed); return c;
}
/** flesh-like wet tissue (for creature set pieces): veins and mottling. Never use as a person's skin. */
export function organic(base = '#6a2a2a', seed = 60) {
  const [c, g] = ctx(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256); mottle(g, 256, 256, base, 0.4, seed, 60);
  g.strokeStyle = '#2a0808'; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { let x = rnd(seed + i) * 256, y = rnd(seed + i * 3) * 256, a = rnd(seed + i * 5) * 6.28; g.lineWidth = 3; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { a += (rnd(seed + i * 9 + k) - 0.5) * 1.3; x += Math.cos(a) * 18; y += Math.sin(a) * 18; g.lineTo(x, y); g.lineWidth *= 0.88; } g.stroke(); }
  g.globalAlpha = 0.3; g.fillStyle = '#fff'; speck(g, 256, 256, 30, '#ffd8d8', 0.3, 2, 6, seed); g.globalAlpha = 1; grain(g, 256, 256, 14, seed); return c;
}
/** glossy black floor/ink pool with reflections (for liquid threat surfaces) */
export function inkPool(seed = 61) {
  const [c, g] = ctx(256, 256); g.fillStyle = '#05060a'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#2a3a58'; g.lineCap = 'round'; for (let i = 0; i < 30; i++) { g.globalAlpha = 0.25 + rnd(seed + i) * 0.4; g.lineWidth = 1 + rnd(seed + i * 2) * 2; const x = rnd(seed + i * 3) * 256, y = rnd(seed + i * 5) * 256; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 20, y - 4, x + 40 + rnd(i) * 30, y); g.stroke(); } g.globalAlpha = 1; return c;
}
/** painted road markings on tarmac: double yellow, crosswalk, arrows */
export function roadMark(kind = 'yellow2', seed = 62) {
  const [c, g] = ctx(512, 512); g.fillStyle = '#2b2d33'; g.fillRect(0, 0, 512, 512); speck(g, 512, 512, 300, '#6a6c70', 0.3, 1, 3, seed);
  if (kind === 'yellow2') { g.fillStyle = '#c8a828'; g.fillRect(236, 0, 12, 512); g.fillRect(264, 0, 12, 512); } else if (kind === 'cross') { g.fillStyle = '#d8d8c8'; for (let i = 0; i < 6; i++) g.fillRect(20 + i * 82, 0, 44, 512); } else { g.fillStyle = '#d8d8c8'; g.fillRect(244, 0, 24, 512); }
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 80; i++) { g.globalAlpha = 0.5 + rnd(seed + i) * 0.4; g.fillRect(rnd(seed + i) * 512, rnd(seed + i * 3) * 512, 6 + rnd(i) * 30, 3 + rnd(i * 2) * 8); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  blotch(g, 256, 300, 90, '#0a0a0c', 0.55); grain(g, 512, 512, 10, seed); return c;
}

// ===================================================================== DECALS (alpha) =====
export function decalBlood(seed = 1, col = '#5a0a0a') { // splatter + drag with satellite drops
  const [c, g] = ctx(256, 256); g.fillStyle = col; g.globalAlpha = 0.9; g.beginPath(); g.ellipse(128, 128, 30 + rnd(seed) * 22, 24 + rnd(seed + 1) * 18, rnd(seed) * 3, 0, 7); g.fill();
  for (let i = 0; i < 26; i++) { const a = rnd(seed + i) * 6.28, d = 36 + rnd(seed + i * 3) * 84, r = 1.5 + rnd(seed + i * 5) * 6; g.beginPath(); g.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r, 0, 7); g.fill(); g.lineWidth = r * 0.8; g.strokeStyle = col; g.beginPath(); g.moveTo(128 + Math.cos(a) * 30, 128 + Math.sin(a) * 30); g.lineTo(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); g.stroke(); }
  g.globalAlpha = 1; return c;
}
export function decalHandprint(seed = 2, col = '#4a0a0a') { // smeared handprint
  const [c, g] = ctx(128, 160); g.fillStyle = col; g.globalAlpha = 0.8; g.beginPath(); g.ellipse(64, 104, 30, 34, 0, 0, 7); g.fill(); for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(34 + i * 20, 52 - (i === 1 || i === 2 ? 6 : 0), 7, 26, (i - 1.5) * 0.08, 0, 7); g.fill(); } g.beginPath(); g.ellipse(18, 92, 8, 22, -0.9, 0, 7); g.fill(); g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = col; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(40 + i * 24, 130); g.lineTo(40 + i * 24 + (rnd(seed + i) - 0.5) * 8, 156); g.stroke(); } g.globalAlpha = 1; return c;
}
export function decalClaw(seed = 3, col = '#0c0a0a') { // four deep gouges
  const [c, g] = ctx(256, 256); g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const x = 70 + i * 36, w = 6 - Math.abs(i - 1.5); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x - 8, 20); g.bezierCurveTo(x + 6, 90, x - 10, 160, x + 4 + rnd(seed + i) * 6, 236); g.stroke(); g.strokeStyle = '#c4b79a'; g.lineWidth = 1.5; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(x - 6, 24); g.bezierCurveTo(x + 8, 90, x - 8, 160, x + 6, 230); g.stroke(); g.globalAlpha = 1; } return c;
}
export function decalPuddle(seed = 4, col = '#0a1018') { // dark wet puddle with rim highlights
  const [c, g] = ctx(256, 256); g.fillStyle = col; g.globalAlpha = 0.85; g.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.28, r = 80 + Math.sin(a * 3 + seed) * 18 + rnd(seed + i) * 10; const x = 128 + Math.cos(a) * r * 1.2, y = 128 + Math.sin(a) * r * 0.8; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.fill(); g.strokeStyle = '#8aa0c0'; g.globalAlpha = 0.4; g.lineWidth = 3; g.stroke(); g.globalAlpha = 0.3; g.fillStyle = '#c8d8f0'; g.beginPath(); g.ellipse(100, 108, 36, 10, -0.3, 0, 7); g.fill(); g.globalAlpha = 1; return c;
}
export function decalCobweb(seed = 5) { // corner web (put in room corners, 'x+' / 'z+' faces)
  const [c, g] = ctx(256, 256); g.strokeStyle = '#e8e8e0'; g.lineWidth = 1.2; g.globalAlpha = 0.55; const rays = 7; for (let i = 0; i < rays; i++) { const a = (i / (rays - 1)) * Math.PI / 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 250, Math.sin(a) * 250); g.stroke(); }
  for (let r = 40; r < 250; r += 34) { g.beginPath(); for (let i = 0; i < rays; i++) { const a = (i / (rays - 1)) * Math.PI / 2, rr = r - (rnd(seed + r + i) * 6); const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? g.quadraticCurveTo(Math.cos(a - 0.12) * rr * 0.9, Math.sin(a - 0.12) * rr * 0.9, x, y) : g.moveTo(x, y); } g.stroke(); } g.globalAlpha = 1; return c;
}
export function decalMold(seed = 6) { // black corner mould bloom
  const [c, g] = ctx(256, 256); for (let i = 0; i < 12; i++) blotch(g, 128 + (rnd(seed + i) - 0.5) * 140, 128 + (rnd(seed + i * 3) - 0.5) * 140, 20 + rnd(seed + i * 5) * 40, '#0c120a', 0.7); speck(g, 256, 256, 60, '#0a0e08', 0.7, 1, 3, seed); return c;
}
export function decalRust(seed = 7) { // rust stain with drip streaks (metal doors, pipes)
  const [c, g] = ctx(256, 256); blotch(g, 128, 70, 80, '#7a3b1a', 0.8); blotch(g, 100, 80, 40, '#4a2410', 0.7); g.lineCap = 'round'; for (let i = 0; i < 7; i++) { g.strokeStyle = i % 2 ? '#6a3010' : '#8a4a20'; g.globalAlpha = 0.55; g.lineWidth = 2 + rnd(seed + i) * 5; const x = 70 + rnd(seed + i * 3) * 120; g.beginPath(); g.moveTo(x, 60); g.lineTo(x + (rnd(i) - 0.5) * 8, 120 + rnd(seed + i * 5) * 130); g.stroke(); } g.globalAlpha = 1; return c;
}
export function decalBurn(seed = 8) { // scorch mark: black centre, brown halo, soot flecks
  const [c, g] = ctx(256, 256); blotch(g, 128, 128, 120, '#3a2a18', 0.6); blotch(g, 128, 128, 80, '#0a0806', 0.85); speck(g, 256, 256, 50, '#0a0806', 0.7, 1, 4, seed); return c;
}
export function decalChalk(seed = 9, col = '#e8e4d0') { // chalk tally / symbol scrawl
  const [c, g] = ctx(256, 256); g.strokeStyle = col; g.lineCap = 'round'; g.globalAlpha = 0.8; g.lineWidth = 4; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(30 + i * 22, 40); g.lineTo(34 + i * 22, 110); g.stroke(); } g.beginPath(); g.moveTo(20, 100); g.lineTo(120, 44); g.stroke();
  g.beginPath(); g.arc(184, 90, 36, 0, 7); g.stroke(); g.beginPath(); g.moveTo(184, 54); g.lineTo(160, 126); g.lineTo(212, 76); g.lineTo(156, 76); g.lineTo(208, 126); g.closePath(); g.stroke(); g.globalAlpha = 1; return c;
}
export function decalGraffiti(text = 'HELP', { col = '#d8d8d0', w = 512, h = 256 } = {}) { // spray paint with drips
  const [c, g] = ctx(w, h); g.save(); g.translate(w / 2, h / 2); g.rotate(-0.08); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, text, w * 0.86, h * 0.55, FONT_SANS); g.shadowColor = col; g.shadowBlur = 8; g.fillText(text, 0, 0); g.restore(); g.shadowBlur = 0; g.fillStyle = col; g.globalAlpha = 0.8; for (let i = 0; i < 6; i++) g.fillRect(w * (0.12 + 0.76 * rnd(i + text.length)), h * 0.58, 3, 20 + rnd(i * 7) * 60); g.globalAlpha = 1; return c;
}
export function decalSticker(seed = 10, text = 'CAUTION') { // yellow warning sticker
  const [c, g] = ctx(256, 128); g.fillStyle = '#d8b820'; g.fillRect(4, 4, 248, 120); g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(10, 10, 236, 108); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, text, 200, 52, FONT_SANS); g.fillText(text, 128, 66); grain(g, 256, 128, 14, seed); scratch(g, 256, 128, 6, '#5a4a10', 0.5, seed, 30); return c;
}
export function decalMissing(seed = 11) { // MISSING poster: silhouette head, text lines
  const [c, g] = ctx(320, 440); g.fillStyle = '#e4dcc4'; g.fillRect(0, 0, 320, 440); g.fillStyle = '#111'; g.textAlign = 'center'; fit(g, 'MISSING', 260, 70, FONT_SANS); g.fillText('MISSING', 160, 80);
  g.fillStyle = '#2a2a2a'; g.beginPath(); g.arc(160, 200, 52, 0, 7); g.fill(); g.beginPath(); g.ellipse(160, 320, 80, 62, 0, Math.PI, 0); g.fill(); g.fillStyle = '#e4dcc4'; g.globalAlpha = 0.18; g.fillRect(0, 150, 320, 40); g.globalAlpha = 1;
  g.fillStyle = '#111'; g.font = `bold 22px ${FONT_TYPE}`; g.fillText('LAST SEEN: NIGHT SHIFT', 160, 370); g.fillText('IF FOUND DO NOT ANSWER', 160, 400); blotch(g, 280, 400, 80, '#7a6a30', 0.4); grain(g, 320, 440, 12, seed); g.strokeStyle = '#8a8470'; g.lineWidth = 3; g.strokeRect(2, 2, 316, 436); return c;
}
export function decalCrayon(seed = 12) { // child's crayon drawing: stick family, one figure too tall
  const [c, g] = ctx(320, 240); g.fillStyle = '#e8e0c8'; g.fillRect(0, 0, 320, 240); g.lineCap = 'round'; g.lineWidth = 4;
  const fig = (x, h, col) => { g.strokeStyle = col; g.beginPath(); g.arc(x, 200 - h, 10, 0, 7); g.moveTo(x, 210 - h); g.lineTo(x, 200 - h * 0.35); g.moveTo(x - 16, 200 - h * 0.7); g.lineTo(x + 16, 200 - h * 0.7); g.moveTo(x, 200 - h * 0.35); g.lineTo(x - 10, 200); g.moveTo(x, 200 - h * 0.35); g.lineTo(x + 10, 200); g.stroke(); };
  fig(70, 80, '#c04030'); fig(130, 50, '#3050c0'); fig(260, 190, '#111'); g.strokeStyle = '#d8a020'; g.beginPath(); g.arc(30, 30, 16, 0, 7); g.stroke(); g.fillStyle = '#111'; g.fillRect(256, 30, 3, 3); g.fillRect(266, 30, 3, 3); g.strokeStyle = '#8a8470'; g.lineWidth = 2; g.strokeRect(1, 1, 318, 238); blotch(g, 40, 200, 60, '#8a6a2a', 0.3); grain(g, 320, 240, 12, seed); return c;
}
export function decalCondensation(seed = 13) { // fogged glass with drips and a finger-written word
  const [c, g] = ctx(256, 256); g.fillStyle = '#d8e8f0'; g.globalAlpha = 0.28; g.fillRect(0, 0, 256, 256); g.globalAlpha = 1; g.lineCap = 'round'; for (let i = 0; i < 18; i++) { g.strokeStyle = '#9ab8c8'; g.globalAlpha = 0.5; g.lineWidth = 2 + rnd(seed + i) * 3; const x = rnd(seed + i * 3) * 256, y = rnd(seed + i * 5) * 120; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 40 + rnd(seed + i * 7) * 120); g.stroke(); } g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 0.9; g.lineWidth = 9; g.font = `bold 56px ${FONT_HAND}`; g.strokeStyle = '#000'; g.strokeText('HI', 70, 150); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; return c;
}

// ===================================================================== PROP TEXTURES =====
export function bookSpines(seed = 1) { // row of book spines for shelves
  const [c, g] = ctx(256, 64); let x = 0, i = 0; const cols = ['#5a2a2a', '#2a3a4a', '#4a4a2a', '#6a5a3a', '#2a2a2a', '#7a7a6a', '#3a2a4a', '#2a4a3a']; while (x < 256) { const w = 8 + rnd(seed + i) * 14; g.fillStyle = cols[Math.floor(rnd(seed + i * 3) * cols.length)]; g.fillRect(x, 4 + rnd(seed + i * 5) * 10, w - 1, 60); g.fillStyle = '#d8c890'; g.globalAlpha = 0.6; g.fillRect(x + 2, 22, w - 5, 2); g.fillRect(x + 2, 40, w - 5, 3); g.globalAlpha = 1; x += w; i++; } grain(g, 256, 64, 12, seed); return c;
}
export function polaroid(seed = 1) { // faded photo with a person shaped hole in the middle
  const [c, g] = ctx(160, 192); g.fillStyle = '#e8e4d8'; g.fillRect(0, 0, 160, 192); g.fillStyle = '#5a6a5a'; g.fillRect(12, 12, 136, 136); g.fillStyle = '#8a9a8a'; g.fillRect(12, 90, 136, 58); g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(80, 70, 16, 0, 7); g.fill(); g.fillRect(64, 84, 32, 60); g.fillStyle = '#d8c070'; g.globalAlpha = 0.2; g.fillRect(12, 12, 136, 136); g.globalAlpha = 1; g.fillStyle = '#2a2a2a'; g.font = `18px ${FONT_HAND}`; g.fillText('don\u2019t look', 22, 176); blotch(g, 140, 20, 40, '#8a6a2a', 0.5); grain(g, 160, 192, 14, seed); return c;
}
export function warningSign(text = 'DO NOT ENTER', { bg = '#a82020', fg = '#f0f0e8', w = 384, h = 256 } = {}) {
  const [c, g] = ctx(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, text, w * 0.74, h * 0.34, FONT_SANS); g.fillText(text, w / 2, h / 2); streaks(g, w, h, 8, '#1a0a0a', 0.4, 4, 0.8); scratch(g, w, h, 12, '#000', 0.3, 2, 30); grain(g, w, h, 14, 3); return c;
}
export function floorPlan(seed = 1) { // faded blueprint of the building; one room scribbled out
  const [c, g] = ctx(384, 256); g.fillStyle = '#2a4a6a'; g.fillRect(0, 0, 384, 256); g.strokeStyle = '#a8c8e8'; g.lineWidth = 3; g.globalAlpha = 0.85; g.strokeRect(20, 20, 344, 216); for (const [x0, y0, x1, y1] of [[20, 110, 180, 110], [180, 20, 180, 236], [260, 20, 260, 140], [180, 140, 364, 140]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  g.strokeStyle = '#e05050'; g.lineWidth = 5; g.beginPath(); g.moveTo(270, 30); g.lineTo(350, 130); g.moveTo(350, 30); g.lineTo(270, 130); g.stroke(); g.globalAlpha = 1; g.fillStyle = '#e8f0f8'; g.font = `bold 13px ${FONT_TYPE}`; g.fillText('RM 6  \u2014 DO NOT USE', 190, 160); blotch(g, 80, 200, 70, '#0a1a2a', 0.5); grain(g, 384, 256, 12, seed); return c;
}
export function newspaper(headline = 'LOCAL MAN MISSING', seed = 1) {
  const [c, g] = ctx(320, 440); g.fillStyle = '#d8d2b8'; g.fillRect(0, 0, 320, 440); g.fillStyle = '#1a1a18'; g.textAlign = 'center'; g.font = `bold 34px Georgia, serif`; g.fillText('THE DAILY NEWS', 160, 44); g.fillRect(16, 54, 288, 3); fit(g, headline, 280, 34, 'Georgia, serif'); g.fillText(headline, 160, 100);
  g.fillStyle = '#6a6a64'; g.fillRect(24, 120, 130, 100); g.globalAlpha = 0.6; for (let i = 0; i < 22; i++) g.fillRect(24 + (i % 2) * 150, 232 + Math.floor(i / 2) * 16, 134, 5); g.globalAlpha = 1; blotch(g, 260, 380, 100, '#8a7a50', 0.5); grain(g, 320, 440, 14, seed); return c;
}
export function medicalChart(seed = 1) { // clipboard chart: grid, jagged line that flattens
  const [c, g] = ctx(320, 240); g.fillStyle = '#e8e4d0'; g.fillRect(0, 0, 320, 240); g.strokeStyle = '#b8b098'; g.lineWidth = 1; for (let x = 0; x < 320; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 240); g.stroke(); } for (let y = 0; y < 240; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(320, y); g.stroke(); }
  g.strokeStyle = '#a02020'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 120); for (let x = 0; x < 200; x += 20) { g.lineTo(x + 4, 120); g.lineTo(x + 8, 70); g.lineTo(x + 12, 160); g.lineTo(x + 16, 120); } g.lineTo(320, 120); g.stroke(); grain(g, 320, 240, 12, seed); return c;
}
export function polaroidStrip(seed = 1) { return polaroid(seed + 3); }
export function exitDoorSign(seed = 1) { const [c, g] = ctx(128, 64); g.fillStyle = '#0c3a1c'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#7fff9a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold 40px ${FONT_SANS}`; g.fillText('EXIT', 64, 34); grain(g, 128, 64, 10, seed); return c; }
export function labelTag(text = 'LOST', seed = 1) { const [c, g] = ctx(192, 96); g.fillStyle = '#d8cfa8'; g.fillRect(0, 0, 192, 96); g.fillStyle = '#7a1a1a'; g.beginPath(); g.arc(20, 48, 8, 0, 7); g.fill(); g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, text, 130, 40, FONT_HAND); g.fillText(text, 112, 48); grain(g, 192, 96, 12, seed); return c; }

/** the catalogue dress.js merges into its surface() / decal() tables */
export const SURFACES2 = {
  parquet: (o) => parquet(o.color || '#6a4a2e', o.seed || 31), floortile: (o) => floorTile(o.color || '#8a9a94', o.grout || '#3a3e38', o.seed || 32), subway: (o) => subwayTile(o.color || '#c8d0c8', o.grout || '#6a6e64', o.seed || 33),
  corrugated: (o) => corrugated(o.color || '#7a8084', o.seed || 34, o.rust ?? 0.4), diamondplate: (o) => diamondPlate(o.color || '#6c7278', o.seed || 35), wiremesh: (o) => wireMesh(o.color || '#9aa0a4', o.seed || 36),
  cardboard: (o) => cardboard(o.color || '#a8825a', o.seed || 37), leather: (o) => leather(o.color || '#4a2a22', o.seed || 38), plaid: (o) => plaid(o.color || '#6a2a2a', o.accent || '#2a3a2a', o.seed || 39), rug: (o) => rug(o.color || '#6a2a2a', o.accent || '#c8a060', o.seed || 40),
  dirt: (o) => dirt(o.color || '#4a3a2a', o.seed || 41), gravel: (o) => gravel(o.color || '#7a7770', o.seed || 42), snow: (o) => snow(o.color || '#c8d4e0', o.seed || 43), sand: (o) => sand(o.color || '#b89c6a', o.seed || 44),
  bark: (o) => bark(o.color || '#3a2c20', o.seed || 45), moss: (o) => moss(o.color || '#2a3a22', o.seed || 46), institutional: (o) => institutional(o.color || '#7fa08a', o.top || '#d8d4bc', o.seed || 47), cinderblock: (o) => cinderblock(o.color || '#a8a89c', o.seed || 48),
  panelling: (o) => panelling(o.color || '#6a4a30', o.seed || 49), stripes: (o) => stripes(o.color || '#b8a888', o.accent || '#8a7a5a', o.seed || 50, o.w || 32), nursery: (o) => nursery(o.color || '#c8d4c0', o.seed || 51),
  popcorn: (o) => popcorn(o.color || '#cfc9b4', o.seed || 52), attic: (o) => attic(o.color || '#5a4430', o.seed || 53), decayed: (o) => decayedPlaster(o.color || '#a89a80', o.seed || 54), mould: (o) => mould(o.color || '#8d9a8a', o.seed || 55),
  bloodwall: (o) => bloodWall(o.color || '#8d8a80', o.seed || 56), chalkboard: (o) => chalkboard(o.seed || 57), tarp: (o) => tarp(o.color || '#4a6a8a', o.seed || 58), burlap: (o) => burlap(o.color || '#a89060', o.seed || 59),
  organic: (o) => organic(o.color || '#6a2a2a', o.seed || 60), inkpool: (o) => inkPool(o.seed || 61), roadmark: (o) => roadMark(o.kind || 'yellow2', o.seed || 62),
};
export const DECALS2 = {
  blood: (s, o) => decalBlood(s, o.col), handprint: (s, o) => decalHandprint(s, o.col), claw: (s, o) => decalClaw(s, o.col), puddle: (s, o) => decalPuddle(s, o.col), cobweb: (s) => decalCobweb(s), mold: (s) => decalMold(s),
  rust: (s) => decalRust(s), burn: (s) => decalBurn(s), chalk: (s, o) => decalChalk(s, o.col), graffiti: (s, o) => decalGraffiti(o.text || 'HELP', o), sticker: (s, o) => decalSticker(s, o.text || 'CAUTION'),
  missing: (s) => decalMissing(s), crayon: (s) => decalCrayon(s), condensation: (s) => decalCondensation(s),
  bookspines: (s) => bookSpines(s), polaroid: (s) => polaroid(s), warning: (s, o) => warningSign(o.text || 'DO NOT ENTER', o), floorplan: (s) => floorPlan(s), newspaper: (s, o) => newspaper(o.text || 'LOCAL MAN MISSING', s), chart: (s) => medicalChart(s), exitsign: (s) => exitDoorSign(s), label: (s, o) => labelTag(o.text || 'LOST', s),
};
