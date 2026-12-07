// beast3d.js (v0.12): the drawing engine for ANY monster. Flat 2D look (flat colour, one hard cel-shade side, ink outline) built from 3D primitives that are
// projected for the camera angle, so every monster turns properly (front, 3/4, side, back) whatever its body plan.
// Primitives: ell (ellipsoid), tube (tapered curve: limbs, tentacles, tails, horns), spike (cone: claws, teeth, thorns), poly (3D flat shape: wings, fins, rags).
// Surface decals (eyes, mouths, spots, scales, stripes, suckers, veins, sores...) live in the tangent plane of the surface, so they foreshorten like real marks.
// Everything is a pure function of (spec, view angle, time t): repeatable renders. Plans that build the primitives are in beastplans.js.
import { INK } from './toonbase.js';

export const TAU = Math.PI * 2;
export const rng = (seed) => { let a = (Math.floor(seed * 1000) >>> 0) || 1; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ---------- vector + colour helpers ----------
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const vlen = (a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a) => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hexRgb = (c) => { c = String(c || '#808080').replace('#', ''); if (c.length === 3) c = c.split('').map((x) => x + x).join(''); return [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) || 0); };
export const mix = (a, b, t) => { const A = hexRgb(a), B = hexRgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const lighten = (c, t) => mix(c, '#ffffff', t);
export const darken = (c, t) => mix(c, '#1a0c24', t);
export const rgba = (c, a) => { const [r, g, b] = hexRgb(c); return `rgba(${r},${g},${b},${a})`; };
const SHADE = 'rgba(24,10,40,';
const rotM = (px, py, pz) => {   // R = Ry * Rx * Rz  (pitch about x, yaw about y, roll about z); returns 3 rows
  const cx = Math.cos(px), sx = Math.sin(px), cy = Math.cos(py), sy = Math.sin(py), cz = Math.cos(pz), sz = Math.sin(pz);
  const Rx = [[1, 0, 0], [0, cx, -sx], [0, sx, cx]], Ry = [[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], Rz = [[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]];
  const m = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
  return m(m(Ry, Rx), Rz);
};
const mv = (R, v) => [R[0][0] * v[0] + R[0][1] * v[1] + R[0][2] * v[2], R[1][0] * v[0] + R[1][1] * v[1] + R[1][2] * v[2], R[2][0] * v[0] + R[2][1] * v[1] + R[2][2] * v[2]];

/** points of a smooth Catmull-Rom curve through pts (3D), n samples per span */
export function smoothPts(pts, n = 4) {
  if (pts.length < 3) return pts;
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1, 2].map((a) => 0.5 * ((2 * p1[a]) + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t3))); }
  }
  out.push(pts[pts.length - 1]); return out;
}

// ---------- the scene ----------
export class Scene {
  /** g: 2d context in the 600x1000 card space. view: 0|45|90|135|180 degrees. K: card units per metre. */
  constructor(g, view, K, seed = 1, t = 0, style = {}) {
    this.g = g; this.K = K; this.t = t; this.seed = seed; this.items = []; this.style = style;
    const a = (view * Math.PI) / 180; this.ca = Math.cos(a); this.sa = Math.sin(a); this.view = view;
    this.ink = style.ink ?? 7; this.n = 0; this.bb = { maxY: 0, minY: 0, R: 0 };
  }
  /** world point -> [canvasX, canvasY, depth(towards camera)] */
  P(p) { return [300 + (p[0] * this.ca + p[2] * this.sa) * this.K, 975 - p[1] * this.K, p[2] * this.ca - p[0] * this.sa]; }
  /** world direction -> view space [x, y, depth] */
  V(v) { return [v[0] * this.ca + v[2] * this.sa, v[1], v[2] * this.ca - v[0] * this.sa]; }
  bound(p, r = 0) { const b = this.bb; b.maxY = Math.max(b.maxY, p[1] + r); b.minY = Math.min(b.minY, p[1] - r); b.R = Math.max(b.R, Math.hypot(p[0], p[2]) + r); }
  rnd(k = 0) { return rng(this.seed * 131 + (this.n++) * 17.13 + k); }
  push(d, draw, bias = 0) { this.items.push({ d: d + bias, draw }); }
  flush() { this.items.sort((a, b) => a.d - b.d); for (const it of this.items) it.draw(this.g); this.items = []; }

  // ---- ellipsoid -------------------------------------------------------------------------------------------------------------------------------------
  /** o: col, shade (alpha 0..0.5), rot [pitch,yaw,roll], bias, ink (line width), fuzz (0..1 tufts), tex (fn(e) adds decals), lw */
  ell(c, r, o = {}) {
    const S = this, g = this.g, K = this.K, R = rotM(...(o.rot || [0, 0, 0]));
    const e = { c, r, R, o, decals: [], lines: [], bands: [], S }; S.bound(c, Math.max(r[0], r[1], r[2]));
    const Vx = [S.ca, 0, S.sa], Vy = [0, 1, 0];
    const Ar = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (R[i][j]) * r[j]));               // R * diag(r): columns scaled
    const proj = (V) => { const w = [0, 1, 2].map((j) => Ar[0][j] * V[0] + Ar[1][j] * V[1] + Ar[2][j] * V[2]); return w; };   // (R diag r)^T V
    const ax = proj(Vx), ay = proj(Vy), c11 = dot(ax, ax), c22 = dot(ay, ay), c12 = dot(ax, ay);
    const tr = (c11 + c22) / 2, df = Math.sqrt(((c11 - c22) / 2) ** 2 + c12 * c12), l1 = tr + df, l2 = Math.max(1e-6, tr - df);
    const th = 0.5 * Math.atan2(2 * c12, c11 - c22);
    const [X, Y, d] = S.P(c); e.X = X; e.Y = Y; e.d = d; e.rx = Math.sqrt(l1) * K; e.ry = Math.sqrt(l2) * K; e.th = -th;
    e.surf = (lon, lat) => {                                     // a point on the surface: position, normal, tangents (all world space)
      const cl = Math.cos(lat), sl = Math.sin(lat), s = [cl * Math.sin(lon), sl, cl * Math.cos(lon)];
      const p = add(c, mv(R, [s[0] * r[0], s[1] * r[1], s[2] * r[2]]));
      const n = norm(mv(R, [s[0] / r[0], s[1] / r[1], s[2] / r[2]]));
      let tR = norm(mv(R, [cl * Math.cos(lon) * r[0], 0, -cl * Math.sin(lon) * r[2]])); if (cl < 0.02) tR = norm(mv(R, [Math.cos(lon) * r[0], 0, -Math.sin(lon) * r[2]]));
      const tU = norm(cross(n, tR));
      return { p, n, tR, tU };
    };
    e.add = (lon, lat, fn, minNz = 0.04) => { const f = e.surf(lon, lat); const nz = dot(f.n, [-S.sa, 0, S.ca]); if (nz < minNz) return false; e.decals.push({ f, fn, nz }); return true; };
    /** a curve drawn ON the surface: ll = [[lon,lat],...]; o: w (px), col, alpha, close */
    e.curve = (ll, co = {}) => { const pts = ll.map(([lon, lat]) => { const f = e.surf(lon, lat), P = S.P(f.p); return [P[0], P[1], dot(f.n, [-S.sa, 0, S.ca])]; }); e.lines.push({ pts, o: co }); };
    /** a filled strip between two surface curves (same length): mouth interiors, patches */
    e.band = (up, lo, co = {}) => { const m = (ll) => ll.map(([lon, lat]) => { const f = e.surf(lon, lat), P = S.P(f.p); return [P[0], P[1], dot(f.n, [-S.sa, 0, S.ca])]; }); e.bands.push({ u: m(up), l: m(lo), o: co }); };
    // tufts (drawn first so the body covers their roots)
    const body = () => { g.beginPath(); g.ellipse(X, Y, e.rx, e.ry, e.th, 0, TAU); };
    S.push(d, () => {
      const col = o.col || '#707070';
      if (o.fuzz) { const rr = S.rnd(3); const n = Math.round(46 * o.fuzz); g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = (o.ink ?? S.ink) * 0.7; const ct = Math.cos(e.th), st = Math.sin(e.th);
        for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rr() * 0.3, len = (0.1 + rr() * 0.16) * Math.min(e.rx, e.ry) * 1.5, w = 0.075 + rr() * 0.05;
          const px = Math.cos(a) * e.rx, py = Math.sin(a) * e.ry, nx = Math.cos(a) / e.rx, ny = Math.sin(a) / e.ry, nl = Math.hypot(nx, ny), ox = nx / nl, oy = ny / nl;
          const bx = X + px * ct - py * st, by = Y + px * st + py * ct, dx = ox * ct - oy * st, dy = ox * st + oy * ct;
          g.beginPath(); g.moveTo(bx - dy * len * w * 2.2, by + dx * len * w * 2.2); g.quadraticCurveTo(bx + dx * len * 0.6 + dy * len * 0.1, by + dy * len * 0.6 - dx * len * 0.1, bx + dx * len, by + dy * len); g.lineTo(bx + dy * len * w * 2.2, by - dx * len * w * 2.2); g.closePath(); g.fill(); g.stroke(); } }
      body(); g.fillStyle = col; g.fill();
      g.save(); body(); g.clip();
      // cel shade: crescent on the lower right (light from the upper left of the screen)
      const sh = o.shade ?? 0.24;
      if (sh > 0) { g.beginPath(); g.rect(X - e.rx * 3, Y - e.ry * 3, e.rx * 6, e.ry * 6); g.ellipse(X - e.rx * 0.2, Y - e.ry * 0.17, e.rx * 0.97, e.ry * 0.97, e.th, 0, TAU, true); g.fillStyle = SHADE + sh + ')'; g.fill('evenodd'); }
      for (const b of e.bands) { g.fillStyle = b.o.col || '#2a0a14'; for (let i = 0; i < b.u.length - 1; i++) { const q = [b.u[i], b.u[i + 1], b.l[i + 1], b.l[i]]; if (q.some((p) => p[2] < 0.02)) continue; g.beginPath(); q.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); g.lineWidth = 1.2; g.strokeStyle = b.o.col || '#2a0a14'; g.stroke(); } }
      for (const l of e.lines) { g.beginPath(); for (let i = 0; i < l.pts.length - 1; i++) { const a = l.pts[i], b = l.pts[i + 1]; if (a[2] < 0.02 || b[2] < 0.02) continue; g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.lineWidth = l.o.w ?? 3; g.lineCap = 'round'; g.strokeStyle = l.o.alpha !== undefined ? rgba(l.o.col || INK, l.o.alpha) : (l.o.col || INK); g.stroke(); }
      for (const dc of e.decals) { g.save(); const f = dc.f, P = S.P(f.p), tr_ = S.V(f.tR), tu = S.V(f.tU); g.transform(tr_[0] * K, -tr_[1] * K, tu[0] * K, -tu[1] * K, P[0], P[1]); dc.fn(g, K, dc.nz); g.restore(); }
      if (o.gloss) { g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(X - e.rx * 0.38, Y - e.ry * 0.42, e.rx * 0.16, e.ry * 0.09, -0.7 + e.th * 0.3, 0, TAU); g.fill(); }
      g.restore();
      body(); g.lineWidth = o.ink ?? S.ink; g.strokeStyle = INK; g.stroke();
    }, o.bias || 0);
    if (o.tex) o.tex(e);
    return e;
  }

  // ---- tube: tapered curve through 3D points -------------------------------------------------------------------------------------------------------
  /** pts: [[x,y,z],...]; radii: number | [r0,r1] | array per point. o: col, shade, pat ('suckers'|'rings'|'stripes'|'spots'|'veins'|'gloss'), pc (pattern colour), face (3D unit: sucker side), twist, bias, ink, flat (flat end) */
  tube(pts, radii, o = {}) {
    const S = this, K = this.K, n = pts.length;
    const rs = pts.map((_, i) => (Array.isArray(radii) ? (radii.length === n ? radii[i] : radii[0] + (radii[1] - radii[0]) * (i / Math.max(1, n - 1))) : radii));
    const sp = pts.map((p) => S.P(p));
    let d = 0; for (const q of sp) d += q[2]; d /= n;
    const t = { pts, rs, sp, o }; pts.forEach((p, i) => S.bound(p, rs[i]));
    S.push(d, (g) => {
      const col = o.col || '#707070', ink = o.ink ?? S.ink;
      g.lineCap = 'round'; g.lineJoin = 'round';
      const seg = (i, w, strokeStyle, dx = 0, dy = 0) => { g.beginPath(); g.moveTo(sp[i][0] + dx, sp[i][1] + dy); g.lineTo(sp[i + 1][0] + dx, sp[i + 1][1] + dy); g.lineWidth = w; g.strokeStyle = strokeStyle; g.stroke(); };
      const W = (i) => Math.max(1.6, (rs[i] + rs[i + 1]) * K);
      for (let i = 0; i < n - 1; i++) seg(i, W(i) + ink * 2, INK);
      for (let i = 0; i < n - 1; i++) seg(i, W(i), col);
      // cel shade strip on the lower-right edge, thin highlight on the upper-left
      const sh = o.shade ?? 0.24;
      for (let i = 0; i < n - 1; i++) {
        const dx = sp[i + 1][0] - sp[i][0], dy = sp[i + 1][1] - sp[i][1], l = Math.hypot(dx, dy) || 1; let nx = -dy / l, ny = dx / l; if (nx + ny * 0.6 < 0) { nx = -nx; ny = -ny; }
        const w = W(i);
        if (sh > 0) seg(i, w * 0.42, SHADE + sh + ')', nx * w * 0.3, ny * w * 0.3);
        if (o.gloss !== false) seg(i, w * 0.1, 'rgba(255,255,255,0.2)', -nx * w * 0.3, -ny * w * 0.3);
      }
      S.tubePattern(g, t, o);
      if (o.flat) { /* nothing */ }
    }, o.bias || 0);
    return t;
  }
  tubePattern(g, t, o) {
    const S = this, K = this.K, { pts, rs, sp } = t, n = pts.length, pat = o.pat, pc = o.pc || '#2a1830';
    if (!pat || pat === 'none') return;
    const rr = S.rnd(5);
    if (pat === 'rings' || pat === 'stripes' || pat === 'bands') {
      const every = pat === 'rings' ? 2 : 3;
      for (let i = 1; i < n - 1; i += every) { const dx = sp[i + 1][0] - sp[i - 1][0], dy = sp[i + 1][1] - sp[i - 1][1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, w = rs[i] * K * 0.94;
        g.beginPath(); g.moveTo(sp[i][0] - nx * w, sp[i][1] - ny * w); g.quadraticCurveTo(sp[i][0] + dx / l * w * 0.35, sp[i][1] + dy / l * w * 0.35, sp[i][0] + nx * w, sp[i][1] + ny * w); g.lineWidth = pat === 'rings' ? 3 : Math.max(3, w * 0.55); g.strokeStyle = pat === 'rings' ? rgba(pc, 0.6) : rgba(pc, 0.4); g.stroke(); }
    } else if (pat === 'spots') {
      for (let i = 1; i < n - 1; i++) { if (rr() < 0.5) continue; const w = rs[i] * K, dx = sp[i + 1][0] - sp[i - 1][0], dy = sp[i + 1][1] - sp[i - 1][1], l = Math.hypot(dx, dy) || 1, off = (rr() - 0.5) * w * 1.1;
        g.fillStyle = rgba(pc, 0.5); g.beginPath(); g.ellipse(sp[i][0] - dy / l * off, sp[i][1] + dx / l * off, w * 0.26, w * 0.2, 0, 0, TAU); g.fill(); }
    } else if (pat === 'veins') {
      g.lineWidth = 2.2; g.strokeStyle = rgba(pc, 0.55); for (let k = -1; k <= 1; k += 2) { g.beginPath(); for (let i = 0; i < n; i++) { const dx = sp[Math.min(n - 1, i + 1)][0] - sp[Math.max(0, i - 1)][0], dy = sp[Math.min(n - 1, i + 1)][1] - sp[Math.max(0, i - 1)][1], l = Math.hypot(dx, dy) || 1, w = rs[i] * K * 0.4 * (1 + Math.sin(i * 1.3 + k) * 0.5); const x = sp[i][0] - dy / l * w * k, y = sp[i][1] + dx / l * w * k; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    } else if (pat === 'gloss') {
      for (let i = 2; i < n - 1; i += 4) { const w = rs[i] * K; g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(sp[i][0] - w * 0.25, sp[i][1] - w * 0.1, w * 0.12, w * 0.3, 0.4, 0, TAU); g.fill(); }
    } else if (pat === 'suckers') {
      // suckers sit on one side of the tube; the side turns along its length (twist), so some are always visible
      const face = norm(o.face || [0, 0.4, 1]), tw = o.twist ?? 2.2, ph = o.phase ?? 0, ring = o.ringCol || '#e8c8c0', hole = o.holeCol || '#3a1a2c';
      let acc = 0;
      for (let i = 1; i < n - 1; i++) {
        const tg = norm(sub(pts[i + 1], pts[i - 1])); acc += vlen(sub(pts[i], pts[i - 1])); const r = rs[i];
        if (acc < r * 2.6) continue; acc = 0;
        let f1 = sub(face, mul(tg, dot(face, tg))); if (vlen(f1) < 0.2) f1 = sub([0, 1, 0.3], mul(tg, dot([0, 1, 0.3], tg))); f1 = norm(f1);
        const f2 = norm(cross(tg, f1)), a = (i / (n - 1)) * tw + ph, nrm = norm(add(mul(f1, Math.cos(a)), mul(f2, Math.sin(a))));
        const nv = S.V(nrm); if (nv[2] < 0.08) continue;
        const p3 = add(pts[i], mul(nrm, r * 0.92)), P = S.P(p3), tv = S.V(tg), uv = S.V(cross(nrm, tg));
        g.save(); g.transform(tv[0] * K, -tv[1] * K, uv[0] * K, -uv[1] * K, P[0], P[1]);
        g.fillStyle = ring; g.beginPath(); g.arc(0, 0, r * 0.5, 0, TAU); g.fill(); g.lineWidth = 2.6 / K; g.strokeStyle = INK; g.stroke();
        g.fillStyle = hole; g.beginPath(); g.arc(0, 0, r * 0.25, 0, TAU); g.fill();
        g.restore();
      }
    } else if (pat === 'ridges') {
      for (let i = 1; i < n - 1; i += 2) { const dx = sp[i + 1][0] - sp[i - 1][0], dy = sp[i + 1][1] - sp[i - 1][1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, w = rs[i] * K;
        g.beginPath(); g.moveTo(sp[i][0] + nx * w * 0.4, sp[i][1] + ny * w * 0.4); g.lineTo(sp[i][0] + nx * w * 0.95, sp[i][1] + ny * w * 0.95); g.lineWidth = 3.5; g.strokeStyle = rgba(pc, 0.7); g.stroke(); }
    }
  }

  // ---- spike: cone/horn/claw/tooth ---------------------------------------------------------------------------------------------------------------------
  /** base, tip: 3D. r: base radius (m). o: col, bend (3D offset of the middle), ink, shade, bias */
  spike(base, tip, r, o = {}) {
    this.bound(base, r); this.bound(tip, 0);
    const S = this, K = this.K, bp = S.P(base), tp = S.P(tip), mid = o.bend ? add(lerp(base, tip, 0.5), o.bend) : lerp(base, tip, 0.5), mp = S.P(mid);
    S.push((bp[2] + tp[2]) / 2, (g) => {
      const N = 8, L = [], Rr = []; let tx = 0, ty = 0;
      for (let i = 0; i <= N; i++) { const s = i / N, a = (1 - s) * (1 - s), b = 2 * s * (1 - s), c = s * s; L.push([bp[0] * a + mp[0] * b + tp[0] * c, bp[1] * a + mp[1] * b + tp[1] * c]); Rr.push(r * K * Math.pow(1 - s, 0.85) * (o.round ? 1 : 1)); }
      const left = [], right = [];
      for (let i = 0; i <= N; i++) { const p = L[Math.max(0, i - 1)], q = L[Math.min(N, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; left.push([L[i][0] + nx * Rr[i], L[i][1] + ny * Rr[i]]); right.push([L[i][0] - nx * Rr[i], L[i][1] - ny * Rr[i]]); }
      const path = () => { g.beginPath(); g.moveTo(left[0][0], left[0][1]); for (const p of left) g.lineTo(p[0], p[1]); for (let i = N; i >= 0; i--) g.lineTo(right[i][0], right[i][1]); g.closePath(); };
      path(); g.fillStyle = o.col || '#d8cfb0'; g.fill();
      if (r * K > 3) { g.save(); path(); g.clip(); g.fillStyle = SHADE + (o.shade ?? 0.25) + ')'; const dx = tp[0] - bp[0], dy = tp[1] - bp[1], l = Math.hypot(dx, dy) || 1; let nx = -dy / l, ny = dx / l; if (nx + ny * 0.6 < 0) { nx = -nx; ny = -ny; }
        g.beginPath(); g.moveTo(bp[0], bp[1]); g.lineTo(tp[0], tp[1]); g.lineTo(tp[0] + nx * r * K * 2, tp[1] + ny * r * K * 2); g.lineTo(bp[0] + nx * r * K * 2, bp[1] + ny * r * K * 2); g.fill(); g.restore(); }
      path(); g.lineWidth = o.ink ?? Math.max(2.5, S.ink * 0.7); g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke();
    }, o.bias || 0);
  }

  // ---- poly: flat 3D shape (wing, fin, rag, flap) ------------------------------------------------------------------------------------------------------
  /** pts: 3D outline (closed). o: col, alpha, veins [[3D pts]...], vc, bias, smooth (curve through the outline) */
  poly(pts, o = {}) {
    const S = this; pts.forEach((p) => S.bound(p, 0)); const sp = pts.map((p) => S.P(p)); let d = 0; for (const q of sp) d += q[2]; d /= pts.length;
    S.push(d, (g) => {
      const path = () => { g.beginPath(); if (o.smooth) { const n = sp.length; g.moveTo((sp[0][0] + sp[n - 1][0]) / 2, (sp[0][1] + sp[n - 1][1]) / 2); for (let i = 0; i < n; i++) { const p = sp[i], q = sp[(i + 1) % n]; g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } } else { sp.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); } g.closePath(); };
      g.globalAlpha = o.alpha ?? 1; path(); g.fillStyle = o.col || '#604050'; g.fill(); g.globalAlpha = 1;
      g.save(); path(); g.clip();
      if (o.shade !== 0) { const xs = sp.map((p) => p[0]), ys = sp.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y1 = Math.max(...ys), y0 = Math.min(...ys); g.fillStyle = SHADE + (o.shade ?? 0.2) + ')'; g.beginPath(); g.moveTo(x0 + (x1 - x0) * 0.55, y0); g.lineTo(x1 + 5, y0); g.lineTo(x1 + 5, y1 + 5); g.lineTo(x0 + (x1 - x0) * 0.3, y1 + 5); g.closePath(); g.fill(); }
      if (o.veins) for (const v of o.veins) { g.beginPath(); v.forEach((p, i) => { const q = S.P(p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.lineWidth = o.vw ?? 3; g.strokeStyle = rgba(o.vc || '#200c20', 0.6); g.stroke(); }
      g.restore();
      path(); g.lineWidth = o.ink ?? Math.max(3, S.ink * 0.8); g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke();
    }, o.bias || 0);
  }

  /** a decal that is not attached to an ellipsoid: drawn in the tangent plane of point p (normal n). fn(g, K) draws in metres */
  mark(p, n, up, fn, o = {}) {
    const S = this, K = this.K, nv = S.V(n); if (nv[2] < (o.minNz ?? 0.06)) return false;
    const tR = norm(cross(up, n)), tU = norm(cross(n, tR)), P = S.P(p), a = S.V(tR), b = S.V(tU);
    S.push(P[2], (g) => { g.save(); g.transform(a[0] * K, -a[1] * K, b[0] * K, -b[1] * K, P[0], P[1]); fn(g, K, nv[2]); g.restore(); }, o.bias ?? 0.02);
    return true;
  }
  /** a free-standing screen-space shape (always faces the camera): fn(g, x, y, K) */
  sprite(p, fn, o = {}) { const P = this.P(p); this.push(P[2], (g) => fn(g, P[0], P[1], this.K), o.bias || 0); }
}

// ---------- decal art (all in metres, tangent plane: +x right, +y up) ----------
export function eyeArt(g, K, e) {   // e: {r, col, pupil, glow, lid, rim}
  const r = e.r, lw = 3.6 / K;
  if (e.glow) { g.fillStyle = rgba(e.col, 0.28); g.beginPath(); g.arc(0, 0, r * 1.45, 0, TAU); g.fill(); }
  g.beginPath(); g.ellipse(0, 0, r, r * (e.squash ?? 1), 0, 0, TAU); g.fillStyle = e.col; g.fill();
  if (e.glow) { g.fillStyle = lighten(e.col, 0.55); g.beginPath(); g.ellipse(0, 0, r * 0.62, r * 0.62 * (e.squash ?? 1), 0, 0, TAU); g.fill(); }
  g.lineWidth = lw; g.strokeStyle = INK; g.beginPath(); g.ellipse(0, 0, r, r * (e.squash ?? 1), 0, 0, TAU); g.stroke();
  const pc = e.pc || '#0c0810';
  g.fillStyle = pc;
  switch (e.pupil) {
    case 'none': break;
    case 'round': g.beginPath(); g.arc(0, 0, r * 0.46, 0, TAU); g.fill(); break;
    case 'dot': g.beginPath(); g.arc(0, 0, r * 0.22, 0, TAU); g.fill(); break;
    case 'hslit': g.beginPath(); g.ellipse(0, 0, r * 0.85, r * 0.16, 0, 0, TAU); g.fill(); break;    // goat / octopus bar
    case 'void': g.beginPath(); g.arc(0, 0, r * 0.8, 0, TAU); g.fill(); break;
    case 'cross': g.fillRect(-r * 0.12, -r * 0.8, r * 0.24, r * 1.6); g.fillRect(-r * 0.8, -r * 0.12, r * 1.6, r * 0.24); break;
    default: g.beginPath(); g.ellipse(0, 0, r * 0.2, r * 0.85, 0, 0, TAU); g.fill();               // 'slit'
  }
  if (e.pupil !== 'none' && e.pupil !== 'void') { g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(-r * 0.3, -r * 0.34, r * 0.13, 0, TAU); g.fill(); }
  if (e.lid) { g.save(); g.beginPath(); g.ellipse(0, 0, r, r * (e.squash ?? 1), 0, 0, TAU); g.clip(); g.fillStyle = e.lidCol || '#2a1a24'; g.beginPath(); const s = e.lidSlope ?? 0.5; g.moveTo(-r * 1.2, r * (0.9 - e.lid * 1.7) - s * r); g.lineTo(r * 1.2, r * (0.9 - e.lid * 1.7) + s * r); g.lineTo(r * 1.2, r * 1.3); g.lineTo(-r * 1.2, r * 1.3); g.closePath(); g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.beginPath(); g.moveTo(-r * 1.2, r * (0.9 - e.lid * 1.7) - s * r); g.lineTo(r * 1.2, r * (0.9 - e.lid * 1.7) + s * r); g.stroke(); g.restore(); }
}
