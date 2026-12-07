// Model + texture gallery: look at your props and surfaces on a plain stage BEFORE putting them in a set.
//   node work/gallery.mjs stills/gallery            -> props_0.jpg ... + surfaces.jpg + decals.jpg
//   node work/gallery.mjs stills/gallery armchair   -> only the named props (from props2.js `all`, or add your own below)
// Add your own models to MINE to review them here.
import { THREE, renderer, scene, cam } from './engine.js';
import * as D from './dress.js';
import * as Q from './props2.js';
import { SURFACES2 } from './paint2.js';
import { SURFACES3, DECALS3 } from './paint3.js';
import * as K from './scenekit.js';
scene.traverse((o) => { if (o.userData.noNd) o.visible = false; });
scene.background = new THREE.Color('#20262a'); scene.fog = null;
scene.add(new THREE.HemisphereLight(0xffffff, 0x556677, 1.6)); const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(3, 6, 5); scene.add(sun);
export const MINE = {};   // name -> (opts) => Object3D, e.g. MINE.myThing = (o) => model({...})
const stage = new THREE.Group(); scene.add(stage);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), D.surface('floortile')); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const all = { ...Q.all, ...MINE }, names = (new URLSearchParams(location.search).get('only') || '').split(',').filter(Boolean), list = Object.keys(all).filter((k) => !names.length || names.includes(k));
const PER = 6, SP = 2.4, batches = []; let cur = null;
list.forEach((k, i) => { if (i % PER === 0) { cur = new THREE.Group(); cur.visible = false; stage.add(cur); batches.push({ g: cur, n: Math.min(PER, list.length - i) }); }
  const holder = new THREE.Group(); cur.add(holder); const before = scene.children.length; const o = all[k]({ p: [0, 0, 0] }); if (o.parent) o.parent.remove(o); holder.add(o); holder.position.x = (i % PER - (PER - 1) / 2) * SP; if (batches.at(-1).n < PER) holder.position.x = (i % PER - (batches.at(-1).n - 1) / 2) * SP; });
// ---- texture sheets (v9): every surface and decal, labelled, paged so nothing is cropped by the 9:16 frame
const sheetG = new THREE.Group(); sheetG.visible = false; stage.add(sheetG);
const labelTex = (txt) => { const c = document.createElement('canvas'); c.width = 256; c.height = 40; const g = c.getContext('2d'); g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 0, 256, 40); g.fillStyle = '#fff'; g.font = 'bold 24px "DejaVu Sans", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 21); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const COLS = 4, ROWS = 6, PERSHEET = COLS * ROWS;
const sheetKinds = { surfaces: () => D.surfaceKinds(), decals: () => D.decalKinds(), new: () => [...Object.keys(SURFACES3)], newdecals: () => Object.keys(DECALS3) };
window.sheetPages = (kind) => Math.ceil(sheetKinds[kind]().length / PERSHEET);
window.showSheet = (kind, page = 0) => {
  batches.forEach((b) => (b.g.visible = false)); floor.visible = false; sheetG.visible = true; sheetG.clear();
  const ks = sheetKinds[kind]().slice(page * PERSHEET, (page + 1) * PERSHEET), isDecal = kind.endsWith('decals') || kind === 'decals';
  ks.forEach((k, i) => { const x = (i % COLS - (COLS - 1) / 2) * 1.62, y = (ROWS - 1) * 0.9 - Math.floor(i / COLS) * 1.8;
    let mat; if (isDecal) { try { const d = D.decal(k, { pos: [0, 0, 0], size: [1.4, 1.4], seed: 3, text: k.toUpperCase(), parent: sheetG }); d.position.set(x, y, 0.01); d.userData.keep = 1; mat = true; const bg = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ color: ['stain', 'drips', 'waterline', 'bloodpool', 'puddle'].includes(k) ? 0xb8b4a8 : 0x8a877e })); bg.position.set(x, y, 0); sheetG.add(bg); } catch (e) { console.error('decal', k, e.message); } }
    else { try { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), D.surface(k)); m.position.set(x, y, 0); sheetG.add(m); } catch (e) { console.error('surface', k, e.message); } }
    const l = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.234), new THREE.MeshBasicMaterial({ map: labelTex(k), transparent: true })); l.position.set(x, y - 0.88 + 0.12, 0.02); sheetG.add(l); });
  const fov = 45, asp = renderer.domElement.width / renderer.domElement.height, w = COLS * 1.62 / 2, dist = Math.max(w / (Math.tan(fov * Math.PI / 360) * asp), (ROWS * 1.8 / 2) / Math.tan(fov * Math.PI / 360)) * 1.04;
  cam.fov = fov; cam.aspect = asp; cam.position.set(0, 0, dist); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); renderer.render(scene, cam); floor.visible = true;
  return renderer.domElement.toDataURL('image/jpeg', 0.92); };
window.showSurfaces = () => window.showSheet('new', 0);
window.batches = batches.length; window.names = list;
window.showBatch = (i) => { sheetG.visible = false; batches.forEach((b, k) => (b.g.visible = k === i)); cam.position.set(0, 1.5, 6.5 + 0.0); cam.fov = 45; cam.aspect = renderer.domElement.width / renderer.domElement.height; cam.updateProjectionMatrix(); cam.lookAt(0, 0.9, 0); renderer.render(scene, cam); return renderer.domElement.toDataURL('image/jpeg', 0.92); };
// ---- themed room preview (v9): window.showRoom('hospital', 'abandoned', 7) -> jpg of a 5x4 m room seen from a corner, ceiling hidden
window.themes = K.themeNames(); window.moods = Object.keys(K.MOODS); window.biomes = Object.keys(K.BIOMES);
window.showRoom = (theme, mood = 'worn', seed = 1, w = 1280, h = 720) => {
  batches.forEach((b) => (b.g.visible = false)); sheetG.visible = false; floor.visible = false;
  const before = new Set(scene.children); const B = { x0: -2.8, x1: 2.8, z0: -2.2, z1: 2.2 };
  const r = K.themedRoom({ theme, ...B, preview: true, mood, seed, sides: { s: { openings: [{ at: 1.2, w: 0.95, h: 2.05 }] } } });
  scene.traverse((o) => { if (o.userData.kind === 'ceiling' || o.userData.kind === 'ceilinglight') o.visible = false; });
  const hh = K.THEMES[theme].h || 2.7; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = 78; cam.position.set(B.x1 - 0.25, hh * 0.58, B.z1 - 0.25); cam.lookAt(B.x0 + 1.0, hh * 0.32, B.z0 + 0.8); cam.updateProjectionMatrix();
  renderer.render(scene, cam); const url = renderer.domElement.toDataURL('image/jpeg', 0.9);
  const rep = { placed: r.report.placed, skipped: r.report.skipped }; scene.children.filter((o) => !before.has(o)).forEach((o) => scene.remove(o)); floor.visible = true; return { url, rep };
};
window.showGround = (biome, seed = 1) => {
  batches.forEach((b) => (b.g.visible = false)); sheetG.visible = false; floor.visible = false; const before = new Set(scene.children);
  K.ground({ biome, x0: -14, x1: 14, z0: -14, z1: 14, seed, clear: [{ x: 0, z: 12, r: 5 }] }); renderer.setSize(1280, 720, false); cam.aspect = 1280 / 720; cam.fov = 60; cam.position.set(0, 1.7, 12); cam.lookAt(0, 1.2, 0); cam.updateProjectionMatrix();
  renderer.render(scene, cam); const url = renderer.domElement.toDataURL('image/jpeg', 0.9); scene.children.filter((o) => !before.has(o)).forEach((o) => scene.remove(o)); floor.visible = true; return url;
};
window.ready = true;
