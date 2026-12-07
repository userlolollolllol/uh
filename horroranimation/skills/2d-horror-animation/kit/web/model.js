// 3D modeling toolkit: build real objects, not stacks of boxes.
// dress.js/props.js give you box + cylinder + sphere. This file adds the shapes that make a model read as an OBJECT:
//   rbox (bevelled/rounded box), lathe (vases, lamps, bottles, newel posts), extrude (any 2D outline made solid: chairs,
//   keys, gravestones, brackets), tube (pipes, cables, banisters along a path), limb (tapered bone/leg/arm between two points),
//   cloth (curtains, sheets, tarps with folds), blob (lumpy organic mass), torus, capsule, frustum (tapered box), dome.
// Two ways to use it:
//   1. functions:  rbox(0.5,0.1,0.5, 0.02, 'leather#4a2a22', 0,0.45,0, g)
//   2. a declarative spec:  model({kind:'armchair', p:[1,0,2], ry:0.4, parts:[ {t:'rbox', size:[.8,.3,.8], r:.04, m:'leather#4a2a22', at:[0,.4,0]}, ... ]})
// Read references/MODELING.md before building anything bigger than a mug.
import { THREE, PT, add, grp, glowM, noNd, decalM, scene, rig } from './engine.js';
import { C, tag, surface, hasSurface, rnd } from './dress.js';

// ---------------------------------------------------------------- materials from short strings
/** material from a short description.
 *  'leather#4a2a22' -> surface('leather',{color:'#4a2a22'})   'wood' -> surface('wood')   '#3a3f44' -> flat toon colour
 *  {s:'plaid', color:'#..', accent:'#..'} -> surface with options   {glow:'#ffd890'} -> emissive (unlit) colour   a THREE.Material or an array passes through. */
export function mat(m) {
  if (!m) return C('#777777');
  if (m.isMaterial || Array.isArray(m)) return m;
  if (typeof m === 'string') {
    if (m[0] === '#') return C(m);
    const [k, col] = m.split('#'); if (!hasSurface(k)) throw new Error(`model: unknown surface "${k}"`);
    return surface(k, col ? { color: '#' + col } : {});
  }
  if (m.glow) return glowM(m.glow);
  if (m.s) { const { s, ...o } = m; return surface(s, o); }
  if (m.c) { const { c, ...o } = m; return C(c, o); }
  return C('#777777');
}
const dbl = new Map();
/** two-sided version of a material (cloth, leaves, paper) */
export const twoSided = (m) => { m = mat(m); if (!dbl.has(m)) { const c = m.clone(); c.side = THREE.DoubleSide; dbl.set(m, c); } return dbl.get(m); };

const UVK = (geo, k) => { const uv = geo.attributes.uv; if (uv && k !== 1) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k, uv.getY(i) * k); return geo; };
const mesh = (geo, m, x, y, z, parent, shadow = true) => add(new THREE.Mesh(geo, mat(m)), x, y, z, parent, shadow);
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);

// ---------------------------------------------------------------- primitives
const rrShape = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2); s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
/** box with rounded edges. r = edge radius (clamped to fit). Looks like a cushion/appliance/book instead of a crate. tile = metres per texture repeat. */
export function rbox(w, h, d, r, m, x = 0, y = 0, z = 0, parent = scene, tile = 1, shadow = true) {
  r = Math.max(0.002, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
  const geo = new THREE.ExtrudeGeometry(rrShape(w - 2 * r, h - 2 * r, r), { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 3, curveSegments: 4 });
  geo.translate(0, 0, -(d - 2 * r) / 2); return mesh(UVK(geo, 1 / tile), m, x, y, z, parent, shadow);
}
/** tapered box (a frustum with a rectangular footprint): bases of lamps, tapering table legs, sloped hoods. bottom w0×d0, top w1×d1. */
export function frustum(w0, d0, w1, d1, h, m, x = 0, y = 0, z = 0, parent = scene, shadow = true) {
  const geo = new THREE.CylinderGeometry(0.7071, 0.7071, h, 4, 1); geo.rotateY(Math.PI / 4);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const top = p.getY(i) > 0, sx = top ? w1 : w0, sz = top ? d1 : d0; p.setX(i, p.getX(i) * sx * 1.4142); p.setZ(i, p.getZ(i) * sz * 1.4142); }
  geo.computeVertexNormals(); return mesh(geo, m, x, y, z, parent, shadow);
}
/** surface of revolution. profile = [[radius, y], ...] (any order; sorted bottom→top). Vases, bottles, lamp bodies, balusters, wheels, bowls, bells, pots. */
export function lathe(profile, m, x = 0, y = 0, z = 0, parent = scene, seg = 20, shadow = true) {
  let pts = profile.map(([r, yy]) => new THREE.Vector2(Math.max(0.0001, r), yy)); if (pts[0].y > pts[pts.length - 1].y) pts = pts.reverse();
  return mesh(new THREE.LatheGeometry(pts, seg), twoSided(m), x, y, z, parent, shadow);
}
/** dome / bowl: half-sphere shell. up=true dome, up=false bowl. */
export function dome(r, m, x = 0, y = 0, z = 0, parent = scene, up = true, seg = 20) { const pts = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; pts.push([Math.cos(a) * r, (up ? 1 : -1) * Math.sin(a) * r]); } return lathe(pts, m, x, y, z, parent, seg); }
/** make any 2D outline solid. pts = [[x,y],...] (closed automatically); holes = [[[x,y],...], ...]. depth = thickness; bevel = edge rounding (0 = sharp).
 *  axis 'z' (default): outline in the XY plane, thickness along z (a sign, a chair side, a gravestone, a key).
 *  axis 'y': outline lies flat on the XZ plane (outline y becomes -z), thickness goes UP (a tabletop, a rug, a rooftop plan). Centred on the origin in the thickness axis. */
export function extrude(pts, depth, m, x = 0, y = 0, z = 0, parent = scene, { bevel = 0, axis = 'z', holes = [], tile = 1, shadow = true } = {}) {
  const sh = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))); for (const h of holes) sh.holes.push(new THREE.Path(h.map(([a, b]) => new THREE.Vector2(a, b))));
  const b = Math.min(bevel, depth / 2 - 0.0005);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.001, depth - 2 * Math.max(0, b)), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 8 });
  geo.translate(0, 0, -(depth - 2 * Math.max(0, b)) / 2); if (axis === 'y') geo.rotateX(-Math.PI / 2);
  return mesh(UVK(geo, 1 / tile), m, x, y, z, parent, shadow);
}
/** a round pipe/cable/rope/banister following a smooth path. pts = [[x,y,z],...]. */
export function tube(pts, r, m, parent = scene, { closed = false, seg = 0, radial = 8, shadow = true } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map(V), closed, 'catmullrom', 0.4);
  return mesh(new THREE.TubeGeometry(curve, seg || Math.max(8, pts.length * 8), r, radial, closed), m, 0, 0, 0, parent, shadow);
}
/** tapered cylinder from point a to point b: legs, arms, bones, struts, branches, table legs at an angle. r0 at a, r1 at b. Round caps if cap=true. */
export function limb(a, b, r0, r1, m, parent = scene, { seg = 10, cap = false, shadow = true } = {}) {
  const A = V(a), B = V(b), d = B.clone().sub(A), L = d.length(), g = grp(0, 0, 0, parent);
  const o = mesh(new THREE.CylinderGeometry(r1, r0, L, seg), m, 0, 0, 0, g, shadow); o.position.copy(A.clone().add(B).multiplyScalar(0.5)); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  if (cap) for (const [p, r] of [[A, r0], [B, r1]]) { const s = mesh(new THREE.SphereGeometry(r, seg, 8), m, p.x, p.y, p.z, g, shadow); }
  return g;
}
export function capsule(r, len, m, x = 0, y = 0, z = 0, parent = scene, shadow = true) { return mesh(new THREE.CapsuleGeometry(r, len, 4, 12), m, x, y, z, parent, shadow); }
export function torus(R, r, m, x = 0, y = 0, z = 0, parent = scene, { arc = Math.PI * 2, seg = 24, shadow = true } = {}) { return mesh(new THREE.TorusGeometry(R, r, 8, seg, arc), m, x, y, z, parent, shadow); }
export function spike(r, h, m, x = 0, y = 0, z = 0, parent = scene, seg = 14, shadow = true) { return mesh(new THREE.ConeGeometry(r, h, seg), m, x, y, z, parent, shadow); }
/** hanging cloth: curtains, bedsheets, tarps, tablecloths, banners. Hangs from the top edge (y = h) down to y.
 *  folds = number of vertical folds, amp = fold depth (m), sag = hem waviness (m), pinch = width at the top as a fraction of w (0.5 = gathered curtain, 1 = straight sheet). */
export function cloth(w, h, m, x = 0, y = 0, z = 0, parent = scene, { folds = 6, amp = 0.05, sag = 0.02, pinch = 0.7, seed = 1, seg = [24, 10] } = {}) {
  const geo = new THREE.PlaneGeometry(w, h, seg[0], seg[1]), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w + 0.5, v = 1 - (p.getY(i) / h + 0.5), ph = u * folds * Math.PI * 2 + seed;
    p.setZ(i, Math.sin(ph) * amp * (0.35 + 0.65 * v));
    p.setY(i, p.getY(i) + Math.sin(ph + 1.3) * sag * v);
    p.setX(i, p.getX(i) * (pinch + (1 - pinch) * v));
  }
  geo.translate(0, -h / 2, 0); geo.computeVertexNormals(); return mesh(geo, twoSided(m), x, y + h, z, parent, true);
}
/** lumpy organic mass (sacks, boulders, creature bodies, bushes, bags of rubbish). rough = lumpiness 0..1, sx/sy/sz = stretch. Deterministic per seed. */
export function blob(r, m, x = 0, y = 0, z = 0, parent = scene, { rough = 0.25, seed = 1, sx = 1, sy = 1, sz = 1, detail = 3, shadow = true } = {}) {
  const geo = new THREE.IcosahedronGeometry(1, detail), p = geo.attributes.position, s1 = rnd(seed) * 6, s2 = rnd(seed + 3) * 6, s3 = rnd(seed + 7) * 6;
  for (let i = 0; i < p.count; i++) { const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i); const n = Math.sin(vx * 2.3 + s1) * Math.sin(vy * 2.9 + s2) + Math.sin(vz * 3.7 + s3) * 0.6 + Math.sin((vx + vy + vz) * 5.1 + s1) * 0.25; const k = 1 + n * rough * 0.5; p.setXYZ(i, vx * r * sx * k, vy * r * sy * k, vz * r * sz * k); }
  geo.computeVertexNormals(); return mesh(geo, m, x, y, z, parent, shadow);
}
/** flat panel with an outline (a sign, a door panel, a poster) and a painted texture/material on its front. */
export function panel(w, h, m, x = 0, y = 0, z = 0, parent = scene, thick = 0.01) { return rbox(w, h, thick, Math.min(0.004, thick / 2.2), m, x, y, z, parent, 1, false); }

// ---------------------------------------------------------------- repeat / mirror helpers
/** call fn(i) n times; fn builds into the given parent with the offset applied for you: row(g, 5, [0.2,0,0], (p,i)=>box(..., p)) */
export function row(parent, n, step, fn) { const out = []; for (let i = 0; i < n; i++) { const g = grp(step[0] * i, step[1] * i, step[2] * i, parent); fn(g, i); out.push(g); } return out; }
/** n copies around the Y axis at radius R (chair legs round a table, candles on a ring, spokes, fence posts round a grave) */
export function ring(parent, n, R, fn, { start = 0, face = true } = {}) { const out = []; for (let i = 0; i < n; i++) { const a = start + (i / n) * Math.PI * 2, g = grp(Math.cos(a) * R, 0, Math.sin(a) * R, parent); if (face) g.rotation.y = -a; fn(g, i); out.push(g); } return out; }
/** build fn(sideGroup, +1) and fn(sideGroup, -1): a left and right half. side group is mirrored on x so positive x on the right half is the side's outside. */
export function mirrorX(parent, fn) { const a = grp(0, 0, 0, parent), b = grp(0, 0, 0, parent); b.scale.x = -1; fn(a, 1); fn(b, -1); return [a, b]; }

// ---------------------------------------------------------------- measuring and finishing
/** world-size of an object */
export function sizeOf(o) { const b = new THREE.Box3().setFromObject(o), s = new THREE.Vector3(); b.getSize(s); return { w: s.x, h: s.y, d: s.z, min: b.min.clone(), max: b.max.clone() }; }
/** scale an object so its height (or width/depth) matches a real-world dimension. fit(o,{h:0.9}) */
export function fit(o, { h, w, d }) { const s = sizeOf(o), k = h ? h / s.h : w ? w / s.w : d / s.d; o.scale.multiplyScalar(k); return o; }
/** put the object's lowest point on y=0 and centre it in x/z (call after building anything freeform) */
export function ground(o) { o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); o.position.y -= b.min.y - (o.parent ? o.parent.position.y : 0); return o; }
/** soft dark footprint under an object (fake ambient occlusion). Every standing object should have one. */
export function contactShadow(g, w, d, op = 0.7, y = 0.012) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), decalM(PT.decalGrime(1, '#000'), { opacity: op })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.userData.decal = true; noNd(m); g.add(m); return m; }
/** merge static same-material meshes of a group into one mesh per material (fewer draw calls). NOTE: tools/scene_audit.mjs counts meshes, so merge only very dense props (grass, rubble, books), never your hero props. */
export function bake(group) {
  group.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), by = new Map(), kill = [];
  group.traverse((o) => { if (!o.isMesh || o.userData.decal || o.userData.noNd || Array.isArray(o.material)) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); const k = o.material.uuid; if (!by.has(k)) by.set(k, { m: o.material, gs: [], sh: o.castShadow }); by.get(k).gs.push(g); kill.push(o); });
  for (const o of kill) o.parent.remove(o);
  for (const { m, gs, sh } of by.values()) { const n = gs.reduce((a, g) => a + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0; for (const g of gs) { if (!g.attributes.normal) g.computeVertexNormals(); P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); const me = new THREE.Mesh(G, m); me.castShadow = sh; me.receiveShadow = true; group.add(me); }
  return group;
}

// ---------------------------------------------------------------- declarative model spec
const part = (P, parent) => {
  const at = P.at || [0, 0, 0], [x, y, z] = at, t = P.t, m = P.m, size = P.size || [0.1, 0.1, 0.1];
  const build = (par) => {
    let o;
    switch (t) {
      case 'box': o = mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), m, x, y, z, par, P.shadow !== false); break;
      case 'rbox': o = rbox(size[0], size[1], size[2], P.r ?? 0.02, m, x, y, z, par, P.tile || 1, P.shadow !== false); break;
      case 'frustum': o = frustum(P.base[0], P.base[1], P.top[0], P.top[1], P.h, m, x, y, z, par); break;
      case 'cyl': o = mesh(new THREE.CylinderGeometry(P.rt ?? P.r ?? 0.1, P.rb ?? P.r ?? 0.1, P.h ?? 0.2, P.seg || 16), m, x, y, z, par, P.shadow !== false); break;
      case 'cone': case 'spike': o = spike(P.r ?? 0.1, P.h ?? 0.2, m, x, y, z, par, P.seg || 14); break;
      case 'sph': o = mesh(new THREE.SphereGeometry(P.r ?? 0.1, 18, 12), m, x, y, z, par); if (P.scale) o.scale.set(...P.scale); break;
      case 'capsule': o = capsule(P.r ?? 0.05, P.len ?? 0.2, m, x, y, z, par); break;
      case 'torus': o = torus(P.R ?? 0.1, P.r ?? 0.01, m, x, y, z, par, { arc: P.arc, seg: P.seg }); break;
      case 'lathe': o = lathe(P.profile, m, x, y, z, par, P.seg || 20); break;
      case 'dome': o = dome(P.r ?? 0.2, m, x, y, z, par, P.up !== false); break;
      case 'extrude': o = extrude(P.pts, P.depth ?? 0.05, m, x, y, z, par, { bevel: P.bevel || 0, axis: P.axis || 'z', holes: P.holes || [], tile: P.tile || 1 }); break;
      case 'tube': o = tube(P.pts, P.r ?? 0.02, m, par, { closed: P.closed, radial: P.radial }); o.position.set(x, y, z); break;
      case 'limb': o = limb(P.a, P.b, P.r0 ?? 0.04, P.r1 ?? 0.03, m, par, { cap: P.cap }); o.position.set(x, y, z); break;
      case 'cloth': o = cloth(P.w ?? 1, P.h ?? 2, m, x, y, z, par, P); break;
      case 'blob': o = blob(P.r ?? 0.3, m, x, y, z, par, P); break;
      case 'plane': o = mesh(new THREE.PlaneGeometry(size[0], size[1]), P.double ? twoSided(m) : m, x, y, z, par, false); break;
      case 'glow': o = mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), { glow: P.color || '#ffd890' }, x, y, z, par, false); noNd(o); break;
      case 'group': o = grp(x, y, z, par); for (const c of P.children || []) part(c, o); break;
      case 'repeat': { o = grp(x, y, z, par); for (let i = 0; i < (P.n || 2); i++) { const g = grp((P.step || [0.1, 0, 0])[0] * i, (P.step || [0, 0, 0])[1] * i, (P.step || [0, 0, 0])[2] * i, o); part(P.part, g); } break; }
      case 'ring': { o = grp(x, y, z, par); ring(o, P.n || 4, P.radius ?? 0.3, (g) => part(P.part, g), { face: P.face !== false }); break; }
      default: throw new Error(`model: unknown part type "${t}"`);
    }
    if (P.rot) o.rotation.set(P.rot[0], P.rot[1], P.rot[2]); if (P.scale && t !== 'sph') o.scale.set(...(Array.isArray(P.scale) ? P.scale : [P.scale, P.scale, P.scale]));
    return o;
  };
  if (P.mirror === 'x') { const a = grp(0, 0, 0, parent), b = grp(0, 0, 0, parent); b.scale.x = -1; build(a); build(b); return a; }
  if (P.mirror === 'z') { const a = grp(0, 0, 0, parent), b = grp(0, 0, 0, parent); b.scale.z = -1; build(a); build(b); return a; }
  return build(parent);
};
/** build a whole object from a plain-data spec. Returns the Group (tagged userData.kind).
 *  spec: { kind:'armchair', p:[x,y,z], ry:0, s:1 (uniform scale), height:0.9 (auto-fit to this real height), contact:[w,d], light:{id,at:[x,y,z],color,dist,i}, parts:[ ... ] }
 *  part: { t:'rbox', size:[w,h,d], r:0.03, m:'leather#4a2a22', at:[x,y,z], rot:[rx,ry,rz], scale, mirror:'x'|'z' }
 *  types: box rbox frustum{base,top,h} cyl{rt,rb,h|r} cone sph{r,scale} capsule{r,len} torus{R,r,arc} lathe{profile} dome{r,up} extrude{pts,depth,bevel,axis,holes}
 *         tube{pts,r} limb{a,b,r0,r1,cap} cloth{w,h,folds,amp,sag,pinch} blob{r,rough,seed,sx,sy,sz} plane{size,double} glow{size,color} group{children} repeat{n,step,part} ring{n,radius,part} */
export function model(spec) {
  const g = grp((spec.p || [0, 0, 0])[0], (spec.p || [0, 0, 0])[1], (spec.p || [0, 0, 0])[2], scene, spec.kind || 'model'); g.rotation.y = spec.ry || 0; if (spec.s) g.scale.setScalar(spec.s);
  for (const P of spec.parts || []) part(P, g);
  if (spec.height) { g.scale.setScalar(1); g.scale.setScalar(spec.height / Math.max(0.001, sizeOf(g).h)); }
  if (spec.contact) contactShadow(g, spec.contact[0], spec.contact[1], spec.contactOp ?? 0.7);
  if (spec.light) { const L = spec.light, a = L.at || [0, 1, 0], c = Math.cos(spec.ry || 0), s = Math.sin(spec.ry || 0), P0 = spec.p || [0, 0, 0]; rig.add(L.id, { pos: [P0[0] + a[0] * c + a[2] * s, P0[1] + a[1], P0[2] - a[0] * s + a[2] * c], color: L.color || '#ffc878', dist: L.dist || 6, i: L.i ?? 1.2, glow: [] }); }
  return g;
}
export { tag };
