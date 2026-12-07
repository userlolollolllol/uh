// Runtime DreadRules normalizer.
// Makes .dreadrules files data-driven while preserving the old generated plan shape.
// Forced defaults: scene-only, no overlay text, WebM output.

import { clamp, lerp } from './dreadcore.js';

export const A = (pos, look, fov = 55, roll = 0) => ({ pos, look, fov, roll });

const num = (v, d = 0) => Number.isFinite(Number(v)) ? Number(v) : d;
const int = (v, d = 0) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? n : d;
};
const str = (v, d = '') => typeof v === 'string' && v.trim() ? v.trim() : d;
const arr = (v, d = []) => Array.isArray(v) ? v : d;
const obj = (v, d = {}) => v && typeof v === 'object' && !Array.isArray(v) ? v : d;
const vec3 = (v, d = [0, 0, 0]) => Array.isArray(v) && v.length >= 3 ? [num(v[0], d[0]), num(v[1], d[1]), num(v[2], d[2])] : [...d];

const slug = (s) => str(s, 'item').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';

const KIND_SIZE = {
  tv: [512, 384],
  monitor: [512, 384],
  clipboard: [420, 560],
  chalkboard: [640, 320],
  printer: [380, 520],
  mirror: [420, 560],
  intercom: [384, 96],
  doornote: [300, 400],
  phone: [360, 760],
  tablet: [520, 740],
  paper: [420, 560],
  note: [300, 420],
  poster: [520, 700],
  screen: [512, 384],
  board: [640, 360],
};

export function sizeForKind(kind) {
  return KIND_SIZE[kind] || KIND_SIZE.screen;
}

export function normaliseRuleObject(x, i = 0, room = null) {
  if (typeof x === 'string') x = { kind: x };
  x = obj(x);
  const kind = slug(x.kind || x.type || 'screen');
  const id = str(x.id, kind);
  const p = vec3(x.p || x.pos || x.position, room ? [0, 1.4, room.z0 + 0.15] : [0, 1.4, -2]);
  return {
    id,
    kind,
    type: str(x.type, kind),
    label: str(x.label, id),
    p,
    pos: p,
    ry: num(x.ry ?? x.rotationY, 0),
    w: num(x.w ?? x.width, kind === 'phone' ? 0.18 : kind === 'chalkboard' || kind === 'board' ? 1.8 : 0.7),
    h: num(x.h ?? x.height, 0),
    surface: str(x.surface, 'screen'),
    textStyle: str(x.textStyle, 'typed'),
    placement: str(x.placement, p[1] < 0.95 ? 'table' : 'wall'),
    screenColor: str(x.screenColor, '#dff5ea'),
    bodyColor: str(x.bodyColor, ''),
    glowColor: str(x.glowColor, '#9fd0ff'),
    lightIntensity: num(x.lightIntensity, 1.15),
    lightDistance: num(x.lightDistance, 5),
    mid: x.mid || null,
    close: x.close || null,
  };
}

export function normaliseRoom(input) {
  const r = obj(input.room || input.bounds || input.layout);
  const w = num(r.w ?? r.width, 8);
  const d = num(r.d ?? r.depth, 15);
  const x0 = num(r.x0, -w / 2);
  const x1 = num(r.x1, w / 2);
  const z0 = num(r.z0, -d);
  const z1 = num(r.z1, 2);
  const h = num(r.h ?? r.height, 3);
  return {
    x0, x1, z0, z1, h,
    kind: str(r.kind, str(input.set || input.setting, 'generic')),
    name: str(r.name, str(input.place || input.setting, 'DreadRules room')),
    floor: str(r.floor, '#9d927c'),
    wall: str(r.wall, '#b9b79e'),
    ceiling: str(r.ceiling, '#79796f'),
    base: str(r.base, '#2a302d'),
    crown: str(r.crown, '#676b62'),
    openings: arr(r.openings),
    windows: arr(r.windows),
  };
}

function defaultRuleObjects(input, room) {
  const raw = arr(input.ruleObjects);
  if (raw.length) return raw.map((x, i) => normaliseRuleObject(x, i, room));
  const k = str(input.ruleObject, 'screen');
  return [normaliseRuleObject({ kind: k, id: k, p: [0, k === 'phone' ? 0.82 : 1.55, room.z1 - 1.5], w: k === 'phone' ? 0.18 : 0.75 }, 0, room)];
}

function makeAnchorsForObject(o, room) {
  if (o.mid && o.close) return o;
  const p = o.p, cy = p[1] + (o.placement === 'table' ? 0.05 : 0);
  const look = [p[0], cy, p[2]];
  const toward = p[2] < (room.z0 + room.z1) / 2 ? 1 : -1;
  const midD = 2.6, closeD = 1.15;
  return {
    ...o,
    mid: o.mid || [
      A([p[0] + 0.8, Math.min(room.h - 0.4, cy + 0.7), p[2] + toward * midD], look, 42),
      A([p[0] + 0.45, Math.min(room.h - 0.45, cy + 0.55), p[2] + toward * (midD * 0.72)], look, 36),
    ],
    close: o.close || [
      A([p[0] + 0.28, cy + 0.35, p[2] + toward * closeD], look, 26),
      A([p[0] + 0.08, cy + 0.28, p[2] + toward * (closeD * 0.72)], look, 21),
    ],
  };
}

function defaultCams(room, objects) {
  const cx = (room.x0 + room.x1) / 2;
  const main = objects[0];
  return {
    establish: [
      A([room.x1 - 0.55, 1.7, room.z1 - 0.25], [cx, 1.25, room.z0 + 1.2], 60),
      A([room.x1 - 0.85, 1.65, room.z1 - 0.95], [cx, 1.25, room.z0 + 1.2], 56),
    ],
    wide: [
      [
        A([room.x0 + 0.6, Math.min(room.h - 0.35, 2.25), room.z1 - 0.35], [room.x1 - 1.0, 1.1, room.z0 + 2.0], 62),
        A([room.x0 + 0.9, Math.min(room.h - 0.35, 2.1), room.z1 - 1.1], [room.x1 - 1.0, 1.1, room.z0 + 2.0], 58),
      ],
      [
        A([room.x1 - 0.6, 1.25, room.z1 - 0.45], [room.x0 + 1.0, 1.2, room.z0 + 2.0], 64),
        A([room.x1 - 0.95, 1.25, room.z1 - 1.05], [room.x0 + 1.0, 1.2, room.z0 + 2.0], 60),
      ],
    ],
    far: [
      A([cx, 1.5, room.z1 - 1.2], [cx, 1.3, room.z0 + 0.4], 52),
      A([cx, 1.5, room.z1 - 2.5], [cx, 1.3, room.z0 + 0.4], 48),
    ],
    sec: [
      A([room.x1 - 0.25, room.h - 0.25, room.z1 - 0.25], [cx, 0.7, room.z0 + 2.5], 70),
      A([room.x1 - 0.25, room.h - 0.25, room.z1 - 0.25], [cx - 0.3, 0.7, room.z0 + 2.2], 70),
    ],
    imp: [
      A([main.p[0] + 0.55, Math.min(room.h - 0.4, main.p[1] + 1.0), main.p[2] + 1.55], main.p, 50, 180),
      A([main.p[0] + 0.2, Math.min(room.h - 0.5, main.p[1] + 0.8), main.p[2] + 1.0], main.p, 38, 180),
    ],
  };
}

function normaliseCams(input, room, objects) {
  const raw = obj(input.cameras || input.cams);
  const base = defaultCams(room, objects);
  const out = { ...base };
  for (const k of Object.keys(raw)) {
    if (Array.isArray(raw[k])) out[k] = raw[k];
  }
  return out;
}

function normaliseLights(input, room) {
  const raw = arr(input.lights);
  if (raw.length) return raw.map((l, i) => typeof l === 'string' ? { id: l } : obj(l)).map((l, i) => ({
    id: str(l.id, 'l' + i),
    p: vec3(l.p || l.pos, [0, 0, lerp(room.z0 + 1, room.z1 - 1, i / Math.max(1, raw.length - 1))]),
    y: num(l.y, room.h),
    kind: str(l.kind, 'tube'),
    w: num(l.w, 1.3),
    color: str(l.color, '#dff0e0'),
    i: num(l.i ?? l.intensity, 3),
    dist: num(l.dist ?? l.distance, 8),
    poolR: num(l.poolR, 1.8),
    poolOp: num(l.poolOp, 0.32),
  }));
  return Array.from({ length: 6 }, (_, i) => ({
    id: 'l' + i,
    p: [0, 0, lerp(room.z0 + 1.2, room.z1 - 1.2, i / 5)],
    y: room.h,
    kind: 'tube',
    w: 1.4,
    color: '#dff0e0',
    i: 3,
    dist: 8,
    poolR: 1.8,
    poolOp: 0.32,
  }));
}

function normaliseThreat(input, room) {
  const raw = arr(input.threat || input.threatPath);
  if (raw.length) return raw.map((p) => Array.isArray(p) ? [num(p[0]), num(p[1])] : [num(p.x), num(p.z)]);
  const cx = (room.x0 + room.x1) / 2;
  return Array.from({ length: 6 }, (_, i) => [
    lerp(cx, room.x0 + 0.4, i / 5),
    lerp(room.z0 + 0.6, room.z1 - 2.0, Math.pow(i / 5, 1.25)),
  ]);
}

function normaliseRules(input, ruleObjects) {
  const raw = arr(input.rules);
  const main = ruleObjects[0]?.kind || 'screen';
  return raw.map((r, i) => {
    if (typeof r === 'string') r = { text: r };
    r = obj(r);
    return {
      number: int(r.number, i + 1),
      text: str(r.text, 'RULE ' + (i + 1)),
      kind: slug(r.kind || r.object || main),
      displayObject: str(r.displayObject, r.kind || main),
      scareLevel: clamp(num(r.scareLevel ?? r.fear, 1 + i * (9 / Math.max(1, raw.length - 1))), 1, 10),
      environmentChange: str(r.environmentChange, 'The room changes after rule ' + (i + 1)),
      cameraStyle: str(r.cameraStyle, i % 3 === 0 ? 'wide' : i % 3 === 1 ? 'medium' : 'closeup'),
      audioCue: str(r.audioCue, ''),
      editTip: str(r.editTip, ''),
      corrupt: num(r.corrupt, i === raw.length - 1 ? 1 : 0),
      glitchWord: r.glitchWord || null,
      final: Boolean(r.final || i === raw.length - 1),
    };
  });
}

export function normalisePlan(input = {}) {
  const room = normaliseRoom(input);
  let ruleObjects = defaultRuleObjects(input, room).map((o) => makeAnchorsForObject(o, room));
  const objectMap = Object.fromEntries(ruleObjects.map((o) => [o.kind, o]));
  const fps = int(input.fps, 30);
  const durationSeconds = clamp(num(input.durationSeconds || input.seconds || input.duration, 60), 6, 600);
  const rules = normaliseRules(input, ruleObjects);
  return {
    ...input,
    title: str(input.title, 'DreadRules Scene'),
    mode: 'scene_only',
    sceneOnly: true,
    overlayText: false,
    output: { ...(input.output || {}), format: 'webm' },
    fps,
    durationSeconds,
    N: int(input.N, Math.round(durationSeconds * fps)),
    setting: str(input.setting, str(input.set, room.kind)),
    set: str(input.set, room.kind),
    place: str(input.place, room.name),
    theme: str(input.theme, 'rules-horror'),
    sceneScale: str(input.sceneScale, 'spacious'),
    scareIntensity: num(input.scareIntensity, 8),
    jumpscareFrequency: str(input.jumpscareFrequency, 'low'),
    decayStyle: str(input.decayStyle, 'static'),
    cameraMode: str(input.cameraMode, 'cinematic'),
    room,
    bounds: room,
    lights: normaliseLights(input, room).map((l) => l.id),
    lightDefs: normaliseLights(input, room),
    ruleObject: ruleObjects[0]?.kind || 'screen',
    ruleObjects: ruleObjects.map((o) => o.kind),
    ruleObjectDefs: ruleObjects,
    objects: objectMap,
    cams: normaliseCams(input, room, ruleObjects),
    cameras: normaliseCams(input, room, ruleObjects),
    threat: normaliseThreat(input, room),
    props3d: arr(input.props3d),
    cast2d: arr(input.cast2d || input.cast),
    effects: arr(input.effects),
    locations: arr(input.locations),
    rules,
  };
}

export default normalisePlan;
