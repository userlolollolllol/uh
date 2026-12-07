// DREADRULES STORY (v0.14): plan.js -> every hook the engine calls (camAt, lightFor, postAt, dofAt, worldAt, actorsAt, uiAt...). Scene-only: no person on screen.
// Pure functions of the frame number. Rules live ON the rule objects (dreadset.js applyWorld), the room gets worse with fear, damage never heals.
import * as ED from './edit.js';
import { compile, fearAt, decayState, clamp, lerp, seg, rr } from './dreadcore.js';
import { camBlend, drift, ease, threatIndex } from './dread.js';
import PLAN from './plan.js';
import { SET } from './dreadset.js';

export const RULE_SKIN = 'paper';                                   // unused in scene-only mode (rules are on objects); kept so tools that read it still work
const TL = compile(PLAN), N = TL.N, SEC = PLAN.cameraMode === 'security_cam', VHS = PLAN.cameraMode === 'vhs' || PLAN.cameraMode === 'found_footage', HAND = PLAN.cameraMode === 'handheld' || PLAN.cameraMode === 'found_footage';
export { N }; export const timeMap = (f) => f;
export const SHOTS = TL.shots.map((s) => ({ name: s.name, a: s.a, b: s.b, tier: s.tier }));
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b) || SHOTS[SHOTS.length - 1];
const shotFull = (f) => TL.shots.find((s) => f >= s.a && f < s.b) || TL.shots[TL.shots.length - 1];
const fear = (f) => fearAt(TL, f), DS = (f) => decayState(fear(f), PLAN.decayStyle);
const ruleAt = (f) => { let r = null; for (const x of TL.rules) if (x.at <= f) r = x; return r; };
const lastOfKind = (f, kind) => { let r = null; for (const x of TL.rules) if (x.at <= f && x.kind === kind) r = x; return r; };
const fin = TL.shots[TL.shots.length - 1], introJ = TL.shots.find((s) => s.id === 'intro_jumpscare');
const FACE = [[introJ ? introJ.a : -99, 5], [fin.a + Math.round((N - fin.a) * 0.82), 9]];   // [start, frames]: the 4-frame fake-out face, and "the threat fills the glass"
const faceNow = (f) => FACE.some(([a, n]) => f >= a && f < a + n);

// ---------- editing events: a thump on every rule reveal, the scares, the black frames ----------
const THUMP = ED.ruleThump(TL.rules.map((r) => r.at));
const SCARES = TL.scares;
const BLACKS = [...TL.blacks, [N - 4, N]];
const flick = (f, seed, p, lo = 0.1) => { const k = Math.floor(f / 2) + seed * 131; return rr(k, 3) < p ? lo + 0.5 * rr(k + 9, 5) : 1; };

// ---------- camera ----------
let LOOK = [0, 1.5, -5];
const pick = (arr, i) => arr[i % arr.length];
function anchors(sh, f) {
  const O = SET.objects, kindOf = (s) => (s.rule ? s.rule.kind : (ruleAt(sh.a) || TL.rules[0]).kind), kind = O[kindOf(sh)] ? kindOf(sh) : Object.keys(O)[0], o = O[kind], C = SET.cams;
  if (sh.id === 'intro') return C.establish;
  if (sh.id === 'intro_jumpscare') return o.close;
  if (sh.id === 'final') { const t = seg(f, sh.a, sh.b); return t < 0.55 ? C.imp : o.close; }
  if (sh.id.startsWith('hall')) return C.far;
  const n = sh.ruleN, wantWide = sh.type === 'wide', secLock = SEC && sh.type !== 'closeup';
  if (secLock) return C.sec; if (wantWide) return pick(C.wide, n); return sh.type === 'closeup' ? o.close : o.mid;
}
export function camAt(f) {
  const sh = shotFull(f), A = anchors(sh, f), t = ease(seg(f, sh.a, sh.b)), d = DS(f);
  let c = camBlend(A[0], A[1], sh.id === 'final' ? clamp(((f - sh.a) % Math.max(1, Math.round((sh.b - sh.a) * 0.55))) / ((sh.b - sh.a) * 0.55)) : t);
  c.roll = (c.roll || 0) + d.impossibleGeometry * 5 * Math.sin(f * 0.02) * (sh.type === 'wide' ? 0.4 : 1);
  if (!SEC) c = drift(c, f, 0.0015 + 0.009 * d.cameraShake * (HAND ? 2 : 1), 1);
  c = ED.shake(c, f, THUMP.shake); c = ED.punch(c, f, THUMP.punch);
  for (const s of SCARES) if (f >= s.at && f < s.at + 9) c = ED.shake(c, f, [{ at: s.at, dur: 9, amp: s.type === 'smash_cut' ? 0.07 : 0.035 }]);
  LOOK = c.look; return c;
}

// ---------- light / grade / lens ----------
export function lightFor(f) {
  const sh = shotFull(f), d = DS(f), fe = d.fear, ids = SET.lights, r = ruleAt(f), main = r ? r.kind : TL.rules[0].kind, out = clamp((fe - 4.6) / 4.6), fx = { key: 1 };
  ids.forEach((id, i) => { const thr = (i + 0.5) / ids.length, dead = out > thr, dying = out > thr - 0.09; fx[id] = dead ? 0 : dying ? 0.25 * flick(f, i + 1, 0.7, 0.0) + 0.1 : flick(f, i + 1, d.flickerRate * 0.9, 0.12); });
  if (sh.id === 'final' && f > sh.a + 6) ids.forEach((id) => (fx[id] = 0));                       // object-only light in the last beat
  if (sh.id === 'intro_jumpscare') ids.forEach((id) => (fx[id] = flick(f, 9, 0.8, 0)));
  for (const k of PLAN.ruleObjects) { const rr0 = lastOfKind(f, k), on = rr0 ? seg(f, rr0.at - 8, rr0.at) : 0; fx['obj_' + k] = rr0 ? (on < 1 ? on * flick(f, 5, 0.6, 0.1) : flick(f, 4, d.flickerRate * 0.6, 0.3) * (faceNow(f) ? 2.4 : 1)) : 0.06; }
  return { preset: 'sick', target: [0, 0, 0], fx, ambient: 1 - d.darkness * (sh.id === 'final' ? 0.9 : 0.55), vig: 0.5 + 0.2 * d.darkness };
}
export const flashAt = (f) => Math.max(faceNow(f) ? 0.55 : 0, SCARES.reduce((m, s) => Math.max(m, f >= s.at && f < s.at + 5 ? (s.type === 'smash_cut' ? 1 : s.type === 'face_flash' ? 0.8 : 0.3) * (1 - (f - s.at) / 5) : 0), 0), ED.flash(f, THUMP.flash));
export function postAt(f) {
  const d = DS(f), o = { flash: flashAt(f), flashCol: '#ffffff' }, glitchEv = [...THUMP.aber, ...SCARES.map((s) => ({ at: s.at, dur: 16, amt: 0.007 }))];
  o.aber = ED.aber(f, glitchEv, 0.0012 + (VHS ? 0.003 : 0) + d.audioDistortion * 0.002); o.dread = clamp((d.fear - 3) / 7) * 0.9;
  o.tear = Math.max(ED.tear(f, [...SCARES.map((s) => ({ at: s.at, dur: 10, amt: 0.1 })), ...TL.rules.map((r) => ({ at: r.at + r.typeFrames + 60, dur: 4, amt: 0.04 * d.staticAmount }))]), VHS ? 0.012 * d.staticAmount : 0);
  if (ED.black(f, BLACKS) === 0) o.expo = 0; return o;
}
export function dofAt(f, cam) { const p = cam.position, s = shotFull(f), dist = Math.hypot(LOOK[0] - p.x, LOOK[1] - p.y, LOOK[2] - p.z); return { focus: dist, cInf: s.type === 'wide' ? 9 : s.type === 'closeup' ? 3.5 : 6 }; }

// ---------- what the world does ----------
export function worldAt(f) {
  const d = DS(f), r0 = ruleAt(f), revealed = TL.rules.filter((r) => r.at <= f).map((r) => r.text), objects = {}, active = r0 ? r0.kind : TL.rules[0].kind;
  for (const k of PLAN.ruleObjects) {
    const r = lastOfKind(f, k), on = !!r && f >= r.at - 2, typed = r ? clamp((f - r.at) / r.typeFrames) : 0, since = r ? f - r.at : 0;
    let glitch = null; if (r && r.glitchWord && typed >= 1 && since % 96 >= 70 && since % 96 < 72) { const w = r.text.split(/\s+/); w[Math.min(w.length - 1, r.glitchWord[0])] = r.glitchWord[1]; glitch = w.join(' '); }
    const off = !on && !(k === active && faceNow(f)), refl = off && d.fear >= 7 ? 1 + Math.floor(d.fear - 7) : 0;
    objects[k] = { text: r ? r.text : '', rules: revealed, typed, dmg: d.objectDamage, corrupt: r ? r.corrupt * seg(f, r.at, r.at + 24) : 0, glitch, off, face: k === active && faceNow(f), reflections: refl, fear: d.fear, static: d.staticAmount, power: 1 };
  }
  return { objects, env: { lockers: clamp((d.fear - 2.6) * 1.0, 0, 6), doors: clamp((d.fear - 5) / 4), fear: d.fear } };
}
const shadow = (x, z, eyes) => ({ id: 'shadow', kind: 'char', pos: [x, 0, z], res: 'hi', seed: 8, s: 0.9, ground: 0, sy: 1.2, sx: 1.0, tint: '#ffffff', noShadow: true, spec: { outfit: 'guest', blink: 0, shadow: true, facing: 0, look: 0, expr: 'neutral', armL: 'hang', armR: 'hang', eyes, mouth: 0, noBlink: true } });
export function actorsAt(f) {
  const sh = shotFull(f), fe = fear(sh.a); if (fe < 5.5 || !(sh.type === 'wide' || sh.id.startsWith('hall'))) return [];
  const P = SET.threat, i = threatIndex(fe, P.length); return [shadow(P[i][0], P[i][1], 1.0 + 0.3 * seg(fe, 5.5, 10))];
}
export const fxAt = () => [];
export function uiAt(f) { return PLAN.overlayText ? [{ type: 'camhud', style: VHS ? 'vhs' : 'security', cam: 'CAM 0' + (1 + (shotFull(f).ruleN % 4)), fear: fear(f) }] : []; }
export { TL as TIMELINE, PLAN };
