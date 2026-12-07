// ROOM SIZES + LAYOUT CHECKS (v0.9.1). Pure JS: no three.js, so tools/rules_check.mjs can import it in Node and the browser can too.
//
// WHY: AI-built sets kept coming out with rooms the size of cupboards: no space for the furniture, nowhere to put a 9:16 camera,
// nowhere for the threat to stand. Every room now has a kind, every kind has a minimum, and a room may only be smaller than its
// minimum if the kind is SUPPOSED to be small (closet, bathroom, lift, cell...) or the story gives a real reason (`small: 'why'`).
//
//   import * as RS from './roomsize.js';
//   RS.assessRoom('bedroom', {x0,x1,z0,z1})            -> { ok, issues:[{level,msg}], short, long, area, min, ideal }
//   RS.suggestBounds('kitchen', { x0: 0, z0: 0, seed: 3 })  -> a good-sized {x0,x1,z0,z1} for that kind
//   RS.growBounds(bounds, 'bedroom', { sides })        -> same room grown to its minimum (door positions kept) + a note
//   RS.planFloor({ rooms:[{id:'a',kind:'bedroom'}, ...] })  -> rooms along a corridor, no overlaps, matching doors on both sides
//   RS.assessLayout(rooms)                             -> overlaps, coincident walls, rooms nobody can reach, tiny doors
//
// Units: metres. Bounds are wall CENTRELINES, as everywhere in dress.js.

// min = [shortest side, longest side] a room of this kind may have. ideal = [width (x), depth (z)] when you have no better idea.
// small: true = this kind is meant to be tight (it may use the small minimums below). corridor: true = long and narrow is the point.
const S = (min, ideal, o = {}) => ({ min, ideal, ...o });
export const SIZES = {
  // ---- homes
  livingroom: S([3.8, 4.6], [4.6, 6.0], { alias: ['living room', 'lounge', 'sitting room', 'parlour', 'parlor', 'den', 'house', 'family room', 'front room'] }),
  bedroom: S([3.4, 4.0], [4.0, 4.6], { alias: ['motel', 'guestroom', 'guest room', 'hotel room', 'motel room', 'bunk room', 'dorm'] }),
  nursery: S([3.2, 3.6], [3.6, 4.0], { alias: ['kids room', 'childs room', 'playroom'] }),
  kitchen: S([3.0, 3.8], [3.6, 4.6]),
  dining: S([3.4, 4.0], [4.0, 5.0], { alias: ['dining room'] }),
  cabin: S([4.0, 5.0], [4.5, 6.0], { alias: ['hut', 'shack', 'cottage'] }),
  attic: S([4.0, 6.0], [4.5, 8.0], { longOk: true, alias: ['loft'] }),
  basement: S([4.5, 6.0], [5.0, 8.0], { longOk: true, alias: ['cellar'] }),
  garage: S([3.2, 5.5], [3.8, 6.0]),
  // ---- public / work
  lobby: S([4.8, 6.0], [6.5, 9.0], { alias: ['reception', 'foyer', 'entrance hall', 'waiting room', 'front desk', 'entrance'] }),
  office: S([3.2, 3.8], [4.0, 5.0], { alias: ['study', 'manager office', 'back office'] }),
  openoffice: S([6.0, 8.0], [7.0, 10.0], { alias: ['open office', 'cubicles', 'call centre', 'call center', 'bullpen'] }),
  classroom: S([6.0, 7.5], [7.0, 9.0], { alias: ['school', 'lecture hall', 'detention'] }),
  diner: S([6.0, 8.0], [7.0, 10.0], { alias: ['cafe', 'restaurant', 'canteen', 'cafeteria', 'shop', 'store', 'gas station', 'convenience store'] }),
  library: S([6.0, 8.0], [7.0, 10.0]),
  church: S([7.0, 12.0], [8.0, 14.0], { longOk: true, alias: ['chapel', 'sanctuary'] }),
  crypt: S([4.5, 6.0], [5.0, 7.5], { alias: ['tomb', 'catacomb'] }),
  barn: S([8.0, 12.0], [10.0, 16.0], { alias: ['stable'] }),
  factory: S([8.0, 12.0], [10.0, 16.0], { alias: ['warehouse', 'workshop', 'plant'] }),
  // ---- care
  ward: S([5.0, 7.0], [6.0, 9.0], { alias: ['hospital', 'asylum', 'clinic', 'infirmary', 'sanatorium', 'dentist', 'surgery'] }),
  patientroom: S([3.4, 4.2], [3.8, 4.8], { alias: ['patient room', 'exam room', 'consulting room', 'therapy room', 'doctors office'] }),
  morgue: S([5.0, 6.5], [6.0, 8.0], { alias: ['autopsy', 'mortuary'] }),
  // ---- circulation
  hallway: S([1.5, 4.5], [2.0, 10.0], { corridor: true, maxShort: 3.2, alias: ['corridor', 'passage', 'passageway', 'hall', 'landing', 'walkway'] }),
  // ---- MEANT to be small (still not tiny: the camera needs a cutaway wall or a doorway to see in)
  bathroom: S([2.0, 2.6], [2.4, 3.0], { small: true, alias: ['restroom', 'washroom', 'bath', 'shower room', 'ensuite'] }),
  toilet: S([1.1, 1.8], [1.4, 2.0], { small: true, alias: ['wc', 'stall', 'lavatory', 'toilet stall', 'powder room'] }),
  closet: S([0.9, 1.4], [1.2, 2.0], { small: true, alias: ['cupboard', 'pantry', 'coat closet', 'walk in closet', 'broom closet', 'under the stairs'] }),
  utility: S([1.8, 2.4], [2.2, 3.0], { small: true, alias: ['laundry', 'boiler room', 'supply closet', 'storage', 'storeroom', 'store room', 'janitor closet', 'server room', 'projection booth'] }),
  stairwell: S([2.2, 3.2], [2.6, 4.0], { small: true, alias: ['stairs', 'staircase', 'stair landing', 'fire stairs'] }),
  elevator: S([1.5, 1.5], [1.8, 2.1], { small: true, alias: ['lift'] }),
  booth: S([0.9, 0.9], [1.0, 1.0], { small: true, alias: ['phone booth', 'confessional', 'kiosk', 'ticket booth', 'guard booth', 'guard post'] }),
  cell: S([2.0, 2.8], [2.4, 3.2], { small: true, alias: ['padded cell', 'jail cell', 'holding cell', 'panic room', 'cage', 'isolation room', 'interrogation room'] }),
  crawlspace: S([1.1, 3.0], [1.3, 5.0], { small: true, longOk: true, alias: ['vent', 'duct', 'tunnel', 'crawl space', 'air shaft', 'dumbwaiter'] }),
};
/** a kind we know nothing about gets this (a normal-sized room: never small by accident) */
export const GENERIC = S([3.0, 3.4], [3.8, 4.6]);

/** theme name (scenekit.THEMES) -> size kind */
export const THEME_KIND = { hospital: 'ward', asylum: 'ward', school: 'classroom', house: 'livingroom', motel: 'bedroom', bedroom: 'bedroom', nursery: 'nursery', attic: 'attic', basement: 'basement', crypt: 'crypt', church: 'church', office: 'office', diner: 'diner', bathroom: 'bathroom', kitchen: 'kitchen', morgue: 'morgue', library: 'library', barn: 'barn', factory: 'factory', cabin: 'cabin', hallway: 'hallway', closet: 'closet', lobby: 'lobby' };

/** What counts as a real story reason to go below the minimum. Anything else is "I did not want to build a bigger room". */
export const SMALL_REASONS = [
  'claustrophobia: the character is trapped / hiding in a tight space and the squeeze IS the scare (closet, vent, lift, coffin-sized cell)',
  'the place is small in real life (bathroom, toilet stall, phone booth, lift, confessional, padded cell, panic room, crawlspace)',
  'the narration says so ("a tiny room", "a cupboard", "barely fit")',
];
const BAD_REASON = /^(small|tiny|cosy|cozy|compact|space|fit|camera|easier|simple|quick|save|performance|lazy|todo|n\/a|none|because)\b/i;
const BAD_ANYWHERE = /\b(easier|simpler|faster|quicker|save time|saves time|less work|lazy|performance|camera|framing|fit the|to fit|placeholder|for now|todo)\b/i;   // reasons about the BUILDER, not the story
export const goodReason = (r) => typeof r === 'string' && r.trim().length >= 15 && r.trim().split(/\s+/).length >= 3 && !BAD_REASON.test(r.trim()) && !BAD_ANYWHERE.test(r);

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
const ALIAS = (() => { const m = {}; for (const [k, v] of Object.entries(SIZES)) { m[norm(k)] = k; for (const a of v.alias || []) m[norm(a)] = k; } for (const [t, k] of Object.entries(THEME_KIND)) m[norm(t)] = m[norm(t)] || k; return m; })();
/** 'Living Room' | 'hospital' | 'phone booth' -> 'livingroom' | 'ward' | 'booth'  (null if unknown) */
export const resolveKind = (name) => ALIAS[norm(name)] || null;
export const isSmallKind = (name) => !!SIZES[resolveKind(name)]?.small;
const spec = (name) => SIZES[resolveKind(name)] || GENERIC;

const r1 = (v) => Math.round(v * 10) / 10;
const dims = (b) => { const w = b.x1 - b.x0, d = b.z1 - b.z0; return { w, d, short: Math.min(w, d), long: Math.max(w, d), area: w * d }; };
/** the smallest a room of this kind may be, given the reason (if any) */
export function limitsFor(kind, { small = null } = {}) {
  const key = resolveKind(kind), sp = spec(kind);
  if (sp.small) return { min: sp.min, why: 'kind is small by nature', key };
  if (goodReason(small)) return { min: [Math.max(1.8, r1(sp.min[0] * 0.65)), r1(sp.min[1] * 0.65)], why: 'story reason: ' + small.trim(), key, reduced: true };
  return { min: sp.min, why: null, key };
}

/** Check one room. kind = a SIZES key, an alias or a theme name. Returns {ok, issues:[{level:'fail'|'warn', msg}], ...numbers}. */
export function assessRoom(kind, b, { small = null, name = '' } = {}) {
  const key = resolveKind(kind), sp = spec(kind), L = limitsFor(kind, { small }), { w, d, short, long, area } = dims(b), issues = [], tag = (name ? name + ' ' : '') + `(${kind}) ${r1(w)} x ${r1(d)} m`;
  const F = (msg) => issues.push({ level: 'fail', msg: `${tag}: ${msg}` }), Wn = (msg) => issues.push({ level: 'warn', msg: `${tag}: ${msg}` });
  if (!key) Wn(`unknown room kind "${kind}", checked as a normal room (min ${GENERIC.min.join(' x ')}). Use one of: ${Object.keys(SIZES).join(', ')}`);
  if (short < 0.9) F('under 0.9 m on one side: nobody can stand in it. Never allowed.');
  if (short < L.min[0] - 0.01 || long < L.min[1] - 0.01) {
    if (small && !sp.small && !goodReason(small)) F(`too small, and "small" needs a real story reason (got "${small}"). Minimum is ${sp.min[0]} x ${sp.min[1]} m: make it bigger.`);
    else F(`too small: minimum for a ${key || 'room'} is ${L.min[0]} x ${L.min[1]} m. Make it bigger${sp.small ? '' : ", or, ONLY if the story needs it tight, pass small: '<why the story needs it small>'"}.`);
  } else if (!sp.small && (short < sp.min[0] - 0.01 || long < sp.min[1] - 0.01)) {
    Wn(`smaller than a normal ${key}: allowed only because: ${L.why}. Use a cutaway wall (sides:{x:{skip:true}}) so the camera can see in.`);
  }
  if (!sp.corridor && !sp.longOk && long / short > 2.0 && !sp.small) Wn(`very stretched (${r1(long / short)}:1). Rooms read better near 1.2:1 to 1.7:1; use a hallway kind if it is a passage.`);
  if (sp.corridor) { if (short > (sp.maxShort || 3.2)) Wn(`a ${r1(short)} m wide "corridor" is a hall: use kind 'lobby' or narrow it to ${sp.ideal[0]} m.`); if (long < short * 2.5) Wn('a corridor should be at least 2.5x longer than it is wide.'); }
  if (area > sp.ideal[0] * sp.ideal[1] * 2.6 && !sp.longOk) Wn(`very large for a ${key || 'room'} (${r1(area)} m2 vs ~${r1(sp.ideal[0] * sp.ideal[1])} ideal): it will look empty unless you dress it heavily.`);
  return { ok: !issues.some((i) => i.level === 'fail'), issues, key, w, d, short, long, area, min: L.min, ideal: sp.ideal, smallOk: !!sp.small || !!L.reduced };
}

// Opening positions `at` are measured along each wall from its START: n: from x0 going +x   s: from x1 going -x   w: from z1 going -z   e: from z0 going +z.
/** Grow a too-small room to its minimum, around its centre, keeping every door where it is in the world. -> {bounds, sides, grown, note} */
export function growBounds(b, kind, { small = null, sides = {}, name = '' } = {}) {
  const L = limitsFor(kind, { small }), { w, d, short, long } = dims(b), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
  if (short >= L.min[0] - 0.01 && long >= L.min[1] - 0.01) return { bounds: { ...b }, sides, grown: false, note: '' };
  const ns = Math.max(short, L.min[0]), nl = Math.max(long, L.min[1]); let nw, nd;
  if (w >= d) { nw = nl; nd = ns; } else { nw = ns; nd = nl; }
  const nb = { ...b, x0: r1(cx - nw / 2), x1: r1(cx + nw / 2), z0: r1(cz - nd / 2), z1: r1(cz + nd / 2) };
  const sh = { n: b.x0 - nb.x0, s: nb.x1 - b.x1, w: nb.z1 - b.z1, e: b.z0 - nb.z0 };   // how far each wall's start moved, along the wall's own direction
  const ns2 = {}; for (const k of ['n', 's', 'w', 'e']) if (sides[k]) ns2[k] = { ...sides[k], ...(sides[k].openings ? { openings: sides[k].openings.map((o) => ({ ...o, at: o.at + sh[k] })) } : {}) };
  return { bounds: nb, sides: ns2, grown: true, note: `${name ? name + ': ' : ''}${r1(w)} x ${r1(d)} m was too small for a ${resolveKind(kind) || 'room'}: grown to ${r1(nb.x1 - nb.x0)} x ${r1(nb.z1 - nb.z0)} m (minimum ${L.min[0]} x ${L.min[1]}). If this room really must be tight, give it a story reason: small: '...'.` };
}

const rnd = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** A good size for this kind, varied a little by seed so rooms are not clones. {x0,z0} = the north-west corner. flip swaps width and depth. */
export function suggestBounds(kind, { x0 = 0, z0 = 0, seed = 1, scale = 1, flip = false } = {}) {
  const sp = spec(kind); let [w, d] = sp.ideal; const vary = 0.92 + rnd(seed) * 0.2; w = r1(Math.max(sp.min[0], w * vary * scale)); d = r1(Math.max(sp.min[1], d * (0.92 + rnd(seed + 5) * 0.2) * scale)); if (!sp.corridor && sp.ideal[0] <= sp.ideal[1] && w > d) [w, d] = [d, w];
  if (flip) [w, d] = [d, w];
  return { x0, x1: r1(x0 + w), z0, z1: r1(z0 + d) };
}

// ------------------------------------------------------------------------------------------------ whole-floor checks
const TOL = 0.05;
/** rooms: [{id, kind, bounds:{x0,x1,z0,z1}, sides, small, t}]  -> {ok, issues:[{level,msg}], links:[[idA, idB]]}. Checks every room's size too. */
export function assessLayout(rooms, { t = 0.16, sizes = true } = {}) {   // sizes:false = skip the per-room size checks (D.room already reports them)
  const issues = [], links = [];
  if (sizes) for (const r of rooms) issues.push(...assessRoom(r.kind, r.bounds, { small: r.small, name: r.id }).issues);
  const doorAt = (r, side, o) => { const b = r.bounds; return side === 'n' ? { x: b.x0 + o.at, z: b.z0 } : side === 's' ? { x: b.x1 - o.at, z: b.z1 } : side === 'w' ? { x: b.x0, z: b.z1 - o.at } : { x: b.x1, z: b.z0 + o.at }; };
  const doors = rooms.map((r) => ['n', 's', 'w', 'e'].flatMap((k) => (r.sides?.[k]?.openings || []).filter((o) => !(o.y > 0.05) && !r.sides[k].skip).map((o) => ({ side: k, o, p: doorAt(r, k, o) }))));
  rooms.forEach((r, i) => doors[i].forEach(({ o }) => { if (o.w < 0.8) issues.push({ level: 'fail', msg: `${r.id}: a doorway ${o.w} m wide is too narrow (min 0.8, use 0.95).` }); }));
  const touching = new Map();   // room index -> set of sides that have a neighbour
  for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) {
    const A = rooms[i].bounds, B = rooms[j].bounds, ox = Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0), oz = Math.min(A.z1, B.z1) - Math.max(A.z0, B.z0), tt = rooms[i].t || t;
    if (ox > 0.2 && oz > 0.2) { issues.push({ level: 'fail', msg: `${rooms[i].id} and ${rooms[j].id} overlap by ${r1(ox)} x ${r1(oz)} m. Move one, or leave a gap of ${tt} m between rooms.` }); continue; }
    const gapX = Math.max(A.x0 - B.x1, B.x0 - A.x1), gapZ = Math.max(A.z0 - B.z1, B.z0 - A.z1);   // >0 apart, <0 overlapping
    const sideBy = (ga, gb, a, b, axis) => { /* ga: gap along the axis; a,b rooms. returns [sideOfI, sideOfJ] */ const first = axis === 'x' ? A.x1 <= B.x0 + TOL : A.z1 <= B.z0 + TOL; return axis === 'x' ? (first ? ['e', 'w'] : ['w', 'e']) : (first ? ['s', 'n'] : ['n', 's']); };
    let sides = null, lo, hi, axis;
    if (gapX > -TOL && gapX < tt * 2.5 && oz >= 0.9) { sides = sideBy(gapX, 0, A, B, 'x'); lo = Math.max(A.z0, B.z0); hi = Math.min(A.z1, B.z1); axis = 'z'; if (Math.abs(gapX) < TOL) issues.push({ level: 'warn', msg: `${rooms[i].id} and ${rooms[j].id} share one wall plane: both walls are drawn there and flicker. Leave a ${tt} m gap between rooms.` }); }
    else if (gapZ > -TOL && gapZ < tt * 2.5 && ox >= 0.9) { sides = sideBy(gapZ, 0, A, B, 'z'); lo = Math.max(A.x0, B.x0); hi = Math.min(A.x1, B.x1); axis = 'x'; if (Math.abs(gapZ) < TOL) issues.push({ level: 'warn', msg: `${rooms[i].id} and ${rooms[j].id} share one wall plane: both walls are drawn there and flicker. Leave a ${tt} m gap between rooms.` }); }
    if (!sides) continue;
    (touching.get(i) || touching.set(i, new Set()).get(i)).add(sides[0]); (touching.get(j) || touching.set(j, new Set()).get(j)).add(sides[1]);
    const inSpan = (p) => (axis === 'z' ? p.z : p.x) > lo - 0.05 && (axis === 'z' ? p.z : p.x) < hi + 0.05;
    if (doors[i].some((d) => d.side === sides[0] && inSpan(d.p)) && doors[j].some((d) => d.side === sides[1] && inSpan(d.p))) links.push([rooms[i].id, rooms[j].id]);
  }
  // reachability: start from every room that has a door on an outside wall (no neighbour there); else from the first room
  const entry = rooms.map((_, i) => i).filter((i) => doors[i].some((d) => !(touching.get(i)?.has(d.side))));
  const seen = new Set(entry.length ? entry.map((i) => rooms[i].id) : [rooms[0]?.id]); let grew = true;
  while (grew) { grew = false; for (const [a, b] of links) { if (seen.has(a) !== seen.has(b)) { seen.add(a); seen.add(b); grew = true; } } }
  for (const r of rooms) if (!seen.has(r.id)) issues.push({ level: 'warn', msg: `${r.id} cannot be reached: no door lines up with a neighbour's door (a door on a shared wall needs a matching opening in BOTH walls).` });
  return { ok: !issues.some((i) => i.level === 'fail'), issues, links };
}

// ------------------------------------------------------------------------------------------------ floor planner: rooms along a corridor
/** Lay rooms out either side of a straight corridor (west to east), nothing overlapping, a door from every room into the corridor.
 *   planFloor({ rooms:[{id, kind, w?, d?, side?:'n'|'s', end?:'e'|'w', small?, h?}], origin:[x,z], corridor:{kind?, width?, h?}, seed, t })
 *   w = size ALONG the corridor, d = depth away from it (both optional: the kind's ideal size is used, then raised to the minimum).
 *   end:'e' | 'w' puts that room at the end of the corridor (a lobby, an exit, a stair), centred on it.
 *  -> { rooms:[{id, kind, bounds:{x0,x1,z0,z1,h}, sides:{n,s,w,e:{openings:[{at,w,h}]}}, small}], doors:[{from, to, p:[x,0,z], ry, w, t}], bounds }
 *  Feed each room to scenekit.themedRoom({theme, ...room.bounds, sides: room.sides, kind: room.kind, small: room.small}); place doors with dress.door({p, ry, w, t}). */
export function planFloor({ rooms, origin = [0, 0], corridor = {}, seed = 1, t = 0.16, doorW = 0.95 }) {
  const [ox, oz] = origin, ckind = corridor.kind || 'hallway', csp = spec(ckind), cw = corridor.width || csp.ideal[0], H = (r) => r.h || corridor.h || 2.6;
  const notes = [];
  const fit = (r, i) => { const sp = spec(r.kind), L = limitsFor(r.kind, { small: r.small }); let w = r.w ?? r1(sp.ideal[0] * (0.94 + rnd(seed + i * 3) * 0.14)), d = r.d ?? r1(sp.ideal[1] * (0.94 + rnd(seed + i * 7 + 1) * 0.14)); if (r.w == null && r.d == null && !sp.corridor && sp.ideal[0] <= sp.ideal[1]) [w, d] = [d, w];   // along-corridor side is the longer one by default: reads as a wide front
    const w0 = w, d0 = d, s = Math.max(Math.min(w, d), L.min[0]), l = Math.max(Math.max(w, d), L.min[1]); if (w >= d) { w = l; d = s; } else { w = s; d = l; }
    if ((r.w != null || r.d != null) && (r1(w) > r1(w0) + 0.05 || r1(d) > r1(d0) + 0.05)) notes.push(`${r.id} (${r.kind}): asked for ${r1(w0)} x ${r1(d0)} m, below the ${L.min[0]} x ${L.min[1]} m minimum: made ${r1(w)} x ${r1(d)} m. Give it small: '<story reason>' only if the story needs it tight.`);
    return { w: r1(w), d: r1(d) }; };
  const list = rooms.map((r, i) => ({ ...r, ...fit(r, i) })), ends = list.filter((r) => r.end), side = list.filter((r) => !r.end);
  const run = { n: 0, s: 0 }, placed = [];
  for (const r of side) { const k = r.side || (run.n <= run.s ? 'n' : 's'); r.k = k; r.u = run[k]; run[k] += r.w + t; }
  const len = Math.max(run.n, run.s, 3 * cw, 6) - (run.n || run.s ? t : 0), C = { x0: ox, x1: r1(ox + len), z0: oz, z1: r1(oz + cw) };
  const cs = { n: { openings: [] }, s: { openings: [] }, w: { openings: [] }, e: { openings: [] } }, doors = [], out = [];
  const dpos = (w) => (w >= doorW + 0.8 ? Math.min(Math.max(w * 0.3, doorW / 2 + 0.4), w - doorW / 2 - 0.4) : w / 2), dw = (w) => Math.min(doorW, Math.max(0.7, w - 0.3));
  for (const r of side) {
    const x0 = r1(ox + r.u), x1 = r1(x0 + r.w), north = r.k === 'n', z1 = north ? r1(oz - t) : null, b = north ? { x0, x1, z0: r1(z1 - r.d), z1 } : { x0, x1, z0: r1(oz + cw + t), z1: r1(oz + cw + t + r.d) };
    const dx = x0 + dpos(r.w), w = dw(r.w), rs = north ? { s: { openings: [{ at: r1(x1 - dx), w, h: 2.05 }] } } : { n: { openings: [{ at: r1(dx - x0), w, h: 2.05 }] } };
    (north ? cs.n : cs.s).openings.push({ at: r1(north ? dx - C.x0 : C.x1 - dx), w, h: 2.05 });
    doors.push({ from: r.id, to: 'corridor', p: [r1(dx), 0, r1(north ? oz - t / 2 : oz + cw + t / 2)], ry: 0, w, t: r1(t * 2) });
    out.push({ id: r.id, kind: r.kind, bounds: { ...b, h: H(r) }, sides: rs, small: r.small });
  }
  for (const r of ends.slice(0, 2)) {
    const east = r.end !== 'w', zc = oz + cw / 2, z0 = r1(zc - r.d / 2), z1 = r1(zc + r.d / 2), x0 = east ? r1(C.x1 + t) : r1(C.x0 - t - r.w), x1 = r1(x0 + r.w), w = dw(Math.min(r.d, cw + 1));
    if (east) { cs.e.openings.push({ at: r1(zc - C.z0), w, h: 2.05 }); } else { cs.w.openings.push({ at: r1(C.z1 - zc), w, h: 2.05 }); }
    out.push({ id: r.id, kind: r.kind, bounds: { x0, x1, z0, z1, h: H(r) }, sides: east ? { w: { openings: [{ at: r1(z1 - zc), w, h: 2.05 }] } } : { e: { openings: [{ at: r1(zc - z0), w, h: 2.05 }] } }, small: r.small });
    doors.push({ from: r.id, to: 'corridor', p: [r1(east ? C.x1 + t / 2 : C.x0 - t / 2), 0, r1(zc)], ry: Math.PI / 2, w, t: r1(t * 2) });
  }
  out.unshift({ id: 'corridor', kind: ckind, bounds: { ...C, h: H(corridor) }, sides: cs, small: null });
  const all = out.map((o) => o.bounds), bounds = { x0: Math.min(...all.map((b) => b.x0)), x1: Math.max(...all.map((b) => b.x1)), z0: Math.min(...all.map((b) => b.z0)), z1: Math.max(...all.map((b) => b.z1)) };
  return { rooms: out, doors, bounds, notes };
}

/** Plain-text table of every kind and its minimum, for docs and error messages. */
export const describeSizes = () => Object.entries(SIZES).map(([k, v]) => `${k.padEnd(12)} min ${v.min.join(' x ').padEnd(9)} ideal ${v.ideal.join(' x ').padEnd(10)} ${v.small ? 'small by nature' : v.corridor ? 'corridor' : ''}`).join('\n');
