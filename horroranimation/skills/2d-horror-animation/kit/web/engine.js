// Engine (read-only for most projects): toon 3D world + practical-light rig + ink + grade + DOF + grain,
// flat 2D character "cards" lit by the scene, a 2D overlay for rule cards, and scene statistics for the detail audit.
// world.js builds the set with this file's helpers; story.js drives everything from the frame number.
import * as THREE from './three.module.js';
import { viewFor } from './sprites.js';
import * as PT from './paint.js';
import * as SH from './shaders.js';
import { W, H, FPS, MODE } from './config.js';
import { OUT } from './cast.js';
import { isCreature } from './creature.js';

export { THREE, PT, W, H, SH };
let dayMode = MODE === 'day';
/** true when rendering the daylight look (config.MODE / ?mode=day / window.setMode('day')) */
export const isDay = () => dayMode;
export const setMode = (m) => { dayMode = m === 'day'; };
window.setMode = setMode;
export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
export const scene = new THREE.Scene();
export const cam = new THREE.PerspectiveCamera(40, W / H, 0.05, 900);

// ---------- materials ----------
const grad = new THREE.DataTexture(new Uint8Array([88, 88, 88, 255, 150, 150, 150, 255, 214, 214, 214, 255, 255, 255, 255, 255]), 4, 1);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
export const texOf = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(rx, ry); return t; };
/** toon material from a colour or a painted canvas. opts: {emissive, emissiveIntensity, transparent, opacity, wear} */
export const toon = (c, map = null, opts = {}) => { const { wear = true, ...rest } = opts; const m = new THREE.MeshToonMaterial({ color: map ? 0xffffff : c, map, gradientMap: grad, ...rest });
  if (wear) SH.patchWear(m, typeof wear === 'number' ? wear : map ? 1 : 0.5); return m; };   // wear: shader layer (dust, specks, streaks, corner AO). false = off, number = strength
/** unlit emissive colour (bulbs, screens, neon). Registered via rig.add({glow:[mesh]}) to follow its light. */
export const glowM = (c) => new THREE.MeshBasicMaterial({ color: c, fog: false });
/** additive light-sprite material (pools, cones, halos): no depth write, not inked, not shadowed */
export const additiveM = (canvas, color = '#ffffff', opacity = 1) => new THREE.MeshBasicMaterial({ map: texOf(canvas), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity, side: THREE.DoubleSide, fog: false });
/** alpha decal material (stains, cracks, posters): polygon offset so it never z-fights its wall */
export const decalM = (canvas, opts = {}) => new THREE.MeshBasicMaterial({ map: texOf(canvas), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide, ...opts });
export const T = {};
const matCache = new Map();
/** cached tiled surface material: surf('wall:sage', () => PT.paintWall('#8d9a8a'))  (cache key must be unique per look) */
export function surf(key, paint, opts = {}) { if (!matCache.has(key)) matCache.set(key, toon(0, texOf(paint()), opts)); return matCache.get(key); }

// ---------- ink: world meshes get normal+depth, cards get a mask ----------
const ndVert = `
#include <common>
varying vec3 vN; varying float vD;
void main(){
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  vN = normalize(transformedNormal); vD = -mvPosition.z;
}`;
const ndMat = new THREE.ShaderMaterial({ vertexShader: ndVert, side: THREE.DoubleSide,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = gl_FrontFacing ? vN : -vN; gl_FragColor = vec4(n*0.5+0.5, vD/1000.); }` });
const cardNdMat = (map) => new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, side: THREE.DoubleSide,
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<0.5) discard; gl_FragColor = vec4(0.,0.,0.,vD/1000.); }` });

// ---------- builders ----------
/** box with world-scaled UVs (constant texel density); tile = metres per texture repeat */
export function tbox(w, h, d, mat, tile = 2) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / tile, uv.getY(k) * dims[f][1] / tile); }
  return new THREE.Mesh(g, mat);
}
/** place a mesh/group: add(mesh, x, y, z, parent, castShadow) */
export function add(m, x = 0, y = 0, z = 0, parent = scene, shadow = true) { m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; }
export const grp = (x = 0, y = 0, z = 0, parent = scene, kind = null) => { const g = new THREE.Group(); g.position.set(x, y, z); if (kind) g.userData.kind = kind; parent.add(g); return g; };
/** exclude from the ink pass + shadows (glow sprites, decals, cones, particles) */
export const noNd = (m) => { m.userData.noNd = true; m.castShadow = false; m.receiveShadow = false; return m; };

// ---------- sky, moon, stars, clouds ----------
const skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, glowK: { value: 0.3 }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uSunAmt: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, mid, hor, glow, uSunDir, uSunCol; uniform float uSunAmt, glowK; varying vec3 vP;
  void main(){ vec3 d = normalize(vP); float h = clamp(d.y*2.2, 0., 1.);
    vec3 c = h < .45 ? mix(hor, mid, smoothstep(0., .45, h)) : mix(mid, top, smoothstep(.45, 1., h));   // soft 3-stop storybook gradient
    c += glow * glowK * exp(-abs(d.y) * 7.);                                                              // glowing horizon band
    float s = max(dot(d, uSunDir), 0.); c += uSunCol * (pow(s, 600.)*1.6 + pow(s, 36.)*0.35 + pow(s, 5.)*0.14) * uSunAmt;   // sun glare + bloom
    c = mix(c, hor*1.04, (1. - smoothstep(0., .2, d.y)) * .55 * uSunAmt);                                                   // horizon haze
    c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;          // dither: no gradient banding
    gl_FragColor = vec4(c, 1.); }` }));
sky.userData.noNd = true; scene.add(sky);
const moonDisc = noNd(new THREE.Mesh(new THREE.CircleGeometry(14, 40), new THREE.MeshBasicMaterial({ color: '#dfe6ff', fog: false })));
const moonHalo = noNd(new THREE.Mesh(new THREE.CircleGeometry(52, 40), new THREE.MeshBasicMaterial({ color: '#8fa0d8', transparent: true, opacity: 0.22, depthWrite: false, fog: false })));
scene.add(moonHalo); scene.add(moonDisc);
const starGeo = new THREE.BufferGeometry(); { const P = [], r = PT.rnd; for (let i = 0; i < 900; i++) { const a = r(i) * Math.PI * 2, e = Math.asin(0.05 + 0.95 * r(i + 0.5)); P.push(Math.cos(e) * Math.sin(a) * 520, Math.sin(e) * 520, Math.cos(e) * Math.cos(a) * 520); } starGeo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); }
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 2.4, sizeAttenuation: false, fog: false, transparent: true }));
stars.userData.noNd = true; scene.add(stars);
export const clouds = [];
for (let i = 0; i < 10; i++) {
  const c = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshBasicMaterial({ map: texOf(PT.cloud(i + 1)), transparent: true, depthWrite: false, fog: false }));
  c.position.set(-180 + i * 40, 60 + (i % 3) * 18, -300 - (i % 4) * 25); c.userData.noNd = true; scene.add(c); clouds.push(c);
}

// ---------- lights: moon (directional, shadows) + hemisphere + practical rig ----------
export const moon = new THREE.DirectionalLight(0xffffff, 1.0);
moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.05;
{ const s = moon.shadow.camera; s.left = -16; s.right = 16; s.top = 16; s.bottom = -16; s.near = 1; s.far = 140; }
scene.add(moon); scene.add(moon.target);
export const hemi = new THREE.HemisphereLight(0xffffff, 0x222233, 0.6); scene.add(hemi);
scene.fog = new THREE.Fog(0x10131c, 8, 60);
const fogRef = scene.fog;
const MAXP = 8;
/** practical lights: every fixture you can see in the set that gives light. Up to 8 point lights + 1 shadow-casting key spot.
 *  rig.add(id, {pos, color, dist, i, glow:[meshes], shadow})  ->  story.lightFor(f).fx = { id: multiplier } drives them (flicker, blackout).
 *  Fixtures beyond 8 should be emissive meshes + dress.pool() additive floor glows (cheap, no real light). */
export const rig = {
  lights: new Map(), points: [], key: null, order: [], dayOff: new Set(),   // dayOff: ids of lights that are (nearly) off in day mode (neon, street lamps)
  add(id, o) {
    const rec = { id, base: o.i ?? 2, color: new THREE.Color(o.color ?? '#ffffff'), pos: new THREE.Vector3(...o.pos), dist: o.dist ?? 8, glow: o.glow || [], glowCol: o.glowCol, level: 1, spot: !!o.spot, target: o.target };
    this.lights.set(id, rec); this.order.push(id);
    if (rec.glow.length) rec.glow.forEach((m) => { m.userData.glowBase = new THREE.Color(rec.glowCol ?? m.material.color); });
    return rec;
  },
  finalize() { // build the real THREE lights (call once after the world is built)
    const pts = this.order.map((id) => this.lights.get(id)).filter((r) => !r.spot);
    if (pts.length > MAXP) console.warn(`rig: ${pts.length} point lights; only the first ${MAXP} are real, the rest are glow-only`);
    this.points = pts.slice(0, MAXP).map((r) => { const L = new THREE.PointLight(r.color, 0, r.dist, 1.6); L.position.copy(r.pos); scene.add(L); r.three = L; return r; });
    for (const r of pts.slice(MAXP)) r.three = null;
    const k = this.order.map((id) => this.lights.get(id)).find((r) => r.spot);
    if (k) { const S = new THREE.SpotLight(k.color, 0, k.dist, 0.55, 0.6, 1.4); S.position.copy(k.pos); S.castShadow = true; S.shadow.mapSize.set(1024, 1024); S.shadow.bias = -0.0008; S.shadow.normalBias = 0.04; S.shadow.camera.near = 0.3; scene.add(S); scene.add(S.target); k.three = S; this.key = k; }
  },
};

// ---------- dust motes ----------
// GPU dust motes (shaders.js): world-anchored, lit by the rig lights and sun shafts, twinkle. updated in stepDust()
export const dust = SH.makeDust(4200); scene.add(dust);

// =====================================================================
// cards: flat 2D characters and effects standing in the 3D world
// =====================================================================
const cards = new Map();
const blobTex = (() => { const c = PT.cv(128, 128), g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0.7)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
export const UNIT = 0.00225;
let drawers = { drawChar: null, drawFx: null, drawSprite: null };
export const setDrawers = (d) => { drawers = d; };
function getCard(id, res) {
  let c = cards.get(id);
  if (c) return c;
  const canvas = PT.cv(res === 'lo' ? 600 : 1200, res === 'lo' ? 1000 : 2000);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const geo = new THREE.PlaneGeometry(600 * UNIT, 1000 * UNIT); geo.translate(0, (500 - 25) * UNIT, 0);
  const mat = new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 });
  mesh.userData.card = true; mesh.userData.ndMat = cardNdMat(map);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.userData.noNd = true; blob.renderOrder = 1;
  scene.add(mesh); scene.add(blob);
  c = { canvas, map, mesh, blob, key: '' };
  cards.set(id, c);
  return c;
}
const q = (v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v);
const tmpC = new THREE.Color();
/** how much light reaches a point: ambient + every practical light + the moon. 2D cards are tinted with this so they sit IN the scene. */
export function lightAt(p, ambTint) {
  const r = hemi.color.r * hemi.intensity * 0.62, g = hemi.color.g * hemi.intensity * 0.62, b = hemi.color.b * hemi.intensity * 0.62;
  let R = r * ambTint.r, G = g * ambTint.g, B = b * ambTint.b;
  for (const rec of rig.lights.values()) {
    const lvl = rec.level * rec.base; if (lvl < 0.01) continue;
    const d = Math.hypot(rec.pos.x - p[0], rec.pos.y - (p[1] + 1.1), rec.pos.z - p[2]);
    const k = Math.min(1.4, (lvl * 0.34) / (1 + (d / (rec.dist * 0.42)) ** 2));
    R += rec.color.r * k; G += rec.color.g * k; B += rec.color.b * k;
  }
  const m = moon.intensity * 0.16; R += moon.color.r * m; G += moon.color.g * m; B += moon.color.b * m;
  return tmpC.setRGB(Math.min(1.25, Math.max(0.1, R)), Math.min(1.25, Math.max(0.1, G)), Math.min(1.25, Math.max(0.1, B)));
}
function drawActors(list, f, ambTint, noCards) {
  for (const c of cards.values()) { c.mesh.visible = false; c.blob.visible = false; }
  if (noCards) return;
  for (const a of list) {
    const c = getCard(a.id, a.res);
    let spec = a.spec;
    if (a.heading !== undefined && a.kind !== 'fx') { const v = viewFor(a.heading, a.pos, cam.position); spec = { ...spec, view: v.ang, vflip: v.flip }; }   // camera angle -> which drawn view
    // CLOSE-UP LOD (v0.10): the nearer the camera, the bigger the card is drawn and the more detail it gets (lashes, iris lines, strands, nails, stitching).
    // level 0 normal, 1 mid (< 4.2 m), 2 real close-up (< 2.4 m: card is redrawn at 2x resolution). Pure function of distance, so renders are repeatable. a.lod = 0|1|2 forces a level.
    if (a.kind === 'char') {
      const dd = Math.hypot(cam.position.x - a.pos[0], cam.position.y - (a.pos[1] + 1.5 * (a.s ?? 1)), cam.position.z - a.pos[2]), mk = isCreature(typeof (a.spec?.outfit ?? a.outfit) === 'string' ? OUT[a.spec?.outfit ?? a.outfit] : (a.spec?.outfit ?? a.outfit)) ? 1.6 : 1, lvl = a.lod ?? (dd < 2.4 * mk * (a.s ?? 1) ? 2 : dd < 4.2 * mk * (a.s ?? 1) ? 1 : 0);   // v0.11: monsters get their detail layer from further away
      spec = { ...spec, detail: lvl };
      const W = a.res === 'lo' ? 600 : lvl >= 2 ? 2400 : 1200, Hh = a.res === 'lo' ? 1000 : lvl >= 2 ? 4000 : 2000;
      if (c.canvas.width !== W) { c.canvas.width = W; c.canvas.height = Hh; c.map.dispose(); c.key = ''; }
    }
    const key = JSON.stringify(spec, (k, v) => q(v));
    if (key !== c.key) { (a.kind === 'fx' ? drawers.drawFx : a.kind === 'sprite' ? drawers.drawSprite : drawers.drawChar)(c.canvas, spec); c.map.needsUpdate = true; c.key = key; }
    const m = c.mesh; m.visible = true;
    m.position.set(a.pos[0], a.pos[1], a.pos[2]);
    const s = a.s ?? 1, seed = a.seed ?? 1, breathe = a.kind === 'fx' ? 1 : 1 + 0.012 * Math.sin(f * 0.13 + seed);
    m.scale.set(s * (a.sx ?? 1), s * breathe * (a.sy ?? 1), s);
    m.rotation.set(0, a.yaw ?? Math.atan2(cam.position.x - a.pos[0], cam.position.z - a.pos[2]), 0);
    if (a.face) m.lookAt(cam.position);
    m.rotateZ(((a.roll || 0) + (a.kind === 'fx' ? 0 : 0.7 * Math.sin(f * 0.07 + seed * 2))) * Math.PI / 180);
    if (a.kind === 'fx' && a.glow) m.material.color.set('#ffffff');
    else if (a.tint) m.material.color.set(a.tint);
    else m.material.color.copy(lightAt(a.pos, ambTint));
    m.castShadow = a.kind !== 'fx' && !a.noShadow; m.userData.fx = a.kind === 'fx'; m.renderOrder = a.order || 0;
    if (a.kind !== 'fx' && a.blob !== false) { c.blob.visible = true; c.blob.position.set(a.pos[0], (a.ground ?? a.pos[1]) + 0.015, a.pos[2]); c.blob.scale.setScalar(a.kind === 'sprite' ? 0.35 * s * 1000 * UNIT : 0.95 * s); }
  }
}
/** world position of a card's hand (side 'L' | 'R') */
export function handWorld(id, side) {
  const c = cards.get(id);
  if (!c || !c.mesh.visible || !c.canvas.hands || !c.canvas.hands[side]) return null;
  const [hx, hy] = c.canvas.hands[side]; c.mesh.updateMatrixWorld();
  return new THREE.Vector3((hx - 300) * UNIT, (975 - hy) * UNIT, 0.01).applyMatrix4(c.mesh.matrixWorld);
}
window.debugHand = (id, side) => { const v = handWorld(id, side); return v ? [v.x, v.y, v.z] : null; };

// =====================================================================
// post: ink + grade + grain, depth of field, 2D overlay
// =====================================================================
const colorRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 2 });
const ndRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const compRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); const qScene = new THREE.Scene(); qScene.add(quad); const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const fsVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const compMat = new THREE.ShaderMaterial({
  uniforms: { tC: { value: colorRT.texture }, tN: { value: ndRT.texture }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, inkR: { value: 2.8 }, inkAmt: { value: 0.8 }, inkCol: { value: new THREE.Color('#0b0716') },
    sat: { value: 0.85 }, vib: { value: 0.4 }, gain: { value: new THREE.Vector3(1, 1, 1) }, lift: { value: new THREE.Vector3(0, 0, 0) }, vig: { value: 0.55 }, vigCol: { value: new THREE.Color('#1a0612') }, flash: { value: 0 }, flashCol: { value: new THREE.Color('#ffffff') },
    toneS: { value: new THREE.Vector3(1, 1, 1) }, toneH: { value: new THREE.Vector3(1, 1, 1) }, bloomCol: { value: new THREE.Color('#ffffff') }, time: { value: 0 }, dread: { value: 0 },
    expo: { value: 1 }, grainAmt: { value: 0.05 }, seed: { value: 0 }, aber: { value: 0.0012 }, bloom: { value: 0.35 }, tear: { value: 0 } },
  vertexShader: fsVert,
  fragmentShader: `
uniform sampler2D tC, tN; uniform vec2 px; uniform float inkR, inkAmt, sat, vib, vig, flash, expo, grainAmt, seed, aber, bloom, tear, time, dread; uniform vec3 inkCol, gain, lift, flashCol, vigCol, toneS, toneH, bloomCol; varying vec2 vUv;
bool isCard(vec4 s){ return dot(s.rgb, s.rgb) < 0.0001; }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed*1.37) * 43758.5453); }
void main(){
  vec2 uv = vUv;
  float bands = mix(22., 58., hash(vec2(seed, 7.3)));                                            // band count changes every frame, so tears never look like the same grid
  float band = floor(vUv.y*bands);
  float torn = step(0.72, hash(vec2(band, seed*3.1)));
  uv.x += torn * (hash(vec2(band*1.7, seed)) - 0.5) * tear;                                    // glitch tear: some horizontal bands slip sideways
  vec2 cd = (uv-0.5);
  // chromatic fringe grows toward the edges, with dread and on the flash frame; slipped bands split their colours harder
  float ab = aber * (1. + 2.2 * dread + 2.5 * flash + torn * min(tear * 18., 3.)) * 3.;
  vec3 col = vec3(texture2D(tC, uv + cd*ab).r, texture2D(tC, uv).g, texture2D(tC, uv - cd*ab).b);
  // soft glow: two rings of wide taps (tight + wide), tinted, only where bright. gives the glowing CRT / cartoon-lamp look
  vec3 bl = vec3(0.), bw = vec3(0.);
  for(int i=0;i<8;i++){ float a = float(i)*0.785398 + 0.39; vec2 dir = vec2(cos(a), sin(a)); bl += texture2D(tC, uv + dir*px*14.).rgb; bw += texture2D(tC, uv + dir*px*38.).rgb; }
  bl /= 8.; bw /= 8.;
  col += (max(bl - 0.42, 0.) * 0.9 + max(bw - 0.36, 0.) * 0.7) * bloom * bloomCol;
  // ink: boils at 10 fps like hand-drawn lines (tap ring rotates a little every few frames)
  float boil = sin(floor(seed/3.)*2.1) * 0.16;
  vec4 c0 = texture2D(tN, uv); c0.a *= 1000.;
  float ink = 0.;
  if(!isCard(c0) && c0.a < 999.){
    vec3 n0 = c0.rgb*2.-1.;
    for(int i=0;i<8;i++){
      float a = float(i)*0.785398 + boil;
      vec2 o = vec2(cos(a), sin(a))*px*inkR;
      vec4 s = texture2D(tN, uv+o); s.a *= 1000.;
      if(isCard(s)) continue;
      float dd = (s.a - c0.a)/c0.a;
      ink = max(ink, smoothstep(0.03, 0.09, dd));
      if(s.a < 999. && abs(dd) < 0.05){ vec3 ns = s.rgb*2.-1.; ink = max(ink, 0.85*smoothstep(0.45, 0.75, 1.-dot(n0, ns))); }
    }
    ink *= 1. - smoothstep(30., 90., c0.a);
  }
  col = mix(col, inkCol, ink*inkAmt);
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  // split-tone: shadows slide to the preset's cool/coloured shadow tone, highlights to its warm tone (the reference's red canyon / teal shade)
  col *= mix(toneS, toneH, smoothstep(0.02, 0.6, l));
  // vibrance: lift the dull colours more than the already-saturated ones (cartoon palette, no clipping)
  l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float mx = max(col.r, max(col.g, col.b)), mn = min(col.r, min(col.g, col.b));
  float cs = (mx - mn) / (mx + 0.02);
  col = mix(vec3(l), col, 1. + vib * (1. - cs));
  l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l), col, sat);
  col = col*gain*expo + lift;
  // coloured vignette that slowly breathes (always a little uneasy); dread tightens it and adds a heartbeat
  float beat = (pow(max(sin(time*5.2), 0.), 10.) + 0.55 * pow(max(sin(time*5.2 - 1.15), 0.), 14.)) * dread;   // lub-dub
  float breathe = 1. + 0.07*sin(time*1.1) + 0.16*beat;
  vec2 d = vUv-0.5; d.x *= (px.y / px.x < 1.) ? 0.62 : 1.;                                       // portrait keeps its tuned oval; landscape gets a matching one
  float vv = clamp(vig * breathe * (1. + 0.35*dread) * smoothstep(0.2, 0.72, length(d)), 0., 1.);
  col = mix(col, vigCol, vv * 0.28) * (1. - vv * 0.92);
  float lg = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float gk = mix(0.55, 1.18, smoothstep(0., 0.22, lg)) * (1. - 0.45 * smoothstep(0.7, 1.1, lg));   // film grain: calmer in crushed blacks and blown highlights
  col += (hash(vUv / px) - 0.5) * grainAmt * gk;                                                 // pixel-exact at any W x H
  col = mix(col, flashCol, flash);
  gl_FragColor = vec4(max(col, 0.), 1.);
}` });
// CRT finish, shared by the final passes (runs AFTER depth of field so the scanlines stay razor sharp). Pixel-exact 4 px period: no moire, survives video compression.
const crtU = { scan: { value: 0.3 }, time: { value: 0 }, dread: { value: 0 }, seed: { value: 0 } };
const CRT_GLSL = `
uniform float scan, time, dread, seed;
vec3 crt(vec3 c, vec2 fc, vec2 uv){
  float s = .5 + .5*cos(fc.y * 1.5707963);                          // 1 on the bright row, 0 on the dark row, repeats every 4 px
  float k = scan * (1. + .6*dread);
  c *= 1. - k * .5 * (1. - s);                                      // dark scanline rows
  c *= 1. + k * .14 * s;                                            // phosphor: bright rows glow a little
  float m = mod(floor(fc.x), 3.);                                   // faint RGB phosphor mask
  c *= 1. + k * .05 * (vec3(m < .5 ? 1. : -.5, (m > .5 && m < 1.5) ? 1. : -.5, m > 1.5 ? 1. : -.5));
  float roll = fract(uv.y * 0.55 + time * 0.045);                   // slow rolling brightness band (the screen is "alive")
  c *= 1. + k * .10 * smoothstep(.0, .35, roll) * (1. - smoothstep(.35, .7, roll)) + dread * .05 * sin(time*37.);
  return c;
}`;
const dofMat = new THREE.ShaderMaterial({
  uniforms: { tC: { value: compRT.texture }, tN: { value: ndRT.texture }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, focus: { value: 5 }, cInf: { value: 0 }, ...crtU },
  vertexShader: fsVert,
  fragmentShader: `
uniform sampler2D tC, tN; uniform vec2 px; uniform float focus, cInf; varying vec2 vUv;
${CRT_GLSL}
float coc(float d){ d *= 1000.; return clamp(cInf*abs(1. - focus/max(d, 0.01)), 0., 18.); }
void main(){
  float d0 = texture2D(tN, vUv).a;
  float c0 = coc(d0);
  vec3 acc = texture2D(tC, vUv).rgb; float wsum = 1.;
  for(int i=0;i<48;i++){
    float fi = float(i)+0.5; float r = sqrt(fi/48.)*18.; float a = fi*2.39996;
    vec2 o = vec2(cos(a), sin(a))*r;
    vec2 uv = vUv + o*px;
    float ds = texture2D(tN, uv).a;                                                              // one depth fetch per tap (was three)
    float cs = coc(ds);
    float cmax = ds < d0 ? cs : min(cs, c0);
    float w = smoothstep(r-1., r+0.5, cmax);
    acc += texture2D(tC, uv).rgb*w; wsum += w;
  }
  gl_FragColor = vec4(acc/wsum, 1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb = crt(gl_FragColor.rgb, gl_FragCoord.xy, vUv);
}` });
const blitMat = new THREE.ShaderMaterial({ uniforms: { tC: { value: compRT.texture }, ...crtU }, vertexShader: fsVert,
  fragmentShader: `uniform sampler2D tC; varying vec2 vUv; ${CRT_GLSL}\nvoid main(){ gl_FragColor = vec4(texture2D(tC, vUv).rgb, 1.); \n#include <colorspace_fragment>\n gl_FragColor.rgb = crt(gl_FragColor.rgb, gl_FragCoord.xy, vUv); }` });
// 2D overlay (rule cards, counters, stings) drawn on a canvas and laid over the finished frame
const uiCanvas = PT.cv(W, H), uiG = uiCanvas.getContext('2d');
const uiTex = new THREE.CanvasTexture(uiCanvas); uiTex.colorSpace = THREE.SRGBColorSpace;
const uiQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: uiTex, transparent: true, depthTest: false, depthWrite: false }));
const uiScene = new THREE.Scene(); uiScene.add(uiQuad);
let drawUI = null; export const setUI = (fn) => { drawUI = fn; };

// ---------- light presets (blendable) ----------
// hs/hg/hi: hemisphere sky/ground/intensity (the ambient fill). sun/si/az/el: the moon or window light. tint: character ambient tint.
// fog/fogN/fogF: fog colour/near/far. ink: outline strength. dust: dust-mote opacity. grain/vig/aber/bloom: post.
export const LIGHTS = {
  night: { top: '#0a1230', hor: '#2c3e72', sun: '#8fa8f0', si: 1.5, az: 140, el: 38, hs: '#3a4e88', hg: '#14141f', hi: 1.0, fog: '#0b1020', fogN: 10, fogF: 70, tint: '#8fa0d0', sat: 0.8, gain: [0.92, 0.98, 1.1], lift: [0, 0.005, 0.02], ink: 0.8, dust: 0.75, disc: '#dfe6ff', stars: 1, vig: 0.55, grain: 0.025, bloom: 0.35 },
  sick: { top: '#050816', hor: '#1c2a52', sun: '#7f98e8', si: 0.5, az: 140, el: 38, hs: '#5a6a58', hg: '#1a1a14', hi: 0.95, fog: '#141a16', fogN: 6, fogF: 34, tint: '#b8c8a8', sat: 0.7, gain: [0.95, 1.04, 0.94], lift: [0, 0.01, 0], ink: 0.85, dust: 0.9, disc: '#dfe6ff', stars: 1, vig: 0.6, grain: 0.03, bloom: 0.3 },
  candle: { top: '#050816', hor: '#1c2a52', sun: '#7f98e8', si: 0.35, az: 140, el: 38, hs: '#5a3a20', hg: '#100a06', hi: 0.55, fog: '#120a06', fogN: 4, fogF: 26, tint: '#d8a070', sat: 0.9, gain: [1.1, 0.95, 0.8], lift: [0.02, 0, 0], ink: 0.8, dust: 0.8, disc: null, stars: 0.6, vig: 0.7, grain: 0.03, bloom: 0.45 },
  blackout: { top: '#020308', hor: '#080c1a', sun: '#6078c0', si: 0.25, az: 140, el: 38, hs: '#101828', hg: '#040406', hi: 0.22, fog: '#030408', fogN: 2, fogF: 18, tint: '#506080', sat: 0.6, gain: [0.9, 0.95, 1.05], lift: [0, 0, 0.01], ink: 0.9, dust: 1.0, disc: null, stars: 0.8, vig: 0.8, grain: 0.035, bloom: 0.3 },
  // ---- daylight twins (MODE=day maps night->day, sick->dayIn, candle->dayIn, blackout->dayDim) ----
  // az/el: sun azimuth/elevation. az 25 puts the sun on the +z side, so it shines through the +z storefront. Windows on another side? change az.
  day: { top: '#3f86d6', hor: '#b9d6ee', sun: '#fff0cf', si: 2.3, az: 25, el: 38, hs: '#cfe2f7', hg: '#7a7062', hi: 1.15, fog: '#c5d8e8', fogN: 30, fogF: 190, tint: '#fff3e2', sat: 1.0, gain: [1.03, 1.0, 0.95], lift: [0, 0, 0], ink: 0.7, dust: 0.55, disc: '#fff6dc', stars: 0, vig: 0.3, grain: 0.02, bloom: 0.5, day: 1, wear: 0.9, dustS: 0.7, ao: 0.32, halo: '#ffe9b8', cloud: '#f4f8ff', dAmb: 0.3 },
  dayIn: { top: '#4a8ad0', hor: '#b4cfe4', sun: '#ffe8c0', si: 3.0, az: 25, el: 38, hs: '#c8d6e2', hg: '#7a7064', hi: 1.3, fog: '#a8b8c4', fogN: 14, fogF: 100, tint: '#f2ead8', sat: 0.9, gain: [1.0, 1.0, 0.96], lift: [0, 0, 0], ink: 0.78, dust: 0.9, disc: '#fff0cc', stars: 0, vig: 0.42, grain: 0.025, bloom: 0.4, day: 1, wear: 1.0, dustS: 0.85, ao: 0.42, halo: '#ffe0a8', cloud: '#e6eef8', dAmb: 0.22 },
  dayDim: { top: '#3a5a80', hor: '#8aa0b4', sun: '#d8d0c0', si: 0.9, az: 25, el: 30, hs: '#7c8c9a', hg: '#3a3630', hi: 0.45, fog: '#6a7a88', fogN: 8, fogF: 60, tint: '#c8c4b8', sat: 0.72, gain: [0.98, 1.0, 1.0], lift: [0, 0.004, 0.008], ink: 0.85, dust: 1.0, disc: null, stars: 0, vig: 0.62, grain: 0.03, bloom: 0.3, day: 1, wear: 1.1, dustS: 0.9, ao: 0.5, halo: '#c8c0b0', cloud: '#a8b4c0', dAmb: 0.15 },
  dawn: { top: '#5a6a9a', hor: '#d8a890', sun: '#ffc890', si: 1.6, az: 174, el: 8, hs: '#c8b0a8', hg: '#5a4a48', hi: 0.9, fog: '#b89888', fogN: 16, fogF: 120, tint: '#f0d8c8', sat: 0.95, gain: [1.05, 0.98, 0.92], lift: [0.01, 0, 0], ink: 0.7, dust: 0.4, disc: '#fff0d0', stars: 0, vig: 0.4, grain: 0.02, bloom: 0.4 },
};

// ---------- THE LOOK (v5): saturated storybook-cartoon colour on a CRT, with the dread kept in the shadows ----------
// Per preset, on top of the lighting keys above:
//   mid/glow/glowK  sky middle stop + glowing horizon band      toneS/toneH  split-tone: colour multiplier for shadows / highlights (cool+coloured shadows, warm lights)
//   vib             vibrance (lifts dull colours, spares saturated ones)       vigCol  tint of the darkened frame edges (never plain black)
//   bloomCol        glow tint      scan  CRT scanline strength      rim/rimCol  rim light that keeps shapes readable in the dark
//   shCol/shAmt     colour shadows slide to on 3D surfaces (so shade is violet/teal/red, not grey)      inkCol  outline colour
// Scary comes from: coloured vignette that breathes, red/violet rim light on the dark side, deep crushed shadows, scanline roll, and the
// per-frame post.dread (0..1, from story.postAt) that tightens the vignette, adds a heartbeat pulse, fringe and heavier scanlines.
const LOOK = {
  night:    { top: '#150a45', mid: '#3a2a9c', hor: '#8a4cc0', glow: '#e04a86', glowK: 0.26, hs: '#5568e8', hg: '#3a2250', hi: 1.12, fog: '#1b1046', tint: '#aaa4ff', sat: 1.16, vib: 0.55, gain: [1.0, 0.98, 1.12], lift: [0.006, 0.002, 0.03], toneS: [0.8, 0.9, 1.3], toneH: [1.12, 1.0, 0.88], vigCol: '#2a0620', bloomCol: '#c8a4ff', scan: 0.32, rim: 0.5, rimCol: '#8ea4ff', shCol: '#6a4cff', shAmt: 0.55, ink: 0.85, inkCol: '#0a0618', vig: 0.58, bloom: 0.55, grain: 0.02, cloud: '#4a3a9a' },
  sick:     { top: '#06202a', mid: '#0d4e5c', hor: '#3a8f84', glow: '#8cf0a0', glowK: 0.16, hs: '#7cb8a4', hg: '#2c2a1c', hi: 0.98, fog: '#10282a', tint: '#bce0b4', sat: 1.1, vib: 0.42, gain: [0.98, 1.03, 0.96], lift: [0.004, 0.008, 0.012], toneS: [1.02, 0.84, 1.22], toneH: [1.08, 1.03, 0.9], vigCol: '#2a0a2a', bloomCol: '#c8f8c0', scan: 0.36, rim: 0.5, rimCol: '#9af0b4', shCol: '#7a3aa8', shAmt: 0.55, ink: 0.88, inkCol: '#080614', vig: 0.62, bloom: 0.3, grain: 0.024, cloud: '#1a4a52' },
  candle:   { top: '#120620', mid: '#4a1a40', hor: '#a8483a', glow: '#ff9240', glowK: 0.24, hs: '#cc7a3a', hg: '#3a1808', hi: 0.75, fog: '#260c08', tint: '#ffb272', sat: 1.25, vib: 0.5, gain: [1.14, 0.96, 0.82], lift: [0.025, 0, 0], toneS: [1.2, 0.8, 0.9], toneH: [1.15, 1.02, 0.8], vigCol: '#300808', bloomCol: '#ffb272', scan: 0.3, rim: 0.7, rimCol: '#ff9c52', shCol: '#c03042', shAmt: 0.5, ink: 0.85, inkCol: '#140408', vig: 0.7, bloom: 0.65, grain: 0.026, cloud: '#5a2a40' },
  blackout: { top: '#04030c', mid: '#140a32', hor: '#2c1048', glow: '#b01a44', glowK: 0.22, hs: '#2c3c9c', hg: '#080810', hi: 0.34, fog: '#07050f', tint: '#6272c4', sat: 1.05, vib: 0.4, gain: [0.95, 0.95, 1.1], lift: [0, 0, 0.012], toneS: [1.1, 0.8, 1.22], toneH: [1, 0.95, 1.05], vigCol: '#300010', bloomCol: '#ff6a8a', scan: 0.46, rim: 0.85, rimCol: '#ff4262', shCol: '#5232a8', shAmt: 0.5, ink: 0.92, inkCol: '#06030c', vig: 0.8, bloom: 0.45, grain: 0.03, cloud: '#1a1038' },
  day:      { top: '#1e6ee0', mid: '#58a8f0', hor: '#d0eeff', glow: '#fff0c0', glowK: 0.34, hs: '#daeeff', hg: '#8a7a62', hi: 1.22, fog: '#cfe4f4', tint: '#fff3dc', sat: 1.3, vib: 0.6, gain: [1.04, 1.0, 0.94], lift: [0, 0, 0], toneS: [0.9, 0.95, 1.2], toneH: [1.1, 1.03, 0.9], vigCol: '#401030', bloomCol: '#fff0c8', scan: 0.22, rim: 0.35, rimCol: '#fff0c8', shCol: '#7a62ff', shAmt: 0.45, ink: 0.78, inkCol: '#1a1030', vig: 0.32, bloom: 0.62, grain: 0.016, cloud: '#ffffff' },
  dayIn:    { top: '#2a7ad8', mid: '#6aaee8', hor: '#c8e4f4', glow: '#ffe0a8', glowK: 0.28, hs: '#d2e2f6', hg: '#7a7064', hi: 1.3, fog: '#a8bcca', tint: '#f4ecda', sat: 1.2, vib: 0.55, gain: [1.0, 1.0, 0.96], lift: [0, 0, 0], toneS: [0.9, 0.92, 1.18], toneH: [1.1, 1.02, 0.88], vigCol: '#381028', bloomCol: '#ffe6b8', scan: 0.28, rim: 0.4, rimCol: '#ffe6b8', shCol: '#6e58f0', shAmt: 0.5, ink: 0.84, inkCol: '#16102a', vig: 0.46, bloom: 0.5, grain: 0.02, cloud: '#eef4ff' },
  dayDim:   { top: '#3a4a78', mid: '#5a6a98', hor: '#9c92aa', glow: '#d28272', glowK: 0.2, hs: '#8e9ac2', hg: '#403840', hi: 0.5, fog: '#6a6082', tint: '#c8c4d0', sat: 0.98, vib: 0.4, gain: [0.98, 1.0, 1.02], lift: [0, 0.004, 0.01], toneS: [1, 0.85, 1.16], toneH: [1.05, 1, 0.92], vigCol: '#2a0818', bloomCol: '#ffb4a4', scan: 0.4, rim: 0.45, rimCol: '#ffb2a2', shCol: '#6240a2', shAmt: 0.5, ink: 0.9, inkCol: '#0c0818', vig: 0.66, bloom: 0.4, grain: 0.026, cloud: '#7a7494' },
  dawn:     { top: '#3a4a9a', mid: '#a870b0', hor: '#ffb890', glow: '#ffd090', glowK: 0.4, hs: '#eac2ba', hg: '#5a4a48', hi: 0.95, fog: '#b89888', tint: '#f4dccc', sat: 1.25, vib: 0.55, gain: [1.05, 0.98, 0.92], lift: [0.01, 0, 0], toneS: [1, 0.88, 1.18], toneH: [1.14, 1.02, 0.84], vigCol: '#40102a', bloomCol: '#ffd6a8', scan: 0.26, rim: 0.4, rimCol: '#ffd0a0', shCol: '#8050c0', shAmt: 0.45, ink: 0.78, inkCol: '#1a0c20', vig: 0.42, bloom: 0.6, grain: 0.018, cloud: '#ffd8e0' },
};
for (const k in LOOK) Object.assign(LIGHTS[k], LOOK[k]);
const cA = new THREE.Color(), cB = new THREE.Color();
const mixC = (a, b, t) => '#' + cA.set(a).lerp(cB.set(b), t).getHexString();
// defaults for the shader-era keys: day (0|1), wear (specks/streaks), dustS (settled dust), ao (corner occlusion), halo (moon/sun glow colour), cloud, dAmb (mote ambient)
for (const k in LIGHTS) LIGHTS[k] = { day: 0, wear: 1, dustS: 0.8, ao: 0.4, halo: '#8fa0d8', cloud: mixC('#1a2030', LIGHTS[k].hor, 0.45), dAmb: 0.12,
  mid: mixC(LIGHTS[k].top, LIGHTS[k].hor, 0.5), glow: LIGHTS[k].hor, glowK: 0.2, vib: 0.5, toneS: [1, 1, 1], toneH: [1, 1, 1], vigCol: '#200818', bloomCol: '#ffffff', scan: 0.3, rim: 0.4, rimCol: '#ffffff', shCol: '#8060ff', shAmt: 0.4, inkCol: '#0b0716', ...LIGHTS[k] };
const DAYMAP = { night: 'day', sick: 'dayIn', candle: 'dayIn', blackout: 'dayDim' };
const presetName = (n) => (dayMode && DAYMAP[n]) || n;
let curL = LIGHTS.night;
function mixL(A, B, t) {
  if (!B || t <= 0) return A;
  const o = {};
  for (const k in A) { const a = A[k], b = B[k]; if (typeof a === 'number') o[k] = a + (b - a) * t; else if (Array.isArray(a)) o[k] = a.map((v, i) => v + (b[i] - v) * t); else if (a && b) o[k] = mixC(a, b, t); else o[k] = t < 0.5 ? a : b; }
  return o;
}
const ambTint = new THREE.Color();
function applyLight(lt) {
  const L = mixL(LIGHTS[presetName(lt.preset)], lt.to ? LIGHTS[presetName(lt.to)] : null, lt.mix || 0); curL = L;
  const target = lt.target || [0, 0, 0];
  skyU.top.value.set(L.top); skyU.hor.value.set(L.hor); skyU.mid.value.set(L.mid); skyU.glow.value.set(L.glow); skyU.glowK.value = L.glowK;
  SH.U.uRimAmt.value = L.rim; SH.U.uRimCol.value.set(L.rimCol); SH.U.uShadowCol.value.set(L.shCol); SH.U.uShadowAmt.value = L.shAmt;
  SH.U.uDay.value = L.day; SH.U.uWearAmt.value = L.wear; SH.U.uDustAmt.value = L.dustS; SH.U.uAOAmt.value = L.ao;
  moon.color.set(L.sun); moon.intensity = L.si * (lt.moon ?? 1);
  const az = L.az * Math.PI / 180, el = Math.max(lt.el ?? L.el, 8) * Math.PI / 180;
  { const s = skyU.uSunDir.value; s.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)); skyU.uSunCol.value.set(L.sun); skyU.uSunAmt.value = L.day; }
  moon.target.position.set(target[0], 0, target[2]);
  moon.position.set(target[0] + Math.cos(el) * Math.sin(az) * 70, Math.sin(el) * 70, target[2] + Math.cos(el) * Math.cos(az) * 70);
  hemi.color.set(L.hs); hemi.groundColor.set(L.hg); hemi.intensity = L.hi * (lt.ambient ?? 1);
  scene.fog.color.set(L.fog); scene.fog.near = L.fogN; scene.fog.far = L.fogF;
  compMat.uniforms.sat.value = L.sat; compMat.uniforms.gain.value.set(...L.gain); compMat.uniforms.lift.value.set(...L.lift);
  compMat.uniforms.vib.value = L.vib; compMat.uniforms.toneS.value.set(...L.toneS); compMat.uniforms.toneH.value.set(...L.toneH);
  compMat.uniforms.vigCol.value.set(L.vigCol); compMat.uniforms.bloomCol.value.set(L.bloomCol); compMat.uniforms.inkCol.value.set(L.inkCol);
  compMat.uniforms.inkAmt.value = L.ink; compMat.uniforms.vig.value = lt.vig ?? L.vig; compMat.uniforms.grainAmt.value = L.grain; compMat.uniforms.bloom.value = L.bloom;
  // practical lights: level = preset multiplier x story multiplier (flicker, blackout)
  const fx = lt.fx || {};
  for (const rec of rig.lights.values()) {
    rec.level = (fx[rec.id] ?? 1) * (dayMode && rig.dayOff.has(rec.id) ? 0.04 : 1);
    if (rec.three) { rec.three.intensity = rec.base * rec.level * (rec.spot ? 3.2 : 1); rec.three.color.copy(rec.color); }
    for (const m of rec.glow) { const base = m.userData.glowBase; m.material.color.copy(base).multiplyScalar(Math.min(1.6, 0.06 + rec.level)); }
  }
  if (rig.key && lt.keyAim) { rig.key.three.position.set(...lt.keyAim.from); rig.key.three.target.position.set(...lt.keyAim.to); rig.key.pos.set(...lt.keyAim.from); }
  const d = 430, disc = !!L.disc;
  moonDisc.visible = moonHalo.visible = disc && lt.moonVisible !== false;
  if (disc) { const p = new THREE.Vector3(cam.position.x + Math.cos(el) * Math.sin(az) * d, Math.sin(el) * d + 6, cam.position.z + Math.cos(el) * Math.cos(az) * d); moonDisc.position.copy(p); moonHalo.position.copy(p).multiplyScalar(1.002); moonDisc.lookAt(cam.position); moonHalo.lookAt(cam.position); moonDisc.material.color.set(L.disc); moonHalo.material.color.set(L.halo); moonHalo.material.opacity = L.day ? 0.4 : 0.22; }
  stars.visible = L.stars > 0.05; stars.material.opacity = L.stars;
  for (const c of clouds) c.material.color.set(L.cloud);
  return ambTint.set(L.tint);
}

// ---------- render ----------
const hidden = [];
function swapForNd(on) {
  if (on) {
    scene.traverse((o) => {
      if (!o.isMesh && !o.isInstancedMesh && !o.isPoints) return;
      if (o.userData.noNd || o.userData.fx || o.isPoints) { if (o.visible) { o.visible = false; hidden.push(o); } return; }
      if (o.userData.savedMat) return;                                  // already swapped (an earlier frame threw): never overwrite the saved original
      o.userData.savedMat = o.material; o.material = o.userData.card ? o.userData.ndMat : ndMat;
    });
    scene.fog = null;
  } else {
    scene.traverse((o) => { if (o.userData.savedMat) { o.material = o.userData.savedMat; o.userData.savedMat = null; } });
    while (hidden.length) hidden.pop().visible = true;
    scene.fog = fogRef;
  }
}
const hooks = { story: null, applyWorld: null, ambient: null };
export const connect = (h) => Object.assign(hooks, h);
const sunCol = new THREE.Color();
function stepDust(f) {
  SH.U.uTime.value = f / FPS;
  SH.updateDust(cam, rig.lights.values(), curL.dust, { amb: curL.dAmb, height: H, sunCol: sunCol.set(curL.sun).multiplyScalar(0.6 * curL.day) });
}
/** draw frame f. opts: {noCards, noUI} (used by the audit and thumbnails) */
window.renderFrame = (F, opts = {}) => {
  const ST = hooks.story;
  const f = ST.timeMap ? ST.timeMap(F) : F;          // freeze-frame / rewind tricks remap the story clock (edit.js)
  const shot = ST.shotAt(f);
  const c = window.camOverride || ST.camAt(f);
  cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.fov = c.fov; cam.updateProjectionMatrix();
  if (c.roll) cam.rotateZ(c.roll * Math.PI / 180);
  cam.updateMatrixWorld();
  const tint = applyLight(ST.lightFor(f));
  drawActors([...(window.ONLY_EXTRA ? [] : ST.actorsAt(f)), ...(window.EXTRA || []), ...(ST.fxAt ? ST.fxAt(f, c) : [])], f, tint, opts.noCards);
  hooks.applyWorld(ST.worldAt(f), f);
  clouds.forEach((cl, i) => { cl.position.x = -180 + i * 40 + f * 0.02; cl.lookAt(cam.position.x, cl.position.y, cam.position.z); });
  stepDust(f);
  renderer.shadowMap.autoUpdate = true;
  renderer.setRenderTarget(colorRT); renderer.setClearColor(0x000000, 1); renderer.render(scene, cam);
  renderer.shadowMap.autoUpdate = false;
  swapForNd(true);
  try { renderer.setRenderTarget(ndRT); renderer.setClearColor(new THREE.Color(0.5, 0.5, 1.0), 1.0); renderer.clear(); renderer.render(scene, cam); }
  finally { swapForNd(false); }
  renderer.setClearColor(0x000000, 1);
  const post = ST.postAt ? ST.postAt(f) : {};
  const U = compMat.uniforms;
  U.flash.value = post.flash ?? (ST.flashAt ? ST.flashAt(f) : 0); U.flashCol.value.set(post.flashCol || '#ffffff');
  U.time.value = SH.U.uTime.value; U.dread.value = post.dread ?? 0; crtU.time.value = SH.U.uTime.value; crtU.dread.value = post.dread ?? 0; crtU.scan.value = post.scan ?? curL.scan;
  U.expo.value = post.expo ?? 1; U.tear.value = post.tear ?? 0; U.seed.value = (f % 97) + 1; U.aber.value = post.aber ?? 0.0012;
  quad.material = compMat; renderer.setRenderTarget(compRT); renderer.render(qScene, qCam);
  const d = ST.dofAt(f, cam);
  if (d.cInf > 0.3) { dofMat.uniforms.focus.value = d.focus; dofMat.uniforms.cInf.value = d.cInf; quad.material = dofMat; } else quad.material = blitMat;
  renderer.setRenderTarget(null); renderer.render(qScene, qCam);
  if (!opts.noUI && !window.noUI && ST.uiAt && drawUI) {
    uiG.clearRect(0, 0, W, H); drawUI(uiG, ST.uiAt(f), f, W, H); uiTex.needsUpdate = true;
    renderer.autoClear = false; renderer.render(uiScene, qCam); renderer.autoClear = true;
  }
  return shot ? shot.name : '';
};

// ---------- scene statistics (tools/scene_audit.mjs) ----------
const frustum = new THREE.Frustum(), pm = new THREE.Matrix4();
/** renders frame f without characters and measures how detailed the 3D set looks from the camera */
window.sceneStats = (f) => {
  window.renderFrame(f, { noCards: true, noUI: true });
  scene.updateMatrixWorld(true);
  pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(pm);
  let meshes = 0, decals = 0; const kinds = new Set(), mats = new Set(), tex = new Set(); let tris = 0;
  scene.traverse((o) => {
    if (!o.isMesh || !o.visible || o === sky || o.userData.card) return;
    let p = o, vis = true; while (p) { if (!p.visible) { vis = false; break; } p = p.parent; }
    if (!vis || !frustum.intersectsObject(o)) return;
    if (o.userData.decal) { decals++; return; }
    if (o.userData.noNd) return;
    meshes++; for (const mt of Array.isArray(o.material) ? o.material : [o.material]) { mats.add(mt.uuid); if (mt.map) tex.add(mt.map.uuid); }
    tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    let g = o; while (g && !g.userData.kind) g = g.parent; if (g) kinds.add(g.userData.kind);
  });
  let lights = 0; for (const rec of rig.lights.values()) { if (rec.level * rec.base < 0.15) continue; const p = rec.pos.clone().project(cam); if (p.z < 1 && Math.abs(p.x) < 1.6 && Math.abs(p.y) < 1.6 || rec.pos.distanceTo(cam.position) < rec.dist) lights++; }
  // image stats on the world-only frame
  const w = 216, h = 384, t = PT.cv(w, h), g = t.getContext('2d'); g.drawImage(renderer.domElement, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h).data, B = 12; let flat = 0, voidB = 0, blocks = 0, edge = 0;
  for (let by = 0; by < h; by += B) for (let bx = 0; bx < w; bx += B) {
    let s = 0, s2 = 0, n = 0;
    for (let y = by; y < by + B; y++) for (let x = bx; x < bx + B; x++) { const i = (y * w + x) * 4, l = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]; s += l; s2 += l * l; n++; }
    const mean = s / n, sd = Math.sqrt(Math.max(0, s2 / n - mean * mean)); blocks++;
    if (mean < 20) voidB++; else if (sd < 2.2) flat++; if (sd > 6) edge++;
  }
  return { meshes, kinds: kinds.size, decals, materials: mats.size, textures: tex.size, lights, tris: Math.round(tris), flat: +(flat / blocks).toFixed(3), void: +(voidB / blocks).toFixed(3), busy: +(edge / blocks).toFixed(3) };
};
window.ready = false;
