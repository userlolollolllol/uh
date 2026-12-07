// Runtime rule objects.
// Built-ins still get proper housings; unknown kinds get a physical generic screen/paper housing.
// No floating text: every rule is painted onto a mesh inside the world.

import { THREE, scene, grp, noNd, rig } from './engine.js';
import * as D from './dress.js';
import { clamp, lerp, rr } from './dreadcore.js';
import { paint, SIZES } from './dreadpaint.js';

const { C, box, cyl, plane } = D;

export const OBJECT_KINDS = Object.keys(SIZES);

export const toWorld = (p, ry, v) => [
  p[0] + v[0] * Math.cos(ry) + v[2] * Math.sin(ry),
  p[1] + v[1],
  p[2] - v[0] * Math.sin(ry) + v[2] * Math.cos(ry),
];

const paperKinds = new Set(['clipboard', 'chalkboard', 'printer', 'mirror', 'doornote', 'paper', 'note', 'poster', 'board']);

function sizeFor(kind) {
  return SIZES[kind] || SIZES.screen;
}

function physicalKind(kind) {
  if (SIZES[kind]) return kind;
  if (/phone/i.test(kind)) return 'phone';
  if (/paper|note|poster|rule|card/i.test(kind)) return 'paper';
  if (/board|chalk/i.test(kind)) return 'board';
  if (/monitor|screen|tv|display|tablet/i.test(kind)) return 'screen';
  return 'screen';
}

export function ruleObject(kind, { p = [0, 0, 0], ry = 0, w = null, id = null, seed = 1, power = 1, def = null } = {}) {
  const actualKind = SIZES[kind] ? kind : physicalKind(kind);
  const [W, H] = sizeFor(actualKind);
  const g = grp(p[0], p[1], p[2], scene, 'ruleobj');
  g.rotation.y = ry;

  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const cx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const mat = new THREE.MeshBasicMaterial({ map: tex, fog: false });
  const face = (sw, y, z, parent = g) => noNd(plane(sw, sw * H / W, mat, 0, y, z, parent));

  const dark = C('#1c1c20'), body = C(def?.bodyColor || '#26262a'), metal = C('#6a6e72'), knob = C('#111');
  let screen, lightPos = null, lightCol = def?.glowColor || '#9fd0ff', lightI = def?.lightIntensity ?? 1.1, lightDist = def?.lightDistance ?? 6, hang = null, paper = false;

  if (actualKind === 'tv') {
    const sw = w ?? 0.82, sh = sw * H / W;
    box(sw * 1.2, sh * 1.22, 0.46, body, 0, 0, -0.27, g, 1);
    box(sw * 1.12, sh * 1.14, 0.05, dark, 0, 0, -0.02, g, 1, false);
    box(0.1, 0.1, 0.16, metal, 0, -sh * 0.2, -0.58, g, 1, false);
    box(0.44, 0.34, 0.03, metal, 0, -sh * 0.2, -0.67, g, 1, false);
    for (const x of [0.12, 0.2]) cyl(0.018, 0.018, 0.03, knob, -sw * 0.38 + x, -sh * 0.5 - 0.04, 0.0, g, 8, false).rotation.x = Math.PI / 2;
    screen = face(sw, 0, 0.012);
    lightPos = toWorld(p, ry, [0, 0, 0.9]);
    lightCol = def?.glowColor || '#a8d4ff';
    lightI = def?.lightIntensity ?? 1.6;
    lightDist = def?.lightDistance ?? 8;

  } else if (actualKind === 'monitor') {
    const sw = w ?? 0.44, sh = sw * H / W;
    box(sw * 1.28, sh * 1.3, 0.42, C('#b8b4a4'), 0, 0.2 + sh * 0.65, -0.2, g, 1);
    box(sw * 1.14, sh * 1.16, 0.03, C('#8a8678'), 0, 0.2 + sh * 0.65, 0.005, g, 1, false);
    cyl(0.06, 0.09, 0.16, C('#9a9688'), 0, 0.1, -0.15, g, 10);
    box(0.3, 0.035, 0.26, C('#9a9688'), 0, 0.02, -0.12, g, 1);
    screen = face(sw, 0.2 + sh * 0.65, 0.022);
    lightPos = toWorld(p, ry, [0, 0.5, 0.7]);
    lightCol = def?.glowColor || '#a0ffc8';
    lightI = def?.lightIntensity ?? 0.9;
    lightDist = def?.lightDistance ?? 4;

  } else if (actualKind === 'phone' || actualKind === 'tablet') {
    const sw = w ?? (actualKind === 'tablet' ? 0.34 : 0.17), sh = sw * H / W;
    box(sw * 1.14, sh * 1.07, 0.028, C(def?.bodyColor || '#0a0b0e'), 0, 0, -0.016, g, 1);
    box(sw * 1.14, 0.01, 0.03, C('#2a2c30'), 0, sh * 0.5, -0.016, g, 1, false);
    box(sw * 1.14, 0.01, 0.03, C('#2a2c30'), 0, -sh * 0.5, -0.016, g, 1, false);
    cyl(0.006, 0.006, 0.006, C('#050608'), 0, sh * 0.44, 0.003, g, 8, false);
    box(sw * 0.3, 0.006, 0.004, C('#3a3c42'), 0, -sh * 0.45, 0.003, g, 1, false);
    screen = face(sw, 0, 0.004);
    lightPos = toWorld(p, ry, [0, 0.15, 0.2]);
    lightCol = def?.glowColor || '#9fe4cf';
    lightI = def?.lightIntensity ?? 1.1;
    lightDist = def?.lightDistance ?? 2.6;

  } else if (actualKind === 'clipboard') {
    const sw = w ?? 0.34, sh = sw * H / W;
    box(sw * 1.08, sh * 1.04, 0.014, C('#5a4028'), 0, 0, 0, g, 1, false);
    box(sw * 0.42, 0.04, 0.03, metal, 0, sh * 0.5, 0.012, g, 1, false);
    cyl(0.012, 0.012, 0.05, metal, 0, sh * 0.54, 0.01, g, 8, false);
    screen = face(sw, 0, 0.011);
    paper = true;

  } else if (actualKind === 'chalkboard' || actualKind === 'board') {
    const sw = w ?? 1.8, sh = sw * H / W, wd = C('#4a3220');
    box(sw + 0.16, 0.08, 0.06, wd, 0, sh / 2 + 0.04, 0.01, g, 1, false);
    box(sw + 0.16, 0.08, 0.06, wd, 0, -sh / 2 - 0.04, 0.01, g, 1, false);
    for (const s of [-1, 1]) box(0.08, sh + 0.16, 0.06, wd, s * (sw / 2 + 0.04), 0, 0.01, g, 1, false);
    box(sw, sh, 0.02, C('#18201c'), 0, 0, -0.005, g, 1, false);
    screen = face(sw, 0, 0.012);
    paper = true;

  } else if (actualKind === 'printer') {
    const sw = w ?? 0.34, sh = sw * H / W;
    box(0.62, 0.3, 0.46, C('#c8c6bc'), 0, 0.15, 0, g, 1);
    box(0.6, 0.04, 0.44, C('#aaa89c'), 0, 0.32, 0, g, 1, false);
    const pg = grp(0, 0.34, -0.1, g);
    pg.rotation.x = -0.2;
    screen = face(sw, sh / 2 + 0.01, 0, pg);
    paper = true;

  } else if (actualKind === 'mirror') {
    const sw = w ?? 0.62, sh = sw * H / W, fm = C('#9a9a94');
    for (const s of [-1, 1]) {
      box(0.05, sh + 0.1, 0.05, fm, s * (sw / 2 + 0.025), 0, 0, g, 1, false);
      box(sw + 0.1, 0.05, 0.05, fm, 0, s * (sh / 2 + 0.025), 0, g, 1, false);
    }
    screen = face(sw, 0, 0.01);
    paper = true;

  } else if (actualKind === 'intercom') {
    const sw = w ?? 0.34, sh = sw * H / W;
    box(sw * 1.1, 0.46, 0.1, C('#a8a89c'), 0, -0.14, 0, g, 1);
    box(sw * 0.9, 0.3, 0.02, C('#18181a'), 0, -0.2, 0.052, g, 1, false);
    screen = face(sw, 0.16, 0.06);
    lightPos = null;
    g.userData.grille = true;

  } else if (actualKind === 'doornote') {
    const door = D.door({ p, ry, w: 1.0, h: 2.1, color: '#3c2a22', kind: 'plain', hinge: 'R', open: 0, side: 1 });
    scene.remove(g);
    const sw = w ?? 0.26;
    screen = noNd(plane(sw, sw * H / W, mat, 0, 1.45, 0.07, door));
    paper = true;
    hang = door;

  } else {
    const sw = w ?? 0.7, sh = sw * H / W;
    box(sw * 1.14, sh * 1.12, 0.06, C(def?.bodyColor || '#24252a'), 0, 0, -0.04, g, 1);
    box(sw * 1.04, sh * 1.04, 0.02, C('#0c0f12'), 0, 0, -0.005, g, 1, false);
    screen = face(sw, 0, 0.012);
    lightPos = toWorld(p, ry, [0, 0, 0.55]);
    lightCol = def?.glowColor || '#a8d4ff';
  }

  const root = hang || g;
  screen.userData.noNd = true;
  const lightId = id && lightPos ? id : null;
  if (lightId) rig.add(lightId, { pos: lightPos, color: lightCol, dist: lightDist, i: lightI, glow: [screen] });

  let key = '';
  const U = root.userData;
  Object.assign(U, { kind, actualKind, cv, cx, tex, screen, W, H, seed, lightId, paper, def });

  U.setState = (st) => {
    const s = { seed, ...st };
    const k = [
      s.text,
      Math.round((s.typed ?? 1) * 40),
      Math.round((s.dmg ?? 0) * 24),
      Math.round((s.corrupt ?? 0) * 16),
      s.glitch,
      s.off,
      s.face,
      s.reflections,
      paperKinds.has(actualKind) ? (s.f >> 3) : (s.f >> 1),
      s.rules?.length,
      Math.round((s.fear ?? 1)),
    ].join('|');

    if (k !== key) {
      key = k;
      paint(actualKind, cx, W, H, s);
      tex.needsUpdate = true;
    }

    const dm = s.dmg ?? 0;
    root.rotation.z = dm * 0.045 * (rr(3, seed) > 0.5 ? 1 : -1);
    if (U.grille) root.position.x = p[0] + Math.sin(s.f * 2.3) * 0.002 * (s.fear ?? 1) * (s.off ? 0 : 1);
    const lv = s.power ?? 1;
    screen.material.color.setScalar(U.paper ? 0.55 + 0.45 * lv : lv);
  };

  return root;
}

const lp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const ease = (t) => t * t * (3 - 2 * t);
export const camBlend = (A, B, t) => ({ pos: lp3(A.pos, B.pos, t), look: lp3(A.look, B.look, t), fov: lerp(A.fov, B.fov ?? A.fov, t), roll: lerp(A.roll || 0, (B.roll ?? A.roll) || 0, t) });
export const drift = (c, f, amt = 0.004, seed = 1) => { c.pos = [c.pos[0] + amt * Math.sin(f * 0.031 + seed) + amt * 0.5 * Math.sin(f * 0.13 + seed * 2), c.pos[1] + amt * 0.7 * Math.sin(f * 0.043 + 1 + seed), c.pos[2] + amt * Math.cos(f * 0.027 + seed)]; c.roll = (c.roll || 0) + amt * 18 * Math.sin(f * 0.021 + seed); return c; };
export const threatIndex = (fear, n) => clamp(Math.floor(((fear - 5.5) / 4.5) * (n - 1) + 0.5), 0, n - 1);
