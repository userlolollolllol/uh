// Props library 2: 30 real MODELLED objects (rounded, lathed, extruded, draped), built with model.js.
// They double as worked examples: copy one, change the parts, and you have a new prop. All stand on y=0 at p, facing +z.
// Every one has a contact shadow and a userData.kind tag (scene_audit counts distinct kinds).
import { THREE, PT, scene, rig } from './engine.js';
import { model, mat, rbox, lathe, extrude, tube, limb, cloth, blob, torus, dome, frustum, spike, capsule, row, ring, twoSided, contactShadow } from './model.js';
import { C, box, cyl, rnd } from './dress.js';

const P3 = (p) => p || [0, 0, 0];
const M = (kind, p, ry, parts, contact, extra = {}) => model({ kind, p: P3(p), ry: ry || 0, parts, contact, ...extra });

// ================================================================= living / seating
export function armchair({ p, ry = 0, color = '#5a4632', kind = 'fabric' }) {
  const m = kind === 'leather' ? 'leather#' + color.slice(1) : 'fabric#' + color.slice(1), dk = C('#1a1208');
  return M('armchair', p, ry, [
    { t: 'rbox', size: [0.85, 0.28, 0.82], r: 0.06, m, at: [0, 0.3, 0] },                                    // seat base
    { t: 'rbox', size: [0.62, 0.14, 0.6], r: 0.06, m, at: [0, 0.5, 0.06] },                                  // seat cushion
    { t: 'rbox', size: [0.85, 0.62, 0.2], r: 0.08, m, at: [0, 0.78, -0.31], rot: [-0.12, 0, 0] },            // back
    { t: 'rbox', size: [0.16, 0.34, 0.8], r: 0.07, m, at: [-0.37, 0.58, 0.0], mirror: 'x' },                 // arms
    { t: 'cyl', rt: 0.03, rb: 0.02, h: 0.14, m: dk, at: [-0.34, 0.07, -0.32], mirror: 'x' },                 // back legs
    { t: 'cyl', rt: 0.03, rb: 0.02, h: 0.14, m: dk, at: [-0.34, 0.07, 0.32], mirror: 'x' },                  // front legs
  ], [1.2, 1.2]);
}
export function wardrobe({ p, ry = 0, color = '#4a3020', ajar = 0.0 }) {
  const w = 'wood#' + color.slice(1);
  return M('wardrobe', p, ry, [
    { t: 'rbox', size: [1.2, 2.0, 0.55], r: 0.015, m: w, at: [0, 1.04, 0] },
    { t: 'box', size: [1.3, 0.1, 0.62], m: w, at: [0, 2.09, 0.02] },                                          // cornice
    { t: 'box', size: [1.26, 0.08, 0.58], m: C('#1a1008'), at: [0, 0.04, 0.02] },                              // plinth
    { t: 'rbox', size: [0.54, 1.7, 0.03], r: 0.01, m: w, at: [-0.29, 1.08, 0.285] },                           // left door
    { t: 'group', at: [0.58, 0, 0.285], rot: [0, -ajar * 1.4, 0], children: [{ t: 'rbox', size: [0.54, 1.7, 0.03], r: 0.01, m: w, at: [-0.29, 1.08, 0] }, { t: 'sph', r: 0.022, m: C('#b8a88a'), at: [-0.5, 1.05, 0.03] }] },
    { t: 'sph', r: 0.022, m: C('#b8a88a'), at: [-0.06, 1.05, 0.31] },
    { t: 'box', size: [0.02, 1.7, 0.02], m: C('#0a0604'), at: [0, 1.08, 0.3] },                                 // door gap
    { t: 'cyl', rt: 0.035, rb: 0.025, h: 0.08, m: C('#1a1008'), at: [0.55, 0.0, 0.22], mirror: 'x' },
  ], [1.7, 1.0]);
}
export function grandfatherClock({ p, ry = 0, h = 11, m = 55 }) {
  const g = M('grandfatherclock', p, ry, [
    { t: 'rbox', size: [0.42, 0.28, 0.3], r: 0.02, m: 'wood#3a2216', at: [0, 0.14, 0] },
    { t: 'rbox', size: [0.34, 1.32, 0.24], r: 0.02, m: 'wood#4a2e1c', at: [0, 0.94, 0] },
    { t: 'rbox', size: [0.3, 0.96, 0.02], r: 0.01, m: C('#120a06'), at: [0, 0.94, 0.125] },                     // case window
    { t: 'cyl', rt: 0.012, rb: 0.012, h: 0.8, m: C('#b89a4a'), at: [0, 0.94, 0.1] },                          // pendulum rod
    { t: 'cyl', rt: 0.07, rb: 0.07, h: 0.012, m: C('#c8a24a'), at: [0, 0.54, 0.105], rot: [Math.PI / 2, 0, 0] }, // bob
    { t: 'rbox', size: [0.4, 0.4, 0.28], r: 0.03, m: 'wood#4a2e1c', at: [0, 1.82, 0] },                         // hood
    { t: 'dome', r: 0.2, m: 'wood#3a2216', at: [0, 2.02, 0] },
    { t: 'cyl', rt: 0.15, rb: 0.15, h: 0.02, m: C('#d8d2bc'), at: [0, 1.82, 0.142], rot: [Math.PI / 2, 0, 0] }, // dial
    { t: 'box', size: [0.012, 0.1, 0.01], m: C('#111'), at: [0, 1.85, 0.155] }, { t: 'box', size: [0.01, 0.07, 0.01], m: C('#111'), at: [0.025, 1.82, 0.155], rot: [0, 0, -1.2] },
    { t: 'torus', R: 0.16, r: 0.012, m: C('#c8a24a'), at: [0, 1.82, 0.15] },
    { t: 'spike', r: 0.03, h: 0.1, m: C('#c8a24a'), at: [0, 2.2, 0] },
  ], [0.8, 0.7]);
  return g;
}
export function floorLamp({ p, ry = 0, id = null, color = '#ffc878', i = 1.3, dist = 6, shade = '#cdb88a' }) {
  return M('floorlamp', p, ry, [
    { t: 'cyl', rt: 0.12, rb: 0.14, h: 0.03, m: C('#2a2218'), at: [0, 0.015, 0] }, { t: 'cyl', rt: 0.012, rb: 0.012, h: 1.4, m: C('#2a2218'), at: [0, 0.72, 0] },
    { t: 'lathe', profile: [[0.1, 1.38], [0.17, 1.72], [0.18, 1.74]], m: { glow: shade }, at: [0, 0, 0], seg: 18 },
    { t: 'sph', r: 0.025, m: C('#b8a060'), at: [0, 1.36, 0] },
  ], [0.5, 0.5, 0.4], id ? { light: { id, at: [0, 1.5, 0], color, dist, i } } : {});
}
export function chandelier({ p, id = null, color = '#ffd890', i = 1.6, dist = 8, y = 2.8, arms = 6 }) {
  const g = M('chandelier', [p[0], y, p[2]], 0, [
    { t: 'cyl', rt: 0.01, rb: 0.01, h: 0.5, m: C('#222'), at: [0, -0.25, 0] },
    { t: 'lathe', profile: [[0.02, -0.5], [0.07, -0.56], [0.05, -0.66], [0.1, -0.74], [0.02, -0.82]], m: C('#b8984a'), at: [0, 0, 0] },
    { t: 'torus', R: 0.42, r: 0.014, m: C('#b8984a'), at: [0, -0.62, 0], rot: [Math.PI / 2, 0, 0] },
    { t: 'ring', n: arms, radius: 0.42, at: [0, -0.62, 0], part: { t: 'group', children: [{ t: 'cyl', rt: 0.014, rb: 0.014, h: 0.1, m: C('#d8d0b0'), at: [0, 0.05, 0] }, { t: 'sph', r: 0.022, m: { glow: color }, at: [0, 0.12, 0], scale: [1, 1.6, 1] }, { t: 'cyl', rt: 0.025, rb: 0.012, h: 0.03, m: C('#b8984a'), at: [0, -0.01, 0] }] } },
    { t: 'sph', r: 0.04, m: { glow: color }, at: [0, -0.84, 0] },
  ], null, id ? { light: { id, at: [0, -0.5, 0], color, dist, i } } : {});
  return g;
}
export function candelabra({ p, id = null, lit = true, n = 3, color = '#ffb050', i = 0.9, dist = 4 }) {
  const parts = [
    { t: 'lathe', profile: [[0.06, 0], [0.065, 0.02], [0.02, 0.06], [0.03, 0.18], [0.02, 0.24]], m: C('#b8984a') },
    { t: 'tube', pts: [[-0.16, 0.34, 0], [-0.1, 0.18, 0], [0, 0.22, 0], [0.1, 0.18, 0], [0.16, 0.34, 0]], r: 0.007, m: C('#b8984a') },
  ];
  const xs = n === 1 ? [0] : n === 2 ? [-0.16, 0.16] : [-0.16, 0, 0.16], ys = n === 3 ? [0.34, 0.3, 0.34] : [0.34, 0.34, 0.34];
  xs.forEach((x, k) => { parts.push({ t: 'cyl', rt: 0.012, rb: 0.012, h: 0.12, m: C('#e0d8b8'), at: [x, ys[k] + 0.06, 0] }); if (lit) parts.push({ t: 'sph', r: 0.012, m: { glow: color }, at: [x, ys[k] + 0.14, 0], scale: [0.7, 1.8, 0.7] }); });
  return M('candelabra', p, 0, parts, [0.4, 0.3, 0.4], id ? { light: { id, at: [0, 0.5, 0], color, dist, i } } : {});
}
// ================================================================= household
export function fridge({ p, ry = 0, color = '#c8c4b4', open = 0 }) {
  return M('fridge', p, ry, [
    { t: 'rbox', size: [0.72, 1.75, 0.7], r: 0.04, m: C(color), at: [0, 0.9, 0] }, { t: 'box', size: [0.7, 0.01, 0.02], m: C('#1a1a18'), at: [0, 1.25, 0.352] },
    { t: 'rbox', size: [0.03, 0.5, 0.04], r: 0.012, m: C('#8a8a82'), at: [0.28, 1.5, 0.37] }, { t: 'rbox', size: [0.03, 0.62, 0.04], r: 0.012, m: C('#8a8a82'), at: [0.28, 0.8, 0.37] },
    { t: 'box', size: [0.6, 0.05, 0.03], m: C('#2a2a28'), at: [0, 0.05, 0.34] }, { t: 'cyl', rt: 0.09, rb: 0.09, h: 0.02, m: C('#6a6a62'), at: [0, 1.7, 0.36], rot: [Math.PI / 2, 0, 0] },
    { t: 'rbox', size: [0.12, 0.16, 0.004], r: 0.001, m: C('#e8e0c0'), at: [-0.15, 1.45, 0.356], rot: [0, 0, 0.08] },
  ], [1.1, 1.1]);
}
export function stove({ p, ry = 0, color = '#d8d2c0' }) {
  return M('stove', p, ry, [
    { t: 'rbox', size: [0.7, 0.88, 0.62], r: 0.02, m: C(color), at: [0, 0.46, 0] }, { t: 'rbox', size: [0.72, 0.03, 0.64], r: 0.012, m: C('#1a1a18'), at: [0, 0.905, 0] },
    { t: 'rbox', size: [0.7, 0.2, 0.06], r: 0.015, m: C(color), at: [0, 0.99, -0.28] },
    { t: 'rbox', size: [0.56, 0.4, 0.015], r: 0.008, m: C('#14120e'), at: [0, 0.42, 0.315] }, { t: 'cyl', rt: 0.012, rb: 0.012, h: 0.6, m: C('#a8a8a0'), at: [0, 0.68, 0.34], rot: [0, 0, Math.PI / 2] },
    ...[[-0.17, -0.12], [0.17, -0.12], [-0.17, 0.12], [0.17, 0.12]].map(([x, z]) => ({ t: 'torus', R: 0.07, r: 0.008, m: C('#111'), at: [x, 0.925, z], rot: [Math.PI / 2, 0, 0] })),
    ...[-0.24, -0.08, 0.08, 0.24].map((x) => ({ t: 'cyl', rt: 0.022, rb: 0.022, h: 0.03, m: C('#2a2a28'), at: [x, 0.79, 0.32], rot: [Math.PI / 2, 0, 0] })),
  ], [1.0, 1.0]);
}
export function toilet({ p, ry = 0, color = '#d8d8cc' }) {
  return M('toilet', p, ry, [
    { t: 'lathe', profile: [[0.12, 0], [0.16, 0.06], [0.2, 0.2], [0.21, 0.38]], m: C(color), at: [0, 0, 0.12], scale: [1, 1, 1.4] },
    { t: 'torus', R: 0.19, r: 0.02, m: C('#e8e8dc'), at: [0, 0.4, 0.12], rot: [Math.PI / 2, 0, 0], scale: [1, 1.35, 1] },
    { t: 'rbox', size: [0.38, 0.38, 0.16], r: 0.03, m: C(color), at: [0, 0.6, -0.2] }, { t: 'rbox', size: [0.4, 0.03, 0.18], r: 0.012, m: C('#e8e8dc'), at: [0, 0.8, -0.2] },
    { t: 'cyl', rt: 0.02, rb: 0.02, h: 0.03, m: C('#b8b8b0'), at: [0.12, 0.83, -0.2] },
    { t: 'dome', r: 0.17, m: C('#14120e'), at: [0, 0.37, 0.12], up: false },
  ], [0.6, 0.9]);
}
export function sink({ p, ry = 0, wall = true }) {
  return M('sink', p, ry, [
    { t: 'rbox', size: [0.56, 0.16, 0.44], r: 0.05, m: C('#d8d8cc'), at: [0, 0.82, 0.05] }, { t: 'rbox', size: [0.46, 0.04, 0.34], r: 0.03, m: C('#0e0e0c'), at: [0, 0.89, 0.06] },
    { t: 'rbox', size: [0.56, 0.2, 0.06], r: 0.02, m: C('#d8d8cc'), at: [0, 0.97, -0.17] },
    { t: 'limb', a: [0, 0.9, -0.12], b: [0, 1.05, -0.12], r0: 0.015, r1: 0.015, m: C('#b8b8b0') }, { t: 'tube', pts: [[0, 1.05, -0.12], [0, 1.1, -0.06], [0, 1.0, 0.03]], r: 0.012, m: C('#b8b8b0') },
    { t: 'cyl', rt: 0.018, rb: 0.018, h: 0.03, m: C('#b8b8b0'), at: [-0.1, 0.94, -0.12] }, { t: 'cyl', rt: 0.018, rb: 0.018, h: 0.03, m: C('#b8b8b0'), at: [0.1, 0.94, -0.12] },
    { t: 'tube', pts: [[0, 0.75, 0.05], [0, 0.4, 0.05], [0.04, 0.3, -0.2]], r: 0.022, m: C('#8a8a82') },
  ], [0.8, 0.6]);
}
export function bathtub({ p, ry = 0, l = 1.6, water = false }) {
  const parts = [
    { t: 'rbox', size: [l, 0.5, 0.75], r: 0.08, m: C('#dcdcd0'), at: [0, 0.3, 0] }, { t: 'rbox', size: [l - 0.18, 0.1, 0.57], r: 0.05, m: C('#0c0c0a'), at: [0, 0.54, 0] },
    ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => ({ t: 'sph', r: 0.06, m: C('#b8a060'), at: [sx * (l / 2 - 0.12), 0.05, sz * 0.28], scale: [1, 0.7, 1] }))),
    { t: 'cyl', rt: 0.018, rb: 0.018, h: 0.12, m: C('#b8b8b0'), at: [-l / 2 + 0.1, 0.62, 0] }, { t: 'tube', pts: [[-l / 2 + 0.1, 0.66, 0], [-l / 2 + 0.22, 0.74, 0]], r: 0.012, m: C('#b8b8b0') },
  ];
  if (water) parts.push({ t: 'plane', size: [l - 0.2, 0.58], m: { glow: '#1a2a30' }, at: [0, 0.5, 0], rot: [-Math.PI / 2, 0, 0] });
  return M('bathtub', p, ry, parts, [l + 0.3, 1.0]);
}
export function radiator({ p, ry = 0, sections = 8 }) {
  const parts = []; for (let i = 0; i < sections; i++) parts.push({ t: 'rbox', size: [0.045, 0.6, 0.1], r: 0.015, m: C('#c8c4b4'), at: [(i - (sections - 1) / 2) * 0.052, 0.45, 0] });
  const w = sections * 0.052;
  parts.push({ t: 'box', size: [w + 0.04, 0.03, 0.06], m: C('#b8b4a4'), at: [0, 0.72, 0] }, { t: 'box', size: [w + 0.04, 0.03, 0.06], m: C('#b8b4a4'), at: [0, 0.2, 0] }, { t: 'cyl', rt: 0.015, rb: 0.015, h: 0.22, m: C('#8a8a82'), at: [w / 2 + 0.05, 0.1, 0] });
  return M('radiator', p, ry, parts, [w + 0.3, 0.4, 0.4]);
}
export function crib({ p, ry = 0, color = '#c8c0a8', mobile = true }) {
  const w = 'wood#' + color.slice(1);
  const parts = [
    { t: 'rbox', size: [1.25, 0.04, 0.68], r: 0.015, m: C('#e0dac8'), at: [0, 0.52, 0] },
    { t: 'box', size: [0.05, 1.0, 0.05], m: w, at: [0.6, 0.6, 0.34], mirror: 'x' }, { t: 'box', size: [0.05, 1.0, 0.05], m: w, at: [0.6, 0.6, -0.34], mirror: 'x' },
    { t: 'rbox', size: [1.25, 0.05, 0.05], r: 0.015, m: w, at: [0, 1.12, 0.34], mirror: 'z' },
    { t: 'rbox', size: [0.05, 0.05, 0.68], r: 0.015, m: w, at: [0.6, 1.12, 0], mirror: 'x' },
    ...Array.from({ length: 10 }, (_, i) => ({ t: 'cyl', rt: 0.011, rb: 0.011, h: 0.6, m: w, at: [-0.5 + i * 0.111, 0.82, 0.34], mirror: 'z' })),
    ...Array.from({ length: 5 }, (_, i) => ({ t: 'cyl', rt: 0.011, rb: 0.011, h: 0.6, m: w, at: [0.6, 0.82, -0.22 + i * 0.11], mirror: 'x' })),
    { t: 'rbox', size: [1.1, 0.1, 0.58], r: 0.04, m: 'fabric#cfc8b8', at: [0, 0.6, 0] },
  ];
  if (mobile) parts.push({ t: 'limb', a: [0, 1.12, 0], b: [0, 1.5, 0], r0: 0.012, r1: 0.012, m: C('#a8a090') }, ...[0, 1, 2, 3].map((i) => ({ t: 'sph', r: 0.04, m: C(['#a05050', '#5070a0', '#c0a050', '#608060'][i]), at: [Math.cos(i * 1.57) * 0.22, 1.42 - (i % 2) * 0.06, Math.sin(i * 1.57) * 0.22] })), { t: 'torus', R: 0.22, r: 0.005, m: C('#a8a090'), at: [0, 1.5, 0], rot: [Math.PI / 2, 0, 0] });
  return M('crib', p, ry, parts, [1.6, 1.0]);
}
export function pianoUpright({ p, ry = 0, color = '#1c1410' }) {
  const keys = []; for (let i = 0; i < 22; i++) keys.push({ t: 'box', size: [0.052, 0.02, 0.15], m: C('#e8e0c8'), at: [-0.58 + i * 0.0547, 0.78, 0.4] });
  for (let i = 0; i < 22; i++) if ([1, 2, 4, 5, 6].includes(i % 7)) keys.push({ t: 'box', size: [0.03, 0.02, 0.09], m: C('#0a0a0a'), at: [-0.58 + i * 0.0547 - 0.027, 0.795, 0.35] });
  return M('piano', p, ry, [
    { t: 'rbox', size: [1.5, 1.2, 0.62], r: 0.03, m: C(color), at: [0, 0.65, 0] }, { t: 'rbox', size: [1.56, 0.06, 0.68], r: 0.02, m: C(color), at: [0, 1.28, 0] },
    { t: 'rbox', size: [1.4, 0.1, 0.2], r: 0.02, m: C(color), at: [0, 0.74, 0.38] },
    { t: 'rbox', size: [0.96, 0.4, 0.02], r: 0.01, m: C('#2a1c14'), at: [0, 1.0, 0.31] },
    ...keys,
    ...[-0.6, 0.6].map((x) => ({ t: 'rbox', size: [0.08, 0.5, 0.44], r: 0.02, m: C(color), at: [x, 0.25, 0.1] })),
    ...[-0.5, 0.5].map((x) => ({ t: 'cyl', rt: 0.02, rb: 0.015, h: 0.28, m: C('#b8984a'), at: [x, 0.14, 0.4] })),
    { t: 'cyl', rt: 0.012, rb: 0.012, h: 0.06, m: C('#b8984a'), at: [0.46, 0.76, 0.5] },
  ], [1.9, 1.4]);
}
export function teddy({ p, ry = 0, color = '#8a6a44', worn = true }) {
  const fur = 'fabric#' + color.slice(1), dk = C('#1a1208');
  return M('teddy', p, ry, [
    { t: 'blob', r: 0.11, rough: 0.12, m: fur, at: [0, 0.14, 0], sx: 1, sy: 1.1, sz: 0.9 }, { t: 'blob', r: 0.085, rough: 0.1, m: fur, at: [0, 0.32, 0.01] },
    { t: 'blob', r: 0.035, rough: 0.05, m: fur, at: [-0.065, 0.39, 0.01], mirror: 'x' }, { t: 'blob', r: 0.035, rough: 0.05, m: fur, at: [0.0, 0.31, 0.08], sx: 1.1, sy: 0.8, sz: 1.2 },
    { t: 'sph', r: 0.01, m: dk, at: [0, 0.33, 0.115] }, { t: 'sph', r: 0.009, m: worn ? C('#d8d0b0') : dk, at: [-0.032, 0.345, 0.075] }, { t: 'sph', r: 0.009, m: dk, at: [0.032, 0.345, 0.075] },
    { t: 'limb', a: [-0.09, 0.2, 0], b: [-0.17, 0.12, 0.05], r0: 0.03, r1: 0.026, m: fur, cap: true }, { t: 'limb', a: [0.09, 0.2, 0], b: [0.17, 0.1, 0.05], r0: 0.03, r1: 0.026, m: fur, cap: true },
    { t: 'limb', a: [-0.06, 0.07, 0.02], b: [-0.08, 0.03, 0.12], r0: 0.04, r1: 0.035, m: fur, cap: true }, { t: 'limb', a: [0.06, 0.07, 0.02], b: [0.08, 0.03, 0.12], r0: 0.04, r1: 0.035, m: fur, cap: true },
  ], [0.4, 0.4, 0.4]);
}
export function doll({ p, ry = 0, dress = '#6a4a6a', hair = '#2a1a10', sitting = true }) {
  const skin = C('#d8c8b0');
  return M('doll', p, ry, [
    { t: 'lathe', profile: [[0.035, 0.06], [0.06, 0.14], [0.1, 0.18], [0.14, 0.2]], m: 'fabric#' + dress.slice(1), at: [0, sitting ? 0.0 : 0.2, 0] },
    { t: 'cyl', rt: 0.02, rb: 0.03, h: 0.1, m: skin, at: [0, 0.2, 0] }, { t: 'sph', r: 0.07, m: skin, at: [0, 0.3, 0] },
    { t: 'dome', r: 0.075, m: C(hair), at: [0, 0.31, -0.005] }, { t: 'sph', r: 0.012, m: C('#0a0a0a'), at: [-0.026, 0.3, 0.062], mirror: 'x' },
    { t: 'sph', r: 0.007, m: C('#8a2a2a'), at: [0, 0.27, 0.068], scale: [1.6, 0.7, 0.7] },
    { t: 'limb', a: [-0.04, 0.2, 0], b: [-0.12, 0.1, 0.06], r0: 0.018, r1: 0.015, m: skin, cap: true }, { t: 'limb', a: [0.04, 0.2, 0], b: [0.12, 0.1, 0.06], r0: 0.018, r1: 0.015, m: skin, cap: true },
    { t: 'limb', a: [-0.04, 0.06, 0], b: [-0.05, 0.03, 0.16], r0: 0.02, r1: 0.017, m: skin, cap: true }, { t: 'limb', a: [0.04, 0.06, 0], b: [0.05, 0.03, 0.16], r0: 0.02, r1: 0.017, m: skin, cap: true },
  ], [0.4, 0.4, 0.4]);
}
export function rockingHorse({ p, ry = 0, color = '#6a4a2a' }) {
  const w = 'wood#' + color.slice(1);
  return M('rockinghorse', p, ry, [
    { t: 'extrude', pts: [[-0.5, 0.05], [-0.4, 0], [0.4, 0], [0.5, 0.05], [0.4, 0.09], [-0.4, 0.09]], depth: 0.04, m: w, at: [0.22, 0.02, 0], bevel: 0.01 },
    { t: 'extrude', pts: [[-0.5, 0.05], [-0.4, 0], [0.4, 0], [0.5, 0.05], [0.4, 0.09], [-0.4, 0.09]], depth: 0.04, m: w, at: [-0.22, 0.02, 0], bevel: 0.01 },
    { t: 'blob', r: 0.2, rough: 0.05, m: w, at: [0, 0.55, 0], sx: 0.9, sy: 0.9, sz: 1.5 }, { t: 'limb', a: [0, 0.62, 0.22], b: [0, 0.88, 0.4], r0: 0.09, r1: 0.07, m: w },
    { t: 'blob', r: 0.1, rough: 0.05, m: w, at: [0, 0.92, 0.46], sx: 0.8, sy: 0.95, sz: 1.5 }, { t: 'spike', r: 0.03, h: 0.1, m: C('#1a1008'), at: [0, 1.02, 0.4] },
    ...[-1, 1].flatMap((s) => [[0.2, 0.18], [-0.2, 0.18]].map(([z, x]) => ({ t: 'limb', a: [s * 0.1, 0.5, z], b: [s * 0.22, 0.08, z * 0.8], r0: 0.035, r1: 0.025, m: w }))),
    { t: 'limb', a: [0, 0.6, -0.26], b: [0, 0.45, -0.5], r0: 0.04, r1: 0.01, m: C('#1a1008') }, { t: 'rbox', size: [0.22, 0.04, 0.3], r: 0.015, m: 'leather#3a1a14', at: [0, 0.74, -0.02] },
  ], [1.1, 0.7]);
}
export function toyBlocks({ p, seed = 1, n = 6 }) {
  const parts = []; const cols = ['#b04a3a', '#3a5aa0', '#c8a838', '#4a8a4a', '#8a4a8a', '#d8d0b0'];
  for (let i = 0; i < n; i++) { const a = rnd(seed + i * 3) * 6.28, d = rnd(seed + i * 7) * 0.22, s = 0.06 + rnd(seed + i) * 0.02, st = i > 3; parts.push({ t: 'rbox', size: [s, s, s], r: 0.004, m: C(cols[i % 6]), at: [Math.cos(a) * d * (st ? 0.2 : 1), st ? s * 1.5 : s / 2, Math.sin(a) * d * (st ? 0.2 : 1)], rot: [0, rnd(seed + i * 11) * 3, 0] }); }
  return M('toyblocks', p, 0, parts, null);
}
// ================================================================= institutions (schools, hospitals, offices)
export function schoolDesk({ p, ry = 0, color = '#a8845a' }) {
  const w = 'wood#' + color.slice(1), steel = C('#2a2e32');
  return M('schooldesk', p, ry, [
    { t: 'rbox', size: [0.62, 0.035, 0.46], r: 0.01, m: w, at: [0, 0.72, 0], rot: [0.06, 0, 0] },
    ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => ({ t: 'cyl', rt: 0.012, rb: 0.012, h: 0.72, m: steel, at: [sx * 0.28, 0.36, sz * 0.2] }))),
    { t: 'tube', pts: [[-0.28, 0.5, -0.2], [-0.28, 0.5, 0.2]], r: 0.01, m: steel }, { t: 'tube', pts: [[0.28, 0.5, -0.2], [0.28, 0.5, 0.2]], r: 0.01, m: steel },
    { t: 'rbox', size: [0.5, 0.16, 0.34], r: 0.01, m: steel, at: [0, 0.6, 0.0] },
    { t: 'rbox', size: [0.4, 0.04, 0.4], r: 0.012, m: w, at: [0, 0.44, 0.52] }, { t: 'rbox', size: [0.4, 0.3, 0.03], r: 0.012, m: w, at: [0, 0.68, 0.7] },
    ...[-1, 1].flatMap((sx) => [0.36, 0.68].map((z) => ({ t: 'cyl', rt: 0.01, rb: 0.01, h: 0.44, m: steel, at: [sx * 0.17, 0.22, z] }))),
  ], [0.9, 1.5]);
}
export function lockers({ p, ry = 0, n = 5, color = '#4a5a58', ajar = -1 }) {
  const parts = [];
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.32; parts.push({ t: 'rbox', size: [0.31, 1.8, 0.45], r: 0.006, m: 'metal#' + color.slice(1), at: [x, 0.95, 0] }, { t: 'box', size: [0.2, 0.02, 0.006], m: C('#0a0a0a'), at: [x, 1.7, 0.228] }, { t: 'box', size: [0.2, 0.02, 0.006], m: C('#0a0a0a'), at: [x, 1.76, 0.228] }, { t: 'box', size: [0.03, 0.1, 0.02], m: C('#a8a8a0'), at: [x + 0.08, 1.2, 0.235] }, { t: 'box', size: [0.003, 1.7, 0.004], m: C('#0a0a0a'), at: [x + 0.155, 0.95, 0.228] }, { t: 'rbox', size: [0.05, 0.03, 0.004], r: 0.001, m: C('#d8d0a8'), at: [x, 1.45, 0.228] }); }
  parts.push({ t: 'box', size: [n * 0.32, 0.06, 0.45], m: C('#14161a'), at: [0, 0.03, 0] }, { t: 'rbox', size: [n * 0.32, 0.05, 0.5], r: 0.01, m: C('#2a2e30'), at: [0, 1.87, 0.02] });
  if (ajar >= 0 && ajar < n) { const x = (ajar - (n - 1) / 2) * 0.32; parts.push({ t: 'box', size: [0.26, 1.7, 0.4], m: C('#050505'), at: [x, 0.95, 0.04] }); }
  return M('lockers', p, ry, parts, [n * 0.32 + 0.3, 0.9]);
}
export function hospitalBed({ p, ry = 0, raised = 0.0 }) {
  const steel = C('#9aa0a2'), sheet = 'fabric#cfd4cc';
  return M('hospitalbed', p, ry, [
    { t: 'rbox', size: [0.95, 0.06, 2.0], r: 0.02, m: steel, at: [0, 0.55, 0] },
    { t: 'rbox', size: [0.88, 0.16, 1.94], r: 0.06, m: C('#3a5a58'), at: [0, 0.66, 0] }, { t: 'rbox', size: [0.86, 0.1, 1.2], r: 0.05, m: sheet, at: [0, 0.76, 0.35] },
    { t: 'rbox', size: [0.8, 0.1, 0.5], r: 0.05, m: sheet, at: [0, 0.82 + raised * 0.2, -0.65], rot: [-0.25 - raised * 0.5, 0, 0] },
    { t: 'rbox', size: [0.04, 0.5, 0.04], r: 0.01, m: steel, at: [0.46, 0.85, -0.5], mirror: 'x' }, { t: 'rbox', size: [0.04, 0.04, 0.9], r: 0.01, m: steel, at: [0.46, 1.06, -0.05], mirror: 'x' },
    { t: 'rbox', size: [0.96, 0.5, 0.04], r: 0.012, m: C('#7a8a86'), at: [0, 0.8, 1.0] }, { t: 'rbox', size: [0.96, 0.64, 0.04], r: 0.012, m: C('#7a8a86'), at: [0, 0.88, -1.0] },
    ...[[-0.4, -0.85], [0.4, -0.85], [-0.4, 0.85], [0.4, 0.85]].flatMap(([x, z]) => [{ t: 'cyl', rt: 0.02, rb: 0.02, h: 0.3, m: steel, at: [x, 0.3, z] }, { t: 'cyl', rt: 0.05, rb: 0.05, h: 0.04, m: C('#111'), at: [x, 0.06, z], rot: [0, 0, Math.PI / 2] }]),
  ], [1.4, 2.5]);
}
export function ivStand({ p, ry = 0, bag = true }) {
  const steel = C('#b0b4b4');
  return M('ivstand', p, ry, [
    { t: 'cyl', rt: 0.012, rb: 0.012, h: 1.8, m: steel, at: [0, 0.95, 0] },
    ...[0, 1, 2, 3, 4].map((i) => ({ t: 'limb', a: [0, 0.06, 0], b: [Math.cos(i * 1.2566) * 0.26, 0.04, Math.sin(i * 1.2566) * 0.26], r0: 0.012, r1: 0.012, m: steel })),
    ...[0, 1, 2, 3, 4].map((i) => ({ t: 'cyl', rt: 0.025, rb: 0.025, h: 0.03, m: C('#111'), at: [Math.cos(i * 1.2566) * 0.26, 0.02, Math.sin(i * 1.2566) * 0.26] })),
    { t: 'limb', a: [-0.12, 1.84, 0], b: [0.12, 1.84, 0], r0: 0.01, r1: 0.01, m: steel },
    ...(bag ? [{ t: 'rbox', size: [0.12, 0.2, 0.04], r: 0.02, m: { glow: '#8a9a7a' }, at: [-0.1, 1.68, 0] }, { t: 'tube', pts: [[-0.1, 1.58, 0], [-0.08, 1.2, 0.03], [0.1, 0.9, 0.1], [0.3, 0.8, 0.2]], r: 0.004, m: C('#c8d0c8') }] : []),
  ], [0.6, 0.6, 0.4]);
}
export function wheelchair({ p, ry = 0 }) {
  const fr = C('#222628');
  return M('wheelchair', p, ry, [
    ...[-1, 1].flatMap((s) => [{ t: 'torus', R: 0.3, r: 0.015, m: fr, at: [s * 0.3, 0.32, -0.05], rot: [0, Math.PI / 2, 0] }, { t: 'torus', R: 0.26, r: 0.006, m: C('#8a8e90'), at: [s * 0.34, 0.32, -0.05], rot: [0, Math.PI / 2, 0] }, { t: 'cyl', rt: 0.03, rb: 0.03, h: 0.04, m: C('#8a8e90'), at: [s * 0.3, 0.32, -0.05], rot: [0, 0, Math.PI / 2] }, { t: 'torus', R: 0.07, r: 0.02, m: C('#0a0a0a'), at: [s * 0.24, 0.07, 0.4], rot: [0, Math.PI / 2, 0] }, { t: 'rbox', size: [0.025, 0.4, 0.025], r: 0.008, m: fr, at: [s * 0.22, 0.58, 0.18] }, { t: 'rbox', size: [0.04, 0.03, 0.34], r: 0.01, m: fr, at: [s * 0.22, 0.62, 0.0] }, { t: 'rbox', size: [0.025, 0.55, 0.025], r: 0.008, m: fr, at: [s * 0.22, 0.88, -0.22] }, { t: 'rbox', size: [0.025, 0.025, 0.14], r: 0.008, m: fr, at: [s * 0.22, 1.12, -0.28] }]),
    { t: 'rbox', size: [0.44, 0.05, 0.42], r: 0.02, m: 'leather#1a1a1c', at: [0, 0.5, 0.0] }, { t: 'rbox', size: [0.44, 0.34, 0.04], r: 0.02, m: 'leather#1a1a1c', at: [0, 0.8, -0.22], rot: [-0.06, 0, 0] },
  ], [0.9, 1.0]);
}
export function gurney({ p, ry = 0, sheet = true }) {
  return M('gurney', p, ry, [
    { t: 'rbox', size: [0.7, 0.06, 1.9], r: 0.02, m: C('#8a9092'), at: [0, 0.82, 0] }, { t: 'rbox', size: [0.64, 0.08, 1.84], r: 0.03, m: C('#2a3a3c'), at: [0, 0.89, 0] },
    ...(sheet ? [{ t: 'rbox', size: [0.7, 0.07, 1.2], r: 0.03, m: 'fabric#cfd4cc', at: [0, 0.97, 0.2] }, { t: 'rbox', size: [0.3, 0.1, 0.3], r: 0.04, m: 'fabric#cfd4cc', at: [0, 1.02, -0.65] }, { t: 'cloth', w: 1.1, h: 0.3, m: 'fabric#cfd4cc', at: [0.34, 0.66, 0.2], rot: [0, Math.PI / 2, 0], folds: 5, amp: 0.02, pinch: 1, sag: 0.01 }] : []),
    { t: 'box', size: [0.04, 0.5, 0.04], m: C('#8a9092'), at: [0.28, 0.55, 0.75], mirror: 'x' }, { t: 'box', size: [0.04, 0.5, 0.04], m: C('#8a9092'), at: [0.28, 0.55, -0.75], mirror: 'x' },
    { t: 'box', size: [0.5, 0.03, 0.04], m: C('#8a9092'), at: [0, 0.35, 0.75] }, { t: 'box', size: [0.5, 0.03, 0.04], m: C('#8a9092'), at: [0, 0.35, -0.75] },
    ...[[-0.28, 0.75], [0.28, 0.75], [-0.28, -0.75], [0.28, -0.75]].map(([x, z]) => ({ t: 'cyl', rt: 0.05, rb: 0.05, h: 0.04, m: C('#111'), at: [x, 0.05, z], rot: [0, 0, Math.PI / 2] })),
  ], [1.1, 2.3]);
}
export function filingCabinet({ p, ry = 0, drawers = 4, color = '#6a7068', open = -1 }) {
  const parts = [{ t: 'rbox', size: [0.46, drawers * 0.3 + 0.04, 0.62], r: 0.012, m: 'metal#' + color.slice(1), at: [0, (drawers * 0.3 + 0.04) / 2, 0] }];
  for (let i = 0; i < drawers; i++) { const y = 0.17 + i * 0.3, z = open === i ? 0.45 : 0.315; parts.push({ t: 'rbox', size: [0.42, 0.26, 0.02], r: 0.006, m: C('#7a8078'), at: [0, y, z] }, { t: 'rbox', size: [0.16, 0.03, 0.03], r: 0.008, m: C('#2a2a28'), at: [0, y + 0.03, z + 0.02] }, { t: 'rbox', size: [0.08, 0.04, 0.004], r: 0.001, m: C('#d8d0a8'), at: [0, y - 0.05, z + 0.012] }); if (open === i) parts.push({ t: 'box', size: [0.4, 0.2, 0.28], m: C('#14140f'), at: [0, y, 0.24] }); }
  return M('filingcabinet', p, ry, parts, [0.8, 1.0]);
}
export function officeDesk({ p, ry = 0, color = '#5a4a3a', monitor = true }) {
  const w = 'wood#' + color.slice(1);
  return M('officedesk', p, ry, [
    { t: 'rbox', size: [1.6, 0.04, 0.78], r: 0.012, m: w, at: [0, 0.74, 0] }, { t: 'rbox', size: [0.45, 0.68, 0.72], r: 0.01, m: w, at: [-0.57, 0.36, 0] }, { t: 'rbox', size: [0.04, 0.68, 0.72], r: 0.008, m: w, at: [0.78, 0.36, 0] },
    ...[0, 1, 2].map((i) => ({ t: 'rbox', size: [0.4, 0.17, 0.012], r: 0.004, m: C('#3a2a1c'), at: [-0.57, 0.14 + i * 0.22, 0.366] })), ...[0, 1, 2].map((i) => ({ t: 'box', size: [0.1, 0.014, 0.02], m: C('#b8a88a'), at: [-0.57, 0.18 + i * 0.22, 0.38] })),
    { t: 'box', size: [1.0, 0.4, 0.02], m: C('#2a1e14'), at: [0.25, 0.5, -0.34] },
    ...(monitor ? [{ t: 'rbox', size: [0.42, 0.32, 0.18], r: 0.02, m: C('#bcb49c'), at: [0.1, 0.92, -0.18] }, { t: 'plane', size: [0.32, 0.24], m: { glow: '#0a2a1a' }, at: [0.1, 0.93, -0.088] }, { t: 'rbox', size: [0.2, 0.06, 0.16], r: 0.02, m: C('#bcb49c'), at: [0.1, 0.78, -0.18] }, { t: 'rbox', size: [0.44, 0.02, 0.16], r: 0.008, m: C('#c8c0a8'), at: [0.1, 0.77, 0.14] }] : []),
  ], [1.9, 1.2]);
}
// ================================================================= outdoors / graveyard / misc
export function gravestone({ p, ry = 0, text = 'R.I.P.', style = 'round', lean = 0, mossy = true }) {
  const pts = style === 'cross' ? [[-0.06, 0], [0.06, 0], [0.06, 0.55], [0.22, 0.55], [0.22, 0.7], [0.06, 0.7], [0.06, 1.0], [-0.06, 1.0], [-0.06, 0.7], [-0.22, 0.7], [-0.22, 0.55], [-0.06, 0.55]] : style === 'slab' ? [[-0.3, 0], [0.3, 0], [0.3, 0.9], [-0.3, 0.9]] : [[-0.3, 0], [0.3, 0], [0.3, 0.7], [0.26, 0.82], [0.14, 0.92], [0, 0.96], [-0.14, 0.92], [-0.26, 0.82], [-0.3, 0.7]];
  const g = M('gravestone', p, ry, [
    { t: 'extrude', pts, depth: 0.12, m: mossy ? 'stone#8a867c' : 'stone#9a948a', at: [0, 0.06, 0], bevel: 0.015, rot: [lean, 0, 0] },
    { t: 'rbox', size: [0.7, 0.1, 0.35], r: 0.02, m: 'concrete#6c6d68', at: [0, 0.05, 0] },
    ...(mossy ? [{ t: 'blob', r: 0.1, m: 'moss#2a3a22', at: [0.2, 0.12, 0.08], rough: 0.4, sy: 0.4, seed: 2 }] : []),
  ], [1.0, 1.0]);
  const t = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.16), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(PT.notice(text, { w: 256, h: 112, paper: '#8a867c', ink: '#2a2822', hand: false, size: 0.3 })), transparent: false })); t.position.set(0, style === 'cross' ? 0.62 : 0.55, 0.07); t.userData.decal = true; g.add(t); return g;
}
export function coffin({ p, ry = 0, color = '#3a2418', open = false }) {
  const w = 'wood#' + color.slice(1), pts = [[-0.32, 0], [0.32, 0], [0.38, 0.5], [0.3, 1.8], [-0.3, 1.8], [-0.38, 0.5]];
  return M('coffin', p, ry, [
    { t: 'extrude', pts: [[-0.3, -0.9], [0.3, -0.9], [0.4, -0.3], [0.3, 0.9], [-0.3, 0.9], [-0.4, -0.3]], depth: 0.5, m: w, axis: 'y', at: [0, 0.25, 0], bevel: 0.03 },
    { t: 'extrude', pts: [[-0.3, -0.9], [0.3, -0.9], [0.4, -0.3], [0.3, 0.9], [-0.3, 0.9], [-0.4, -0.3]], depth: 0.04, m: w, axis: 'y', at: open ? [0.55, 0.12, 0.2] : [0, 0.52, 0], rot: open ? [0, 0.4, 0.5] : [0, 0, 0], bevel: 0.01 },
    ...(open ? [{ t: 'extrude', pts: [[-0.26, -0.84], [0.26, -0.84], [0.34, -0.28], [0.26, 0.84], [-0.26, 0.84], [-0.34, -0.28]], depth: 0.02, m: 'fabric#5a1a1a', axis: 'y', at: [0, 0.505, 0] }] : []),
    ...[-1, 0, 1].map((i) => ({ t: 'rbox', size: [0.06, 0.05, 0.1], r: 0.015, m: C('#b8984a'), at: [0.38 - Math.abs(i) * 0.04, 0.3, i * 0.45], mirror: 'x' })),
    { t: 'box', size: [0.7, 0.1, 1.9], m: C('#1a1410'), at: [0, 0.05, 0] },
  ], [1.2, 2.3]);
}
export function candleStub({ p, id = null, lit = true, color = '#ffb050', i = 0.7, dist = 3, h = 0.09 }) {
  return M('candle', p, 0, [
    { t: 'cyl', rt: 0.07, rb: 0.075, h: 0.012, m: C('#8a8a84'), at: [0, 0.006, 0] }, { t: 'cyl', rt: 0.018, rb: 0.02, h: h, m: C('#e0d8b8'), at: [0, 0.012 + h / 2, 0] },
    { t: 'blob', r: 0.03, rough: 0.5, m: C('#e0d8b8'), at: [0.04, 0.012, 0.02], sy: 0.3, seed: 4 }, ...(lit ? [{ t: 'sph', r: 0.012, m: { glow: color }, at: [0, 0.03 + h, 0], scale: [0.7, 1.9, 0.7] }] : []),
  ], null, id ? { light: { id, at: [0, h + 0.08, 0], color, dist, i } } : {});
}
export function rubbleHeap({ p, seed = 1, r = 0.6, n = 14 }) {
  const parts = []; for (let i = 0; i < n; i++) { const a = rnd(seed + i) * 6.28, d = rnd(seed + i * 5) * r, s = 0.07 + rnd(seed + i * 3) * 0.16; parts.push({ t: 'blob', r: s, rough: 0.55, seed: seed + i, m: i % 3 ? 'concrete#7c7d78' : 'brick#7a4338', at: [Math.cos(a) * d, s * 0.55 + (1 - d / r) * 0.12, Math.sin(a) * d], sy: 0.7 }); }
  return M('rubble', p, 0, parts, [r * 2.4, r * 2.4, 0.5]);
}
export function trashBag({ p, seed = 1, color = '#14161a' }) {
  return M('trashbag', p, 0, [{ t: 'blob', r: 0.28, rough: 0.35, seed, m: C(color), at: [0, 0.22, 0], sy: 0.85 }, { t: 'blob', r: 0.07, rough: 0.2, seed: seed + 2, m: C(color), at: [0.02, 0.48, 0], sy: 0.7 }, { t: 'cyl', rt: 0.012, rb: 0.03, h: 0.05, m: C('#0a0a0a'), at: [0.02, 0.5, 0] }], [0.7, 0.7, 0.6]);
}
export function suitcase({ p, ry = 0, color = '#5a3a2a', open = false }) {
  return M('suitcase', p, ry, [
    { t: 'rbox', size: [0.62, 0.18, 0.42], r: 0.03, m: 'leather#' + color.slice(1), at: [0, 0.09, 0] },
    { t: 'rbox', size: [0.62, 0.16, 0.42], r: 0.03, m: 'leather#' + color.slice(1), at: open ? [0, 0.34, -0.26] : [0, 0.26, 0], rot: open ? [1.75, 0, 0] : [0, 0, 0] },
    { t: 'rbox', size: [0.08, 0.03, 0.03], r: 0.008, m: C('#b8984a'), at: [-0.2, 0.18, 0.215], mirror: 'x' }, { t: 'tube', pts: [[-0.08, 0.34, 0], [-0.08, 0.4, 0], [0.08, 0.4, 0], [0.08, 0.34, 0]], r: 0.01, m: C('#2a1a10') },
    ...(open ? [{ t: 'rbox', size: [0.56, 0.08, 0.36], r: 0.03, m: 'fabric#8a8470', at: [0, 0.2, 0] }] : []),
  ], [0.9, 0.7]);
}
export function payphone({ p, ry = 0 }) {
  return M('payphone', p, ry, [
    { t: 'rbox', size: [0.3, 0.55, 0.12], r: 0.02, m: 'metal#6a7078', at: [0, 1.5, 0] }, { t: 'rbox', size: [0.22, 0.1, 0.02], r: 0.005, m: C('#1a1a1a'), at: [0, 1.62, 0.07] },
    { t: 'rbox', size: [0.2, 0.14, 0.02], r: 0.005, m: C('#2a2a2a'), at: [0, 1.46, 0.07] }, { t: 'rbox', size: [0.04, 0.04, 0.02], r: 0.004, m: C('#a8a8a0'), at: [0.08, 1.38, 0.07] },
    { t: 'tube', pts: [[-0.1, 1.28, 0.07], [-0.14, 1.1, 0.1], [-0.08, 1.0, 0.1]], r: 0.007, m: C('#8a8a82') },
    { t: 'capsule', r: 0.025, len: 0.18, m: C('#1a1a1a'), at: [-0.14, 1.72, 0.1], rot: [0, 0, Math.PI / 2] },
  ], [0.6, 0.5]);
}
export function jerrycan({ p, ry = 0, color = '#8a2a1a' }) {
  return M('jerrycan', p, ry, [{ t: 'rbox', size: [0.34, 0.44, 0.15], r: 0.025, m: 'metal#' + color.slice(1), at: [0, 0.22, 0] }, { t: 'cyl', rt: 0.025, rb: 0.03, h: 0.04, m: C('#1a1a1a'), at: [0.1, 0.46, 0] }, { t: 'rbox', size: [0.12, 0.03, 0.08], r: 0.012, m: C('#1a1a1a'), at: [-0.04, 0.45, 0] }, { t: 'box', size: [0.2, 0.005, 0.01], m: C('#2a0a08'), at: [0, 0.32, 0.077], rot: [0, 0, 0.78] }], [0.5, 0.35]);
}
export function curtainSet({ p, ry = 0, w = 1.4, h = 1.8, color = '#6a3a3a', drawn = 0.3 }) {
  return M('curtains', p, ry, [
    { t: 'cyl', rt: 0.014, rb: 0.014, h: w + 0.3, m: C('#3a2a1a'), at: [0, h + 0.05, 0], rot: [0, 0, Math.PI / 2] }, { t: 'sph', r: 0.03, m: C('#b8984a'), at: [-(w + 0.3) / 2, h + 0.05, 0], mirror: 'x' },
    { t: 'cloth', w: w * (0.25 + drawn * 0.4), h, m: 'plaid#' + color.slice(1), at: [-w / 2 + w * (0.25 + drawn * 0.4) / 2, 0.02, 0.02], folds: 5, amp: 0.045, pinch: 0.8 },
    { t: 'cloth', w: w * (0.25 + drawn * 0.4), h, m: 'plaid#' + color.slice(1), at: [w / 2 - w * (0.25 + drawn * 0.4) / 2, 0.02, 0.02], folds: 5, amp: 0.045, pinch: 0.8, seed: 3 },
  ], null);
}
export function ceilingFan({ p, y = 2.7, blades = 4, color = '#4a3a28', spin = 0 }) {
  const parts = [{ t: 'cyl', rt: 0.012, rb: 0.012, h: 0.22, m: C('#222'), at: [0, -0.11, 0] }, { t: 'lathe', profile: [[0.06, -0.22], [0.1, -0.26], [0.12, -0.3], [0.04, -0.33]], m: C('#2a2a28') }];
  for (let i = 0; i < blades; i++) { const a = spin + (i / blades) * Math.PI * 2; parts.push({ t: 'group', at: [0, -0.29, 0], rot: [0, -a, 0], children: [{ t: 'rbox', size: [0.55, 0.012, 0.13], r: 0.005, m: 'wood#' + color.slice(1), at: [0.4, 0, 0], rot: [0.08, 0, 0] }, { t: 'box', size: [0.1, 0.01, 0.04], m: C('#222'), at: [0.1, 0, 0] }] }); }
  return M('ceilingfan', [p[0], y, p[2]], 0, parts, null);
}

/** every prop in this file by name, for quick lookups: P2.all.armchair({p:[0,0,0]}) */
export const all = { armchair, wardrobe, grandfatherClock, floorLamp, chandelier, candelabra, fridge, stove, toilet, sink, bathtub, radiator, crib, pianoUpright, teddy, doll, rockingHorse, toyBlocks, schoolDesk, lockers, hospitalBed, ivStand, wheelchair, gurney, filingCabinet, officeDesk, gravestone, coffin, candleStub, rubbleHeap, trashBag, suitcase, payphone, jerrycan, curtainSet, ceilingFan };
