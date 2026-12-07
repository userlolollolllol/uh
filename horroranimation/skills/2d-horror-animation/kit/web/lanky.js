// lanky.js: the "lanky" 2D person. Small head (7+ heads tall), long thin limbs, thin ink line, flat colour with one
// cel-shade side, real clothes (plaid, tank, cardigan, jeans, skirt...) and small-feature faces.
// Plugs into cast.js drawChar with the same hooks as the old bean body (armL/armR poses, holdL/holdR props, onFace, canvas.hands).
// Everything is measured in HEAD UNITS (hh = head height = 118 px of the 600x1000 card). k = head units from the crown down.
import { INK, SKIN, mix, shade } from './toonbase.js';
import { makeHair, isFem } from './hair.js';
import { makeCreature, isCreature } from './creature.js';

const lerp = (a, b, t) => a + (b - a) * t;
const hyp = Math.hypot;

// ---------- geometry helpers ----------
/** Catmull-Rom through points. pts may carry a 3rd value 1 = sharp corner. */
function cr(pts, closed = true, seg = 5) {
  const src = [];
  for (const q of pts) { src.push([q[0], q[1]]); if (q[2] === 1) { src.push([q[0], q[1]]); src.push([q[0], q[1]]); } }
  const n = src.length, out = [], P = (i) => (closed ? src[(i + n) % n] : src[Math.max(0, Math.min(n - 1, i))]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    if (p1[0] === p2[0] && p1[1] === p2[1]) { out.push(p1); continue; }
    for (let k = 0; k < seg; k++) {
      const t = k / seg, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  if (!closed) out.push(src[n - 1]);
  return out;
}
/** right-half outline (x >= 0, top to bottom) -> full closed outline around centre cx; k->y via Y */
const sym = (half, cx, X, Yf) => {
  const R = half.map(([a, k, c]) => [cx + a * X, Yf(k), c]);
  const L = half.filter(([a]) => a !== 0).reverse().map(([a, k, c]) => [cx - a * X, Yf(k), c]);
  return [...R, ...L];
};
const bbox = (pts) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0, y0, x1, y1]; };
/** a tapered ribbon along a path (widths per point). cap: 'round' | 'flat' at the start / end */
function ribbon(path, widths, capA = 'round', capB = 'round') {
  const n = path.length, L = [], R = [], nrm = [], dir = [];
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const l = hyp(dx, dy) || 1; dx /= l; dy /= l;
    dir.push([dx, dy]); nrm.push([-dy, dx]);
    const w = widths[i] / 2;
    L.push([path[i][0] + nrm[i][0] * w, path[i][1] + nrm[i][1] * w]); R.push([path[i][0] - nrm[i][0] * w, path[i][1] - nrm[i][1] * w]);
  }
  const out = [...L];
  if (capB === 'round') { const a = path[n - 1], w = widths[n - 1] / 2, d = dir[n - 1], m = nrm[n - 1]; for (let t = 1; t < 6; t++) { const th = (Math.PI * t) / 6; out.push([a[0] + m[0] * w * Math.cos(th) + d[0] * w * Math.sin(th), a[1] + m[1] * w * Math.cos(th) + d[1] * w * Math.sin(th)]); } }
  out.push(...R.reverse());
  if (capA === 'round') { const a = path[0], w = widths[0] / 2, d = dir[0], m = nrm[0]; for (let t = 1; t < 6; t++) { const th = (Math.PI * t) / 6; out.push([a[0] - m[0] * w * Math.cos(th) - d[0] * w * Math.sin(th), a[1] - m[1] * w * Math.cos(th) - d[1] * w * Math.sin(th)]); } }
  return out;
}

// ---------- frames (body proportions) ----------
const FR = {
  m: {
    head: [[0, 0], [0.22, 0.03], [0.36, 0.17], [0.385, 0.4], [0.375, 0.62], [0.32, 0.83], [0.18, 0.97], [0, 1.0]],
    torso: [[0.14, 1.27], [0.5, 1.33], [0.84, 1.43, 1], [0.92, 1.7], [0.76, 2.2], [0.64, 2.9], [0.67, 3.42, 1]],
    shoulder: 0.82, neck: 0.14, armTop: 0.24, armBot: 0.19, hipW: 0.62, legOut: 0.6,
  },
  // gaunt monster frame: narrow skull, thin torso, spindly limbs
  mo: {
    head: [[0, 0], [0.19, 0.03], [0.31, 0.17], [0.335, 0.4], [0.325, 0.62], [0.28, 0.83], [0.16, 0.97], [0, 1.0]],
    torso: [[0.1, 1.27], [0.34, 1.33], [0.56, 1.43, 1], [0.6, 1.7], [0.5, 2.2], [0.42, 2.9], [0.46, 3.42, 1]],
    shoulder: 0.56, neck: 0.085, armTop: 0.15, armBot: 0.115, hipW: 0.44, legOut: 0.4,
  },
  f: {
    head: [[0, 0], [0.21, 0.03], [0.35, 0.17], [0.37, 0.4], [0.345, 0.62], [0.275, 0.83], [0.15, 0.97], [0, 1.0]],
    torso: [[0.12, 1.27], [0.42, 1.34], [0.72, 1.44, 1], [0.8, 1.7], [0.64, 2.2], [0.52, 2.85], [0.62, 3.32, 1]],
    shoulder: 0.7, neck: 0.115, armTop: 0.2, armBot: 0.16, hipW: 0.58, legOut: 0.56,
  },
};

// ---------- v8.2: body builds + a custom torso per age + real side/3-4 view shapes ----------
// o.build: skinny | slim | average | stocky | fat | obese | muscular | pear    o.age: baby | toddler | child | preteen | teen | adult | elder
// frameFor() derives a whole body frame (head, torso outline, shoulders, neck, arms, hips, legs) from the base frame m/f/mo.
// v = sin(view angle): 0 front/back, 1 side. In a side view the torso gets its DEPTH, the arms hang at the middle, the legs overlap, feet point forward.
const AGE_P = {   // w torso width, sh shoulders, arm limb thickness, hip, leg, neck, headW head width; belly/chest add to the outline (head units); hunch lowers the shoulders
  baby: { w: 1.25, sh: 0.8, arm: 1.5, hip: 1.2, leg: 1.6, neck: 1.5, headW: 1.1, belly: 0.4 },
  toddler: { w: 1.2, sh: 0.8, arm: 1.4, hip: 1.15, leg: 1.4, neck: 1.35, headW: 1.07, belly: 0.3 },
  child: { w: 1.1, sh: 0.85, arm: 1.2, hip: 1.05, leg: 1.2, neck: 1.15, headW: 1.04, belly: 0.14 },
  preteen: { w: 0.98, sh: 0.85, arm: 1.0, hip: 0.95, leg: 1.0, neck: 1.0, headW: 1.0, belly: 0.03 },
  teen: { w: 0.86, sh: 0.9, arm: 0.88, hip: 0.84, leg: 0.84, neck: 0.95, headW: 1.0 },
  elder: { w: 0.94, sh: 0.86, arm: 0.84, hip: 0.9, leg: 0.88, neck: 0.88, belly: 0.1, hunch: 0.12 },
};
const BUILD_P = {
  skinny: { w: 0.7, sh: 0.8, arm: 0.7, hip: 0.76, leg: 0.68, neck: 0.85, belly: -0.03 },
  slim: { w: 0.85, sh: 0.92, arm: 0.85, hip: 0.88, leg: 0.85 },
  average: {},
  stocky: { w: 1.12, sh: 1.06, arm: 1.15, hip: 1.1, leg: 1.12, neck: 1.12, belly: 0.1 },
  fat: { w: 1.28, sh: 1.1, arm: 1.35, hip: 1.3, leg: 1.3, neck: 1.25, belly: 0.3, chest: 0.05 },
  obese: { w: 1.5, sh: 1.16, arm: 1.6, hip: 1.52, leg: 1.55, neck: 1.4, belly: 0.5, chest: 0.1 },
  muscular: { w: 1.02, sh: 1.2, arm: 1.4, hip: 0.98, leg: 1.18, neck: 1.35, belly: -0.05, chest: 0.16 },
  pear: { w: 1.0, sh: 0.92, arm: 0.95, hip: 1.32, leg: 1.2, belly: 0.1 },
};
const _fc = new Map();
export function frameFor(o, key, v = 0) {
  const ck = [key, o.age || '', o.build || '', v.toFixed(2)].join('|'); if (_fc.has(ck)) return _fc.get(ck);
  const base = FR[key] || FR.m, a = AGE_P[o.age] || {}, b = BUILD_P[o.build] || {};
  if (!a.w && !b.w && !a.hunch && !v) { _fc.set(ck, base); return base; }
  const g = (k) => (a[k] ?? 1) * (b[k] ?? 1), add = (k) => (a[k] || 0) + (b[k] || 0);
  const cs = (o.stretch || 1) < 1 ? Math.pow(o.stretch, 0.8) : 1;   // short bodies (kids/babies) get proportionally narrower torso, limbs and legs, so they are not squashed
  const w = g('w') * cs, sh = g('sh') * (0.35 + 0.65 * cs), tw = 1 - 0.46 * v, shw = 1 - 0.78 * v, belly = add('belly'), chest = add('chest'), hunch = a.hunch || 0;
  const torso = base.torso.map(([x, y, c], i) => {
    let nx = x, ny = y;
    if (i === 0) nx = x * g('neck');
    else if (i <= 2) { nx = x * sh * shw; if (i > 0) ny = y + hunch; }
    else if (i === 3) { nx = x * (1 + (w - 1) * 0.55) * tw + chest * tw; ny = y + hunch * 0.6; }
    else if (i === 4) nx = x * (1 + (w - 1) * 0.9) * tw + belly * 0.75 * (1 + 0.5 * v);
    else if (i === 5) nx = x * w * tw + belly * (1 + 0.6 * v);
    else nx = x * w * tw + belly * 0.7;
    return c === undefined ? [nx, ny] : [nx, ny, c];
  });
  const F = { head: base.head.map(([x, y]) => [x * g('headW') * (1 - 0.08 * v), y]), torso, shoulder: base.shoulder * sh * shw + Math.max(0, w - 1) * 0.3 * tw, neck: base.neck * g('neck'),
    armTop: base.armTop * g('arm') * (0.5 + 0.5 * cs), armBot: base.armBot * g('arm') * (0.5 + 0.5 * cs), hipW: base.hipW * g('hip') * cs * (1 - 0.4 * v), legOut: base.legOut * g('leg') * cs * (1 - 0.7 * v), legK: g('leg') * cs };
  _fc.set(ck, F); return F;
}

// ---------- arm poses: wrist target = [outward x (head units, from the chest centre), k (head units from the crown), in front of the body?] ----------
const POSE = {
  hang: [0.98, 3.95, false], string: [1.1, 1.95, false], stringLow: [1.0, 3.2, false], clutch: [0.1, 2.0, true, 0.9, 2.72], heart: [-0.12, 2.1, true, 0.88, 2.75],
  reach: [2.15, 2.2, false], photo: [0.18, 2.3, true, 0.95, 2.78], open: [1.5, 3.05, false], seat: [0.92, 3.9, false], up: [1.1, -0.45, false],
  wave: [1.5, 0.6, false], hip: [0.62, 3.28, false, 1.3, 2.5], cheek: [0.5, 1.2, true, 0.92, 2.5], sad: [0.66, 2.15, false, 0.95, 2.7],
};
function poseTarget(spec) {
  if (!spec) return null;
  if (typeof spec === 'string') return POSE[spec] ? [...POSE[spec]] : null;
  const a = POSE[spec[0]], b = POSE[spec[1]], t = spec[2];
  if (!a || !b) return null;
  const out = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), t < 0.5 ? a[2] : b[2]];
  if (a[3] !== undefined && b[3] !== undefined) out.push(lerp(a[3], b[3], t), lerp(a[4], b[4], t)); // both hinted: blend the elbow too
  else if (a[3] !== undefined && t < 0.5) out.push(a[3], a[4]);
  else if (b[3] !== undefined && t >= 0.5) out.push(b[3], b[4]);
  return out;
}

// ---------- faces ----------
const FACE = {
  neutral: { eye: 'open', brow: [0, -1], mouth: 'dash' }, stern: { eye: 'lid', brow: [3, -2], mouth: 'frown' },
  grin: { eye: 'happy', brow: [-3, -3], mouth: 'grin' }, laugh: { eye: 'squeeze', brow: [-4, -4], mouth: 'laugh' },
  whistle: { eye: 'dash', brow: [-2, -4], mouth: 'o' }, nervous: { eye: 'small', brow: [-4, 2], mouth: 'wave' },
  shock: { eye: 'shock', brow: [-8, -7], mouth: 'O' }, relief: { eye: 'happy', brow: [-2, 1], mouth: 'smileWide' },
  relief_open: { eye: 'happy', brow: [-2, 1], mouth: 'grin' }, dazed: { eye: 'spiral', brow: [-3, 2], mouth: 'wave' },
  pained: { eye: 'squeeze', brow: [-4, 2], mouth: 'teeth' }, smile: { eye: 'open', brow: [0, -1], mouth: 'smirk' },
  smile_closed: { eye: 'happy', brow: [0, -1], mouth: 'smile' }, lick: { eye: 'open', brow: [0, -1], mouth: 'lick' },
  sad: { eye: 'lid', brow: [-6, 3], mouth: 'frown' }, sadlook: { eye: 'open', brow: [-6, 3], mouth: 'frown' },
  hope: { eye: 'happy', brow: [-4, 1], mouth: 'smile' }, soft: { eye: 'open', brow: [-3, 1], mouth: 'smile' },
  closed: { eye: 'dash', brow: [-4, 2], mouth: 'dash' },
  creep: { eye: 'void', brow: [0, 0], mouth: 'creepSmile' }, // the monster: black eyes, impossible smile
  bag: { eye: 'void', brow: [0, 0], mouth: 'none' },                 // v0.17 Bagface: eyes in the sack holes, mouth is sewn on the sack
  pucker: { eye: 'void', brow: [0, 0], mouth: 'o' },             // v0.16 the Warden: black eyes, a tiny puckered mouth (use creature:{pucker:true})
};

/**
 * Draw one lanky person. p = Pen (carries the context + the prop hooks), o = outfit.
 * outfit fields (all optional; the old bean fields still work):
 *   frame 'm'|'f'   skin   hairStyle short|swept|long|bun|beanie|cap|bald   hair  hatCol  beard  moustache
 *   top tee|tank|longsleeve|plaid|cardigan|jacket|hoodie   jacket (top colour)  shirt (under-layer)  accent (plaid / trim)
 *   bottom pants|jeans|shorts|skirt|dress   pants|dress (bottom colour)   tights   shoes sneaker|boots|flat|none   boots (shoe colour)
 *   logo {text, cross}   necklace   tall (height multiplier)
 */
export function bodyLanky(p, o, opts = {}) {
  const g = p.g;
  const { expr = 'neutral', look = 0, blink = 0, facing = 0, headTilt = 0, tilt = 0, seed = 1, armL, armR, onHand, onFace } = opts;
  const sole = 975, hh = 118 * (o.tall || 1), u = hh / 118, ow = 2.7 * u;
  const st = o.stretch || 1, crown = sole - hh * (1 + 6.2 * st), Y = (k) => crown + hh * (k <= 1 ? k : 1 + (k - 1) * st); // stretch: everything below the head (neck, torso, legs, arms) gets longer
  const frameKey = o.frame || (o.dress || o.hat === 'long' || isFem(o.hairStyle) ? 'f' : 'm');
  const vSide = Math.sin(((opts.pview || 0) * Math.PI) / 180), vDir = opts.pdir || 1, F = frameFor(o, frameKey, vSide), skin = o.skin ?? SKIN;
  const top = o.top || 'jacket', topCol = o.jacket ?? '#6a6a70', accent = o.accent ?? shade(topCol, 0.35);
  const bottom = o.bottom || (o.dress ? 'skirt' : 'pants'), botCol = (bottom === 'skirt' || bottom === 'dress') ? (o.dress ?? o.pants ?? '#3a3a48') : (o.pants ?? '#2e3446');
  const shoeCol = o.boots ?? '#2a2220', shoes = o.shoes || 'boots';
  const hairCol = o.hair ?? '#3a2418', hairStyle = o.hairStyle || (o.hat === 'long' ? 'long' : o.hat === 'hair' || !o.hat ? 'short' : o.hat);
  const sleeves = top === 'tank' ? 'none' : top === 'tee' ? 'short' : 'long';
  const cx = 300 + facing * 0.035 * hh;

  g.save();
  if (tilt) { g.translate(300, sole); g.rotate((tilt * Math.PI) / 180); g.translate(-300, -sole); }
  g.lineJoin = 'round'; g.lineCap = 'round';

  // ---------- drawing primitives ----------
  const trace = (pts, close = true) => { g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); if (close) g.closePath(); };
  const ink = (w = ow) => { g.lineWidth = w; g.strokeStyle = INK; g.stroke(); };
  const clipped = (pts, fn) => { g.save(); trace(pts); g.clip(); fn(); g.restore(); };
  /** cel shade: a hard-edged darker band on the side away from the light (light from upper-left) */
  const celShade = (pts, a = 0.13, from = 0.76) => {
    const [x0, y0, x1, y1] = bbox(pts), w = x1 - x0 || 1;
    clipped(pts, () => { const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(24,10,40,0)'); gr.addColorStop(from, 'rgba(24,10,40,0)'); gr.addColorStop(Math.min(0.99, from + 0.025), `rgba(24,10,40,${a})`); gr.addColorStop(1, `rgba(24,10,40,${a * 1.15})`); g.fillStyle = gr; g.fillRect(x0 - 2, y0 - 2, w + 4, y1 - y0 + 4); });
  };
  /** fill a closed outline: colour -> (pattern) -> cel shade -> detail -> ink */
  const part = (pts, fill, opt = {}) => {
    trace(pts); g.fillStyle = fill; g.fill();
    if (opt.pattern) clipped(pts, opt.pattern);
    if (opt.shade !== false) celShade(pts, (opt.shadeA ?? 0.17) * 0.75, opt.shadeFrom ?? 0.76);
    if (opt.detail) clipped(pts, opt.detail);
    trace(pts); ink(opt.w ?? ow);
  };
  const stroke = (pts, w = 1.6 * u, col = INK, alpha = 1) => { g.save(); g.globalAlpha = alpha; trace(pts, false); g.lineWidth = w; g.strokeStyle = col; g.stroke(); g.restore(); };
  const plaid = (base, band, size = 0.2 * hh) => () => {
    g.save(); g.fillStyle = band;
    g.globalAlpha = 0.55; for (let x = 40 - size * 3; x < 580; x += size * 2) g.fillRect(x, 0, size, 1000); for (let y = crown - size * 2; y < 1000; y += size * 2) g.fillRect(0, y, 600, size);
    g.globalAlpha = 0.22; g.fillStyle = '#ffffff'; for (let x = 40 - size * 3 + size * 0.5; x < 580; x += size * 2) g.fillRect(x, 0, size * 0.06, 1000);
    g.restore();
  };
  const pattern = top === 'plaid' ? plaid(topCol, accent) : null;

  // ---------- skeleton ----------
  const shy = Y(1.52), shx = F.shoulder * hh, L1b = 1.2 * hh * (o.armLen ?? st), L2b = 1.12 * hh * (o.armLen ?? st);
  const arms = [];
  for (const side of [-1, 1]) {
    const spec = side < 0 ? armL : armR, T = poseTarget(spec) || POSE.hang.slice();
    // v0.16 (universal monster prompt, section 8 asymmetry): armAsym lengthens the right arm and shortens the left; shoulderUp raises the right shoulder (head units)
    const ak = 1 + (side > 0 ? 1 : -0.6) * (o.armAsym || 0), L1 = L1b * ak, L2 = L2b * ak;
    const S = [cx + side * shx, shy - (side > 0 ? (o.shoulderUp || 0) * hh : 0)]; let W0 = [300 + side * T[0] * hh * (1 - 0.78 * vSide), Y(T[1])];
    if (T[3] !== undefined) { // elbow given: keep the forearm length, aim it at the target
      const E0 = [300 + side * T[3] * hh * (1 - 0.78 * vSide), Y(T[4])], vx = W0[0] - E0[0], vy = W0[1] - E0[1], vl = hyp(vx, vy) || 1, ln = Math.min(L2, vl);
      arms.push({ side, S, E: E0, W: [E0[0] + (vx / vl) * ln, E0[1] + (vy / vl) * ln], front: T[2] }); continue;
    }
    let dx = W0[0] - S[0], dy = W0[1] - S[1], d = hyp(dx, dy);
    const reach = L1 + L2 - 0.03 * hh; if (d > reach) { W0[0] = S[0] + (dx / d) * reach; W0[1] = S[1] + (dy / d) * reach; dx = W0[0] - S[0]; dy = W0[1] - S[1]; d = reach; }
    d = Math.max(d, 0.4 * hh);
    const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)), ux = dx / d, uy = dy / d;
    const e1 = [S[0] + ux * a - uy * h, S[1] + uy * a + ux * h], e2 = [S[0] + ux * a + uy * h, S[1] + uy * a - ux * h];
    const E = side * (e1[0] - 300) > side * (e2[0] - 300) ? e1 : e2;
    arms.push({ side, S, E, W: W0, front: T[2] });
  }

  // ---------- hair: back layer (behind everything). Styles live in hair.js ----------
  const hy0 = crown, hx = cx + facing * 0.025 * hh;
  const isBack = (opts.pview || 0) >= 135, lod = opts.detail || 0;
  const HR = makeHair({ g, part, stroke, cr, ribbon, Y, hx, hh, u, ow, col: hairCol, o, lod, shade, mix, INK, vSide, vDir, isBack, seed, skinCol: skin });
  if (!isBack) HR.layer(hairStyle, 'back');
  const CR = isCreature(o) ? makeCreature({ g, hh, u, ow, Y, cx, hx, shade, mix, INK, seed, lod, part, stroke, cr, ribbon, trace, bbox, skin, o, vSide, vDir, facing, isBack, topCol, botCol }) : null;   // v0.11 monster detail layer (creature.js)

  // ---------- arm drawing ----------
  const handShape = (W, dirv, sd) => {
    const dl = hyp(dirv[0], dirv[1]) || 1, d = [dirv[0] / dl, dirv[1] / dl], n = [-d[1], d[0]];
    const inner = Math.sign((300 - W[0]) * n[0] + (shy + 1.4 * hh - W[1]) * n[1]) || 1; // which side of the hand faces the body (thumb side)
    const FL = o.fingerLen ?? 1, FW = o.fingerW ?? 1, pl = 0.27 * hh, pw = 0.235 * hh, fw = 0.06 * hh * FW;
    const P = (al, bs) => [W[0] + d[0] * al + n[0] * bs, W[1] + d[1] * al + n[1] * bs]; // al along the hand, bs across it
    const rot = (v, ang) => { const c = Math.cos(ang), s2 = Math.sin(ang); return [v[0] * c - v[1] * s2, v[0] * s2 + v[1] * c]; };
    const rr = (i) => { const x = Math.sin((seed + 1) * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x); };
    const skinD = shade(skin, 0.86);
    // --- thumb (behind the palm; base hidden by it) ---
    { const t0 = P(0.3 * pl, inner * 0.38 * pw), d1 = rot(d, inner * 0.62), t1 = [t0[0] + d1[0] * 0.105 * hh, t0[1] + d1[1] * 0.105 * hh], d2 = rot(d, inner * 0.32), t2 = [t1[0] + d2[0] * 0.095 * hh * FL, t1[1] + d2[1] * 0.095 * hh * FL];
      part(ribbon([t0, t1, t2], [0.074 * hh * FW, 0.066 * hh * FW, 0.056 * hh * FW], 'flat', 'round'), skin, { shade: false, w: ow * 0.7 }); }
    // --- palm ---
    const palm = cr([P(-0.06 * hh, -0.34 * pw), P(0.4 * pl, -0.5 * pw), P(pl, -0.5 * pw), P(pl, 0.5 * pw), P(0.4 * pl, 0.5 * pw), P(-0.06 * hh, 0.34 * pw)], true, 4);
    part(palm, skin, { shadeA: 0.13 });
    // --- four fingers: index (thumb side) -> pinky; relaxed curl toward the body, outer fingers fan out a touch ---
    const spec = [{ f: 0.375, len: 0.17, spl: 0.05 }, { f: 0.125, len: 0.195, spl: 0.0 }, { f: -0.125, len: 0.182, spl: -0.05 }, { f: -0.375, len: 0.14, spl: -0.11 }];
    const tips = [];
    for (const [i, fg] of spec.entries()) {
      const bs = inner * fg.f * pw, L = fg.len * hh * FL, cv = (0.1 + 0.07 * rr(i)) * (o.curl ?? 1) * inner;
      const p0 = P(pl * 0.9, bs); let dir = rot(d, inner * fg.spl);
      const p1 = [p0[0] + dir[0] * L * 0.42, p0[1] + dir[1] * L * 0.42]; dir = rot(dir, cv * 1.1);
      const p2 = [p1[0] + dir[0] * L * 0.32, p1[1] + dir[1] * L * 0.32]; dir = rot(dir, cv * 1.5);
      const p3 = [p2[0] + dir[0] * L * 0.26, p2[1] + dir[1] * L * 0.26];
      part(ribbon([p0, p1, p2, p3], [fw, fw * 0.97, fw * 0.9, fw * 0.8], 'flat', 'round'), skin, { shade: false, w: ow * 0.5 });
      stroke([[p1[0] + n[0] * fw * 0.4, p1[1] + n[1] * fw * 0.4], [p1[0] - n[0] * fw * 0.4, p1[1] - n[1] * fw * 0.4]], 0.9 * u, INK, 0.3); // knuckle crease
      if (lod >= 1) { g.save(); g.translate(p3[0] - dir[0] * fw * 0.45, p3[1] - dir[1] * fw * 0.45); g.rotate(Math.atan2(dir[1], dir[0])); g.beginPath(); g.ellipse(0, 0, fw * 0.5, fw * 0.36, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,0.32)'; g.fill(); g.lineWidth = 0.7 * u; g.strokeStyle = INK; g.globalAlpha = 0.5; g.stroke(); g.restore();
        if (lod >= 2) stroke([[p2[0] + n[0] * fw * 0.35, p2[1] + n[1] * fw * 0.35], [p2[0] - n[0] * fw * 0.35, p2[1] - n[1] * fw * 0.35]], 0.8 * u, INK, 0.25); }
      tips.push([p3, dir, p2]);
    }
    if (lod >= 2) { stroke(cr([P(0.2 * pl, -0.3 * pw), P(0.45 * pl, 0.0), P(0.7 * pl, 0.1 * pw)], false, 5), 0.9 * u, INK, 0.25); stroke(cr([P(0.3 * pl, 0.3 * pw), P(0.55 * pl, 0.15 * pw)], false, 5), 0.9 * u, INK, 0.2); }   // palm creases
    // hide the finger-base seam, then re-draw the gaps between fingers
    part([P(0.72 * pl, -0.47 * pw), P(pl + 1.2 * u, -0.47 * pw), P(pl + 1.2 * u, 0.47 * pw), P(0.72 * pl, 0.47 * pw)], skin, { shade: false, w: 0.01 });
    for (const f of [0.25, 0, -0.25]) stroke([P(0.8 * pl, inner * f * pw), P(pl + 0.05 * hh * FL, inner * f * pw)], 0.9 * u, INK, 0.55);
    // palm creases
    stroke(cr([P(0.42 * pl, inner * 0.3 * pw), P(0.52 * pl, inner * 0.0), P(0.46 * pl, -inner * 0.3 * pw)], false, 4), 1 * u, INK, 0.28);
    // nails / claws
    if (CR) CR.hand(P, pl, pw, inner);
    if (o.claws || o.nails) for (const [p3, dir] of tips) {
      if (o.claws) {
        if (CR) { CR.claw(p3, dir, fw, FL, o.claws); continue; } const nn = [-dir[1], dir[0]], tipp = [p3[0] + dir[0] * 0.075 * hh * FL, p3[1] + dir[1] * 0.075 * hh * FL]; part([[p3[0] + nn[0] * fw * 0.36, p3[1] + nn[1] * fw * 0.36], tipp, [p3[0] - nn[0] * fw * 0.36, p3[1] - nn[1] * fw * 0.36]], o.claws, { shade: false, w: ow * 0.6 }); }
      else { g.fillStyle = o.nails; g.beginPath(); g.ellipse(p3[0] - dir[0] * 0.01 * hh, p3[1] - dir[1] * 0.01 * hh, fw * 0.32, fw * 0.4, Math.atan2(dir[1], dir[0]) + Math.PI / 2, 0, 7); g.fill(); }
    }
    return P(0.19 * hh, 0);
  };
  const drawArm = (a) => {
    const { S, E, W } = a, ed = [W[0] - E[0], W[1] - E[1]];
    const wTop = F.armTop * hh, wBot = F.armBot * hh;
    // skin limb (all of it; sleeves cover it)
    const skinLimb = ribbon([S, E, W], [wBot * 1.05, wBot, wBot * 0.9], 'round', 'flat');
    part(skinLimb, skin, { shadeA: 0.13 });
    const hc = handShape(W, ed, a.side);
    if (sleeves !== 'none') {
      const stop = sleeves === 'short' ? [lerp(S[0], E[0], 0.82), lerp(S[1], E[1], 0.82)] : null;
      const path = stop ? [S, stop] : [S, E, W], wd = stop ? [wTop * 1.12, wTop] : [wTop * 1.12, wTop * 0.98, wTop * 0.84];
      const sl = ribbon(path, wd, 'round', 'flat');
      part(sl, topCol, { pattern, shadeA: 0.2 });
      if (CR && !stop) CR.sleeve(E, W, wTop);
      if (!stop) { // cuff
        const dl = hyp(ed[0], ed[1]) || 1, ud = [ed[0] / dl, ed[1] / dl], c0 = [W[0] - ud[0] * 0.2 * hh, W[1] - ud[1] * 0.2 * hh];
        part(ribbon([c0, W], [wTop * 0.86, wTop * 0.84], 'flat', 'flat'), shade(top === 'plaid' ? topCol : topCol, 0.82), { shade: false, w: ow * 0.9 });
      }
    }
    return hc;
  };

  // ---------- neck ----------
  const nw = F.neck * hh;
  const neck = [[cx - nw, Y(0.82)], [cx + nw, Y(0.82)], [cx + nw * 1.1, Y(1.4)], [cx - nw * 1.1, Y(1.4)]];
  part(neck, skin, { shadeA: 0.13 });
  clipped(neck, () => { g.fillStyle = 'rgba(60,20,30,0.22)'; g.fillRect(cx - nw * 2, Y(0.82), nw * 4, 0.2 * hh); });
  if (CR) clipped(neck, () => CR.neck(nw));
  trace(neck); ink();

  // back arms (behind the torso)
  const hands = [];
  for (const a of arms) if (!a.front) { hands.push([a, drawArm(a)]); }

  // ---------- legs + bottom ----------
  const lg = (s) => s; // helper
  const legX = (a) => a * hh;
  const kneeK = 5.3, ankK = 6.93;
  const lk = 1 - 0.7 * vSide, lt = Math.pow(F.legK || 1, 0.6); // side view: the two legs overlap; builds: thicker / thinner legs
  const legPoly = (s, kTop, kHem, outTop, outHem, inHem) => {   // centre line moves toward the middle in a side view, but the leg keeps its depth
    const wk = 1 - 0.08 * vSide, lw = (c, a, b) => { const m = ((a + b) / 2) * lk, h = (Math.abs(a - b) / 2) * wk; return [m + h, m - h]; };
    const [oT, iT] = lw(0, 0.05, outTop), [oH, iH] = lw(0, inHem, outHem * (lt > 1 ? 1 + (lt - 1) * 0.5 : 1)), [oM, iM] = lw(0, lerp(0.05, inHem, 0.5), lerp(outTop, outHem, 0.55));
    return [[cx + s * iT * hh, Y(kTop)], [cx + s * oT * hh, Y(kTop)], [cx + s * oM * hh, Y(lerp(kTop, kHem, 0.5))], [cx + s * oH * hh, Y(kHem)], [cx + s * iH * hh * (lt < 1 ? 1 : 1), Y(kHem)], [cx + s * iM * hh, Y(lerp(kTop, kHem, 0.5))]]; };
  const shoe = (s) => {
    // foot space: a = distance outward from the ankle (head units), k = height above the ground (head units). Not stretched, so feet stay normal-sized on tall bodies.
    const gy = Y(7.2), X = (a) => cx + ((1 - vSide) * s + vSide * vDir) * (a + 0.02) * hh - vSide * vDir * 0.2 * hh + s * 0.05 * hh * vSide, Yh = (k) => gy - k * hh;
    const FLn = o.footLen ?? 1, Fx = (a) => (a < 0.45 ? a : 0.45 + (a - 0.45) * FLn);
    const hA = (gy - Y(ankK)) / hh;
    const pts = (arr) => arr.map(([a, k, c]) => [X(Fx(a)), Yh(k), c]);
    const curve = (arr, closed = true, seg = 5) => cr(pts(arr), closed, seg);
    const bandX = (a0, a1) => [Math.min(X(Fx(a0)), X(Fx(a1))), Math.abs(X(Fx(a1)) - X(Fx(a0)))];
    const band = (a0, a1, k0, k1, fill) => { const [bx, bw] = bandX(a0, a1); g.fillStyle = fill; g.fillRect(bx, Yh(k1), bw, (k1 - k0) * hh); };
    /** soft shadow the trouser hem throws onto the top of the foot / shoe */
    const hemShade = (k0, a0, a1, a = 0.3) => { const [bx, bw] = bandX(a0, a1), gr = g.createLinearGradient(0, Yh(k0), 0, Yh(k0 - 0.1)); gr.addColorStop(0, `rgba(8,4,16,${a})`); gr.addColorStop(1, 'rgba(8,4,16,0)'); g.fillStyle = gr; g.fillRect(bx, Yh(k0), bw, 0.1 * hh); };
    /** dashed stitch line along a curve */
    const stitch = (arr, col = '#d8c8a6', al = 0.7) => { g.save(); g.globalAlpha = al; g.setLineDash([2.2 * u, 2.6 * u]); trace(curve(arr, false), false); g.lineWidth = 1 * u; g.strokeStyle = col; g.stroke(); g.restore(); };
    /** thin light line just under a top edge: gives the toe box its roundness */
    const rim = (arr, al = 0.2) => stroke(curve(arr, false), 1.7 * u, '#ffffff', al);

    if (shoes === 'none') { // bare foot: five real toes, big toe on top, tips stepping down
      const TL = o.toeLen ?? 1, claws = o.claws, droop = claws ? -0.02 * TL : 0;
      // [base a, base k, length, thickness, rise at the tip]  little toe -> big toe (big toe is drawn last, so it overlaps the rest)
      const toes = [[0.55, 0.02, 0.1, 0.04, -0.022], [0.56, 0.04, 0.125, 0.046, -0.01], [0.565, 0.062, 0.15, 0.052, 0.002], [0.57, 0.086, 0.175, 0.058, 0.014], [0.55, 0.114, 0.205, 0.082, 0.028]];
      const toeShade = shade(skin, 0.9);
      toes.forEach(([ba, bk, ln, th, rise], i) => {
        const L2 = ln * TL, rs = rise * (1 + (TL - 1) * 1.4), arch = claws ? 0.02 : 0.005, p0 = [X(Fx(ba)), Yh(bk)], p1 = [X(Fx(ba + L2 * 0.5)), Yh(bk + rs * 0.45 + arch)], p2 = [X(Fx(ba + L2)), Yh(Math.max(0.016, bk + rs + droop * (i / 4)))]; // toes arch up from the ball and the tips grip down
        part(ribbon([p0, p1, p2], [th * hh * 1.15, th * hh * 1.1, th * hh * 0.88], 'flat', 'round'), skin, { shadeA: 0.1, w: ow * 0.6 });
        const cl = 1 + 1.3 * (TL - 1), nj = TL > 1.15 ? 2 : 1; // long toes get a second knuckle
        for (let j = 1; j <= nj; j++) { const q = [lerp(p0[0], p2[0], j / (nj + 1.15)), lerp(p0[1], p2[1], j / (nj + 1.15))]; stroke([[q[0], q[1] - th * hh * 0.42], [q[0] - s * 0.004 * hh, q[1] + th * hh * 0.42]], 0.95 * u, INK, 0.28); }
        if (claws) { // hooked claw: from the tip, out and down
          const c0 = [p2[0] - s * 0.012 * hh, p2[1] - th * hh * 0.34], c1 = [p2[0] + s * (0.05 + 0.012 * i) * hh * Math.min(TL, 1.25), p2[1] + (0.022 + 0.006 * i) * hh], c2 = [p2[0] - s * 0.012 * hh, p2[1] + th * hh * 0.3];
          part(cr([[c0[0], c0[1], 1], [lerp(c0[0], c1[0], 0.6), lerp(c0[1], c1[1], 0.35) - 0.004 * hh], [c1[0], c1[1], 1], [lerp(c2[0], c1[0], 0.5), lerp(c2[1], c1[1], 0.4) + 0.004 * hh], [c2[0], c2[1], 1]], true, 4), claws, { shade: false, w: ow * 0.55 });
        } else if (i >= 3) { g.fillStyle = shade(skin, 1.1); g.beginPath(); g.ellipse(p2[0] - s * 0.02 * hh, p2[1] - th * hh * 0.18, (0.026 + (i - 3) * 0.01) * hh, th * hh * 0.28, 0, 0, 7); g.fill(); g.lineWidth = 0.8 * u; g.strokeStyle = INK; g.globalAlpha = 0.35; g.stroke(); g.globalAlpha = 1; } // nail
      });
      // foot body: ankle -> instep -> ball -> rounded heel; its front edge hides the toe roots
      const ft = curve([[0.04, hA + 0.03, 1], [0.45, hA + 0.03, 1], [0.485, 0.26], [0.52, 0.2], [0.565, 0.158], [0.61, 0.128], [0.635, 0.088], [0.62, 0.04], [0.585, 0.0, 1], [0.15, 0.0, 1], [0.025, 0.012], [-0.012, 0.07], [0.0, 0.12], [0.03, hA * 0.62]], true, 4);
      part(ft, skin, { shadeA: 0.14, detail: () => {
        hemShade(hA + 0.03, 0.0, 0.5, 0.18);
        stroke(curve([[0.3, hA * 0.8], [0.42, 0.2], [0.58, 0.152]], false, 4), 1 * u, INK, 0.2);   // instep tendons
        stroke(curve([[0.27, hA * 0.84], [0.4, 0.235], [0.55, 0.178]], false, 4), 1 * u, INK, 0.16);
        stroke(curve([[0.3, 0.008], [0.4, 0.04], [0.5, 0.046], [0.6, 0.02]], false, 4), 1.1 * u, INK, 0.26); // arch
        g.fillStyle = shade(skin, 0.9); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(X(0.07), Yh(0.03), 0.07 * hh, 0.02 * hh, 0, 0, 7); g.fill(); g.globalAlpha = 1; // heel pad
      } });
      if (CR) CR.foot((a) => X(Fx(a)), Yh, hA, s);
      g.fillStyle = shade(skin, 1.1); g.globalAlpha = 0.55; g.beginPath(); g.ellipse(X(0.2), Yh(hA * 0.56), 0.026 * hh, 0.036 * hh, 0, 0, 7); g.fill(); g.globalAlpha = 1; // ankle bone
      stroke(cr([[X(0.165), Yh(hA * 0.4)], [X(0.17), Yh(hA * 0.62)], [X(0.215), Yh(hA * 0.78)]], false, 4), 1 * u, INK, 0.3);
      return;
    }

    // ---- shared sole builder: stepped heel, arch gap, toe spring, rounded toe bumper ----
    const solePoly = (hTop, toe = 0.945, thick = 0.092) => curve([[-0.012, thick * 0.55], [0.0, 0.0, 1], [0.3, 0.0, 1], [0.32, 0.013, 1], [0.5, 0.013, 1], [0.52, 0.0, 1], [toe - 0.04, 0.0, 1], [toe + 0.005, 0.022], [toe + 0.02, hTop * 0.6], [toe, hTop, 1], [0.3, thick * 0.97, 1], [0.0, thick, 1]], true, 4);

    if (shoes === 'flat') { // ballet flat: foot/tights show through the open top, scooped throat, thin sole, little bow
      const col = shoeCol, dk = shade(col, 0.55);
      part(curve([[0.06, hA + 0.03, 1], [0.44, hA + 0.03, 1], [0.49, 0.22], [0.58, 0.15], [0.66, 0.07], [0.66, 0.03, 1], [0.06, 0.0, 1]]), legColor, { shadeA: 0.15, detail: () => hemShade(hA + 0.03, 0.0, 0.5, 0.2) });
      part(curve([[0.0, 0.03, 1], [-0.004, 0.1], [0.03, 0.148], [0.14, 0.152], [0.235, 0.118], [0.265, 0.03, 1]]), col, { shadeA: 0.22 });                        // heel counter (low back)
      part(curve([[0.5, 0.03, 1], [0.495, 0.118], [0.56, 0.158], [0.7, 0.158], [0.83, 0.13], [0.915, 0.085], [0.945, 0.045], [0.94, 0.03, 1]]), col, { shadeA: 0.22, detail: () => { // vamp over the toes
        rim([[0.58, 0.146], [0.7, 0.146], [0.82, 0.118], [0.9, 0.078]], 0.22);
        stitch([[0.52, 0.108], [0.58, 0.14], [0.7, 0.14], [0.82, 0.114], [0.9, 0.076]], '#fff', 0.28); } });
      // bow
      { const bx = X(Fx(0.56)), by = Yh(0.152); for (const sd of [-1, 1]) { g.fillStyle = shade(col, 1.18); g.beginPath(); g.ellipse(bx + sd * 0.022 * hh, by - 0.004 * hh, 0.022 * hh, 0.014 * hh, sd * 0.35, 0, 7); g.fill(); g.lineWidth = 0.9 * u; g.strokeStyle = INK; g.globalAlpha = 0.6; g.stroke(); g.globalAlpha = 1; }
        g.fillStyle = shade(col, 1.3); g.beginPath(); g.arc(bx, by - 0.004 * hh, 0.011 * hh, 0, 7); g.fill(); }
      part(curve([[-0.01, 0.014], [0.0, 0.0, 1], [0.92, 0.0, 1], [0.955, 0.012], [0.95, 0.034, 1], [0.0, 0.034, 1]], true, 4), dk, { shade: false, w: ow * 0.9 });   // thin sole
      return;
    }

    if (shoes === 'sneaker') {
      const col = o.boots ?? '#f2efe8', hTop = hA + 0.05, light = (parseInt(col.slice(1, 3), 16) + parseInt(col.slice(3, 5), 16) + parseInt(col.slice(5, 7), 16)) / 3 > 200;
      const trim = light ? 'rgba(80,70,60,0.2)' : 'rgba(255,255,255,0.14)', sh2 = light ? '#8a8478' : '#f6f2ea';
      const up = curve([[0.05, hTop, 1], [0.24, hTop + 0.014], [0.46, hTop, 1], [0.495, 0.29], [0.56, 0.262], [0.68, 0.238], [0.8, 0.215], [0.89, 0.18], [0.94, 0.13], [0.95, 0.09], [0.945, 0.07, 1], [0.02, 0.07, 1]]);
      part(up, col, { shadeA: 0.2, detail: () => {
        band(0.04, 0.47, hTop - 0.05, hTop, trim);                                             // padded collar
        hemShade(hTop, 0.0, 0.5, 0.2);
        part(curve([[0.74, 0.248, 1], [0.8, 0.22], [0.89, 0.182], [0.94, 0.135], [0.95, 0.09], [0.945, 0.07, 1], [0.72, 0.07, 1], [0.715, 0.16]]), shade(col, light ? 0.93 : 1.12), { shade: false, w: ow * 0.01 }); // rubber toe bumper
        stroke(curve([[0.74, 0.232], [0.715, 0.15], [0.72, 0.075]], false, 4), 1.2 * u, INK, 0.4);   // bumper seam
        stroke(curve([[0.12, 0.2], [0.3, 0.17], [0.46, 0.115]], false, 4), 1.1 * u, INK, 0.22);     // side panel line
        rim([[0.56, 0.245], [0.68, 0.215], [0.8, 0.19], [0.89, 0.157]], light ? 0.5 : 0.18); } });
      // laces: bars across the throat + a little bow
      for (let j = 0; j < 3; j++) { const t = (j + 0.5) / 3, la = 0.53 + 0.15 * t, lk = 0.285 - 0.05 * t; stroke([[X(Fx(la - 0.045)), Yh(lk + 0.018)], [X(Fx(la + 0.03)), Yh(lk - 0.048)]], 2.4 * u, sh2, 0.95); g.fillStyle = INK; g.globalAlpha = 0.5; g.beginPath(); g.arc(X(Fx(la - 0.045)), Yh(lk + 0.018), 1.1 * u, 0, 7); g.fill(); g.globalAlpha = 1; }
      { const bx = X(Fx(0.5)), by = Yh(0.292); for (const sd of [-1, 1]) { g.fillStyle = sh2; g.beginPath(); g.ellipse(bx + sd * 0.02 * hh, by - 0.012 * hh, 0.02 * hh, 0.011 * hh, sd * 0.6, 0, 7); g.fill(); g.lineWidth = 0.8 * u; g.strokeStyle = INK; g.globalAlpha = 0.5; g.stroke(); g.globalAlpha = 1; } }
      part(curve([[0.26, hTop - 0.005, 1], [0.43, hTop - 0.005, 1], [0.425, hTop + 0.035], [0.35, hTop + 0.052], [0.27, hTop + 0.03]]), shade(col, light ? 0.93 : 1.15), { shade: false, w: ow * 0.8 }); // tongue
      part(solePoly(0.07, 0.945, 0.088), light ? '#ece8dc' : '#f1ede2', { shadeA: 0.12, w: ow * 0.95, detail: () => {
        band(-0.02, 1.0, 0.0, 0.02, light ? 'rgba(60,56,50,0.35)' : 'rgba(30,30,36,0.5)');   // dark outsole
        for (let a = 0.06; a < 0.9; a += 0.09) stroke([[X(Fx(a)), Yh(0.0)], [X(Fx(a)), Yh(0.018)]], 1 * u, '#000', 0.22);   // tread
        stroke(curve([[0.02, 0.05], [0.5, 0.05], [0.93, 0.05]], false, 2), 1 * u, INK, 0.22); } });   // midsole line
      return;
    }

    // boots (default): work boot with a shaft, rounded toe cap, welt, stepped lug sole
    { const col = shoeCol, hTop = hA + 0.15, dk = shade(col, 0.5), lace = '#cdbfa6';
      const up = curve([[0.035, hTop, 1], [0.46, hTop, 1], [0.472, 0.3], [0.52, 0.262], [0.62, 0.247], [0.74, 0.236], [0.84, 0.218], [0.912, 0.186], [0.95, 0.14], [0.96, 0.095], [0.945, 0.06, 1], [0.02, 0.06, 1]]);
      part(up, col, { shadeA: 0.24, detail: () => {
        band(0.03, 0.47, hTop - 0.045, hTop, 'rgba(255,255,255,0.1)');                       // padded collar
        stroke([[X(0.03), Yh(hTop - 0.048)], [X(0.47), Yh(hTop - 0.048)]], 1 * u, '#000', 0.28);
        hemShade(hTop, 0.0, 0.5, 0.28);
        band(0.13, 0.37, 0.26, hTop - 0.05, 'rgba(0,0,0,0.3)');                              // tongue / placket behind the laces
        // criss-cross laces on hooks
        for (let k = hTop - 0.075; k > 0.29; k -= 0.052) {
          stroke([[X(0.1), Yh(k)], [X(0.4), Yh(k - 0.03)]], 1.3 * u, lace, 0.9); stroke([[X(0.4), Yh(k)], [X(0.1), Yh(k - 0.03)]], 1.3 * u, lace, 0.9);
          g.fillStyle = '#e2d3b0'; for (const ea of [0.1, 0.4]) { g.beginPath(); g.arc(X(ea), Yh(k - (ea > 0.2 ? 0.0 : 0.0)), 1.9 * u, 0, 7); g.fill(); g.lineWidth = 0.7 * u; g.strokeStyle = INK; g.globalAlpha = 0.5; g.stroke(); g.globalAlpha = 1; } }
        // rounded toe cap
        part(curve([[0.7, 0.238, 1], [0.8, 0.228], [0.88, 0.205], [0.935, 0.17], [0.958, 0.125], [0.96, 0.095], [0.945, 0.06, 1], [0.72, 0.06, 1], [0.7, 0.15]]), shade(col, 0.8), { shade: false, w: ow * 0.01 });
        stroke(curve([[0.7, 0.24], [0.688, 0.15], [0.7, 0.06]], false, 4), 1.3 * u, INK, 0.5);   // cap seam
        stitch([[0.72, 0.222], [0.71, 0.15], [0.72, 0.07]], '#e2d3b0', 0.55);
        rim([[0.54, 0.25], [0.66, 0.234], [0.78, 0.22], [0.88, 0.192]], 0.2);                  // light catching the toe box
        stroke(curve([[0.04, 0.33], [0.16, 0.3], [0.3, 0.3]], false, 3), 1 * u, '#000', 0.18);    // ankle crease
      } });
      // outsole: stepped heel block, arch gap, welt stitch, lug ticks
      part(solePoly(0.075, 0.945, 0.092), dk, { shadeA: 0.1, w: ow * 0.95, detail: () => {
        band(-0.02, 1.0, 0.07, 0.083, 'rgba(201,180,138,0.5)');                                   // leather welt
        for (let a = 0.03; a < 0.93; a += 0.06) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.arc(X(Fx(a)), Yh(0.077), 0.8 * u, 0, 7); g.fill(); }
        for (let a = 0.05; a < 0.92; a += 0.07) if (a < 0.29 || a > 0.5) stroke([[X(Fx(a)), Yh(0.0)], [X(Fx(a)), Yh(0.03)]], 1.2 * u, '#000', 0.4);
        g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(...(() => { const [bx, bw] = bandX(0.0, 0.3); return [bx, Yh(0.09), bw, 0.012 * hh]; })()); } });
    }
  };
  const legColor = (bottom === 'shorts' || bottom === 'skirt' || bottom === 'dress') ? (o.tights ?? skin) : botCol;
  const exposed = (bottom === 'shorts' || bottom === 'skirt' || bottom === 'dress');
  const kHemS = bottom === 'shorts' ? 4.55 : 5.65;
  for (const s of (opts.skipLegs ? [] : [-1, 1])) {
    const L = F.legOut;
    if (exposed) {
      const k0 = bottom === 'shorts' ? 3.9 : 5.0;
      part(legPoly(s, k0, ankK, 0.5, 0.41, 0.1), legColor, { shadeA: o.tights ? 0.2 : 0.12 });
    } else {
      part(legPoly(s, 3.1, ankK, L, 0.43, 0.075), botCol, {
        shadeA: 0.22,
        detail: () => { // knee crease + centre fold
          stroke([[cx + s * 0.32 * hh, Y(4.2)], [cx + s * 0.28 * hh, Y(6.6)]], 1.2 * u, '#000', 0.14);
          stroke([[cx + s * 0.18 * hh, Y(5.25)], [cx + s * 0.4 * hh, Y(5.3)]], 1.2 * u, '#000', 0.2);
          stroke([[cx + s * 0.2 * hh, Y(5.4)], [cx + s * 0.36 * hh, Y(5.45)]], 1.1 * u, '#000', 0.12);
          if (bottom === 'jeans') { stroke([[cx + s * 0.12 * hh, Y(3.7)], [cx + s * 0.1 * hh, Y(6.8)]], 1.1 * u, '#fff', 0.14); stroke([[cx + s * 0.44 * hh, Y(4.0)], [cx + s * 0.42 * hh, Y(6.8)]], 1.1 * u, '#fff', 0.1); }
        },
      });
      if (CR) CR.leg(s, legPoly(s, 3.1, ankK, L, 0.43, 0.075));
      // hem
      stroke([[cx + s * 0.075 * hh, Y(6.78)], [cx + s * 0.425 * hh, Y(6.78)]], 1.2 * u, '#000', 0.2);
      if (CR) CR.legHem(s);
    }
    shoe(s);
  }
  // hip block / skirt / shorts top
  const hipW = F.hipW * hh;
  if (opts.skipLegs) { /* seated: cast.js draws the lap */ } else if (bottom === 'skirt' || bottom === 'dress') {
    const hem = bottom === 'dress' ? 5.9 : 5.55; const ws = 1 - 0.4 * vSide, wb = ((F.torso[5] ? F.torso[5][0] / 0.64 : 1) || 1), wHem = (o.skirtW ?? 0.78) * hh * ws * Math.max(1, wb * 0.9);
    const sk = cr([[cx - 0.54 * hh * ws * wb, Y(2.7), 1], [cx + 0.54 * hh * ws * wb, Y(2.7), 1], [cx + 0.62 * hh * ws * wb, Y(3.5)], [cx + wHem, Y(hem), 1], [cx - wHem, Y(hem), 1], [cx - 0.62 * hh * ws * wb, Y(3.5)]], true, 4);
    part(sk, botCol, {
      shadeA: 0.22, detail: () => { for (const f of [-0.5, -0.15, 0.2, 0.55]) stroke([[cx + f * 0.7 * hh, Y(3.3)], [cx + f * 1.1 * hh, Y(hem - 0.05)]], 1.3 * u, '#000', 0.16); },
    });
  } else {
    const hb = [[cx - hipW, Y(2.85)], [cx + hipW, Y(2.85)], [cx + (bottom === 'shorts' ? 0.7 : hipW + 0.0) * (bottom === 'shorts' ? hh : 1), Y(bottom === 'shorts' ? 4.0 : 3.55)], [cx + 0.03 * hh, Y(bottom === 'shorts' ? 4.0 : 3.8)], [cx - 0.03 * hh, Y(bottom === 'shorts' ? 4.0 : 3.8)], [cx - (bottom === 'shorts' ? 0.7 : hipW) * (bottom === 'shorts' ? hh : 1), Y(bottom === 'shorts' ? 4.0 : 3.55)]];
    if (bottom === 'shorts') { // two short legs
      for (const s of [-1, 1]) part([[cx + s * 0.03 * hh, Y(3.1)], [cx + s * 0.66 * hh, Y(3.1)], [cx + s * 0.7 * hh, Y(4.6)], [cx + s * 0.1 * hh, Y(4.6)], [cx + s * 0.03 * hh, Y(3.9)]], botCol, { shadeA: 0.2, detail: () => stroke([[cx + s * 0.38 * hh, Y(3.7)], [cx + s * 0.4 * hh, Y(4.55)]], 1.2 * u, '#000', 0.14) });
      part([[cx - 0.64 * hh, Y(2.82)], [cx + 0.64 * hh, Y(2.82)], [cx + 0.66 * hh, Y(3.3)], [cx - 0.66 * hh, Y(3.3)]], botCol, { shadeA: 0.2 });
    } else {
      part([[cx - hipW, Y(2.85)], [cx + hipW, Y(2.85)], [cx + hipW + 0.02 * hh, Y(3.45)], [cx - hipW - 0.02 * hh, Y(3.45)]], botCol, { shadeA: 0.22 });
      // fly + belt
      stroke([[cx, Y(3.25)], [cx, Y(3.8)]], 1.2 * u, '#000', 0.25);
    }
  }

  // ---------- torso ----------
  const tp = cr(sym(F.torso, cx, hh, Y), true, 5);
  const torsoDetail = () => {
    // soft chest/ribs fold lines
    stroke([[cx - 0.35 * hh, Y(2.25)], [cx - 0.3 * hh, Y(2.7)]], 1.2 * u, '#000', 0.1);
    stroke([[cx + 0.3 * hh, Y(2.4)], [cx + 0.34 * hh, Y(3.0)]], 1.2 * u, '#000', 0.1);
  };
  if (top === 'tank') {
    // sleeveless: skin shoulders, white tank with deep armholes
    const half = [[0.14, 1.27], [0.3, 1.3], [0.4, 1.5], [0.5, 1.95], [0.6, 2.2], [0.62, 2.9], [0.66, 3.42, 1]];
    const tk = cr(sym(half, cx, hh, Y), true, 5);
    // shoulders (skin) first
    part(cr(sym([[0.14, 1.27], [0.5, 1.33], [0.84, 1.43, 1], [0.92, 1.7], [0.76, 2.2], [0.64, 2.9]], cx, hh, Y), true, 5), skin, { shadeA: 0.13 });
    part(tk, topCol, { shadeA: 0.17, detail: torsoDetail });
    // neck scoop
    const sc = cr([[cx - 0.21 * hh, Y(1.27)], [cx - 0.12 * hh, Y(1.5)], [cx, Y(1.58)], [cx + 0.12 * hh, Y(1.5)], [cx + 0.21 * hh, Y(1.27)]], false, 6);
    stroke(sc, ow * 0.9);
  } else {
    part(tp, topCol, { pattern, shadeA: 0.2, detail: () => { if (!pattern) torsoDetail(); if (lod >= 2) { g.save(); g.globalAlpha = 0.07; g.strokeStyle = '#000'; g.lineWidth = 0.8 * u; const [bx0, by0, bx1, by1] = bbox(tp); for (let yy = by0; yy < by1; yy += 5 * u) { g.beginPath(); g.moveTo(bx0, yy); g.lineTo(bx1, yy); g.stroke(); } for (let xx = bx0; xx < bx1; xx += 5 * u) { g.beginPath(); g.moveTo(xx, by0); g.lineTo(xx, by1); g.stroke(); } g.restore(); } } });
    if (top === 'plaid') { // open collar + placket + chest pocket
      part([[cx - 0.17 * hh, Y(1.25)], [cx, Y(1.52)], [cx - 0.02 * hh, Y(1.36)], [cx - 0.17 * hh, Y(1.25)]], shade(topCol, 0.7), { shade: false, w: ow * 0.8 });
      stroke([[cx, Y(1.52)], [cx + 0.01 * hh, Y(3.3)]], 1.3 * u, '#000', 0.35);
      for (let i = 0; i < 4; i++) { g.fillStyle = '#e8dfd0'; g.beginPath(); g.arc(cx + 0.015 * hh, Y(1.85 + i * 0.4), 2.4 * u, 0, 7); g.fill(); ink(0.9 * u); }
      stroke([[cx + 0.1 * hh, Y(2.0)], [cx + 0.4 * hh, Y(2.02)], [cx + 0.4 * hh, Y(2.35)], [cx + 0.25 * hh, Y(2.45)], [cx + 0.1 * hh, Y(2.35)], [cx + 0.1 * hh, Y(2.0)]], 1.3 * u, '#000', 0.35);
    } else if (top === 'cardigan') { // open over a plain under-shirt
      const sh = o.shirt ?? '#f4f1ea';
      const vee = [[cx - 0.2 * hh, Y(1.27)], [cx + 0.2 * hh, Y(1.27)], [cx + 0.17 * hh, Y(1.9)], [cx + 0.14 * hh, Y(3.38)], [cx - 0.14 * hh, Y(3.38)], [cx - 0.17 * hh, Y(1.9)]];
      part(vee, sh, { shadeA: 0.16 });
      stroke([[cx - 0.2 * hh, Y(1.27)], [cx - 0.17 * hh, Y(1.9)], [cx - 0.14 * hh, Y(3.38)]], ow);
      stroke([[cx + 0.2 * hh, Y(1.27)], [cx + 0.17 * hh, Y(1.9)], [cx + 0.14 * hh, Y(3.38)]], ow);
      for (const s of [-1, 1]) stroke([[cx + s * 0.3 * hh, Y(2.5)], [cx + s * 0.5 * hh, Y(2.55)], [cx + s * 0.5 * hh, Y(2.9)], [cx + s * 0.3 * hh, Y(2.88)], [cx + s * 0.3 * hh, Y(2.5)]], 1.3 * u, '#000', 0.3);
      if (o.necklace && !vSide && !isBack) { const nk = cr([[cx - 0.17 * hh, Y(1.3)], [cx - 0.1 * hh, Y(1.62)], [cx, Y(1.72)], [cx + 0.1 * hh, Y(1.62)], [cx + 0.17 * hh, Y(1.3)]], false, 6); stroke(nk, 1.5 * u, o.necklace); g.fillStyle = o.necklace; g.beginPath(); g.arc(cx, Y(1.76), 3.2 * u, 0, 7); g.fill(); ink(0.8 * u); }
    } else if (top === 'jacket') { // coat: collar, placket, buttons, pockets
      part([[cx - 0.22 * hh, Y(1.26)], [cx, Y(1.5)], [cx + 0.22 * hh, Y(1.26)], [cx + 0.1 * hh, Y(1.4)], [cx, Y(1.46)], [cx - 0.1 * hh, Y(1.4)]], shade(topCol, 0.72), { shade: false, w: ow * 0.8 });
      stroke([[cx, Y(1.5)], [cx + 0.005 * hh, Y(3.4)]], 1.3 * u, '#000', 0.4);
      for (let i = 0; i < 4; i++) { const by = Y(1.85 + i * 0.4); g.fillStyle = o.buttons ?? shade(topCol, 0.7); g.beginPath(); g.arc(cx + 0.03 * hh, by, 2.9 * u, 0, 7); g.fill(); ink(0.9 * u); }
      for (const s of [-1, 1]) stroke([[cx + s * 0.28 * hh, Y(2.7)], [cx + s * 0.5 * hh, Y(2.75)]], 1.3 * u, '#000', 0.3);
    } else if (top === 'hoodie') {
      // v0.17.2 ANGLE-AWARE HOODIE. sv = how far round to the side the camera is, fdx = which way she faces on screen.
      // front: hood ring + drawstrings + kangaroo pocket; 45: all of it slides toward her facing side and compresses, far string hides;
      // side: collar arc, one string, pocket as a diagonal slit, hood bunched behind the neck; back: hood bunched at the nape + centre seam, no strings/pocket. Rib hem on every view.
      const hc2 = shade(topCol, 0.78), sv = vSide, fdx = vDir, wk = 1 - 0.45 * sv, sh = fdx * sv * 0.1 * hh;
      if (isBack || sv > 0.5) {   // hood bunch behind the neck
        const xb = cx - fdx * sv * 0.16 * hh, wb = isBack ? 1 - 0.4 * sv : 0.5;
        part(cr([[xb - 0.3 * hh * wb, Y(1.22)], [xb - 0.34 * hh * wb, Y(1.6)], [xb - 0.2 * hh * wb, Y(1.95)], [xb, Y(2.05)], [xb + 0.2 * hh * wb, Y(1.95)], [xb + 0.34 * hh * wb, Y(1.6)], [xb + 0.3 * hh * wb, Y(1.22)]], true, 5), hc2, { shadeA: 0.2, w: ow * 0.85 });
        stroke(cr([[xb - 0.18 * hh * wb, Y(1.42)], [xb, Y(1.78)], [xb + 0.18 * hh * wb, Y(1.42)]], false, 6), 1.3 * u, '#000', 0.3);
        if (isBack) stroke([[xb, Y(2.05)], [cx, Y(3.38)]], 1.3 * u, '#000', 0.3);   // centre-back seam
      }
      if (!isBack) {
        part(cr([[cx + sh - 0.32 * hh * wk, Y(1.25)], [cx + sh - 0.2 * hh * wk, Y(1.55)], [cx + sh, Y(1.62)], [cx + sh + 0.2 * hh * wk, Y(1.55)], [cx + sh + 0.32 * hh * wk, Y(1.25)]], true, 5), hc2, { shade: false, w: ow * 0.8 });
        for (const sd of [-1, 1]) { const near = sd * fdx >= 0; if (sv > 0.6 && !near) continue;
          const x = cx + sh + sd * 0.07 * hh * wk * (near ? 1 : 0.7), x2 = x + sd * 0.012 * hh * wk;
          stroke([[x, Y(1.6)], [x2, Y(2.1)]], 1.5 * u, '#e9e3d6'); g.fillStyle = '#c9c2b2'; g.beginPath(); g.arc(x2, Y(2.12), 1.9 * u, 0, 7); g.fill(); }
        if (sv < 0.85) {   // kangaroo pocket
          const pc = cx + sh * 0.6, pw = 0.28 * hh * wk;
          stroke([[pc - pw * 0.8, Y(2.55)], [pc + pw * 0.8, Y(2.55)], [pc + pw * 1.1, Y(3.3)], [pc - pw * 1.1, Y(3.3)], [pc - pw * 0.8, Y(2.55)]], 1.4 * u, '#000', 0.32);
          for (const sd of [-1, 1]) stroke([[pc + sd * pw * 0.8, Y(2.6)], [pc + sd * pw * 0.55, Y(2.95)]], 1.2 * u, '#000', 0.25);
        } else stroke([[cx + fdx * 0.2 * hh, Y(2.65)], [cx + fdx * 0.13 * hh, Y(3.0)]], 1.4 * u, '#000', 0.32);   // profile: pocket slit on the front edge
      }
      { const ww = 0.6 * hh * (1 - 0.55 * sv); stroke([[cx - ww, Y(3.25)], [cx + ww, Y(3.25)]], 1.2 * u, '#000', 0.25); for (let i = 0; i <= 14; i++) { const x = cx - ww + (2 * ww * i) / 14; stroke([[x, Y(3.25)], [x, Y(3.38)]], 1 * u, '#000', 0.16); } }   // ribbed hem
    }
  }
  // v0.17.2 necklace that follows the angle (cardigan front view keeps its own): front = V chain + pendant, 45 = slides toward her facing side and narrows, profile = short chain down the chest front + edge-on pendant, back = clasp at the nape.
  if (o.necklace && !(top === 'cardigan' && !vSide && !isBack)) {
    const nc = o.necklace, sv = vSide, fdx = vDir;
    if (isBack) { const xb = cx - fdx * sv * 0.1 * hh; stroke(cr([[xb - 0.15 * hh, Y(1.3)], [xb - 0.07 * hh, Y(1.4)], [xb, Y(1.42)], [xb + 0.07 * hh, Y(1.4)], [xb + 0.15 * hh, Y(1.3)]], false, 6), 1.4 * u, nc); g.fillStyle = nc; g.beginPath(); g.arc(xb, Y(1.42), 1.8 * u, 0, 7); g.fill(); ink(0.7 * u); }
    else { const sh = fdx * sv * 0.17 * hh, wk = 1 - 0.7 * sv; stroke(cr([[cx + sh - 0.17 * hh * wk, Y(1.3)], [cx + sh - 0.1 * hh * wk, Y(1.62)], [cx + sh, Y(1.72)], [cx + sh + 0.1 * hh * wk, Y(1.62)], [cx + sh + 0.17 * hh * wk, Y(1.3)]], false, 6), 1.5 * u, nc);
      g.fillStyle = nc; g.beginPath(); g.ellipse(cx + sh, Y(1.76), 3.2 * u * (1 - 0.6 * sv), 3.2 * u, 0, 0, 7); g.fill(); ink(0.8 * u); }
  }
  if (CR) CR.torso(tp, topCol);
  // chest logo (e.g. LIFEGUARD)
  if (o.logo) {
    const lx = cx + facing * 0.03 * hh;
    if (o.logo.cross) { g.fillStyle = o.logo.col ?? '#d8222c'; const cxx = lx - 0.3 * hh, cyy = Y(1.85), r = 0.075 * hh, t = 0.04 * hh; g.fillRect(cxx - t, cyy - r, 2 * t, 2 * r); g.fillRect(cxx - r, cyy - t, 2 * r, 2 * t); }
    if (o.logo.text) { g.save(); g.fillStyle = o.logo.col ?? '#d8222c'; g.font = `800 ${0.15 * hh}px Arial Black, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.logo.text, lx + 0.02 * hh, Y(2.42)); g.restore(); }
  }
  // hem line of the top
  if (top !== 'tank') stroke([[cx - 0.66 * hh, Y(3.38)], [cx + 0.66 * hh, Y(3.38)]], 1.2 * u, '#000', 0.2);
  if (CR && top !== 'tank') CR.hem();
  if (lod >= 1 && top !== 'tank') { g.save(); g.setLineDash([4 * u, 3 * u]); stroke([[cx - 0.64 * hh, Y(3.3)], [cx + 0.64 * hh, Y(3.3)]], 1 * u, '#fff', 0.35); if (top !== 'tee' && top !== 'hoodie') stroke([[cx + 0.045 * hh, Y(1.55)], [cx + 0.05 * hh, Y(3.3)]], 1 * u, '#fff', 0.3); g.restore(); }   // stitching
  // belt (pants)
  if ((bottom === 'pants' || bottom === 'jeans') && (top === 'tee' || top === 'tank' || top === 'longsleeve')) { /* untucked: no belt */ }

  // front arms (hands over the chest)
  for (const a of arms) if (a.front) hands.push([a, drawArm(a)]);
  // hands hooks (props)
  const pu = 1.55;
  for (const [a, hc] of hands) if (onHand) onHand(p, a.side, hc[0], hc[1], pu, a.front);

  // hair that hangs over the shoulders (drape) sits on the body but behind the face; in a back view the whole hair mass lies over the back
  if (isBack) HR.layer(hairStyle, 'back'); else HR.layer(hairStyle, 'drape');

  // ---------- head ----------
  g.save();
  if (headTilt) { g.translate(hx, Y(1.0)); g.rotate((headTilt * Math.PI) / 180); g.translate(-hx, -Y(1.0)); }
  const hbase = sym(F.head, hx, hh, Y).map(([x, y, c]) => { const dxp = x - hx, near = dxp * facing > 0 ? 1 + 0.05 * Math.abs(facing) : 1 - 0.12 * Math.abs(facing); return [hx + dxp * (facing ? near : 1) + facing * 0.02 * hh * (y - crown < 0.5 * hh ? 0.5 : 1), y, c]; });
  const hp = cr(hbase, true, 5);
  if (CR) CR.antlers();
  // ears
  if (Math.abs(facing) < 0.85) for (const s of [-1, 1]) {
    if (s * facing < -0.5) continue;
    const ex = hx + s * 0.385 * hh * (s * facing > 0 ? 1 + 0.05 * Math.abs(facing) : 1 - 0.12 * Math.abs(facing)), ey = Y(0.52);
    const ep = cr([[ex - s * 0.02 * hh, ey - 0.1 * hh], [ex + s * 0.07 * hh, ey - 0.07 * hh], [ex + s * 0.075 * hh, ey + 0.05 * hh], [ex + s * 0.02 * hh, ey + 0.12 * hh], [ex - s * 0.02 * hh, ey + 0.1 * hh]], true, 4);
    part(ep, skin, { shade: false, w: ow * 0.9 }); stroke([[ex + s * 0.03 * hh, ey - 0.04 * hh], [ex + s * 0.04 * hh, ey + 0.05 * hh]], 1 * u, INK, 0.55);
  }
  if (lod >= 1) stroke(cr([[hx - 0.3 * hh, Y(0.98)], [hx, Y(1.13)], [hx + 0.3 * hh, Y(0.98)]], false, 6), 8 * u, '#1a0a28', 0.14);   // chin shadow on the neck
  part(hp, skin, { shadeA: 0.12, shadeFrom: 0.74, detail: () => { if (lod >= 2) { g.fillStyle = shade(skin, 0.78); g.globalAlpha = 0.16; for (let i = 0; i < 46; i++) { const r1 = Math.sin((i + 1) * 12.9898 + seed * 3.1) * 43758.5453, r2 = Math.sin((i + 1) * 78.233 + seed) * 12345.678, fx = r1 - Math.floor(r1), fy = r2 - Math.floor(r2); g.beginPath(); g.arc(hx + (fx - 0.5) * 0.76 * hh, Y(0.18 + fy * 0.8), 0.9 * u, 0, 7); g.fill(); } g.globalAlpha = 1; stroke(cr([[hx - 0.07 * hh, Y(0.14)], [hx, Y(0.12)], [hx + 0.07 * hh, Y(0.14)]], false, 4), 0.9 * u, shade(skin, 0.7), 0.35); } } });
  if (vSide > 0.85) { // profile: one ear on the side of the head
    const eax = hx - 0.03 * hh * vDir, eay = Y(0.52); part(cr([[eax - 0.055 * hh, eay - 0.09 * hh], [eax + 0.05 * hh, eay - 0.07 * hh], [eax + 0.055 * hh, eay + 0.06 * hh], [eax - 0.01 * hh, eay + 0.11 * hh], [eax - 0.06 * hh, eay + 0.05 * hh]], true, 4), shade(skin, 0.95), { shade: false, w: ow * 0.8 });
    stroke([[eax - 0.02 * hh, eay - 0.04 * hh], [eax + 0.02 * hh, eay + 0.02 * hh]], 1 * u, INK, 0.5);
  }

  // face feature layout
  const fcx = hx + facing * 0.12 * hh * 0.85 + Math.sign(facing || 0) * vSide * 0.15 * hh, ek = 0.5, eyeY = Y(ek), ex = 0.15 * hh * (1 - 0.1 * Math.abs(facing)) * (1 - 0.5 * vSide);
  const fu = u;
  if (CR) { CR.head(hp, fcx, eyeY, ex); CR.coronet(hp); }
  // beard
  if (o.beard) {
    const bd = cr([[hx - 0.385 * hh, Y(0.42)], [hx - 0.38 * hh, Y(0.72)], [hx - 0.27 * hh, Y(1.0)], [hx - 0.1 * hh, Y(1.13)], [hx + 0.1 * hh, Y(1.13)], [hx + 0.27 * hh, Y(1.0)], [hx + 0.38 * hh, Y(0.72)], [hx + 0.385 * hh, Y(0.42)], [hx + 0.3 * hh, Y(0.58)], [hx + 0.17 * hh, Y(0.66)], [hx, Y(0.66)], [hx - 0.17 * hh, Y(0.66)], [hx - 0.3 * hh, Y(0.58)]], true, 4);
    part(bd, o.beard, { shadeA: 0.22, w: ow * 0.9 });
    g.fillStyle = '#7a3a34'; g.beginPath(); g.ellipse(fcx, Y(0.8), 0.07 * hh, 0.028 * hh, 0, 0, 7); g.fill();
    stroke(cr([[fcx - 0.075 * hh, Y(0.8)], [fcx, Y(0.83)], [fcx + 0.075 * hh, Y(0.8)]], false, 4), 1.1 * u, '#3a1412', 0.9);
  }
  // hair / hat
  const hs = hairStyle;
  if (HR.has(hs)) { if (!isBack) HR.layer(hs, 'front'); }
  else if (hs === 'sack') { // v0.17 BAGFACE: burlap sack over the whole head, cinched with rope at the neck, ragged eyeholes (one big, one small), sewn mouth, patch, stains
    const sr = (k) => { let z = (Math.floor(seed * 9973) + k * 7919 + 12345) >>> 0; return () => { z = (z * 1664525 + 1013904223) >>> 0; return z / 4294967296; }; };
    const r1 = sr(1), W = (a) => a * hh, bc = o.hatCol ?? '#a58a5a', dk = shade(bc, 0.55);
    const upper = cr([[hx - W(0.38), Y(1.26)], [hx - W(0.47), Y(0.95)], [hx - W(0.51), Y(0.5)], [hx - W(0.46), Y(0.1)], [hx - W(0.3), Y(-0.2)], [hx - W(0.08), Y(-0.34)], [hx + W(0.16), Y(-0.24)], [hx + W(0.33), Y(-0.1)], [hx + W(0.5), Y(0.2)], [hx + W(0.53), Y(0.6)], [hx + W(0.47), Y(0.95)], [hx + W(0.37), Y(1.26)]], false, 4);
    const hem = []; for (let i = 0; i <= 11; i++) hem.push([hx + W(0.37) - i * W(0.74) / 11, Y(1.26) + W(i % 2 ? 0.07 + 0.05 * r1() : 0.01 * r1())]);   // frayed lower edge
    const sk = [...upper, ...hem];
    part(sk, bc, { shadeA: 0.3, w: ow * 1.05, detail: () => {
      const r = sr(2);
      g.lineWidth = 0.8 * u; g.strokeStyle = '#3a2a14'; for (let i = -12; i <= 12; i++) { g.globalAlpha = 0.1 + 0.05 * ((i + 12) % 3); g.beginPath(); g.moveTo(hx + i * W(0.045), Y(-0.4)); g.lineTo(hx + i * W(0.045) + W(0.02), Y(1.4)); g.stroke(); }   // burlap weave
      for (let j = 0; j < 30; j++) { g.globalAlpha = 0.09 + 0.05 * (j % 2); g.beginPath(); g.moveTo(hx - W(0.6), Y(-0.3 + j * 0.055)); g.lineTo(hx + W(0.6), Y(-0.3 + j * 0.055) + W(0.01)); g.stroke(); } g.globalAlpha = 1;
      for (let i = -5; i <= 5; i++) { const a = hx + i * W(0.075), L = [[a, Y(1.12)], [a + i * W(0.012), Y(0.85)], [a + i * W(0.03), Y(0.5)], [a + i * W(0.045), Y(0.14 - 0.02 * Math.abs(i))]]; stroke(cr(L, false, 5), (1.3 - 0.1 * Math.abs(i) * 0.3) * u, '#000', 0.22 + 0.06 * (1 - Math.abs(i) / 5)); }   // gathered folds fan up from the rope and follow the skull
      for (let k = 0; k < 4; k++) { const x = hx + (r() - 0.5) * W(0.8), y = Y(0.1 + r() * 0.9), gr = g.createRadialGradient(x, y, 0, x, y, W(0.12 + 0.1 * r())); gr.addColorStop(0, 'rgba(70,40,15,0.38)'); gr.addColorStop(1, 'rgba(70,40,15,0)'); g.fillStyle = gr; g.fillRect(x - W(0.25), y - W(0.25), W(0.5), W(0.5)); }   // water and grease stains
      const dgr = g.createLinearGradient(0, Y(0.9), 0, Y(1.3)); dgr.addColorStop(0, 'rgba(10,5,15,0)'); dgr.addColorStop(1, 'rgba(10,5,15,0.5)'); g.fillStyle = dgr; g.fillRect(hx - W(0.6), Y(0.9), W(1.2), W(0.5));   // deep core shadow under the cinch
      g.fillStyle = 'rgba(255,240,200,0.16)'; g.beginPath(); g.ellipse(hx - W(0.26), Y(0.12), W(0.1), W(0.05), -0.5, 0, 7); g.fill();   // small highlight on the raised crown
    } });
    for (let i = 0; i < 4; i++) stroke(cr([[hx + W(0.08 + 0.06 * i), Y(-0.31 + 0.03 * i)], [hx + W(0.16 + 0.06 * i), Y(-0.15 + 0.02 * i)], [hx + W(0.2 + 0.06 * i), Y(0.0)]], false, 4), 1 * u, INK, 0.3);   // crumple lines on the slumped peak
    // ---- v0.17.1 TONS of detail (A): clipped to the sack. Slubs, knots, chunky side seam, faded stencil, slits, scorch, mildew, streaks, tape, second patch, chaff ----
    { const r = sr(10), N = lod >= 1 ? 2.4 : 1; g.save(); trace(sk); g.clip(); g.lineCap = 'round';
      for (let i = 0; i < 170 * N; i++) { const x = hx + (r() - 0.5) * W(1.1), y = Y(-0.35 + r() * 1.7), L = W(0.02 + 0.07 * r()), v = r() < 0.5, dark = r() < 0.6;   // uneven slubs: thick and thin threads
        g.strokeStyle = dark ? 'rgba(45,28,10,' + (0.12 + 0.2 * r()) + ')' : 'rgba(255,235,185,' + (0.1 + 0.18 * r()) + ')'; g.lineWidth = (0.5 + 1.1 * r()) * u; g.beginPath(); g.moveTo(x, y); g.lineTo(v ? x + W(0.006) * (r() - 0.5) : x + L, v ? y + L : y + W(0.006) * (r() - 0.5)); g.stroke(); }
      for (let i = 0; i < 60 * N; i++) { const x = hx + (r() - 0.5) * W(1.0), y = Y(-0.3 + r() * 1.6); g.fillStyle = 'rgba(255,240,200,0.22)'; g.beginPath(); g.ellipse(x, y, W(0.008), W(0.005), r(), 0, 7); g.fill(); g.fillStyle = 'rgba(30,18,6,0.3)'; g.beginPath(); g.ellipse(x + W(0.004), y + W(0.005), W(0.007), W(0.004), r(), 0, 7); g.fill(); }   // raised thread knots
      // chunky side seam down the left: two folded edges, puckered cloth, cross stitches in dark thread
      { const sx = hx - W(0.34); stroke(cr([[sx - W(0.03), Y(-0.15)], [sx - W(0.06), Y(0.5)], [sx - W(0.03), Y(1.2)]], false, 6), 6 * u, shade(bc, 0.7), 0.55); stroke(cr([[sx, Y(-0.15)], [sx - W(0.03), Y(0.5)], [sx, Y(1.2)]], false, 6), 1.3 * u, '#fff0c0', 0.35);
        for (let i = 0; i < 26; i++) { const t = i / 25, y = Y(-0.12 + t * 1.3), x = sx - W(0.03) * Math.sin(t * Math.PI) - W(0.03) * (1 - Math.sin(t * Math.PI)) * 0.3, L = W(0.028 + 0.016 * r()); stroke([[x - L, y - W(0.006)], [x + L * 0.8, y + W(0.008)]], 1.5 * u, '#17100a', 0.85); stroke([[x - L, y + W(0.008)], [x + L * 0.8, y - W(0.006)]], 0.9 * u, '#17100a', 0.5); } }
      // faded stencil lettering, half eaten by stains
      g.save(); g.translate(hx + W(0.02), Y(0.3)); g.rotate(-0.09); g.font = '900 ' + W(0.115) + 'px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(70,35,20,0.34)'; g.fillText('GRAIN', 0, 0); g.font = '800 ' + W(0.05) + 'px Arial, sans-serif'; g.fillText('50 LBS', W(0.02), W(0.07)); g.restore();
      for (let k = 0; k < 3; k++) { const x = hx + (r() - 0.5) * W(0.5), y = Y(0.28 + 0.1 * r()), gr = g.createRadialGradient(x, y, 0, x, y, W(0.1)); gr.addColorStop(0, 'rgba(165,138,90,0.85)'); gr.addColorStop(1, 'rgba(165,138,90,0)'); g.fillStyle = gr; g.fillRect(x - W(0.12), y - W(0.12), W(0.24), W(0.24)); }   // stains scrub the lettering out
      // slits with frayed lips + one ragged hole into the dark
      for (let k = 0; k < 4; k++) { const x = hx + (r() - 0.5) * W(0.8), y = Y(0.0 + r() * 0.95), a = (r() - 0.5) * 1.2, L = W(0.05 + 0.06 * r()), dx = Math.cos(a) * L, dy = Math.sin(a) * L; stroke([[x - dx, y - dy], [x + dx, y + dy]], 2.4 * u, '#0a0508', 0.9);
        for (let j = -3; j <= 3; j++) { const px = x + dx * j / 3.4, py = y + dy * j / 3.4; stroke([[px, py], [px - dy * 0.5 + W(0.01) * (r() - 0.5), py + dx * 0.5 - W(0.012)]], 0.8 * u, dk, 0.8); stroke([[px, py], [px + dy * 0.5, py - dx * 0.5 + W(0.012)]], 0.8 * u, dk, 0.8); } }
      { const hxq = hx + W(0.05), hyq = Y(-0.03), P = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, k = 0.7 + 0.6 * r(); P.push([hxq + Math.cos(a) * W(0.032) * k, hyq + Math.sin(a) * W(0.022) * k]); } g.beginPath(); P.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fillStyle = '#0a0508'; g.fill(); g.lineWidth = 1.2 * u; g.strokeStyle = dk; g.stroke(); }
      // scorch marks (burn ring, black core) and mildew speckle
      for (const [bx, by, br] of [[0.3, 0.55, 0.05], [-0.18, 0.12, 0.03]]) { const x = hx + W(bx), y = Y(by), gr = g.createRadialGradient(x, y, 0, x, y, W(br * 2.2)); gr.addColorStop(0, 'rgba(10,5,2,0.8)'); gr.addColorStop(0.45, 'rgba(40,20,6,0.55)'); gr.addColorStop(1, 'rgba(40,20,6,0)'); g.fillStyle = gr; g.fillRect(x - W(0.2), y - W(0.2), W(0.4), W(0.4)); }
      for (let i = 0; i < 70 * N; i++) { const x = hx + (r() - 0.5) * W(0.95), y = Y(0.7 + r() * 0.55); g.fillStyle = 'rgba(70,95,60,' + (0.15 + 0.3 * r()) + ')'; g.beginPath(); g.arc(x, y, (0.4 + 0.9 * r()) * u, 0, 7); g.fill(); }
      for (let i = 0; i < 16; i++) { const x = hx + (r() - 0.5) * W(1.0), L = W(0.15 + 0.5 * r()); stroke([[x, Y(-0.4)], [x + W(0.01) * (r() - 0.5), Y(-0.4) + L]], (0.8 + r() * 1.6) * u, 'rgba(60,40,18,1)', 0.08 + 0.1 * r()); }   // rain and dirt streaks from the crown
      // masking tape strip across the crown + a second, darker canvas patch low on the right
      g.save(); g.translate(hx - W(0.12), Y(0.02)); g.rotate(-0.55); g.fillStyle = 'rgba(225,205,150,0.78)'; g.fillRect(-W(0.13), -W(0.03), W(0.26), W(0.06)); g.strokeStyle = 'rgba(60,40,10,0.7)'; g.lineWidth = 0.9 * u; g.strokeRect(-W(0.13), -W(0.03), W(0.26), W(0.06)); for (let i = 0; i < 6; i++) stroke([[-W(0.12) + i * W(0.045), -W(0.02)], [-W(0.12) + i * W(0.045), W(0.02)]], 0.6 * u, '#6a5020', 0.25); g.restore();
      { const px = hx - W(0.24), py = Y(1.03), pw = W(0.075), pq = [[px - pw, py - pw * 0.7], [px + pw * 0.8, py - pw * 0.9], [px + pw, py + pw * 0.7], [px - pw * 0.9, py + pw]]; part(pq, '#4a5a44', { shadeA: 0.25, w: ow * 0.6, detail: () => { for (let i = 0; i < 8; i++) stroke([[px - pw, py - pw * 0.8 + i * pw * 0.24], [px + pw, py - pw * 0.8 + i * pw * 0.24]], 0.6 * u, '#000', 0.25); } });
        for (let i = 0; i < 12; i++) { const t = i / 12, m = [pq[i % 4][0] + (pq[(i + 1) % 4][0] - pq[i % 4][0]) * ((i / 4) % 1), pq[i % 4][1] + (pq[(i + 1) % 4][1] - pq[i % 4][1]) * ((i / 4) % 1)]; stroke([[m[0] - W(0.01), m[1] - W(0.01)], [m[0] + W(0.01), m[1] + W(0.01)]], 1 * u, '#14100a', 0.8); } }
      g.restore();
      for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI, x = hx + Math.cos(a) * W(0.37), y = Y(1.27) + W(0.04 + 0.08 * r()); if (i % 2) stroke(cr([[x, y - W(0.03)], [x + W(0.02) * (r() - 0.5), y + W(0.04)], [x + W(0.05) * (r() - 0.5), y + W(0.09 + 0.06 * r())]], false, 4), 0.9 * u, '#8a6a3a', 0.8); }   // loose chaff and threads at the hem
      for (let i = 0; i < 9; i++) { const x = hx + (r() - 0.5) * W(0.5), y = Y(-0.3 + 0.06 * r()); stroke(cr([[x, y + W(0.02)], [x + W(0.03) * (r() - 0.5), y - W(0.03)], [x + W(0.06) * (r() - 0.5), y - W(0.07 + 0.05 * r())]], false, 4), 0.9 * u, '#8a6a3a', 0.8); }   // straw poking out of the slumped peak
    }
    // patch sewn on the upper right, with crude stitches
    { const px = hx + W(0.27), py = Y(0.12), pw = W(0.11), pq = [[px - pw, py - pw * 0.9], [px + pw * 0.9, py - pw], [px + pw, py + pw * 0.8], [px - pw * 0.8, py + pw]]; part(pq, shade(bc, 0.78), { shadeA: 0.2, w: ow * 0.6 });
      for (let i = 0; i < 4; i++) { const t = (i + 0.5) / 4; for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0]]) { const m = [pq[a][0] + (pq[b][0] - pq[a][0]) * t, pq[a][1] + (pq[b][1] - pq[a][1]) * t]; stroke([[m[0] - W(0.012), m[1] - W(0.012)], [m[0] + W(0.012), m[1] + W(0.012)]], 1 * u, '#14100a', 0.8); } } }
    if (!isBack) {
      const rr = sr(3);
      for (const side of [-1, 1]) { if (vSide > 0.9 && side * (facing >= 0 ? 1 : -1) < 0) continue;   // ragged eyeholes: left one big and torn, right one small and cut cleaner (asymmetry)
        const x = fcx + side * ex, y = eyeY + (side > 0 ? -W(0.012) : W(0.01)), rx = W(side < 0 ? 0.125 : 0.095), ry = W(side < 0 ? 0.105 : 0.082), P = [];
        for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, k = 0.85 + 0.3 * rr() + (i % 2 ? 0.1 : -0.05); P.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
        g.beginPath(); P.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fillStyle = '#07030a'; g.fill(); g.lineWidth = 1.6 * u; g.strokeStyle = INK; g.stroke();
        for (let i = 0; i < 9; i++) { const q = P[(i * 5) % 12], a = Math.atan2(q[1] - y, q[0] - x); stroke([[q[0], q[1]], [q[0] + Math.cos(a) * W(0.03 + 0.04 * rr()), q[1] + Math.sin(a) * W(0.03 + 0.04 * rr()) + W(0.01)]], 0.9 * u, dk, 0.9); }   // frayed threads round the cut
        for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283 + 0.3; stroke([[x + Math.cos(a) * rx * 1.25, y + Math.sin(a) * ry * 1.25], [x + Math.cos(a) * rx * 1.7, y + Math.sin(a) * ry * 1.7]], 0.8 * u, '#000', 0.3); }   // radial strain creases round the hole
        const t0 = [x + side * rx * 0.5, y + ry * 0.9]; stroke(cr([t0, [t0[0] + side * W(0.01), t0[1] + W(0.12)], [t0[0] + side * W(0.005), t0[1] + W(0.26)]], false, 5), 2.4 * u, '#2a1a0a', 0.5);   // dark tear stain running down the burlap
      }
      if (vSide < 0.75) { // crude sewn mouth: thick thread, cross stitches, loose end hanging
        const mx2 = fcx + facing * W(0.03), my2 = Y(0.8), mw = W(0.2) * (1 - 0.4 * vSide), M = cr([[mx2 - mw, my2 + W(0.03)], [mx2 - mw * 0.5, my2 - W(0.008)], [mx2, my2 + W(0.012)], [mx2 + mw * 0.55, my2 - W(0.012)], [mx2 + mw, my2 + W(0.05)]], false, 6);
        stroke(M, 4.5 * u, '#0a0508', 0.85); stroke(M, 1.4 * u, '#6a5a3a', 0.5);
        for (let i = 0; i < 8; i++) { const q = M[Math.min(M.length - 1, 2 + i * 3)], L = W(0.04 + 0.06 * rr()); stroke([[q[0] - W(0.006), q[1] - L], [q[0] + W(0.008), q[1] + L]], 1.7 * u, '#14100a', 0.95); }
        const e = M[M.length - 1]; stroke(cr([e, [e[0] + W(0.03), e[1] + W(0.08)], [e[0] + W(0.01), e[1] + W(0.19)]], false, 5), 1.5 * u, '#14100a', 0.9); }
      // ---- (B) round the face features: pucker folds, thick torn eyehole rims, grease and dirt halo, mouth wear ----
      { const r = sr(20), mx3 = fcx + facing * W(0.03), my3 = Y(0.8), mw3 = W(0.2) * (1 - 0.4 * vSide);
        for (const side of [-1, 1]) { if (vSide > 0.9 && side * (facing >= 0 ? 1 : -1) < 0) continue; const x = fcx + side * ex, y = eyeY, rx = W(side < 0 ? 0.125 : 0.095), ry = W(side < 0 ? 0.105 : 0.082);
          for (let k = 0; k < 4; k++) { const P = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * 6.283; P.push([x + Math.cos(a) * rx * (1.5 + 0.34 * k + 0.1 * r()), y + Math.sin(a) * ry * (1.5 + 0.34 * k + 0.1 * r())]); } stroke(cr(P, true, 3), (1.1 - 0.15 * k) * u, '#000', 0.26 - 0.04 * k); }   // fabric pulled tight round the hole: contour rings
          const rim = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, k = 1.02 + 0.2 * r(); rim.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); } stroke(cr(rim, true, 3), 3.2 * u, shade(bc, 0.5), 0.8); stroke(rim.map(([a, b]) => [a, b - W(0.006)]), 1 * u, '#ffeec0', 0.3);   // thick torn rim with a lit lip
          for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283 + 0.2, q = [x + Math.cos(a) * rx * 1.15, y + Math.sin(a) * ry * 1.15]; stroke([q, [q[0] + Math.cos(a + 0.3) * W(0.025), q[1] + Math.sin(a + 0.3) * W(0.025)]], 0.8 * u, '#3a2a14', 0.7); }
          const gr = g.createRadialGradient(x, y + W(0.04), 0, x, y + W(0.04), rx * 2.2); gr.addColorStop(0, 'rgba(25,12,5,0.4)'); gr.addColorStop(1, 'rgba(25,12,5,0)'); g.fillStyle = gr; g.fillRect(x - rx * 2.4, y - ry * 2, rx * 4.8, ry * 5);   // soot and grease halo
          for (let i = 0; i < 5; i++) { const q = [x + (r() - 0.5) * rx * 1.6, y + ry * (1.1 + 0.3 * r())]; stroke([q, [q[0] + W(0.004) * (r() - 0.5), q[1] + W(0.05 + 0.1 * r())]], 1.1 * u, '#2a1a0a', 0.38); } }
        if (vSide < 0.75) { for (let i = 0; i < 9; i++) { const t = i / 8, x = mx3 - mw3 + t * mw3 * 2; stroke([[x, my3 - W(0.06 + 0.02 * r())], [x + W(0.01) * (r() - 0.5), my3 - W(0.02)]], 0.8 * u, '#000', 0.3); stroke([[x, my3 + W(0.05)], [x + W(0.01), my3 + W(0.08 + 0.02 * r())]], 0.8 * u, '#000', 0.26); }   // cloth puckers where the thread bites
          const gr = g.createLinearGradient(0, my3 - W(0.04), 0, my3 + W(0.28)); gr.addColorStop(0, 'rgba(30,15,6,0.5)'); gr.addColorStop(1, 'rgba(30,15,6,0)'); g.fillStyle = gr; g.fillRect(mx3 - mw3 * 1.1, my3 - W(0.04), mw3 * 2.2, W(0.32));   // dark grease drool-stain under the mouth
          for (let k = 0; k < 3; k++) { const x = mx3 - mw3 * 0.5 + k * mw3 * 0.5 + W(0.02) * (r() - 0.5); stroke([[x, my3 + W(0.03)], [x + W(0.005), my3 + W(0.12 + 0.12 * r())]], 1.4 * u, '#22140a', 0.45); }
          g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(mx3 - mw3 * 0.3, my3 - W(0.004), W(0.03), W(0.006), 0.1, 0, 7); g.fill(); } }
    }
    // rope cinched round the neck: twist lines, knot, two frayed ends
    { const ry0 = Y(1.14), rw = W(0.37), R = cr([[hx - rw, ry0 - W(0.01)], [hx - rw * 0.5, ry0 + W(0.05)], [hx + rw * 0.5, ry0 + W(0.05)], [hx + rw, ry0 - W(0.01)]], false, 6);
      stroke(R, 7.5 * u, '#17100a', 0.95); stroke(R, 5 * u, '#8a6a3a', 1); for (let i = 1; i < R.length - 1; i += 1) stroke([[R[i][0] - W(0.008), R[i][1] - W(0.02)], [R[i][0] + W(0.008), R[i][1] + W(0.02)]], 1.1 * u, '#3a2a14', 0.75);
      stroke(R.map(([a, b]) => [a, b - W(0.012)]), 1.2 * u, '#ffe8b0', 0.3);
      for (let i = 0; i < 40; i++) { const k = i / 39, x = R[0][0] + (R[R.length - 1][0] - R[0][0]) * k, yy = R[Math.min(R.length - 1, Math.round(k * (R.length - 1)))][1]; stroke([[x, yy - W(0.018)], [x + W(0.012) * (i % 2 ? 1 : -1), yy - W(0.03 + 0.02 * ((i * 7) % 5) / 5)]], 0.7 * u, '#8a6a3a', 0.7); }   // frayed fibres standing off the rope
      for (let i = 0; i < 16; i++) { const x = hx - W(0.33) + i * W(0.044), y0 = Y(1.0 + 0.02 * Math.sin(i)); stroke(cr([[x, y0], [x + W(0.006), y0 + W(0.05)], [x, y0 + W(0.095)]], false, 4), 0.9 * u, '#000', 0.28); }   // cloth bunching in wrinkles above the rope
      stroke(R.map(([a, b]) => [a, b + W(0.032)]), 5 * u, '#000', 0.2);   // shadow the rope throws on the sack
      if (!isBack) { const kx = hx + W(0.12), ky = ry0 + W(0.06); g.beginPath(); g.ellipse(kx, ky, W(0.04), W(0.032), 0, 0, 7); g.fillStyle = '#8a6a3a'; g.fill(); g.lineWidth = ow * 0.5; g.strokeStyle = INK; g.stroke();
        for (const dx of [-1, 1]) stroke(cr([[kx, ky], [kx + dx * W(0.03), ky + W(0.09)], [kx + dx * W(0.05), ky + W(0.2)]], false, 5), 3 * u, '#8a6a3a', 1); } }
  }
  else if (hs === 'beanie') {
    const bc = o.hatCol ?? '#4a7fb0';
    const dome = cr([[hx - 0.41 * hh, Y(0.27)], [hx - 0.43 * hh, Y(0.08)], [hx - 0.3 * hh, Y(-0.17)], [hx, Y(-0.27)], [hx + 0.3 * hh, Y(-0.17)], [hx + 0.43 * hh, Y(0.08)], [hx + 0.41 * hh, Y(0.27)]], true, 4);
    part(dome, bc, { shadeA: 0.22, detail: () => { for (let i = -5; i <= 5; i++) stroke([[hx + i * 0.075 * hh, Y(-0.3)], [hx + i * 0.085 * hh, Y(0.1)]], 1 * u, '#000', 0.13); } });
    const cuff = [[hx - 0.44 * hh, Y(0.07)], [hx + 0.44 * hh, Y(0.07)], [hx + 0.42 * hh, Y(0.3)], [hx - 0.42 * hh, Y(0.3)]];
    part(cuff, shade(bc, 0.92), { shadeA: 0.2, detail: () => { for (let i = -6; i <= 6; i++) stroke([[hx + i * 0.07 * hh, Y(0.07)], [hx + i * 0.07 * hh, Y(0.3)]], 1.1 * u, '#000', 0.2); } });
    if (o.hatPatch) { part([[hx - 0.09 * hh, Y(0.11)], [hx + 0.09 * hh, Y(0.11)], [hx + 0.09 * hh, Y(0.27)], [hx - 0.09 * hh, Y(0.27)]], o.hatPatch, { shade: false, w: ow * 0.8 }); stroke([[hx - 0.05 * hh, Y(0.19)], [hx + 0.05 * hh, Y(0.19)]], 1.2 * u, INK, 0.7); }
  } else if (hs === 'cap') {
    const bc = o.hatCol ?? '#c8382e';
    part(cr([[hx - 0.41 * hh, Y(0.25)], [hx - 0.42 * hh, Y(0.04)], [hx - 0.2 * hh, Y(-0.15)], [hx + 0.2 * hh, Y(-0.15)], [hx + 0.42 * hh, Y(0.04)], [hx + 0.41 * hh, Y(0.25)]], true, 4), bc, { shadeA: 0.2 });
    part([[hx - 0.44 * hh, Y(0.22)], [hx + 0.44 * hh, Y(0.22)], [hx + 0.5 * hh, Y(0.32)], [hx - 0.5 * hh, Y(0.32)]], shade(bc, 0.78), { shade: false });
  }

  // eyes + brows
  const F2 = FACE[expr] || FACE.neutral;
  const bl = blink === true ? 1 : Number(blink) || 0;
  let ekind = F2.eye; if (bl >= 1 && !['happy', 'squeeze', 'spiral'].includes(ekind)) ekind = 'dash'; else if (bl > 0 && ['open', 'small', 'dot'].includes(ekind)) ekind = 'lid';
  for (const side of [-1, 1]) {
    if (vSide > 0.9 && side * (facing >= 0 ? 1 : -1) < 0) continue;   // profile: only the near eye
    const x = fcx + side * ex, y = eyeY, w = 0.078 * hh, h = ekind === 'small' ? 0.05 * hh : 0.063 * hh;
    const ls = Math.max(-1, Math.min(1, look)) * 0.03 * hh;
    const sdir = side;
    if (hs === 'sack' && isBack) continue;
    if (hs === 'sack') { // v0.17: no cartoon eyes under the sack, only a dim pinprick glint deep in each hole (left one low and wide, right one small), a faint red wet rim
      const gx = x + ls * 0.8, gy = y + (side < 0 ? 0.012 * hh : -0.004 * hh), gw = (side < 0 ? 0.03 : 0.02) * hh;
      g.fillStyle = 'rgba(190,60,50,0.55)'; g.beginPath(); g.ellipse(gx, gy + 0.03 * hh, gw * 2.4, gw * 0.6, 0, 0, Math.PI); g.fill();
      g.fillStyle = 'rgba(235,235,215,0.9)'; g.beginPath(); g.ellipse(gx, gy, gw, gw * 1.15, 0, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(gx + ls * 0.2, gy, gw * 0.45, 0, 7); g.fill(); continue; }
    switch (ekind) {
      case 'open': case 'small': case 'lid': case 'dot': {
        const half = ekind === 'lid';
        const irisCol = o.eyeCol ?? (frameKey === 'f' ? '#4a2e22' : '#5a3a26');
        g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fillStyle = '#fbfbf8'; g.fill();
        g.save(); g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.clip();
        { const ir = (ekind === 'small' ? 0.036 : 0.045) * hh, ix = x + ls * 0.6, iy = y + 0.004 * hh;
          g.fillStyle = irisCol; g.beginPath(); g.ellipse(ix, iy, ir * 0.95, ir * 1.12, 0, 0, 7); g.fill();
          g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.ellipse(ix, iy + ir * 0.55, ir * 0.7, ir * 0.38, 0, 0, 7); g.fill();
          g.lineWidth = 1 * u; g.strokeStyle = INK; g.beginPath(); g.ellipse(ix, iy, ir * 0.95, ir * 1.12, 0, 0, 7); g.stroke();
          if (lod >= 2) { g.save(); g.strokeStyle = shade(irisCol, 0.55); g.globalAlpha = 0.5; g.lineWidth = 0.8 * u; for (let r = 0; r < 12; r++) { const a = (r / 12) * 6.283 + 0.3; g.beginPath(); g.moveTo(ix + Math.cos(a) * ir * 0.55, iy + Math.sin(a) * ir * 0.66); g.lineTo(ix + Math.cos(a) * ir * 0.92, iy + Math.sin(a) * ir * 1.08); g.stroke(); }
            g.globalAlpha = 0.45; g.lineWidth = 2 * u; g.strokeStyle = shade(irisCol, 0.4); g.beginPath(); g.ellipse(ix, iy, ir * 0.88, ir * 1.04, 0, 0, 7); g.stroke(); g.restore(); }
          g.fillStyle = INK; g.beginPath(); g.ellipse(ix, iy, ir * 0.48, ir * 0.58, 0, 0, 7); g.fill();
          g.fillStyle = '#fff'; g.beginPath(); g.arc(ix - ir * 0.34, iy - ir * 0.4, ir * 0.27, 0, 7); g.fill();
          g.beginPath(); g.arc(ix + ir * 0.3, iy + ir * 0.3, ir * 0.11, 0, 7); g.fill(); }
        g.fillStyle = 'rgba(40,16,40,0.16)'; g.fillRect(x - w, y - h, 2 * w, h * 0.5);
        g.restore();
        g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.lineWidth = 1.3 * u; g.strokeStyle = INK; g.stroke();
        stroke(cr([[x - w * 0.8, y + h * 0.78], [x, y + h + 1.6 * u], [x + w * 0.8, y + h * 0.78]], false, 5), 1 * u, INK, 0.28);
        if (half) { g.save(); g.beginPath(); g.ellipse(x, y, w + 0.6 * u, h + 0.6 * u, 0, 0, 7); g.clip(); g.fillStyle = skin; g.fillRect(x - w - 3, y - h - 3, 2 * w + 6, h * 1.05); g.restore(); stroke([[x - w - 1.5 * u, y - 0.012 * hh], [x + w + 1.5 * u, y - 0.012 * hh]], 2 * u); }
        else stroke(cr([[x - w - 0.5 * u, y - 0.004 * hh], [x - w * 0.4, y - h - 0.8 * u], [x + w * 0.4, y - h - 0.8 * u], [x + w + 0.5 * u, y - 0.004 * hh]], false, 5), 2.5 * u);
        if (frameKey === 'f') { stroke([[x + sdir * w, y - 0.01 * hh], [x + sdir * (w + 0.03 * hh), y - 0.035 * hh]], 1.6 * u); }
        if (lod >= 1 && !half) { // close-up: lid crease, lower-lid line, lashes at the outer corner
          stroke(cr([[x - w * 0.8, y - h - 0.016 * hh], [x, y - h - 0.03 * hh], [x + w * 0.8, y - h - 0.016 * hh]], false, 5), 1 * u, INK, 0.3);
          stroke(cr([[x - w * 0.7, y + h + 0.012 * hh], [x, y + h + 0.026 * hh], [x + w * 0.7, y + h + 0.012 * hh]], false, 5), 0.9 * u, INK, 0.16);
          const nl = frameKey === 'f' ? (lod >= 2 ? 4 : 3) : (lod >= 2 ? 2 : 0);
          for (let q2 = 0; q2 < nl; q2++) { const t2 = 0.55 + q2 * 0.14; stroke([[x + sdir * w * t2, y - h * (1 - 0.1 * q2) - 0.2 * u], [x + sdir * (w * t2 + 0.026 * hh), y - h - (0.022 + 0.006 * q2) * hh]], 1.3 * u, INK, 0.85); }
        }
        break;
      }
      case 'void': { // solid black eye with a tiny pale pupil that follows 'look'
        const vw = 0.105 * hh, vh = 0.135 * hh; g.beginPath(); g.ellipse(x, y, vw, vh, 0, 0, 7); g.fillStyle = '#050507'; g.fill(); g.lineWidth = 1.6 * u; g.strokeStyle = INK; g.stroke();
        g.fillStyle = '#f2f2ee'; g.beginPath(); g.arc(x + ls * 1.2, y + 0.01 * hh, 0.017 * hh, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(x - vw * 0.42, y - vh * 0.5, vw * 0.2, vh * 0.12, -0.6, 0, 7); g.fill(); if (CR) CR.eye(x, y, vw, vh, ls); break; }
      case 'happy': stroke(cr([[x - w, y + 0.02 * hh], [x, y - 0.04 * hh], [x + w, y + 0.02 * hh]], false, 6), 2.2 * u); break;
      case 'dash': stroke([[x - w, y], [x + w, y]], 2.2 * u); break;
      case 'squeeze': stroke([[x + side * w, y - 0.045 * hh], [x - side * w, y], [x + side * w, y + 0.045 * hh]], 2.2 * u); break;
      case 'shock': g.beginPath(); g.arc(x, y, 0.1 * hh, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.8 * u; g.strokeStyle = INK; g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(x + ls * 0.8, y + 0.005 * hh, 0.028 * hh, 0, 7); g.fill(); break;
      case 'spiral': { const s = []; for (let t = 1; t < 16; t++) s.push([x + Math.cos(t * 0.9) * t * 0.0055 * hh, y + Math.sin(t * 0.9) * t * 0.0055 * hh]); stroke(s, 1.8 * u); break; }
    }
    if (o.noBrows) continue;
    const [dI, dO] = F2.brow, by = Y(0.37);
    const bx0 = x - side * 0.118 * hh, bx1 = x + side * 0.125 * hh;
    const fem = frameKey === 'f', th = (fem ? 0.024 : 0.037) * hh * (o.browThick ?? 1);
    const raise = (['smile', 'smirk', 'lick'].includes(expr) && side === 1) ? -0.024 * hh : 0; // one cocked brow
    const shk = ekind === 'shock';
    const iy = shk ? by - 0.055 * hh : by + dI * 1.35 * u + raise * 0.5, oy = shk ? by - 0.062 * hh : by + dO * 1.35 * u + raise;
    const angry = dI > 1.5;
    const arch = (shk ? 0.024 : fem ? 0.02 : 0.015) * hh * (angry ? 0.35 : 1);
    const cxm = bx0 + (bx1 - bx0) * 0.56, cym = (iy + oy) / 2 - arch * 2;
    const bcol = o.browCol ?? mix(hairCol, '#3a2216', 0.62);
    const qb = (p0, c, p1, t) => (1 - t) * (1 - t) * p0 + 2 * (1 - t) * t * c + t * t * p1;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath(); g.moveTo(bx0, iy - th * 0.5); g.quadraticCurveTo(cxm, cym - th * 0.62, bx1, oy); g.quadraticCurveTo(cxm, cym + th * 0.5, bx0, iy + th * 0.5); g.closePath();
    g.fillStyle = bcol; g.fill(); g.lineWidth = 1.3 * u; g.strokeStyle = bcol; g.stroke();
    // hair flicks: short lighter ticks along the brow, angled outward
    g.strokeStyle = 'rgba(255,255,255,0.2)'; g.lineWidth = 0.8 * u;
    for (const t of (lod >= 2 ? [0.1, 0.18, 0.28, 0.38, 0.48, 0.58, 0.68, 0.76, 0.86] : lod >= 1 ? [0.14, 0.26, 0.38, 0.5, 0.62, 0.76] : [0.18, 0.38, 0.58, 0.76])) { const px = qb(bx0, cxm, bx1, t), py = qb(iy, cym, oy, t) - th * 0.12 * (1 - t); g.beginPath(); g.moveTo(px, py + th * 0.12); g.lineTo(px + side * 0.014 * hh, py - th * 0.12); g.stroke(); }
    g.restore();
  }
  // nose
  if (!o.noNose) { const nx = fcx + facing * 0.035 * hh, ny0 = Y(0.5), ny1 = Y(0.65), dir = facing >= 0 ? (facing === 0 ? 0.5 : 1) : -1;
    stroke(cr([[nx, ny0 + 0.02 * hh], [nx + dir * 0.012 * hh, ny1 - 0.03 * hh], [nx + dir * 0.045 * hh, ny1], [nx + dir * 0.02 * hh, ny1 + 0.016 * hh]], false, 5), 1.5 * u, INK, 0.9); }
  if (!o.noNose) { const nx = fcx + facing * 0.035 * hh, ny = Y(0.65), dir = facing >= 0 ? (facing === 0 ? 0.5 : 1) : -1;
    g.fillStyle = 'rgba(120,50,40,0.28)'; g.beginPath(); g.ellipse(nx + dir * 0.03 * hh, ny + 0.012 * hh, 0.02 * hh, 0.009 * hh, 0, 0, 7); g.fill();
    stroke(cr([[nx - 0.03 * hh, ny + 0.022 * hh], [nx + dir * 0.012 * hh, ny + 0.034 * hh]], false, 4), 1.2 * u, INK, 0.3);
    if (!o.beard && !o.noBlush) for (const s2 of [-1, 1]) { g.fillStyle = 'rgba(232,96,96,0.17)'; g.beginPath(); g.ellipse(fcx + s2 * 0.25 * hh * (1 - 0.1 * Math.abs(facing)), Y(0.7), 0.075 * hh, 0.04 * hh, 0, 0, 7); g.fill(); } }
  // mouth
  { const mx = fcx + facing * 0.03 * hh, my = Y(0.78), k = 1; const m = F2.mouth; const sw = 2 * u; const lipCol = o.beard ? '#3a1412' : INK;
    const LIP = o.lip ?? (o.beard ? '#3a1412' : frameKey === 'f' ? '#7a2e38' : '#5a2428');
    /** tapered lip line: thick in the middle, pointed corners. cy = control height (depth of the curve), th = thickness */
    const lipLine = (x0, y0, x1, y1, cy, th, col = lipCol) => { const cxm = (x0 + x1) / 2; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cxm, cy, x1, y1); g.quadraticCurveTo(cxm, cy - th * 2, x0, y0); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 0.8 * u; g.lineJoin = 'round'; g.strokeStyle = col; g.stroke(); };
    const corner = (x, y) => { g.fillStyle = lipCol; g.beginPath(); g.arc(x, y, 1.1 * u, 0, 7); g.fill(); };
    /** open "D" mouth path: gently bowed upper lip, deep rounded lower lip */
    const openPath = (rw, rh, lift = 0) => { g.beginPath(); g.moveTo(mx - rw, my - 0.012 * hh - lift); g.quadraticCurveTo(mx, my + 0.012 * hh - lift, mx + rw, my - 0.012 * hh - lift); g.bezierCurveTo(mx + rw * 0.92, my + rh * 1.35, mx - rw * 0.92, my + rh * 1.35, mx - rw, my - 0.012 * hh - lift); g.closePath(); };
    switch (m) {
      case 'dash': lipLine(mx - 0.07 * hh, my + 0.002 * hh, mx + 0.07 * hh, my - 0.006 * hh, my + 0.004 * hh, 0.0065 * hh); corner(mx - 0.07 * hh, my + 0.002 * hh); corner(mx + 0.07 * hh, my - 0.006 * hh); break;
      case 'frown': lipLine(mx - 0.075 * hh, my + 0.016 * hh, mx + 0.075 * hh, my + 0.016 * hh, my - 0.014 * hh, 0.0045 * hh); stroke(cr([[mx - 0.03 * hh, my + 0.03 * hh], [mx, my + 0.036 * hh], [mx + 0.03 * hh, my + 0.03 * hh]], false, 4), 1.2 * u, INK, 0.28); break;
      case 'smirk': lipLine(mx - 0.07 * hh, my + 0.004 * hh, mx + 0.09 * hh, my - 0.022 * hh, my + 0.035 * hh, 0.005 * hh); corner(mx + 0.09 * hh, my - 0.022 * hh); stroke(cr([[mx + 0.1 * hh, my - 0.034 * hh], [mx + 0.112 * hh, my - 0.018 * hh], [mx + 0.1 * hh, my - 0.006 * hh]], false, 4), 1.2 * u, lipCol, 0.55); break;
      case 'smile': lipLine(mx - 0.085 * hh, my - 0.012 * hh, mx + 0.085 * hh, my - 0.012 * hh, my + 0.06 * hh, 0.0085 * hh); stroke(cr([[mx - 0.03 * hh, my + 0.034 * hh], [mx, my + 0.042 * hh], [mx + 0.03 * hh, my + 0.034 * hh]], false, 4), 1.2 * u, INK, 0.25); break;
      case 'smileWide': lipLine(mx - 0.12 * hh, my - 0.022 * hh, mx + 0.12 * hh, my - 0.022 * hh, my + 0.095 * hh, 0.0085 * hh); stroke(cr([[mx - 0.045 * hh, my + 0.05 * hh], [mx, my + 0.06 * hh], [mx + 0.045 * hh, my + 0.05 * hh]], false, 4), 1.2 * u, INK, 0.25); break;
      case 'grin': case 'laugh': {
        const lg = m === 'laugh', rw = (lg ? 0.135 : 0.105) * hh, rh = (lg ? 0.1 : 0.068) * hh;
        openPath(rw, rh); g.fillStyle = '#5a1e28'; g.fill();
        g.save(); openPath(rw, rh); g.clip();
        g.fillStyle = '#fbfbf6'; g.fillRect(mx - rw, my - 0.03 * hh, 2 * rw, lg ? 0.05 * hh : 0.04 * hh); // upper teeth
        g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(mx - rw, my + (lg ? 0.016 : 0.008) * hh, 2 * rw, 1.2 * u);
        g.fillStyle = '#d9626f'; g.beginPath(); g.ellipse(mx, my + rh * 1.0, rw * 0.62, rh * 0.5, 0, 0, 7); g.fill(); // tongue
        g.strokeStyle = 'rgba(120,30,50,0.55)'; g.lineWidth = 1 * u; g.beginPath(); g.moveTo(mx, my + rh * 0.6); g.lineTo(mx, my + rh * 1.0); g.stroke();
        g.fillStyle = 'rgba(40,0,10,0.35)'; g.fillRect(mx - rw, my - 0.03 * hh, 2 * rw, 0.006 * hh); // shadow under upper lip
        g.restore();
        openPath(rw, rh); ink(1.9 * u);
        stroke(cr([[mx - rw, my - 0.012 * hh], [mx, my + 0.012 * hh], [mx + rw, my - 0.012 * hh]], false, 6), 2.8 * u, lipCol); // heavier upper lip
        corner(mx - rw, my - 0.012 * hh); corner(mx + rw, my - 0.012 * hh); break; }
      case 'creepSmile': { // far too wide, far too many teeth, perfectly even
        const W = 0.335 * hh, cy0 = Y(0.7), dep = 0.2 * hh, cxm = fcx + facing * 0.02 * hh;
        const lens = () => { g.beginPath(); g.moveTo(cxm - W, cy0 - 0.04 * hh); g.quadraticCurveTo(cxm, cy0 + 0.1 * hh, cxm + W, cy0 - 0.04 * hh); g.quadraticCurveTo(cxm, cy0 + dep * 2 + 0.02 * hh, cxm - W, cy0 - 0.04 * hh); g.closePath(); };
        lens(); g.fillStyle = '#12060a'; g.fill();
        g.save(); lens(); g.clip();
        const N = 17, tw = (2 * W) / N, topY = (x) => { const t = (x - (cxm - W)) / (2 * W); return (1 - t) * (1 - t) * (cy0 - 0.04 * hh) + 2 * (1 - t) * t * (cy0 + 0.1 * hh) / 2 * 2 / 2 * 1 + t * t * (cy0 - 0.04 * hh) ; };
        const qy = (p0, c, p1, t) => (1 - t) * (1 - t) * p0 + 2 * (1 - t) * t * c + t * t * p1;
        for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, tm = (t0 + t1) / 2, x0 = cxm - W + i * tw;
          const yt = qy(cy0 - 0.04 * hh, cy0 + 0.1 * hh, cy0 - 0.04 * hh, tm), yb = qy(cy0 - 0.04 * hh, cy0 + dep * 2 + 0.02 * hh, cy0 - 0.04 * hh, tm);
          const mid = (yt + yb) / 2, gap = 0.012 * hh, th = Math.min(0.062 * hh, (yb - yt) * 0.4) ;
          if (CR) { CR.tooth(i, N, x0, tw, yt, yb); continue; }
          g.fillStyle = '#f4f1e6'; g.beginPath(); g.roundRect(x0 + 0.4 * u, yt - 2 * u, tw - 0.8 * u, th + 2 * u, [0, 0, 2 * u, 2 * u]); g.fill();   // upper tooth
          g.beginPath(); g.roundRect(x0 + 0.4 * u, yb - th + 0 * u, tw - 0.8 * u, th + 2 * u, [2 * u, 2 * u, 0, 0]); g.fill();                            // lower tooth
          g.strokeStyle = 'rgba(20,6,10,0.75)'; g.lineWidth = 0.9 * u; g.beginPath(); g.moveTo(x0, yt - 2 * u); g.lineTo(x0, yt + th); g.moveTo(x0, yb - th); g.lineTo(x0, yb + 2 * u); g.stroke(); }
        // shadow rolling down from the upper lip
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(cxm - W, cy0 - 0.06 * hh, 2 * W, 0.03 * hh);
        if (CR && lod >= 1) CR.saliva(cxm, W, cy0, cy0 + dep * 2);
        g.restore();
        lens(); ink(2.2 * u);
        if (CR) CR.mouthOver(cxm, cy0, W, dep);
        // stretched cheek creases running up from both corners
        for (const s2 of [-1, 1]) { stroke(cr([[cxm + s2 * W, cy0 - 0.04 * hh], [cxm + s2 * (W + 0.025 * hh), cy0 - 0.1 * hh], [cxm + s2 * (W + 0.012 * hh), cy0 - 0.17 * hh]], false, 5), 1.8 * u, INK, 0.7);
          stroke(cr([[cxm + s2 * (W - 0.05 * hh), cy0 - 0.07 * hh], [cxm + s2 * (W - 0.02 * hh), cy0 - 0.13 * hh]], false, 4), 1.3 * u, INK, 0.4); }
        break; }
      case 'o': { const rx = 0.032 * hh, ry = 0.038 * hh, ox = mx + 0.02 * hh; g.beginPath(); g.ellipse(ox, my, rx, ry, 0, 0, 7); g.fillStyle = '#5a1e28'; g.fill();
        g.save(); g.beginPath(); g.ellipse(ox, my, rx, ry, 0, 0, 7); g.clip(); g.fillStyle = '#c8556a'; g.beginPath(); g.ellipse(ox, my + ry * 0.8, rx * 0.8, ry * 0.5, 0, 0, 7); g.fill(); g.restore();
        g.beginPath(); g.ellipse(ox, my, rx, ry, 0, 0, 7); ink(2.2 * u); stroke(cr([[ox - rx * 0.8, my - ry * 0.55], [ox, my - ry - 1.4 * u], [ox + rx * 0.8, my - ry * 0.55]], false, 5), 3 * u, LIP, 0.45); break; }
      case 'O': { const rx = 0.058 * hh, ry = 0.085 * hh, oy = my + 0.022 * hh; g.beginPath(); g.ellipse(mx, oy, rx, ry, 0, 0, 7); g.fillStyle = '#4a1420'; g.fill();
        g.save(); g.beginPath(); g.ellipse(mx, oy, rx, ry, 0, 0, 7); g.clip(); g.fillStyle = '#fbfbf6'; g.fillRect(mx - rx, oy - ry, 2 * rx, 0.026 * hh); g.fillStyle = '#c8556a'; g.beginPath(); g.ellipse(mx, oy + ry * 0.85, rx * 0.8, ry * 0.45, 0, 0, 7); g.fill(); g.restore();
        g.beginPath(); g.ellipse(mx, oy, rx, ry, 0, 0, 7); ink(2.2 * u); break; }
      case 'wave': { const s = []; for (let i = 0; i <= 14; i++) { const t = i / 14; s.push([mx - 0.085 * hh + t * 0.17 * hh, my + 0.011 * hh * Math.sin(t * 9.4) * (0.55 + 0.45 * Math.sin(t * Math.PI))]); } stroke(s, 2 * u, lipCol); break; }
      case 'teeth': { const rw = 0.11 * hh, th = 0.075 * hh, x0 = mx - rw, y0 = my - 0.03 * hh;
        g.beginPath(); g.roundRect(x0, y0, 2 * rw, th, [0.022 * hh, 0.022 * hh, 0.03 * hh, 0.03 * hh]); g.fillStyle = '#fbfbf6'; g.fill(); g.lineWidth = 1.9 * u; g.strokeStyle = INK; g.stroke();
        for (const j of [-2, -1, 0, 1, 2]) stroke([[mx + j * rw * 0.36, y0 + 1.5 * u], [mx + j * rw * 0.36, y0 + th - 1.5 * u]], 1 * u, INK, 0.5);
        stroke([[x0 + 2 * u, y0 + th * 0.5], [x0 + 2 * rw - 2 * u, y0 + th * 0.5]], 1.2 * u, INK, 0.55);
        for (const s2 of [-1, 1]) stroke([[mx + s2 * (rw + 0.004 * hh), y0 + 0.004 * hh], [mx + s2 * (rw + 0.026 * hh), y0 - 0.018 * hh]], 1.4 * u, lipCol, 0.7); break; }
      case 'lick': lipLine(mx - 0.085 * hh, my - 0.012 * hh, mx + 0.085 * hh, my - 0.012 * hh, my + 0.06 * hh, 0.0085 * hh);
        { const tx = mx + 0.05 * hh, ty = my + 0.022 * hh; g.beginPath(); g.moveTo(tx - 0.03 * hh, ty - 0.01 * hh); g.quadraticCurveTo(tx - 0.036 * hh, ty + 0.06 * hh, tx + 0.01 * hh, ty + 0.062 * hh); g.quadraticCurveTo(tx + 0.056 * hh, ty + 0.056 * hh, tx + 0.04 * hh, ty - 0.02 * hh); g.closePath(); g.fillStyle = '#e8707c'; g.fill(); ink(1.6 * u); stroke([[tx + 0.005 * hh, ty + 0.004 * hh], [tx + 0.007 * hh, ty + 0.04 * hh]], 1.1 * u, '#a83a4a', 0.7); } break;
    }
    if (['smile', 'smileWide', 'smirk', 'grin', 'laugh', 'lick'].includes(m) && !o.noBlush && vSide < 0.85) { const cw = (m === 'smileWide' ? 0.11 : m === 'laugh' ? 0.13 : 0.08) * hh; for (const s2 of [-1, 1]) stroke(cr([[mx + s2 * (cw + 0.012 * hh), my - 0.03 * hh], [mx + s2 * (cw + 0.022 * hh), my - 0.012 * hh], [mx + s2 * (cw + 0.01 * hh), my + 0.004 * hh]], false, 4), 1.2 * u, lipCol, 0.5); }
    if (m === 'dash' || m === 'wave') stroke(cr([[mx - 0.035 * hh, my + 0.02 * hh], [mx, my + 0.028 * hh], [mx + 0.035 * hh, my + 0.02 * hh]], false, 4), 1.2 * u, INK, 0.3);
    if (o.moustache && !o.beard) for (const s of [-1, 1]) { g.save(); g.strokeStyle = o.moustache; g.lineCap = 'round'; g.lineWidth = 4.5 * u; g.beginPath(); g.moveTo(mx + s * 0.01 * hh, my - 0.08 * hh); g.quadraticCurveTo(mx + s * 0.07 * hh, my - 0.09 * hh, mx + s * 0.13 * hh, my - 0.05 * hh); g.stroke(); g.restore(); }
  }
  if (vSide > 0.85 && !o.noNose) { // profile nose sticking out past the face edge
    const edge = hx + vDir * 0.36 * hh * (o.stretch && o.stretch < 1 ? 1.05 : 1), ny0 = Y(0.44), ny1 = Y(0.66);
    part([[edge - vDir * 0.03 * hh, ny0], [edge + vDir * 0.1 * hh, ny1 - 0.02 * hh], [edge - vDir * 0.01 * hh, ny1]], skin, { shade: false, w: ow * 0.85 });
    g.fillStyle = skin; g.fillRect(Math.min(edge - vDir * 0.07 * hh, edge - vDir * 0.0 * hh), ny0 + 0.01 * hh, 0.07 * hh, (ny1 - ny0) - 0.02 * hh);
  }
  if (expr === 'nervous') { g.beginPath(); g.ellipse(hx + 0.4 * hh * (facing || 1), Y(0.3), 3 * u, 5 * u, 0, 0, 7); g.fillStyle = '#9fd4ff'; g.fill(); ink(1.5 * u); }
  if (CR && !isBack && hairStyle !== 'sack') CR.face(hp, fcx, eyeY, ex);   // v0.16 universal-monster layer (contours, asymmetry, tone) over the finished face
  if (!isBack) HR.layer(hs, 'over');   // hair in front of the face (veil)
  if (onFace) onFace(p, fcx, eyeY, 100 * 0.76 * u, 0.76 * u, 0);
  g.restore(); // head
  g.restore(); // tilt
}
