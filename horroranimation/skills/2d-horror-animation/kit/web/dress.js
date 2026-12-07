// Set-dressing library, part 1: structure, surfaces, decals, atmosphere.  (props.js has furniture, objects, exterior.)
// Use these instead of hand-placing five boxes. Every builder tags userData.kind so tools/scene_audit.mjs can count
// distinct prop types, and bakes in its own small details (trim, hinges, handles, seams, contact shadows).
// All positions are metres, y up. `p` is where a thing stands (floor level), `ry` its yaw in radians.
import { THREE, PT, tbox, add, grp, toon, texOf, surf, glowM, noNd, additiveM, decalM, scene, rig, SH } from './engine.js';
import { SURFACES2, DECALS2 } from './paint2.js';
import { SURFACES3, DECALS3 } from './paint3.js';
import * as RS from './roomsize.js';

// ---------------------------------------------------------------- tiny helpers
const colCache = new Map();
/** flat toon colour material (cached) */
export const C = (hex, opts = {}) => { const k = hex + JSON.stringify(opts); if (!colCache.has(k)) colCache.set(k, toon(hex, null, opts)); return colCache.get(k); };
export const tag = (g, kind) => { g.userData.kind = kind; return g; };
/** box(w,h,d, material, x,y,z, parent, tileMetres, castShadow) */
export const box = (w, h, d, m, x = 0, y = 0, z = 0, parent = scene, tile = 1, shadow = true) => add(tbox(w, h, d, m, tile), x, y, z, parent, shadow);
export const cyl = (rt, rb, h, m, x = 0, y = 0, z = 0, parent = scene, seg = 14, shadow = true) => add(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m), x, y, z, parent, shadow);
export const sph = (r, m, x = 0, y = 0, z = 0, parent = scene, sx = 1, sy = 1, sz = 1) => { const s = add(new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m), x, y, z, parent); s.scale.set(sx, sy, sz); return s; };
export const plane = (w, h, m, x = 0, y = 0, z = 0, parent = scene, shadow = false) => add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), x, y, z, parent, shadow);
export const rnd = PT.rnd;

// ---------------------------------------------------------------- surface catalogue
const PAINT = {
  wall: (o) => PT.paintWall(o.color || '#8d9a8a', o), wallpaper: (o) => PT.wallpaper(o.color || '#7a4a4a', o.accent || '#a77a5a', o.seed || 2),
  carpet: (o) => PT.carpet(o.color || '#5a2f35', o.accent || '#b0864a', o.seed || 3), lino: (o) => PT.linoleum(o.color || '#c9c2a8', o.accent || '#6c6a5c', o.seed || 4),
  tile: (o) => PT.tiles(o.color || '#bcc8c0', o.grout || '#5a5e55', o.seed || 5), ceiling: (o) => PT.ceilingTile(o.color || '#b9b49f', o.seed || 6),
  concrete: (o) => PT.concrete(o.color || '#7c7d78', o.seed || 7), asphalt: (o) => PT.asphalt(o.seed || 8, o), brick: (o) => PT.brick(o.color || '#7a4338', o.seed || 9),
  metal: (o) => PT.metal(o.color || '#7d858b', o.seed || 10, o.rust ?? 0.3), fabric: (o) => PT.fabric(o.color || '#6d5a42', o.seed || 11),
  wood: (o) => PT.wood(o.color || '#5a3a24', o.seed || 12, o.n || 5), planks: (o) => PT.planks(o.color || '#8a6a44', o), stone: (o) => PT.stone(o.color || '#9a948a', o.seed || 9),
  grass: (o) => PT.grass(o.color || '#3c5a34', o.seed || 5), laminate: (o) => PT.laminate(o.color || '#b8b0a0', o.seed || 21),
};
Object.assign(PAINT, SURFACES3);   // texture pack 3 (paint3.js, v9): herringbone checker hextile terrazzo marble flagstone cobble pavers mud rubber epoxy deck hay shiplap beadboard floral damask stucco siding castlewall mosaic acoustic padded frosted tin drywall lockermetal steel cork foam chainlink velvet quilt ivy roots bone flesh ice charred ooze paintedbrick
Object.assign(PAINT, SURFACES2);   // texture pack 2 (paint2.js): parquet floortile subway corrugated diamondplate wiremesh cardboard leather plaid rug dirt gravel snow sand bark moss institutional cinderblock panelling stripes nursery popcorn attic decayed mould bloodwall chalkboard tarp burlap organic inkpool roadmark
export const hasSurface = (k) => k in PAINT;
export const surfaceKinds = () => Object.keys(PAINT);
export const decalKinds = () => Object.keys(DECALS);
/** cached tiled material: surface('carpet', {color:'#5a2f35'}), surface('wall', {color, wainscot:0.3}) ... kinds: wall wallpaper carpet lino tile ceiling concrete asphalt brick metal fabric wood planks stone grass laminate */
export function surface(kind, o = {}) { return surf(kind + JSON.stringify(o), () => PAINT[kind](o)); }

// ---------------------------------------------------------------- walls, floors, ceilings, rooms
/** a straight wall from [x,z] to [x,z] with openings (doors/windows/pass-throughs) and trim on both faces.
 *  mats: {a, b} surface for the +side (left of from->to) and -side. openings: [{at, w, h, y}] at = metres from `from` to the opening centre. */
export function wall({ from, to, h = 2.8, t = 0.16, y = 0, openings = [], mats = {}, base = '#2a241e', crown = null, tile = 2, rail = null, casing = true }) {
  const dx = to[0] - from[0], dz = to[1] - from[1], L = Math.hypot(dx, dz), g = grp(from[0], y, from[1], scene, 'wall');
  g.rotation.y = Math.atan2(-dz, dx);
  const core = C('#3a3630'), A = mats.a || surface('wall'), B = mats.b || A, faces = [core, core, core, core, A, B];
  const ops = openings.slice().sort((p, q) => p.at - q.at); let cur = 0; const solids = [];
  const piece = (x0, x1, y0, y1) => { if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return; box(x1 - x0, y1 - y0, t, faces, (x0 + x1) / 2, (y0 + y1) / 2, 0, g, tile); };
  for (const o of ops) { const a = o.at - o.w / 2, b = o.at + o.w / 2, oy = o.y || 0; piece(cur, a, 0, h); solids.push([cur, a]); piece(a, b, oy + o.h, h); if (oy > 0.01) piece(a, b, 0, oy); cur = b; }
  piece(cur, L, 0, h); solids.push([cur, L]);
  for (const [x0, x1] of solids) if (x1 - x0 > 0.05) {
    if (base) for (const s of [-1, 1]) { box(x1 - x0, 0.13, 0.035, C(base), (x0 + x1) / 2, 0.065, s * (t / 2 + 0.0175), g, 1, false); box(x1 - x0, 0.025, 0.05, C(base), (x0 + x1) / 2, 0.142, s * (t / 2 + 0.025), g, 1, false); }   // skirting + cap
    if (crown) for (const s of [-1, 1]) { box(x1 - x0, 0.08, 0.06, C(crown), (x0 + x1) / 2, h - 0.04, s * (t / 2 + 0.03), g, 1, false); box(x1 - x0, 0.04, 0.1, C(crown), (x0 + x1) / 2, h - 0.1, s * (t / 2 + 0.05), g, 1, false); }   // crown + cove step
    if (rail) for (const s of [-1, 1]) box(x1 - x0, 0.05, 0.045, C(rail.col || crown || base), (x0 + x1) / 2, rail.y ?? 0.9, s * (t / 2 + 0.022), g, 1, false);   // chair rail
  }
  // door / pass-through casing (architrave) on both faces: jambs + header, proud of the wall so openings read as framed
  if (casing) for (const o of ops) if (!(o.y > 0.01)) { const a = o.at - o.w / 2, b = o.at + o.w / 2, cm = C(crown || base);
    for (const s of [-1, 1]) { box(0.07, o.h + 0.07, 0.03, cm, a - 0.035, (o.h + 0.07) / 2, s * (t / 2 + 0.015), g, 1, false); box(0.07, o.h + 0.07, 0.03, cm, b + 0.035, (o.h + 0.07) / 2, s * (t / 2 + 0.015), g, 1, false); box(o.w + 0.14, 0.07, 0.034, cm, o.at, o.h + 0.035, s * (t / 2 + 0.017), g, 1, false); }
  }
  g.userData.L = L; return g;
}
/** floor slab: floor({x0,x1,z0,z1, mat, y, tile}) */
export function floor({ x0, x1, z0, z1, mat, y = 0, tile = 2, th = 0.1 }) { return tag(box(x1 - x0, th, z1 - z0, mat, (x0 + x1) / 2, y - th / 2, (z0 + z1) / 2, scene, tile, false), 'floor'); }
/** ceiling slab with an optional T-bar grid: ceiling({x0,x1,z0,z1,y, mat, grid}) */
export function ceiling({ x0, x1, z0, z1, y = 2.8, mat, tile = 0.6, th = 0.1, grid = true, holes = 3 }) {
  const g = grp(0, 0, 0, scene, 'ceiling'); box(x1 - x0, th, z1 - z0, mat, (x0 + x1) / 2, y + th / 2, (z0 + z1) / 2, g, tile, false);
  if (grid) { const m = C('#2a2a28'); for (let x = x0; x <= x1 + 0.001; x += 0.6) box(0.025, 0.02, z1 - z0, m, x, y - 0.01, (z0 + z1) / 2, g, 1, false); for (let z = z0; z <= z1 + 0.001; z += 0.6) box(x1 - x0, 0.02, 0.025, m, (x0 + x1) / 2, y - 0.012, z, g, 1, false); }
  if (grid && holes > 0) { const nx = Math.max(1, Math.floor((x1 - x0) / 0.6)), nz = Math.max(1, Math.floor((z1 - z0) / 0.6)), hm = C('#050505');   // missing / dropped ceiling tiles: black squares, something could be up there
    for (let i = 0; i < holes; i++) box(0.54, 0.01, 0.54, hm, x0 + 0.3 + Math.floor(rnd(x0 * 3 + z0 + i * 7.7) * nx) * 0.6, y - 0.004, z0 + 0.3 + Math.floor(rnd(z0 * 5 + x1 + i * 4.1) * nz) * 0.6, g, 1, false); }
  return g;
}
/** a closed room: four walls (with openings per side), floor, ceiling. sides: {n,s,e,w} = {openings, mats:{in,out}} ; n = z0 side, s = z1 side, w = x0 side, e = x1 side.
 *  Returns {group, bounds}. Inside faces use mats.in. */
export function room({ x0, x1, z0, z1, h = 2.8, floorMat, ceilMat, wallIn, wallOut, sides = {}, base = '#2a241e', crown = '#8a8270', t = 0.16, grid = true, rail = null, corners = true, kind = null, small = null, name = '' }) {
  // SIZE GATE (STRICT-RULES G): `kind` = what the room is ('bedroom', 'lobby', 'closet'... see roomsize.js SIZES). A room below its kind's minimum is grown to it
  // (doors stay where they are) unless the kind is small by nature or `small: '<real story reason>'` is given. Passing no kind skips the gate (rules_check fails that).
  let sizeNote = '';
  if (kind) {
    const a = RS.assessRoom(kind, { x0, x1, z0, z1 }, { small, name });
    if (!a.ok) { const gr = RS.growBounds({ x0, x1, z0, z1 }, kind, { small, sides, name }); if (gr.grown) { ({ x0, x1, z0, z1 } = gr.bounds); sides = gr.sides; sizeNote = gr.note; console.warn('ROOM TOO SMALL ' + gr.note); } }
    for (const i of RS.assessRoom(kind, { x0, x1, z0, z1 }, { small, name }).issues) if (i.level === 'warn') console.warn('room size: ' + i.msg);
  }
  const g = grp(0, 0, 0, scene, 'room');
  SH.registerRoom(x0 + t / 2, x1 - t / 2, z0 + t / 2, z1 - t / 2, h);   // the wear shader darkens every surface near this room's corners, floor and ceiling
  const S = (k) => sides[k] || {}, mi = (k) => S(k).in || wallIn, mo = (k) => S(k).out || wallOut || wallIn;
  // Each wall is drawn so its +side (left of travel) faces INTO the room. Opening positions `at` are measured from the wall's start:
  //   n: from x0 going +x   s: from x1 going -x   w: from z1 going -z   e: from z0 going +z
  const mk = (from, to, k, inIsA) => g.add(wall({ from, to, h, t, openings: S(k).openings || [], mats: inIsA ? { a: mi(k), b: mo(k) } : { a: mo(k), b: mi(k) }, base, crown, rail }));
  // sides.X.skip = true leaves that wall out (a CUTAWAY: the camera looks in through the missing wall; use it for small rooms)
  if (!S('n').skip) mk([x0, z0], [x1, z0], 'n', true);
  if (!S('s').skip) mk([x1, z1], [x0, z1], 's', true);
  if (!S('w').skip) mk([x0, z1], [x0, z0], 'w', true);
  if (!S('e').skip) mk([x1, z0], [x1, z1], 'e', true);
  floor({ x0, x1, z0, z1, mat: floorMat, tile: 2 }); ceiling({ x0, x1, z0, z1, y: h, mat: ceilMat || surface('ceiling'), grid });
  if (corners) for (const [cx, cz] of [[x0 + t / 2 + 0.02, z0 + t / 2 + 0.02], [x1 - t / 2 - 0.02, z0 + t / 2 + 0.02], [x0 + t / 2 + 0.02, z1 - t / 2 - 0.02], [x1 - t / 2 - 0.02, z1 - t / 2 - 0.02]]) box(0.04, h - 0.2, 0.04, C(base), cx, h / 2, cz, g, 1, false);   // corner guards break the hard 90-degree seam
  return { group: g, bounds: { x0, x1, z0, z1, h }, sides, sizeNote };
}

// ---------------------------------------------------------------- doors and windows
/** a framed door with panels, handle, hinges, kick plate, peephole, number plate. Returns group; group.userData.pivot swings (rotation.y = open*angle).
 *  o: {p, ry, w, h, color, number, open (0..1), hinge:'L'|'R', kind:'plain'|'motel'|'glass'|'steel', leak (colour of light under the door)} */
export function door({ p = [0, 0, 0], ry = 0, w = 0.95, h = 2.05, color = '#4a3a2a', number = null, open = 0, hinge = 'L', kind = 'motel', frame = '#2a2018', t = 0.18, leak = null, side = 1 }) {
  const g = grp(p[0], p[1], p[2], scene, 'door'); g.rotation.y = ry;
  const fm = C(frame), hw = C('#b8a88a'), ws = hinge === 'L' ? -1 : 1;
  box(0.09, h + 0.09, t + 0.06, fm, -w / 2 - 0.045, (h + 0.09) / 2, 0, g); box(0.09, h + 0.09, t + 0.06, fm, w / 2 + 0.045, (h + 0.09) / 2, 0, g); box(w + 0.18, 0.09, t + 0.06, fm, 0, h + 0.045, 0, g);
  const piv = grp(ws * w / 2, 0, 0, g); g.userData.pivot = piv; piv.rotation.y = -ws * open * 1.55;
  const leafM = kind === 'steel' ? surface('metal', { color: '#6a727a', rust: 0.35 }) : kind === 'glass' ? C('#222a30') : surface('wood', { color, seed: Math.round(w * 17) });
  if (kind === 'glass') { // frame stiles + a see-through pane + push bar (you can see the car park through it)
    const lm = C('#222a30'); for (const s of [-1, 1]) box(0.08, h - 0.02, 0.05, lm, -ws * w / 2 + s * (w / 2 - 0.05), h / 2, 0, piv); box(w - 0.02, 0.1, 0.05, lm, -ws * w / 2, h - 0.07, 0, piv); box(w - 0.02, 0.2, 0.05, lm, -ws * w / 2, 0.11, 0, piv);
    const gm = new THREE.MeshBasicMaterial({ color: '#5a7a90', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }); noNd(plane(w - 0.1, h - 0.3, gm, -ws * w / 2, h / 2, 0, piv));
    for (const s of [-1, 1]) cyl(0.015, 0.015, 0.7, C('#b8b8b8'), -ws * (w - 0.18), h * 0.5, s * 0.06, piv, 8, false);
  } else { box(w - 0.02, h - 0.02, 0.05, leafM, -ws * w / 2, h / 2, 0, piv); }
  if (kind === 'glass') { /* pane built above */ } else for (const s of [-1, 1]) for (const [py, ph] of kind === 'steel' ? [[h * 0.5, h * 0.8]] : [[h * 0.72, h * 0.32], [h * 0.3, h * 0.42]]) box(w * 0.64, ph, 0.012, kind === 'steel' ? C('#5a626a') : C(PT.shade(color, 0.82)), -ws * w / 2, py, s * 0.028, piv, 1, false);
  if (kind !== 'glass') for (const s of [-1, 1]) { cyl(0.025, 0.025, 0.06, hw, -ws * (w - 0.14), h * 0.46, s * 0.06, piv, 10).rotation.x = Math.PI / 2; box(0.12, 0.03, 0.03, hw, -ws * (w - 0.2), h * 0.46, s * 0.085, piv, 1, false); box(0.05, 0.1, 0.012, hw, -ws * (w - 0.14), h * 0.54, s * 0.03, piv, 1, false); }
  for (const y of [0.25, h * 0.5, h - 0.25]) cyl(0.014, 0.014, 0.12, hw, 0, y, 0, piv, 8);
  box(w - 0.06, 0.2, 0.012, C('#8a8f92'), -ws * w / 2, 0.12, side * 0.03, piv, 1, false);
  if (number !== null) { const plate = plane(0.14, 0.1, toon(0, texOf(PT.doorNumber(number))), -ws * w / 2, h * 0.84, 0.032 * side, piv); plate.userData.decal = false; plate.rotation.y = side > 0 ? 0 : Math.PI; cyl(0.012, 0.012, 0.03, C('#0a0a0a'), -ws * w / 2, h * 0.7, 0.03 * side, piv, 8).rotation.x = Math.PI / 2; }
  box(w, 0.02, t, C('#0a0806'), 0, 0.01, 0, g, 1, false);
  if (leak) { const lk = plane(w * 0.9, 0.55, additiveM(PT.lightPool(leak), '#ffffff', 0.9), 0, 0.012, 0.3 * side, g); lk.rotation.x = -Math.PI / 2; noNd(lk); }
  return g;
}
/** a window: frame, mullions, glass, sill, optional blinds/curtain. o: {p, ry, w, h, y (sill height), mull:[cols,rows], curtain:'#hex'|null, blinds:0..1, glass:'#hex', smudge} */
export function windowUnit({ p = [0, 0, 0], ry = 0, w = 1.4, h = 1.2, y = 0.95, mull = [2, 1], curtain = null, blinds = 0, glass = '#4a6a88', frame = '#2a2420', t = 0.18, smudge = true, op = 0.2 }) {
  const g = grp(p[0], p[1] + y, p[2], scene, 'window'); g.rotation.y = ry; const fm = C(frame);
  box(w + 0.1, 0.06, t + 0.08, fm, 0, -0.03, 0, g); box(w + 0.1, 0.06, t + 0.04, fm, 0, h + 0.03, 0, g);
  for (const s of [-1, 1]) box(0.06, h + 0.12, t + 0.04, fm, s * (w / 2 + 0.02), h / 2, 0, g);
  for (let i = 1; i < mull[0]; i++) box(0.04, h, 0.05, fm, -w / 2 + i * w / mull[0], h / 2, 0, g); for (let j = 1; j < mull[1]; j++) box(w, 0.04, 0.05, fm, 0, j * h / mull[1], 0, g);
  const gl = plane(w, h, new THREE.MeshBasicMaterial({ color: glass, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }), 0, h / 2, 0, g); noNd(gl);
  box(w + 0.2, 0.05, t + 0.14, C('#6a6458'), 0, -0.07, 0.04, g, 1, false);
  if (smudge) { const s = plane(w * 0.5, h * 0.5, decalM(PT.decalSmudge(Math.round(w * 10))), -w * 0.15, h * 0.45, 0.012, g); noNd(s); s.userData.decal = true; }
  if (blinds > 0) { const n = 14, bh = h * blinds / n; for (let i = 0; i < n; i++) box(w - 0.04, bh * 0.8, 0.012, C('#b4aa90'), 0, h - i * bh - bh / 2, 0.06, g, 1, false); }
  if (curtain) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) box(w * 0.16, h + 0.35, 0.035, C(PT.shade(curtain, 0.8 + 0.12 * (k % 2))), s * (w * 0.4 - k * w * 0.045), h / 2 + 0.06, 0.12 + 0.01 * (k % 2), g, 1, false);
  return g;
}

// ---------------------------------------------------------------- decals (stains, cracks, notices ... the "lived-in" layer)
const decalTex = new Map();
const DECALS = { stain: (s) => PT.decalStain(s), crack: (s) => PT.decalCrack(s), scuffs: (s) => PT.decalScuffs(s), peel: (s, o) => PT.decalPeel(s, o.col), tape: (s) => PT.decalTape('#d9d2a0', s), footprints: (s) => PT.decalFootprints(s), smudge: (s) => PT.decalSmudge(s), grime: (s) => PT.decalGrime(s), scrawl: (s, o) => PT.decalScrawl(o.text, o), paper: (s, o) => PT.notice(o.text || 'NOTICE', { hand: o.hand !== false, ...o }), art: (s, o) => PT.artPrint(o.text || 'VIEW', s, o) };
Object.assign(DECALS, DECALS3);   // decal pack 3 (v9): bloodsmear bloodpool drips waterline bulletholes eyes tally sigil hole mudprints ivydecal leaves debris glass paperpile ash wax salt mirrorcrack slimetrail boardx painthands
Object.assign(DECALS, DECALS2);   // decal pack 2: blood handprint claw puddle cobweb mold rust burn chalk graffiti sticker missing crayon condensation bookspines polaroid warning floorplan newspaper chart exitsign label
const FACE = { 'z+': [0, 0, 0, 0, 0, 1], 'z-': [0, Math.PI, 0, 0, 0, -1], 'x+': [0, Math.PI / 2, 0, 1, 0, 0], 'x-': [0, -Math.PI / 2, 0, -1, 0, 0], 'y+': [-Math.PI / 2, 0, 0, 0, 1, 0], 'y-': [Math.PI / 2, 0, 0, 0, -1, 0] };
/** stick a texture on a surface. kind: stain crack scuffs peel tape footprints smudge grime scrawl(text) paper(text) art(text)
 *  face = which way the decal looks ('z+','z-','x+','x-','y+','y-'). pos = point on the surface. size = [w,h]. spin = rotation about its normal. */
export function decal(kind, { pos, face = 'z+', size = [0.6, 0.6], seed = 1, spin = 0, op = 1, parent = scene, ...o }) {
  const key = kind + ':' + (seed % 6) + JSON.stringify(o); if (!decalTex.has(key)) decalTex.set(key, decalM(DECALS[kind](seed, o)));
  const m = op < 1 ? decalTex.get(key).clone() : decalTex.get(key); if (op < 1) m.opacity = op;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), m); const F = FACE[face];
  mesh.rotation.set(F[0], F[1], F[2], 'YXZ'); mesh.rotateZ(spin); mesh.position.set(pos[0] + F[3] * 0.006, pos[1] + F[4] * 0.006, pos[2] + F[5] * 0.006);
  mesh.userData.decal = true; noNd(mesh); parent.add(mesh); return mesh;
}
/** auto-dirty a wall face: scatters stains, cracks, peeling paint, scuffs, tape and grime along a segment. THE quick way to make a wall look lived in.
 *  dirtyWall({from:[x,z], to:[x,z], face:'z+', y0, y1, n, seed, offset}) - from/to are the points on the VISIBLE face. */
export function dirtyWall({ from, to, face = 'z+', y0 = 0.1, y1 = 2.6, n = 8, seed = 1, kinds = ['stain', 'stain', 'peel', 'scuffs', 'crack', 'grime'] }) {
  const L = Math.hypot(to[0] - from[0], to[1] - from[1]), ux = (to[0] - from[0]) / L, uz = (to[1] - from[1]) / L;
  for (let i = 0; i < n; i++) {
    const k = kinds[i % kinds.length], u = rnd(seed + i * 3.1) * L, y = y0 + rnd(seed + i * 5.3) * (y1 - y0), s = k === 'crack' ? 0.9 : k === 'grime' ? 0.5 : 0.5 + rnd(seed + i) * 0.7;
    decal(k, { pos: [from[0] + ux * u, y, from[1] + uz * u], face, size: [s, s * (k === 'crack' ? 1.4 : 1)], seed: seed + i, spin: k === 'crack' || k === 'scuffs' ? (rnd(seed + i * 7) - 0.5) * 0.6 : rnd(seed + i * 9) * 6 });
  }
}
/** decals on a floor rectangle (stains, scuffs, footprints, dropped paper) */
export function dirtyFloor({ x0, x1, z0, z1, y = 0, n = 10, seed = 1, kinds = ['stain', 'scuffs', 'scuffs', 'stain', 'footprints'] }) {
  for (let i = 0; i < n; i++) { const k = kinds[i % kinds.length], s = k === 'footprints' ? 1.3 : 0.5 + rnd(seed + i) * 0.8; decal(k, { pos: [x0 + rnd(seed + i * 3.7) * (x1 - x0), y, z0 + rnd(seed + i * 5.9) * (z1 - z0)], face: 'y+', size: k === 'footprints' ? [s * 0.35, s] : [s, s], seed: seed + i, spin: rnd(seed + i * 2.3) * 6.28 }); }
}
export function dirtyCeiling({ x0, x1, z0, z1, y = 2.8, n = 4, seed = 1 }) { for (let i = 0; i < n; i++) decal('stain', { pos: [x0 + rnd(seed + i * 3.7) * (x1 - x0), y, z0 + rnd(seed + i * 5.9) * (z1 - z0)], face: 'y-', size: [0.8 + rnd(seed + i), 0.8 + rnd(seed + i * 2)], seed: seed + i, spin: rnd(i) * 6 }); }
/** soft dark strip where a wall meets the floor ('floor') or the ceiling ('ceiling') - fake ambient occlusion. Makes corners read as corners.
 *  edgeGrime({from:[x,z], to:[x,z], face:'z+', at:'floor', h:0.5}) */
export function edgeGrime({ from, to, face = 'z+', at = 'floor', y = null, h = 0.5, op = 0.8 }) {
  const L = Math.hypot(to[0] - from[0], to[1] - from[1]), yy = y ?? (at === 'floor' ? 0 : 2.8 - h);
  const m = decal('grime', { pos: [(from[0] + to[0]) / 2, yy + h / 2, (from[1] + to[1]) / 2], face, size: [L, h], seed: 1, op });
  if (at === 'floor') m.rotateZ(Math.PI); return m;
}

// ---------------------------------------------------------------- atmosphere: light pools, beams, fixtures that actually light
/** additive pool of light: on the floor ('y+'), a ceiling ('y-') or a wall (face). The cheap way to make many fixtures read as lit. */
export function pool({ pos, r = 1.2, color = '#ffe0a0', face = 'y+', op = 0.5, sx = 1 }) {
  const F = FACE[face], m = plane(r * 2 * sx, r * 2, additiveM(PT.lightPool(color), '#ffffff', op), pos[0], pos[1], pos[2]); m.rotation.set(F[0], F[1], F[2], 'YXZ'); m.position.add(new THREE.Vector3(F[3], F[4], F[5]).multiplyScalar(0.012)); m.userData.fxlight = true; return noNd(m);
}
/** a visible beam of light (window shaft, flashlight, doorway spill): from the source to the target point. dust:true = sun shaft (motes inside light up) */
export function cone({ from, to, r0 = 0.05, r1 = 0.6, color = '#cfe0ff', op = 0.35, dust = false }) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), d = b.clone().sub(a), len = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, len, 40, 8, true), SH.beamMaterial(color, op * 2.4));   // beam shader: soft edges, drifting dust, light rays
  m.position.copy(a.clone().add(b).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize()); m.userData.fxlight = true; scene.add(m);
  if (dust) SH.addShaft(from, to, Math.max(r0, r1) * 1.1, m);   // dust motes inside a daylight shaft glow (dust: true for sun shafts)
  return noNd(m);
}
/** ceiling light fixture. kind 'panel' (fluorescent 1.2x0.6), 'tube' (bare strip), 'bulb' (hanging). Registers a rig light when `id` is given
 *  (real light, flickerable) and always adds a glow mesh + floor pool. o: {p, id, color, i, dist, w, d, pool:{r,op}} */
export function ceilingLight({ p, id = null, kind = 'panel', color = '#d8f0d0', i = 2.0, dist = 7, w = 1.2, d = 0.6, y = 2.8, poolR = 1.4, poolOp = 0.35, real = true }) {
  const g = grp(p[0], y, p[2], scene, 'ceilinglight'); let glow;
  if (kind === 'panel') { box(w + 0.1, 0.07, d + 0.1, C('#3a3a36'), 0, -0.035, 0, g, 1, false); glow = box(w, 0.02, d, glowM(color), 0, -0.075, 0, g, 1, false); noNd(glow); for (const s of [-1, 1]) box(w, 0.012, 0.02, C('#1a1a18'), 0, -0.07, s * d * 0.2, g, 1, false); }
  else if (kind === 'tube') { box(w, 0.05, 0.12, C('#3a3a36'), 0, -0.025, 0, g, 1, false); glow = cyl(0.025, 0.025, w - 0.1, glowM(color), 0, -0.06, 0, g, 8, false); glow.rotation.z = Math.PI / 2; noNd(glow); }
  else { cyl(0.004, 0.004, 0.5, C('#111'), 0, -0.25, 0, g, 4, false); cyl(0.04, 0.05, 0.08, C('#555'), 0, -0.52, 0, g, 8, false); glow = sph(0.1, glowM(color), 0, -0.64, 0, g); noNd(glow); }
  pool({ pos: [p[0], 0, p[2]], r: poolR, color, op: poolOp });
  if (id) rig.add(id, { pos: [p[0], y - 0.3, p[2]], color, dist, i: real ? i : 0, glow: [glow] });
  return g;
}
/** scatter small objects over a rectangle: scatter({x0,x1,z0,z1,y,n,seed, make:(r,i)=>Object3D}) */
export function scatter({ x0, x1, z0, z1, y = 0, n = 6, seed = 1, make, parent = scene }) { const out = []; for (let i = 0; i < n; i++) { const o = make(rnd(seed + i * 7.7), i); o.position.set(x0 + rnd(seed + i * 3.3) * (x1 - x0), y, z0 + rnd(seed + i * 9.1) * (z1 - z0)); o.rotation.y = rnd(seed + i * 5.5) * 6.28; parent.add(o); out.push(o); } return out; }
