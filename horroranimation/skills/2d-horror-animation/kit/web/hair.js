// HAIR (v0.10): ~40 hairstyles for the lanky 2D people, drawn in the same flat style as everything else:
// one fill colour + one hard cel-shade band + a THICK ink outline + a few clean flow lines and one highlight. Never noodles, never realistic.
//   hairStyle: short crop swept pixie undercut slicked pompadour spiky mohawk messy shaggy curtains mullet
//              bob lob long longbangs wavy curly afro coils wet veil
//              ponytail lowtail pigtails bun(=ponytail, old name) lowbun(true nape bun, angle-aware) highbun twinbuns topknot
//              braid sidebraid twinbraids crownbraid braidpony cornrows dreads
//              balding combover wispy bald   (+ beanie, cap: hats, drawn in lanky.js)
//   extras:    hair (colour) hairStreak (a second colour in a few locks) hairTie (colour of bands/bobbles) hairAcc 'headband'|'bow'|'clips'|'flower'|'ribbon'
//              hairLen 0.7..1.4 (length of long styles)  hairPart 'left'|'right'|'mid'
// LOD: detail 0 = normal, 1 = mid shot (more flow lines), 2 = real close-up (even more lines, flyaways, hairline fuzz, braid inner strands). Same style, just more of it.
// Layers (lanky.js calls them in this order): back (behind the body) -> drape (over the shoulders, behind the head) -> front (cap + fringe, before the eyes) -> over (in front of the face).

const lum = (hex) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 0.3; const n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
const lerp = (a, b, t) => a + (b - a) * t;
const rr = (i, s = 1) => { const x = Math.sin((i + 1) * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };

/** styles that default to the feminine frame when the outfit gives no `frame` */
export const FEMININE = new Set(['long', 'longbangs', 'wavy', 'curly', 'bun', 'lowbun', 'ponytail', 'lowbun', 'lowtail', 'pigtails', 'highbun', 'twinbuns', 'braid', 'sidebraid', 'twinbraids', 'crownbraid', 'braidpony', 'bob', 'lob', 'veil', 'wet', 'pixie']);
export const isFem = (s) => FEMININE.has(s);
export const HAIR_NAMES = ['short', 'crop', 'swept', 'pixie', 'undercut', 'slicked', 'pompadour', 'spiky', 'mohawk', 'messy', 'shaggy', 'curtains', 'mullet', 'bob', 'lob', 'long', 'longbangs', 'wavy', 'curly', 'afro', 'coils', 'wet', 'veil', 'ponytail', 'lowtail', 'pigtails', 'bun', 'highbun', 'twinbuns', 'topknot', 'braid', 'sidebraid', 'twinbraids', 'crownbraid', 'braidpony', 'cornrows', 'dreads', 'balding', 'combover', 'wispy', 'bald'];

/** H = { g, part, stroke, cr, ribbon, Y, hx, hh, u, ow, col, o, lod, shade, mix, INK, vSide, vDir, isBack, seed } */
export function makeHair(H) {
  const { g, part, stroke, cr, ribbon, Y, hh, u, ow, shade, mix, INK, o, lod = 0 } = H;
  const col = H.col, dark = lum(col) < 0.22, lo = dark ? mix(col, '#ffffff', 0.2) : shade(col, 0.6), hi = mix(col, '#ffffff', dark ? 0.32 : 0.4);
  const tie = o.hairTie ?? '#b8444a', streak = o.hairStreak || null, LEN = o.hairLen ?? 1, seed = H.seed ?? 1;
  const hx = H.hx - (H.vSide || 0) * (H.vDir || 1) * 0.07 * hh;             // in profile the hair mass sits toward the back of the head
  const P = (x, k) => [hx + x * hh, Y(k)];
  const pl = (L) => L.map(([x, k, c]) => [hx + x * hh, Y(k), c]);
  const mir = (R) => [...R, ...R.filter(([x]) => x !== 0).reverse().map(([x, k, c]) => [-x, k, c])];       // right half (top->bottom) -> full outline
  const NF = (n) => Math.round(n * [1, 1.5, 2.3][lod]);
  const lerpP = (A, B, t) => [lerp(A[0], B[0], t), lerp(A[1], B[1], t)];
  const circ = (x, k, r, n = 18) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.283) * r, k + Math.sin((i / n) * 6.283) * r * 1.0]);
  const lines = (L, w = 1.05, c = lo, a = 0.55) => { for (const s of L) stroke(cr(pl(s), false, 6), w * u, c, a); };
  /** n curved strands from the top edge A->B to the bottom edge C->D (bend = sideways bulge in head units) */
  const rows = (A, B, C, D, n, bend = 0.04) => Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, a = lerpP(A, B, t), d = lerpP(C, D, t); return [a, [lerp(a[0], d[0], 0.5) + bend * (rr(i, seed) - 0.3), lerp(a[1], d[1], 0.5)], d]; });
  /** a filled hair shape: cel shade + clean flow lines + one highlight, clipped inside, inked outside */
  const mass = (list, opt = {}) => {
    const flow = opt.flow || [], hl = opt.hl || [];
    part(cr(pl(list), true, opt.seg ?? 5), opt.fill ?? col, { shadeA: opt.shadeA ?? 0.22, w: opt.w, detail: () => {
      lines(flow, 1.05 * (lod ? 0.95 : 1), lo, 0.5);
      for (const s of hl) stroke(cr(pl(s), false, 6), 2.4 * u, hi, 0.42);
      if (opt.extra) opt.extra();
    } });
  };
  /** a tapered, pointed lock from base to tip (head units). bend curves it. */
  const lock = (b, t, w = 0.09, bend = 0.05, fill = col) => {
    const mid = [(b[0] + t[0]) / 2 + bend, (b[1] + t[1]) / 2], pts = [];
    for (let i = 0; i <= 9; i++) { const s = i / 9, a = (1 - s) * (1 - s), c = 2 * (1 - s) * s, d = s * s; pts.push([hx + (a * b[0] + c * mid[0] + d * t[0]) * hh, Y(a * b[1] + c * mid[1] + d * t[1])]); }
    const ws = pts.map((_, i) => w * hh * Math.pow(1 - i / 9, 0.75) + 0.2 * u);
    part(ribbon(pts, ws, 'flat', 'round'), fill, { shadeA: 0.2, w: ow * 0.85, detail: () => stroke(pts.slice(0, 8), 1 * u, lo, 0.45) });
  };
  const tieBand = (x, k, w = 0.1, ang = 0) => { g.save(); g.translate(hx + x * hh, Y(k)); g.rotate(ang); part([[-w * hh, -0.022 * hh], [w * hh, -0.022 * hh], [w * hh, 0.022 * hh], [-w * hh, 0.022 * hh]], tie, { shade: false, w: ow * 0.8 }); g.restore(); };
  const ball = (x, k, r, swirl = true) => { part(cr(pl(circ(x, k, r)), true, 3), col, { shadeA: 0.22, detail: () => { if (swirl) { stroke(cr(pl([[x - r * 0.7, k - r * 0.1], [x - r * 0.2, k - r * 0.7], [x + r * 0.5, k - r * 0.5], [x + r * 0.7, k + r * 0.1]]), false, 6), 1.1 * u, lo, 0.5); stroke(cr(pl([[x - r * 0.5, k + r * 0.4], [x, k + r * 0.1], [x + r * 0.45, k + r * 0.55]]), false, 6), 1.1 * u, lo, 0.45); stroke(cr(pl([[x - r * 0.55, k - r * 0.35], [x - r * 0.25, k - r * 0.55]]), false, 4), 2 * u, hi, 0.4); } } }); };
  const flyaways = (pts) => { if (lod < 2) return; pts.forEach(([x, k, dx, dk], i) => stroke(cr(pl([[x, k], [x + dx * 0.5, k + dk * 0.4 - 0.02], [x + dx, k + dk]]), false, 5), 0.9 * u, INK, 0.5)); };
  const fuzz = (L) => { if (lod < 2) return; for (const [x, k, dx] of L) stroke(pl([[x, k], [x + dx, k - 0.035]]), 0.9 * u, lo, 0.65); };

  /** A braid: chunky plait links along a path of [x,k] points (root first). Alternating leaning ovals that overlap, then a band and a tuft. */
  const braid = (path, w0 = 0.1, w1 = 0.07, opt = {}) => {
    const pts = cr(pl(path), false, 10), N = pts.length; let len = 0; const cum = [0];
    for (let i = 1; i < N; i++) { len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); cum.push(len); }
    const at = (s) => { let i = 1; while (i < N - 1 && cum[i] < s) i++; const t = (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1), a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], dl = Math.hypot(dx, dy) || 1; return { x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t), tx: dx / dl, ty: dy / dl }; };
    const wAt = (t) => lerp(w0, w1, t) * hh, step = (w0 + w1) * 0.5 * hh * 0.78, nL = Math.max(5, Math.round(len / step));
    // dark core + ink outline so the braid reads as ONE shape
    const core = ribbon(pts, pts.map((_, i) => wAt(cum[i] / len) + 0.2 * u), 'round', 'round');
    part(core, shade(col, 0.82), { shade: false, w: ow * 0.95 });
    for (let i = 0; i < nL; i++) {
      const t = (i + 0.5) / nL, p = at(t * len), w = wAt(t), sd = i % 2 ? 1 : -1, ang = Math.atan2(p.ty, p.tx) + sd * 0.62, nx = -p.ty, ny = p.tx;
      const cx = p.x + nx * sd * w * 0.2, cy = p.y + ny * sd * w * 0.2, rl = (len / nL) * 0.92, rw = w * 0.4;
      g.beginPath(); g.ellipse(cx, cy, rl, rw, ang, 0, 7); g.fillStyle = i % 2 ? col : shade(col, 0.92); g.fill(); g.lineWidth = ow * 0.6; g.strokeStyle = INK; g.stroke();
      g.save(); g.beginPath(); g.ellipse(cx, cy, rl, rw, ang, 0, 7); g.clip();
      g.strokeStyle = hi; g.globalAlpha = 0.4; g.lineWidth = 1.5 * u; g.beginPath(); g.moveTo(cx - Math.cos(ang) * rl * 0.5 - Math.sin(ang) * rw * 0.2, cy - Math.sin(ang) * rl * 0.5 + Math.cos(ang) * rw * 0.2); g.lineTo(cx + Math.cos(ang) * rl * 0.3 - Math.sin(ang) * rw * 0.2, cy + Math.sin(ang) * rl * 0.3 + Math.cos(ang) * rw * 0.2); g.stroke();
      if (lod >= 2) { g.globalAlpha = 0.45; g.strokeStyle = lo; g.lineWidth = 0.9 * u; for (const q of [-0.35, 0.3]) { g.beginPath(); g.moveTo(cx - Math.cos(ang) * rl * 0.8 - Math.sin(ang) * rw * q, cy - Math.sin(ang) * rl * 0.8 + Math.cos(ang) * rw * q); g.lineTo(cx + Math.cos(ang) * rl * 0.8 - Math.sin(ang) * rw * q, cy + Math.sin(ang) * rl * 0.8 + Math.cos(ang) * rw * q); g.stroke(); } }
      g.restore();
    }
    if (opt.tie !== false) { const e = at(len), n = Math.atan2(e.ty, e.tx); g.save(); g.translate(e.x, e.y); g.rotate(n + 1.5708); part([[-w1 * hh * 0.62, -0.03 * hh], [w1 * hh * 0.62, -0.03 * hh], [w1 * hh * 0.62, 0.03 * hh], [-w1 * hh * 0.62, 0.03 * hh]], tie, { shade: false, w: ow * 0.7 }); g.restore();
      /* tuft: three tiny locks fanning out past the band */
      for (const s of [-1, 0, 1]) { const dx = e.tx * 0.12 + (-e.ty) * s * 0.045, dy = e.ty * 0.12 + e.tx * s * 0.045; part(ribbon([[e.x + e.tx * 0.03 * hh, e.y + e.ty * 0.03 * hh], [e.x + dx * hh * 0.55, e.y + dy * hh * 0.55], [e.x + dx * hh, e.y + dy * hh]], [w1 * hh * 0.4, w1 * hh * 0.3, 0.3 * u], 'flat', 'round'), col, { shade: false, w: ow * 0.6 }); } }
  };
  const acc = () => { // accessories
    const a = o.hairAcc; if (!a) return;
    if (a === 'headband') part(cr(pl([[-0.43, 0.38], [-0.34, 0.14], [-0.17, 0.02], [0.03, -0.01], [0.24, 0.05], [0.38, 0.2], [0.43, 0.38], [0.38, 0.4], [0.33, 0.24], [0.22, 0.12], [0.03, 0.08], [-0.16, 0.1], [-0.3, 0.2], [-0.37, 0.4]]), true, 4), tie, { shadeA: 0.2, w: ow * 0.8 });
    if (a === 'bow') { const x = 0.28, k = 0.0; for (const s of [-1, 1]) part(pl([[x, k], [x + s * 0.2, k - 0.1], [x + s * 0.21, k + 0.1]]), tie, { shadeA: 0.2, w: ow * 0.8 }); part(cr(pl(circ(x, k, 0.04, 10)), true, 3), shade(tie, 0.8), { shade: false, w: ow * 0.7 }); }
    if (a === 'clips') for (const k of [0.1, 0.2]) part(pl([[0.3 + (k - 0.1), k], [0.43 + (k - 0.1), k + 0.04], [0.42 + (k - 0.1), k + 0.075], [0.29 + (k - 0.1), k + 0.035]]), tie, { shade: false, w: ow * 0.7 });
    if (a === 'flower') { for (let i = 0; i < 5; i++) { const an = (i / 5) * 6.283; part(cr(pl(circ(0.3 + Math.cos(an) * 0.055, 0.06 + Math.sin(an) * 0.055, 0.045, 8)), true, 3), '#f2eee6', { shade: false, w: ow * 0.6 }); } part(cr(pl(circ(0.3, 0.06, 0.03, 8)), true, 3), '#e8b84a', { shade: false, w: ow * 0.6 }); }
    if (a === 'ribbon') part(pl([[-0.2, 0.0], [0.2, 0.0], [0.22, 0.05], [-0.22, 0.05]]), tie, { shade: false, w: ow * 0.7 });
  };
  // standard caps ---------------------------------------------------------------------------------------------------------------
  const capR = (top, low, hair) => [[0, top], [0.3, top + 0.06], [0.42, 0.2], [0.4, low], ...hair];
  const SIDE_HAIRLINE = [[0.33, 0.3], [0.2, 0.16], [0.02, 0.2], [-0.16, 0.15], [-0.3, 0.28]];
  const cap = (opt = {}) => {
    const top = opt.top ?? -0.1, low = opt.low ?? 0.44;
    const out = [[-0.4, low], [-0.42, 0.2], [-0.3, top + 0.06], [0, top], [0.3, top + 0.06], [0.42, 0.2], [0.4, low], ...(opt.hairline || SIDE_HAIRLINE)];
    mass(out, { flow: opt.flow ?? rows([-0.3, top + 0.05], [0.3, top + 0.05], [-0.34, 0.24], [0.34, 0.24], NF(6), 0.05), hl: opt.hl ?? [[[-0.26, 0.0], [-0.06, top + 0.02], [0.16, top + 0.04]]], extra: opt.extra, shadeA: opt.shadeA });
    if (opt.tips) for (const [x, k, tx, tk, w] of opt.tips) lock([x, k], [tx, tk], w ?? 0.07, x > 0 ? 0.02 : -0.02);
    flyaways(opt.fly ?? [[-0.2, top + 0.03, -0.1, -0.12], [0.1, top + 0.01, 0.14, -0.1], [0.3, top + 0.08, 0.14, -0.06]]);
  };
  const BANGS_HL = [[0.34, 0.36], [0.2, 0.34], [0.06, 0.37], [-0.08, 0.34], [-0.22, 0.37], [-0.34, 0.35]];
  const cutBangs = (n = 6) => Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; return [lerp(0.34, -0.34, t), 0.33 + 0.03 * rr(i, seed)]; });
  const part2 = () => o.hairPart || 'right';
  /** long hair hanging behind the shoulders: a mass with a zig-zag hem. len in Y units to the hem */
  const longBack = (len, wide = 0.5, opt = {}) => {
    const hem = []; const n = opt.hemN ?? 7; for (let i = 0; i <= n; i++) { const t = i / n; hem.push([lerp(wide + 0.1, -(wide + 0.1), t), len + (i % 2 ? 0.14 : -0.02) * (opt.wavy ? 1.4 : 1)]); }
    const sides = [[-0.36, 0.1], [-0.46, 0.45], [-wide, 1.2], [-wide - 0.1, len - 0.3]], sidesR = [[wide + 0.1, len - 0.3], [wide, 1.2], [0.46, 0.45], [0.36, 0.1]];
    const out = [...sides, ...hem, ...sidesR, [0.26, -0.04], [-0.26, -0.04]];
    mass(out, { flow: opt.flow ?? Array.from({ length: NF(7) }, (_, i) => { const t = (i + 0.5) / NF(7), x = lerp(-wide, wide, t); return [[x * 0.7, 0.4], [x * 0.95 + (opt.wavy ? 0.04 * Math.sin(i) : 0), (0.4 + len) / 2], [x * 1.12, len - 0.1]]; }), hl: [[[-wide * 0.6, 0.9], [-wide * 0.7, 1.5], [-wide * 0.65, len - 0.35]]] });
  };
  /** hair that falls in front of each shoulder */
  const drapeLocks = (len = 1.95, w = 0.1, x = 0.42, k0 = 0.62) => { for (const s of [-1, 1]) lock([s * x, k0], [s * (x + 0.12), len], w, s * 0.04); };
  const sideLocks = (len, x = 0.4, w = 0.11) => { for (const s of [-1, 1]) { lock([s * x, 0.3], [s * (x + 0.06), len], w, s * 0.03); } };
  const tails = [];

  const S = {
    // ================================================================ short / men's cuts
    short: { front() { cap({ tips: [[-0.3, 0.26, -0.37, 0.4, 0.07], [0.3, 0.3, 0.37, 0.42, 0.07]] }); } },
    crop: { front() { cap({ top: -0.06, low: 0.4, hairline: [[0.33, 0.26], [0.18, 0.2], [0, 0.21], [-0.18, 0.2], [-0.33, 0.26]], flow: [], hl: [[[-0.2, 0.0], [0, -0.06], [0.18, -0.02]]], shadeA: 0.12, extra: () => { g.strokeStyle = lo; g.globalAlpha = 0.55; g.lineWidth = 0.9 * u; const n = NF(34); for (let i = 0; i < n; i++) { const x = hx + (rr(i, 3) - 0.5) * 0.8 * hh, y = Y(-0.08 + rr(i, 9) * 0.48), a = rr(i, 5) * 6.28; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 3 * u, y + Math.sin(a) * 3 * u); g.stroke(); } g.globalAlpha = 1; } }); } },
    swept: { front() {
      mass([[-0.4, 0.42], [-0.43, 0.15], [-0.3, -0.08], [-0.05, -0.16], [0.3, -0.08], [0.43, 0.15], [0.4, 0.45], [0.34, 0.28], [0.1, 0.1], [-0.16, 0.08], [-0.34, 0.26]], { flow: [[[-0.1, -0.1], [0.08, -0.04], [0.26, 0.06]], [[-0.25, -0.02], [-0.06, 0.0], [0.12, 0.1]], [[0.08, -0.13], [0.22, -0.08], [0.34, 0.03]], [[-0.3, 0.1], [-0.2, 0.12], [-0.1, 0.12]]].concat(lod ? [[[-0.16, -0.12], [0.02, -0.08], [0.2, 0.0]], [[0.2, -0.12], [0.3, -0.05], [0.38, 0.12]]] : []), hl: [[[-0.2, -0.06], [0, -0.13], [0.2, -0.1]]] });
      lock([0.05, 0.1], [0.3, 0.3], 0.08, 0.03); lock([-0.1, 0.08], [0.1, 0.24], 0.07, 0.02); flyaways([[-0.1, -0.15, -0.06, -0.1], [0.24, -0.1, 0.12, -0.08]]); } },
    pixie: { front() {
      mass([[-0.4, 0.5], [-0.43, 0.15], [-0.3, -0.1], [0, -0.16], [0.3, -0.1], [0.43, 0.15], [0.41, 0.5], [0.36, 0.36], [0.22, 0.3], [-0.05, 0.38], [-0.3, 0.3], [-0.36, 0.4]], { flow: rows([-0.3, -0.08], [0.3, -0.08], [-0.34, 0.3], [0.3, 0.3], NF(6), 0.05), hl: [[[-0.24, -0.04], [-0.02, -0.14], [0.2, -0.1]]] });
      lock([0.0, 0.2], [-0.3, 0.42], 0.1, -0.05); lock([-0.15, 0.2], [-0.36, 0.4], 0.08, 0); lock([0.4, 0.4], [0.37, 0.62], 0.06, 0.02); lock([-0.4, 0.4], [-0.37, 0.62], 0.06, -0.02); flyaways([[0.1, -0.15, 0.1, -0.1]]); } },
    undercut: { front() { // short dark-stippled sides, long swept top
      cap({ top: -0.06, low: 0.36, hairline: [[0.3, 0.24], [0.15, 0.16], [0, 0.18], [-0.18, 0.15], [-0.3, 0.24]], flow: [], extra: () => { g.strokeStyle = lo; g.globalAlpha = 0.5; g.lineWidth = 0.9 * u; for (let i = 0; i < NF(26); i++) { const s = i % 2 ? 1 : -1, x = hx + s * (0.3 + rr(i, 2) * 0.12) * hh, y = Y(0.1 + rr(i, 7) * 0.3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2.4 * u, y + 1.4 * u); g.stroke(); } g.globalAlpha = 1; } });
      mass([[-0.3, 0.18], [-0.34, -0.02], [-0.16, -0.14], [0.14, -0.16], [0.4, -0.04], [0.38, 0.14], [0.22, 0.0], [0.0, 0.04], [-0.16, 0.12]], { flow: rows([-0.22, -0.1], [0.32, -0.1], [-0.2, 0.08], [0.32, 0.04], NF(5), 0.04), hl: [[[-0.2, -0.08], [0.02, -0.14], [0.26, -0.1]]] }); lock([0.3, 0.02], [0.44, 0.2], 0.07, 0.03); } },
    slicked: { front() { cap({ top: -0.12, hairline: [[0.34, 0.24], [0.2, 0.1], [0.0, 0.07], [-0.2, 0.1], [-0.34, 0.24]], flow: Array.from({ length: NF(8) }, (_, i) => { const t = (i + 0.5) / NF(8), x = lerp(-0.3, 0.3, t); return [[x * 0.6, 0.08], [x * 0.9, -0.06], [x * 1.05, 0.22]]; }), hl: [[[-0.26, 0.02], [-0.1, -0.08], [0.12, -0.1]], [[-0.3, 0.14], [-0.28, 0.06]]] }); } },
    pompadour: { front() {
      mass([[-0.4, 0.42], [-0.44, 0.1], [-0.38, -0.2], [-0.1, -0.4], [0.24, -0.36], [0.44, -0.12], [0.43, 0.2], [0.4, 0.42], [0.33, 0.24], [0.1, 0.02], [-0.16, 0.0], [-0.34, 0.22]], { flow: [[[-0.3, 0.0], [-0.22, -0.22], [-0.05, -0.34]], [[-0.15, 0.0], [-0.08, -0.2], [0.1, -0.33]], [[0.0, 0.0], [0.08, -0.18], [0.24, -0.3]], [[0.15, 0.0], [0.22, -0.12], [0.36, -0.2]]].concat(lod ? [[[-0.36, 0.1], [-0.32, -0.12], [-0.2, -0.3]]] : []), hl: [[[-0.28, -0.1], [-0.12, -0.3], [0.1, -0.35]], [[0.18, -0.28], [0.32, -0.2]]] }); flyaways([[0.0, -0.38, 0.05, -0.1]]); } },
    spiky: { front() {
      const sp = []; const n = 7; for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2), x = lerp(-0.42, 0.42, t), up = i % 2 ? 0 : 1; sp.push([x, up ? -0.1 - 0.2 * (0.6 + 0.4 * Math.sin(i * 1.7 + seed)) - 0.12 * (1 - Math.abs(t - 0.5) * 2) : -0.0 - 0.02 * Math.abs(t - 0.5) * 6, 1]); }
      mass([[-0.4, 0.44], [-0.42, 0.2], ...sp, [0.42, 0.2], [0.4, 0.44], [0.33, 0.3], [0.2, 0.14], [0.02, 0.2], [-0.16, 0.12], [-0.3, 0.28]], { flow: [[[-0.2, -0.2], [-0.14, 0.0], [-0.12, 0.14]], [[0.0, -0.26], [0.0, 0.0], [0.02, 0.14]], [[0.2, -0.2], [0.14, 0.0], [0.12, 0.14]]], hl: [[[-0.28, -0.1], [-0.2, -0.22]]], seg: 2 }); } },
    mohawk: { front() { // shaved sides (stipple) + a tall fan down the middle
      mass([[-0.4, 0.4], [-0.42, 0.2], [-0.3, -0.04], [0, -0.08], [0.3, -0.04], [0.42, 0.2], [0.4, 0.4], [0.33, 0.3], [0.2, 0.18], [0, 0.2], [-0.2, 0.18], [-0.33, 0.3]], { fill: mix(H.skinCol || '#d9a77f', col, 0.35), shadeA: 0.12, flow: [], extra: () => { g.strokeStyle = col; g.globalAlpha = 0.7; g.lineWidth = 1 * u; for (let i = 0; i < NF(30); i++) { const x = hx + (rr(i, 4) - 0.5) * 0.8 * hh, y = Y(-0.02 + rr(i, 8) * 0.4); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1.6 * u, y + 1.2 * u); g.stroke(); } g.globalAlpha = 1; } });
      const spikes = [[-0.2, -0.38], [-0.1, -0.52], [0.0, -0.58], [0.1, -0.5], [0.2, -0.36]]; mass([[-0.12, 0.22], [-0.2, 0.0], ...spikes.flatMap(([x, k], i) => [[x, k, 1], [x + (i < 4 ? 0.05 : 0.04), k + 0.1]]), [0.2, 0.0], [0.12, 0.22], [0, 0.16]].map((q) => q), { flow: [[[-0.08, -0.3], [-0.06, 0.0], [-0.05, 0.18]], [[0.05, -0.4], [0.04, 0.0], [0.04, 0.18]]], hl: [[[-0.14, -0.2], [-0.12, -0.4]]], seg: 3 }); } },
    messy: { front() {
      cap({ top: -0.1, low: 0.46, flow: rows([-0.3, -0.06], [0.3, -0.06], [-0.34, 0.28], [0.34, 0.28], NF(7), 0.07), tips: [[-0.3, 0.2, -0.5, 0.12, 0.08], [-0.18, 0.0, -0.3, -0.2, 0.08], [0.0, -0.08, 0.04, -0.28, 0.08], [0.2, -0.02, 0.4, -0.18, 0.08], [0.34, 0.2, 0.52, 0.1, 0.08], [0.1, 0.16, 0.2, 0.34, 0.07], [-0.2, 0.2, -0.3, 0.4, 0.07]], fly: [[-0.4, 0.1, -0.12, -0.06], [0.0, -0.28, 0.06, -0.12], [0.4, 0.1, 0.1, -0.1], [0.2, -0.2, 0.12, -0.1]] }); } },
    shaggy: { front() {
      mass([[-0.44, 0.78], [-0.46, 0.3], [-0.34, -0.08], [0, -0.16], [0.34, -0.08], [0.46, 0.3], [0.44, 0.78], [0.36, 0.5], [0.3, 0.36], [0.12, 0.34], [-0.06, 0.4], [-0.26, 0.32], [-0.36, 0.52]], { flow: rows([-0.32, -0.06], [0.32, -0.06], [-0.4, 0.5], [0.4, 0.5], NF(8), 0.06), hl: [[[-0.26, 0.0], [-0.04, -0.12], [0.2, -0.08]]] });
      lock([0.2, 0.3], [0.1, 0.5], 0.09, 0.02); lock([-0.1, 0.34], [-0.22, 0.52], 0.09, -0.02); lock([-0.44, 0.7], [-0.5, 0.92], 0.08, -0.02); lock([0.44, 0.7], [0.5, 0.92], 0.08, 0.02); flyaways([[0.3, -0.1, 0.1, -0.1], [-0.4, 0.2, -0.1, 0.05]]); } },
    curtains: { front() {
      mass([[-0.45, 0.68], [-0.47, 0.3], [-0.34, -0.08], [0, -0.15], [0.34, -0.08], [0.47, 0.3], [0.45, 0.68], [0.38, 0.5], [0.3, 0.34], [0.14, 0.2], [0.0, 0.12], [-0.14, 0.2], [-0.3, 0.34], [-0.38, 0.5]], { flow: [[[0.04, 0.12], [0.16, 0.0], [0.36, -0.02]], [[0.04, 0.14], [0.24, 0.2], [0.42, 0.36]], [[0.08, 0.16], [0.28, 0.3], [0.4, 0.52]], [[-0.04, 0.12], [-0.16, 0.0], [-0.36, -0.02]], [[-0.04, 0.14], [-0.24, 0.2], [-0.42, 0.36]], [[-0.08, 0.16], [-0.28, 0.3], [-0.4, 0.52]]], hl: [[[0.1, -0.1], [0.28, -0.08]], [[-0.28, -0.08], [-0.1, -0.1]]] }); lock([0.4, 0.55], [0.44, 0.78], 0.07, 0.02); lock([-0.4, 0.55], [-0.44, 0.78], 0.07, -0.02); } },
    mullet: { back() { mass([[-0.36, 0.2], [-0.44, 0.6], [-0.4, 1.1], [-0.28, 1.5], [-0.12, 1.36], [0.0, 1.52], [0.12, 1.36], [0.28, 1.5], [0.4, 1.1], [0.44, 0.6], [0.36, 0.2], [0, 0.0]], { flow: rows([-0.3, 0.4], [0.3, 0.4], [-0.25, 1.4], [0.25, 1.4], NF(6), 0.04), hl: [[[-0.25, 0.7], [-0.25, 1.2]]] }); }, front() { cap({ top: -0.08, low: 0.46, tips: [[-0.3, 0.3, -0.4, 0.45, 0.07], [0.3, 0.3, 0.4, 0.45, 0.07]] }); } },
    // ================================================================ bobs and long hair
    bob: { back() { mass([[-0.4, 0.2], [-0.5, 0.6], [-0.5, 1.0], [-0.42, 1.08], [0.42, 1.08], [0.5, 1.0], [0.5, 0.6], [0.4, 0.2], [0, -0.05]], { flow: rows([-0.4, 0.3], [0.4, 0.3], [-0.42, 1.04], [0.42, 1.04], NF(6), 0.03) }); },
      front() { mass([[-0.52, 1.04], [-0.52, 0.5], [-0.44, 0.1], [-0.3, -0.08], [0, -0.14], [0.3, -0.08], [0.44, 0.1], [0.52, 0.5], [0.52, 1.04], [0.4, 1.0], [0.38, 0.6], [0.34, 0.36], [0.16, 0.2], [0, 0.17], [-0.16, 0.2], [-0.34, 0.36], [-0.38, 0.6], [-0.4, 1.0]], { flow: [[[0.04, 0.17], [0.26, 0.0], [0.44, 0.1]], [[0.06, 0.2], [0.34, 0.2], [0.46, 0.5]], [[-0.04, 0.17], [-0.26, 0.0], [-0.44, 0.1]], [[-0.06, 0.2], [-0.34, 0.2], [-0.46, 0.5]], [[0.44, 0.5], [0.46, 0.8]], [[-0.44, 0.5], [-0.46, 0.8]]].concat(lod ? [[[0.4, 0.3], [0.47, 0.7], [0.45, 0.98]], [[-0.4, 0.3], [-0.47, 0.7], [-0.45, 0.98]]] : []), hl: [[[0.1, -0.1], [0.3, -0.06]], [[-0.3, -0.06], [-0.1, -0.1]], [[-0.47, 0.6], [-0.47, 0.8]]] }); acc(); }, noacc: true },
    lob: { back() { mass([[-0.4, 0.2], [-0.5, 0.6], [-0.54, 1.3], [-0.5, 1.7], [0.5, 1.7], [0.54, 1.3], [0.5, 0.6], [0.4, 0.2], [0, -0.05]], { flow: rows([-0.4, 0.3], [0.4, 0.3], [-0.46, 1.66], [0.46, 1.66], NF(7), 0.03) }); },
      drape() { for (const s of [-1, 1]) lock([s * 0.44, 0.6], [s * 0.54, 1.66], 0.12, s * 0.03); }, front() { S.bob.front(); }, noacc: true },
    long: { fem: true, back() { longBack(2.5 * LEN, 0.5); }, drape() { drapeLocks(1.95 * LEN, 0.1); },
      front() { cap({ low: 0.5, tips: [[-0.3, 0.26, -0.37, 0.4, 0.07], [0.3, 0.3, 0.37, 0.42, 0.07]] }); } },
    longbangs: { back() { longBack(2.5 * LEN, 0.5); }, drape() { drapeLocks(1.95 * LEN, 0.1); },
      front() { mass([[-0.42, 0.55], [-0.43, 0.15], [-0.3, -0.08], [0, -0.14], [0.3, -0.08], [0.43, 0.15], [0.42, 0.55], [0.36, 0.38], ...BANGS_HL.map(([x, k]) => [x, k]), [-0.36, 0.38]], { flow: Array.from({ length: NF(9) }, (_, i) => { const t = (i + 0.5) / NF(9), x = lerp(-0.34, 0.34, t); return [[x * 0.5, -0.08], [x * 0.9, 0.12], [x, 0.33]]; }), hl: [[[-0.26, -0.02], [-0.04, -0.12], [0.18, -0.08]]] }); for (const [x, k] of cutBangs(7)) lock([x, k - 0.04], [x * 1.02, k + 0.03], 0.07, 0); } },
    wavy: { back() { longBack(2.5 * LEN, 0.52, { wavy: true, hemN: 9, flow: Array.from({ length: NF(7) }, (_, i) => { const t = (i + 0.5) / NF(7), x = lerp(-0.5, 0.5, t); return [[x * 0.7, 0.5], [x * 0.95 + 0.05 * Math.sin(i * 2), 1.2], [x * 1.1 - 0.05 * Math.sin(i * 2), 1.9 * LEN], [x * 1.1, 2.4 * LEN]]; }) }); }, drape() { for (const s of [-1, 1]) lock([s * 0.42, 0.6], [s * 0.5, 1.95 * LEN], 0.12, s * 0.07); }, front() { cap({ low: 0.5, flow: rows([-0.3, -0.06], [0.3, -0.06], [-0.34, 0.26], [0.34, 0.26], NF(6), 0.09), tips: [[-0.3, 0.26, -0.4, 0.42, 0.08], [0.3, 0.3, 0.4, 0.44, 0.08]] }); } },
    curly: { back() { for (const [x, k, r] of [[-0.46, 0.5, 0.16], [0.46, 0.5, 0.16], [-0.52, 0.85, 0.17], [0.52, 0.85, 0.17], [-0.5, 1.2, 0.17], [0.5, 1.2, 0.17], [-0.46, 1.5, 0.16], [0.46, 1.5, 0.16], [-0.36, 1.75, 0.14], [0.36, 1.75, 0.14], [0, 0.1, 0.38], [-0.3, 0.2, 0.2], [0.3, 0.2, 0.2], [-0.4, 0.2, 0.18], [0.4, 0.2, 0.18]]) ball(x, k, r); },
      drape() { for (const s of [-1, 1]) for (const [k, r] of [[0.85, 0.12], [1.15, 0.13], [1.45, 0.12], [1.72, 0.1]]) ball(s * (0.46 + 0.02 * (k - 0.85)), k, r); },
      front() { for (const [x, k, r] of [[-0.3, 0.02, 0.17], [-0.12, -0.08, 0.17], [0.08, -0.1, 0.17], [0.28, -0.03, 0.17], [-0.4, 0.2, 0.14], [0.4, 0.2, 0.14], [0.18, 0.12, 0.12], [-0.2, 0.12, 0.12], [0.0, 0.1, 0.1]]) ball(x, k, r); flyaways([[0.0, -0.2, 0.06, -0.1]]); } },
    afro: { back() { mass(Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * 6.283, b = 1 + 0.07 * Math.sin(i * 3.1) * (i % 2 ? 1 : -1); return [Math.cos(a) * 0.58 * b, 0.12 + Math.sin(a) * 0.54 * b]; }), { flow: [], seg: 3, extra: () => { for (let i = 0; i < NF(22); i++) { const a = rr(i, 3) * 6.283, r = 0.18 + rr(i, 5) * 0.38, x = Math.cos(a) * r, k = 0.1 + Math.sin(a) * r * 0.95; g.beginPath(); g.arc(hx + x * hh, Y(k), 0.045 * hh * (0.7 + rr(i, 7) * 0.7), a, a + 3.6); g.strokeStyle = lo; g.globalAlpha = 0.5; g.lineWidth = 1 * u; g.stroke(); g.globalAlpha = 1; } }, hl: [[[-0.4, -0.2], [-0.2, -0.46], [0.1, -0.5]]] }); },
      front() { mass([[-0.4, 0.3], [-0.42, 0.1], [-0.3, -0.12], [0, -0.2], [0.3, -0.12], [0.42, 0.1], [0.4, 0.3], [0.3, 0.22], [0.16, 0.14], [0, 0.12], [-0.16, 0.14], [-0.3, 0.22]], { flow: [], extra: () => { for (let i = 0; i < NF(10); i++) { const x = (i / 9 - 0.5) * 0.7, k = 0.0 + 0.08 * Math.sin(i * 2); g.beginPath(); g.arc(hx + x * hh, Y(k), 0.04 * hh, 0.5, 3.8); g.strokeStyle = lo; g.globalAlpha = 0.5; g.lineWidth = 1 * u; g.stroke(); g.globalAlpha = 1; } } }); } },
    coils: { front() { const bumps = []; const n = 18; for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI; bumps.push([Math.cos(a) * 0.45 * (1 + (i % 2 ? 0.05 : -0.02)), 0.12 + Math.sin(a) * 0.3 - (i % 2 ? 0.03 : 0)]); } mass([[-0.4, 0.44], ...bumps, [0.4, 0.44], [0.33, 0.3], [0.2, 0.16], [0, 0.18], [-0.2, 0.16], [-0.33, 0.3]], { flow: [], seg: 3, extra: () => { for (let i = 0; i < NF(26); i++) { const x = (rr(i, 2) - 0.5) * 0.8, k = -0.05 + rr(i, 6) * 0.35; g.beginPath(); g.arc(hx + x * hh, Y(k), 0.03 * hh, 0.3, 4.2); g.strokeStyle = lo; g.globalAlpha = 0.55; g.lineWidth = 1 * u; g.stroke(); g.globalAlpha = 1; } } }); } },
    wet: { back() { longBack(2.3 * LEN, 0.4, { hemN: 5, flow: Array.from({ length: NF(8) }, (_, i) => { const t = (i + 0.5) / NF(8), x = lerp(-0.4, 0.4, t); return [[x * 0.6, 0.4], [x * 0.85, 1.4], [x, 2.1 * LEN]]; }) }); },
      drape() { for (const s of [-1, 1]) { lock([s * 0.38, 0.5], [s * 0.34, 2.1 * LEN], 0.07, s * -0.03); lock([s * 0.46, 0.6], [s * 0.5, 1.8 * LEN], 0.06, s * 0.03); } },
      front() { mass([[-0.42, 0.7], [-0.43, 0.15], [-0.3, -0.08], [0, -0.14], [0.3, -0.08], [0.43, 0.15], [0.42, 0.7], [0.36, 0.5], [0.3, 0.3], [0.14, 0.18], [0, 0.1], [-0.14, 0.18], [-0.3, 0.3], [-0.36, 0.5]], { flow: [[[0.02, 0.1], [0.2, 0.0], [0.38, 0.08]], [[0.04, 0.12], [0.26, 0.25], [0.38, 0.6]], [[-0.02, 0.1], [-0.2, 0.0], [-0.38, 0.08]], [[-0.04, 0.12], [-0.26, 0.25], [-0.38, 0.6]]], hl: [[[0.1, -0.08], [0.3, -0.04]], [[-0.3, -0.04], [-0.1, -0.08]], [[0.34, 0.3], [0.38, 0.5]]] }); lock([0.12, 0.2], [0.08, 0.5], 0.05, 0.02); lock([-0.1, 0.2], [-0.12, 0.46], 0.05, -0.02); } },
    veil: { back() { longBack(2.7 * LEN, 0.46, { hemN: 6 }); }, drape() { for (const s of [-1, 1]) { lock([s * 0.4, 0.5], [s * 0.36, 2.4 * LEN], 0.08, s * -0.03); lock([s * 0.3, 0.4], [s * 0.26, 2.2 * LEN], 0.06, s * 0.02); } },
      front() { mass([[-0.44, 0.8], [-0.45, 0.15], [-0.3, -0.08], [0, -0.14], [0.3, -0.08], [0.45, 0.15], [0.44, 0.8], [0.34, 0.6], [0.26, 0.5], [0.2, 0.44], [0.08, 0.5], [0.0, 0.58], [-0.08, 0.5], [-0.2, 0.44], [-0.3, 0.5], [-0.36, 0.62]], { flow: Array.from({ length: NF(9) }, (_, i) => { const t = (i + 0.5) / NF(9), x = lerp(-0.36, 0.36, t); return [[x * 0.4, -0.06], [x * 0.9, 0.2], [x * 1.05, 0.5]]; }), hl: [[[-0.26, 0.0], [0, -0.1], [0.2, -0.06]]] }); },
      over() { // long strands hanging over the face: two eyes stay half-hidden, a gap between locks
        for (const [x, w] of [[-0.3, 0.08], [-0.2, 0.07], [-0.08, 0.06], [0.2, 0.07], [0.3, 0.07]]) lock([x, 0.4], [x * 1.05, 0.95 + 0.1 * rr(x * 9, seed)], w, 0.02 * Math.sign(x));
        lock([0.12, 0.42], [0.06, 0.8], 0.04, 0.02); flyaways([[0.0, 0.3, 0.02, 0.4], [-0.15, 0.4, -0.04, 0.35]]); } },
    // ================================================================ tails, buns, braids
    ponytail: { back() { if (H.isBack) return; tails.push(1); const t = [[0.12, -0.14], [0.34, -0.12], [0.5, 0.2], [0.58, 0.8], [0.5, 1.5], [0.4, 1.9 * LEN], [0.3, 1.5], [0.32, 0.9], [0.24, 0.4]]; mass(t, { flow: [[[0.2, -0.05], [0.44, 0.3], [0.46, 1.3], [0.4, 1.8 * LEN]], [[0.3, 0.0], [0.5, 0.5], [0.44, 1.2]], [[0.14, -0.1], [0.3, 0.1], [0.34, 0.9]]], hl: [[[0.44, 0.3], [0.5, 0.9]]] }); },
      front() { cap({ top: -0.12, hairline: [[0.34, 0.24], [0.2, 0.1], [0.0, 0.08], [-0.2, 0.1], [-0.34, 0.24]], hl: [[[-0.26, 0.0], [-0.04, -0.1], [0.18, -0.08]]] }); tieBand(0.24, -0.12, 0.07, 0.5); acc(); }, noacc: true },
    bun: { back() { S.ponytail.back(); }, front() { cap({ hairline: SIDE_HAIRLINE }); tieBand(0.3, 0.02, 0.06, 0.3); } },
    // v0.17.2 lowbun: a real bun at the nape. ANGLE-AWARE: hidden behind the head from the front, pokes out behind the skull at 45, sits fully behind the head in profile (always on the side away from where she faces), centred on the back view (backOfHead draws that one).
    lowbun: { back() { if (H.isBack) return; const sv = H.vSide || 0, dv = H.vDir || 1; if (sv >= 0.35) return; ball(-dv * sv * 0.44, 0.8, 0.22); },   // front / slight turn: the bun hides behind the head
      front() {
        const sv = H.vSide || 0, dv = H.vDir || 1; cap({ hairline: SIDE_HAIRLINE });
        if (sv < 0.2) return;
        // turned: the hair is pulled back over the skull and ear into the nape bun (one connected mass), always toward the side AWAY from where she faces
        const m = 0.5 + 0.5 * sv, F = (L) => L.map(([f, k]) => [dv * f * m, k]);
        mass(F([[0.12, -0.02], [-0.1, -0.1], [-0.32, 0.0], [-0.44, 0.2], [-0.47, 0.45], [-0.44, 0.68], [-0.34, 0.82], [-0.2, 0.78], [-0.1, 0.66], [-0.04, 0.52], [-0.02, 0.4], [0.04, 0.26], [0.16, 0.14]]),
          { flow: [F([[0.08, 0.12], [-0.15, 0.2], [-0.38, 0.5], [-0.4, 0.72]]), F([[0.0, 0.0], [-0.22, 0.12], [-0.42, 0.4]]), F([[0.1, 0.2], [-0.08, 0.35], [-0.2, 0.7]])], hl: [F([[-0.1, -0.04], [-0.28, 0.06], [-0.4, 0.24]])] });
        const xb = -dv * sv * 0.44, k = 0.8; ball(xb, k, 0.22); tieBand(xb + dv * sv * 0.15, k - 0.02, 0.055, -dv * 0.5 * sv);
      } },
    lowtail: { back() { mass([[-0.36, 0.3], [-0.44, 0.7], [-0.1, 1.2], [0.2, 1.2], [0.44, 0.7], [0.36, 0.3], [0, 0.05]], { flow: [] }); },
      drape() { mass([[0.02, 1.0], [0.26, 1.1], [0.4, 1.4], [0.46, 1.9], [0.36, 2.3 * LEN], [0.3, 2.0], [0.24, 1.6], [0.1, 1.3]], { flow: [[[0.14, 1.1], [0.34, 1.6], [0.36, 2.2 * LEN]], [[0.22, 1.15], [0.4, 1.7]]], hl: [[[0.3, 1.3], [0.4, 1.8]]] }); tieBand(0.12, 1.1, 0.08, 0.5); },
      front() { cap({ hairline: [[0.34, 0.3], [0.2, 0.14], [0.0, 0.1], [-0.2, 0.14], [-0.34, 0.3]] }); acc(); }, noacc: true },
    pigtails: { back() { mass([[-0.36, 0.2], [-0.42, 0.6], [-0.3, 1.0], [0.3, 1.0], [0.42, 0.6], [0.36, 0.2], [0, 0.0]], { flow: [] }); },
      drape() { for (const s of [-1, 1]) { mass([[s * 0.4, 0.55], [s * 0.54, 0.7], [s * 0.64, 1.1], [s * 0.66, 1.65], [s * 0.54, 2.0 * LEN], [s * 0.46, 1.65], [s * 0.46, 1.1], [s * 0.38, 0.7]], { flow: [[[s * 0.46, 0.7], [s * 0.58, 1.2], [s * 0.56, 1.9 * LEN]], [[s * 0.52, 0.8], [s * 0.62, 1.4]]], hl: [[[s * 0.56, 0.9], [s * 0.6, 1.4]]] }); tieBand(s * 0.46, 0.62, 0.09, s * -0.5); g.save(); part(cr(pl(circ(s * 0.46, 0.62, 0.05, 10)), true, 3), tie, { shade: false, w: ow * 0.7 }); g.restore(); } },
      front() { cap({ hairline: [[0.34, 0.26], [0.18, 0.2], [0.04, 0.1], [0, 0.08], [-0.04, 0.1], [-0.18, 0.2], [-0.34, 0.26]], flow: [[[0.04, 0.1], [0.2, -0.06], [0.36, 0.1]], [[-0.04, 0.1], [-0.2, -0.06], [-0.36, 0.1]]], hl: [[[-0.24, -0.04], [-0.08, -0.1]]] }); stroke(cr(pl([[0, 0.08], [0.0, -0.1]]), false, 3), 1.2 * u, '#000', 0.25); acc(); }, noacc: true },
    highbun: { front() { cap({ top: -0.1, hairline: [[0.34, 0.26], [0.2, 0.12], [0.0, 0.1], [-0.2, 0.12], [-0.34, 0.26]] }); ball(0.0, -0.3, 0.2); tieBand(0.0, -0.14, 0.14, 0); flyaways([[0.1, 0.2, 0.06, 0.1], [-0.2, 0.2, -0.08, 0.1]]); acc(); }, noacc: true },
    twinbuns: { front() { ball(-0.32, -0.18, 0.17); ball(0.32, -0.18, 0.17); cap({ top: -0.1, hairline: [[0.34, 0.26], [0.2, 0.14], [0.04, 0.1], [0, 0.08], [-0.04, 0.1], [-0.2, 0.14], [-0.34, 0.26]], flow: [[[0.04, 0.1], [0.2, -0.06], [0.36, 0.1]], [[-0.04, 0.1], [-0.2, -0.06], [-0.36, 0.1]]] }); tieBand(-0.32, -0.06, 0.1, -0.3); tieBand(0.32, -0.06, 0.1, 0.3); acc(); }, noacc: true },
    topknot: { front() { cap({ top: -0.06, low: 0.38, hairline: [[0.32, 0.22], [0.16, 0.12], [0, 0.14], [-0.16, 0.12], [-0.32, 0.22]], flow: rows([-0.3, -0.02], [0.3, -0.02], [-0.3, 0.2], [0.3, 0.2], NF(6), 0.03) }); ball(0.0, -0.3, 0.17); tieBand(0, -0.14, 0.12, 0); } },
    braid: { back() { // one braid down the back; in a back view it hangs down the middle
      const bx = H.isBack ? 0 : 0.5; braid([[bx * 0.8, 0.4], [bx, 0.9], [bx * 1.0 + (H.isBack ? 0 : 0.06), 1.6], [bx + (H.isBack ? 0 : 0.0), 2.3 * LEN]], 0.15, 0.09); },
      front() { cap({ low: 0.48, tips: [[0.3, 0.3, 0.38, 0.45, 0.06]] }); acc(); }, noacc: true },
    sidebraid: { back() { mass([[-0.36, 0.3], [-0.44, 0.7], [-0.3, 1.2], [0.3, 1.2], [0.44, 0.7], [0.36, 0.3], [0, 0.05]], { flow: [] }); },
      drape() { braid([[0.3, 0.95], [0.44, 1.3], [0.38, 1.85], [0.4, 2.4 * LEN]], 0.15, 0.085); },
      front() { cap({ low: 0.5, hairline: [[0.34, 0.3], [0.2, 0.14], [0.0, 0.1], [-0.2, 0.18], [-0.32, 0.3]], tips: [[-0.3, 0.26, -0.37, 0.42, 0.06]] }); acc(); }, noacc: true },
    twinbraids: { back() { mass([[-0.36, 0.3], [-0.44, 0.7], [-0.3, 1.1], [0.3, 1.1], [0.44, 0.7], [0.36, 0.3], [0, 0.05]], { flow: [] }); },
      drape() { for (const s of [-1, 1]) braid([[s * 0.42, 0.7], [s * 0.52, 1.2], [s * 0.5, 1.8], [s * 0.54, 2.35 * LEN]], 0.13, 0.08); },
      front() { cap({ low: 0.5, hairline: [[0.34, 0.26], [0.18, 0.2], [0.04, 0.1], [0, 0.08], [-0.04, 0.1], [-0.18, 0.2], [-0.34, 0.26]], flow: [[[0.04, 0.1], [0.2, -0.06], [0.36, 0.1]], [[-0.04, 0.1], [-0.2, -0.06], [-0.36, 0.1]]] }); acc(); }, noacc: true },
    crownbraid: { back() { mass([[-0.38, 0.2], [-0.44, 0.6], [-0.3, 1.0], [0.3, 1.0], [0.44, 0.6], [0.38, 0.2], [0, 0.0]], { flow: [] }); },
      front() { cap({ top: -0.08, low: 0.44, hairline: [[0.34, 0.3], [0.2, 0.2], [0.0, 0.18], [-0.2, 0.2], [-0.34, 0.3]] }); braid([[-0.42, 0.5], [-0.38, 0.14], [-0.2, -0.04], [0.0, -0.1], [0.2, -0.04], [0.38, 0.14], [0.42, 0.5]], 0.075, 0.075, { tie: false }); acc(); }, noacc: true },
    braidpony: { back() { braid([[0.14, -0.1], [0.4, 0.05], [0.52, 0.6], [0.46, 1.3], [0.4, 1.95 * LEN]], 0.16, 0.09); },
      front() { cap({ top: -0.12, hairline: [[0.34, 0.24], [0.2, 0.1], [0.0, 0.08], [-0.2, 0.1], [-0.34, 0.24]] }); tieBand(0.2, -0.1, 0.08, 0.6); acc(); }, noacc: true },
    cornrows: { front() { mass([[-0.4, 0.4], [-0.42, 0.2], [-0.3, -0.04], [0, -0.08], [0.3, -0.04], [0.42, 0.2], [0.4, 0.4], [0.33, 0.26], [0.18, 0.18], [0, 0.2], [-0.18, 0.18], [-0.33, 0.26]], { flow: [], shadeA: 0.15 });
      for (let i = 0; i < 7; i++) { const x = lerp(-0.3, 0.3, i / 6), c = i === 3; const p = [[x * 0.9, 0.2], [x * 0.95, 0.05], [x * 1.0, -0.04]]; braid(p, 0.05, 0.045, { tie: false }); } } },
    dreads: { fem: false, back() { for (let i = 0; i < 9; i++) { const x = lerp(-0.46, 0.46, i / 8), len = 1.3 + 0.7 * rr(i, seed) * LEN; this.rope(x * 0.95, 0.3, x * 1.1 + (rr(i, 4) - 0.5) * 0.06, len, 0.075); } },
      drape() { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) this.rope(s * (0.36 + i * 0.07), 0.4 + i * 0.05, s * (0.42 + i * 0.1), 1.5 + 0.35 * i * LEN, 0.07); },
      rope(x0, k0, x1, k1, w) { const pts = cr(pl([[x0, k0], [(x0 + x1) / 2 + 0.03, (k0 + k1) / 2], [x1, k1]]), false, 6); part(ribbon(pts, pts.map(() => w * hh), 'round', 'round'), col, { shadeA: 0.22, w: ow * 0.9, detail: () => { for (let i = 3; i < pts.length - 2; i += 3) stroke([[pts[i][0] - w * hh, pts[i][1] - 1 * u], [pts[i][0] + w * hh, pts[i][1] + 1.5 * u]], 1 * u, lo, 0.5); } }); },
      front() { const bumps = []; for (let i = 0; i <= 12; i++) { const a = Math.PI + (i / 12) * Math.PI; bumps.push([Math.cos(a) * 0.46, 0.14 + Math.sin(a) * 0.32 - (i % 2 ? 0.03 : 0)]); } mass([[-0.4, 0.44], ...bumps, [0.4, 0.44], [0.33, 0.3], [0.2, 0.18], [0, 0.2], [-0.2, 0.18], [-0.33, 0.3]], { flow: rows([-0.3, -0.04], [0.3, -0.04], [-0.34, 0.26], [0.34, 0.26], NF(7), 0.03), seg: 3 }); this.rope(-0.2, 0.18, -0.24, 0.5, 0.05); this.rope(0.2, 0.18, 0.24, 0.46, 0.05); } },
    // ================================================================ older
    balding: { front() { // hair only round the sides; the dome is skin
      for (const sd of [-1, 1]) mass([[sd * 0.37, 0.56], [sd * 0.46, 0.44], [sd * 0.47, 0.28], [sd * 0.42, 0.16], [sd * 0.34, 0.2], [sd * 0.34, 0.34], [sd * 0.33, 0.5]], { flow: [[[sd * 0.4, 0.28], [sd * 0.42, 0.44]]], seg: 6 });
      stroke(cr(pl([[-0.3, 0.02], [-0.1, -0.1], [0.12, -0.1], [0.3, 0.02]]), false, 6), 1.2 * u, mix(col, '#000000', 0.0), 0.0);
      stroke(cr(pl([[-0.22, -0.02], [-0.06, -0.08], [0.1, -0.08]]), false, 6), 2 * u, '#fff', 0.2);
    } },
    combover: { front() { S.balding.front();
      for (let i = 0; i < 5; i++) { const y = 0.06 + i * 0.04; stroke(cr(pl([[-0.34, 0.12 - i * 0.015], [-0.12, y - 0.04], [0.14, y - 0.07 + 0.03 * i], [0.3, y + 0.04]]), false, 6), 1.6 * u, col, 1); stroke(cr(pl([[-0.34, 0.12 - i * 0.015], [-0.12, y - 0.04], [0.14, y - 0.07 + 0.03 * i], [0.3, y + 0.04]]), false, 6), 0.8 * u, INK, 0.5); } } },
    wispy: { front() { // thin hair: sparse lines, no fill
      for (const s of [-1, 1]) { mass([[s * 0.4, 0.5], [s * 0.44, 0.28], [s * 0.38, 0.1], [s * 0.3, 0.16], [s * 0.33, 0.34], [s * 0.35, 0.52]], { flow: [] }); }
      for (let i = 0; i < NF(7); i++) { const x = lerp(-0.26, 0.26, i / (NF(7) - 1)), k = 0.0 + 0.02 * Math.sin(i * 2); stroke(cr(pl([[x, 0.12], [x * 1.1 + 0.04, k], [x * 1.2 + 0.08 * (rr(i, 3) - 0.5), k - 0.07]]), false, 6), 1.5 * u, col, 1); stroke(cr(pl([[x, 0.12], [x * 1.1 + 0.04, k], [x * 1.2 + 0.08 * (rr(i, 3) - 0.5), k - 0.07]]), false, 6), 0.7 * u, INK, 0.45); } } },
  };
  S.bun.fem = true;
  return {
    has: (s) => !!S[s],
    layer(style, which) { const st = S[style]; if (!st || !st[which]) return false; st[which].call(st); if (which === 'front') { if (!st.noacc) acc(); if (streak) { lock([0.1, 0.08], [0.18, 0.36], 0.045, 0.02, streak); lock([-0.14, 0.1], [-0.24, 0.32], 0.04, -0.02, streak); } } return true; },
    acc, braid,
  };
}

/** the back of the head (back views): hair-coloured cranium with a whorl, plus the style's root/tie. g is already scaled to design units. */
export function backOfHead(g, { cx, Y, hh, o, col, INK, ow, lod = 0, shade, mix, skin, view = 180, pdir = 1 }) {
  if (o.hairStyle === 'sack') return;   // v0.17: the sack (drawn in lanky.js) is the whole back of the head
  const u = hh / 118, st = o.hairStyle || 'short', bald = st === 'bald' || st === 'balding' || st === 'combover';
  const hat = st === 'beanie' || st === 'cap' || st === 'sack', fill = hat ? (o.hatCol || col) : bald ? skin : col;
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.fillStyle = fill; g.strokeStyle = INK; g.lineWidth = ow;
  g.beginPath(); g.ellipse(cx, Y(0.56), 0.41 * hh, 0.6 * hh, 0, 0, 7); g.fill(); g.stroke();
  if (st === 'afro') { g.beginPath(); g.ellipse(cx, Y(0.2), 0.58 * hh, 0.56 * hh, 0, 0, 7); g.fill(); g.stroke(); }
  g.save(); g.beginPath(); g.ellipse(cx, Y(0.56), 0.41 * hh, 0.6 * hh, 0, 0, 7); g.clip();
  g.fillStyle = 'rgba(24,10,40,0.16)'; g.fillRect(cx + 0.18 * hh, Y(-0.1), 0.3 * hh, 1.4 * hh);                   // cel-shade band on the far side
  if (!hat && !bald) { g.strokeStyle = lum(col) < 0.22 ? mix(col, '#ffffff', 0.2) : shade(col, 0.6); g.globalAlpha = 0.55; g.lineWidth = 1.1 * u;
    const n = [7, 10, 15][lod]; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + 0.4; g.beginPath(); g.moveTo(cx + Math.cos(a) * 0.04 * hh, Y(0.08 + Math.sin(a) * 0.04)); g.quadraticCurveTo(cx + Math.cos(a + 0.7) * 0.22 * hh, Y(0.08 + Math.sin(a + 0.7) * 0.3), cx + Math.cos(a) * 0.4 * hh, Y(0.08 + Math.sin(a) * 0.62)); g.stroke(); } }   // whorl at the crown
  g.restore(); g.restore();
  // v0.17.2: tied-up hair seen from behind. The knot sits on the back of the skull, so it slides toward the side AWAY from where she faces as the camera comes round (x = -dir * sin(view) * 0.5 hh) and is centred at 180.
  if (!hat && !bald && ['ponytail', 'bun', 'lowbun', 'highbun'].includes(st)) {
    const bx = cx - pdir * Math.sin(view * Math.PI / 180) * 0.5 * hh, tie = o.hairTie ?? '#b8444a', dk = lum(col) < 0.22 ? mix(col, '#ffffff', 0.2) : shade(col, 0.6), LEN = o.hairLen ?? 1;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = ow;
    if (st === 'ponytail' || st === 'bun') {   // tail hangs from the crown down the middle of the back
      const y0 = Y(0.0), y1 = Y(1.95 * LEN);
      g.beginPath(); g.moveTo(bx - 0.09 * hh, y0); g.bezierCurveTo(bx - 0.2 * hh, Y(0.8), bx - 0.17 * hh, Y(1.5), bx - 0.04 * hh, y1); g.lineTo(bx + 0.06 * hh, Y(1.9 * LEN)); g.bezierCurveTo(bx + 0.18 * hh, Y(1.5), bx + 0.2 * hh, Y(0.8), bx + 0.09 * hh, y0); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = dk; g.globalAlpha = 0.55; g.lineWidth = 1.1 * u; for (const t of [-0.07, 0, 0.07]) { g.beginPath(); g.moveTo(bx + t * hh, Y(0.1)); g.quadraticCurveTo(bx + t * 1.6 * hh, Y(1.0), bx + t * 0.5 * hh, Y(1.8 * LEN)); g.stroke(); } g.globalAlpha = 1;
      g.fillStyle = tie; g.strokeStyle = INK; g.lineWidth = ow * 0.8; g.fillRect(bx - 0.11 * hh, Y(0.04), 0.22 * hh, 0.05 * hh); g.strokeRect(bx - 0.11 * hh, Y(0.04), 0.22 * hh, 0.05 * hh);
    } else {                                    // bun: a ball on the back of the head (high for highbun, low at the nape for lowbun)
      const by = st === 'highbun' ? Y(-0.1) : Y(0.95), r = st === 'highbun' ? 0.2 * hh : 0.22 * hh;
      g.beginPath(); g.ellipse(bx, by, r, r * 0.92, 0, 0, 7); g.fill(); g.stroke();
      g.save(); g.beginPath(); g.ellipse(bx, by, r, r * 0.92, 0, 0, 7); g.clip(); g.fillStyle = 'rgba(24,10,40,0.16)'; g.fillRect(bx + 0.05 * hh, by - r, r, 2 * r); g.restore();
      g.strokeStyle = dk; g.globalAlpha = 0.6; g.lineWidth = 1.2 * u; g.beginPath(); g.arc(bx, by, r * 0.62, 0.4, 4.6); g.stroke(); g.beginPath(); g.arc(bx, by, r * 0.3, 2.4, 6.2); g.stroke(); g.globalAlpha = 1;
      g.strokeStyle = tie; g.lineWidth = 3 * u; g.beginPath(); g.ellipse(bx, by + r * 0.82, r * 0.55, r * 0.14, 0, 0.1, Math.PI - 0.1); g.stroke();
    }
    if (o.hairStreak) { g.strokeStyle = o.hairStreak; g.lineWidth = 2.2 * u; g.globalAlpha = 0.85; for (const t of [-0.2, 0.05, 0.22]) { g.beginPath(); g.moveTo(cx + t * hh, Y(0.04)); g.quadraticCurveTo(cx + t * 1.3 * hh, Y(0.4), cx + t * 1.1 * hh, Y(0.8)); g.stroke(); } g.globalAlpha = 1; }
    g.restore();
  }
}
