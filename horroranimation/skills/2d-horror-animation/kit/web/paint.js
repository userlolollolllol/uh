// Painted canvas textures for the 3D sets: grimy, hand-made, readable. Every painter returns a canvas.
// Surfaces tile (use tbox tile sizes). Decals have alpha. Props are one-off signs/cards.
// Keep adding painters in the same style: flat colour + dark seams + layered wear (streaks, scuffs, stains).
export const rnd = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), c = (v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0');
  return '#' + c((n >> 16) & 255) + c((n >> 8) & 255) + c(n & 255);
};
export const mixHex = (a, b, t) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), f = (s) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t);
  return '#' + [16, 8, 0].map((s) => f(s).toString(16).padStart(2, '0')).join('');
};
export const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ctx = (w, h) => { const c = cv(w, h); return [c, c.getContext('2d')]; };
export const speck = (g, w, h, n, col, a, r0 = 1, r1 = 3, seed = 1) => {
  g.fillStyle = col; g.globalAlpha = a;
  for (let i = 0; i < n; i++) { g.beginPath(); g.arc(rnd(seed + i) * w, rnd(seed + i * 1.7 + 9) * h, r0 + rnd(seed + i * 3.1) * (r1 - r0), 0, 7); g.fill(); }
  g.globalAlpha = 1;
};
/** per-pixel grain so flat colour never reads as a flat colour */
const grain = (g, w, h, amt = 10, seed = 1) => {
  const d = g.getImageData(0, 0, w, h), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const n = (rnd(seed + i * 0.013) - 0.5) * amt; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
  g.putImageData(d, 0, 0);
};
/** vertical grime streaks (rain/water runs), strongest at the top */
const streaks = (g, w, h, n, col, a, seed = 1, len = 0.5) => {
  g.strokeStyle = col; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = rnd(seed + i * 3.3) * w, y0 = rnd(seed + i * 5.1) * h * 0.3, l = (0.15 + rnd(seed + i * 7.7) * len) * h;
    g.globalAlpha = a * (0.4 + 0.6 * rnd(seed + i)); g.lineWidth = 1 + rnd(seed + i * 9) * 5;
    g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (rnd(i) - 0.5) * 6, y0 + l); g.stroke();
  }
  g.globalAlpha = 1;
};
const blotch = (g, x, y, r, col, a) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1;
};
const FONT_TYPE = '"Courier New", "Liberation Mono", "DejaVu Sans Mono", monospace';
const FONT_HAND = '"Comic Sans MS", "Bradley Hand", "DejaVu Sans", cursive';
const FONT_SANS = '"DejaVu Sans", Arial, sans-serif';
const fit = (g, text, w, size, font, weight = 'bold') => { let s = size; g.font = `${weight} ${s}px ${font}`; while (g.measureText(text).width > w && s > 8) { s *= 0.94; g.font = `${weight} ${s}px ${font}`; } return s; };
const wrap = (g, text, maxW) => { const out = []; let line = ''; for (const wd of text.split(' ')) { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > maxW && line) { out.push(line); line = wd; } else line = t; } if (line) out.push(line); return out; };

// ===================================================================== surfaces (tile)
/** painted/plaster wall: roller grain, water runs from the ceiling, scuffs low down, optional two-tone wainscot */
export function paintWall(base = '#8d9a8a', { seed = 1, wainscot = 0, wainscotCol = null, grime = 0.5, rail = '#4a4a44' } = {}) {
  const [c, g] = ctx(512, 512);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) { g.globalAlpha = 0.05; g.fillStyle = i % 2 ? shade(base, 0.8) : shade(base, 1.15); g.fillRect(rnd(seed + i) * 512 - 40, rnd(seed + i * 2.1) * 512, 90 + rnd(i) * 140, 22 + rnd(i * 3) * 30); }
  g.globalAlpha = 1;
  streaks(g, 512, 512, Math.round(28 * grime), shade(base, 0.55), 0.35 * grime, seed, 0.6);
  blotch(g, 80 + rnd(seed) * 350, 30, 120, shade(base, 0.5), 0.5 * grime); blotch(g, 400 * rnd(seed + 4), 60, 90, shade(base, 0.45), 0.4 * grime);
  if (wainscot) {
    const y = 512 * (1 - wainscot);
    g.fillStyle = wainscotCol || shade(base, 0.62); g.fillRect(0, y, 512, 512 - y);
    g.fillStyle = rail; g.fillRect(0, y - 6, 512, 10);
    g.fillStyle = shade(wainscotCol || base, 0.5); for (let x = 0; x < 512; x += 128) g.fillRect(x, y + 4, 3, 512 - y);
  }
  g.strokeStyle = shade(base, 0.55); g.lineWidth = 3; g.globalAlpha = 0.35; g.lineCap = 'round';
  for (let i = 0; i < 14; i++) { const x = rnd(seed + i * 1.9) * 512, y = 330 + rnd(seed + i * 2.3) * 170; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 + rnd(i) * 40, y - 6 + rnd(i * 2) * 12); g.stroke(); }
  g.globalAlpha = 1; grain(g, 512, 512, 9, seed);
  return c;
}
/** old damask-ish wallpaper with a water stain and a peeling corner */
export function wallpaper(base = '#7a4a4a', accent = '#a77a5a', seed = 2) {
  const [c, g] = ctx(512, 512);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
    const x = k * 128 + (r % 2) * 64, y = r * 128;
    for (const dx of [0, -512]) {
      g.fillStyle = accent; g.globalAlpha = 0.55;
      g.beginPath(); g.moveTo(x + dx + 64, y + 14); g.quadraticCurveTo(x + dx + 100, y + 64, x + dx + 64, y + 114); g.quadraticCurveTo(x + dx + 28, y + 64, x + dx + 64, y + 14); g.fill();
      g.beginPath(); g.arc(x + dx + 64, y + 64, 10, 0, 7); g.fill();
    }
  }
  g.globalAlpha = 1; g.fillStyle = shade(base, 0.6); for (let x = 0; x < 512; x += 128) g.fillRect(x, 0, 2, 512);
  streaks(g, 512, 512, 20, shade(base, 0.4), 0.4, seed, 0.9);
  blotch(g, 120, 90, 160, '#3a2410', 0.55); blotch(g, 400, 40, 100, '#3a2410', 0.4);
  g.fillStyle = shade(base, 1.35); g.globalAlpha = 0.7; g.beginPath(); g.moveTo(512, 380); g.lineTo(512, 512); g.lineTo(380, 512); g.quadraticCurveTo(440, 470, 512, 380); g.fill(); g.globalAlpha = 1;
  grain(g, 512, 512, 10, seed);
  return c;
}
/** busy motel/hotel carpet: diamond lattice, worn path, stains */
export function carpet(base = '#5a2f35', accent = '#b0864a', seed = 3) {
  const [c, g] = ctx(512, 512);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = accent; g.lineWidth = 5; g.globalAlpha = 0.65;
  for (let i = -4; i < 12; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 512, 512); g.stroke(); g.beginPath(); g.moveTo(i * 64 + 512, 0); g.lineTo(i * 64, 512); g.stroke(); }
  g.fillStyle = shade(accent, 0.8); for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) { g.beginPath(); g.arc(i * 64 + 32, k * 64 + 32, 7, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  blotch(g, 256, 256, 200, '#000', 0.25);
  for (let i = 0; i < 5; i++) blotch(g, rnd(seed + i) * 512, rnd(seed + i * 4) * 512, 30 + rnd(i) * 40, '#1a0d08', 0.55);
  grain(g, 512, 512, 22, seed);
  return c;
}
/** checkerboard linoleum with scuffs, cracks and a dirty-mop sheen */
export function linoleum(a = '#c9c2a8', b = '#6c6a5c', seed = 4) {
  const [c, g] = ctx(512, 512);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { g.fillStyle = (r + k) % 2 ? b : a; g.fillRect(k * 128, r * 128, 128, 128); g.fillStyle = shade((r + k) % 2 ? b : a, 0.8 + 0.3 * rnd(seed + r * 4 + k)); g.globalAlpha = 0.35; g.fillRect(k * 128, r * 128, 128, 128); g.globalAlpha = 1; }
  g.fillStyle = '#2a2a24'; g.globalAlpha = 0.6; for (let i = 0; i <= 4; i++) { g.fillRect(i * 128 - 1.5, 0, 3, 512); g.fillRect(0, i * 128 - 1.5, 512, 3); } g.globalAlpha = 1;
  g.strokeStyle = '#1a1a14'; g.lineWidth = 2; g.globalAlpha = 0.5; for (let i = 0; i < 18; i++) { const x = rnd(seed + i) * 512, y = rnd(seed + i * 3) * 512, a2 = rnd(i * 7) * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a2) * 40, y + Math.sin(a2) * 40); g.stroke(); }
  g.globalAlpha = 1; for (let i = 0; i < 6; i++) blotch(g, rnd(seed + i * 9) * 512, rnd(seed + i * 11) * 512, 60 + rnd(i) * 50, '#1a1a10', 0.3);
  grain(g, 512, 512, 12, seed);
  return c;
}
/** bathroom / clinic wall tile with dirty grout and a cracked tile */
export function tiles(base = '#bcc8c0', grout = '#5a5e55', seed = 5, n = 4) {
  const [c, g] = ctx(512, 512), s = 512 / (n * 2);
  g.fillStyle = grout; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < n * 2; r++) for (let k = 0; k < n * 2; k++) { g.fillStyle = shade(base, 0.9 + 0.18 * rnd(seed + r * 11 + k)); g.fillRect(k * s + 2, r * s + 2, s - 4, s - 4); }
  g.strokeStyle = '#2a2e28'; g.lineWidth = 2; g.beginPath(); g.moveTo(3 * s + 6, 2 * s + 4); g.lineTo(3 * s + 30, 2 * s + 40); g.lineTo(3 * s + 18, 2 * s + 74); g.stroke();
  streaks(g, 512, 512, 24, '#3a3c32', 0.3, seed, 0.7); blotch(g, 256, 512, 220, '#1a1a10', 0.35);
  grain(g, 512, 512, 8, seed);
  return c;
}
/** acoustic ceiling tile: pits, water ring, sag stain */
export function ceilingTile(base = '#b9b49f', seed = 6) {
  const [c, g] = ctx(512, 512);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  speck(g, 512, 512, 260, shade(base, 0.6), 0.55, 1, 2.6, seed);
  g.fillStyle = shade(base, 0.45); g.fillRect(0, 0, 512, 5); g.fillRect(0, 0, 5, 512); g.fillRect(0, 507, 512, 5); g.fillRect(507, 0, 5, 512);
  g.strokeStyle = '#6b4a22'; g.lineWidth = 5; g.globalAlpha = 0.4; g.beginPath(); g.ellipse(170 + rnd(seed) * 160, 200, 80, 60, 0.4, 0, 7); g.stroke(); g.globalAlpha = 1;
  blotch(g, 220, 220, 130, '#6b4a22', 0.35);
  grain(g, 512, 512, 8, seed);
  return c;
}
export function concrete(base = '#7c7d78', seed = 7) {
  const [c, g] = ctx(512, 512);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  speck(g, 512, 512, 200, shade(base, 0.8), 0.4, 4, 18, seed); speck(g, 512, 512, 140, shade(base, 1.18), 0.35, 3, 12, seed + 40); speck(g, 512, 512, 80, shade(base, 0.5), 0.8, 1, 3, seed + 90);
  g.fillStyle = shade(base, 0.55); for (const x of [0, 256]) g.fillRect(x, 0, 3, 512); g.fillRect(0, 0, 512, 3);
  streaks(g, 512, 512, 18, shade(base, 0.5), 0.4, seed, 0.8);
  grain(g, 512, 512, 12, seed);
  return c;
}
export function asphalt(seed = 8, { lines = true, base = '#2b2d33' } = {}) {
  const [c, g] = ctx(512, 512);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  speck(g, 512, 512, 400, shade(base, 1.6), 0.3, 1, 3, seed); speck(g, 512, 512, 220, shade(base, 0.6), 0.5, 2, 9, seed + 20);
  g.strokeStyle = '#111317'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { let x = rnd(seed + i) * 512, y = rnd(seed + i * 3) * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd(i * 9 + k) - 0.4) * 50; y += (rnd(i * 5 + k) - 0.4) * 50; g.lineTo(x, y); } g.stroke(); }
  if (lines) { g.fillStyle = '#b9b08a'; g.globalAlpha = 0.75; g.fillRect(0, 0, 14, 512); g.globalAlpha = 1; for (let i = 0; i < 40; i++) g.clearRect(0, rnd(seed + i) * 512, 14, 4 + rnd(i * 5) * 12); }
  blotch(g, 256, 300, 90, '#0a0a0c', 0.55); blotch(g, 380, 120, 60, '#0a0a0c', 0.4);
  grain(g, 512, 512, 10, seed);
  return c;
}
export function brick(base = '#7a4338', seed = 9) {
  const [c, g] = ctx(512, 512), rows = 12, h = 512 / rows;
  g.fillStyle = '#3a3a36'; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < rows; r++) { const off = (r % 2) * 32; for (let x = -64; x < 576; x += 64) { g.fillStyle = shade(base, 0.8 + 0.4 * rnd(seed + r * 17 + x)); g.fillRect(x + off + 2, r * h + 2, 60, h - 4); } }
  streaks(g, 512, 512, 20, '#1a1410', 0.45, seed, 0.9); blotch(g, 256, 520, 260, '#1a1410', 0.5);
  grain(g, 512, 512, 14, seed);
  return c;
}
export function metal(base = '#7d858b', seed = 10, rust = 0.3) {
  const [c, g] = ctx(256, 256);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.globalAlpha = 0.25; for (let i = 0; i < 70; i++) { g.fillStyle = i % 2 ? '#fff' : '#000'; g.fillRect(0, rnd(seed + i) * 256, 256, 1 + rnd(i * 3)); } g.globalAlpha = 1;
  for (let i = 0; i < 8; i++) blotch(g, rnd(seed + i * 2) * 256, rnd(seed + i * 5) * 256, 16 + rnd(i) * 30, '#7a3b1a', rust);
  grain(g, 256, 256, 14, seed);
  return c;
}
export function fabric(base = '#6d5a42', seed = 11) {
  const [c, g] = ctx(256, 256);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.globalAlpha = 0.2; g.strokeStyle = shade(base, 0.6); g.lineWidth = 1; for (let i = 0; i < 256; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } g.globalAlpha = 1;
  blotch(g, 128, 128, 120, '#000', 0.25); for (let i = 0; i < 3; i++) blotch(g, rnd(seed + i) * 256, rnd(seed + i * 3) * 256, 26, '#1a1208', 0.5);
  grain(g, 256, 256, 18, seed);
  return c;
}
/** dark wood: planks with heavy grain and scratches */
export function wood(base = '#5a3a24', seed = 12, n = 5) {
  const [c, g] = ctx(256, 256), s = 256 / n;
  for (let i = 0; i < n; i++) {
    g.fillStyle = shade(base, 0.8 + 0.4 * rnd(seed + i)); g.fillRect(0, i * s, 256, s);
    g.strokeStyle = shade(base, 0.6); g.lineWidth = 1.4; g.globalAlpha = 0.55;
    for (let k = 0; k < 5; k++) { const o = (0.1 + 0.8 * rnd(seed + i * 7 + k)) * s; g.beginPath(); g.moveTo(0, i * s + o); g.bezierCurveTo(80, i * s + o + 5, 170, i * s + o - 5, 256, i * s + o); g.stroke(); }
    g.globalAlpha = 1;
  }
  g.fillStyle = shade(base, 0.35); for (let i = 0; i <= n; i++) g.fillRect(0, i * s - 1.5, 256, 3);
  g.strokeStyle = shade(base, 1.5); g.globalAlpha = 0.25; g.lineWidth = 1; for (let i = 0; i < 10; i++) { const x = rnd(seed + i) * 256, y = rnd(seed + i * 4) * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 * (rnd(i) - 0.5), y + 20 * (rnd(i * 2) - 0.5)); g.stroke(); } g.globalAlpha = 1;
  grain(g, 256, 256, 10, seed);
  return c;
}
/** vertical or horizontal planks (decks, fences, boarded windows) */
export function planks(base, { n = 6, vertical = true, seam = 0.55, seed = 1, worn = 0 } = {}) {
  const [c, g] = ctx(256, 256), s = 256 / n;
  for (let i = 0; i < n; i++) {
    g.fillStyle = shade(base, 0.9 + 0.2 * rnd(seed + i));
    if (vertical) g.fillRect(i * s, 0, s, 256); else g.fillRect(0, i * s, 256, s);
    g.strokeStyle = shade(base, 0.78); g.lineWidth = 1.5; g.globalAlpha = 0.45;
    for (let k = 0; k < 3; k++) { const o = (0.2 + 0.6 * rnd(seed + i * 7 + k)) * s; g.beginPath(); if (vertical) { g.moveTo(i * s + o, 0); g.bezierCurveTo(i * s + o + 4, 80, i * s + o - 4, 170, i * s + o, 256); } else { g.moveTo(0, i * s + o); g.bezierCurveTo(80, i * s + o + 4, 170, i * s + o - 4, 256, i * s + o); } g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = shade(base, 0.45);
    for (const t of [0.12, 0.88]) { if (vertical) g.fillRect(i * s + s / 2 - 2, t * 256 - 2, 4, 4); else g.fillRect(t * 256 - 2, i * s + s / 2 - 2, 4, 4); }
  }
  g.fillStyle = shade(base, seam); for (let i = 0; i <= n; i++) { if (vertical) g.fillRect(i * s - 2, 0, 4, 256); else g.fillRect(0, i * s - 2, 256, 4); }
  if (worn) speck(g, 256, 256, 60, shade(base, 0.6), worn, 2, 6, seed);
  grain(g, 256, 256, 8, seed);
  return c;
}
export function stone(base = '#9a948a', seed = 9) {
  const [c, g] = ctx(256, 256);
  g.fillStyle = shade(base, 0.55); g.fillRect(0, 0, 256, 256);
  const rows = 6, h = 256 / rows;
  for (let r = 0; r < rows; r++) { let x = -(r % 2) * 24; while (x < 256) { const w = 34 + 30 * rnd(seed + r * 9 + x); g.fillStyle = shade(base, 0.8 + 0.25 * rnd(seed + x + r)); g.beginPath(); g.roundRect(x + 3, r * h + 3, w - 6, h - 6, 6); g.fill(); x += w; } }
  grain(g, 256, 256, 12, seed);
  return c;
}
export function grass(base = '#3c5a34', seed = 5) {
  const [c, g] = ctx(512, 512);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  speck(g, 512, 512, 260, shade(base, 0.7), 0.55, 6, 18, seed); speck(g, 512, 512, 160, shade(base, 1.2), 0.4, 4, 12, seed + 33);
  g.strokeStyle = shade(base, 0.55); g.lineWidth = 2; for (let i = 0; i < 300; i++) { const x = rnd(seed + i * 2.3) * 512, y = rnd(seed + i * 5.9) * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3 - rnd(i) * 6, y - 11); g.stroke(); }
  grain(g, 512, 512, 10, seed);
  return c;
}
export function water(base = '#1c2a3a', seed = 13) {
  const [c, g] = ctx(512, 512);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512); g.lineCap = 'round';
  for (let i = 0; i < 120; i++) { const x = rnd(seed + i) * 512, y = rnd(seed + i * 2.7) * 512, w = 14 + rnd(seed + i * 4.1) * 36; g.strokeStyle = i % 3 ? shade(base, 1.7) : shade(base, 0.7); g.lineWidth = 3 + (i % 2) * 2; g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x, y - 5, x + w / 2, y); g.stroke(); }
  return c;
}
export function cloud(seed = 1) {
  const [c, g] = ctx(512, 256), puffs = 6 + Math.floor(rnd(seed) * 4);
  for (let pass = 0; pass < 2; pass++) {
    g.fillStyle = pass ? '#ffffff' : '#c9d8ec';
    for (let i = 0; i < puffs; i++) { const x = 80 + (i / (puffs - 1)) * 352, r = 45 + 40 * rnd(seed + i) * Math.sin(Math.PI * i / (puffs - 1) + 0.3); g.beginPath(); g.arc(x, 170 - r * 0.55 - (pass ? 6 : 0), r, 0, 7); g.fill(); }
    g.fillRect(70, 150 - (pass ? 6 : 0), 372, 40);
  }
  return c;
}

// ===================================================================== decals (alpha, stick on top of surfaces)
export function decalStain(seed = 1, col = '#2a1a0a') { // damp / water stain with a darker ring
  const [c, g] = ctx(256, 256);
  blotch(g, 128, 128, 120, col, 0.55); g.strokeStyle = col; g.globalAlpha = 0.5; g.lineWidth = 5; g.beginPath(); g.ellipse(128, 128, 88 + rnd(seed) * 14, 70 + rnd(seed + 1) * 16, rnd(seed) * 3, 0, 7); g.stroke(); g.globalAlpha = 1;
  streaks(g, 256, 256, 8, col, 0.4, seed, 0.4);
  return c;
}
export function decalCrack(seed = 2, col = '#0c0a0a') {
  const [c, g] = ctx(256, 256); g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  const branch = (x, y, a, len, w, d) => { if (d > 3 || len < 8) return; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); let px = x, py = y; for (let i = 0; i < 6; i++) { a += (rnd(seed + d * 31 + i + len) - 0.5) * 0.9; px += Math.cos(a) * len / 6; py += Math.sin(a) * len / 6; g.lineTo(px, py); } g.stroke(); if (rnd(seed + d + len) > 0.2) branch(px, py, a + 0.7, len * 0.55, w * 0.6, d + 1); branch(px, py, a - 0.5, len * 0.7, w * 0.7, d + 1); };
  branch(128 + (rnd(seed) - 0.5) * 60, 12, Math.PI / 2, 150, 4, 0);
  return c;
}
export function decalScuffs(seed = 3) { // dragged shoe / trolley marks
  const [c, g] = ctx(256, 256); g.lineCap = 'round';
  for (let i = 0; i < 16; i++) { g.strokeStyle = i % 3 ? '#0d0b0a' : '#d9d2c0'; g.globalAlpha = 0.25 + 0.3 * rnd(seed + i); g.lineWidth = 2 + rnd(seed + i * 2) * 6; const x = rnd(seed + i * 3) * 220 + 10, y = rnd(seed + i * 4) * 220 + 10, a = rnd(seed + i) * 0.8 - 0.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (30 + rnd(i) * 60), y + Math.sin(a) * 30); g.stroke(); }
  g.globalAlpha = 1; return c;
}
export function decalPeel(seed = 4, col = '#8d9a8a') { // curling paint flakes and bare plaster
  const [c, g] = ctx(256, 256);
  for (let i = 0; i < 7; i++) { const x = 30 + rnd(seed + i) * 190, y = 30 + rnd(seed + i * 3) * 190, r = 14 + rnd(seed + i * 5) * 36; g.fillStyle = '#c4b79a'; g.beginPath(); g.ellipse(x, y, r, r * 0.65, rnd(i) * 3, 0, 7); g.fill(); g.strokeStyle = shade(col, 0.5); g.lineWidth = 4; g.stroke(); g.fillStyle = col; g.beginPath(); g.ellipse(x + r * 0.5, y - r * 0.3, r * 0.5, r * 0.3, 0.5, 0, 7); g.fill(); }
  return c;
}
export function decalTape(col = '#d9d2a0', seed = 5) { // strip of tape, slightly crooked, torn edge
  const [c, g] = ctx(256, 128); g.save(); g.translate(128, 64); g.rotate((rnd(seed) - 0.5) * 0.15);
  g.fillStyle = col; g.globalAlpha = 0.82; g.beginPath(); g.moveTo(-110, -22); for (let i = 0; i <= 8; i++) g.lineTo(-110 + i * 27.5, -22 + (i % 2) * 3); g.lineTo(110, 22); for (let i = 8; i >= 0; i--) g.lineTo(-110 + i * 27.5, 22 - (i % 2) * 3); g.closePath(); g.fill(); g.restore(); g.globalAlpha = 1; return c;
}
export function decalFootprints(seed = 6, col = '#0b0b0e') { // a wet trail leading across the floor
  const [c, g] = ctx(128, 512);
  for (let i = 0; i < 7; i++) { const y = 40 + i * 68, x = i % 2 ? 78 : 46; g.save(); g.translate(x, y); g.rotate((rnd(seed + i) - 0.5) * 0.3); g.fillStyle = col; g.globalAlpha = 0.55 - i * 0.05; g.beginPath(); g.ellipse(0, 0, 16, 30, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 36, 12, 12, 0, 0, 7); g.fill(); g.restore(); }
  g.globalAlpha = 1; return c;
}
export function decalSmudge(seed = 7) { // dusty palm prints / fingerdrags on glass
  const [c, g] = ctx(256, 256); g.lineCap = 'round';
  for (let k = 0; k < 4; k++) { const x = 40 + k * 50, y = 60 + rnd(seed + k) * 30; for (let f = 0; f < 4; f++) { g.strokeStyle = '#d8e6ee'; g.globalAlpha = 0.28; g.lineWidth = 7; g.beginPath(); g.moveTo(x + f * 9, y); g.lineTo(x + f * 9 + (rnd(seed + f + k) - 0.5) * 8, y + 100 + rnd(seed + k * 3 + f) * 60); g.stroke(); } }
  g.globalAlpha = 0.2; g.fillStyle = '#d8e6ee'; g.beginPath(); g.ellipse(120, 70, 50, 38, 0, 0, 7); g.fill(); g.globalAlpha = 1; return c;
}
export function decalGrime(seed = 8, col = '#0a0806') { // soft dark gradient for corners, baseboards, under furniture (fake ambient occlusion)
  const [c, g] = ctx(128, 128); const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.75; g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.globalAlpha = 1; return c;
}
export function decalScrawl(text = 'DON\u2019T', { col = '#6a1410', size = 0.5, rot = -0.06, w = 512, h = 192, font = FONT_HAND } = {}) { // handwriting or paint on a wall
  const [c, g] = ctx(w, h); g.save(); g.translate(w / 2, h / 2); g.rotate(rot); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
  fit(g, text, w * 0.9, h * size, font); g.fillText(text, 0, 0); g.restore();
  g.globalAlpha = 0.6; g.fillStyle = col; for (let i = 0; i < 6; i++) { const x = w * (0.1 + 0.8 * rnd(i + text.length)); g.fillRect(x, h * 0.55, 3, 20 + rnd(i * 7) * 50); } g.globalAlpha = 1; return c;
}
export function lightPool(col = '#ffe9b0') { // additive pool of light on a floor or wall
  const [c, g] = ctx(256, 256); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, col); gr.addColorStop(0.45, mixHex(col, '#000000', 0.55)); gr.addColorStop(1, '#000000'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return c;
}
export function lightCone(col = '#cfe8ff') { // vertical fade for god-rays / flashlight beams / window shafts (additive)
  const [c, g] = ctx(64, 256); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, col); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  const sx = g.createLinearGradient(0, 0, 64, 0); sx.addColorStop(0, '#000'); sx.addColorStop(0.5, 'rgba(0,0,0,0)'); sx.addColorStop(1, '#000'); g.fillStyle = sx; g.globalAlpha = 0.85; g.fillRect(0, 0, 64, 256); g.globalAlpha = 1; return c;
}

// ===================================================================== props: signs, cards, screens
/** the laminated rule card. rules = ['text', ...] (only what the narrator has seen so far) */
export function ruleCard(rules = [], { title = 'NIGHT DESK RULES', locked = 0, w = 640, h = 900, paper = '#efe9d4', ink = '#1b1a18', hand = false } = {}) {
  const [c, g] = ctx(w, h);
  g.fillStyle = paper; g.fillRect(0, 0, w, h);
  blotch(g, w * 0.15, h * 0.9, 220, '#8a6a2a', 0.35); blotch(g, w * 0.9, h * 0.1, 160, '#8a6a2a', 0.25);
  g.fillStyle = ink; g.textAlign = 'center'; fit(g, title, w * 0.8, 52, FONT_TYPE); g.fillText(title, w / 2, 86);
  g.fillRect(40, 108, w - 80, 4);
  g.textAlign = 'left'; let y = 160; const font = hand ? FONT_HAND : FONT_TYPE;
  rules.forEach((r, i) => { g.font = `bold 34px ${font}`; const lines = wrap(g, r, w - 150); g.fillText(String(i + 1) + '.', 44, y); lines.forEach((ln, k) => { g.fillText(ln, 104, y + k * 40); }); y += lines.length * 40 + 26; });
  for (let i = 0; i < locked; i++) { g.fillStyle = '#9a9480'; g.font = `bold 34px ${FONT_TYPE}`; g.fillText(String(rules.length + i + 1) + '.  ??????????', 44, y); y += 66; }
  g.globalAlpha = 0.14; g.fillStyle = '#fff'; g.fillRect(0, 0, w, 8); g.fillRect(0, 0, 8, h); g.globalAlpha = 1;
  g.strokeStyle = '#9a9480'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  grain(g, w, h, 10, 3);
  return c;
}
export function doorNumber(n = 9, { plate = '#a8884a', w = 128, h = 96 } = {}) {
  const [c, g] = ctx(w, h); g.fillStyle = shade(plate, 0.55); g.fillRect(0, 0, w, h); g.fillStyle = plate; g.fillRect(5, 5, w - 10, h - 10);
  g.fillStyle = '#2a1e0a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${h * 0.7}px ${FONT_SANS}`; g.fillText(String(n), w / 2, h / 2 + 3);
  blotch(g, w * 0.7, h * 0.3, 40, '#000', 0.25); grain(g, w, h, 12, +n || 1); return c;
}
/** buzzing neon / lightbox sign. lines: [{text, col}] ; glow baked in with shadowBlur */
export function neonSign(lines = [{ text: 'MOTEL', col: '#ff3b4e' }, { text: 'VACANCY', col: '#37ff9a' }], { w = 512, h = 512, bg = '#14121a', frame = '#34303c' } = {}) {
  const [c, g] = ctx(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = frame; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((L, i) => { const y = h * (i + 0.5) / lines.length; fit(g, L.text, w * 0.8, h / lines.length * 0.62, FONT_SANS); g.shadowColor = L.col; g.shadowBlur = 28; g.fillStyle = L.col; g.fillText(L.text, w / 2, y); g.shadowBlur = 0; g.fillStyle = '#ffffff'; g.globalAlpha = 0.55; g.fillText(L.text, w / 2, y); g.globalAlpha = 1; });
  return c;
}
/** handwritten / typed notice on paper: pinned, taped, forgotten */
export function notice(text = 'OUT OF ORDER', { w = 384, h = 512, paper = '#ece4c6', ink = '#241c18', hand = true, size = 0.12, title = null } = {}) {
  const [c, g] = ctx(w, h); g.fillStyle = paper; g.fillRect(0, 0, w, h); blotch(g, w * 0.8, h * 0.2, 130, '#8a6a2a', 0.3);
  g.fillStyle = ink; g.textAlign = 'center'; const font = hand ? FONT_HAND : FONT_TYPE; let y = 48;
  if (title) { fit(g, title, w * 0.84, h * 0.1, FONT_SANS); g.fillText(title, w / 2, y + 20); y += 72; }
  g.font = `bold ${h * size}px ${font}`; const lines = wrap(g, text, w * 0.84); lines.forEach((ln, i) => g.fillText(ln, w / 2, y + 40 + i * h * size * 1.2));
  g.strokeStyle = '#8a8470'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4); grain(g, w, h, 10, text.length); return c;
}
export function keyTag(n = 1, { col = '#c8a24a' } = {}) { const [c, g] = ctx(96, 160); g.fillStyle = col; g.beginPath(); g.roundRect(8, 8, 80, 144, 18); g.fill(); g.fillStyle = '#1a1308'; g.beginPath(); g.arc(48, 30, 9, 0, 7); g.fill(); g.textAlign = 'center'; g.font = `bold 52px ${FONT_SANS}`; g.fillText(String(n), 48, 110); grain(g, 96, 160, 12, +n || 1); return c; }
export function clockFace(h = 3, m = 12, { rim = '#2a2a2a', face = '#d8d2bc' } = {}) {
  const [c, g] = ctx(256, 256); g.fillStyle = rim; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = face; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill();
  g.strokeStyle = '#1a1a1a'; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.lineWidth = i % 3 ? 4 : 8; g.beginPath(); g.moveTo(128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); g.lineTo(128 + Math.sin(a) * 106, 128 - Math.cos(a) * 106); g.stroke(); }
  const hand = (a, l, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); g.stroke(); };
  hand(((h % 12) + m / 60) * Math.PI / 6, 58, 9); hand(m * Math.PI / 30, 88, 5); g.fillStyle = '#7a1a14'; g.beginPath(); g.arc(128, 128, 7, 0, 7); g.fill(); blotch(g, 150, 190, 60, '#6b4a22', 0.3); return c;
}
/** faded wall art: title + flat landscape shapes */
export function artPrint(title = 'LAKE VIEW', seed = 1, { sky = '#9aa9a4', land = '#4a5a44', frame = '#3a2a1a' } = {}) {
  const [c, g] = ctx(320, 240); g.fillStyle = frame; g.fillRect(0, 0, 320, 240); g.fillStyle = sky; g.fillRect(14, 14, 292, 212); g.fillStyle = shade(land, 0.8); g.beginPath(); g.moveTo(14, 160); for (let x = 14; x <= 306; x += 20) g.lineTo(x, 130 + rnd(seed + x) * 40); g.lineTo(306, 226); g.lineTo(14, 226); g.fill(); g.fillStyle = land; g.fillRect(14, 180, 292, 46);
  g.fillStyle = '#e8e0c0'; g.beginPath(); g.arc(230, 70, 22, 0, 7); g.fill(); g.fillStyle = '#1a1208'; g.textAlign = 'center'; fit(g, title, 250, 26, FONT_SANS); g.fillText(title, 160, 206);
  blotch(g, 160, 120, 150, '#8a7a50', 0.25); g.fillStyle = '#fff'; g.globalAlpha = 0.18; g.beginPath(); g.moveTo(14, 14); g.lineTo(120, 14); g.lineTo(14, 120); g.fill(); g.globalAlpha = 1; grain(g, 320, 240, 12, seed); return c;
}
export function tvStatic(seed = 1, { tint = '#99aabb' } = {}) { const [c, g] = ctx(160, 120); for (let y = 0; y < 120; y += 2) for (let x = 0; x < 160; x += 2) { const v = 60 + rnd(seed + x * 0.7 + y * 13.1) * 190; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 2, 2); } g.fillStyle = tint; g.globalAlpha = 0.25; g.fillRect(0, 0, 160, 120); g.globalAlpha = 1; g.fillStyle = '#000'; g.globalAlpha = 0.35; for (let y = 0; y < 120; y += 4) g.fillRect(0, y, 160, 1); g.globalAlpha = 1; return c; }
export function vendingFront(seed = 1, { body = '#2c5a6e' } = {}) {
  const [c, g] = ctx(256, 512); g.fillStyle = body; g.fillRect(0, 0, 256, 512); g.fillStyle = '#10161a'; g.fillRect(20, 24, 170, 320);
  const cols = ['#cc4444', '#44aa88', '#ddaa44', '#4488cc', '#cc88cc', '#dddddd']; for (let r = 0; r < 5; r++) for (let k = 0; k < 4; k++) { g.fillStyle = cols[(r * 3 + k + seed) % 6]; g.fillRect(30 + k * 40, 36 + r * 62, 30, 44); g.fillStyle = '#fff'; g.globalAlpha = 0.3; g.fillRect(30 + k * 40, 36 + r * 62, 30, 8); g.globalAlpha = 1; }
  g.fillStyle = '#222'; g.fillRect(205, 40, 36, 90); g.fillStyle = '#77eeff'; g.fillRect(212, 52, 22, 12); g.fillStyle = '#0a0e10'; g.fillRect(30, 380, 190, 70); g.fillStyle = '#fff'; g.globalAlpha = 0.12; g.fillRect(20, 24, 170, 60); g.globalAlpha = 1; streaks(g, 256, 512, 10, '#0a0e10', 0.4, seed, 0.5); grain(g, 256, 512, 12, seed); return c;
}
export function iceMachine() { const [c, g] = ctx(256, 256); g.fillStyle = '#b9c4c8'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#4a5c64'; g.fillRect(24, 60, 208, 120); g.fillStyle = '#9fd4ff'; g.globalAlpha = 0.25; g.fillRect(24, 60, 208, 120); g.globalAlpha = 1; g.fillStyle = '#223333'; g.font = `bold 34px ${FONT_SANS}`; g.textAlign = 'center'; g.fillText('ICE', 128, 38); g.fillStyle = '#0a1418'; g.fillRect(70, 190, 116, 50); streaks(g, 256, 256, 12, '#4a4a3a', 0.4, 5, 0.6); grain(g, 256, 256, 10, 2); return c; }

/** worn laminate counter top: speckle, long scratches, coffee rings, burn marks */
export function laminate(base = '#b8b0a0', seed = 21) {
  const [c, g] = ctx(512, 512);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  speck(g, 512, 512, 500, shade(base, 0.8), 0.35, 1, 3, seed); speck(g, 512, 512, 300, shade(base, 1.2), 0.35, 1, 3, seed + 50);
  g.lineCap = 'round'; for (let i = 0; i < 60; i++) { g.strokeStyle = i % 2 ? shade(base, 0.6) : shade(base, 1.3); g.globalAlpha = 0.25; g.lineWidth = 1; const x = rnd(seed + i) * 512, y = rnd(seed + i * 3) * 512, a = (rnd(i * 7) - 0.5) * 0.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (40 + rnd(i) * 120), y + Math.sin(a) * 40); g.stroke(); }
  g.globalAlpha = 1; for (let i = 0; i < 4; i++) { const x = 60 + rnd(seed + i * 5) * 390, y = 60 + rnd(seed + i * 9) * 390; g.strokeStyle = '#4a3418'; g.globalAlpha = 0.35; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 22 + rnd(i) * 8, 0.3, 5.8); g.stroke(); }
  g.globalAlpha = 1; blotch(g, 400, 120, 40, '#1a1008', 0.6); blotch(g, 120, 400, 70, '#3a2810', 0.25);
  grain(g, 512, 512, 10, seed);
  return c;
}
