// Set-dressing library, part 2: furniture, small objects, exterior pieces. Each returns a Group tagged with userData.kind.
// p = [x, y, z] where the object stands, ry = yaw. Everything has contact shadow + small details baked in.
import { THREE, PT, add, grp, toon, texOf, glowM, noNd, additiveM, decalM, scene, rig, tbox } from './engine.js';
import { C, box, cyl, sph, plane, tag, surface, rnd, pool, cone, decal } from './dress.js';

const G = (p, ry, kind) => { const g = grp(p[0], p[1] || 0, p[2], scene, kind); g.rotation.y = ry || 0; return g; };
const contact = (g, w, d, op = 0.7) => { const m = plane(w, d, decalM(PT.decalGrime(1, '#000'), { opacity: op }), 0, 0.012, 0, g); m.rotation.x = -Math.PI / 2; m.userData.decal = true; return noNd(m); };

// ================================================================= furniture
/** reception counter with a raised ledge on the +z (visitor) side. Front faces +z. */
export function reception({ p, ry = 0, w = 2.6, d = 0.75, h = 1.0, wood = '#4a3020', top = '#b8b0a0' }) {
  const g = G(p, ry, 'reception'), wm = surface('wood', { color: wood, seed: 4 }), lam = surface('laminate', { color: top }), lam2 = surface('laminate', { color: PT.shade(top, 0.9), seed: 33 });
  box(w, h - 0.05, d, wm, 0, (h - 0.05) / 2 + 0.05, 0, g, 1); box(w + 0.06, 0.05, d + 0.08, lam, 0, h, 0, g, 1);
  box(w + 0.06, 0.08, 0.34, lam2, 0, h + 0.18, d / 2 - 0.06, g, 1); box(w + 0.06, 0.1, 0.34, wm, 0, h + 0.1, d / 2 - 0.06, g, 1, 1, false);
  box(w + 0.07, 0.022, 0.022, C('#a8884a'), 0, h + 0.208, d / 2 + 0.115, g, 1, false); box(w + 0.07, 0.022, 0.022, C('#a8884a'), 0, h + 0.012, d / 2 + 0.05, g, 1, false);
  box(w, 0.1, 0.02, C('#14100c'), 0, 0.05, d / 2 + 0.01, g, 1, false);
  for (let i = 0; i < 4; i++) { box(w / 4 - 0.12, h * 0.62, 0.015, C(PT.shade(wood, 0.78)), -w * 0.375 + i * w / 4, h * 0.48, d / 2 + 0.008, g, 1, false); box(w / 4 - 0.2, h * 0.5, 0.012, C(PT.shade(wood, 0.62)), -w * 0.375 + i * w / 4, h * 0.48, d / 2 + 0.016, g, 1, false); }
  box(w * 0.5, 0.18, 0.012, C('#1a1208'), w * 0.1, h * 0.15, d / 2 + 0.01, g, 1, false);
  contact(g, w + 0.5, d + 0.6); return g;
}
export function desk({ p, ry = 0, w = 1.4, d = 0.7, color = '#6a5a44' }) {
  const g = G(p, ry, 'desk'), wm = surface('wood', { color, seed: 6 });
  box(w, 0.05, d, wm, 0, 0.74, 0, g, 1); for (const s of [-1, 1]) { box(0.45, 0.7, d - 0.06, wm, s * (w / 2 - 0.23), 0.37, 0, g, 1); for (let i = 0; i < 3; i++) { box(0.38, 0.015, 0.012, C('#14100c'), s * (w / 2 - 0.23), 0.14 + i * 0.22, d / 2 - 0.02, g, 1, false); box(0.1, 0.02, 0.02, C('#b8a88a'), s * (w / 2 - 0.23), 0.2 + i * 0.22, d / 2 - 0.015, g, 1, false); } }
  box(w - 0.9, 0.5, 0.02, C('#2a2218'), 0, 0.52, -d / 2 + 0.04, g, 1, false); contact(g, w + 0.3, d + 0.3); return g;
}
export function chair({ p, ry = 0, kind = 'office', color = '#2e3a40' }) {
  const g = G(p, ry, 'chair'), m = C(color), metal = C('#1c1c1c');
  if (kind === 'office') { cyl(0.025, 0.025, 0.4, metal, 0, 0.25, 0, g, 8); for (let i = 0; i < 5; i++) { const a = i * 1.2566; const arm = box(0.3, 0.025, 0.04, metal, Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15, g, 1, false); arm.rotation.y = -a; cyl(0.025, 0.025, 0.03, C('#050505'), Math.cos(a) * 0.3, 0.025, Math.sin(a) * 0.3, g, 8, false); }
    box(0.5, 0.07, 0.48, m, 0, 0.48, 0, g, 1); const b = box(0.46, 0.5, 0.07, m, 0, 0.8, -0.24, g, 1); b.rotation.x = -0.08; for (const s of [-1, 1]) box(0.04, 0.03, 0.26, metal, s * 0.27, 0.65, -0.04, g, 1, false); }
  else { box(0.42, 0.05, 0.42, m, 0, 0.45, 0, g, 1); box(0.4, 0.45, 0.04, m, 0, 0.72, -0.2, g, 1); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.04, 0.45, 0.04, metal, sx * 0.18, 0.225, sz * 0.18, g, 1, false); }
  contact(g, 0.8, 0.8, 0.5); return g;
}
export function sofa({ p, ry = 0, w = 1.9, color = '#6d5a42' }) {
  const g = G(p, ry, 'sofa'), m = surface('fabric', { color, seed: 3 });
  box(w, 0.3, 0.85, m, 0, 0.25, 0, g, 1); box(w, 0.5, 0.2, m, 0, 0.6, -0.33, g, 1); for (const s of [-1, 1]) box(0.2, 0.42, 0.85, m, s * (w / 2 - 0.1), 0.45, 0, g, 1);
  for (let i = 0; i < 2; i++) { box(w / 2 - 0.2, 0.14, 0.7, C(PT.shade(color, 1.1)), -w / 4 + i * w / 2 + (i ? 0.05 : -0.05), 0.47, 0.06, g, 1); }
  contact(g, w + 0.5, 1.3); return g;
}
export function table({ p, ry = 0, w = 0.9, d = 0.6, h = 0.72, round = false, color = '#5a4a38' }) {
  const g = G(p, ry, 'table'), wm = surface('wood', { color, seed: 8 });
  if (round) cyl(w / 2, w / 2, 0.04, wm, 0, h, 0, g, 24); else box(w, 0.04, d, wm, 0, h, 0, g, 1);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.05, h, 0.05, wm, sx * (w / 2 - 0.06), h / 2, sz * (d / 2 - 0.06), g, 1, false);
  contact(g, w + 0.4, d + 0.4, 0.5); return g;
}
export function bed({ p, ry = 0, color = '#8a7a6a', w = 1.5, l = 2.0 }) {
  const g = G(p, ry, 'bed'), wm = surface('wood', { color: '#3a2618', seed: 9 });
  box(w + 0.1, 0.28, l + 0.08, wm, 0, 0.2, 0, g, 1); box(w, 0.22, l, C('#cfc8b8'), 0, 0.42, 0.0, g, 1); box(w + 0.1, 0.9, 0.08, wm, 0, 0.7, -l / 2 - 0.02, g, 1);
  const bl = box(w + 0.04, 0.1, l * 0.62, surface('fabric', { color, seed: 12 }), 0, 0.57, l * 0.18, g, 1); bl.rotation.x = -0.02;
  for (const s of [-1, 1]) { const pl = sph(0.28, C('#e0dac8'), s * w * 0.24, 0.6, -l / 2 + 0.3, g, 1, 0.3, 0.7); pl.rotation.z = s * 0.05; }
  box(w, 0.015, 0.14, C(PT.shade(color, 0.7)), 0, 0.63, l * 0.0, g, 1, false); contact(g, w + 0.7, l + 0.7); return g;
}
export function nightstand({ p, ry = 0 }) { const g = G(p, ry, 'nightstand'), m = surface('wood', { color: '#4a3020', seed: 5 }); box(0.45, 0.5, 0.4, m, 0, 0.25, 0, g, 1); box(0.38, 0.012, 0.01, C('#0c0804'), 0, 0.3, 0.205, g, 1, false); box(0.08, 0.02, 0.02, C('#b8a88a'), 0, 0.36, 0.21, g, 1, false); contact(g, 0.7, 0.7, 0.5); return g; }
/** table lamp. id registers a real flickerable light. */
export function lamp({ p, ry = 0, id = null, color = '#ffc878', i = 1.4, dist = 6, shade = '#cdb88a' }) {
  const g = G(p, ry, 'lamp'); cyl(0.07, 0.09, 0.03, C('#2a2218'), 0, 0.015, 0, g, 12); cyl(0.02, 0.03, 0.26, C('#2a2218'), 0, 0.16, 0, g, 8);
  const sh = add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.22, 16, 1, true), new THREE.MeshBasicMaterial({ color: shade, side: THREE.DoubleSide, fog: false })), 0, 0.38, 0, g, false); noNd(sh);
  if (id) rig.add(id, { pos: [p[0], p[1] + 0.4, p[2]], color, dist, i, glow: [sh], glowCol: shade });
  return g;
}
/** open shelving unit with random objects on each board */
export function shelf({ p, ry = 0, w = 1.0, h = 1.8, d = 0.32, rows = 4, seed = 1, color = '#4a3a2a', fill = 0.8 }) {
  const g = G(p, ry, 'shelf'), m = surface('wood', { color, seed: 14 });
  for (const s of [-1, 1]) box(0.03, h, d, m, s * w / 2, h / 2, 0, g, 1); box(w, h, 0.012, C('#1a140e'), 0, h / 2, -d / 2 + 0.006, g, 1, false);
  for (let r = 0; r <= rows; r++) { const y = 0.05 + r * (h - 0.05) / rows; box(w, 0.025, d, m, 0, y, 0, g, 1);
    if (r < rows) { let x = -w / 2 + 0.06; let k = 0; while (x < w / 2 - 0.1) { const bw = 0.04 + rnd(seed + r * 9 + k) * 0.1, bh = 0.1 + rnd(seed + r * 5 + k * 3) * ((h / rows) * 0.62); k++; if (rnd(seed + r * 13 + k) < fill) { box(bw, bh, d * 0.7, C(['#5a2a2a', '#2a3a4a', '#4a4a2a', '#6a5a3a', '#2a2a2a', '#7a7a6a'][Math.floor(rnd(seed + r + k) * 6)]), x + bw / 2, y + 0.0125 + bh / 2, 0, g, 1, false).rotation.z = (rnd(seed + k) - 0.5) * (rnd(k) > 0.85 ? 0.5 : 0.04); } x += bw + 0.01; } } }
  return g;
}
/** wall key cabinet with hooks, key tags, a glass door. missing=[indices] have no key. Faces +z. */
export function keyCabinet({ p, ry = 0, n = 12, cols = 6, missing = [], w = 1.0, h = 0.7, tags = true }) {
  const g = G(p, ry, 'keycabinet'); box(w, h, 0.1, C('#3a2a1a'), 0, 0, 0, g, 1); box(w - 0.08, h - 0.08, 0.02, C('#14100a'), 0, 0, 0.055, g, 1, false);
  const rows = Math.ceil(n / cols); for (let i = 0; i < n; i++) { const c = i % cols, r = Math.floor(i / cols), x = -w / 2 + 0.1 + c * (w - 0.2) / (cols - 1), y = h / 2 - 0.12 - r * (h - 0.2) / Math.max(1, rows - 1) * 0.8; cyl(0.008, 0.008, 0.05, C('#b8a88a'), x, y, 0.08, g, 6, false).rotation.x = Math.PI / 2;
    if (!missing.includes(i)) { const tg = plane(0.06, 0.1, toon(0, texOf(PT.keyTag(i + 1, { col: ['#c8a24a', '#b84a3a', '#4a7aa8'][i % 3] }))), x, y - 0.065, 0.085, g); tg.rotation.z = (rnd(i) - 0.5) * 0.15; } }
  const gl = plane(w - 0.06, h - 0.06, new THREE.MeshBasicMaterial({ color: '#9ab', transparent: true, opacity: 0.12, depthWrite: false }), 0, 0, 0.1, g); noNd(gl); return g;
}
export function vending({ p, ry = 0, body = '#2c5a6e', seed = 1 }) {
  const g = G(p, ry, 'vending'); box(0.9, 1.85, 0.8, C(PT.shade(body, 0.6)), 0, 0.925, 0, g, 1); const f = plane(0.88, 1.8, toon(0, texOf(PT.vendingFront(seed, { body }))), 0, 0.925, 0.402, g); noNd(f); f.castShadow = false;
  const gl = plane(0.55, 0.9, glowM('#cfe6ff'), -0.1, 1.2, 0.405, g); gl.material.transparent = true; gl.material.opacity = 0.18; noNd(gl);
  pool({ pos: [p[0], 0, p[2] + 0.7 * Math.cos(ry || 0)], r: 1.1, color: '#9fd0ff', op: 0.3 }); contact(g, 1.3, 1.2); return g;
}
export function iceMachine({ p, ry = 0 }) { const g = G(p, ry, 'icemachine'); box(0.8, 1.5, 0.65, C('#8a959a'), 0, 0.75, 0, g, 1); plane(0.78, 0.78, toon(0, texOf(PT.iceMachine())), 0, 1.0, 0.332, g); box(0.5, 0.18, 0.14, C('#111'), 0, 0.5, 0.3, g, 1, false); contact(g, 1.2, 1.1); return g; }
export function tv({ p, ry = 0, w = 0.62, id = null, seed = 1, tint = '#99aabb', i = 1.0, stand = true }) {
  const g = G(p, ry, 'tv'); if (stand) { box(0.8, 0.5, 0.5, C('#2a2218'), 0, 0.25, 0, g, 1); box(0.6, 0.02, 0.4, C('#111'), 0, 0.12, 0, g, 1, false); }
  const y = stand ? 0.5 : 0; box(w, w * 0.8, 0.5, C('#26262a'), 0, y + w * 0.4, 0, g, 1); const sc = plane(w * 0.82, w * 0.62, new THREE.MeshBasicMaterial({ map: texOf(PT.tvStatic(seed, { tint })), fog: false }), 0, y + w * 0.43, 0.252, g); noNd(sc);
  box(0.04, 0.4, 0.04, C('#111'), -0.1, y + w * 0.8 + 0.2, 0, g, 1, false).rotation.z = 0.5; box(0.04, 0.4, 0.04, C('#111'), 0.1, y + w * 0.8 + 0.2, 0, g, 1, false).rotation.z = -0.5;
  if (id) rig.add(id, { pos: [p[0], p[1] + 1, p[2] + 0.6], color: tint, dist: 5, i, glow: [sc] }); return g;
}
export function plant({ p, dead = false, h = 1.0, seed = 1 }) {
  const g = G(p, 0, 'plant'); cyl(0.17, 0.12, 0.28, C('#6a3a2a'), 0, 0.14, 0, g, 12); cyl(0.15, 0.15, 0.03, C('#1a1008'), 0, 0.27, 0, g, 12, false);
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + seed, l = h * (0.35 + rnd(seed + i) * 0.4), leaf = sph(0.07, C(dead ? ['#4a3a1a', '#3a3016', '#5a4a22'][i % 3] : ['#2a5a2a', '#356a30', '#244a24'][i % 3]), Math.cos(a) * 0.09 * (1 + rnd(i)), 0.3 + l * 0.5, Math.sin(a) * 0.09 * (1 + rnd(i)), g, 0.6, l * 4, 2.5); leaf.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55); }
  contact(g, 0.6, 0.6, 0.5); return g;
}
export function bin({ p, h = 0.5 }) { const g = G(p, 0, 'bin'); cyl(0.17, 0.14, h, C('#3a3f44'), 0, h / 2, 0, g, 14); cyl(0.175, 0.175, 0.02, C('#22262a'), 0, h, 0, g, 14, false); for (let i = 0; i < 3; i++) box(0.12, 0.01, 0.08, C('#d8d2c0'), (rnd(i + 3) - 0.5) * 0.1, h + 0.01, (rnd(i + 7) - 0.5) * 0.1, g, 1, false).rotation.y = i; contact(g, 0.5, 0.5, 0.5); return g; }
export function extinguisher({ p, ry = 0 }) { const g = G(p, ry, 'extinguisher'); cyl(0.08, 0.08, 0.42, C('#b22a22'), 0, 0.28, 0, g, 14); cyl(0.04, 0.06, 0.1, C('#b22a22'), 0, 0.54, 0, g, 12); box(0.02, 0.02, 0.1, C('#111'), 0, 0.6, 0.04, g, 1, false); cyl(0.082, 0.082, 0.1, C('#d8d0c0'), 0, 0.3, 0, g, 14, false); box(0.28, 0.5, 0.02, C('#6a1010'), 0, 0.35, -0.1, g, 1, false); return g; }
export function exitSign({ p, ry = 0, id = null, col = '#3dff7a' }) { const g = G(p, ry, 'exitsign'); box(0.4, 0.18, 0.08, C('#2a2a2a'), 0, 0, 0, g, 1, false); const gl = plane(0.34, 0.12, new THREE.MeshBasicMaterial({ map: texOf(PT.neonSign([{ text: 'EXIT', col }], { w: 256, h: 96, bg: '#0a1a10', frame: '#0a1a10' })), fog: false }), 0, 0, 0.042, g); noNd(gl); if (id) rig.add(id, { pos: [p[0], p[1] - 0.2, p[2]], color: col, dist: 4, i: 0.7, glow: [gl] }); return g; }
export function wallClock({ p, ry = 0, h = 11, m = 53, r = 0.18 }) { const g = G(p, ry, 'clock'); cyl(r, r, 0.05, C('#222'), 0, 0, 0, g, 24, false).rotation.x = Math.PI / 2; const face = plane(r * 2, r * 2, toon(0, texOf(PT.clockFace(h, m))), 0, 0, 0.027, g); let key = h + ':' + m; g.userData.setTime = (hh, mm) => { const k = hh + ':' + mm; if (k === key) return; key = k; face.material.map.dispose(); face.material.map = texOf(PT.clockFace(hh, mm)); face.material.needsUpdate = true; }; return g; }
export function switchPlate({ p, ry = 0, outlet = false }) { const g = G(p, ry, outlet ? 'outlet' : 'switch'); box(0.08, 0.12, 0.012, C('#c8c0a8'), 0, 0, 0, g, 1, false); if (outlet) { for (const y of [-0.025, 0.025]) box(0.04, 0.02, 0.012, C('#2a2a24'), 0, y, 0.008, g, 1, false); } else box(0.02, 0.05, 0.02, C('#e0d8c0'), 0, 0, 0.012, g, 1, false); return g; }
export function vent({ p, ry = 0, w = 0.5, h = 0.3 }) { const g = G(p, ry, 'vent'); box(w + 0.06, h + 0.06, 0.03, C('#6a6a62'), 0, 0, 0, g, 1, false); for (let i = 0; i < 6; i++) box(w, 0.012, 0.03, C('#14140f'), 0, -h / 2 + 0.03 + i * (h - 0.04) / 5, 0.018, g, 1, false).rotation.x = 0.4; return g; }
/** pipe run along a polyline of [x,y,z] points */
export function pipes({ pts, r = 0.04, color = '#6a6a64', clamps = true }) {
  const g = grp(0, 0, 0, scene, 'pipes');
  for (let i = 0; i < pts.length - 1; i++) { const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]), d = b.clone().sub(a), L = d.length(); const m = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 10), C(color)), 0, 0, 0, g, false); m.position.copy(a.clone().add(b).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); sph(r * 1.25, C(color), b.x, b.y, b.z, g);
    if (clamps) for (let k = 1; k < Math.floor(L / 0.9); k++) { const c = a.clone().add(d.clone().multiplyScalar(k * 0.9)); const cl = cyl(r * 1.3, r * 1.3, 0.04, C('#2a2a26'), c.x, c.y, c.z, g, 10, false); cl.quaternion.copy(m.quaternion); } }
  return g;
}
export function corkboard({ p, ry = 0, w = 0.9, h = 0.6, notes = ['OUT OF ORDER', 'NO PETS', 'CHECKOUT 11AM', 'WIFI DOWN'], seed = 1 }) {
  const g = G(p, ry, 'corkboard'); box(w + 0.05, h + 0.05, 0.03, C('#4a3220'), 0, 0, 0, g, 1, false); box(w, h, 0.02, C('#8a6a44'), 0, 0, 0.012, g, 1, false);
  notes.forEach((t, i) => { const pw = 0.17 + rnd(seed + i) * 0.06, n = plane(pw, pw * 1.25, toon(0, texOf(PT.notice(t, { hand: i % 2 === 0, size: 0.14 }))), -w / 2 + 0.15 + (i % 4) * (w - 0.3) / 3, (i % 2 ? -1 : 1) * 0.1, 0.026, g); n.rotation.z = (rnd(seed + i * 3) - 0.5) * 0.3; cyl(0.007, 0.007, 0.02, C('#c22'), n.position.x, n.position.y + pw * 0.55, 0.035, g, 6, false).rotation.x = Math.PI / 2; });
  return g;
}
export function framedPrint({ p, ry = 0, title = 'LAKE VIEW', seed = 1, w = 0.5, tilt = 0 }) { const g = G(p, ry, 'framedprint'); const f = plane(w, w * 0.75, toon(0, texOf(PT.artPrint(title, seed))), 0, 0, 0.02, g); g.rotation.z = tilt; box(w + 0.02, w * 0.75 + 0.02, 0.025, C('#1a140e'), 0, 0, 0.005, g, 1, false); return g; }
export function mirror({ p, ry = 0, w = 0.5, h = 0.8 }) { const g = G(p, ry, 'mirror'); box(w + 0.06, h + 0.06, 0.03, C('#2a2218'), 0, 0, 0, g, 1, false); const m = plane(w, h, glowM('#243038'), 0, 0, 0.018, g); noNd(m); return g; }
export function brochureRack({ p, ry = 0 }) { const g = G(p, ry, 'brochurerack'); box(0.4, 1.1, 0.12, C('#4a4a4a'), 0, 0.85, 0, g, 1); cyl(0.02, 0.02, 0.4, C('#333'), 0, 0.2, 0, g, 8); box(0.34, 0.03, 0.3, C('#333'), 0, 0.02, 0, g, 1, false); for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) plane(0.14, 0.2, toon(0, texOf(PT.artPrint(['SCENIC', 'FISHING', 'CAVES', 'DINER'][i], i + k * 4))), (k ? 1 : -1) * 0.09, 0.45 + i * 0.25, 0.066, g); contact(g, 0.7, 0.7, 0.4); return g; }
export function bellProp({ p, ry = 0, brass = '#c8a24a' }) { const g = G(p, ry, 'callbell'); cyl(0.07, 0.075, 0.015, C('#2a2a2a'), 0, 0.008, 0, g, 20); const dome = add(new THREE.Mesh(new THREE.SphereGeometry(0.065, 20, 10, 0, 6.283, 0, 1.45), C(brass)), 0, 0.016, 0, g, true); cyl(0.012, 0.012, 0.025, C('#8a7a4a'), 0, 0.075, 0, g, 8, false); cyl(0.02, 0.02, 0.012, C('#2a2a2a'), 0, 0.09, 0, g, 10, false); g.userData.dome = dome; return g; }
export function phone({ p, ry = 0, color = '#8a8a7a' }) { const g = G(p, ry, 'phone'); box(0.2, 0.07, 0.22, C(color), 0, 0.035, 0, g, 1); box(0.2, 0.03, 0.07, C(PT.shade(color, 0.8)), 0, 0.085, 0, g, 1, false); const r = box(0.04, 0.03, 0.22, C(color), 0, 0.105, 0, g, 1, false); cyl(0.045, 0.045, 0.012, C('#111'), 0, 0.075, 0.06, g, 14, false); return g; }
export function crtMonitor({ p, ry = 0, id = null, color = '#7affc0', text = 'NO SIGNAL', i = 0.6 }) { const g = G(p, ry, 'monitor'); box(0.38, 0.32, 0.36, C('#b8b098'), 0, 0.22, 0, g, 1); box(0.28, 0.07, 0.24, C('#a8a088'), 0, 0.03, 0.02, g, 1, false); const sc = plane(0.3, 0.23, new THREE.MeshBasicMaterial({ map: texOf(PT.neonSign([{ text, col: color }], { w: 256, h: 192, bg: '#05100a', frame: '#05100a' })), fog: false }), 0, 0.23, 0.182, g); noNd(sc); if (id) rig.add(id, { pos: [p[0], p[1] + 0.4, p[2] + 0.4], color, dist: 3.5, i, glow: [sc] }); return g; }
export function ledger({ p, ry = 0, open = true }) { const g = G(p, ry, 'ledger'); box(0.3, 0.025, 0.22, C('#3a1a1a'), 0, 0.012, 0, g, 1); box(0.28, 0.015, 0.2, C('#d8d0b0'), 0, 0.032, 0, g, 1, false); if (open) for (let i = 0; i < 6; i++) box(0.22, 0.002, 0.005, C('#2a2a3a'), 0, 0.041, -0.08 + i * 0.03, g, 1, false); return g; }
export function mug({ p, color = '#c8c0b0' }) { const g = G(p, 0, 'mug'); cyl(0.04, 0.035, 0.09, C(color), 0, 0.045, 0, g, 12); cyl(0.034, 0.034, 0.005, C('#2a1a0a'), 0, 0.088, 0, g, 12, false); const h = add(new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 6, 10, 3.2), C(color)), 0.045, 0.05, 0, g, false); h.rotation.z = -1.6; return g; }
export function papers({ p, n = 5, seed = 1 }) { const g = G(p, 0, 'papers'); for (let i = 0; i < n; i++) { const s = box(0.21, 0.003, 0.3, C(i % 2 ? '#d8d2c0' : '#cfc8b4'), (rnd(seed + i) - 0.5) * 0.08, 0.002 + i * 0.0032, (rnd(seed + i * 3) - 0.5) * 0.06, g, 1, false); s.rotation.y = (rnd(seed + i * 5) - 0.5) * 0.7; } return g; }
export function boxes({ p, ry = 0, n = 4, seed = 1 }) { const g = G(p, ry, 'boxes'); for (let i = 0; i < n; i++) { const w = 0.35 + rnd(seed + i) * 0.25, h = 0.25 + rnd(seed + i * 2) * 0.2, y = i < 2 ? 0 : 0.3; const b = box(w, h, 0.4, C(['#9a7a4a', '#8a6a3a', '#a88a58'][i % 3]), (i % 2 ? 0.3 : -0.2) * (i < 2 ? 1 : 0.4), h / 2 + (i < 2 ? 0 : 0.3), 0, g, 1); b.rotation.y = (rnd(seed + i * 4) - 0.5) * 0.4; box(0.04, h * 0.98, 0.401, C('#c0b080'), b.position.x, b.position.y, 0, g, 1, false); } contact(g, 1.2, 0.9, 0.5); return g; }
export function cart({ p, ry = 0 }) { const g = G(p, ry, 'cart'); box(0.9, 0.04, 0.5, C('#8a8f92'), 0, 0.2, 0, g, 1); box(0.9, 0.04, 0.5, C('#8a8f92'), 0, 0.9, 0, g, 1); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { box(0.03, 0.92, 0.03, C('#8a8f92'), sx * 0.43, 0.46, sz * 0.23, g, 1, false); cyl(0.05, 0.05, 0.03, C('#111'), sx * 0.43, 0.05, sz * 0.23, g, 10, false).rotation.z = Math.PI / 2; } for (let i = 0; i < 4; i++) box(0.4, 0.06, 0.3, C('#d8d4c8'), -0.15, 0.25 + i * 0.07, 0, g, 1, false); box(0.2, 0.25, 0.2, C('#3a5a8a'), 0.25, 1.05, 0, g, 1); contact(g, 1.2, 0.9, 0.5); return g; }
/** the laminated rule card on a desk/wall. .userData.setRules(rules, locked) repaints it (so it grows as rules are revealed). Faces +z. */
export function ruleCardProp({ p, ry = 0, w = 0.28, rules = [], locked = 0, title = 'NIGHT DESK RULES', tilt = 0, hand = false, standing = false }) {
  const g = G(p, ry, 'rulecard'); let cvs = PT.ruleCard(rules, { title, locked, hand }); const tex = texOf(cvs); const h = w * 1.4;
  box(w + 0.014, h + 0.014, 0.008, C('#cfd6d6'), 0, h / 2, 0, g, 1, false); const face = plane(w, h, new THREE.MeshBasicMaterial({ map: tex, color: '#e8e8e8', fog: false }), 0, h / 2, 0.006, g); noNd(face);
  g.rotation.x = standing ? -0.25 : 0; g.rotation.z = tilt;
  g.userData.setRules = (r, l = 0) => { const k = r.join('|') + l; if (g.userData.key === k) return; g.userData.key = k; const c2 = PT.ruleCard(r, { title, locked: l, hand }); const t2 = texOf(c2); face.material.map.dispose(); face.material.map = t2; face.material.needsUpdate = true; };
  g.userData.key = rules.join('|') + locked; return g;
}

// ================================================================= exterior
export function car({ p, ry = 0, color = '#6a2a2a', seed = 1, lightsOn = false }) {
  const g = G(p, ry, 'car'), body = C(color), dark = C('#101418');
  box(1.8, 0.5, 4.3, body, 0, 0.55, 0, g, 1); box(1.55, 0.5, 2.2, body, 0, 1.02, -0.15, g, 1); for (const s of [-1, 1]) { box(0.02, 0.38, 2.0, C('#1a2a38'), s * 0.78, 1.04, -0.15, g, 1, false); }
  box(1.5, 0.4, 0.02, C('#1a2a38'), 0, 1.04, 0.96, g, 1, false); box(1.5, 0.4, 0.02, C('#1a2a38'), 0, 1.04, -1.27, g, 1, false);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = cyl(0.33, 0.33, 0.24, dark, sx * 0.9, 0.33, sz * 1.35, g, 16); w.rotation.z = Math.PI / 2; cyl(0.15, 0.15, 0.25, C('#8a8f92'), sx * 0.9, 0.33, sz * 1.35, g, 10, false).rotation.z = Math.PI / 2; }
  for (const s of [-1, 1]) { const hl = box(0.35, 0.14, 0.04, glowM(lightsOn ? '#fff6c8' : '#6a6a58'), s * 0.6, 0.62, 2.16, g, 1, false); noNd(hl); box(0.3, 0.12, 0.04, glowM('#6a1010'), s * 0.62, 0.62, -2.16, g, 1, false); }
  box(0.5, 0.12, 0.02, C('#c8c8b8'), 0, 0.42, -2.16, g, 1, false); box(1.82, 0.12, 4.32, dark, 0, 0.22, 0, g, 1, false); contact(g, 2.6, 5.2, 0.7);
  const ds = decal('stain', { pos: [p[0], 0.02, p[2]], face: 'y+', size: [1.4, 2], seed, spin: ry }); return g;
}
export function streetLamp({ p, ry = 0, id = null, color = '#ffd890', i = 2.2, dist = 12, h = 5.2 }) {
  const g = G(p, ry, 'streetlamp'); cyl(0.07, 0.11, h, C('#2a2e2a'), 0, h / 2, 0, g, 10); box(1.0, 0.07, 0.07, C('#2a2e2a'), 0.5, h, 0, g, 1, false); box(0.4, 0.1, 0.22, C('#1c1e1c'), 0.95, h - 0.02, 0, g, 1);
  const gl = box(0.34, 0.03, 0.18, glowM(color), 0.95, h - 0.09, 0, g, 1, false); noNd(gl); const wp = new THREE.Vector3(0.95, h - 0.3, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
  if (id) rig.add(id, { pos: [p[0] + wp.x, h - 0.3, p[2] + wp.z], color, dist, i, glow: [gl] });
  cone({ from: [p[0] + wp.x, h - 0.1, p[2] + wp.z], to: [p[0] + wp.x, 0.1, p[2] + wp.z], r0: 0.1, r1: 2.4, color, op: 0.14 }); pool({ pos: [p[0] + wp.x, 0, p[2] + wp.z], r: 3.2, color, op: 0.5 }); return g;
}
/** roadside motel sign on a pole: lit lines of text (neon). id registers a flickerable red/green light. */
export function signPole({ p, ry = 0, h = 6.5, lines = [{ text: 'PINEBROOK', col: '#ff4a5a' }, { text: 'MOTOR COURT', col: '#ffd070' }, { text: 'VACANCY', col: '#40ff9a' }], id = null, color = '#ff6a70', i = 2.4, dist = 14 }) {
  const g = G(p, ry, 'signpole'); cyl(0.12, 0.16, h, C('#2e2e30'), 0, h / 2, 0, g, 10); box(2.4, 2.6, 0.3, C('#1a1820'), 0, h + 0.6, 0, g, 1);
  const face = plane(2.2, 2.4, new THREE.MeshBasicMaterial({ map: texOf(PT.neonSign(lines, { w: 512, h: 560 })), fog: false }), 0, h + 0.6, 0.155, g); noNd(face); const back = face.clone(); back.rotation.y = Math.PI; back.position.z = -0.155; g.add(back);
  for (const s of [-1, 1]) box(0.06, 2.6, 0.34, C('#34303c'), s * 1.2, h + 0.6, 0, g, 1, false);
  if (id) rig.add(id, { pos: [p[0] + Math.sin(ry) * 1.6, h - 0.6, p[2] + Math.cos(ry) * 1.6], color, dist, i, glow: [face], glowCol: '#ffffff' }); return g;
}
export function fence({ from, to, h = 1.6, post = 2.4, color = '#4a4e50' }) { const g = grp(0, 0, 0, scene, 'fence'); const L = Math.hypot(to[0] - from[0], to[1] - from[1]), a = Math.atan2(-(to[1] - from[1]), to[0] - from[0]); const f = grp(from[0], 0, from[1], g); f.rotation.y = a; const wire = new THREE.MeshBasicMaterial({ color: '#555a5c', transparent: true, opacity: 0.35, side: THREE.DoubleSide }); noNd(plane(L, h, wire, L / 2, h / 2, 0, f)); for (let x = 0; x <= L + 0.01; x += post) cyl(0.035, 0.035, h + 0.2, C(color), x, h / 2, 0, f, 8); box(L, 0.04, 0.04, C(color), L / 2, h, 0, f, 1, false); return g; }
export function pine({ p, s = 1, seed = 1 }) { const g = G(p, 0, 'pine'); cyl(0.12 * s, 0.2 * s, 2 * s, C('#2a1e14'), 0, s, 0, g, 8); for (let i = 0; i < 4; i++) add(new THREE.Mesh(new THREE.ConeGeometry((1.5 - i * 0.28) * s, 1.6 * s, 9), C(['#10241a', '#142c1e', '#0e2016', '#16301f'][(i + seed) % 4])), 0, (1.8 + i * 1.0) * s, 0, g); return g; }
export function deadTree({ p, s = 1, seed = 1 }) { const g = G(p, 0, 'deadtree'); cyl(0.1 * s, 0.22 * s, 3 * s, C('#1c1612'), 0, 1.5 * s, 0, g, 7); for (let i = 0; i < 6; i++) { const a = i * 1.1 + seed, b = cyl(0.025 * s, 0.07 * s, 1.4 * s, C('#1c1612'), Math.cos(a) * 0.4 * s, (2.0 + i * 0.25) * s, Math.sin(a) * 0.4 * s, g, 6); b.rotation.set(Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0); } return g; }
export function dumpster({ p, ry = 0 }) { const g = G(p, ry, 'dumpster'); box(1.9, 1.1, 1.0, surface('metal', { color: '#2e4a3a', rust: 0.5, seed: 3 }), 0, 0.7, 0, g, 1); box(1.95, 0.08, 1.05, C('#1c2a22'), 0, 1.28, 0, g, 1, false); for (const s of [-1, 1]) cyl(0.05, 0.05, 0.1, C('#111'), s * 0.8, 0.1, 0.4, g, 8, false); contact(g, 2.6, 1.8, 0.7); return g; }
export function bollard({ p }) { const g = G(p, 0, 'bollard'); cyl(0.09, 0.09, 0.9, C('#c8c040'), 0, 0.45, 0, g, 10); cyl(0.095, 0.095, 0.1, C('#222'), 0, 0.6, 0, g, 10, false); return g; }
export function wheelStop({ p, ry = 0 }) { const g = G(p, ry, 'wheelstop'); box(1.8, 0.12, 0.16, C('#6a6a68'), 0, 0.06, 0, g, 1); return g; }

/** the little things that make a counter look used: pens, clips, coins, sticky notes, crumbs, a rubber band. Scatter over a small area. */
export function deskJunk({ p, ry = 0, n = 10, seed = 1, w = 0.6, d = 0.25 }) {
  const g = G(p, ry, 'deskjunk');
  for (let i = 0; i < n; i++) { const k = i % 5, x = (rnd(seed + i) - 0.5) * w, z = (rnd(seed + i * 3) - 0.5) * d, a = rnd(seed + i * 7) * 6.28;
    if (k === 0) { const pen = cyl(0.005, 0.005, 0.14, C(['#2255aa', '#aa2222', '#222222'][i % 3]), x, 0.006, z, g, 6, false); pen.rotation.z = Math.PI / 2; pen.rotation.y = a; }
    else if (k === 1) { const cl = add(new THREE.Mesh(new THREE.TorusGeometry(0.01, 0.0015, 4, 8), C('#b8b8b8')), x, 0.003, z, g, false); cl.rotation.x = Math.PI / 2; cl.scale.x = 1.8; cl.rotation.z = a; }
    else if (k === 2) { cyl(0.012, 0.012, 0.002, C('#a8a090'), x, 0.002, z, g, 10, false); }
    else if (k === 3) { const sn = box(0.07, 0.003, 0.07, C(['#e8e060', '#e090a0'][i % 2]), x, 0.002, z, g, 1, false); sn.rotation.y = a; }
    else { const cr = box(0.005, 0.004, 0.005, C('#d8c8a0'), x, 0.002, z, g, 1, false); cr.rotation.y = a; }
  }
  return g;
}
/** small hinged table sign (A-frame) with text, e.g. 'PLEASE RING FOR SERVICE' */
export function signStand({ p, ry = 0, text = 'PLEASE RING FOR SERVICE', w = 0.2, h = 0.12 }) {
  const g = G(p, ry, 'signstand'); for (const s of [-1, 1]) { const b = box(w, h, 0.006, C('#d0cab8'), 0, h / 2 + 0.002, s * 0.03, g, 1, false); b.rotation.x = -s * 0.28; }
  const f = plane(w * 0.92, h * 0.88, toon(0, texOf(PT.notice(text, { w: 384, h: 256, size: 0.2, hand: false, paper: '#e8e0c8' }))), 0, h / 2 + 0.004, 0.0345, g); f.rotation.x = -0.28; return g;
}

export function wetFloorSign({ p, ry = 0 }) { const g = G(p, ry, 'wetfloor'); for (const s of [-1, 1]) { const b = box(0.26, 0.55, 0.012, C('#e8c820'), 0, 0.28, s * 0.09, g, 1, false); b.rotation.x = -s * 0.2; box(0.16, 0.2, 0.002, C('#111'), 0, 0.34, s * 0.098 + s * 0.012, g, 1, false).rotation.x = -s * 0.2; } return g; }
export function umbrellaStand({ p }) { const g = G(p, 0, 'umbrellastand'); cyl(0.13, 0.11, 0.55, C('#3a3f44'), 0, 0.275, 0, g, 12); for (let i = 0; i < 4; i++) { const u = cyl(0.01, 0.025, 0.7, C(['#222', '#4a2222', '#223a4a', '#333'][i]), (rnd(i) - 0.5) * 0.1, 0.65, (rnd(i + 4) - 0.5) * 0.1, g, 6, false); u.rotation.set((rnd(i + 2) - 0.5) * 0.5, 0, (rnd(i + 7) - 0.5) * 0.5); } contact(g, 0.5, 0.5, 0.5); return g; }
export function doorMat({ p, ry = 0, w = 1.0, d = 0.6 }) { const g = G(p, ry, 'doormat'); box(w, 0.025, d, surface('fabric', { color: '#2a2622', seed: 4 }), 0, 0.0125, 0, g, 0.6, false); box(w - 0.1, 0.027, 0.04, C('#5a1a1a'), 0, 0.0135, 0, g, 1, false); return g; }
export function bench({ p, ry = 0, w = 1.3 }) { const g = G(p, ry, 'bench'); const m = surface('wood', { color: '#4a3a28', seed: 5 }); box(w, 0.05, 0.38, m, 0, 0.45, 0, g, 1); for (const s of [-1, 1]) box(0.05, 0.45, 0.34, m, s * (w / 2 - 0.1), 0.225, 0, g, 1, false); box(w, 0.35, 0.04, m, 0, 0.72, -0.17, g, 1); contact(g, w + 0.4, 0.8, 0.5); return g; }
