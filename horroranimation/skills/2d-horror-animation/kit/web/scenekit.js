// SCENE KIT (v9): a theme-driven scene maker on top of dress.js / props.js / props2.js / paint3.js.
//
//   import * as K from './scenekit.js';
//   const r = K.themedRoom({ theme: 'hospital', x0: -3, x1: 3, z0: -2.5, z1: 2.5, mood: 'abandoned', seed: 7,
//                            sides: { s: { openings: [{ at: 3, w: 0.95, h: 2.05 }] } } });   // r.group, r.bounds, r.placed
//   K.dressRoom({ theme:'basement', bounds:{x0,x1,z0,z1,h}, ... })   // dress a room you built yourself (same options, no shell)
//   K.ground({ biome: 'forest', x0: -20, x1: 20, z0: -20, z1: 20 })  // outdoor floor + scattered trees / stones / leaves
//
// What it does for you (so a set is never thin): picks matching surfaces for floor / walls / ceiling per setting, layers dirt
// by MOOD (clean worn abandoned bloody flooded haunted ruined; combine with an array), places theme-appropriate furniture and clutter
// without overlaps or blocking doorways, mounts wall items (clock, vents, boards), and scatters decals with sensible sizes per kind.
// Everything is deterministic from `seed`. Use K.THEMES / K.MOODS to see the choices, K.addTheme(name, spec) to add your own.
//
// ROOM SIZE (v0.9.1): every room has a KIND (default = its theme: 'bedroom', 'hospital' -> ward, 'lobby'...) and every kind has a minimum size (roomsize.js).
// A room under its minimum is grown to it, with a console warning, unless the kind is small by nature (closet, bathroom, lift, cell...) or you pass
// small: '<the story reason it must be tight>'. Size rooms with K.suggestBounds(kind, {x0, z0, seed}); lay a whole floor out with K.planFloor + K.buildFloor.
//   const plan = K.planFloor({ rooms: [{ id: 'lobby', kind: 'lobby', end: 'w' }, { id: 'r1', kind: 'bedroom' }, { id: 'bath', kind: 'bathroom' }] });
//   K.buildFloor(plan, { mood: 'abandoned', seed: 4 });     // rooms, matching doors in both walls, a corridor, all dressed
import { THREE, scene, grp, decalM } from './engine.js';
import * as D from './dress.js';
import * as P from './props.js';
import * as Q from './props2.js';
import * as RS from './roomsize.js';
export { SIZES, suggestBounds, planFloor, assessRoom, assessLayout, growBounds, resolveKind, describeSizes, SMALL_REASONS } from './roomsize.js';

const rnd = D.rnd;
const pick = (arr, r) => arr[Math.floor(r * arr.length) % arr.length];

// ----------------------------------------------------------------------------------------------- prop registry
// name -> { fn, r: footprint radius (m), mount: wall height if it hangs on a wall, args: defaults }
const R = (fn, r = 0.5, extra = {}) => ({ fn, r, ...extra });
export const PROPS = {
  bed: R(P.bed, 1.2), nightstand: R(P.nightstand, 0.3), lamp: R(P.lamp, 0.2), tv: R(P.tv, 0.4), table: R(P.table, 0.55), chair: R(P.chair, 0.35), sofa: R(P.sofa, 1.0), desk: R(P.desk, 0.8),
  shelf: R(P.shelf, 0.6), plant: R(P.plant, 0.3), bin: R(P.bin, 0.2), extinguisher: R(P.extinguisher, 0.15), vending: R(P.vending, 0.5), reception: R(P.reception, 1.4), bench: R(P.bench, 0.6),
  boxes: R(P.boxes, 0.5), papers: R(P.papers, 0.2), cart: R(P.cart, 0.55), wetFloorSign: R(P.wetFloorSign, 0.2), umbrellaStand: R(P.umbrellaStand, 0.2), doorMat: R(P.doorMat, 0.5), deskJunk: R(P.deskJunk, 0.3),
  armchair: R(Q.armchair, 0.6), wardrobe: R(Q.wardrobe, 0.6), grandfatherClock: R(Q.grandfatherClock, 0.35), floorLamp: R(Q.floorLamp, 0.25), candelabra: R(Q.candelabra, 0.2), fridge: R(Q.fridge, 0.45), stove: R(Q.stove, 0.45),
  toilet: R(Q.toilet, 0.4), sink: R(Q.sink, 0.35), bathtub: R(Q.bathtub, 1.0), radiator: R(Q.radiator, 0.35), crib: R(Q.crib, 0.7), piano: R(Q.pianoUpright, 0.7), teddy: R(Q.teddy, 0.2), doll: R(Q.doll, 0.2),
  rockingHorse: R(Q.rockingHorse, 0.5), toyBlocks: R(Q.toyBlocks, 0.25), schoolDesk: R(Q.schoolDesk, 0.45), lockers: R(Q.lockers, 0.9), hospitalBed: R(Q.hospitalBed, 1.1), ivStand: R(Q.ivStand, 0.3), wheelchair: R(Q.wheelchair, 0.45),
  gurney: R(Q.gurney, 0.8), filingCabinet: R(Q.filingCabinet, 0.35), officeDesk: R(Q.officeDesk, 0.8), gravestone: R(Q.gravestone, 0.4), coffin: R(Q.coffin, 0.8), candleStub: R(Q.candleStub, 0.1), rubble: R(Q.rubbleHeap, 0.6),
  trashBag: R(Q.trashBag, 0.3), suitcase: R(Q.suitcase, 0.4), payphone: R(Q.payphone, 0.3), jerrycan: R(Q.jerrycan, 0.2), curtains: R(Q.curtainSet, 0.4, { mount: 0.85 }),
  // wall-mounted
  clock: R(P.wallClock, 0.2, { mount: 2.1 }), vent: R(P.vent, 0.3, { mount: 2.3 }), print: R(P.framedPrint, 0.3, { mount: 1.5 }), mirror: R(P.mirror, 0.3, { mount: 1.4 }), corkboard: R(P.corkboard, 0.5, { mount: 1.4 }), exit: R(P.exitSign, 0.2, { mount: 2.3 }),
  switch: R(P.switchPlate, 0.1, { mount: 1.25 }),
};
/** flat panels hung on a wall or laid on the floor, built from any surface() kind: {t:'panel', surf, size:[w,h], y, frame} / {t:'rug', surf, size:[w,d]} */
const makePanel = (spec, p, ry) => {
  const g = grp(p[0], 0, p[2], scene, spec.t === 'rug' ? 'rug' : 'panel'); g.rotation.y = ry || 0; const [w, h] = spec.size || [1.2, 1.0], m = D.surface(spec.surf || 'wall', spec.o || {});
  if (spec.t === 'rug') { const r = D.plane(w, h, m, 0, 0.012, 0, g); r.rotation.x = -Math.PI / 2; r.userData.decal = true; D.box(w + 0.04, 0.008, h + 0.04, D.C(spec.edge || '#241810'), 0, 0.004, 0, g, 1, false); }
  else { const y = spec.y ?? 1.4; D.box(w + 0.1, h + 0.1, 0.04, D.C(spec.frame || '#2a2018'), 0, y, 0.02, g, 1, false); D.plane(w, h, m, 0, y, 0.045, g); if (spec.tray) D.box(w, 0.04, 0.08, D.C(spec.frame || '#2a2018'), 0, y - h / 2 - 0.06, 0.07, g, 1, false); }
  return g;
};

// ----------------------------------------------------------------------------------------------- decal size / placement table
// [w, h, kind of surface it belongs on: 'w' wall, 'f' floor, 'c' ceiling, 'a' any]. Heights are in metres for walls.
const DEC = {
  stain: [0.7, 0.7, 'a'], crack: [0.7, 1.0, 'a'], scuffs: [0.6, 0.5, 'a'], peel: [0.45, 0.45, 'w'], tape: [0.3, 0.3, 'w'], footprints: [0.4, 1.3, 'f'], smudge: [0.5, 0.5, 'w'], grime: [0.8, 0.6, 'a'], scrawl: [0.9, 0.5, 'w'],
  blood: [0.8, 0.8, 'a'], handprint: [0.35, 0.35, 'w'], claw: [0.5, 0.8, 'w'], puddle: [0.9, 0.9, 'f'], cobweb: [0.6, 0.6, 'w'], mold: [0.8, 0.8, 'w'], rust: [0.5, 0.8, 'w'], burn: [0.6, 0.6, 'a'], chalk: [0.7, 0.7, 'a'],
  graffiti: [1.1, 0.55, 'w'], sticker: [0.2, 0.2, 'w'], missing: [0.3, 0.4, 'w'], crayon: [0.5, 0.5, 'w'], condensation: [0.7, 0.7, 'w'],
  bloodsmear: [0.7, 1.1, 'w'], bloodpool: [0.9, 0.9, 'f'], drips: [0.7, 1.4, 'w'], waterline: [2.2, 0.9, 'w'], bulletholes: [0.7, 0.7, 'w'], eyes: [0.9, 0.9, 'w'], tally: [0.5, 0.5, 'w'], sigil: [1.3, 1.3, 'a'], hole: [0.7, 0.7, 'w'],
  mudprints: [0.5, 1.2, 'f'], ivydecal: [0.9, 0.9, 'w'], leaves: [1.0, 1.0, 'f'], debris: [1.0, 1.0, 'f'], glass: [0.9, 0.9, 'f'], paperpile: [0.8, 0.8, 'f'], ash: [0.8, 0.8, 'f'], wax: [0.4, 0.4, 'f'], salt: [0.9, 0.45, 'f'],
  mirrorcrack: [0.6, 0.6, 'w'], slimetrail: [1.1, 1.1, 'a'], boardx: [0.75, 0.75, 'w'], painthands: [0.7, 0.7, 'w'],
};
const Y = { drips: [1.7, 2.4], waterline: [0.35, 0.8], cobweb: [2.0, 2.6], ivydecal: [0.2, 1.4], handprint: [0.8, 1.6], mold: [0.1, 0.6], hole: [0.4, 1.6], bulletholes: [1.0, 1.9], eyes: [0.6, 2.0], sigil: [0.9, 1.6], boardx: [0.9, 1.6] };

// ----------------------------------------------------------------------------------------------- moods
/** a mood changes how dirty a place is and adds story decals. Pass one name or an array. dirt = multiplier on decal count. */
export const MOODS = {
  clean: { dirt: 0.35, props: 0.85, wall: ['stain', 'scuffs'], floor: ['scuffs'] },
  worn: { dirt: 0.8, props: 1.0, wall: ['stain', 'peel', 'scuffs', 'crack', 'stain', 'smudge', 'mold'], floor: ['stain', 'scuffs', 'footprints'] },
  abandoned: { dirt: 1.1, props: 0.8, wall: ['peel', 'mold', 'cobweb', 'drips', 'crack', 'stain', 'graffiti'], floor: ['debris', 'leaves', 'paperpile', 'glass', 'stain', 'puddle'], ceil: ['drips', 'stain', 'mold'], extra: ['rubble'] },
  bloody: { dirt: 0.9, props: 1.0, wall: ['bloodsmear', 'handprint', 'claw', 'blood', 'stain', 'scrawl'], floor: ['bloodpool', 'footprints', 'blood', 'glass'], ceil: ['drips'] },
  flooded: { dirt: 0.9, props: 0.9, wall: ['waterline', 'mold', 'mold', 'stain', 'peel'], floor: ['puddle', 'puddle', 'mudprints', 'leaves'], ceil: ['drips', 'mold'] },
  haunted: { dirt: 0.8, props: 1.0, wall: ['eyes', 'scrawl', 'handprint', 'tally', 'sigil', 'stain', 'crack'], floor: ['salt', 'wax', 'footprints', 'ash'], ceil: ['stain'] },
  ruined: { dirt: 1.3, props: 0.7, wall: ['hole', 'bulletholes', 'burn', 'crack', 'peel', 'ivydecal', 'boardx'], floor: ['debris', 'debris', 'ash', 'glass', 'leaves', 'bloodpool'], ceil: ['drips', 'burn', 'mold'], extra: ['rubble', 'rubble'] },
  occult: { dirt: 0.8, props: 1.0, wall: ['sigil', 'eyes', 'chalk', 'scrawl', 'tally', 'blood'], floor: ['sigil', 'wax', 'salt', 'bloodpool', 'ash'], ceil: ['stain'], extra: ['candleStub', 'candleStub', 'candleStub'] },
};

// ----------------------------------------------------------------------------------------------- themes
// wall/floor/ceil: {kind, ...surface options}.  w2: optional second wall surface (used on the e/w walls so the room is not one tiling).
// props: [name | {n, c(count), at:'wall'|'corner'|'center'|'any'|'mount', side:'n'|'s'|'e'|'w', o:{...prop options}}]
// notices: text for paper notices stuck on walls.   light: colour for fixtures.
export const THEMES = {
  hospital: { h: 2.7, wall: { kind: 'institutional', color: '#7fa08a' }, w2: { kind: 'institutional', color: '#7a9a96', seed: 71 }, floor: { kind: 'floortile', color: '#8a9a94' }, ceil: { kind: 'acoustic' }, base: '#3a4a44', crown: '#c8d0c8', light: '#d8f0e0',
    props: [{ n: 'hospitalBed', c: 2, at: 'wall' }, 'ivStand', 'wheelchair', { n: 'gurney', at: 'wall' }, 'filingCabinet', { n: 'sink', at: 'wall' }, 'bin', 'wetFloorSign', 'extinguisher', 'clock', 'vent', { n: 'corkboard', at: 'mount' }, { n: 'curtains', at: 'mount' }], notices: ['WASH YOUR HANDS', 'NO VISITORS AFTER 8PM', 'QUIET PLEASE', 'STAFF ONLY'] },
  school: { h: 3.0, wall: { kind: 'paintedbrick', color: '#c8c4b0' }, w2: { kind: 'cinderblock', color: '#b0b0a0' }, floor: { kind: 'terrazzo', color: '#b0aa98' }, ceil: { kind: 'acoustic' }, base: '#2a3a3a', crown: '#6a7068', light: '#f0f0d8',
    props: [{ n: 'schoolDesk', c: 8, at: 'center' }, { n: 'lockers', at: 'wall' }, 'chair', 'clock', { t: 'panel', surf: 'chalkboard', size: [2.6, 1.15], y: 1.55, at: 'mount', tray: true }, { n: 'corkboard', at: 'mount' }, 'bin', 'plant', 'papers'], notices: ['NO RUNNING', 'DETENTION 3:30', 'LOST: BLUE JACKET', 'EXAM FRIDAY'] },
  house: { h: 2.6, wall: { kind: 'floral', color: '#b8a888', accent: '#8a4a5a' }, w2: { kind: 'stripes', color: '#b8a888', accent: '#8a7a5a' }, floor: { kind: 'herringbone', color: '#6a4a2e' }, ceil: { kind: 'popcorn' }, base: '#2a2018', crown: '#6a5a44', light: '#ffd8a0',
    props: [{ n: 'sofa', at: 'wall' }, 'armchair', { n: 'table', o: { round: true } }, 'lamp', { n: 'tv', at: 'wall' }, { n: 'grandfatherClock', at: 'corner' }, { n: 'radiator', at: 'wall' }, { t: 'rug', surf: 'rug', size: [2.2, 3.0], at: 'center' }, { n: 'print', c: 3, at: 'mount' }, 'plant', 'curtains', 'clock'], notices: ['BACK IN 5 MIN', 'MILK, EGGS, BREAD'] },
  bedroom: { h: 2.6, wall: { kind: 'wallpaper', color: '#7a6a8a', accent: '#a79ab0' }, floor: { kind: 'carpet', color: '#5a3f45', accent: '#8a6a50' }, ceil: { kind: 'popcorn' }, base: '#2a2030', crown: '#8a8270', light: '#ffd0a0',
    props: [{ n: 'bed', at: 'wall' }, 'nightstand', 'lamp', { n: 'wardrobe', at: 'wall' }, { n: 'mirror', at: 'mount' }, { t: 'rug', surf: 'rug', size: [1.6, 2.2], at: 'center' }, 'curtains', 'doll', 'suitcase', { n: 'print', at: 'mount' }], notices: [] },
  nursery: { h: 2.6, wall: { kind: 'nursery', color: '#c8d4c0' }, floor: { kind: 'parquet', color: '#8a6a44' }, ceil: { kind: 'popcorn' }, base: '#b0a890', crown: '#d8d0b8', light: '#ffe8c0',
    props: [{ n: 'crib', at: 'wall' }, 'rockingHorse', 'toyBlocks', 'teddy', 'doll', { t: 'rug', surf: 'rug', size: [1.8, 1.8], o: { color: '#4a6a8a' }, at: 'center' }, 'lamp', 'nightstand', 'curtains', { n: 'print', at: 'mount' }], notices: [] },
  attic: { h: 2.5, wall: { kind: 'attic', color: '#5a4430' }, floor: { kind: 'planks', color: '#6a4a30', n: 6 }, ceil: { kind: 'attic' }, base: '#1a140e', crown: '#3a2a1a', light: '#ffc878',
    props: [{ n: 'boxes', c: 4, at: 'wall' }, 'suitcase', 'wardrobe', 'doll', 'rockingHorse', { n: 'shelf', at: 'wall' }, 'candleStub', { t: 'rug', surf: 'rug', size: [1.4, 2.0], o: { color: '#3a2a2a' }, at: 'center' }, 'trashBag'], notices: [] },
  basement: { h: 2.4, wall: { kind: 'cinderblock', color: '#9a9a90' }, w2: { kind: 'paintedbrick', color: '#b0aca0' }, floor: { kind: 'epoxy', color: '#6a6e70' }, ceil: { kind: 'concrete' }, base: '#1a1c1a', crown: null, light: '#e8e0c0',
    props: [{ n: 'boxes', c: 5, at: 'wall' }, { n: 'shelf', at: 'wall' }, 'trashBag', 'jerrycan', 'filingCabinet', { n: 'radiator', at: 'wall' }, 'lamp', 'bin', 'umbrellaStand', 'vent'], notices: ['NO SMOKING', 'FUSE BOX'] },
  crypt: { h: 2.8, wall: { kind: 'castlewall', color: '#6e6e68' }, floor: { kind: 'flagstone', color: '#7a7870' }, ceil: { kind: 'castlewall', color: '#55554f' }, base: null, crown: null, light: '#ffb050',
    props: [{ n: 'coffin', c: 2, at: 'center' }, { n: 'gravestone', c: 2, at: 'wall' }, 'candelabra', 'candleStub', 'candleStub', 'rubble'], notices: [] },
  church: { h: 4.2, wall: { kind: 'decayed', color: '#b0a690' }, floor: { kind: 'marble', color: '#b8b8b0' }, ceil: { kind: 'attic', color: '#3a2a20' }, base: '#4a4238', crown: '#6a6050', light: '#ffc888',
    props: [{ n: 'bench', c: 4, at: 'center', o: { w: 1.8 } }, 'candelabra', 'candleStub', 'candleStub', { n: 'print', c: 2, at: 'mount' }, 'plant', 'piano'], notices: [] },
  office: { h: 2.7, wall: { kind: 'wall', color: '#a8aca0', wainscot: 0.3, wainscotCol: '#6a7068' }, floor: { kind: 'carpet', color: '#3a4048', accent: '#5a6068' }, ceil: { kind: 'ceiling' }, base: '#2a2a2a', crown: '#8a8a82', light: '#e0f0e8',
    props: [{ n: 'officeDesk', c: 2, at: 'center' }, 'filingCabinet', 'plant', 'bin', { n: 'shelf', at: 'wall' }, 'clock', 'vending', 'chair', 'papers', { n: 'corkboard', at: 'mount' }, 'extinguisher'], notices: ['MEETING 9AM', 'DO NOT USE LIFT', 'PLEASE SIGN IN'] },
  motel: { h: 2.5, wall: { kind: 'wallpaper', color: '#7a4a4a', accent: '#a77a5a' }, floor: { kind: 'carpet', color: '#5a2f35', accent: '#b0864a' }, ceil: { kind: 'popcorn', color: '#c0b8a0' }, base: '#2a1a14', crown: '#7a6a50', light: '#ffc880',
    props: [{ n: 'bed', at: 'wall' }, 'nightstand', 'lamp', { n: 'tv', at: 'wall' }, 'table', 'chair', 'suitcase', 'curtains', { n: 'print', at: 'mount' }, { n: 'mirror', at: 'mount' }, 'doorMat'], notices: ['CHECKOUT 11AM', 'NO PETS'] },
  diner: { h: 3.0, wall: { kind: 'subway', color: '#c8d0c0' }, w2: { kind: 'tile', color: '#b0c4b8' }, floor: { kind: 'checker' }, ceil: { kind: 'tin' }, base: '#3a1a1a', crown: '#8a2a2a', light: '#fff0c0',
    props: [{ n: 'reception', at: 'wall' }, { n: 'table', c: 4, at: 'center' }, { n: 'chair', c: 6, at: 'center', o: { kind: 'diner', color: '#8a2a2a' } }, 'vending', 'clock', 'bin', 'plant', { n: 'print', at: 'mount' }, 'payphone', 'umbrellaStand'], notices: ['CASH ONLY', 'PIE OF THE DAY', 'NO SHIRT NO SHOES'] },
  bathroom: { h: 2.5, wall: { kind: 'subway', color: '#c8d0c8' }, w2: { kind: 'mosaic', color: '#4a8a9a' }, floor: { kind: 'hextile' }, ceil: { kind: 'popcorn' }, base: '#8a8a84', crown: '#a8a8a0', light: '#e8f0f0',
    props: [{ n: 'toilet', at: 'wall' }, { n: 'sink', at: 'wall' }, { n: 'bathtub', at: 'wall' }, { n: 'mirror', at: 'mount' }, 'bin', 'vent', 'wetFloorSign'], notices: [] },
  kitchen: { h: 2.6, wall: { kind: 'shiplap', color: '#a8b0a0' }, w2: { kind: 'subway', color: '#c0c8b8' }, floor: { kind: 'lino', color: '#c9c2a8' }, ceil: { kind: 'tin' }, base: '#3a3a30', crown: '#8a8a78', light: '#fff0c8',
    props: [{ n: 'fridge', at: 'wall' }, { n: 'stove', at: 'wall' }, { n: 'sink', at: 'wall' }, { n: 'table', o: { round: true } }, 'chair', 'chair', { n: 'shelf', at: 'wall' }, 'clock', 'bin', 'trashBag'], notices: ['GROCERY LIST'] },
  asylum: { h: 3.0, wall: { kind: 'padded', color: '#d4d0bc' }, w2: { kind: 'institutional', color: '#9ab0a0', seed: 83 }, floor: { kind: 'checker', color: '#c8c4b0', accent: '#4a4a48' }, ceil: { kind: 'acoustic' }, base: '#3a3a34', crown: '#8a8a80', light: '#d0e8d0',
    props: [{ n: 'gurney', at: 'wall' }, 'wheelchair', { n: 'hospitalBed', at: 'wall' }, 'ivStand', 'bench', 'bin', 'vent', 'filingCabinet', 'wetFloorSign'], notices: ['PATIENTS MUST NOT LEAVE', 'MEDICATION 6AM', 'SILENCE AFTER LIGHTS OUT'] },
  morgue: { h: 2.8, wall: { kind: 'subway', color: '#b8c4c0' }, w2: { kind: 'steel', color: '#a8adb0' }, floor: { kind: 'floortile', color: '#7a8a86', grout: '#2a2e2a' }, ceil: { kind: 'acoustic', color: '#b0b0a4' }, base: '#6a726e', crown: '#8a928e', light: '#d8f0f0',
    props: [{ n: 'gurney', c: 3, at: 'center' }, { n: 'sink', at: 'wall' }, { n: 'filingCabinet', c: 2, at: 'wall', o: { color: '#a8adb0', drawers: 6 } }, 'ivStand', 'bin', 'vent', 'clock', 'wetFloorSign'], notices: ['AUTHORISED PERSONNEL ONLY', 'LOG ALL TAGS'] },
  library: { h: 3.2, wall: { kind: 'panelling', color: '#4a3220' }, floor: { kind: 'parquet', color: '#5a3c24' }, ceil: { kind: 'tin', color: '#8a8470' }, base: '#1a120a', crown: '#3a2a1a', light: '#ffd890',
    props: [{ n: 'shelf', c: 6, at: 'wall', o: { w: 1.4, h: 2.4, rows: 6 } }, { n: 'table', at: 'center', o: { w: 1.6, d: 0.9 } }, 'chair', 'armchair', 'floorLamp', 'lamp', 'candelabra', { n: 'print', at: 'mount' }, 'papers', 'plant'], notices: ['SILENCE', 'NO FOOD OR DRINK'] },
  barn: { h: 3.5, wall: { kind: 'shiplap', color: '#8a3a2a' }, floor: { kind: 'hay', color: '#b8a050' }, ceil: { kind: 'attic', color: '#3a2a1a' }, base: '#2a1a12', crown: null, light: '#ffc060',
    props: [{ n: 'boxes', c: 3, at: 'wall' }, 'jerrycan', 'rubble', 'bench', { n: 'shelf', at: 'wall' }, 'trashBag', 'lamp'], notices: [] },
  factory: { h: 4.0, wall: { kind: 'corrugated', color: '#7a8084' }, w2: { kind: 'cinderblock', color: '#8a8a82' }, floor: { kind: 'diamondplate', color: '#6c7278' }, ceil: { kind: 'corrugated', color: '#5a6064' }, base: '#2a2a28', crown: null, light: '#e8f0d0',
    props: [{ n: 'boxes', c: 6, at: 'center' }, 'jerrycan', 'cart', { n: 'lockers', at: 'wall' }, 'vent', 'filingCabinet', 'extinguisher', 'bin', 'wetFloorSign', 'exit'], notices: ['DANGER', 'HARD HATS REQUIRED', 'DAYS WITHOUT INCIDENT: 0'] },
  cabin: { h: 2.5, wall: { kind: 'panelling', color: '#6a4a30' }, w2: { kind: 'shiplap', color: '#8a7a60' }, floor: { kind: 'planks', color: '#7a5a34' }, ceil: { kind: 'attic', color: '#4a3622' }, base: '#2a1a0e', crown: '#3a2a1a', light: '#ffc070',
    props: [{ n: 'bed', at: 'wall' }, { n: 'table', at: 'center' }, 'chair', 'chair', { n: 'stove', at: 'wall' }, { n: 'shelf', at: 'wall' }, 'lamp', { n: 'wardrobe', at: 'wall' }, { t: 'rug', surf: 'fabric', size: [1.8, 1.2], o: { color: '#6a3a2a' }, at: 'center' }, 'candleStub'], notices: [] },
  // v0.9.1: the three rooms every floor plan needs. Props are all at:'wall' so a narrow room keeps a clear walkway.
  hallway: { h: 2.6, wall: { kind: 'wall', color: '#6a6458', wainscot: 0.36, wainscotCol: '#2e3a34' }, floor: { kind: 'carpet', color: '#4a2a30', accent: '#9a7a44' }, ceil: { kind: 'ceiling' }, base: '#1e1a16', crown: null, light: '#c8e0c0',
    props: [{ n: 'bin', at: 'wall' }, { n: 'extinguisher', at: 'wall' }, { n: 'vent', at: 'mount' }, { n: 'clock', at: 'mount' }, { n: 'print', c: 2, at: 'mount' }, { n: 'corkboard', at: 'mount' }, { n: 'wetFloorSign', at: 'wall' }, { n: 'plant', at: 'wall' }, { n: 'cart', at: 'wall' }, { n: 'bench', at: 'wall' }, { n: 'exit', at: 'mount' }], notices: ['DO NOT DISTURB', 'STAFF ONLY', 'WATCH YOUR STEP'] },
  closet: { h: 2.4, wall: { kind: 'cinderblock', color: '#8a8a80' }, floor: { kind: 'concrete', color: '#6a6a64' }, ceil: { kind: 'concrete' }, base: '#1a1c1a', crown: null, light: '#e0d8b8',
    props: [{ n: 'shelf', at: 'wall' }, { n: 'boxes', at: 'wall' }, { n: 'bin', at: 'wall' }], notices: ['KEEP DOOR CLOSED'] },
  lobby: { h: 2.8, wall: { kind: 'wall', color: '#7f8c78', wainscot: 0.32, wainscotCol: '#34443c' }, floor: { kind: 'lino', color: '#bdb59a', accent: '#5a584a' }, ceil: { kind: 'ceiling' }, base: '#2a241e', crown: '#6a6454', light: '#cfe8d0',
    props: [{ n: 'reception', at: 'wall' }, { n: 'sofa', at: 'wall' }, { n: 'table', o: { w: 0.5, d: 1.0, h: 0.42 } }, { n: 'vending', at: 'wall' }, { n: 'plant', at: 'wall' }, { n: 'bench', at: 'wall' }, { n: 'clock', at: 'mount' }, { n: 'bin', at: 'wall' }, { n: 'corkboard', at: 'mount' }, { n: 'extinguisher', at: 'wall' }, { n: 'wetFloorSign' }, { n: 'umbrellaStand', at: 'wall' }, { n: 'print', c: 2, at: 'mount' }], notices: ['NO VACANCY? ASK', 'BACK IN 5 MIN', 'WIFI OFF 2-4AM'] },
};
/** which theme dresses which size-kind when a floor plan only names kinds (override per room with theme: or buildFloor({themes:{id:'name'}})) */
export const KIND_THEME = { livingroom: 'house', bedroom: 'bedroom', nursery: 'nursery', kitchen: 'kitchen', dining: 'kitchen', cabin: 'cabin', attic: 'attic', basement: 'basement', garage: 'basement', lobby: 'lobby', office: 'office', openoffice: 'office', classroom: 'school', diner: 'diner', library: 'library', church: 'church', crypt: 'crypt', barn: 'barn', factory: 'factory', ward: 'hospital', patientroom: 'hospital', morgue: 'morgue', hallway: 'hallway', bathroom: 'bathroom', toilet: 'bathroom', closet: 'closet', utility: 'closet', stairwell: 'hallway', elevator: 'closet', booth: 'closet', cell: 'asylum', crawlspace: 'attic' };
/** register your own theme: addTheme('lighthouse', {...same fields...}) */
export const addTheme = (name, spec) => { THEMES[name] = spec; return spec; };
export const themeNames = () => Object.keys(THEMES);

// ----------------------------------------------------------------------------------------------- placing
const faceOf = { n: { ry: 0 }, s: { ry: Math.PI }, w: { ry: Math.PI / 2 }, e: { ry: -Math.PI / 2 } };
/** circles of occupied floor. try(x,z,r) returns true and reserves it if nothing overlaps. */
const occupancy = () => { const L = []; return { L, free: (x, z, r) => L.every((c) => Math.hypot(c.x - x, c.z - z) >= c.r + r - 0.12), take: (x, z, r) => L.push({ x, z, r }) }; };
const wallInfo = (b, side, t) => {   // inner-face frame of a wall: start point, direction along it, inward normal, length, yaw of things facing in
  const o = t / 2;
  if (side === 'n') return { sx: b.x0, sz: b.z0 + o, dx: 1, dz: 0, nx: 0, nz: 1, L: b.x1 - b.x0, ry: 0, face: 'z+' };
  if (side === 's') return { sx: b.x1, sz: b.z1 - o, dx: -1, dz: 0, nx: 0, nz: -1, L: b.x1 - b.x0, ry: Math.PI, face: 'z-' };
  if (side === 'w') return { sx: b.x0 + o, sz: b.z1, dx: 0, dz: -1, nx: 1, nz: 0, L: b.z1 - b.z0, ry: Math.PI / 2, face: 'x+' };
  return { sx: b.x1 - o, sz: b.z0, dx: 0, dz: 1, nx: -1, nz: 0, L: b.z1 - b.z0, ry: -Math.PI / 2, face: 'x-' };
};
const SIDES = ['n', 's', 'w', 'e'];
const WORDS = ['HELP', 'RUN', 'LEAVE', 'HE SEES', 'NOT ALONE', 'TURN BACK', 'NO EXIT', 'LISTEN', 'BEHIND YOU', 'STAY QUIET'];

/** Dress a room whose shell already exists. bounds {x0,x1,z0,z1,h}. Returns {placed, report}. Options as themedRoom (minus the shell). */
export function dressRoom({ theme = 'house', bounds, sides = {}, mood = 'worn', seed = 1, dirt = 1, props = 1, t = 0.16, noProps = false, lightId = null, extraProps = [], kind = null, small = null, name = '', crowdOk = false }) {
  const T = typeof theme === 'string' ? THEMES[theme] : theme; if (!T) throw new Error('unknown theme ' + theme);
  if (kind) for (const i of RS.assessRoom(kind, bounds, { small, name }).issues) console.warn((i.level === 'fail' ? 'ROOM TOO SMALL ' : 'room size: ') + i.msg);   // dressRoom cannot resize a shell that already exists: it only warns
  const b = bounds, h = b.h ?? T.h ?? 2.7, moods = [].concat(mood).map((m) => MOODS[m]).filter(Boolean), md = moods.length ? moods : [MOODS.worn];
  const area = (b.x1 - b.x0) * (b.z1 - b.z0), dm = dirt * md.reduce((a, m) => a + m.dirt, 0) / md.length, pm = props * md.reduce((a, m) => a + m.props, 0) / md.length;
  const wallKinds = [...new Set(md.flatMap((m) => m.wall))], floorKinds = [...new Set(md.flatMap((m) => m.floor))], ceilKinds = [...new Set(md.flatMap((m) => m.ceil || ['stain']))];
  const placed = [], occ = occupancy(), W = b.x1 - b.x0, Dp = b.z1 - b.z0;
  // keep doorways clear: reserve a floor circle just inside every opening
  for (const k of SIDES) for (const o of (sides[k]?.openings || [])) { if (o.y > 0.01) continue; const wi = wallInfo(b, k, t); const px = wi.sx + wi.dx * o.at + wi.nx * 0.7, pz = wi.sz + wi.dz * o.at + wi.nz * 0.7; occ.take(px, pz, Math.max(0.6, o.w * 0.65)); }
  const openAt = (side, u, half) => (sides[side]?.openings || []).some((o) => Math.abs(o.at - u) < o.w / 2 + half + 0.1);

  // ---- decals: walls (per face), floor, ceiling
  const dec = (kind, pos, face, seedv, big = 1, op = 1) => { const d = DEC[kind] || [0.6, 0.6, 'a']; const s = 0.75 + rnd(seedv) * 0.7; const w = d[0] * s * big, hh = d[1] * s * big; return D.decal(kind, { pos, face, size: [w, hh], seed: seedv, spin: face.startsWith('y') ? rnd(seedv * 3.3) * 6.28 : (kind === 'crack' || kind === 'scuffs' ? (rnd(seedv * 1.7) - 0.5) * 0.6 : 0), op, ...((kind === 'graffiti' || kind === 'scrawl') ? { text: pick(WORDS, rnd(seedv * 2.9)) } : {}), ...(kind === 'peel' ? { col: T.wall.color || '#8d9a8a' } : {}), ...(kind === 'sticker' ? { text: pick(['CAUTION', 'DANGER', 'KEEP OUT'], rnd(seedv * 1.3)) } : {}) }); };
  const faces = SIDES.filter((k) => !sides[k]?.skip).map((k) => ({ k, ...wallInfo(b, k, t) }));   // a skipped (cutaway) wall has nothing to hang decals on
  faces.forEach((f, fi) => {
    const nDec = Math.max(2, Math.round(f.L * h * 0.9 * dm));
    for (let i = 0; i < nDec; i++) { const kind = pick(wallKinds, rnd(seed + fi * 31 + i * 3.7)); const [dw, dh, where] = DEC[kind] || [0.6, 0.6, 'a']; if (where === 'f' || where === 'c') continue;
      const yr = Y[kind] || [0.2, h - 0.3]; const u = 0.3 + rnd(seed + fi * 17 + i * 5.3) * (f.L - 0.6), y = yr[0] + rnd(seed + fi * 13 + i * 9.1) * (yr[1] - yr[0]);
      if (openAt(f.k, u, dw * 0.4) && y < 2.2) continue; dec(kind, [f.sx + f.dx * u + f.nx * 0.0, y, f.sz + f.dz * u], f.face, seed + fi * 100 + i); }
    // notices stuck on the wall, and grime along the skirting / under the ceiling
    (T.notices || []).slice(0, 2).forEach((txt, i) => { const u = 0.8 + rnd(seed + fi * 7 + i * 4.1) * (f.L - 1.6); if (!openAt(f.k, u, 0.3) && rnd(seed + fi + i) > 0.35) D.decal('paper', { pos: [f.sx + f.dx * u, 1.3 + rnd(seed + i * 2 + fi) * 0.7, f.sz + f.dz * u], face: f.face, size: [0.3, 0.4], seed: seed + fi + i * 5, spin: (rnd(seed + fi + i * 9) - 0.5) * 0.15, text: txt }); });
    D.edgeGrime({ from: [f.sx, f.sz], to: [f.sx + f.dx * f.L, f.sz + f.dz * f.L], face: f.face, at: 'floor', h: 0.45, op: 0.85 }); D.edgeGrime({ from: [f.sx, f.sz], to: [f.sx + f.dx * f.L, f.sz + f.dz * f.L], face: f.face, at: 'ceiling', y: h - 0.4, h: 0.4, op: 0.65 });
  });
  const nFloor = Math.max(4, Math.round(area * 1.2 * dm));
  for (let i = 0; i < nFloor; i++) { const kind = pick(floorKinds, rnd(seed + 500 + i * 3.1)); const [, , where] = DEC[kind] || [0, 0, 'a']; if (where === 'w' || where === 'c') continue; dec(kind, [b.x0 + 0.3 + rnd(seed + 600 + i * 3.7) * (W - 0.6), 0, b.z0 + 0.3 + rnd(seed + 700 + i * 5.9) * (Dp - 0.6)], 'y+', seed + 800 + i, 1, 0.95); }
  const nCeil = Math.max(2, Math.round(area * 0.35 * dm));
  for (let i = 0; i < nCeil; i++) { const kind = pick(ceilKinds, rnd(seed + 900 + i)); D.decal(kind === 'drips' ? 'stain' : kind, { pos: [b.x0 + 0.4 + rnd(seed + 910 + i * 3.7) * (W - 0.8), h, b.z0 + 0.4 + rnd(seed + 920 + i * 5.9) * (Dp - 0.8)], face: 'y-', size: [0.8 + rnd(seed + i) * 1.1, 0.8 + rnd(seed + i * 2) * 1.1], seed: seed + i, spin: rnd(i + seed) * 6 }); }

  // ---- props
  const report = { placed: 0, skipped: [] };
  if (!noProps) {
    const list = [];
    for (const e of [...(T.props || []), ...md.flatMap((m) => m.extra || []), ...extraProps]) { const s = typeof e === 'string' ? { n: e } : e; const c = Math.max(1, Math.round((s.c || 1) * (s.t || /^(rubble|candleStub)$/.test(s.n || '') ? 1 : Math.sqrt(pm)))); for (let i = 0; i < c; i++) list.push({ ...s, i }); }
    list.forEach((s, li) => {
      const sd = seed * 13 + li * 7.31;
      if (rnd(sd + 1) > Math.min(1, 0.55 + 0.5 * pm) && !s.c) { report.skipped.push((s.n || s.t) + ':dice'); return; }
      const spec = s.t ? { r: Math.max(...(s.size || [1, 1])) * 0.5, panel: s } : PROPS[s.n]; if (!spec) { report.skipped.push(s.n + ':unknown'); return; }
      const r = spec.r, at = s.at || (spec.mount ? 'mount' : 'any'), isMount = at === 'mount';
      let ok = false;
      for (let a = 0; a < 14 && !ok; a++) {
        const q = sd + a * 11.7; let x, z, ry; let side = s.side || pick(SIDES, rnd(q));
        if (isMount) {   // hang on a wall at a given height, away from openings
          const wi = wallInfo(b, side, t), u = 0.5 + rnd(q + 2) * (wi.L - 1.0); if (openAt(side, u, (spec.r || 0.3) + 0.2)) continue; x = wi.sx + wi.dx * u + wi.nx * 0.01; z = wi.sz + wi.dz * u + wi.nz * 0.01; ry = wi.ry;
          const obj = s.t ? makePanel(s, [x, 0, z], ry) : spec.fn({ p: [x, spec.mount ?? 1.4, z], ry, ...(s.o || {}) }); if (obj) { obj.userData.themed = true; placed.push(obj); report.placed++; } ok = true; break;
        }
        if (at === 'wall') { const wi = wallInfo(b, side, t), u = r + 0.2 + rnd(q + 2) * Math.max(0.01, wi.L - 2 * r - 0.4); if (openAt(side, u, r)) continue; const off = Math.min(r, 0.55) * 0.9 + 0.04; x = wi.sx + wi.dx * u + wi.nx * off; z = wi.sz + wi.dz * u + wi.nz * off; ry = wi.ry; }
        else if (at === 'corner') { const cx = rnd(q) > 0.5 ? 1 : -1, cz = rnd(q + 1) > 0.5 ? 1 : -1; x = (cx > 0 ? b.x1 - r - 0.1 : b.x0 + r + 0.1); z = (cz > 0 ? b.z1 - r - 0.1 : b.z0 + r + 0.1); ry = Math.atan2(-cx, -cz) + (rnd(q + 3) - 0.5) * 0.3; }
        else { x = b.x0 + r + 0.3 + rnd(q) * Math.max(0.01, W - 2 * r - 0.6); z = b.z0 + r + 0.3 + rnd(q + 1) * Math.max(0.01, Dp - 2 * r - 0.6); ry = (at === 'center' ? Math.round(rnd(q + 2) * 2) * Math.PI / 2 + (rnd(q + 4) - 0.5) * 0.25 : rnd(q + 2) * 6.28); }
        if (x < b.x0 + 0.2 || x > b.x1 - 0.2 || z < b.z0 + 0.2 || z > b.z1 - 0.2) continue;
        if (!(s.t === 'rug') && !occ.free(x, z, r)) continue;
        const obj = s.t ? makePanel(s, [x, 0, z], ry) : spec.fn({ p: [x, 0, z], ry, ...(s.o || {}) }); if (!obj) continue; obj.userData.themed = true; placed.push(obj); if (s.t !== 'rug') occ.take(x, z, r); report.placed++; ok = true;
      }
      if (!ok) report.skipped.push((s.n || s.t) + ':nospace');
    });
    const lost = report.skipped.filter((x) => x.endsWith(':nospace'));
    if (lost.length >= 2 && !crowdOk && !(kind && RS.isSmallKind(kind))) console.warn(`room too crowded: ${lost.length} props did not fit (${lost.join(', ')}). The room is too small for this theme: make it bigger (see roomsize.js).`);
  }
  // ---- a fixture so the room has a light source in view (optional real rig light when lightId is given)
  if (T.light) D.ceilingLight({ p: [(b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2], id: lightId, kind: h > 3.4 ? 'bulb' : 'panel', color: T.light, y: h - 0.02, real: !!lightId, dist: Math.max(6, W + Dp), poolR: Math.min(W, Dp) * 0.45 });
  return { placed, report };
}

/** Build a complete themed room: shell (walls, floor, ceiling, trim) + dressing. Same options as dressRoom plus x0,x1,z0,z1,h,sides.
 *  Returns { group, bounds, placed, report }. sides = { n|s|e|w: { openings:[{at,w,h,y}] } } exactly as dress.room. */
export function themedRoom({ theme = 'house', x0, x1, z0, z1, h = null, sides = {}, mood = 'worn', seed = 1, dirt = 1, props = 1, t = 0.16, noProps = false, lightId = null, extraProps = [], rail = null, kind = null, small = null, name = '', preview = false }) {
  const T = typeof theme === 'string' ? THEMES[theme] : theme; if (!T) throw new Error('unknown theme ' + theme); const H = h ?? T.h ?? 2.7;
  const mk = (o, sd) => D.surface(o.kind, { ...o, seed: o.seed ?? sd }); const s0 = 20 + (seed % 7) * 3;
  const wallA = mk(T.wall, s0), wallB = T.w2 ? mk(T.w2, s0 + 5) : mk({ ...T.wall }, s0 + 9), floorM = mk(T.floor, s0 + 2), ceilM = mk(T.ceil || { kind: 'ceiling' }, s0 + 4);
  const sd = { n: { in: wallA }, s: { in: wallA }, w: { in: wallB }, e: { in: wallB } };
  for (const k of SIDES) sd[k] = { ...sd[k], ...(sides[k] || {}), in: sides[k]?.in || sd[k].in };
  // size gate: kind defaults to the theme's kind. preview:true (gallery contact sheets only) skips it.
  const sizeKind = preview ? null : (kind || RS.THEME_KIND[theme] || (typeof theme === 'string' ? theme : 'room'));
  const r = D.room({ x0, x1, z0, z1, kind: sizeKind, small, name, h: H, floorMat: floorM, ceilMat: ceilM, wallIn: wallA, wallOut: D.surface('wall', { color: '#4a4640', seed: 3 }), sides: sd, base: T.base === null ? null : (T.base || '#2a241e'), crown: T.crown === null ? null : (T.crown || '#8a8270'), t, grid: (T.ceil?.kind === 'ceiling' || T.ceil?.kind === 'acoustic') && H < 3.2, rail });
  const bounds = { ...r.bounds, h: H }; const d = dressRoom({ theme: T, bounds, sides: r.sides, mood, seed, dirt, props, t, noProps, lightId, extraProps, crowdOk: RS.isSmallKind(sizeKind) });   // r.bounds / r.sides: the room may have been grown
  return { group: r.group, bounds, sides: r.sides, placed: d.placed, report: d.report, sizeNote: r.sizeNote };
}

// ----------------------------------------------------------------------------------------------- whole floors
const DOOR_COLS = ['#4a3a2a', '#3a2a22', '#443426', '#40302a'];
/** Build every room of a K.planFloor() plan (shell + dressing), with a door in each doorway.
 *  buildFloor(plan, { themes: {roomId: 'theme'}, mood, seed, lightIds: {roomId: 'rigLightId'}, doors: true, doorKind: 'plain' }) -> { rooms: {id: themedRoom result}, doors: [door groups], issues: [...] }.
 *  A plan room may carry its own theme / mood / seed; otherwise the theme comes from KIND_THEME[kind]. */
export function buildFloor(plan, { themes = {}, mood = 'worn', seed = 1, lightIds = {}, doors = true, doorKind = 'plain' } = {}) {
  for (const n of plan.notes || []) console.warn('ROOM TOO SMALL ' + n);
  const issues = RS.assessLayout(plan.rooms, { sizes: false }).issues;   // sizes are reported by D.room as each room is built for (const i of issues) console.warn((i.level === 'fail' ? 'LAYOUT ' : 'layout: ') + i.msg);
  const rooms = {}; plan.rooms.forEach((r, i) => {
    const theme = themes[r.id] || r.theme || KIND_THEME[r.kind] || KIND_THEME[RS.resolveKind(r.kind)] || 'house', { h, ...b } = r.bounds;
    rooms[r.id] = themedRoom({ theme, ...b, h: null, sides: r.sides, kind: r.kind, small: r.small, name: r.id, mood: r.mood || mood, seed: r.seed ?? seed + i * 13, lightId: lightIds[r.id] || null });
  });
  const made = doors ? plan.doors.map((d, i) => D.door({ p: d.p, ry: d.ry, w: d.w, h: 2.05, t: d.t, kind: doorKind, color: DOOR_COLS[i % DOOR_COLS.length], hinge: i % 2 ? 'L' : 'R' })) : [];
  return { rooms, doors: made, issues };
}

// ----------------------------------------------------------------------------------------------- outdoors
export const BIOMES = {
  forest: { ground: { kind: 'moss', color: '#26361e' }, dirt: { kind: 'dirt', color: '#3a2c1e' }, decals: ['leaves', 'leaves', 'mudprints', 'stain'], scatter: [{ n: 'pine', per: 0.09 }, { n: 'deadTree', per: 0.025 }, { n: 'rubble', per: 0.012 }, { n: 'trashBag', per: 0.004 }] },
  graveyard: { ground: { kind: 'grass', color: '#2c3c26' }, dirt: { kind: 'dirt', color: '#3a2e22' }, decals: ['leaves', 'mudprints', 'puddle', 'stain'], scatter: [{ n: 'gravestone', per: 0.06 }, { n: 'deadTree', per: 0.015 }, { n: 'candleStub', per: 0.004 }, { n: 'coffin', per: 0.002 }] },
  street: { ground: { kind: 'asphalt' }, dirt: { kind: 'pavers' }, decals: ['puddle', 'stain', 'leaves', 'scuffs', 'crack'], scatter: [{ n: 'bollard', per: 0.01 }, { n: 'dumpster', per: 0.004 }, { n: 'trashBag', per: 0.01 }, { n: 'streetLamp', per: 0.006 }] },
  yard: { ground: { kind: 'grass', color: '#3c5a34' }, dirt: { kind: 'dirt' }, decals: ['leaves', 'mudprints', 'stain', 'puddle'], scatter: [{ n: 'pine', per: 0.02 }, { n: 'deadTree', per: 0.01 }, { n: 'jerrycan', per: 0.004 }, { n: 'trashBag', per: 0.005 }] },
  snow: { ground: { kind: 'snow' }, dirt: { kind: 'ice' }, decals: ['mudprints', 'stain', 'footprints'], scatter: [{ n: 'pine', per: 0.05 }, { n: 'deadTree', per: 0.01 }, { n: 'rubble', per: 0.006 }] },
  farm: { ground: { kind: 'dirt', color: '#4a3a2a' }, dirt: { kind: 'mud' }, decals: ['mudprints', 'leaves', 'puddle', 'stain'], scatter: [{ n: 'deadTree', per: 0.01 }, { n: 'jerrycan', per: 0.005 }, { n: 'boxes', per: 0.006 }, { n: 'rubble', per: 0.006 }] },
  swamp: { ground: { kind: 'mud', color: '#2c3a22' }, dirt: { kind: 'moss' }, decals: ['puddle', 'puddle', 'slimetrail', 'leaves', 'mudprints'], scatter: [{ n: 'deadTree', per: 0.06 }, { n: 'pine', per: 0.02 }, { n: 'rubble', per: 0.004 }] },
};
const OUT_FN = { pine: P.pine, deadTree: P.deadTree, dumpster: P.dumpster, bollard: P.bollard, streetLamp: P.streetLamp, rubble: Q.rubbleHeap, trashBag: Q.trashBag, gravestone: Q.gravestone, candleStub: Q.candleStub, coffin: Q.coffin, jerrycan: Q.jerrycan, boxes: P.boxes };
// feathered ground patch: any surface() texture masked by a soft radial alpha so patches blend into the ground instead of showing a rectangle edge
const patchCache = new Map();
const softPatchMat = (kind, o, k) => { const key = kind + JSON.stringify(o) + k; if (patchCache.has(key)) return patchCache.get(key); const src = D.surface(kind, o).map.image, S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.drawImage(src, 0, 0, S, S); g.globalCompositeOperation = 'destination-in'; const gr = g.createRadialGradient(S / 2, S / 2, S * 0.08, S / 2, S / 2, S * 0.5); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  const m = decalM(c); patchCache.set(key, m); return m; };
/** Outdoor floor with a biome look: textured ground, a patchy second surface, decals, and scattered trees / stones / junk.
 *  ground({biome:'forest', x0,x1,z0,z1, seed, density:1, clear:[{x,z,r}]}) -> {placed}. `clear` keeps circles free (paths, the camera subject). */
export function ground({ biome = 'forest', x0, x1, z0, z1, seed = 1, density = 1, clear = [], y = 0 }) {
  const B = BIOMES[biome]; if (!B) throw new Error('unknown biome ' + biome);
  D.floor({ x0, x1, z0, z1, mat: D.surface(B.ground.kind, { ...B.ground, seed: 31 + seed }), tile: 3, y });
  const W = x1 - x0, Dp = z1 - z0, area = W * Dp, placed = [];
  const nPatch = Math.round(area * 0.012 * density);
  for (let i = 0; i < nPatch; i++) { const s = 2 + rnd(seed + i) * 3; const m = D.plane(s * 1.6, s * 1.6 * (0.6 + rnd(seed + i * 2) * 0.6), softPatchMat(B.dirt.kind, { ...B.dirt, seed: 5 + (i % 4) }, i % 4), x0 + rnd(seed + i * 3.1) * W, y + 0.006, z0 + rnd(seed + i * 5.3) * Dp); m.rotation.x = -Math.PI / 2; m.rotation.z = rnd(seed + i * 7) * 6.28; m.userData.decal = true; }
  const nDec = Math.round(area * 0.12 * density);
  for (let i = 0; i < nDec; i++) { const kind = pick(B.decals, rnd(seed + 40 + i)); const d = DEC[kind] || [0.6, 0.6]; const s = 0.8 + rnd(seed + i * 3) * 1.4; D.decal(kind, { pos: [x0 + rnd(seed + 50 + i * 3.7) * W, y, z0 + rnd(seed + 60 + i * 5.9) * Dp], face: 'y+', size: [d[0] * s, d[1] * s], seed: seed + i, spin: rnd(seed + i * 9) * 6.28 }); }
  const free = (x, z, r) => clear.every((c) => Math.hypot(c.x - x, c.z - z) > c.r + r), taken = [];
  for (const s of B.scatter) { const n = Math.round(area * s.per * density); for (let i = 0; i < n; i++) for (let a = 0; a < 6; a++) {
    const q = seed * 7 + i * 3.3 + a * 1.9 + s.n.length * 11, x = x0 + rnd(q) * W, z = z0 + rnd(q + 1) * Dp, r = s.n === 'pine' || s.n === 'deadTree' ? 0.8 : 0.6;
    if (!free(x, z, r) || taken.some((t) => Math.hypot(t[0] - x, t[1] - z) < t[2] + r)) continue;
    const fn = OUT_FN[s.n]; const o = fn({ p: [x, y, z], ry: rnd(q + 2) * 6.28, s: 0.6 + rnd(q + 3) * 0.6, seed: Math.floor(q) }); if (o) { placed.push(o); taken.push([x, z, r]); } break; } }
  return { placed };
}

export const describe = () => ({ themes: themeNames(), moods: Object.keys(MOODS), biomes: Object.keys(BIOMES), props: Object.keys(PROPS) });
