// Shader library: real GLSL for the things that used to be painted bitmaps or flat points.
// Standalone (imports only three). engine.js wires it up; dress.js/world.js call the small API at the bottom.
//
//   1. WEAR     patch for every toon material: world-space dust, fly-specks, plaster flecks, drip streaks, mottling and
//               corner ambient occlusion. Needs no UVs, so it works on any prop. Strength comes from the light preset.
//   2. DUST     GPU dust motes: world-anchored (real parallax), lit by the practical lights and sun shafts, twinkle + glints.
//   3. BEAM     volumetric light shaft material (window sun, lamp cones, flashlight) with drifting dust inside.
//   4. shaderMat()  helper to write your own full shader (shared noise library + shared uniforms).
// How to extend it: references/SHADERS.md
import * as THREE from './three.module.js';

// ---------------------------------------------------------------- shared uniforms (engine updates these once per frame)
export const U = {
  uTime: { value: 0 },        // seconds (frame / 30)
  uDay: { value: 0 },         // 0 night .. 1 day
  uWearAmt: { value: 1 },     // strength of specks / streaks / mottling
  uDustAmt: { value: 0.8 },   // strength of settled dust on up-facing surfaces and low walls
  uAOAmt: { value: 0.4 },     // strength of corner occlusion
  uRimAmt: { value: 0.0 },    // toon rim light strength (engine sets it from the light preset)
  uRimCol: { value: new THREE.Color('#ffffff') },     // rim light colour
  uShadowCol: { value: new THREE.Color('#ffffff') },  // colour shadows drift toward (saturated, not grey)
  uShadowAmt: { value: 0.0 },                         // how strongly
};
const ROOMS = 6;
const roomA = Array.from({ length: ROOMS }, () => new THREE.Vector4(0, 0, 0, 0));   // x0, x1, z0, z1
const roomH = new Float32Array(ROOMS);                                               // ceiling height (0 = unused)
const rooms = [];
/** register a room's inner volume so every surface inside gets corner ambient occlusion. dress.room() does this for you. */
export function registerRoom(x0, x1, z0, z1, h = 2.8) {
  if (rooms.length >= ROOMS) { console.warn('shaders: more than ' + ROOMS + ' rooms registered, ignoring the extra one'); return; }
  rooms.push({ x0, x1, z0, z1, h }); const i = rooms.length - 1; roomA[i].set(x0, x1, z0, z1); roomH[i] = h;
}

// ---------------------------------------------------------------- GLSL noise library (prepended to every shader made here)
export const GLSL_NOISE = /* glsl */`
float wHash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float wNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(wHash(i), wHash(i + vec2(1,0)), f.x), mix(wHash(i + vec2(0,1)), wHash(i + vec2(1,1)), f.x), f.y); }
float wFbm(vec2 p){ float a = .5, s = 0.; for(int i = 0; i < 3; i++){ s += a * wNoise(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
// sparse soft round dots on a jittered grid: density = share of filled cells, rad = dot radius in cell units (<= .3)
float wSpecks(vec2 p, float density, float rad, float seed){
  vec2 g = floor(p), f = fract(p) - .5;
  if(wHash(g + seed) > density) return 0.;
  vec2 j = (vec2(wHash(g*1.7 + seed + 3.1), wHash(g*2.3 + seed + 7.7)) - .5) * .5;
  float rr = rad * (.4 + .6 * wHash(g + seed + 11.3));
  return 1. - smoothstep(rr * .55, rr, length(f - j));
}
`;

// ---------------------------------------------------------------- 1. WEAR: patch for MeshToonMaterial
const WEAR_VERT_PARS = `varying vec3 vWP; varying vec3 vWN;\n`;
const WEAR_VERT_MAIN = `vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);\n`;
const WEAR_FRAG_PARS = GLSL_NOISE + /* glsl */`
varying vec3 vWP; varying vec3 vWN;
uniform float uTime, uDay, uWearAmt, uDustAmt, uAOAmt, uWearK, uRimAmt, uShadowAmt; uniform vec3 uRimCol, uShadowCol;
uniform vec4 uRoomA[${ROOMS}]; uniform float uRoomH[${ROOMS}];
// corner occlusion: distance to the OTHER planes of every room we are inside (floor, ceiling, neighbouring walls)
float wAO(vec3 p, vec3 n){
  float ao = 1.; vec3 an = abs(n);
  for(int i = 0; i < ${ROOMS}; i++){
    float h = uRoomH[i]; if(h <= 0.) continue;
    vec4 r = uRoomA[i];
    if(p.x < r.x - .25 || p.x > r.y + .25 || p.z < r.z - .25 || p.z > r.w + .25 || p.y < -.15 || p.y > h + .25) continue;
    float d = 9.;
    if(an.y < .7) d = min(d, min(max(p.y, 0.), max(h - p.y, 0.)));
    if(an.x < .7) d = min(d, min(abs(p.x - r.x), abs(r.y - p.x)));
    if(an.z < .7) d = min(d, min(abs(p.z - r.z), abs(r.w - p.z)));
    ao *= 1. - uAOAmt * exp(-d * 3.4);
  }
  return ao;
}
vec3 wearColor(vec3 col, vec3 wp3, vec3 n){
  float dist = length(wp3 - cameraPosition);
  float near = 1. - smoothstep(9., 24., dist);            // fine detail fades with distance (no shimmer far away)
  vec3 an = abs(n);
  vec2 wp = an.y > .6 ? wp3.xz : (an.x > an.z ? wp3.zy : wp3.xy);   // world-space planar projection: no UVs needed
  float wall = 1. - smoothstep(.45, .8, an.y);
  float up = smoothstep(.55, .95, n.y);
  float patchLo = wFbm(wp * 1.1 + 3.7);                    // ~1 m patches: where dirt gathers
  float patchHi = wFbm(wp * 6.3 + 9.1);
  float K = uWearK * uWearAmt;

  // settled dust: horizontal surfaces + a rising line low on walls, always patchy
  float low = 1. - smoothstep(.05, 1.0, wp3.y);
  float dust = (up * (.5 + .5 * patchHi) + wall * low * .35 * patchLo) * uDustAmt * uWearK;
  // dust now LIGHTENS the surface's own hue (chalky cartoon highlight) instead of washing it to grey-beige
  vec3 dustCol = mix(col * 1.28 + vec3(.035), mix(vec3(.50, .47, .41), vec3(.74, .70, .62), uDay), .18);
  col = mix(col, dustCol, clamp(dust, 0., .5));

  // water runs from above: long vertical streaks on walls, strongest near the ceiling
  float sx = wp.x * 8. + wNoise(vec2(wp.x * 1.7, 4.)) * 5.;
  float streak = smoothstep(.6, .82, wNoise(vec2(sx, wp.y * .32)));
  float fromTop = smoothstep(.4, 2.6, wp3.y);
  col *= 1. - streak * fromTop * wall * (.30 + .25 * patchLo) * K;

  // specks: fly dirt (dark), plaster flecks (light), chipped flakes (dark, bigger)
  float cl = .35 + .85 * patchLo;
  float dk = wSpecks(wp * 52., .18, .26, 1.) * cl + wSpecks(wp * 23., .08, .28, 5.) * cl * .8;
  float lt = wSpecks(wp * 31., .10, .26, 9.) * (.4 + patchHi);
  float fl = wSpecks(wp * 7., .035, .30, 13.) * patchLo;
  col *= 1. - clamp(dk * .46 + fl * .42, 0., .6) * K * near;   // fewer, cleaner flecks: reads as ink spatter, not grime
  col = mix(col, col * 1.3 + vec3(.04), clamp(lt, 0., 1.) * .5 * K * near);

  // micro mottling so flat colour never reads flat up close
  col *= 1. + (wNoise(wp * 41.) - .5) * .10 * K * near + (wNoise(wp * 3.3 + 7.) - .5) * .10 * K;
  // CLOSE-UP (v0.10): within ~4 m the surface grows extra fine grain, hairline scratches and tiny chips, so an insert shot of a desk, a door or a wall
  // is not a blurry flat texture. Same ink-speckle language as above, just finer; it fades out by 4 m so wide shots do not shimmer.
  float close = 1. - smoothstep(1.2, 4.2, dist);
  if(close > .01){
    float grain = wNoise(wp * 170.) - .5, grain2 = wNoise(wp * 460.) - .5;
    col *= 1. + (grain * .16 + grain2 * .1) * close * K;
    float scr = smoothstep(.80, .83, wNoise(vec2(wp.x * 95. + wNoise(wp * 9.) * 3., wp.y * 4.)));
    float scr2 = smoothstep(.82, .85, wNoise(vec2(wp.y * 80. + 7., wp.x * 5.)));
    col *= 1. - (scr * .20 + scr2 * .14) * close * K;
    col = mix(col, col * 1.35 + vec3(.03), clamp(wSpecks(wp * 120., .05, .3, 21.), 0., 1.) * .5 * close * K);   // pale chips
    col *= 1. - clamp(wSpecks(wp * 210., .05, .3, 17.), 0., 1.) * .28 * close * K;                                  // pin-prick pits
  }
  col *= wAO(wp3, n);
  return col;
}
`;
/** patch a MeshToonMaterial in place. k = how much wear it gets (large textured surfaces 1, small coloured props lower). */
export function patchWear(mat, k = 1) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = U.uTime; shader.uniforms.uDay = U.uDay; shader.uniforms.uWearAmt = U.uWearAmt; shader.uniforms.uDustAmt = U.uDustAmt; shader.uniforms.uAOAmt = U.uAOAmt;
    shader.uniforms.uRimAmt = U.uRimAmt; shader.uniforms.uRimCol = U.uRimCol; shader.uniforms.uShadowCol = U.uShadowCol; shader.uniforms.uShadowAmt = U.uShadowAmt;
    shader.uniforms.uWearK = { value: k }; shader.uniforms.uRoomA = { value: roomA }; shader.uniforms.uRoomH = { value: roomH };
    const need = (src, from, to) => { if (!src.includes(from)) console.warn('shaders: patch point missing ' + from); return src.replace(from, to); };
    shader.vertexShader = need(shader.vertexShader, '#include <common>', '#include <common>\n' + WEAR_VERT_PARS);
    shader.vertexShader = need(shader.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\n' + WEAR_VERT_MAIN);
    shader.fragmentShader = need(shader.fragmentShader, '#include <common>', '#include <common>\n' + WEAR_FRAG_PARS);
    shader.fragmentShader = need(shader.fragmentShader, '#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb = wearColor(diffuseColor.rgb, vWP, normalize(vWN));');
    // cartoon finish on the LIT result: coloured shadows (never grey) + a soft rim light that separates shapes from the dark
    shader.fragmentShader = need(shader.fragmentShader, '#include <opaque_fragment>', `
  {
    float lumO = dot(outgoingLight, vec3(.2126, .7152, .0722));
    float shd = 1. - smoothstep(.015, .30, lumO);                                   // 1 in the dark parts
    outgoingLight = mix(outgoingLight, outgoingLight * uShadowCol * 2.4 + uShadowCol * .012, shd * uShadowAmt);
    float fr = pow(1. - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0., 1.), 2.4);
    outgoingLight += uRimCol * fr * uRimAmt * (.25 + 1.6 * smoothstep(0., .25, lumO));   // rim only where there is some light to catch
  }
  #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'wear3';
  mat.userData.wear = true;
  return mat;
}

// ---------------------------------------------------------------- 2. DUST motes
const shafts = [];   // {a, b, r, mesh}: dust inside a visible shaft glows
/** tell the dust system about a light shaft so motes inside it light up. beamMesh visibility is respected. */
export function addShaft(a, b, r, mesh = null) { shafts.push({ a: new THREE.Vector3(...a), b: new THREE.Vector3(...b), r, mesh }); }
const NL = 8, NS = 4;
const dustU = {
  uTime: U.uTime, uDay: U.uDay,
  uCam: { value: new THREE.Vector3() }, uCenter: { value: new THREE.Vector3() }, uVol: { value: new THREE.Vector3(11, 4.2, 11) },
  uScale: { value: 2600 }, uOpacity: { value: 0 }, uAmb: { value: 0.12 }, uSizeK: { value: 1 }, uYMax: { value: 3.0 },
  uL: { value: Array.from({ length: NL }, () => new THREE.Vector4()) }, uLC: { value: Array.from({ length: NL }, () => new THREE.Vector3()) },
  uShA: { value: Array.from({ length: NS }, () => new THREE.Vector4()) }, uShB: { value: Array.from({ length: NS }, () => new THREE.Vector3()) }, uShC: { value: new THREE.Vector3(1, .95, .8) },
};
// v8 dust: three kinds of motes in one draw call. FINE = sharp sparkles that glint, MID = soft drifting flecks with a star glint,
// BOKEH = a few big out-of-focus discs close to the lens. They ride slow air currents (swirl + a gust that comes and goes), rise in
// warm light, and glow most when they sit between the camera and a lamp (forward scatter), so a shaft of light has real depth.
const DUST_VERT = /* glsl */`
attribute vec4 aRnd;
uniform float uTime, uDay, uScale, uOpacity, uAmb, uSizeK, uYMax; uniform vec3 uCam, uCenter, uVol, uShC;
uniform vec4 uL[${NL}]; uniform vec3 uLC[${NL}]; uniform vec4 uShA[${NS}]; uniform vec3 uShB[${NS}];
varying float vA; varying vec3 vCol; varying float vKind; varying float vGlint; varying float vRot;
float segDist(vec3 p, vec3 a, vec3 b){ vec3 ab = b - a; float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-4), 0., 1.); return length(p - (a + ab * t)); }
void main(){
  float t = uTime;
  float k = fract(aRnd.w * 13.37 + aRnd.x * 5.1);
  float kind = k < .66 ? 0. : (k < .94 ? 1. : 2.);                      // 0 fine, 1 mid, 2 bokeh
  float lite = kind == 0. ? 1.0 : (kind == 1. ? .7 : .35);              // big motes drift slower, small ones jitter more
  // air currents: slow swirl per mote + a shared gust that rises and fades
  float gust = .5 + .5 * sin(t * .21 + 1.3) * sin(t * .067);
  vec3 wind = vec3(.05 + .22 * gust, .0, -.03 - .10 * gust) * t;
  vec3 swirl = vec3(sin(t * (.21 + .3 * aRnd.y) * lite + aRnd.w * 17.) * .42, sin(t * .33 * lite + aRnd.x * 31.) * .16 + t * .012, cos(t * (.17 + .3 * aRnd.z) * lite + aRnd.w * 9.) * .42) * lite;
  vec3 jit = vec3(sin(t * 3.1 + aRnd.x * 90.), sin(t * 2.3 + aRnd.y * 70.), sin(t * 2.7 + aRnd.z * 80.)) * .006 * (1. - .6 * kind);
  vec3 rel = mod(aRnd.xyz * uVol + wind * (.35 + .65 * lite) + swirl + jit - uCenter + uVol*.5, uVol) - uVol*.5;
  vec3 wp = uCenter + rel;
  vec3 q = abs(rel / uVol) * 2.;
  float edge = 1. - smoothstep(.72, 1., max(q.x, max(q.y, q.z)));
  float yfade = smoothstep(.03, .35, wp.y) * (1. - smoothstep(uYMax - .5, uYMax, wp.y));
  vec4 mv = viewMatrix * vec4(wp, 1.);
  float dist = -mv.z;
  float r1 = fract(aRnd.w * 7.31 + aRnd.x * 3.7);
  float sz = kind == 0. ? mix(.0030, .0085, pow(r1, 2.4)) : (kind == 1. ? mix(.010, .020, r1) : mix(.030, .060, r1));
  float px = clamp(sz * uSizeK * uScale / max(dist, .1), kind == 0. ? 1.5 : 3., kind == 2. ? 70. : 22.);
  gl_PointSize = px;
  vec3 view = normalize(wp - uCam);
  vec3 L = vec3(uAmb);
  for(int i = 0; i < ${NL}; i++){ float r = uL[i].w; if(r <= 0.) continue; vec3 dv = uL[i].xyz - wp; float d = length(dv);
    float fs = .55 + 1.1 * pow(max(dot(dv / max(d, .01), view), 0.), 2.);                 // forward scatter: motes between you and a lamp glow
    L += uLC[i] * fs / (1. + pow(d / (r*.34), 2.)); }
  float lit = 0.;
  for(int i = 0; i < ${NS}; i++){ float r = uShA[i].w; if(r <= 0.) continue; float d = segDist(wp, uShA[i].xyz, uShB[i]); float w = (1. - smoothstep(r*.45, r, d)); lit += w; L += uShC * w * 1.9; }
  float tw = .60 + .40 * sin(t*(1.1 + 2.6*aRnd.z) + aRnd.w*40.);
  float glint = pow(max(sin(t*(.55 + .5 * aRnd.y) + aRnd.x*60. + aRnd.z*10.), 0.), 16.) * (kind == 0. ? 2.2 : 1.2);
  vGlint = glint * (kind == 2. ? 0. : 1.);
  vCol = L * (tw + glint) * mix(vec3(1., .95, .84), vec3(1., .98, .92), uDay);
  float kindA = kind == 0. ? 1. : (kind == 1. ? .6 : .22);
  vA = uOpacity * 2.6 * kindA * edge * yfade * (1. - smoothstep(14., 26., dist)) * smoothstep(.25, 1.4, dist) * clamp(5. / px, .3, 1.) * (1. + .6 * min(lit, 1.));
  if(kind == 2.) vA *= smoothstep(.5, 1.4, dist) * (1. - smoothstep(3.5, 6., dist));  // bokeh only near the lens
  vKind = kind; vRot = aRnd.x * 6.28;
  vCol = clamp(vCol, 0., 3.); if(!(vA >= 0.) || !(vCol.x >= 0.) || !(dist > 0.)){ vA = 0.; vCol = vec3(0.); }   // never emit NaN/negative into the half-float buffer
  gl_Position = projectionMatrix * mv;
}`;
const DUST_FRAG = /* glsl */`
varying float vA; varying vec3 vCol; varying float vKind; varying float vGlint; varying float vRot;
void main(){
  vec2 p = gl_PointCoord - .5; float d = length(p) * 2.;
  float core = 1. - smoothstep(.12, 1., d); core *= core;
  float a = core;
  if(vKind > 1.5){                                        // bokeh: flat disc, brighter rim, soft edge
    float disc = 1. - smoothstep(.80, 1., d), rim = smoothstep(.45, .88, d) * disc;
    a = disc * (.45 + 1.1 * rim);
  } else if(vKind > .5){                                  // mid fleck: soft blob + faint star glint
    float c = cos(vRot), s = sin(vRot); vec2 r = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
    float star = exp(-abs(r.x) * 22.) * exp(-abs(r.y) * 2.6) + exp(-abs(r.y) * 22.) * exp(-abs(r.x) * 2.6);
    a = core * .8 + star * vGlint * .9;
  } else a = core + vGlint * .25 * exp(-d * 3.);
  if(a * vA < .004) discard;
  gl_FragColor = vec4(vCol, a * vA);
}`;
export function makeDust(count = 4200) {
  const g = new THREE.BufferGeometry(), r = new Float32Array(count * 4), pos = new Float32Array(count * 3);
  let s = 12345; const rn = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < count * 4; i++) r[i] = rn();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aRnd', new THREE.BufferAttribute(r, 4));
  const m = new THREE.ShaderMaterial({ uniforms: dustU, vertexShader: DUST_VERT, fragmentShader: DUST_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.userData.noNd = true; return pts;
}
const tmpV = new THREE.Vector3();
/** per-frame: camera, lights (from rig.lights), shafts, opacity. lights = iterable of {pos, color, level, base, dist} */
export function updateDust(cam, lights, opacity, o = {}) {
  dustU.uOpacity.value = opacity; dustU.uAmb.value = o.amb ?? 0.12; dustU.uSizeK.value = o.size ?? 1;
  dustU.uCam.value.copy(cam.position);
  cam.getWorldDirection(tmpV); dustU.uCenter.value.copy(cam.position).addScaledVector(tmpV, dustU.uVol.value.z * 0.28);
  dustU.uScale.value = (o.height ?? 1920) / (2 * Math.tan(cam.fov * Math.PI / 360));
  const L = dustU.uL.value, C = dustU.uLC.value; let n = 0;
  const list = [...lights].filter((l) => l.level * l.base > 0.05).map((l) => ({ l, d: l.pos.distanceToSquared(cam.position) })).sort((p, q) => p.d - q.d);
  for (const { l } of list) { if (n >= NL) break; L[n].set(l.pos.x, l.pos.y, l.pos.z, l.dist); const k = Math.min(1.5, l.level * l.base * 0.11); C[n].set(l.color.r * k, l.color.g * k, l.color.b * k); n++; }
  for (; n < NL; n++) { L[n].w = 0; }
  let m = 0;
  for (const sh of shafts) { if (m >= NS) break; if (sh.mesh && !sh.mesh.visible) continue; dustU.uShA.value[m].set(sh.a.x, sh.a.y, sh.a.z, sh.r); dustU.uShB.value[m].copy(sh.b); m++; }
  for (; m < NS; m++) dustU.uShA.value[m].w = 0;
  if (o.sunCol) dustU.uShC.value.copy(o.sunCol);
}

// ---------------------------------------------------------------- 3. BEAM: volumetric shaft (cylinder, uv.y 1 at the source, 0 at the far end)
export function beamMaterial(color = '#cfe0ff', opacity = 0.3) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uCol: { value: new THREE.Color(color) }, uOp: { value: opacity } },
    vertexShader: `varying vec2 vUv; varying vec3 vWP; varying vec3 vWN; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; vWN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: GLSL_NOISE + /* glsl */`
uniform float uTime, uOp; uniform vec3 uCol; varying vec2 vUv; varying vec3 vWP; varying vec3 vWN;
void main(){
  float along = 1. - vUv.y;
  vec3 V = normalize(cameraPosition - vWP);
  float rim = pow(abs(dot(normalize(vWN), V)), 1.4);                // centre of the tube bright, silhouette edges fade: reads as volume
  float fade = smoothstep(0., .07, along) * (1. - smoothstep(.45, 1., along));
  float ang = vUv.x * 6.2832;
  float rays = .72 + .28 * sin(ang * 5. + sin(ang * 3. + uTime * .25) * 1.3 + along * 2.);
  float mote = .7 + .6 * wNoise(vec2(vUv.x * 14. + uTime * .06, along * 7. - uTime * .10));
  float breathe = .92 + .08 * sin(uTime * .9 + along * 3.);
  float a = uOp * fade * rim * rays * mote * breathe;
  gl_FragColor = vec4(uCol * a, a);
}`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
  });
}

// ---------------------------------------------------------------- 4. write your own: shaderMat({frag, vert?, uniforms, additive, transparent, side})
const custom = new Set();
/** A full ShaderMaterial with the shared noise library + shared uniforms (uTime, uDay) prepended to the fragment shader.
 *  Default vertex shader gives you vUv, vWP (world pos), vWN (world normal). Your fragment must write gl_FragColor.
 *  Per-frame uniforms: set material.uniforms.x.value yourself in world.applyWorld(). Example in references/SHADERS.md. */
export function shaderMat({ frag, vert = null, uniforms = {}, additive = false, transparent = false, side = THREE.FrontSide, depthWrite = true }) {
  const head = GLSL_NOISE + 'uniform float uTime, uDay; varying vec2 vUv; varying vec3 vWP; varying vec3 vWN;\n';
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uDay: U.uDay, ...uniforms },
    vertexShader: vert || `varying vec2 vUv; varying vec3 vWP; varying vec3 vWN; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; vWN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: head + frag, transparent: transparent || additive, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, side, depthWrite: additive ? false : depthWrite, fog: false,
  });
  custom.add(m); return m;
}
