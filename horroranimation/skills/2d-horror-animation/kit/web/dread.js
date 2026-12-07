// DREADRULES 3D (v0.14): the in-world rule objects (rigs) + camera/threat helpers used by dreadset.js and dreadstory.js.
//   const tv = ruleObject('tv', { p:[x,y,z], ry, w:0.9, id:'obj_tv' });   tv.userData.setState({ text, typed, dmg, corrupt, fear, f, ... })   (see dreadpaint.js)
// Rule objects are lit screens or paper with real housings (brackets, knobs, clips, trays). They are NEVER floating text. Damage persists (dreadpaint.js).
import { THREE, scene, grp, noNd, rig, toon } from './engine.js';
import * as D from './dress.js';
import { clamp, lerp, rr } from './dreadcore.js';
import { paint, SIZES } from './dreadpaint.js';
const { C, box, cyl, plane } = D;

export const OBJECT_KINDS = Object.keys(SIZES);
/** local offset v=[x,y,z] of a group at p rotated ry about Y -> world [x,y,z] */
export const toWorld = (p, ry, v) => [p[0] + v[0] * Math.cos(ry) + v[2] * Math.sin(ry), p[1] + v[1], p[2] - v[0] * Math.sin(ry) + v[2] * Math.cos(ry)];

/** build one rule object. p = where it stands/hangs (wall objects: centre of the screen/face; floor/desk objects: base), ry = turn about Y (0 faces +z). */
export function ruleObject(kind, { p = [0, 0, 0], ry = 0, w = null, id = null, seed = 1, power = 1 } = {}) {
  const [W, H] = SIZES[kind], g = grp(p[0], p[1], p[2], scene, 'ruleobj'); g.rotation.y = ry;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, fog: false }), face = (sw, y, z, parent = g) => noNd(plane(sw, sw * H / W, mat, 0, y, z, parent));
  const dark = C('#1c1c20'), body = C('#26262a'), metal = C('#6a6e72'), knob = C('#111');
  let screen, lightPos = null, lightCol = '#9fd0ff', lightI = 1.1, lightDist = 6, hang = null, paper = false;
  if (kind === 'tv') { // wall-mounted school TV: bracket arm + plate, deep CRT body, bezel, knobs, power LED
    const sw = w ?? 0.82, sh = sw * H / W;
    box(sw * 1.2, sh * 1.22, 0.46, body, 0, 0, -0.27, g, 1); box(sw * 1.12, sh * 1.14, 0.05, dark, 0, 0, -0.02, g, 1, false); box(0.1, 0.1, 0.16, metal, 0, -sh * 0.2, -0.58, g, 1, false); box(0.44, 0.34, 0.03, metal, 0, -sh * 0.2, -0.67, g, 1, false);
    for (const x of [0.12, 0.2]) cyl(0.018, 0.018, 0.03, knob, -sw * 0.38 + x, -sh * 0.5 - 0.04, 0.0, g, 8, false).rotation.x = Math.PI / 2;
    const led = box(0.02, 0.02, 0.01, new THREE.MeshBasicMaterial({ color: '#ff2a1a' }), sw * 0.5, -sh * 0.5 - 0.04, 0.01, g, 1, false); noNd(led);
    screen = face(sw, 0, 0.012); lightPos = toWorld(p, ry, [0, 0, 0.9]); lightCol = '#a8d4ff'; lightI = 1.6; lightDist = 8;
  } else if (kind === 'monitor') { // desk CRT monitor: boxy body, stand, base, vents
    const sw = w ?? 0.44, sh = sw * H / W;
    box(sw * 1.28, sh * 1.3, 0.42, C('#b8b4a4'), 0, 0.2 + sh * 0.65, -0.2, g, 1); box(sw * 1.14, sh * 1.16, 0.03, C('#8a8678'), 0, 0.2 + sh * 0.65, 0.005, g, 1, false); cyl(0.06, 0.09, 0.16, C('#9a9688'), 0, 0.1, -0.15, g, 10); box(0.3, 0.035, 0.26, C('#9a9688'), 0, 0.02, -0.12, g, 1);
    for (let i = 0; i < 6; i++) box(sw * 0.7, 0.008, 0.01, dark, 0, 0.2 + sh * 1.2 - i * 0.012, -0.41, g, 1, false);
    box(0.02, 0.012, 0.01, new THREE.MeshBasicMaterial({ color: '#50ff90' }), sw * 0.52, 0.2 + sh * 0.1, 0.012, g, 1, false);
    screen = face(sw, 0.2 + sh * 0.65, 0.022); lightPos = toWorld(p, ry, [0, 0.5, 0.7]); lightCol = '#a0ffc8'; lightI = 0.9; lightDist = 4;
  } else if (kind === 'clipboard') { // board + steel clip, hanging from a nail (wall) or leaning
    const sw = w ?? 0.34, sh = sw * H / W; box(sw * 1.08, sh * 1.04, 0.014, C('#5a4028'), 0, 0, 0, g, 1, false); box(sw * 0.42, 0.04, 0.03, metal, 0, sh * 0.5, 0.012, g, 1, false); cyl(0.012, 0.012, 0.05, metal, 0, sh * 0.54, 0.01, g, 8, false);
    screen = face(sw, 0, 0.011); paper = true;
  } else if (kind === 'chalkboard') {
    const sw = w ?? 2.2, sh = sw * H / W, wd = C('#4a3220'); box(sw + 0.16, 0.08, 0.06, wd, 0, sh / 2 + 0.04, 0.01, g, 1, false); box(sw + 0.16, 0.08, 0.06, wd, 0, -sh / 2 - 0.04, 0.01, g, 1, false); for (const s of [-1, 1]) box(0.08, sh + 0.16, 0.06, wd, s * (sw / 2 + 0.04), 0, 0.01, g, 1, false);
    box(sw, sh, 0.02, C('#18201c'), 0, 0, -0.005, g, 1, false); box(sw * 0.9, 0.03, 0.09, wd, 0, -sh / 2 - 0.1, 0.05, g, 1, false); for (const x of [-0.3, -0.2, 0.5]) box(0.07, 0.012, 0.012, C('#e8e8e0'), x * sw / 2, -sh / 2 - 0.075, 0.08, g, 1, false);
    screen = face(sw, 0, 0.012); paper = true;
  } else if (kind === 'printer') { // office laser printer; the page sticks up out of the output slot and prints line by line
    const sw = w ?? 0.34, sh = sw * H / W; box(0.62, 0.3, 0.46, C('#c8c6bc'), 0, 0.15, 0, g, 1); box(0.6, 0.04, 0.44, C('#aaa89c'), 0, 0.32, 0, g, 1, false); box(0.34, 0.012, 0.1, dark, 0, 0.345, -0.1, g, 1, false); box(0.14, 0.05, 0.01, dark, 0.2, 0.2, 0.231, g, 1, false);
    box(0.012, 0.012, 0.01, new THREE.MeshBasicMaterial({ color: '#40ff70' }), 0.26, 0.23, 0.232, g, 1, false);
    const pg = grp(0, 0.34, -0.1, g); pg.rotation.x = -0.2; screen = face(sw, sh / 2 + 0.01, 0, pg); paper = true;
  } else if (kind === 'mirror') {
    const sw = w ?? 0.62, sh = sw * H / W, fm = C('#9a9a94'); for (const s of [-1, 1]) { box(0.05, sh + 0.1, 0.05, fm, s * (sw / 2 + 0.025), 0, 0, g, 1, false); box(sw + 0.1, 0.05, 0.05, fm, 0, s * (sh / 2 + 0.025), 0, g, 1, false); }
    screen = face(sw, 0, 0.01); paper = true;
  } else if (kind === 'intercom') { // wall speaker box: grille, vibrating, with a red LED strip across the top
    const sw = w ?? 0.34, sh = sw * H / W; box(sw * 1.1, 0.46, 0.1, C('#a8a89c'), 0, -0.14, 0, g, 1); const gr = C('#18181a'); box(sw * 0.9, 0.3, 0.02, gr, 0, -0.2, 0.052, g, 1, false);
    for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) box(0.012, 0.012, 0.004, C('#050505'), (c - 4) * 0.032, -0.2 + (r - 3) * 0.036, 0.064, g, 1, false);
    screen = face(sw, 0.16, 0.06); lightPos = null; g.userData.grille = true;
  } else if (kind === 'doornote') { // an actual door with a note taped at eye level
    const door = D.door({ p, ry, w: 1.0, h: 2.1, color: '#3c2a22', kind: 'plain', hinge: 'R', open: 0, side: 1 }); scene.remove(g);
    const sw = w ?? 0.26; screen = noNd(plane(sw, sw * H / W, mat, 0, 1.45, 0.07, door)); paper = true; hang = door;
  }
  const root = hang || g; screen.userData.noNd = true;
  const lightId = id && lightPos ? id : null; if (lightId) rig.add(lightId, { pos: lightPos, color: lightCol, dist: lightDist, i: lightI, glow: [screen] });
  let key = ''; const U = root.userData; Object.assign(U, { kind, cv, cx, tex, screen, W, H, seed, lightId, paper });
  U.setState = (st) => {
    const s = { seed, ...st }, k = [s.text, Math.round((s.typed ?? 1) * 40), Math.round((s.dmg ?? 0) * 24), Math.round((s.corrupt ?? 0) * 16), s.glitch, s.off, s.face, s.reflections, (kind === 'tv' || kind === 'monitor' || kind === 'intercom') ? s.f >> 1 : (s.f >> 3), s.rules?.length, Math.round((s.fear ?? 1))].join('|');
    if (k !== key) { key = k; paint(kind, cx, W, H, s); tex.needsUpdate = true; }
    const dm = s.dmg ?? 0, tilt = (kind === 'tv' || kind === 'clipboard') ? dm * 0.07 * (rr(3, seed) > 0.5 ? 1 : -1) : 0; root.rotation.z = tilt;            // a damaged object hangs a little crooked
    if (U.grille) root.position.x = p[0] + Math.sin(s.f * 2.3) * 0.002 * (s.fear ?? 1) * (s.off ? 0 : 1);
    const lv = s.power ?? 1; screen.material.color.setScalar(U.paper ? 0.55 + 0.45 * lv : lv);
  };
  return root;
}

// ------------------------------------------------------------------ camera helpers (all pure)
const lp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const ease = (t) => t * t * (3 - 2 * t);
/** blend two camera anchors {pos, look, fov, roll} */
export const camBlend = (A, B, t) => ({ pos: lp3(A.pos, B.pos, t), look: lp3(A.look, B.look, t), fov: lerp(A.fov, B.fov ?? A.fov, t), roll: lerp(A.roll || 0, (B.roll ?? A.roll) || 0, t) });
/** handheld drift that grows with fear: dx/dy/dz of a few cm, plus a slow breathing roll */
export const drift = (c, f, amt = 0.004, seed = 1) => { c.pos = [c.pos[0] + amt * Math.sin(f * 0.031 + seed) + amt * 0.5 * Math.sin(f * 0.13 + seed * 2), c.pos[1] + amt * 0.7 * Math.sin(f * 0.043 + 1 + seed), c.pos[2] + amt * Math.cos(f * 0.027 + seed)]; c.roll = (c.roll || 0) + amt * 18 * Math.sin(f * 0.021 + seed); return c; };
/** where the threat stands for a fear level: index into the set's path (far to near). It only ever gets closer (never walks: it is placed per shot). */
export const threatIndex = (fear, n) => clamp(Math.floor(((fear - 5.5) / 4.5) * (n - 1) + 0.5), 0, n - 1);
