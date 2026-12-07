// Story: every function is a pure function of the frame number f (30 fps). Example: "The Night Desk" (5 rules, 62 s, 9:16).
// SHOTS: one row per shot {name, a, b, tier}. tier ('wide' | 'mid' | 'close' | 'insert') sets how much 3D detail the audit demands.
// Replace the shot table, camera keys, light fx, actors and worldAt for your own story; keep the structure.
export const N = 1870;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (f, a, b) => clamp((f - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const L3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const ss = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeIn = (t) => t * t * t;
const rnd = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const E = { ss, out: easeOut, in: easeIn, lin: (t) => t };
import { BELL, TESS, SHADOW_SPOT, EMPTY_HOOK } from './world.js';
import * as ED from './edit.js';

// How the rules look on screen: paper | clipboard | tv | worksheet | phone | sticky | handbook | terminal (see ui.js). Match the setting.
export const RULE_SKIN = 'paper';

// ---------- the rules (only what the narrator has seen so far may be on screen) ----------
export const RULES = [
  { t: 'The bell stays on the left side of the desk.', at: 232, show: [232, 332] },
  { t: 'If the bell rings and nobody is there, say "welcome back."', at: 352, show: [352, 470] },
  { t: 'Never count the keys on the board.', at: 491, show: [491, 572] },
  { t: 'If the bell rings a third time, do not look at the door.', at: 1190, show: [1190, 1318] },
  { t: 'The bell stays on the left side of the desk.', at: 1693, show: [1693, 1792] },
];
const TOTAL = RULES.length;
const revealed = (f) => RULES.filter((r) => f >= r.at);
// reminder / broken cards: [rule index, mode, from, to]
const REMIND = [[1, 'remind', 808, 872], [2, 'broken', 934, 1032], [3, 'broken', 1390, 1462], [0, 'broken', 1812, 1866]];
const RINGS = [694, 880, 1345];                        // the bell rings (frames)
const ringShake = (f) => { let s = 0; for (const r of RINGS) if (f >= r && f < r + 22) s = Math.max(s, 1 - (f - r) / 22); return s; };

// ---------- editing tricks (edit.js): thump on every rule reveal, tear on broken rules, smash-cut to black before the scare ----------
const THUMP = ED.ruleThump(RULES.map((r) => r.at));
const TEARS = REMIND.filter((r) => r[1] === 'broken').map((r) => ({ at: r[2], dur: 8, amt: 0.07 }));
const BLACKS = [[1541, 1547]];                              // silence + black, then the stinger on 1548
const TIME = [{ type: 'freeze', at: 1388, dur: 6 }];       // hit-stop the moment she looks
export const timeMap = (f) => ED.timeMap(f, TIME);

// ---------- shots ----------
export const SHOTS = [
  { name: 'A lot', a: 0, b: 139, tier: 'wide' }, { name: 'S coldopen', a: 139, b: 148, tier: 'mid' }, { name: 'B card', a: 148, b: 222, tier: 'mid' }, { name: 'C rule1', a: 222, b: 342, tier: 'insert' },
  { name: 'D rule2', a: 342, b: 481, tier: 'mid' }, { name: 'E rule3', a: 481, b: 580, tier: 'insert' }, { name: 'F nights', a: 580, b: 655, tier: 'wide' },
  { name: 'G ring', a: 655, b: 760, tier: 'insert' }, { name: 'H nobody', a: 760, b: 850, tier: 'wide' }, { name: 'I closer', a: 850, b: 925, tier: 'mid' },
  { name: 'J keys', a: 925, b: 1038, tier: 'insert' }, { name: 'K note', a: 1038, b: 1180, tier: 'insert' }, { name: 'L rule4', a: 1180, b: 1328, tier: 'mid' },
  { name: 'M third', a: 1328, b: 1418, tier: 'mid' }, { name: 'N door', a: 1418, b: 1534, tier: 'wide' }, { name: 'O behind', a: 1534, b: 1590, tier: 'mid' },
  { name: 'P card', a: 1590, b: 1684, tier: 'insert' }, { name: 'Q rule5', a: 1684, b: 1800, tier: 'insert' }, { name: 'R right', a: 1800, b: 1870, tier: 'mid' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b) || SHOTS[SHOTS.length - 1];
const sh = (f) => shotAt(f).name[0];

// ---------- camera ----------
// keys: [f, pos, look, fov, roll?, ease?]; ease applies to the move INTO that key.
function camFromKeys(keys, f, creep = 0.010) {
  let k0 = keys[0], k1 = keys[0];
  for (let i = 0; i < keys.length; i++) { if (keys[i][0] <= f) { k0 = keys[i]; k1 = keys[i + 1] || keys[i]; } }
  if (f < keys[0][0]) k1 = k0;
  const t = k1 === k0 ? 0 : (E[k1[5] || 'ss'])(seg(f, k0[0], k1[0]));
  const pos = L3(k0[1], k1[1], t), look = L3(k0[2], k1[2], t);
  pos[0] += creep * Math.sin(f * 0.031); pos[1] += creep * 0.7 * Math.sin(f * 0.043 + 1); pos[2] += creep * Math.cos(f * 0.027);
  return { pos, look, fov: lerp(k0[3], k1[3], t), roll: lerp(k0[4] || 0, k1[4] || 0, t) };
}
function shake(c, f, at, amp = 0.05, dur = 8) { if (f < at || f >= at + dur) return c; const k = (1 - (f - at) / dur) * amp * ((f - at) % 2 ? -1 : 1); c.pos[1] += k; c.pos[0] += k * 0.6; c.look[1] += k * 0.6; c.roll += k * 40; return c; }
const T = TESS;
export function camAt(f) {
  // NOTE the frame is 9:16: horizontal field = vertical field x 0.5625. Aim so the subject fits WIDTH-wise (see SKILL.md "framing for portrait").
  const s = sh(f); let c;
  if (s === 'A') c = camFromKeys([[0, [-1.5, 1.0, 15.0], [-7.2, 4.0, 6.8], 66], [70, [-2.2, 1.2, 13.0], [-5.0, 3.2, 6.2], 60], [139, [-2.2, 1.5, 9.0], [0.3, 1.5, 3.0], 42]], f);
  else if (s === 'S') c = camFromKeys([[139, [3.2, 1.55, -8.6], [3.2, 1.45, -18.0], 50], [148, [3.2, 1.5, -11.0], [3.2, 1.6, -17.0], 30, 3, 'out']], f, 0);
  else if (s === 'B') c = camFromKeys([[148, [1.5, 1.5, 1.5], [-0.8, 1.3, -2.3], 44], [222, [0.9, 1.5, 0.9], [-0.8, 1.3, -2.3], 40]], f);
  else if (s === 'C') c = camFromKeys([[222, [-0.5, 1.45, 0.1], [-0.5, 1.28, -1.09], 36], [268, [-0.55, 1.45, 0.05], [-0.5, 1.28, -1.09], 34], [300, [-1.95, 1.42, 0.0], [-2.0, 1.25, -1.09], 34], [342, [-1.95, 1.4, -0.3], [-2.0, 1.25, -1.09], 31]], f);
  else if (s === 'D') c = camFromKeys([[342, [-0.1, 1.5, 0.7], [-0.9, 1.45, -2.35], 36], [481, [-0.5, 1.5, 0.15], [-0.95, 1.45, -2.35], 31, 2]], f);
  else if (s === 'E') c = camFromKeys([[481, [-1.0, 1.65, -1.1], [-1.0, 1.55, -3.37], 44], [580, [-1.0, 1.6, -1.7], [-1.0, 1.55, -3.37], 36]], f);
  else if (s === 'F') c = camFromKeys([[580, [3.8, 1.8, 2.5], [-1.5, 1.2, -1.5], 56], [655, [3.2, 1.7, 2.2], [-1.5, 1.2, -1.5], 52]], f);
  else if (s === 'G') { c = camFromKeys([[655, [-1.9, 1.5, -0.35], [-2.0, 1.25, -1.09], 36], [760, [-1.95, 1.42, -0.5], [-2.0, 1.25, -1.09], 30]], f); shake(c, f, 696, 0.015, 8); }
  else if (s === 'H') c = camFromKeys([[760, [-3.7, 1.6, 2.4], [0.5, 1.2, -0.6], 62], [850, [-3.4, 1.55, 2.1], [0.3, 1.2, -0.8], 58]], f);
  else if (s === 'I') { c = camFromKeys([[850, [-0.4, 1.5, 0.5], [-1.2, 1.4, -2.3], 34], [925, [-0.7, 1.45, 0.2], [-1.2, 1.4, -2.3], 28]], f); shake(c, f, 882, 0.015, 8); }
  else if (s === 'J') c = camFromKeys([[925, [-1.0, 1.6, -1.4], [-1.0, 1.52, -3.37], 34], [1038, [-1.15, 1.5, -2.0], [-1.21, 1.5, -3.33], 22]], f);
  else if (s === 'K') c = camFromKeys([[1038, [-2.3, 1.0, -3.3], [-1.6, 0.62, -1.78], 42], [1180, [-1.9, 0.8, -3.0], [-1.6, 0.62, -1.78], 36]], f);
  else if (s === 'L') c = camFromKeys([[1180, [-0.1, 1.5, 0.6], [-0.95, 1.45, -2.35], 36], [1328, [-0.45, 1.48, 0.1], [-0.95, 1.45, -2.35], 30, -2]], f);
  else if (s === 'M') { c = camFromKeys([[1328, [0.7, 1.5, 1.2], [-0.95, 1.4, -2.3], 38], [1418, [0.3, 1.5, 0.5], [-0.95, 1.4, -2.3], 33, 4]], f); shake(c, f, 1345, 0.03, 9); }
  else if (s === 'N') c = camFromKeys([[1418, [0.0, 1.45, -0.8], [2.6, 1.15, 3.0], 58], [1534, [0.5, 1.45, 0.3], [2.7, 1.2, 3.0], 46]], f);
  else if (s === 'O') { c = camFromKeys([[1534, [-0.2, 1.5, 0.6], [-1.2, 1.5, -2.6], 38], [1590, [-0.5, 1.5, 0.1], [-1.2, 1.5, -2.6], 32, -3]], f); shake(c, f, 1548, 0.06, 10); }
  else if (s === 'P') c = camFromKeys([[1590, [-0.6, 1.5, 0.6], [-0.5, 1.4, -1.09], 36], [1684, [-0.55, 1.46, 0.35], [-0.5, 1.4, -1.09], 32]], f);
  else if (s === 'Q') c = camFromKeys([[1684, [-0.55, 1.46, 0.35], [-0.5, 1.4, -1.09], 32], [1800, [-0.5, 1.44, 0.15], [-0.5, 1.4, -1.09], 28]], f);
  else c = camFromKeys([[1800, [-0.9, 1.5, -0.2], [-0.2, 1.28, -1.09], 34], [1850, [-0.9, 1.5, -0.2], [-0.2, 1.28, -1.09], 34], [1870, [-0.5, 1.5, 0.6], [-0.9, 1.5, -2.8], 42, 3]], f);
  // editing tricks: every rule reveal gets a thump (shake + punch-in), the jump scare a hard shake
  c = ED.handheld(c, f);                                                        // always-on breathing camera: a locked frame looks dead
  c = ED.shake(c, f, THUMP.shake); c = ED.punch(c, f, THUMP.punch);
  return c;
}

// ---------- light / grade / lens ----------
const flick = (f, seed, p = 0.05, lo = 0.1) => { const k = Math.floor(f / 2) + seed * 131; return rnd(k) < p ? lo + 0.5 * rnd(k + 9) : 1; };
const nearRing = (f) => RINGS.some((r) => f >= r - 4 && f < r + 26);
export function lightFor(f) {
  const s = sh(f), burst = nearRing(f) ? 0.5 : 0.04, dead = f >= 1548 && f < 1556;
  const fx = {
    desk: flick(f, 1, burst, 0.08) * (dead ? 0.0 : 1), front: flick(f, 2, burst * 0.9, 0.15) * (dead ? 0.0 : 1), tv: 0.8 + 0.4 * rnd(Math.floor(f / 2)), c1: flick(f, 3, 0.12, 0.05), c2: flick(f, 4, 0.2, 0.0),
    neon: flick(f, 5, 0.1, 0.25), lot: flick(f, 6, 0.04, 0.4), key: 1,
  };
  if (s === 'S') { fx.c1 = f % 2 ? 1 : 0.05; fx.c2 = f % 2 ? 0.05 : 1; fx.desk = 0.2; fx.front = 0.2; }
  if (f >= 1810) { const k = 1 - seg(f, 1818, 1858); fx.desk *= k; fx.front *= k; fx.c1 *= k; }                  // lights die at the end
  if (s === 'F') { const t = (f - 580) % 25; if (t < 3) fx.desk *= 0.1; }                                      // each "night" starts with a stutter
  return { preset: s === 'A' ? 'night' : 'sick', target: [0, 0, 0], fx, ambient: f >= 1810 ? 1 - 0.7 * seg(f, 1818, 1858) : 1, vig: 0.55 + (s === 'O' ? 0.1 : 0) };
}
export const flashAt = (f) => Math.max(f >= 1548 && f < 1553 ? 1 - (f - 1548) / 5 : 0, [596, 616, 636].some((k) => f >= k && f < k + 4) ? 0.55 : 0, f === 139 ? 0.8 : 0, ED.flash(f, THUMP.flash));
export function postAt(f) {
  const o = { flash: flashAt(f), flashCol: '#ffffff' };
  o.aber = ED.aber(f, [...THUMP.aber, { at: 1548, dur: 18, amt: 0.006 }, { at: 139, dur: 6, amt: 0.005 }]);
  o.dread = 0.9 * seg(f, 1418, 1534);   // 0..1: tightens + reddens the vignette, adds heartbeat pulse, fringe, heavier scanlines. Optional: o.scan overrides CRT strength.
  o.tear = ED.tear(f, [...TEARS, { at: 1548, dur: 10, amt: 0.1 }, { at: 139, dur: 6, amt: 0.08 }]);
  const bl = ED.black(f, BLACKS); if (bl === 0 || f === 147) o.expo = 0; else if (o.expo === undefined && f >= 1830) o.expo = 1 - 0.85 * seg(f, 1830, 1866);
  return o;
}
export function dofAt(f, cam) {
  const p = cam.position, dist = (q) => Math.hypot(q[0] - p.x, q[1] - p.y, q[2] - p.z), s = sh(f);
  if (s === 'S') return { focus: 8, cInf: 3 };
  if (s === 'A') return { focus: f < 70 ? dist([-9.5, 7, 6.8]) : dist([0.2, 1.6, 3.0]), cInf: 4 };
  if (s === 'B' || s === 'D' || s === 'I' || s === 'L' || s === 'M') return { focus: dist([-0.95, 1.4, -2.35]), cInf: 6 };
  if (s === 'C') return { focus: dist(f < 285 ? [-0.5, 1.4, -1.09] : [-2.0, 1.26, -1.09]), cInf: 8 };
  if (s === 'E') return { focus: dist([-1.0, 1.55, -3.37]), cInf: 6 };
  if (s === 'G') return { focus: dist([-2.0, 1.26, -1.09]), cInf: 9 };
  if (s === 'J') return { focus: dist(EMPTY_HOOK), cInf: 7 };
  if (s === 'K') return { focus: dist([-1.6, 0.62, -1.78]), cInf: 7 };
  if (s === 'H') return { focus: dist([-1.6, 1.4, -1.95]), cInf: 3 };
  if (s === 'N') return { focus: dist([2.8, 1.2, 3.0]), cInf: 4 };
  if (s === 'O') return { focus: dist(f < 1560 ? [SHADOW_SPOT[0], 1.6, SHADOW_SPOT[2]] : [-0.6, 1.42, -2.0]), cInf: 6 };
  if (s === 'P' || s === 'Q') return { focus: dist([-0.5, 1.4, -1.09]), cInf: 9 };
  if (s === 'R') return { focus: f < 1860 ? dist([-0.2, 1.26, -1.09]) : 4, cInf: f < 1850 ? 8 : 0 };
  return { focus: 10, cInf: 0 };
}

// ---------- world state ----------
export function worldAt(f) {
  // the bell: left of the desk (rule one) ... creeping toward the clerk ... on the RIGHT at the end
  let x = BELL.L[0], z = BELL.L[2];
  if (f >= 880) { x = lerp(BELL.L[0], -1.75, seg(f, 884, 905)); z = lerp(BELL.L[2], -1.45, seg(f, 884, 905)); }
  if (f >= 1345) { x = -1.7; z = -1.5; }
  if (f >= 1800) { x = BELL.R[0]; z = BELL.R[2]; }
  const rs = revealed(f);
  return { bell: { x, z, shake: ringShake(f) }, rules: rs.map((r) => r.t), locked: TOTAL - rs.length, note: f >= 1040, corrDoor: 0, clock: f < 655 ? [12, 40 + Math.floor(f / 30) % 20] : [3, 12 + Math.min(40, Math.floor(Math.max(0, f - 700) / 60))] };
}

// ---------- cast ----------
const blinkAt = (f, seed) => { const per = 85 + (seed * 17) % 40, ph = (f + seed * 31) % per; return ph < 1 ? 0.6 : ph < 3 ? 1 : ph < 4 ? 0.6 : 0; };
const CAST_SCALE = 0.9;   // lanky cards are 850 units tall: x0.9 = a 1.72 m person in the set (door = 2.05 m)
function ch(id, outfit, pos, spec, extra = {}) { const seed = spec.seed ?? 1; return { id, kind: 'char', pos, res: extra.res || 'hi', seed, s: CAST_SCALE, ...extra, spec: { outfit, blink: spec.noBlink ? 0 : blinkAt(extra.f ?? 0, seed), ...spec } }; }
function fx(id, name, pos, t, s = 1, extra = {}) { return { id, kind: 'fx', pos, s, res: extra.res || 'lo', ...extra, spec: { fx: name, t, ...(extra.spec || {}) } }; }
const TS = { seed: 3 };
export function actorsAt(f) {
  const s = sh(f), A = [], C = (id, outfit, pos, spec, extra = {}) => A.push(ch(id, outfit, pos, spec, { f, ...extra }));
  if (s === 'A') C('tess', 'tess', T, { ...TS, facing: 0, expr: 'neutral', armL: 'hang', armR: 'hang' }, { ground: 0 });
  else if (s === 'B' || s === 'C') C('tess', 'tess', [T[0] + 0.6, 0, T[2] + 0.1], { ...TS, facing: -0.3, look: -0.4, expr: 'neutral', armL: 'hang', armR: 'photo', holdR: 'card' }, { ground: 0 });
  else if (s === 'D') C('tess', 'tess', T, { ...TS, facing: 0.2, look: f < 420 ? 0.3 : 0, expr: f > 440 ? 'stern' : 'neutral', armL: 'hang', armR: 'hip', headTilt: -2 }, { ground: 0 });
  else if (s === 'E') C('tess', 'tess', [0.6, 0, -2.5], { ...TS, facing: -0.5, look: -0.8, expr: 'stern', armL: 'hang', armR: 'hang', headTilt: 3 }, { ground: 0 });
  else if (s === 'F') { const k = Math.floor((f - 580) / 25); C('tess', 'tess', [T[0] + (k % 2 ? 0.7 : -0.5), 0, T[2] + (k % 3) * 0.12], { ...TS, facing: 0.3, look: 0.5, expr: k < 1 ? 'neutral' : k < 2 ? 'sadlook' : 'nervous', armL: 'hang', armR: k % 2 ? 'hip' : 'hang' }, { ground: 0 }); }
  else if (s === 'G') C('tess', 'tess', [T[0] - 0.5, 0, T[2] + 0.1], { ...TS, facing: -0.6, look: -0.7, expr: f < 696 ? 'neutral' : 'shock', armL: 'hang', armR: 'hang' }, { ground: 0 });
  else if (s === 'H') C('tess', 'tess', [-1.6, 0, -1.95], { ...TS, facing: 0.7, look: 1, expr: f < 810 ? 'nervous' : 'stern', armL: 'hang', armR: 'hang', headTilt: -3 }, { ground: 0 });
  else if (s === 'I') C('tess', 'tess', T, { ...TS, facing: -0.2, look: -0.9, expr: 'nervous', armL: 'hang', armR: 'cheek', headTilt: 4 }, { ground: 0 });
  else if (s === 'J') C('tess', 'tess', [-0.15, 0, -2.5], { ...TS, facing: -0.8, look: -1, expr: f < 990 ? 'nervous' : 'pained', armL: 'hang', armR: f > 940 ? ['hang', 'reach', ss(seg(f, 940, 975)) * 0.7] : 'hang' }, { ground: 0 });
  else if (s === 'K') C('tess', 'tess', [-0.4, 0, -2.5], { ...TS, facing: -0.4, look: -0.6, expr: 'sadlook', armL: 'hang', armR: 'hang' }, { ground: 0 });
  else if (s === 'L') C('tess', 'tess', T, { ...TS, facing: 0, look: 0.2, expr: f < 1260 ? 'pained' : 'nervous', armL: 'hang', armR: 'clutch', headTilt: -3 }, { ground: 0 });
  else if (s === 'M') C('tess', 'tess', T, { ...TS, facing: f < 1385 ? 0 : 0.8, look: f < 1385 ? -0.2 : 1, expr: f < 1385 ? 'shock' : 'nervous', armL: 'hang', armR: 'clutch', headTilt: f < 1385 ? 0 : 6 }, { ground: 0 });
  else if (s === 'O') C('tess', 'tess', [T[0] + 0.4, 0, T[2] + 0.35], { ...TS, facing: 0.1, look: 0, expr: f < 1548 ? 'nervous' : 'shock', armL: 'hang', armR: 'clutch' }, { ground: 0 });
  else if (s === 'R') C('tess', 'tess', [T[0] + 0.5, 0, T[2] + 0.3], { ...TS, facing: -0.2, look: -0.6, expr: 'shock', armL: 'hang', armR: 'clutch' }, { ground: 0 });
  // the shadow: stands behind her from the third ring on
  const showShadow = (s === 'S') || (s === 'O' && f >= 1546) || (s === 'R' && f < 1858) || (s === 'M' && f >= 1400) || (s === 'Q' && f >= 1740);
  if (showShadow) { const gz = s === 'S' ? -16.4 : s === 'O' ? lerp(SHADOW_SPOT[2] - 0.2, SHADOW_SPOT[2] + 0.2, seg(f, 1546, 1590)) : SHADOW_SPOT[2]; A.push(ch('shadow', 'guest', [s === 'S' ? 3.2 : SHADOW_SPOT[0] + (s === 'R' ? 0.2 : 0), 0, gz], { seed: 8, shadow: true, facing: 0, look: 0, expr: 'neutral', armL: 'hang', armR: 'hang', eyes: s === 'R' || s === 'S' ? 1.2 : 1, mouth: f >= 1546 && f < 1566 ? 0.8 : 0, noBlink: true }, { f, ground: 0, sy: 1.2, sx: 1.0, s: 0.9, res: 'hi', tint: '#ffffff', noShadow: true })); }
  return A;
}
export function fxAt(f, cam) {
  const s = sh(f), X = [];
  if (s === 'A') for (let i = 0; i < 2; i++) X.push(fx('moth' + i, 'moths', [7.6 + i * 0.1, 5.0 + i * 0.1, 6.65], ((f + i * 40) % 90) / 90, 0.5, { glow: true }));
  if (s === 'A') X.push(fx('rainA', 'rain', [-1.5, 0.6, 9.0], (f * 0.1) % 1, 1.7, { spec: { seed: 2 } }));
  return X;
}

// ---------- on-screen rules (2D overlay) ----------
export function uiAt(f) {
  const U = [], n = revealed(f).length;
  if (n > 0) U.push({ type: 'counter', have: n, total: TOTAL, a: seg(f, 232, 246) });
  RULES.forEach((r, i) => { const [a, b] = r.show; if (f >= a && f < b + 12) U.push({ type: 'rule', n: i + 1, total: TOTAL, text: r.t, mode: 'new', skin: RULE_SKIN, a: seg(f, a, a + 12), o: seg(f, b, b + 10), age: f - a }); });
  for (const [i, mode, a, b] of REMIND) if (f >= a && f < b + 12) U.push({ type: 'rule', n: i + 1, total: TOTAL, text: RULES[i].t, mode, skin: RULE_SKIN, a: seg(f, a, a + 10), o: seg(f, b, b + 10), age: f - a });
  if (f >= 694 && f < 760) U.push({ type: 'sting', text: '3:12 AM', a: seg(f, 694, 704) * (1 - seg(f, 735, 760)), y: 0.82, col: '#d8d0b8' });
  return U;
}
