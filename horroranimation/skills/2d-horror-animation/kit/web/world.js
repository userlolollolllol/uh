// The set for "The Night Desk" (example). Replace everything between the markers for a new story, but keep the DETAIL STANDARD:
// every area is built in layers (see SCENE-DETAIL.md): structure -> surfaces -> trim -> furniture -> clutter -> story props -> decay -> light -> atmosphere.
// build() creates the meshes once. applyWorld(w, f) moves the few things that change (bell, door, card, clock, tv) from story.worldAt(f).
import { THREE, PT, scene, add, grp, toon, texOf, glowM, noNd, additiveM, decalM, rig, clouds, SH, isDay } from './engine.js';
import * as D from './dress.js';
import * as P from './props.js';
const { C, box, cyl, surface, rnd } = D;

// ---------------------------------------------------------------- layout (metres)
export const LOBBY = { x0: -4.5, x1: 4.5, z0: -3.5, z1: 3.0, h: 2.8 };   // kind: lobby   (9 x 6.5 m: a real room, the whole story happens in it)
export const COR = { x0: 2.4, x1: 4.0, z0: -19, z1: -3.5, h: 2.5 };   // kind: hallway   (1.6 m wide, 15.5 m long: narrow ON PURPOSE, it is a corridor)
export const DESK = { x: -1.0, z: -1.4, top: 1.025 };          // reception counter centre + top surface
export const LEDGE_Y = 1.22;                                       // top of the raised visitor-side ledge (bell + rule card stand on it)
export const BELL = { L: [-2.0, LEDGE_Y, -1.09], R: [-0.15, LEDGE_Y, -1.09] };
export const TESS = [-1.0, 0, -2.35];                             // where the clerk stands (behind the desk)
export const CHAIR = [-2.1, 0, -2.5];
export const SHADOW_SPOT = [-1.6, 0, -3.0];                       // behind her, against the key board
export const KEYBOARD = [-1.0, 1.55, -3.37];                      // narrow portrait-friendly board: 3 columns x 4 rows, hook 6 (col 0,row 2) is empty
export const EMPTY_HOOK = [-1.21, 1.505, -3.33];

const live = { dayOnly: [], nightOnly: [] };                       // things applyWorld() moves (dayOnly/nightOnly: shown only in that MODE)
const night = (m) => { live.nightOnly.push(m); return m; };       // neon bleed, window glows: hidden in day mode
export const refs = live;

export function build() {
  // ================================================================ LOBBY SHELL
  const brickOut = surface('brick', { color: '#5a3a30', seed: 3 });
  const wallIn = surface('wall', { color: '#7f8c78', wainscot: 0.32, wainscotCol: '#34443c', seed: 2, grime: 0.8 });
  rig.dayOff.add('neon'); rig.dayOff.add('lot');                    // lights that are off in day mode
  const L = LOBBY;
  D.room({ ...L, kind: 'lobby', name: 'lobby', floorMat: surface('lino', { color: '#bdb59a', accent: '#5a584a', seed: 4 }), wallIn, wallOut: brickOut, crown: '#6a6454',
    sides: {
      s: { openings: [{ at: 6.0, w: 4.0, h: 1.65, y: 0.7 }, { at: 1.7, w: 1.1, h: 2.1 }] },        // storefront window + glass door (south wall faces the car park)
      n: { openings: [{ at: 7.7, w: 1.0, h: 2.1 }] },                                              // door to the guest corridor
    } });
  // roof + canopy + fascia sign band
  box(10.2, 0.3, 7.6, C('#1a1c20'), 0, 3.05, -0.25, scene, 1); box(10.4, 0.5, 0.2, C('#2a2a30'), 0, 2.95, 3.55, scene, 1); box(5.0, 0.12, 2.0, C('#26262c'), 0.2, 2.7, 4.1, scene, 1);
  for (const x of [-2.1, 2.5]) cyl(0.06, 0.06, 2.7, C('#2a2a2e'), x, 1.35, 5.0, scene, 8);
  // storefront window: frame, glass, blinds, smudges, a "welcome" sticker, neon bleed on the sill
  D.windowUnit({ p: [-1.5, 0, 3.0], w: 4.0, h: 1.65, y: 0.7, mull: [4, 1], blinds: 0.35, glass: '#6a86a8', op: 0.16 });
  D.decal('paper', { pos: [-3.0, 1.55, 3.05], face: 'z+', size: [0.24, 0.3], text: 'OPEN', hand: false, seed: 2 });
  D.decal('paper', { pos: [0.1, 1.6, 3.05], face: 'z+', size: [0.22, 0.28], text: 'NO VACANCY? ASK', hand: true, seed: 4 });
  D.door({ p: [2.8, 0, 3.0], ry: 0, w: 1.1, h: 2.1, kind: 'glass', frame: '#222428' }); live.glassDoor = null;
  live.corrDoor = D.door({ p: [3.2, 0, -3.5], ry: 0, w: 1.0, h: 2.1, color: '#3c2a22', kind: 'plain', hinge: 'R', open: 0, side: 1, leak: '#9fc8a8' });
  P.exitSign({ p: [3.2, 2.45, -3.4], ry: 0 });

  // ================================================================ LOBBY CONTENT
  // -- the desk zone (the story happens here)
  P.reception({ p: [DESK.x, 0, DESK.z], w: 3.0 });
  live.bell = P.bellProp({ p: BELL.L, ry: 0 });
  live.card = P.ruleCardProp({ p: [-0.5, LEDGE_Y, -1.09], w: 0.3, rules: [], locked: 0, standing: true, tilt: 0.03 });
  P.ledger({ p: [-1.55, DESK.top + 0.02, -1.4], ry: 0.2 }); P.mug({ p: [0.25, DESK.top + 0.03, -1.35] }); P.papers({ p: [-0.9, DESK.top + 0.03, -1.3], seed: 4 });
  P.phone({ p: [0.1, DESK.top + 0.03, -1.55], ry: -0.4 }); P.crtMonitor({ p: [-2.25, DESK.top + 0.03, -1.6], ry: 0.25, text: 'NO SIGNAL', i: 0.5 });
  P.deskJunk({ p: [-1.9, LEDGE_Y + 0.045, -1.09], n: 12, seed: 2, w: 0.5, d: 0.22 }); P.deskJunk({ p: [-0.9, LEDGE_Y + 0.045, -1.09], n: 10, seed: 6, w: 0.6, d: 0.22 }); P.signStand({ p: [-1.45, LEDGE_Y + 0.045, -1.06] });
  D.decal('stain', { pos: [-2.15, LEDGE_Y + 0.047, -1.1], face: 'y+', size: [0.2, 0.2], seed: 3, spin: 1, op: 0.8 }); D.decal('scuffs', { pos: [-1.5, LEDGE_Y + 0.047, -1.08], face: 'y+', size: [1.6, 0.3], seed: 2 }); D.decal('stain', { pos: [-0.2, LEDGE_Y + 0.047, -1.1], face: 'y+', size: [0.26, 0.26], seed: 5, spin: 2, op: 0.7 });
  D.decal('paper', { pos: [-2.05, LEDGE_Y + 0.03, -0.912], face: 'z+', size: [0.1, 0.075], text: 'RING ONCE', seed: 9, hand: true }); D.decal('tape', { pos: [-2.05, LEDGE_Y + 0.06, -0.91], face: 'z+', size: [0.12, 0.04], seed: 4, op: 0.9 });
  D.decal('scuffs', { pos: [-1.0, 0.5, -1.0], face: 'z+', size: [2.2, 0.8], seed: 6, op: 0.8 }); D.decal('stain', { pos: [-2.2, 0.35, -1.0], face: 'z+', size: [0.5, 0.5], seed: 8, op: 0.8 }); D.decal('peel', { pos: [-0.3, 0.3, -1.0], face: 'z+', size: [0.4, 0.4], seed: 3, col: '#4a3020', op: 0.9 });
  for (let i = 0; i < 5; i++) box(0.012, 0.012, 0.13, C(['#c22', '#22c', '#222'][i % 3]), -1.14 + i * 0.016, DESK.top + 0.05, -1.0, scene, 1, false).rotation.y = (i - 2) * 0.1;
  P.chair({ p: CHAIR, ry: 0.5 }); P.bin({ p: [-3.0, 0, -2.2] });
  // key board behind the desk: 12 hooks, 11 keys (rule three). missing hook = index 6
  P.keyCabinet({ p: KEYBOARD, n: 12, cols: 3, missing: [6], w: 0.62, h: 0.95 });
  live.clock = P.wallClock({ p: [0.5, 2.2, -3.4], h: 12, m: 40 });
  P.framedPrint({ p: [-3.2, 1.7, -3.4], title: 'PINE LAKE', seed: 3, w: 0.62, tilt: 0.04 }); P.framedPrint({ p: [-3.8, 1.55, -3.4], title: 'EAGLE PASS', seed: 7, w: 0.42, tilt: -0.03 });
  P.corkboard({ p: [1.9, 1.6, -3.41], w: 0.95, h: 0.62, notes: ['CHECKOUT 11AM', 'ICE MACHINE BROKEN', 'DO NOT ASK ABOUT 9', 'LOST KEYS $20', 'WIFI OFF 2-4AM'], seed: 3 });
  P.switchPlate({ p: [0.55, 1.25, -3.41] }); P.switchPlate({ p: [0.7, 1.25, -3.41], outlet: true }); P.vent({ p: [-3.5, 2.5, -3.4], w: 0.6, h: 0.3 });
  D.decal('paper', { pos: [-2.4, 1.1, -3.41], face: 'z+', size: [0.2, 0.26], text: 'NIGHT CLERK: TAKE NO CALLS AFTER 3', seed: 5, hand: false });
  D.decal('tape', { pos: [-0.5, LEDGE_Y + 0.41, -1.07], face: 'z+', size: [0.3, 0.12], seed: 3, op: 0.9 });
  // under-desk note (rule four, found later). Hidden until the story shows it.
  live.note = D.decal('paper', { pos: [-1.6, 0.62, DESK.z - 0.383], face: 'z-', size: [0.34, 0.44], text: '4. IF THE BELL RINGS A THIRD TIME DO NOT LOOK AT THE DOOR', seed: 8, hand: true }); live.note.visible = false;
  // -- the waiting corner (left)
  P.sofa({ p: [-3.9, 0, -0.6], ry: Math.PI / 2, w: 2.0, color: '#5a4a3a' }); P.table({ p: [-2.9, 0, -0.6], ry: 0, w: 0.5, d: 1.0, h: 0.42 });
  P.vending({ p: [-4.1, 0, 1.6], ry: Math.PI / 2, seed: 2 }); P.brochureRack({ p: [-4.2, 0, 2.55], ry: Math.PI / 2 }); P.plant({ p: [-4.1, 0, -3.1], dead: true, h: 1.2, seed: 2 });
  P.lamp({ p: [-3.0, 0.42, -0.9], color: '#ffb868' });
  for (let i = 0; i < 5; i++) box(0.22, 0.012, 0.3, C(['#c8c0a0', '#a8c0b0', '#d0b890'][i % 3]), -2.85 + (rnd(i) - 0.5) * 0.2, 0.43 + i * 0.012, -0.6 + (rnd(i + 5) - 0.5) * 0.5, scene, 1, false).rotation.y = rnd(i * 3) * 3;
  // -- the TV corner (right)
  const tvm = P.tv({ p: [4.05, 0, 0.6], ry: -Math.PI / 2, id: 'tv', tint: '#a8b8d0', i: 1.3 }); live.tv = tvm;
  P.sofa({ p: [2.0, 0, 0.9], ry: -Math.PI / 2 + 0.0, w: 1.7, color: '#4a4a52' }); P.boxes({ p: [4.0, 0, 2.4], ry: 0.4, n: 4, seed: 3 });
  P.extinguisher({ p: [4.36, 0.55, -2.0], ry: -Math.PI / 2 }); P.plant({ p: [4.1, 0, 2.7], dead: false, h: 1.4, seed: 5 });
  P.framedPrint({ p: [4.42, 1.8, 0.6], ry: -Math.PI / 2, title: 'DEER CREEK', seed: 5, w: 0.7 }); P.switchPlate({ p: [4.42, 1.25, -1.0], ry: -Math.PI / 2 });
  P.doorMat({ p: [2.8, 0, 2.55] }); P.wetFloorSign({ p: [1.9, 0, 2.3], ry: 0.5 }); P.umbrellaStand({ p: [3.9, 0, 2.7] }); P.bench({ p: [1.2, 0, -3.1], ry: 0 });
  D.decal('paper', { pos: [4.42, 1.55, 2.0], face: 'x-', size: [0.3, 0.38], text: 'FIRE EXIT PLAN: YOU ARE HERE', seed: 11, hand: false });
  // -- ceiling + pipes + lights
  D.ceilingLight({ p: [-1.0, 0, -1.3], id: 'desk', color: '#cfe8d0', i: 7, dist: 7.5, poolR: 1.9, poolOp: 0.45 });
  D.ceilingLight({ p: [-2.8, 0, 1.4], id: 'front', color: '#cfe8d0', i: 4.5, dist: 7, poolR: 1.5, poolOp: 0.3 });
  D.ceilingLight({ p: [1.9, 0, 1.2], color: '#cfe8d0', real: false, poolR: 1.4, poolOp: 0.3 });
  D.ceilingLight({ p: [0.4, 0, -3.1], kind: 'tube', w: 1.2, color: '#d8f0d8', real: false, poolR: 1.2, poolOp: 0.25 });
  P.pipes({ pts: [[-4.4, 2.65, 2.0], [-4.4, 2.65, -3.3], [-2.0, 2.65, -3.3]], r: 0.05 }); P.pipes({ pts: [[4.4, 2.6, -3.3], [4.4, 2.6, 2.6]], r: 0.04, color: '#5a5a54' });
  D.dirtyCeiling({ x0: -4, x1: 4, z0: -3, z1: 2.6, n: 6, seed: 3 });
  // -- grime layer: every wall face, the floor, the corners
  const B = [[L.x0 + 0.09, L.z0 + 0.09, L.x1 - 0.09, L.z0 + 0.09, 'z+'], [L.x1 - 0.09, L.z1 - 0.09, L.x0 + 0.09, L.z1 - 0.09, 'z-'], [L.x0 + 0.09, L.z1 - 0.09, L.x0 + 0.09, L.z0 + 0.09, 'x+'], [L.x1 - 0.09, L.z0 + 0.09, L.x1 - 0.09, L.z1 - 0.09, 'x-']];
  B.forEach(([ax, az, bx, bz, face], k) => { D.dirtyWall({ from: [ax, az], to: [bx, bz], face, y0: 0.2, y1: 2.55, n: 9, seed: 10 + k * 7 }); D.edgeGrime({ from: [ax, az], to: [bx, bz], face, at: 'floor', h: 0.45, op: 0.9 }); D.edgeGrime({ from: [ax, az], to: [bx, bz], face, at: 'ceiling', h: 0.4, op: 0.7 }); });
  D.dirtyFloor({ x0: -4, x1: 4, z0: -3, z1: 2.8, n: 18, seed: 5 });
  D.decal('footprints', { pos: [1.0, 0, 1.2], face: 'y+', size: [0.45, 1.8], seed: 2, spin: 1.2 });
  // neon bleeding through the storefront onto the floor and the front of the desk
  night(D.pool({ pos: [-1.8, 0, 1.9], r: 2.6, color: '#ff3a50', op: 0.35, sx: 1.4 })); night(D.pool({ pos: [1.8, 0, 2.2], r: 1.8, color: '#30ff90', op: 0.2 }));
  // daylight (MODE=day): the real sun comes through the storefront and casts shadow-mapped patches; these shafts + glow make it readable. sun dir = LIGHTS.day az 25 / el 38
  { const sd = [0.333, 0.616, 0.714], k = 1.5 / sd[1]; for (const x of [-3.0, -2.0, -1.0, 0.0]) live.dayOnly.push(D.cone({ from: [x, 1.5, 3.0], to: [x - sd[0] * k, 0.02, 3.0 - sd[2] * k], r0: 0.55, r1: 0.62, color: '#fff0c8', op: 0.16, dust: true })); }

  // ================================================================ CORRIDOR
  SH.registerRoom(COR.x0 + 0.08, COR.x1 - 0.08, COR.z0 + 0.08, COR.z1 - 0.08, COR.h);   // corridor corner occlusion (D.room() does this itself for rooms)
  const C0 = COR, cwall = surface('wall', { color: '#6a6458', wainscot: 0.36, wainscotCol: '#2e3a34', seed: 7, grime: 1 }), cOut = surface('wall', { color: '#4a443a', seed: 8 });
  const cw = (from, to) => D.wall({ from, to, h: C0.h, mats: { a: cwall, b: cOut }, openings: [], base: '#1e1a16' });
  const doorsW = [[-7.0, 7], [-10.5, 9], [-14.0, 11]], doorsE = [[-8.75, 8], [-12.25, 10], [-15.75, 12]];
  D.wall({ from: [C0.x0, C0.z1], to: [C0.x0, C0.z0], h: C0.h, mats: { a: cwall, b: cOut }, openings: doorsW.map(([z]) => ({ at: -3.5 - z, w: 0.95, h: 2.05 })), base: '#1e1a16' });
  D.wall({ from: [C0.x1, C0.z0], to: [C0.x1, C0.z1], h: C0.h, mats: { a: cwall, b: cOut }, openings: doorsE.map(([z]) => ({ at: z - C0.z0 > 0 ? -19 - z + 0 : 0, w: 0.95, h: 2.05 })).map((o, i) => ({ ...o, at: doorsE[i][0] - C0.z0 })), base: '#1e1a16' });
  D.wall({ from: [C0.x0, C0.z0], to: [C0.x1, C0.z0], h: C0.h, mats: { a: cwall, b: cOut }, openings: [], base: '#1e1a16' });
  D.floor({ x0: C0.x0, x1: C0.x1, z0: C0.z0, z1: C0.z1, mat: surface('carpet', { color: '#4a2a30', accent: '#9a7a44', seed: 3 }), tile: 1.6 });
  D.ceiling({ x0: C0.x0, x1: C0.x1, z0: C0.z0, z1: C0.z1, y: C0.h, mat: surface('ceiling', { seed: 9 }) });
  doorsW.forEach(([z, n], i) => D.door({ p: [C0.x0, 0, z], ry: Math.PI / 2, w: 0.95, h: 2.05, color: ['#4a3a2a', '#3a2a22', '#443426'][i], number: n, hinge: i % 2 ? 'L' : 'R', leak: n === 9 ? '#ffb060' : null }));
  doorsE.forEach(([z, n], i) => D.door({ p: [C0.x1, 0, z], ry: -Math.PI / 2, w: 0.95, h: 2.05, color: ['#3a2a22', '#4a3a2a', '#40302a'][i], number: n, hinge: i % 2 ? 'R' : 'L' }));
  for (const [z] of doorsW) P.switchPlate({ p: [C0.x0 + 0.09, 1.25, z + 0.7], ry: Math.PI / 2 });
  D.ceilingLight({ p: [3.2, 0, -7.2], id: 'c1', y: C0.h, color: '#c8e0c0', i: 5, dist: 6.5, w: 0.6, d: 0.3, kind: 'tube', poolR: 1.5, poolOp: 0.4 });
  D.ceilingLight({ p: [3.2, 0, -13.0], id: 'c2', y: C0.h, color: '#c8e0c0', i: 5, dist: 6.5, w: 0.6, d: 0.3, kind: 'tube', poolR: 1.5, poolOp: 0.35 });
  D.ceilingLight({ p: [3.2, 0, -17.6], y: C0.h, kind: 'tube', w: 0.6, color: '#98a890', real: false, poolR: 1.2, poolOp: 0.12 });
  P.exitSign({ p: [3.2, 2.3, -18.9], ry: 0, col: '#3dff7a' }); D.door({ p: [3.2, 0, -19], ry: 0, w: 1.2, h: 2.1, kind: 'steel', side: 1 });
  P.iceMachine({ p: [2.85, 0, -5.4], ry: Math.PI / 2 }); P.cart({ p: [3.5, 0, -16.6], ry: 0.2 }); P.extinguisher({ p: [C0.x1 - 0.09, 0.55, -5.2], ry: -Math.PI / 2 }); P.vent({ p: [3.2, 2.3, -10.2], w: 0.5, h: 0.25, ry: 0 });
  P.pipes({ pts: [[2.55, 2.38, -3.6], [2.55, 2.38, -18.8]], r: 0.04 }); P.bin({ p: [2.7, 0, -9.2] });
  D.decal('paper', { pos: [C0.x1 - 0.09, 1.6, -10.5], face: 'x-', size: [0.25, 0.32], text: 'DO NOT DISTURB', seed: 3, hand: false });
  D.decal('paper', { pos: [C0.x0 + 0.09, 1.55, -8.9], face: 'x+', size: [0.22, 0.28], text: 'STAY OUT OF NINE', seed: 6, hand: true });
  D.decal('footprints', { pos: [3.2, 0, -9.0], face: 'y+', size: [0.5, 2.2], seed: 4, spin: 0 }); D.decal('footprints', { pos: [3.1, 0, -14.5], face: 'y+', size: [0.5, 2.2], seed: 6, spin: 3.14 });
  D.dirtyWall({ from: [C0.x0 + 0.09, C0.z1], to: [C0.x0 + 0.09, C0.z0], face: 'x+', y0: 0.2, y1: 2.3, n: 16, seed: 31 }); D.dirtyWall({ from: [C0.x1 - 0.09, C0.z0], to: [C0.x1 - 0.09, C0.z1], face: 'x-', y0: 0.2, y1: 2.3, n: 16, seed: 41 });
  D.edgeGrime({ from: [C0.x0 + 0.09, C0.z1], to: [C0.x0 + 0.09, C0.z0], face: 'x+', at: 'floor', h: 0.5, op: 0.9 }); D.edgeGrime({ from: [C0.x1 - 0.09, C0.z0], to: [C0.x1 - 0.09, C0.z1], face: 'x-', at: 'floor', h: 0.5, op: 0.9 });
  D.edgeGrime({ from: [C0.x0 + 0.09, C0.z1], to: [C0.x0 + 0.09, C0.z0], face: 'x+', at: 'ceiling', y: C0.h - 0.4, h: 0.4, op: 0.7 }); D.dirtyFloor({ x0: 2.5, x1: 3.9, z0: -18.5, z1: -4, n: 14, seed: 9 }); D.dirtyCeiling({ x0: 2.5, x1: 3.9, z0: -18.5, z1: -4, n: 6, seed: 7 });

  // ================================================================ EXTERIOR
  const asphalt = surface('asphalt', { seed: 8, lines: false }); const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), asphalt.clone()); ground.material.map = ground.material.map.clone(); ground.material.map.repeat.set(70, 70); ground.material.map.needsUpdate = true;
  add(ground, 0, -0.02, -20, scene, false).rotation.x = -Math.PI / 2; ground.userData.kind = 'asphalt';
  box(60, 0.12, 2.2, surface('concrete', { seed: 3 }), 0, 0.0, 4.1, scene, 1.8, false); box(60, 0.18, 0.25, C('#8a8a82'), 0, 0.06, 5.3, scene, 1, false);
  for (let x = -14; x <= 14; x += 2.9) box(0.12, 0.012, 3.6, C('#b8b090'), x, 0.002, 9.6, scene, 1, false);
  for (let x = -14.5; x <= 14.5; x += 2.9) P.wheelStop({ p: [x + 1.45, 0, 11.4], ry: 0 });
  D.decal('stain', { pos: [-3, 0, 9], face: 'y+', size: [3.2, 3.2], seed: 4, spin: 1 }); D.decal('stain', { pos: [6, 0, 8], face: 'y+', size: [2.4, 2.4], seed: 2, spin: 3 }); D.decal('crack', { pos: [-5, 0, 7.5], face: 'y+', size: [3, 3], seed: 3, spin: 0.7 }); D.decal('crack', { pos: [3, 0, 10.5], face: 'y+', size: [2.6, 2.6], seed: 6, spin: 2 });
  D.dirtyFloor({ x0: -18, x1: 18, z0: 6, z1: 15, y: 0, n: 60, seed: 21, kinds: ['stain', 'scuffs', 'crack', 'stain', 'footprints'] });
  for (let i = 0; i < 7; i++) night(D.pool({ pos: [-12 + i * 4.1 + rnd(i) * 2, 0, 7.5 + rnd(i * 3) * 5], r: 1.2 + rnd(i * 5) * 1.2, color: ['#ff3a50', '#3a6aa0', '#ffd890', '#40ff9a'][i % 4], op: 0.22, sx: 1.6 }));   // puddles reflecting the neon
  P.car({ p: [-6.0, 0, 9.9], ry: 0.03, color: '#5a2424', seed: 1 }); P.car({ p: [-0.2, 0, 10.0], ry: -0.02, color: '#2a3a4a', seed: 2, lightsOn: false }); P.car({ p: [8.6, 0, 9.8], ry: 0.04, color: '#4a4a40', seed: 3 });
  P.signPole({ p: [-9.5, 0, 6.8], ry: 0.25, id: 'neon', color: '#ff5a66', i: 6, dist: 16 });
  P.streetLamp({ p: [7.2, 0, 6.6], ry: Math.PI, id: 'lot', color: '#ffd890', i: 5, dist: 14 }); P.streetLamp({ p: [-15.5, 0, 6.6], ry: 0, color: '#ffd890', i: 0 });
  P.dumpster({ p: [13.5, 0, 6.5], ry: -0.2 }); for (const x of [0.5, 5.2]) P.bollard({ p: [x, 0, 5.0] });
  P.fence({ from: [-30, 17], to: [30, 17], h: 1.8 });
  // wings: east 4 rooms, west 3 rooms. Dark mass behind the facade so open windows read as dark rooms.
  const stucco = surface('wall', { color: '#6a665a', seed: 11, grime: 1, wainscot: 0.18, wainscotCol: '#3a3830' });
  const wing = (dir, n) => {
    const x0 = dir > 0 ? 4.5 : -4.5, len = n * 4.3, xe = x0 + dir * len;
    box(len, 3.0, 6.4, C('#0a0b0e'), (x0 + xe) / 2, 1.5, -0.3, scene, 1); box(len + 0.6, 0.3, 7.4, C('#1a1c20'), (x0 + xe) / 2, 3.15, -0.2, scene, 1);
    const ops = []; for (let i = 0; i < n; i++) { ops.push({ at: 1.2 + i * 4.3, w: 0.95, h: 2.05 }, { at: 3.1 + i * 4.3, w: 1.3, h: 1.1, y: 0.95 }); }
    const from = dir > 0 ? [x0, 3.0] : [x0, 3.0], to = [xe, 3.0];
    D.wall({ from: dir > 0 ? from : to, to: dir > 0 ? to : from, h: 3.0, mats: { a: stucco, b: C('#14110e') }, openings: dir > 0 ? ops : ops.map((o) => ({ ...o, at: len - o.at })), base: '#2a2a28', crown: '#3a3a36' });
    for (let i = 0; i < n; i++) {
      const dx = dir > 0 ? x0 + 1.2 + i * 4.3 : x0 - 1.2 - i * 4.3, wx = dir > 0 ? x0 + 3.1 + i * 4.3 : x0 - 3.1 - i * 4.3, num = dir > 0 ? i + 1 : -(i + 1) + 0, tag = dir > 0 ? i + 1 : 10 + i;
      D.door({ p: [dx, 0, 3.0], ry: 0, w: 0.95, h: 2.05, color: ['#3c2a22', '#2a3a3a', '#44302a', '#2a2a3a'][i % 4], number: tag, hinge: 'L' });
      D.windowUnit({ p: [wx, 0, 3.0], w: 1.3, h: 1.1, y: 0.95, mull: [2, 1], curtain: ['#7a4a44', '#4a5a6a', '#6a6a44'][i % 3], glass: '#2a3a50', op: 0.3 });
      if (i % 2 === 0) night(D.pool({ pos: [wx, 0, 4.0], r: 1.4, color: '#ffd890', op: 0.18, sx: 1.2 })); P.switchPlate({ p: [dx + 0.8, 1.3, 3.1] });
    }
    D.dirtyWall({ from: [x0, 3.09], to: [xe, 3.09], face: 'z+', y0: 0.1, y1: 2.9, n: 26, seed: 51 + dir * 5 }); D.edgeGrime({ from: [x0, 3.09], to: [xe, 3.09], face: 'z+', at: 'floor', h: 0.6, op: 0.9 });
    for (let i = 0; i <= n; i++) cyl(0.07, 0.07, 3.0, C('#2a2a2e'), dir > 0 ? x0 + i * 4.3 : x0 - i * 4.3, 1.5, 5.0, scene, 8); box(len, 0.1, 2.2, C('#22222a'), (x0 + xe) / 2, 3.0, 4.1, scene, 1, false);
  };
  wing(1, 4); wing(-1, 3);
  // surroundings
  for (let i = 0; i < 70; i++) { const a = (i / 70) * Math.PI * 2, r = 46 + rnd(i) * 26; P.pine({ p: [Math.cos(a) * r * 1.3, 0, -20 + Math.sin(a) * r * 0.9 - 6], s: 1.3 + rnd(i * 3) * 1.1, seed: i }); }
  for (const [x, z] of [[-20, 12], [22, 14], [-26, 2], [30, -4]]) P.deadTree({ p: [x, 0, z], s: 1.4, seed: x });
  const lotCloud = clouds; // sky is handled by the engine
  // hill band behind everything so the horizon is not empty
  live.hillMat = toon('#0b121a', null, { wear: false });   // dark navy by night, green-grey by day (applyWorld)
  for (let i = 0; i < 9; i++) { const h = add(new THREE.Mesh(new THREE.SphereGeometry(40 + rnd(i) * 25, 20, 10), live.hillMat), -140 + i * 36, -18, -105 - rnd(i * 4) * 20, scene, false); h.scale.y = 0.55; noNd(h); }
  // exposed pointers for applyWorld
  live.tvTex = [0, 1, 2, 3].map((k) => texOf(PT.tvStatic(k * 7 + 1, { tint: '#a8b8d0' })));
  live.tvScreen = (function find(o) { let r = null; o.traverse((m) => { if (m.isMesh && m.material && m.material.map && m.parent === live.tv && m.material.type === 'MeshBasicMaterial') r = m; }); return r; })(live.tv);
  live.bellHome = BELL.L.slice();
}

/** world state from story.worldAt(f): {bell:{x,z,shake,y}, rules:[...], locked, corrDoor, note, clock:[h,m], tvStatic:boolean} */
export function applyWorld(w, f) {
  const day = isDay(); for (const m of live.dayOnly) m.visible = day; for (const m of live.nightOnly) m.visible = !day; if (live.hillMat) live.hillMat.color.set(day ? '#58786a' : '#0b121a');
  if (!w) return;
  if (w.bell) { const b = live.bell, s = w.bell.shake || 0, d = live.bell.userData.dome; b.position.set(w.bell.x, BELL.L[1], w.bell.z ?? BELL.L[2]); if (d) { d.position.y = 0.016 + 0.012 * Math.abs(Math.sin(f * 1.9)) * s; d.rotation.z = 0.12 * s * Math.sin(f * 2.3); } }
  if (w.rules) live.card.userData.setRules(w.rules, w.locked || 0);
  if (live.corrDoor && w.corrDoor !== undefined) live.corrDoor.userData.pivot.rotation.y = -w.corrDoor * 1.55;
  live.note.visible = !!w.note;
  if (w.clock && live.clock && live.clock.userData.setTime) live.clock.userData.setTime(w.clock[0], w.clock[1]);
  if (live.tvScreen) live.tvScreen.material.map = live.tvTex[Math.floor(f / 2) % 4];
}
