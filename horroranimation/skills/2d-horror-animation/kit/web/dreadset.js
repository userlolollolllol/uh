// Data-driven DreadRules set builder.
// Reads PLAN room/lights/props/rule objects. No per-story repo edits needed.

import { THREE, scene, grp, rig } from './engine.js';
import * as D from './dress.js';
import * as P from './props.js';
import { ruleObject, OBJECT_KINDS } from './dread.js';
import { clamp } from './dreadcore.js';
import RAW_PLAN from './plan.js';
import { normalisePlan, A } from './runtimeplan.js';

const PLAN = normalisePlan(RAW_PLAN);
const { C, box, cyl } = D;
const PI = Math.PI;

export const refs = { objs: {}, lockers: [], doors: [], lightMeshes: [], props: [] };

function fallbackSurface(name, color, seed = 1) {
  try {
    return D.surface(name, { color, seed, grime: 0.7 });
  } catch {
    return C(color);
  }
}

function roomBounds() {
  return PLAN.room || PLAN.bounds || { x0: -4, x1: 4, z0: -12, z1: 2, h: 3 };
}

function buildRoom() {
  const R = roomBounds();
  const floor = fallbackSurface('terrazzo', R.floor || '#a8a290', 5);
  const wallIn = fallbackSurface('paintedbrick', R.wall || '#b6b8a4', 7);
  const wallOut = fallbackSurface('cinderblock', '#9ea090', 9);

  D.room({
    ...R,
    kind: R.kind || PLAN.set || 'generic',
    name: R.name || PLAN.place || 'DreadRules room',
    floorMat: floor,
    wallIn,
    wallOut,
    base: R.base || '#26342f',
    crown: R.crown || '#6a7068',
    rail: null,
    sides: buildSides(R),
  });
}

function buildSides(R) {
  if (R.sides) return R.sides;
  const sides = {};
  const openings = Array.isArray(R.openings) ? R.openings : [];
  const windows = Array.isArray(R.windows) ? R.windows : [];

  for (const o of openings) {
    const side = o.side || o.face || 'n';
    sides[side] ||= {};
    sides[side].openings ||= [];
    sides[side].openings.push({
      at: o.at ?? o.z ?? o.x ?? 0,
      w: o.w ?? o.width ?? 1.1,
      h: o.h ?? o.height ?? 2.1,
      y: o.y,
    });
  }

  for (const w of windows) {
    const side = w.side || w.face || 'w';
    sides[side] ||= {};
    sides[side].windows ||= [];
    sides[side].windows.push({
      at: w.at ?? w.z ?? w.x ?? 0,
      w: w.w ?? w.width ?? 1.4,
      h: w.h ?? w.height ?? 1.2,
      sill: w.sill ?? 1.2,
    });
  }

  return sides;
}

function buildLights() {
  const R = roomBounds();
  const defs = PLAN.lightDefs || [];
  defs.forEach((l, i) => {
    if (D.ceilingLight) {
      D.ceilingLight({
        p: l.p || [0, 0, R.z0 + 1 + i * 2],
        id: l.id,
        y: l.y ?? R.h,
        kind: l.kind || 'tube',
        w: l.w ?? 1.3,
        color: l.color || '#cfe8d0',
        i: l.i ?? 3,
        dist: l.dist ?? 7,
        poolR: l.poolR ?? 1.7,
        poolOp: l.poolOp ?? 0.32,
      });
    } else {
      rig.add(l.id, { pos: [l.p?.[0] || 0, R.h - 0.2, l.p?.[2] || 0], color: l.color || '#cfe8d0', dist: l.dist ?? 7, i: l.i ?? 3 });
    }
  });
}

function buildPrimitive(p, index) {
  const type = p.type || p.kind || 'box';
  const pos = p.p || p.pos || [0, 0, 0];
  const color = p.color || p.material || '#777';
  const mat = C(color);
  let m = null;

  if (type === 'box' || type === 'cube' || type === 'counter' || type === 'table') {
    m = box(p.w ?? p.size?.[0] ?? 1, p.h ?? p.size?.[1] ?? 1, p.d ?? p.size?.[2] ?? 1, mat, pos[0], pos[1], pos[2], scene, 1, p.nd ?? true);
  } else if (type === 'cyl' || type === 'cylinder' || type === 'pipe') {
    m = cyl(p.r ?? 0.08, p.r2 ?? p.r ?? 0.08, p.h ?? 1, mat, pos[0], pos[1], pos[2], scene, p.seg ?? 12, p.nd ?? true);
  } else if (type === 'decal' && D.decal) {
    m = D.decal(p.decal || 'paper', { pos, face: p.face || 'z+', size: p.size || [0.4, 0.4], text: p.text || '', seed: p.seed || index, op: p.op ?? 0.85 });
  } else if (P[type]) {
    try {
      m = P[type]({ p: pos, ry: p.ry || 0, ...(p.options || {}) });
    } catch {
      m = box(p.w ?? 0.5, p.h ?? 0.5, p.d ?? 0.5, mat, pos[0], pos[1], pos[2], scene, 1);
    }
  } else {
    m = box(p.w ?? 0.5, p.h ?? 0.5, p.d ?? 0.5, mat, pos[0], pos[1], pos[2], scene, 1);
  }

  if (m) {
    m.name = p.id || `prop_${index}`;
    if (p.ry) m.rotation.y = p.ry;
    if (p.rx) m.rotation.x = p.rx;
    if (p.rz) m.rotation.z = p.rz;
    refs.props.push(m);
  }
}

function buildDefaultFurniture() {
  const R = roomBounds();
  const kind = String(PLAN.set || PLAN.setting || '').toLowerCase();

  if (/cafeteria|lunch|school-caf/.test(kind)) {
    const tb = fallbackSurface('wood', '#d9b36d', 4);
    box(5.8, 0.92, 0.72, C('#9aa6a4'), 0, 0.46, R.z0 + 0.5, scene, 1);
    box(5.8, 0.06, 0.78, C('#7e8c8c'), 0, 0.96, R.z0 + 0.5, scene, 1, false);

    for (let r = 0; r < 4; r++) {
      const z = R.z1 - 2.2 - r * 2.8;
      for (const cx of [-1.7, 1.7]) {
        const g = grp(cx, 0, z, scene, 'runtime_table');
        box(2.6, 0.08, 0.8, tb, 0, 0.74, 0, g, 1);
        for (const s of [-1, 1]) box(2.6, 0.06, 0.28, tb, 0, 0.45, s * 0.62, g, 1, false);
      }
    }
    box(0.34, 0.03, 0.24, C('#d9e1dd'), -0.1, 0.81, R.z1 - 2.05, scene, 1, false);
    box(0.24, 0.02, 0.1, C('#f1c96e'), -0.1, 0.84, R.z1 - 2.05, scene, 1, false);
    return;
  }

  if (/office/.test(kind)) {
    for (let i = 0; i < 6; i++) {
      const x = i % 2 ? 1.7 : -1.7, z = R.z1 - 2.2 - Math.floor(i / 2) * 3.2;
      box(1.4, 0.08, 0.75, C('#6f6150'), x, 0.74, z, scene, 1);
      box(0.45, 0.8, 0.45, C('#24262a'), x, 0.4, z + 0.65, scene, 1);
    }
    return;
  }

  if (/clinic|hospital|doctor/.test(kind)) {
    for (let i = 0; i < 4; i++) box(0.8, 0.75, 0.75, C('#6c777a'), -2.2 + i * 1.45, 0.38, R.z1 - 1.7, scene, 1);
    box(2.2, 0.08, 0.75, C('#aeb8b5'), 0, 0.72, R.z0 + 1.3, scene, 1);
    return;
  }

  // generic dressing
  box(2.2, 0.08, 0.75, C('#6f6150'), 0, 0.74, R.z1 - 2.2, scene, 1);
  box(0.5, 0.85, 0.5, C('#24262a'), -1.2, 0.42, R.z1 - 1.6, scene, 1);
}

function buildRuleObjects() {
  const defs = PLAN.ruleObjectDefs || [];
  for (const def of defs) {
    refs.objs[def.kind] = ruleObject(def.kind, {
      p: def.p || def.pos || [0, 1.5, -2],
      ry: def.ry || 0,
      w: def.w || null,
      id: 'obj_' + def.kind,
      seed: 3 + Math.max(0, OBJECT_KINDS.indexOf(def.kind)),
      def,
    });
  }
}

function buildDecalsAndGrime() {
  const R = roomBounds();
  if (D.dirtyFloor) D.dirtyFloor({ x0: R.x0 + 0.2, x1: R.x1 - 0.2, z0: R.z0 + 0.2, z1: R.z1 - 0.2, n: 24, seed: PLAN.seed || 4 });
  if (D.dirtyCeiling) D.dirtyCeiling({ x0: R.x0 + 0.2, x1: R.x1 - 0.2, z0: R.z0 + 0.2, z1: R.z1 - 0.2, y: R.h, n: 8, seed: PLAN.seed || 3 });
}

export const SET = {
  place: PLAN.place,
  kind: PLAN.set,
  theme: PLAN.theme,
  room: roomBounds(),
  bounds: roomBounds(),
  hallway: roomBounds(),
  lights: PLAN.lights || (PLAN.lightDefs || []).map((l) => l.id),
  objects: PLAN.objects || Object.fromEntries((PLAN.ruleObjectDefs || []).map((o) => [o.kind, o])),
  cams: PLAN.cams || PLAN.cameras,
  threat: PLAN.threat || [],
};

export const DATA = { [PLAN.set || 'runtime']: SET };

export function build() {
  buildRoom();
  buildDefaultFurniture();
  (PLAN.props3d || []).forEach(buildPrimitive);
  buildLights();
  buildDecalsAndGrime();
  buildRuleObjects();
}

export function applyWorld(w, f) {
  if (!w) return;
  for (const [k, st] of Object.entries(w.objects || {})) {
    const o = refs.objs[k];
    if (o?.userData?.setState) o.userData.setState({ ...st, f });
  }

  const fear = w.env?.fear ?? 1;
  const lightDeath = clamp((fear - 4.5) / 4.8);
  const ids = SET.lights || [];
  ids.forEach((id, i) => {
    const on = lightDeath > (i + 0.5) / Math.max(1, ids.length) ? 0 : 1;
    if (rig.fx) rig.fx[id] = on;
  });
}

export { PLAN };
