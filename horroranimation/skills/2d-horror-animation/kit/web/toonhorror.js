// toonhorror.js (v0.16): plain three.js port of the md's "ToonHorrorMaterial" + "ToonObject" (references/UNIVERSAL-MONSTER-PROMPT.md, "Plugin Implementation").
// Anything that must be 3D is still DRAWN in 2D: 2-4 flat colour bands, one hard highlight, banded inner glow for thin material, painted detail texture, fear desaturation,
// and an inverted-hull ink outline whose thickness should match the 2D linework.
// toonObject(geometry, { lit, mid, shadow, core, detail, glowPos, glowStrength, fear, outline, breathe }) -> THREE.Group; call group.userData.tick(t, fear) each frame.
import * as THREE from './three.module.js';

const VERT = `varying vec3 vNormalW; varying vec3 vPosW; varying vec2 vUv;
void main() { vUv = uv; vNormalW = normalize(mat3(modelMatrix) * normal); vPosW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vPosW, 1.0); }`;
const FRAG = `uniform vec3 uLit, uMid, uShadow, uCore, uLightDir, uGlow, uGlowPos;
uniform float uHighlightCut, uGlowRadius, uGlowStrength, uDetailStrength, uFear; uniform sampler2D uDetail;
varying vec3 vNormalW; varying vec3 vPosW; varying vec2 vUv;
void main() {
  vec3 n = normalize(vNormalW), l = normalize(uLightDir); float ndl = dot(n, l) * 0.5 + 0.5;
  vec3 col = uCore; if (ndl > 0.30) col = uShadow; if (ndl > 0.52) col = uMid; if (ndl > 0.70) col = uLit;            // flat bands, no gradients
  vec3 v = normalize(cameraPosition - vPosW), h = normalize(l + v); if (dot(n, h) > uHighlightCut) col = mix(col, vec3(1.0), 0.55);   // one hard highlight
  float g = 1.0 - smoothstep(uGlowRadius * 0.55, uGlowRadius, distance(vPosW, uGlowPos)); g = floor(g * 3.0) / 3.0; col = mix(col, uGlow, g * uGlowStrength);   // banded inner glow
  vec4 det = texture2D(uDetail, vUv); col = mix(col, col * det.rgb, det.a * uDetailStrength);                        // painted seams, dirt, scratches
  float grey = dot(col, vec3(0.3, 0.59, 0.11)); col = mix(col, vec3(grey) * 0.8, uFear * 0.45);                      // fear drains colour
  gl_FragColor = vec4(col, 1.0);
}`;
const BLANK = (() => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 0]), 1, 1); t.needsUpdate = true; return t; })();

export function toonHorrorMaterial(o = {}) {
  const C = (c, d) => new THREE.Color(c ?? d);
  return new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG,
    uniforms: {
      uLit: { value: C(o.lit, '#7fb8e8') }, uMid: { value: C(o.mid, '#3f6ea8') }, uShadow: { value: C(o.shadow, '#1c2f52') }, uCore: { value: C(o.core, '#0b1322') },
      uLightDir: { value: new THREE.Vector3(...(o.lightDir ?? [0.4, 0.8, 0.3])) }, uHighlightCut: { value: o.highlightCut ?? 0.86 },
      uGlow: { value: C(o.glow, '#ffb15c') }, uGlowPos: { value: new THREE.Vector3(...(o.glowPos ?? [0, 0.6, 0])) }, uGlowRadius: { value: 1.4 }, uGlowStrength: { value: o.glowStrength ?? 0 },
      uDetail: { value: o.detail ?? BLANK }, uDetailStrength: { value: o.detail ? 0.9 : 0 }, uFear: { value: o.fear ?? 0 },
    },
  });
}

export function toonObject(geometry, o = {}) {
  const grp = new THREE.Group(), mat = toonHorrorMaterial(o);
  const hull = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: '#0a0a0f', side: THREE.BackSide })); hull.scale.setScalar(1 + (o.outline ?? 0.035));   // ink outline: inverted hull
  grp.add(hull, new THREE.Mesh(geometry, mat));
  if (o.position) grp.position.set(...o.position);
  grp.userData.tick = (t, fear = 0) => {
    mat.uniforms.uFear.value = fear;
    if (mat.uniforms.uGlowStrength.value > 0) mat.uniforms.uGlowRadius.value = 1.2 + Math.floor((Math.sin(t * 9) * 0.5 + 0.5) * 3) / 3 * 0.35 + fear * 0.3;   // stepped flicker stays drawn
    if (o.breathe) { const s = 1 + Math.max(0, Math.sin(t * 0.8)) * 0.012 * (1 + fear * 3); grp.scale.set(s, 1, s); }                                              // something inside inhales
  };
  grp.userData.material = mat;
  return grp;
}
