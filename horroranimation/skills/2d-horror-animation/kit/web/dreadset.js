// DREADRULES SETS (v0.14): spacious 3D places built for scene-only rules horror. Same API as world.js: build() once, applyWorld(w, f) per frame.
// Every set has: a long dark "threat zone", practical lights that can die far -> near, 1-4 rule objects (dread.js) with camera anchors,
// and things that visibly change as fear rises (lockers click open, doors move, lights die). The set kinds: school, clinic, office, motel, custom.
import { THREE, scene, grp, noNd, glowM, rig } from './engine.js';
import * as D from './dress.js';
import * as P from './props.js';
import * as P2 from './props2.js';
import * as K from './scenekit.js';
import { ruleObject, OBJECT_KINDS } from './dread.js';
import { clamp, lerp } from './dreadcore.js';
import PLAN from './plan.js';
const { C, box, cyl, plane, surface } = D;
const PI = Math.PI;

export const refs = { objs: {}, lockers: [], doors: [], lightMeshes: [] };
// ------------------------------------------------------------------------------------------------------------------ data per set (static: story reads it without building)
/** a camera anchor: pos, look, fov (+roll). `mid`/`close` = [start, end] of a slow push-in. */
const A = (pos, look, fov, roll = 0) => ({ pos, look, fov, roll });
export const DATA = {
  school: {
    place: 'school hallway', kind: 'hallway', hallway: { x0: -1.6, x1: 1.6, z0: -19, z1: 2.6, h: 3.0 }, theme: 'school',
    lights: ['hl0', 'hl1', 'hl2', 'hl3', 'hl4', 'hl5'],                                                  // far -> near
    objects: {   // wall objects stand off the wall by their bracket depth; inner wall faces are at x = +-1.52
      tv: { p: [0.95, 2.05, -3.0], ry: -PI / 2, w: 0.84, mid: [A([-1.4, 1.6, 1.2], [0.9, 2.0, -3.0], 42), A([-1.3, 1.65, 0.2], [0.9, 2.0, -3.0], 38)], close: [A([-1.35, 1.95, -1.9], [0.95, 2.05, -3.0], 34), A([-1.2, 2.0, -2.4], [0.95, 2.05, -3.0], 31)] },
      chalkboard: { p: [-1.5, 1.55, -1.8], ry: PI / 2, w: 1.7, mid: [A([1.3, 1.5, 1.2], [-1.5, 1.55, -1.8], 46), A([1.2, 1.5, 0.8], [-1.5, 1.55, -1.8], 42)], close: [A([1.2, 1.55, -0.4], [-1.5, 1.55, -1.8], 36), A([1.0, 1.55, -0.8], [-1.5, 1.55, -1.8], 32)] },
      intercom: { p: [1.5, 2.5, -8.0], ry: -PI / 2, w: 0.36, mid: [A([-1.2, 1.9, -5.0], [1.5, 2.4, -8.0], 38), A([-1.1, 2.0, -5.4], [1.5, 2.4, -8.0], 34)], close: [A([-0.9, 2.3, -6.4], [1.5, 2.42, -8.0], 22), A([-0.7, 2.35, -6.8], [1.5, 2.42, -8.0], 18)] },
      clipboard: { p: [-1.5, 1.5, -5.0], ry: PI / 2, w: 0.4, mid: [A([1.0, 1.5, -3.2], [-1.5, 1.5, -5.0], 36), A([0.8, 1.5, -3.6], [-1.5, 1.5, -5.0], 32)], close: [A([0.2, 1.5, -4.3], [-1.5, 1.5, -5.0], 28), A([-0.1, 1.5, -4.6], [-1.5, 1.5, -5.0], 24)] },
    },
    cams: {
      establish: [A([-0.7, 1.55, 2.3], [0.1, 1.5, -18], 55), A([-0.55, 1.5, 1.4], [0.1, 1.5, -18], 52)],
      wide: [[A([-1.2, 2.4, 2.2], [0.5, 1.0, -10], 56), A([-1.0, 2.35, 1.6], [0.4, 1.0, -10], 54)], [A([-1.2, 1.1, 1.8], [0.2, 1.4, -12], 58), A([-1.1, 1.15, 1.2], [0.2, 1.4, -12], 55)]],
      far: [A([0.0, 1.5, -2.8], [0.0, 1.4, -19], 48), A([0.0, 1.5, -4.2], [0.0, 1.4, -19], 44)],
      sec: [A([-1.45, 2.85, 2.3], [0.3, 0.6, -9], 60), A([-1.45, 2.85, 2.3], [0.5, 0.7, -9.5], 60)],
      imp: [A([-0.6, 2.3, -1.2], [0.95, 2.05, -3.0], 50, 180), A([-0.9, 2.2, -2.0], [0.95, 2.05, -3.0], 38, 180)],
    },
    threat: [[0.15, -17.5], [0.15, -14.5], [0.1, -11.5], [0.1, -8.8], [0.05, -6.4], [0.0, -4.6]],
  },
};

// ------------------------------------------------------------------------------------------------------------------ generic sets (clinic, office, motel, custom): one room + a dark far corner, rule objects on the north wall
const GEN = {
  clinic: { place: 'waiting room after closing', theme: 'hospital', kind: 'ward', b: { x0: -3.5, x1: 3.5, z0: -9, z1: 0, h: 2.7 } },
  office: { place: 'office floor at night', theme: 'office', kind: 'openoffice', b: { x0: -5, x1: 5, z0: -13, z1: 1, h: 2.8 } },
  motel: { place: 'motel room', theme: 'motel', kind: 'bedroom', b: { x0: -2.4, x1: 2.4, z0: -5.6, z1: 0, h: 2.5 } },
  custom: { place: 'empty house at night', theme: PLAN.theme || 'house', kind: null, b: { x0: -3, x1: 3, z0: -7.6, z1: 0, h: 2.6 } },
};
const OBJ_W = { tv: 0.84, clipboard: 0.4, chalkboard: 1.4, intercom: 0.36, mirror: 0.62, doornote: 0.26, monitor: 0.44, printer: 0.34 };
const OBJ_Y = { tv: 1.95, clipboard: 1.4, chalkboard: 1.65, intercom: 2.3, mirror: 1.5, doornote: 0, monitor: 0.76, printer: 0.76 };   // doornote: door base; monitor/printer stand on a table (top 0.76)
const fovFor = (width, d) => 2 * Math.atan(width / (2 * 0.5625 * d)) * 180 / PI;
function genData(key) {
  const g = GEN[key], b = g.b, cx = (b.x0 + b.x1) / 2, kinds = PLAN.ruleObjects, n = kinds.length, objects = {};
  kinds.forEach((k, i) => {
    const w = OBJ_W[k], x = n === 1 ? cx : lerp(b.x0 + 1.3, b.x1 - 1.3, i / (n - 1)), y = OBJ_Y[k], depth = k === 'tv' ? 0.75 : k === 'doornote' ? 0.09 : k === 'monitor' ? 0.35 : k === 'printer' ? 0.3 : 0.05, p = [x, y, b.z0 + 0.08 + depth], cy = k === 'doornote' ? 1.45 : k === 'monitor' ? 1.05 : k === 'printer' ? 1.0 : y;
    const dMid = Math.min(w * 5.4 + 1.0, b.z1 - 0.5 - p[2]), dCl = Math.max(1.0, dMid * 0.5), look = [x, cy, p[2]], at = (d, dx = 0.5) => [clamp(x + dx, b.x0 + 0.4, b.x1 - 0.4), 1.55, p[2] + d];
    objects[k] = { p, ry: 0, w, table: y === 0.76, mid: [A(at(dMid), look, fovFor(w * 2.4, dMid)), A(at(dMid * 0.86), look, fovFor(w * 2.2, dMid * 0.86))], close: [A(at(dCl, 0.25), look, fovFor(w * 1.25, dCl)), A(at(dCl * 0.82, 0.1), look, fovFor(w * 1.1, dCl * 0.82))] };
  });
  const mainO = objects[kinds[0]], far = [b.x0 + 0.5, b.z0 + 0.5], L0 = [cx, 1.3, b.z0 + 1.0];
  return { place: g.place, kind: g.kind, theme: g.theme, bounds: b, lights: ['hl0', 'hl1', 'hl2'], objects,
    cams: { establish: [A([b.x1 - 0.5, 1.6, b.z1 - 0.35], [b.x0 + 1.0, 1.1, b.z0 + 0.6], 62), A([b.x1 - 0.7, 1.58, b.z1 - 0.8], [b.x0 + 1.0, 1.1, b.z0 + 0.6], 58)],
      wide: [[A([b.x0 + 0.5, 2.0, b.z1 - 0.35], [b.x1 - 1.2, 1.0, b.z0 + 1.5], 62), A([b.x0 + 0.7, 2.0, b.z1 - 0.8], [b.x1 - 1.2, 1.0, b.z0 + 1.5], 58)], [A([b.x1 - 0.5, 1.2, b.z1 - 0.4], [b.x0 + 0.8, 1.2, b.z0 + 1.5], 64), A([b.x1 - 0.8, 1.2, b.z1 - 0.9], [b.x0 + 0.8, 1.2, b.z0 + 1.5], 60)]],
      far: [A([b.x1 - 0.8, 1.45, b.z1 - 0.5], [b.x0 + 0.5, 1.3, b.z0 + 0.4], 56), A([b.x1 - 1.2, 1.45, b.z1 - 1.0], [b.x0 + 0.5, 1.3, b.z0 + 0.4], 50)],
      sec: [A([b.x1 - 0.3, b.h - 0.25, b.z1 - 0.3], [cx - 1, 0.2, b.z0 + 2.5], 70), A([b.x1 - 0.3, b.h - 0.25, b.z1 - 0.3], [cx - 1.4, 0.2, b.z0 + 2.7], 70)],
      imp: [A([mainO.p[0] + 0.5, Math.min(mainO.p[1] + 1.0, b.h - 0.2), mainO.p[2] + 1.8], mainO.p, 52, 180), A([mainO.p[0] + 0.2, Math.min(mainO.p[1] + 0.8, b.h - 0.2), mainO.p[2] + 1.3], mainO.p, 40, 180)] },
    threat: Array.from({ length: 6 }, (_, i) => [lerp(b.x0 + 0.8, cx - 0.6, i / 5), lerp(b.z0 + 0.8, b.z1 - 2.2, Math.pow(i / 5, 1.2))]) };
}
for (const k of Object.keys(GEN)) DATA[k] = genData(k);
export const SET = DATA[PLAN.set] || DATA.school;

// ------------------------------------------------------------------------------------------------------------------ school hallway
function lockerBank({ x, z0, n, face, seed = 1, color = '#44564f' }) {        // face = +1 (front looks +x, wall on the west) | -1
  const body = D.surface('metal', { color, seed, rust: 0.25 }), inner = C('#07090a'), out = [];
  for (let i = 0; i < n; i++) {
    const z = z0 + i * 0.31, g = grp(x, 0, z, scene, 'locker'); g.rotation.y = face > 0 ? PI / 2 : -PI / 2;
    box(0.3, 1.9, 0.44, inner, 0, 1.0, -0.12, g, 1, false); box(0.3, 0.06, 0.45, C('#101214'), 0, 0.03, -0.12, g, 1, false); box(0.31, 0.04, 0.46, C('#1a1d1f'), 0, 1.96, -0.12, g, 1, false);
    const piv = grp(-0.15, 0, 0.1, g); const leaf = box(0.3, 1.88, 0.022, body, 0.15, 1.0, 0.0, piv, 1); leaf.userData.noNd = false;
    for (const y of [1.72, 1.78, 1.84]) box(0.18, 0.012, 0.006, C('#050607'), 0.15, y, 0.014, piv, 1, false);
    box(0.03, 0.12, 0.02, C('#a8a8a0'), 0.25, 1.2, 0.02, piv, 1, false); box(0.06, 0.03, 0.004, C('#d8d0a8'), 0.15, 1.45, 0.013, piv, 1, false);
    for (const y of [0.18, 0.28]) box(0.16, 0.01, 0.006, C('#050607'), 0.15, y, 0.014, piv, 1, false);
    out.push(piv);
  }
  return out;
}
function buildSchool() {
  const H = SET.hallway, ids = SET.lights, floor = D.surface('terrazzo', { color: '#a8a290', seed: 5 }), wallIn = D.surface('paintedbrick', { color: '#b6b8a4', seed: 7, grime: 0.9 }), wallB = D.surface('cinderblock', { color: '#9ea090', seed: 9 });
  D.room({ ...H, kind: 'hallway', name: 'school hallway', floorMat: floor, wallIn, wallOut: wallB, base: '#26342f', crown: '#6a7068', rail: null,
    sides: { w: { openings: [{ at: H.z1 + 10.8, w: 1.0, h: 2.1 }, { at: H.z1 + 3.6, w: 1.0, h: 2.1 }] }, e: { openings: [{ at: 7.0, w: 1.0, h: 2.1 }, { at: 18.2, w: 1.0, h: 2.1 }] }, n: { openings: [{ at: 1.6, w: 1.5, h: 2.1 }] } } });
  // doors: two classroom doors on the west, two on the east, a double exit door at the far end (the dark zone)
  for (const [x, z, ry] of [[-1.6, -10.8, PI / 2], [-1.6, -3.6, PI / 2], [1.6, -12.0, -PI / 2], [1.6, -0.8, -PI / 2]]) { const d = D.door({ p: [x, 0, z], ry, w: 1.0, h: 2.1, color: '#5a4a38', kind: 'plain', number: Math.round(100 + Math.abs(z) * 3), hinge: 'L', open: 0, side: 1 }); refs.doors.push({ g: d, z, x }); }
  D.door({ p: [0.0, 0, H.z0], ry: 0, w: 1.5, h: 2.1, color: '#3a3a3a', kind: 'steel', frame: '#222', side: 1 }); P.exitSign({ p: [0, 2.55, H.z0 + 0.12], ry: 0 });
  // lockers west (front +x) and east (front -x); the three that click open are tracked
  const W1 = lockerBank({ x: -1.6 + 0.07, z0: -16.4, n: 12, face: 1, seed: 1 }), W2 = lockerBank({ x: -1.6 + 0.07, z0: -9.9, n: 17 - 12 + 4, face: 1, seed: 2, color: '#3e5048' }), E1 = lockerBank({ x: 1.6 - 0.07, z0: -17.2, n: 14, face: -1, seed: 3, color: '#4a4f5a' }), E2 = lockerBank({ x: 1.6 - 0.07, z0: -10.9, n: 5, face: -1, seed: 4, color: '#4a4f5a' });
  refs.lockers = [W1[4], E1[8], W2[2], E1[3], W1[9], E2[2]];
  // ceiling tubes far -> near (rig lights drive the flicker / lights-out sequence)
  [-15.5, -12.2, -8.8, -5.4, -2.0, 1.3].forEach((z, i) => D.ceilingLight({ p: [0, 0, z], id: ids[i], y: H.h, kind: 'tube', w: 1.3, color: '#cfe8d0', i: 3.2, dist: 7.5, poolR: 1.7, poolOp: 0.35 }));
  // the rule objects
  for (const kind of PLAN.ruleObjects) { const o = SET.objects[kind]; if (o) refs.objs[kind] = ruleObject(kind, { p: o.p, ry: o.ry, w: o.w, id: 'obj_' + kind, seed: 3 + OBJECT_KINDS.indexOf(kind) }); }
  // dressing: clock, notices, extinguisher, bins, bench, signs, a wet floor, papers, scuffs, stains (never an empty wall)
  P.wallClock({ p: [-1.51, 2.45, -7.2], ry: PI / 2 }); P.extinguisher({ p: [1.42, 0, -6.0], ry: -PI / 2 }); P.bin({ p: [1.3, 0, -1.2] }); P.bin({ p: [-1.35, 0, -12.4] }); P.bench({ p: [1.2, 0, -8.6], ry: -PI / 2 }); P.wetFloorSign({ p: [-0.2, 0, -0.2] });
  P.corkboard({ p: [1.51, 1.5, -6.9], ry: -PI / 2 }); P.corkboard({ p: [-1.51, 1.5, -13.6], ry: PI / 2 }); P.framedPrint({ p: [1.51, 1.7, -0.8], ry: -PI / 2 }); P.framedPrint({ p: [-1.51, 1.7, 0.2], ry: PI / 2 });
  D.decal('paper', { pos: [-1.515, 1.2, -2.4], face: 'x+', size: [0.22, 0.3], text: 'NO RUNNING', seed: 3 }); D.decal('paper', { pos: [1.515, 1.3, -10.3], face: 'x-', size: [0.22, 0.3], text: 'DETENTION 3:30', seed: 5 });
  for (const [x, z, k] of [[-1.55, -8.4, 'stain'], [1.57, -14, 'peel'], [-1.55, -15, 'crack'], [1.57, -9, 'scuffs'], [-1.55, -1.0, 'smudge'], [1.57, -5.0, 'crack']]) D.decal(k, { pos: [x < 0 ? -1.515 : 1.515, 1.1 + 0.4 * Math.sin(z), z], face: x < 0 ? 'x+' : 'x-', size: [0.7, 0.8], seed: Math.round(Math.abs(z)), op: 0.8 });
  D.dirtyFloor({ x0: -1.4, x1: 1.4, z0: -18, z1: 2, n: 22, seed: 4 }); D.dirtyCeiling({ x0: -1.4, x1: 1.4, z0: -18, z1: 2, y: H.h, n: 8, seed: 3 });
  D.decal('puddle', { pos: [0.4, 0.014, -2.6], face: 'y+', size: [1.1, 1.0], seed: 3, op: 0.9 }); D.decal('paperpile', { pos: [-0.9, 0.012, -6.5], face: 'y+', size: [0.9, 0.7], seed: 2 }); D.decal('footprints', { pos: [0.1, 0.012, -9.0], face: 'y+', size: [0.45, 1.6], seed: 5, op: 0.8 });
  scene.fog = new THREE.Fog(0x0a0e12, 6, 30);
}


function buildGeneric() {
  const b = SET.bounds, cx = (b.x0 + b.x1) / 2, r = K.themedRoom({ theme: SET.theme, ...b, kind: SET.kind, name: SET.place, mood: 'worn', seed: 3, dirt: 1.1, lightId: null });
  [b.z0 + 1.2, (b.z0 + b.z1) / 2, b.z1 - 1.2].forEach((z, i) => D.ceilingLight({ p: [cx + (i === 1 ? 0.6 : -0.4), 0, z], id: SET.lights[i], y: b.h, kind: 'tube', w: 1.1, color: '#d8f0e0', i: 3.4, dist: 8, poolR: 1.6, poolOp: 0.33 }));
  for (const kind of PLAN.ruleObjects) { const o = SET.objects[kind]; if (!o) continue; if (o.table) { const tb = box(0.9, 0.04, 0.6, C('#3a2c20'), o.p[0], 0.74, o.p[2] - (kind === 'printer' ? 0.0 : 0.05), scene, 1); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.05, 0.72, 0.05, C('#2a2018'), o.p[0] + sx * 0.4, 0.36, o.p[2] + sz * 0.25, scene, 1, false); }
    refs.objs[kind] = ruleObject(kind, { p: o.table ? [o.p[0], 0.76, o.p[2]] : o.p, ry: o.ry, w: o.w, id: 'obj_' + kind, seed: 3 + OBJECT_KINDS.indexOf(kind) }); }
  D.decal('stain', { pos: [b.x1 - 0.2, 1.0, b.z0 + 0.09], face: 'z+', size: [0.8, 0.9], seed: 4, op: 0.7 }); D.decal('puddle', { pos: [cx, 0.014, b.z0 + 2.2], face: 'y+', size: [1.1, 1.0], seed: 2, op: 0.8 }); D.decal('footprints', { pos: [cx - 0.5, 0.012, (b.z0 + b.z1) / 2], face: 'y+', size: [0.45, 1.6], seed: 5, op: 0.8 });
  scene.fog = new THREE.Fog(0x0a0e12, 5, 24);
}
const BUILDERS = { school: buildSchool, clinic: buildGeneric, office: buildGeneric, motel: buildGeneric, custom: buildGeneric };
export function build() { (BUILDERS[PLAN.set] || buildGeneric)(); }

/** world state from dreadstory.worldAt(f): { objects:{kind:state}, env:{lightsOut, lockers (count open), doors (0..1)} } */
export function applyWorld(w, f) {
  if (!w) return;
  for (const [kind, o] of Object.entries(refs.objs)) { const st = w.objects?.[kind]; if (st) o.userData.setState({ ...st, f }); }
  const n = w.env?.lockers ?? 0; refs.lockers.forEach((piv, i) => { piv.rotation.y = -clamp(n - i) * (i % 2 ? 1.25 : 0.9); });   // fear 3.6, 4.6, 5.6 ...: the next locker clicks open
  refs.doors.forEach((d, i) => { const piv = d.g.userData.pivot; if (piv) piv.rotation.y = (w.env?.doors ?? 0) * (i === 1 ? 0.32 : i === 2 ? 0.18 : 0); });   // a classroom door drifts ajar
}
