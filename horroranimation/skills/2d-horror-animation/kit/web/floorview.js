// Floor-plan preview: build a set of rooms the way world.js would, then LOOK at it from above and from a doorway.
//   node work/floor.mjs '{"rooms":[{"id":"lobby","kind":"lobby","end":"w"},{"id":"r1","kind":"bedroom"},{"id":"bath","kind":"bathroom"}]}' stills/floor
// writes plan.jpg (top-down, ceilings hidden, room names, sizes) and walk.jpg (eye height, down the corridor). Also prints every size/layout warning.
// spec = the argument of K.planFloor({ rooms, origin, corridor, seed }) plus optional { mood, seed, themes }.
import { THREE, renderer, scene, cam } from './engine.js';
import * as K from './scenekit.js';
scene.traverse((o) => { if (o.userData.noNd) o.visible = false; });
scene.background = new THREE.Color('#20262a'); scene.fog = null;
scene.add(new THREE.HemisphereLight(0xffffff, 0x556677, 1.8)); const sun = new THREE.DirectionalLight(0xffffff, 2.0); sun.position.set(3, 8, 5); scene.add(sun);
const warns = []; const cw = console.warn; console.warn = (...a) => { warns.push(a.join(' ')); cw(...a); };
let plan = null;
window.buildPlan = (spec) => {
  plan = K.planFloor(spec); const res = K.buildFloor(plan, { mood: spec.mood || 'worn', seed: spec.seed || 1, themes: spec.themes || {} });
  return { rooms: plan.rooms.map((r) => ({ id: r.id, kind: r.kind, size: [+(r.bounds.x1 - r.bounds.x0).toFixed(1), +(r.bounds.z1 - r.bounds.z0).toFixed(1)] })), bounds: plan.bounds, warnings: warns.slice(), layout: res.issues.map((i) => i.level + ': ' + i.msg) };
};
const label = (txt, x, z) => { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); g.fillStyle = 'rgba(0,0,0,0.65)'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#fff'; g.font = 'bold 44px "DejaVu Sans", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, 48);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.49), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 3.2, z); m.renderOrder = 99; m.userData.lbl = 1; scene.add(m); return m; };
const hide = (f) => scene.traverse((o) => { if (o.userData.kind === 'ceiling' || o.userData.kind === 'ceilinglight') o.visible = f; });
window.showPlan = (w = 1600, h = 1000) => {
  hide(false); const labels = plan.rooms.map((r) => label(`${r.id} ${(r.bounds.x1 - r.bounds.x0).toFixed(1)}x${(r.bounds.z1 - r.bounds.z0).toFixed(1)}`, (r.bounds.x0 + r.bounds.x1) / 2, (r.bounds.z0 + r.bounds.z1) / 2));
  const b = plan.bounds, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, W = b.x1 - b.x0 + 2, D = b.z1 - b.z0 + 2; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = 40; cam.updateProjectionMatrix();
  const t = Math.tan(cam.fov * Math.PI / 360), dist = Math.max(D / 2 / t, W / 2 / t / cam.aspect) * 1.06 + 1; cam.position.set(cx, dist, cz + 0.01); cam.up.set(0, 0, -1); cam.lookAt(cx, 0, cz); renderer.render(scene, cam);
  const url = renderer.domElement.toDataURL('image/jpeg', 0.9); labels.forEach((m) => scene.remove(m)); hide(true); cam.up.set(0, 1, 0); return url; };
window.showWalk = (w = 1080, h = 1920) => {
  hide(false); const c = plan.rooms[0].bounds, zc = (c.z0 + c.z1) / 2; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = 60; cam.position.set(c.x0 + 0.5, 1.55, zc); cam.lookAt(c.x1, 1.4, zc); cam.updateProjectionMatrix(); renderer.render(scene, cam);
  const url = renderer.domElement.toDataURL('image/jpeg', 0.9); hide(true); return url; };
window.ready = true;
