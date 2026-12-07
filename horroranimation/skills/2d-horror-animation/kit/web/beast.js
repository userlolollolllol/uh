// beast.js (v0.12): ANY monster. A spec describes the creature (body plan, head, eyes, skin, horns, tentacles, wings...) and the sprite draws it from every camera angle.
//   A.push(beastActor('thing', 'kraken', [x,0,z], { heading, t: f/30 }))            // preset name from BESTIARY
//   A.push(beastActor('thing', { plan:'tentacle', skin:'#3a5a4a', tentacles:{n:9} }, [x,0,z], { heading, t: f/30 }))   // or your own spec
// Spec fields are listed in references/MONSTERS.md. t = seconds (tentacles writhe, bodies breathe). walk = radians (legs swing when it moves).
import { defineSprite } from './sprites.js';
import { Scene, rng, add, sub, mul, dot, cross, norm, vlen, lerp, mix, lighten, darken, rgba, smoothPts, TAU } from './beast3d.js';
import { INK } from './toonbase.js';

import { BESTIARY } from './bestiary.js';
export { BESTIARY };

// ------------------------------------------------------------------ spec normalisation
const BUILD = { lean: { tw: 0.85, lw: 0.8, bel: 0, lean: 0.08 }, average: { tw: 1, lw: 1, bel: 0, lean: 0.05 }, bulky: { tw: 1.45, lw: 1.4, bel: 0.2, lean: 0.12 }, hunched: { tw: 1, lw: 1, bel: 0, lean: 0.45 }, bloated: { tw: 1.3, lw: 1.1, bel: 1, lean: 0.1 }, gaunt: { tw: 0.62, lw: 0.62, bel: 0, lean: 0.14 } };
export function normSpec(s) {
  if (typeof s === 'string') s = BESTIARY[s] || {};
  if (s.preset) s = { ...BESTIARY[s.preset], ...s };
  const o = { plan: 'biped', height: 2, build: 'average', skin: '#5a7a52', pattern: 'smooth', head: 'human', mouth: 'grin', teeth: 'few', horns: 'none', ears: 'none', hands: 'claws', legStyle: 'plantigrade', tail: 'none', wings: 'none', garb: 'none', pose: 'stand', seed: 1, arms: 2, legs: 2, ...s };
  if (o.rim === undefined) o.rim = '#ffffff'; if (o.rim === false) o.rim = null; if (o.detail === undefined) o.detail = 1; if (o.dread === undefined) o.dread = 1; if (o.dread) o.skin = darken(o.skin, 0.16 * Math.min(o.dread, 2));
  o.belly = o.belly || lighten(o.skin, 0.3); o.dark = o.dark || darken(o.skin, 0.5); o.accent = o.accent || '#c23a3a'; o.horn = o.horn || '#d8cfb0'; o.garbCol = o.garbCol || '#3a3040';
  const E = typeof o.eyes === 'number' ? { n: o.eyes } : (o.eyes || {});
  o.eyes = { n: 2, col: '#ffd23a', pupil: 'slit', size: 1, glow: true, layout: 'auto', ...E };
  o.tentacles = o.tentacles === undefined ? null : (typeof o.tentacles === 'number' ? { n: o.tentacles } : o.tentacles);
  return o;
}

// ------------------------------------------------------------------ skin
function scatter(e, n, rr, fn) { for (let i = 0; i < n; i++) { const lat = Math.asin(1 - 2 * (i + 0.5) / n), lon = i * 2.39996 + rr() * 0.4, k = rr(); e.add(lon, lat, (g, K, nz) => fn(g, K, nz, k, i)); } }
function skinTex(sp, o = {}) {
  return (e) => {
    const rr = rng(sp.seed * 7 + e.c[0] * 13 + e.c[1] * 5 + e.c[2] * 3), avg = (e.r[0] + e.r[1] + e.r[2]) / 3, big = avg > 0.05 * sp.height, pat = o.pat ?? sp.pattern;
    if (o.belly) e.add(0, o.belly, (g) => { g.fillStyle = sp.belly; g.beginPath(); g.ellipse(0, 0, e.r[0] * 0.62, e.r[1] * 0.78, 0, 0, TAU); g.fill(); }, 0.2);
    if (big && sp.detail) {   // v0.13 detail layer on every large body part
      const dl = sp.detail, N = Math.round(5 * dl);
      scatter(e, 14, rr, (g, K, nz, k) => { const s = avg * (0.12 + k * 0.2); const gr = g.createRadialGradient(0, 0, 0, 0, 0, s); gr.addColorStop(0, rgba(k > 0.5 ? sp.dark : '#6a3a5a', 0.22)); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, s, 0, TAU); g.fill(); });   // bruising / mottling
      for (let i = 0; i < N; i++) { let lon = rr() * TAU, lat = rr() * 1.5 - 0.75; const ll = [[lon, lat]]; for (let k = 0; k < 8; k++) { lon += (rr() - 0.5) * 0.45; lat += (rr() - 0.5) * 0.38; ll.push([lon, lat]); } e.curve(ll, { w: 2.2, col: '#4a3a6a', alpha: 0.5 }); }   // veins
      for (let i = 0; i < 2 * dl; i++) { const lon = rr() * TAU, lat = rr() * 1.3 - 0.65, L = avg * (0.35 + rr() * 0.4), a = rr() * 3; e.add(lon, lat, (g, K) => { g.lineWidth = 3.2 / K; g.strokeStyle = rgba('#5a1520', 0.9); g.beginPath(); g.moveTo(-Math.cos(a) * L / 2, -Math.sin(a) * L / 2); g.lineTo(Math.cos(a) * L / 2, Math.sin(a) * L / 2); g.stroke(); g.lineWidth = 1.2 / K; g.strokeStyle = rgba(INK, 0.9); g.stroke(); g.lineWidth = 1 / K; g.strokeStyle = rgba(INK, 0.8); for (let q = -2; q <= 2; q++) { const px = q * L * 0.18 * Math.cos(a), py = q * L * 0.18 * Math.sin(a); g.beginPath(); g.moveTo(px - Math.sin(a) * avg * 0.04, py + Math.cos(a) * avg * 0.04); g.lineTo(px + Math.sin(a) * avg * 0.04, py - Math.cos(a) * avg * 0.04); g.stroke(); } }); }   // stitched scars
      scatter(e, Math.round(2 * dl), rr, (g, K, nz, k) => { const r = avg * (0.04 + k * 0.03); g.fillStyle = rgba('#a04a58', 0.5); g.beginPath(); g.arc(0, 0, r * 1.8, 0, TAU); g.fill(); g.fillStyle = '#3a0a14'; g.beginPath(); g.ellipse(0, 0, r, r * 0.8, 0, 0, TAU); g.fill(); g.lineWidth = 1.6 / K; g.strokeStyle = INK; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(-r * 0.3, -r * 0.3, r * 0.25, 0, TAU); g.fill(); });   // sores
      scatter(e, 40, rr, (g, K) => { g.fillStyle = rgba(sp.dark, 0.35); g.beginPath(); g.arc(0, 0, 1.4 / K, 0, TAU); g.fill(); });   // pores
      if (o.belly !== undefined) { e.add(0, -0.05, (g, K) => { g.fillStyle = rgba(sp.dark, 0.7); g.beginPath(); g.ellipse(0, 0, avg * 0.04, avg * 0.025, 0, 0, TAU); g.fill(); }, 0.2); }   // navel
    }
    if (big && sp.dread) {   // v0.13 dread layer: grime, blood smears, drips, handprints
      const dr = sp.dread;
      scatter(e, 10, rr, (g, K, nz, k) => { const s = avg * (0.18 + k * 0.25); const gr = g.createRadialGradient(0, 0, 0, 0, 0, s); gr.addColorStop(0, 'rgba(12,6,10,0.38)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, s, 0, TAU); g.fill(); });   // grime
      for (let i = 0; i < Math.round(3 * dr); i++) { const lon = rr() * TAU, lat = rr() * 1.2 - 0.8, L = avg * (0.3 + rr() * 0.6);
        e.add(lon, lat, (g, K) => { g.fillStyle = rgba('#7a0c18', 0.85); g.beginPath(); g.ellipse(0, 0, avg * 0.16, avg * 0.09, rr() * 3, 0, TAU); g.fill(); g.fillRect(-avg * 0.03, 0, avg * 0.06, L); g.beginPath(); g.arc(0, L, avg * 0.04, 0, TAU); g.fill(); g.lineWidth = 1.4 / K; g.strokeStyle = rgba(INK, 0.7); g.stroke(); g.fillStyle = 'rgba(255,120,120,0.35)'; g.beginPath(); g.ellipse(-avg * 0.04, -avg * 0.02, avg * 0.04, avg * 0.02, 0, 0, TAU); g.fill(); }); }   // blood + drips
      scatter(e, Math.round(8 * dr), rr, (g, K, nz, k) => { g.fillStyle = rgba('#5a0810', 0.8); g.beginPath(); g.arc(0, 0, avg * (0.01 + k * 0.03), 0, TAU); g.fill(); });   // spatter
    }
    if (big) {
      if (pat === 'spots' || pat === 'rot') scatter(e, 26, rr, (g, K, nz, k) => { const s = avg * (0.07 + k * 0.1); g.fillStyle = rgba(sp.dark, 0.55); g.beginPath(); g.ellipse(0, 0, s, s * 0.85, k * 3, 0, TAU); g.fill(); });
      if (pat === 'warty') scatter(e, 34, rr, (g, K, nz, k) => { const s = avg * (0.045 + k * 0.05); g.fillStyle = lighten(sp.skin, 0.14); g.beginPath(); g.arc(0, 0, s, 0, TAU); g.fill(); g.lineWidth = 2 / K; g.strokeStyle = rgba(INK, 0.8); g.stroke(); g.fillStyle = 'rgba(24,10,40,.25)'; g.beginPath(); g.arc(s * 0.3, -s * 0.3, s * 0.6, 0, TAU); g.fill(); });
      if (pat === 'scales' || pat === 'chitin') for (let row = 0; row < 9; row++) { const lat = -1.2 + row * 0.3, cnt = Math.max(3, Math.round(15 * Math.cos(lat))); for (let j = 0; j < cnt; j++) e.add(j / cnt * TAU + (row % 2) * Math.PI / cnt, lat, (g, K) => { g.beginPath(); g.arc(0, avg * 0.04, avg * 0.13, 0.15, Math.PI - 0.15); g.lineWidth = 2.4 / K; g.strokeStyle = rgba(sp.dark, 0.5); g.stroke(); }); }
      if (pat === 'stripes' || pat === 'bark') for (let i = 0; i < 10; i++) { const lon = i / 10 * TAU, w = rr() * 0.3, ll = []; for (let k = 0; k <= 12; k++) ll.push([lon + Math.sin(k * 0.9 + w * 9) * 0.07, -1.35 + k * 0.225]); e.curve(ll, { w: pat === 'bark' ? 3 : 6, col: sp.dark, alpha: 0.55 }); }
      if (pat === 'bands') for (let i = 0; i < 6; i++) { const lat = -1.1 + i * 0.4, ll = []; for (let k = 0; k <= 24; k++) ll.push([-Math.PI + k / 24 * TAU, lat]); e.curve(ll, { w: 6, col: sp.dark, alpha: 0.5 }); }
      if (pat === 'veins') for (let i = 0; i < 7; i++) { let lon = rr() * TAU, lat = rr() * 1.6 - 0.8; const ll = [[lon, lat]]; for (let k = 0; k < 9; k++) { lon += (rr() - 0.5) * 0.5; lat += (rr() - 0.5) * 0.4; ll.push([lon, lat]); } e.curve(ll, { w: 2.4, col: '#5a2a6a', alpha: 0.6 }); }
      if (pat === 'cracks') for (let i = 0; i < 5; i++) { let lon = rr() * TAU, lat = rr() * 1.4 - 0.7; const ll = [[lon, lat]]; for (let k = 0; k < 8; k++) { lon += (rr() - 0.5) * 0.7; lat += (rr() - 0.5) * 0.5; ll.push([lon, lat]); } e.curve(ll, { w: 9, col: sp.accent, alpha: 0.35 }); e.curve(ll, { w: 3.2, col: lighten(sp.accent, 0.6) }); }
      if (pat === 'slime') scatter(e, 9, rr, (g, K, nz, k) => { g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(0, 0, avg * 0.1, avg * 0.05, -0.5, 0, TAU); g.fill(); });
      if (pat === 'fur') { e.o.fuzz = 0.8; scatter(e, 50, rr, (g, K) => { g.beginPath(); g.moveTo(0, avg * 0.05); g.lineTo(0, -avg * 0.07); g.lineWidth = 2.2 / K; g.strokeStyle = rgba(sp.dark, 0.5); g.stroke(); }); }
      if (pat === 'mottled' || pat === 'rot') scatter(e, 12, rr, (g, K, nz, k) => { g.fillStyle = rgba(k > 0.5 ? sp.dark : sp.belly, 0.2); g.beginPath(); g.ellipse(0, 0, avg * (0.2 + k * 0.2), avg * 0.2, k * 4, 0, TAU); g.fill(); });
      const x = sp.extra || {};
      if (x.sores) scatter(e, x.sores * 3, rr, (g, K, nz, k, i) => { if (i % 3) return; const s = avg * 0.09; g.fillStyle = '#8a3a48'; g.beginPath(); g.arc(0, 0, s * 1.5, 0, TAU); g.fill(); g.fillStyle = '#2a0810'; g.beginPath(); g.arc(0, 0, s, 0, TAU); g.fill(); g.lineWidth = 2 / K; g.strokeStyle = INK; g.stroke(); });
      if (x.ribs && o.belly !== undefined) for (let k = 0; k < 6; k++) { const ll = []; for (let q = -5; q <= 5; q++) ll.push([q * 0.16, -0.45 + k * 0.2 - 0.05 * q * q * 0.2 - Math.abs(q) * 0.02]); e.curve(ll, { w: 9, col: INK }); e.curve(ll, { w: 5, col: '#e4dcc4' }); }
      if (x.stitches) { const ll = []; for (let q = 0; q <= 12; q++) ll.push([-0.5 + q * 0.04, -0.7 + q * 0.14]); e.curve(ll, { w: 4, col: INK }); for (let q = 1; q < 12; q++) e.add(-0.5 + q * 0.04, -0.7 + q * 0.14, (g, K) => { g.lineWidth = 2.4 / K; g.strokeStyle = INK; g.beginPath(); g.moveTo(-avg * 0.07, -avg * 0.03); g.lineTo(avg * 0.07, avg * 0.03); g.stroke(); }); }
      if (x.eyesBody) for (let i = 0; i < x.eyesBody; i++) { const lon = (rr() - 0.5) * 1.8, lat = (rr() - 0.5) * 1.2, r = avg * (0.08 + rr() * 0.1); e.add(lon, lat, (g, K) => eyeArt(g, K, { r, col: sp.eyes.col, pupil: sp.eyes.pupil, glow: sp.eyes.glow, lid: 0.15 })); }
      if (x.mouthsBody) for (let i = 0; i < x.mouthsBody; i++) { const lon = (rr() - 0.5) * 1.8, lat = (rr() - 0.5) * 1.2, r = avg * (0.12 + rr() * 0.1); e.add(lon, lat, (g, K) => maw(g, K, r, 1)); }
    }
  };
}
import { eyeArt } from './beast3d.js';
function maw(g, K, r, teeth) {   // small toothed mouth decal
  g.beginPath(); g.ellipse(0, 0, r, r * 0.6, 0, 0, TAU); g.fillStyle = '#2a0a14'; g.fill();
  g.fillStyle = '#e8e0c4'; const n = 9; for (let i = 0; i < n; i++) { const a = i / n * TAU; for (const s of [1]) { g.beginPath(); g.moveTo(Math.cos(a - 0.2) * r, Math.sin(a - 0.2) * r * 0.6); g.lineTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.3); g.lineTo(Math.cos(a + 0.2) * r, Math.sin(a + 0.2) * r * 0.6); g.fill(); } }
  g.fillStyle = '#b04a5a'; g.beginPath(); g.ellipse(0, r * 0.1, r * 0.3, r * 0.18, 0, 0, TAU); g.fill();
  g.lineWidth = 3 / K; g.strokeStyle = INK; g.beginPath(); g.ellipse(0, 0, r, r * 0.6, 0, 0, TAU); g.stroke();
}
function mouthOn(e, M, sp, hs) {   // wrap-around mouth line / open mouth with teeth, drawn ON the head surface
  const N = 18, up = [], lo = [], open = M.open || 0, lw = M.lonW || 0.55;
  for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, lat = M.lat + (M.curve || 0) * u * u; up.push([u * lw, lat]); lo.push([u * lw, lat - open * (1 - u * u * 0.7)]); }
  if (open > 0) e.band(up, lo, { col: '#2a0a14' });
  e.curve(up, { w: 4, col: INK }); if (open > 0) e.curve(lo, { w: 4, col: INK });
  const tn = M.teeth ?? (sp.teeth === 'many' ? 11 : sp.teeth === 'few' ? 5 : sp.teeth === 'fangs' ? 2 : 0), tl = (M.tl || 0.16) * hs;
  const tooth = (down) => (g, K) => { g.beginPath(); g.moveTo(-tl * 0.32, 0); g.lineTo(0, down * tl); g.lineTo(tl * 0.32, 0); g.closePath(); g.fillStyle = '#ece4c8'; g.fill(); g.lineWidth = 2 / K; g.strokeStyle = INK; g.stroke(); };
  for (let i = 0; i < tn; i++) { const u = (tn === 2 ? (i ? 0.5 : -0.5) : (i + 0.5) / tn * 2 - 1) * 0.92; const lat = M.lat + (M.curve || 0) * u * u; e.add(u * lw, lat, tooth(-1), 0.02);
    if (open > 0.1 && sp.teeth !== 'fangs') e.add(u * lw + 0.05, lat - open * (1 - u * u * 0.7), tooth(1), 0.02); }
  if (open > 0.2) e.add(0, M.lat - open * 0.75, (g) => { g.fillStyle = '#b04a5a'; g.beginPath(); g.ellipse(0, 0, hs * 0.22, hs * 0.08, 0, 0, TAU); g.fill(); }, 0.02);
}

// ------------------------------------------------------------------ heads
const HEADS = {
  human: { cr: [0.92, 1, 0.95], eye: [0.42, 0.08], mouth: { lat: -0.5, lonW: 0.5 }, nose: 'nub' },
  ghoul: { cr: [0.82, 1.08, 0.9], eye: [0.4, 0.05], mouth: { lat: -0.55, lonW: 0.55, open: 0.3, curve: -0.08, teeth: 11 }, nose: 'slits', ears: 'point' },
  skull: { cr: [0.88, 1, 0.92], eye: [0.4, 0.05], mouth: { lat: -0.55, lonW: 0.5, open: 0.2, teeth: 12 }, nose: 'hole', sockets: true, bone: true },
  orc: { cr: [1.05, 0.95, 1], eye: [0.42, 0.1], mouth: { lat: -0.55, lonW: 0.55, open: 0.25, teeth: 4 }, tusks: true, brow: true, ears: 'point' },
  demon: { cr: [0.95, 1, 0.95], eye: [0.45, 0.1], mouth: { lat: -0.5, lonW: 0.6, curve: 0.12, open: 0.2, teeth: 9 }, horns: 'ram', ears: 'point', brow: true, nose: 'slits' },
  wolf: { cr: [0.8, 0.8, 0.88], gape: { len: 1.7, w: 0.4, h: 0.3, jaw: 1.55 }, open: 0.32, eye: [0.55, 0.25], ears: 'point', teeth: 8, ring: true },
  croc: { cr: [0.75, 0.6, 0.85], gape: { len: 2.7, w: 0.46, h: 0.25, jaw: 2.5 }, open: 0.3, eye: [0.5, 0.7], teeth: 12, ring: true },
  bull: { cr: [0.85, 0.95, 0.95], snout: { len: 0.85, w: 0.5, h: 0.45, y: -0.35 }, eye: [0.7, 0.2], ears: 'side', horns: 'bull', nose: 'pad', jawOpen: 0.05, teeth: 0 },
  fish: { cr: [1, 0.95, 1.05], eye: [1.15, 0.2], bulge: true, mouth: { lat: -0.45, lonW: 0.7, curve: -0.12, open: 0.22, teeth: 12 }, gills: true, fin: true },
  toad: { cr: [1.25, 0.7, 1.1], eye: [0.5, 0.7], bulge: true, mouth: { lat: -0.25, lonW: 0.95, curve: -0.1, open: 0.1, teeth: 0 } },
  insect: { cr: [0.85, 0.8, 0.85], eye: [0.8, 0.15], bulge: true, compound: true, mandibles: true, antennae: true },
  bird: { cr: [0.85, 0.9, 0.9], eye: [0.85, 0.2], beak: true },
  cyclops: { cr: [1, 1.05, 1], one: true, mouth: { lat: -0.55, lonW: 0.6, open: 0.2, teeth: 6 } },
  bulb: { cr: [0.8, 1.35, 0.8], none: true },
  bat: { cr: [0.8, 0.8, 0.85], eye: [0.45, 0.2], ears: 'bat', mouth: { lat: -0.5, lonW: 0.45, open: 0.2, teeth: 2 }, nose: 'leaf' },
  // v0.13 'gape' heads: long skull with a hinged lower jaw, saw teeth, gums and tongue (jawOpen = radians-ish, 0.2 closed .. 1.0 screaming)
  wolfskull: { cr: [0.62, 0.74, 0.78], gape: { len: 2.3, w: 0.4, h: 0.3, jaw: 2.1 }, eye: [0.56, 0.2], ears: 'point', teeth: 10, ring: true },
  deerskull: { cr: [0.55, 0.7, 0.78], gape: { len: 2.9, w: 0.3, h: 0.25, jaw: 2.5 }, eye: [0.6, 0.15], ears: 'side', horns: 'antlers', teeth: 8, ring: true },
  gator: { cr: [0.7, 0.58, 0.8], gape: { len: 3.2, w: 0.45, h: 0.24, jaw: 3.0 }, eye: [0.55, 0.7], teeth: 13, ring: true },
  catskull: { cr: [0.95, 0.85, 0.8], eye: [0.5, 0.15], ears: 'point', nose: 'leaf', mouth: { lat: -0.5, lonW: 0.4, open: 0.14, teeth: 4 }, ring: true },
  squid: { cr: [0.75, 1.6, 0.75], eye: [0.75, -0.2], bulge: true },
};
function eyePos(sp, h, hs, base) {
  const E = sp.eyes, n = E.n, L = E.layout !== 'auto' ? E.layout : (h.one ? 'one' : 'pair'), r0 = hs * 0.17 * E.size, [lon0, lat0] = base, out = [], R = rng(sp.seed + 5);
  if (L === 'one') out.push([0, lat0 + 0.05, r0 * 2.1]);
  else if (L === 'row') for (let i = 0; i < n; i++) out.push([(i / Math.max(1, n - 1) - 0.5) * 1.5, lat0, r0 * 0.8]);
  else if (L === 'cluster' || L === 'scatter') for (let i = 0; i < n; i++) out.push([(R() - 0.5) * 1.7, (R() - 0.3) * 1.2, r0 * (0.5 + R() * 0.9)]);
  else if (L === 'spider') { out.push([-0.2, lat0, r0 * 1.3], [0.2, lat0, r0 * 1.3]); for (let i = 0; i < Math.max(0, n - 2); i++) out.push([(i / Math.max(1, n - 3) - 0.5) * 1.1, lat0 + 0.4 + (i % 2) * 0.15, r0 * 0.7]); }
  else { out.push([-lon0, lat0, r0], [lon0, lat0, r0]); if (n >= 3) out.push([0, lat0 + 0.5, r0 * 0.8]); for (let i = 3; i < n; i++) out.push([(R() - 0.5) * 1.2, lat0 + 0.3 + R() * 0.5, r0 * 0.6]); }
  return out;
}
function buildHead(S, sp, c, hs, kind, rot = [0, 0, 0]) {
  let h = { ...(HEADS[kind] || HEADS.human), ...(sp.headOpts || {}) }; const cr = h.cr.map((v) => v * hs), tex = skinTex(sp, { pat: 'smooth' });
  const col = h.bone ? '#d8d0b4' : sp.skin, E = sp.eyes;
  const head = S.ell(c, cr, { col, rot: h.gape ? [0, 0, 0] : rot, tex: (e) => { if (!h.bone) skinTex(sp, { pat: sp.pattern === 'fur' ? 'fur' : 'smooth' })(e); }, fuzz: sp.pattern === 'fur' ? 0.6 : 0 });
  let face = head;
  if (h.snout) {
    const sn = h.snout, len = sn.len * hs, w = sn.w * hs, hh = sn.h * hs, sc = add(c, [0, sn.y * hs, cr[2] * 0.7 + len * 0.5]);
    const op = sp.jawOpen ?? h.jawOpen ?? 0.12;
    const jawC = add(sc, [0, -hh * 0.75 - op * len * 0.2, -len * 0.05]);
    S.ell(add(sc, [0, -hh * 0.5, 0]), [w * 0.75, hh * 0.55, len * 0.45], { col: '#2a0a14', bias: -0.001 });
    S.ell(jawC, [w * 0.82, hh * 0.38, len * 0.5], { col: mix(col, sp.belly, 0.4), rot: [op * 1.4, 0, 0], bias: 0.001 });
    const up = S.ell(sc, [w, hh, len * 0.5], { col, rot: [-0.05, 0, 0], bias: 0.003, tex: skinTex(sp, { pat: 'smooth' }) });
    const tn = sp.teeth === 'none' ? 0 : (h.teeth ?? 6);
    for (let i = 0; i < tn; i++) { const u = (i + 0.5) / tn, lon = (u - 0.5) * 3.4, f = up.surf(lon, -0.85), f2 = S.ell ? null : null; S.spike(f.p, add(f.p, [0, -hs * 0.2, 0]), hs * 0.045, { col: '#ece4c8', bias: 0.004 }); }
    for (let i = 0; i < tn; i++) { const u = (i + 0.5) / tn, lon = (u - 0.5) * 3.2, sx = Math.sin(lon) * w * 0.8, sz = sc[2] + Math.cos(lon) * len * 0.45 * (Math.abs(lon) < 1.3 ? 1 : 0.2); S.spike([sc[0] + sx, jawC[1] + hh * 0.2, sz], [sc[0] + sx, jawC[1] + hh * 0.2 + hs * 0.16, sz], hs * 0.04, { col: '#ece4c8', bias: 0.002 }); }
    if (h.nose === 'pad') up.add(0, 0.2, (g, K) => { g.fillStyle = '#1a1018'; g.beginPath(); g.ellipse(0, 0, w * 0.35, hh * 0.3, 0, 0, TAU); g.fill(); }, 0.02);
    if (h.nose === 'nostrils') for (const s of [-1, 1]) up.add(s * 0.35, 0.3, (g) => { g.fillStyle = '#1a1018'; g.beginPath(); g.ellipse(0, 0, w * 0.1, hh * 0.18, 0, 0, TAU); g.fill(); }, 0.02);
  }
  if (h.gape) {
    const yaw = sp.headYaw ?? (sp.plan === 'quad' || sp.plan === 'serpent' ? 0.15 : 0.45), cya = Math.cos(yaw), sya = Math.sin(yaw), T = (p) => { const q = sub(p, c); return add(c, [q[0] * cya + q[2] * sya, q[1], -q[0] * sya + q[2] * cya]); };
    const Sg = { ell: (p, r, o) => S.ell(T(p), r, o), tube: (pts, r, o) => S.tube(pts.map(T), r, o), spike: (p, q, r, o) => S.spike(T(p), T(q), r, o), poly: (pts, o) => S.poly(pts.map(T), o) };
    const G = h.gape, op = sp.jawOpen ?? h.open ?? 0.8, L = G.len * hs, W = G.w * hs, JL = G.jaw * hs, R = rng(sp.seed + 41), ja = op * 0.9, d = [0, -Math.sin(ja), Math.cos(ja)], up = [0, Math.cos(ja), Math.sin(ja)];
    const s0 = add(c, [0, -cr[1] * 0.02, cr[2] * 0.25]), s1 = add(c, [0, -cr[1] * 0.12, cr[2] * 0.5 + L * 0.5]), s2 = add(c, [0, -cr[1] * 0.2, cr[2] * 0.5 + L]), RS = (t) => W * (1.25 - 0.72 * t);
    const hinge = add(c, [0, -cr[1] * 0.42, cr[2] * 0.05]), jEnd = add(hinge, mul(d, JL)), jMid = add(lerp(hinge, jEnd, 0.5), [0, -W * 0.15, 0]);
    const under = (t) => { const a = (1 - t) * (1 - t), b = 2 * t * (1 - t), cc = t * t; return [s0[0] * a + s1[0] * b + s2[0] * cc, s0[1] * a + s1[1] * b + s2[1] * cc - RS(t) * 0.78, s0[2] * a + s1[2] * b + s2[2] * cc]; };
    const jaw = (t) => add(add(hinge, mul(d, JL * t)), mul(up, RS(t * 0.9) * 0.55 * (0.85 - 0.3 * t)));
    // mouth interior (dark red) + gums, then jaw, then skull so teeth read against them
    Sg.poly([under(0.08), under(0.96), jaw(0.96), jaw(0.08)], { col: '#3a0a18', bias: 0.001 });
    const tg = []; for (let i = 0; i <= 6; i++) { const t = 0.15 + 0.7 * i / 6; tg.push(add(lerp(jaw(0.15), jaw(0.8), i / 6), [0, W * 0.08 + Math.sin(S.t * 3 + i) * W * 0.04, 0])); }
    Sg.tube(tg.map((p, i) => add(p, [0, 0, 0])), [W * 0.3, W * 0.12], { col: '#c0607a', bias: 0.003 });                                    // tongue
    Sg.tube([hinge, jMid, jEnd], [W * 0.95, W * 0.68, W * 0.42], { col: mix(col, sp.dark, 0.18), tex: undefined, bias: -0.002 });                // lower jaw
    Sg.tube([s0, s1, s2], [RS(0), RS(0.5), RS(1)], { col, bias: 0.0 });                                                                          // upper snout
    Sg.ell(add(s2, [0, W * 0.15, W * 0.1]), [W * 0.5, W * 0.42, W * 0.5], { col: '#1a1018', bias: 0.004 });                                     // nose
    const nT = sp.teeth === 'none' ? 0 : (h.teeth ?? 9);
    for (let i = 0; i < nT; i++) { const t = 0.12 + 0.84 * i / Math.max(1, nT - 1), big = i % 3 === 1, ln = hs * (big ? 0.62 : 0.26 + 0.14 * R()), uu = under(t);
      for (const sx of [-1, 1]) { const x = sx * RS(t) * 0.62; Sg.spike([x, uu[1] + RS(t) * 0.1, uu[2]], [x * 0.92, uu[1] - ln, uu[2] + hs * 0.05], hs * (big ? 0.075 : 0.05), { col: '#efe6c8', bias: 0.006, ink: 3 }); }
      const jj = jaw(t * 0.95), ln2 = hs * (i % 3 === 0 ? 0.55 : 0.22 + 0.12 * R()); for (const sx of [-1, 1]) { const x = sx * RS(t) * 0.55; Sg.spike([x, jj[1], jj[2]], add([x * 0.9, jj[1], jj[2]], mul(up, ln2)), hs * (i % 3 === 0 ? 0.07 : 0.045), { col: '#efe6c8', bias: 0.006, ink: 3 }); } }
    if (sp.drool !== false) for (let k = 0; k < (sp.dread ? 6 : 3); k++) { const t = 0.2 + 0.14 * k, jj = jaw(t), a0 = [(k - 1) * W * 0.3, jj[1] + hs * 0.05, jj[2]]; Sg.tube([[a0[0], under(t)[1], a0[2]], add(a0, [0, hs * 0.15, 0]), add(a0, [0, -hs * (0.1 + 0.18 * R()), 0])], [hs * 0.014, hs * 0.008], { col: sp.dread ? (k % 2 ? '#8a1220' : '#c9a0a0') : '#dfe8e4', ink: 1, bias: 0.007 }); }
      if (!h.none) for (const [lon, lat, r] of eyePos(sp, h, hs, h.eye || [0.5, 0.2])) { const dir = [Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat)], p = add(c, [cr[0] * dir[0], cr[1] * dir[1], cr[2] * dir[2]]), n3 = norm([dir[0] / cr[0], dir[1] / cr[1], dir[2] / cr[2]]), R0 = r * 1.15;
      Sg.ell(add(p, mul(n3, R0 * 0.1)), [R0 * 1.55, R0 * 1.4, R0 * 1.4], { col: '#150a12', bias: 0.012 });
      Sg.ell(add(p, mul(n3, R0 * 0.55)), [R0 * 1.05, R0 * 1.0, R0 * 1.0], { col: E.col, bias: 0.014, shade: 0.15 });
      Sg.ell(add(p, mul(n3, R0 * 1.05)), [R0 * 0.28, R0 * 0.62, R0 * 0.3], { col: '#0a0508', bias: 0.016 });
      Sg.ell(add(add(p, mul(n3, R0 * 1.25)), [-R0 * 0.3, R0 * 0.35, 0]), [R0 * 0.2, R0 * 0.2, R0 * 0.2], { col: '#ffffff', bias: 0.018, ink: 0 }); }
    h = { ...h, none: true };
  }
  if (h.beak) { S.spike(add(c, [0, -cr[1] * 0.1, cr[2] * 0.8]), add(c, [0, -cr[1] * 0.45, cr[2] + hs * 1.1]), hs * 0.3, { col: '#d0a040', bend: [0, hs * 0.1, 0], bias: 0.01 }); S.spike(add(c, [0, -cr[1] * 0.3, cr[2] * 0.8]), add(c, [0, -cr[1] * 0.55, cr[2] + hs * 0.85]), hs * 0.22, { col: '#b08030', bias: 0.005 }); }
  if (h.mouth && !h.snout) mouthOn(head, { ...h.mouth, ...(sp.mouthOpts || {}) }, sp, hs);
  if (sp.mouth === 'none') head.lines.length = head.bands.length = 0;
  if (h.mandibles) for (const s of [-1, 1]) S.spike(add(c, [s * cr[0] * 0.3, -cr[1] * 0.6, cr[2] * 0.7]), add(c, [s * cr[0] * 0.05, -cr[1] * 0.95, cr[2] + hs * 0.8]), hs * 0.14, { col: '#6a4a30', bend: [s * hs * 0.4, 0, 0], bias: 0.01 });
  if (h.antennae) for (const s of [-1, 1]) { const pts = [0, 1, 2, 3, 4].map((i) => add(c, [s * (cr[0] * 0.3 + i * hs * 0.18), cr[1] * 0.8 + i * hs * 0.34 + Math.sin(S.t * 2 + i) * hs * 0.04, cr[2] * 0.6 + i * hs * 0.15])); S.tube(pts, [hs * 0.04, hs * 0.015], { col: sp.dark }); }
  if (h.tusks) for (const s of [-1, 1]) S.spike(add(c, [s * cr[0] * 0.4, -cr[1] * 0.55, cr[2] * 0.85]), add(c, [s * cr[0] * 0.5, cr[1] * 0.1, cr[2] * 1.05]), hs * 0.09, { col: '#ece4c8', bias: 0.01 });
  if (h.brow) head.add(0, 0.28, (g, K) => { g.fillStyle = darken(col, 0.3); g.beginPath(); g.moveTo(-hs * 0.8, hs * 0.08); g.lineTo(0, -hs * 0.05); g.lineTo(hs * 0.8, hs * 0.08); g.lineTo(hs * 0.8, hs * 0.2); g.lineTo(0, hs * 0.07); g.lineTo(-hs * 0.8, hs * 0.2); g.closePath(); g.fill(); g.lineWidth = 3 / K; g.strokeStyle = INK; g.stroke(); }, 0.03);
  if (h.nose === 'nub') head.add(0, -0.12, (g, K) => { g.fillStyle = darken(col, 0.12); g.beginPath(); g.ellipse(0, 0, hs * 0.1, hs * 0.14, 0, 0, TAU); g.fill(); g.lineWidth = 2.2 / K; g.strokeStyle = rgba(INK, 0.7); g.stroke(); }, 0.03);
  if (h.nose === 'slits' || h.nose === 'hole') for (const s of [-1, 1]) head.add(s * 0.08, -0.12, (g) => { g.fillStyle = '#1a0c18'; g.beginPath(); g.ellipse(0, 0, hs * 0.035, hs * 0.07, 0, 0, TAU); g.fill(); }, 0.03);
  if (h.nose === 'leaf') head.add(0, -0.08, (g, K) => { g.fillStyle = '#c07890'; g.beginPath(); g.moveTo(0, hs * 0.2); g.lineTo(hs * 0.15, 0); g.lineTo(0, -hs * 0.1); g.lineTo(-hs * 0.15, 0); g.fill(); g.lineWidth = 2 / K; g.strokeStyle = INK; g.stroke(); }, 0.03);
  if (h.gills) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) head.curve([[s * 1.2, -0.2 - i * 0.12], [s * 1.35, -0.3 - i * 0.12], [s * 1.5, -0.2 - i * 0.12]], { w: 3, col: INK });
  // ears
  const ear = h.ears || sp.ears;
  for (const s of [-1, 1]) {
    const ep = add(c, [s * cr[0] * 0.95, cr[1] * 0.1, -cr[2] * 0.1]);
    if (ear === 'point') S.spike(add(c, [s * cr[0] * 0.8, cr[1] * 0.2, -cr[2] * 0.1]), add(c, [s * (cr[0] + hs * 0.85), cr[1] * 0.55, -hs * 0.45]), hs * 0.22, { col: mix(col, sp.dark, 0.2), bias: -0.002 });
    if (ear === 'long') S.spike(add(c, [s * cr[0] * 0.9, 0, 0]), add(c, [s * (cr[0] + hs * 1.8), hs * 0.2, -hs * 0.6]), hs * 0.2, { col: mix(col, sp.dark, 0.2), bias: -0.002 });
    if (ear === 'side') S.spike(add(c, [s * cr[0] * 0.9, cr[1] * 0.35, -cr[2] * 0.1]), add(c, [s * (cr[0] + hs * 0.9), cr[1] * 0.2, -hs * 0.3]), hs * 0.2, { col: mix(col, sp.dark, 0.2), bias: -0.002 });
    if (ear === 'round') S.ell(ep, [hs * 0.12, hs * 0.2, hs * 0.1], { col, bias: -0.004 });
    if (ear === 'bat') S.poly([add(c, [s * cr[0] * 0.5, cr[1] * 0.6, 0]), add(c, [s * cr[0] * 1.8, cr[1] * 2, -hs * 0.2]), add(c, [s * cr[0] * 1.9, cr[1] * 0.9, -hs * 0.2]), add(c, [s * cr[0] * 0.9, 0, 0])], { col: mix(col, '#c07890', 0.3), bias: -0.004, smooth: true });
    if (ear === 'fin') S.poly([add(c, [s * cr[0] * 0.9, cr[1] * 0.4, 0]), add(c, [s * cr[0] * 1.9, cr[1] * 0.7, -hs * 0.4]), add(c, [s * cr[0] * 1.8, -cr[1] * 0.3, -hs * 0.3]), add(c, [s * cr[0] * 0.9, -cr[1] * 0.1, 0])], { col: sp.accent, alpha: 0.9, bias: -0.004 });
  }
  if (h.fin) S.poly([add(c, [0, cr[1] * 0.9, cr[2] * 0.5]), add(c, [0, cr[1] * 1.7, -cr[2] * 0.2]), add(c, [0, cr[1] * 0.5, -cr[2] * 1.3]), add(c, [0, cr[1] * 0.2, -cr[2] * 0.2])], { col: sp.accent, alpha: 0.95, bias: -0.01, veins: [[add(c, [0, cr[1] * 0.9, cr[2] * 0.3]), add(c, [0, cr[1] * 1.4, -cr[2] * 0.3])]] });
  // horns
  const hn = sp.horns !== 'none' ? sp.horns : (h.horns || 'none');
  if (hn !== 'none') for (const s of [-1, 1]) {
    const hb = add(c, [s * cr[0] * 0.55, cr[1] * 0.7, cr[2] * 0.1]), hc = { col: sp.horn, pat: 'rings', pc: '#6a5a40', bias: -0.002 };
    if (hn === 'ram') { const pts = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * 4.4; pts.push(add(hb, [s * (hs * 0.4 + Math.sin(a) * hs * 0.55) , hs * 0.25 + Math.sin(a * 0.9) * hs * 0.5 - (i > 8 ? (i - 8) * hs * 0.1 : 0), -hs * 0.2 - Math.cos(a) * hs * 0.4 + hs * 0.3])); } S.tube(pts, [hs * 0.15, hs * 0.02], hc); }
    else if (hn === 'bull') S.tube(smoothPts([hb, add(hb, [s * hs * 0.6, hs * 0.05, 0]), add(hb, [s * hs * 1.0, hs * 0.5, hs * 0.1]), add(hb, [s * hs * 0.9, hs * 1.0, hs * 0.3])], 5), [hs * 0.14, hs * 0.015], hc);
    else if (hn === 'antlers') { const m = [hb, add(hb, [s * hs * 0.3, hs * 0.8, -hs * 0.1]), add(hb, [s * hs * 0.8, hs * 1.6, 0]), add(hb, [s * hs * 0.5, hs * 2.3, hs * 0.2])]; S.tube(smoothPts(m, 4), [hs * 0.07, hs * 0.02], hc); for (const [i, dx] of [[1, 1.1], [2, 0.9]]) S.tube([m[i], add(m[i], [s * hs * dx * 0.5, hs * 0.5, hs * 0.2]), add(m[i], [s * hs * dx, hs * 0.9, hs * 0.2])], [hs * 0.045, hs * 0.012], hc); }
    else if (hn === 'spikes') S.spike(add(hb, [0, 0, hs * 0.1]), add(hb, [s * hs * 0.4, hs * 0.9, -hs * 0.2]), hs * 0.12, { col: sp.horn });
    else if (hn === 'single' && s > 0) S.spike(add(c, [0, cr[1] * 0.85, cr[2] * 0.5]), add(c, [0, cr[1] * 1.9, cr[2] * 1.1]), hs * 0.12, { col: sp.horn });
  }
  if (hn === 'crown') for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; S.spike(add(c, [Math.sin(a) * cr[0] * 0.7, cr[1] * 0.8, Math.cos(a) * cr[2] * 0.7]), add(c, [Math.sin(a) * cr[0] * 0.8, cr[1] * 1.6, Math.cos(a) * cr[2] * 0.8]), hs * 0.1, { col: sp.horn }); }
  // eyes
  if (!h.none || sp.eyes.n > 2 || sp.eyes.layout !== 'auto') {
    for (const [lon, lat, r] of eyePos(sp, h, hs, h.eye || [0.42, 0.1])) {
      const art = (g, K) => eyeArt(g, K, { r, col: E.col, pupil: E.pupil, glow: E.glow, lid: E.lid ?? 0.12, lidSlope: lon < 0 ? 0.4 : -0.4 });
      if (h.sockets) head.add(lon, lat, (g, K) => { g.fillStyle = '#12080e'; g.beginPath(); g.ellipse(0, 0, r * 1.5, r * 1.3, 0, 0, TAU); g.fill(); eyeArt(g, K, { r: r * 0.55, col: E.col, pupil: 'none', glow: true }); }, 0.03);
      else if (h.bulge) { const f = head.surf(lon, lat), eb = S.ell(add(f.p, mul(f.n, r * 0.55)), [r * 1.15, r * 1.15, r * 1.15], { col: h.compound ? darken(E.col, 0.3) : lighten(sp.skin, 0.2), bias: 0.006 }); const lo = Math.atan2(f.n[0], f.n[2]), la = Math.asin(f.n[1]); if (h.compound) scatter(eb, 22, rng(lon * 9), (g, K, nz, k) => { g.fillStyle = rgba(E.col, 0.6); g.beginPath(); g.arc(0, 0, r * 0.14, 0, TAU); g.fill(); }); else eb.add(lo, la, (g, K) => eyeArt(g, K, { r: r * 0.95, col: E.col, pupil: E.pupil, glow: E.glow, lid: 0.2 }), 0.02); }
      else if (h.ring) head.add(lon, lat, (g, K) => { g.fillStyle = '#1a0a14'; g.beginPath(); g.ellipse(0, 0, r * 1.45, r * 1.25, 0, 0, TAU); g.fill(); g.lineWidth = 3 / K; g.strokeStyle = INK; g.stroke(); art(g, K); }, 0.02);
      else head.add(lon, lat, art, 0.02);
    }
  }
  return { head, c, cr, hs };
}

// ------------------------------------------------------------------ limbs, hands, tails, wings, tentacles
function ik(a, b, l1, l2, bend) {
  const dv = sub(b, a), d = Math.min(vlen(dv), l1 + l2 - 1e-4), dir = norm(dv), x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  let bp = sub(bend, mul(dir, dot(bend, dir))); bp = vlen(bp) < 1e-4 ? [0, 0, 1] : norm(bp);
  return add(add(a, mul(dir, x)), mul(bp, h));
}
function limb(S, sp, a, b, l1, l2, bend, r0, r1, o = {}) {
  const m = ik(a, b, l1, l2, bend), pts = [];
  if (sp.detail && r0 > 0.012 * sp.height) S.ell(m, [Math.min(r0, r1) * 1.22, Math.min(r0, r1) * 1.22, Math.min(r0, r1) * 1.22], { col: lighten(sp.skin, 0.06), ink: 4, bias: 0.012, shade: 0.2 });   // knobbly joint
  for (let i = 0; i <= 5; i++) pts.push(lerp(a, m, i / 5)); for (let i = 1; i <= 5; i++) pts.push(lerp(m, b, i / 5));
  const rs = pts.map((_, i) => r0 + (r1 - r0) * (i / 10));
  return S.tube(pts, rs, { col: sp.skin, pat: sp.limbPat ?? (['spots', 'stripes', 'bands', 'scales', 'chitin', 'veins'].includes(sp.pattern) ? (sp.pattern === 'scales' || sp.pattern === 'chitin' ? 'rings' : sp.pattern) : (sp.detail ? 'veins' : 'none')), pc: sp.dark, ...o });
}
function hand(S, sp, p, dir, sz, side) {
  const H = sp.hands; if (H === 'none') return;
  const d = norm(dir), up = [0, 1, 0.2];
  if (H === 'pincer') { for (const s of [-1, 1]) S.spike(p, add(p, add(mul(d, sz * 3), [s * sz * 0.4, 0, 0])), sz * 0.9, { col: sp.dark, bend: [s * sz * 1.4, 0, 0] }); return; }
  if (H === 'tentacles') { for (let i = 0; i < 3; i++) { const o = (i - 1) * sz * 0.7, pts = []; for (let k = 0; k <= 8; k++) pts.push(add(p, add(mul(d, k * sz * 0.5), [o + Math.sin(S.t * 3 + k * 0.7 + i) * sz * 0.2 * k * 0.3, -k * sz * 0.1, 0]))); S.tube(pts, [sz * 0.32, sz * 0.06], { col: sp.skin }); } return; }
  if (H === 'strands') { S.ell(p, [sz * 0.6, sz * 0.75, sz * 0.5], { col: sp.skin, ink: 4, bias: 0.01 }); const R = rng(sp.seed + side * 7 + 3); for (let i = 0; i < 14; i++) { const o = (i / 13 - 0.5) * sz * 1.5, L = sz * (4 + R() * 4.5), pts = []; for (let k = 0; k <= 6; k++) pts.push(add(p, [o + Math.sin(S.t * 1.5 + k * 0.8 + i) * sz * 0.08 * k, -k / 6 * L, Math.cos(i * 2.1) * sz * 0.35 * k / 6])); S.tube(pts, [sz * 0.1, sz * 0.03], { col: sp.strandCol || darken(sp.skin, 0.4), ink: 2, bias: 0.012 }); } return; }
  S.ell(p, [sz * 0.8, sz * 0.7, sz * 0.8], { col: sp.skin, shade: 0.2, ink: 4, bias: 0.01 });
  const n = H === 'paw' ? 4 : 4, long = H === 'fingers' ? 3.4 : 2.3;
  for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * sz * 0.55, base = add(p, [o, -sz * 0.1, 0]), tip = add(add(base, mul(d, sz * long)), [o * 0.5, -sz * 0.25, sz * 0.2]);
    if (H === 'fingers') { const mid = lerp(base, tip, 0.5); S.tube([base, mid, tip], [sz * 0.2, sz * 0.12], { col: sp.skin, ink: 4 }); S.ell(mid, [sz * 0.16, sz * 0.16, sz * 0.16], { col: lighten(sp.skin, 0.05), ink: 3, bias: 0.014 }); S.spike(tip, add(tip, mul(d, sz * 0.7)), sz * 0.1, { col: sp.claw || '#cfc6a8', ink: 2, bias: 0.014 }); } else S.spike(base, tip, sz * 0.2, { col: sp.claw || '#cfc6a8', bend: [0, -sz * 0.25, 0], ink: 3 }); }
}
function foot(S, sp, p, sz, kind) {
  if (kind === 'hoof') { S.ell(add(p, [0, sz * 0.2, sz * 0.4]), [sz * 0.6, sz * 0.45, sz * 0.9], { col: '#2a2024', ink: 4 }); return; }
  const w = kind === 'webbed' ? 1.7 : 0.85;
  S.ell(add(p, [0, sz * 0.2, sz * 0.7]), [sz * 0.7 * w, sz * 0.32, sz * 1.5], { col: sp.skin, ink: 4, shade: 0.2 });
  for (const s of [-1, 0, 1]) S.spike(add(p, [s * sz * 0.5 * w, sz * 0.25, sz * 1.8]), add(p, [s * sz * 0.6 * w, sz * 0.1, sz * 2.6]), sz * 0.2, { col: sp.claw || '#cfc6a8', ink: 3 });
}
function tentacle(S, sp, base, d0, L, r0, o = {}) {
  const N = o.seg || 24, step = L / N, t = S.t * (o.spd ?? 1.3), ph = o.ph || 0, pts = [], rs = []; let p = [...base], yaw = Math.atan2(d0[0], d0[2]), pit = Math.asin(Math.max(-1, Math.min(1, d0[1])));
  const A = o.wave ?? 0.5;
  for (let i = 0; i <= N; i++) {
    const s = i / N; pts.push(p); rs.push(r0 * (0.1 + 0.9 * Math.pow(1 - s, 0.8)) * (o.club && s > 0.82 ? 1.5 : 1));
    const k = Math.pow(s, 0.7), ya = yaw + A * k * Math.sin(TAU * 0.9 * s - t + ph) + (o.curlY || 0) * s, pa = pit + A * 0.8 * k * Math.sin(TAU * 0.7 * s - t * 1.1 + ph * 1.7) + (o.curlP || 0) * s - (o.droop || 0) * s * s;
    p = add(p, mul([Math.cos(pa) * Math.sin(ya), Math.sin(pa), Math.cos(pa) * Math.cos(ya)], step));
    if (o.ground) p[1] = Math.max(p[1], rs[Math.min(i, N)] * 0.9);
  }
  const col = o.col || sp.skin;
  const tb = S.tube(pts, rs, { col, pat: sp.tentacles?.suckers === false ? 'none' : 'suckers', face: o.face || [Math.cos(ph) * 0.5, -0.5, 1], twist: 2.5 + (ph % 2), phase: ph, ringCol: lighten(sp.belly, 0.3), holeCol: darken(sp.accent, 0.4), bias: o.bias || 0 });
  const end = pts[N], pe = pts[N - 1], dir = norm(sub(end, pe)), tip = o.tip || sp.tentacles?.tip || 'point';
  if (tip === 'club') S.ell(end, [r0 * 0.5, r0 * 0.5, r0 * 0.5], { col: sp.accent, ink: 4 });
  if (tip === 'claw' || tip === 'hook') S.spike(end, add(end, add(mul(dir, r0 * 2.5), [0, -r0, 0])), r0 * 0.3, { col: sp.claw || '#cfc6a8', bend: [0, r0 * 0.8, 0] });
  if (tip === 'eye') { const e = S.ell(end, [r0 * 0.75, r0 * 0.75, r0 * 0.75], { col: '#e8e0d0', ink: 4 }); e.add(0, 0, (g, K) => eyeArt(g, K, { r: r0 * 0.62, col: sp.eyes.col, pupil: sp.eyes.pupil, glow: true }), 0.02); }
  if (tip === 'maw') { const e = S.ell(end, [r0 * 0.8, r0 * 0.8, r0 * 0.8], { col: sp.accent, ink: 4 }); e.add(0, 0, (g, K) => maw(g, K, r0 * 0.65, 1), 0.02); }
  return { pts, end, dir };
}
function wings(S, sp, root, span, kind, bias = -0.02) {
  const fl = Math.sin(S.t * 2.2) * 0.22;
  for (const s of [-1, 1]) {
    const rot = (p) => { const dx = p[0] - root[0], dy = p[1] - root[1], a = fl * s * 1, c = Math.cos(a), sn = Math.sin(a); return [root[0] + (dx * c - dy * sn * s * s), root[1] + (dx * sn * s + dy * c), p[2]]; };
    const P = (x, y, z) => rot(add(root, [s * x * span, y * span, z * span]));
    const col = sp.wingCol || darken(sp.skin, 0.3);
    if (kind === 'bat' || kind === 'skeletal') {
      const E = P(0.35, 0.35, -0.05), W = P(0.7, 0.55, -0.1), T = [P(1.05, 0.75, -0.2), P(1.0, 0.25, -0.2), P(0.85, -0.25, -0.2), P(0.5, -0.55, -0.1)];
      const ptsM = [root, E, W, T[0], lerp(T[0], T[1], 0.5).map((v, i) => (i === 0 ? v - s * span * 0.1 : v)), T[1], lerp(T[1], T[2], 0.5).map((v, i) => (i === 0 ? v - s * span * 0.1 : v)), T[2], lerp(T[2], T[3], 0.5).map((v, i) => (i === 0 ? v - s * span * 0.1 : v)), T[3], P(0.05, -0.5, 0)];
      if (kind === 'bat') S.poly(ptsM, { col: mix(col, sp.accent, 0.2), bias, veins: T.map((t) => [W, t]), vc: sp.dark, vw: 3 });
      S.tube([root, E, W], [span * 0.035, span * 0.02], { col: sp.dark, bias }); for (const t of T) S.tube([W, t], [span * 0.018, span * 0.006], { col: sp.dark, bias });
    } else if (kind === 'moth') {
      S.poly([root, P(0.5, 0.7, -0.1), P(1.1, 0.8, -0.2), P(1.2, 0.2, -0.2), P(0.9, -0.1, -0.15), P(1.0, -0.6, -0.2), P(0.5, -0.65, -0.1), P(0.1, -0.2, 0)], { col, smooth: true, bias, veins: [[root, P(1.0, 0.7, -0.2)], [root, P(1.1, 0.2, -0.2)], [root, P(0.9, -0.5, -0.2)]], vc: sp.accent, vw: 4 });
    } else S.poly([root, P(0.5, 0.4, -0.1), P(1.1, 0.35, -0.3), P(1.0, 0.0, -0.3), P(0.4, -0.05, -0.1)], { col: '#c8d8d0', alpha: 0.5, smooth: true, bias, shade: 0, veins: [[root, P(1.0, 0.25, -0.3)]], vc: '#405048', vw: 2 });
  }
}
function tail(S, sp, base, L, r0, kind, dirZ = -1) {
  const N = 16, pts = [], t = S.t; let p = [...base];
  for (let i = 0; i <= N; i++) { const s = i / N; pts.push(p); p = add(p, [Math.sin(t * 1.6 - s * 4) * L * 0.045 * (kind === 'whip' ? 2 : 1), (kind === 'scorpion' ? Math.sin(s * 2.2) * L * 0.1 + 0.02 * L : -L * 0.02 * (1 - s)) , dirZ * L / N * (kind === 'scorpion' ? 1 - s * 1.1 : 1)]); }
  const rs = kind === 'whip' ? [r0 * 0.6, r0 * 0.05] : [r0, r0 * 0.1];
  S.tube(pts, rs, { col: sp.skin, bias: -0.01, pat: sp.limbPat === undefined && sp.pattern === 'scales' ? 'rings' : 'none', pc: sp.dark });
  const e = pts[N];
  if (kind === 'scorpion') S.spike(e, add(e, [0, -L * 0.15, L * 0.1]), r0 * 0.5, { col: sp.accent });
  if (kind === 'club') S.ell(e, [r0 * 1.5, r0 * 1.5, r0 * 1.5], { col: sp.dark, bias: -0.01 });
  if (kind === 'fish') S.poly([e, add(e, [0, L * 0.25, -L * 0.2]), add(e, [0, 0, -L * 0.1]), add(e, [0, -L * 0.25, -L * 0.2])], { col: sp.accent, bias: -0.01 });
}
function garb(S, sp, hipY, H, shY) {
  if (sp.garb === 'none') return;
  const c = sp.garbCol, R = rng(sp.seed + 3);
  if (sp.garb === 'loincloth' || sp.garb === 'rags') for (const z of [1, -1]) { const x0 = -0.09 * H; const pts = [[x0, hipY, z * 0.07 * H], [-x0, hipY, z * 0.07 * H]]; for (let i = 4; i >= 0; i--) pts.push([-x0 * (i / 2 - 1) * 1, hipY - 0.2 * H - R() * 0.1 * H, z * 0.08 * H + Math.sin(S.t * 2 + i) * 0.01 * H]); S.poly(pts, { col: c, bias: z > 0 ? 0.03 : -0.03, shade: 0.2 }); }
  if (sp.garb === 'rags') for (const s of [-1, 1]) S.poly([[s * 0.04 * H, shY, 0.07 * H], [s * 0.15 * H, shY - 0.02 * H, 0.06 * H], [s * 0.13 * H, shY - 0.22 * H - R() * 0.1 * H, 0.07 * H], [s * 0.05 * H, shY - 0.18 * H, 0.08 * H]], { col: c, bias: 0.03 });
  if (sp.garb === 'frayed') {
    const W0 = 0.1 * H; S.ell([0, hipY + 0.01 * H, 0], [0.108 * H, 0.022 * H, 0.078 * H], { col: darken(c, 0.2), bias: 0.04 });
    for (const z of [1, -1]) { const pts = [[-W0, hipY, z * 0.075 * H], [W0, hipY, z * 0.075 * H]], n = 8, hem = [];
      for (let i = n; i >= 0; i--) { const x = -1.25 * W0 + 2.5 * W0 * (i / n), y = hipY - 0.2 * H - (i % 2 ? 0.05 * H : 0) - R() * 0.03 * H; hem.push([x, y, z * 0.09 * H + Math.sin(S.t * 2 + i) * 0.008 * H]); }
      S.poly([...pts, ...hem], { col: c, bias: z > 0 ? 0.03 : -0.03, shade: 0.2 });
      hem.forEach((p, i) => { for (let k = 0; k < 2; k++) { const L = (0.05 + R() * 0.11) * H, pp = [p, add(p, [Math.sin(S.t * 2 + i + k) * 0.01 * H, -L * 0.5, 0.004 * H * k]), add(p, [Math.sin(S.t * 2.3 + i) * 0.02 * H + (k ? 0.01 : -0.01) * H, -L, 0.01 * H * k])]; S.tube(pp, [0.0035 * H, 0.0012 * H], { col: darken(c, 0.1), ink: 1.5, bias: z > 0 ? 0.035 : -0.035 }); } }); }
  }
  if (sp.garb === 'armor') { for (const s of [-1, 1]) S.ell([s * 0.17 * H, shY, 0], [0.07 * H, 0.05 * H, 0.07 * H], { col: '#6a6e78', bias: 0.04, gloss: true }); S.ell([0, shY - 0.12 * H, 0.03 * H], [0.13 * H, 0.15 * H, 0.09 * H], { col: '#6a6e78', bias: 0.02, gloss: true }); }
  if (sp.garb === 'robe') S.tube([[0, 0.02 * H, 0.02 * H], [0, shY - 0.02 * H, 0]], [0.2 * H, 0.1 * H], { col: c, bias: 0.04, ink: 7 });
}
function spines(S, sp, torso, H, n = 6) { for (let i = 0; i < n; i++) { const f = torso.surf(Math.PI, -0.6 + i * 0.28); S.spike(f.p, add(f.p, add(mul(f.n, H * 0.08), [0, H * 0.05, 0])), H * 0.02, { col: sp.horn, bias: -0.01 }); } }

// ------------------------------------------------------------------ plans
const PLANS = {};
PLANS.biped = (S, sp) => {
  const H = sp.height, t = S.t, W = sp.walk || 0, B = BUILD[sp.build] || BUILD.average, pose = sp.pose, crouch = pose === 'crouch' ? 0.7 : 1;
  const hipY = 0.5 * H * crouch, lean = B.lean + (pose === 'reach' ? 0.1 : 0), sway = Math.sin(t * 1.4) * 0.015, dig = sp.legStyle !== 'plantigrade';
  const hs = 0.085 * H * (sp.headScale || 1), lw = B.lw * 0.04 * H * (sp.thick || 1);
  const body = skinTex(sp, { belly: -0.15 });
  for (const s of [-1, 1]) {
    const ph = W + (s > 0 ? Math.PI : 0), hip = [s * 0.07 * H, hipY, 0], fx = s * 0.1 * H, lift = Math.max(0, Math.sin(ph)) * 0.06 * H, fz = Math.cos(ph) * 0.1 * H * (W ? 1 : 0), ft = [fx, 0.03 * H + lift, fz];
    if (!dig) { limb(S, sp, hip, ft, hipY * 0.52, hipY * 0.52, [0, 0, 1], lw * 1.7, lw * 0.9); foot(S, sp, add(ft, [0, -0.02 * H, 0]), 0.032 * H * (sp.footScale || 1), sp.legStyle); }
    else { const knee = add(hip, [0, -hipY * 0.45, 0.1 * H]), ank = [fx, 0.2 * H * crouch + lift, fz - 0.05 * H], ball = [fx, 0.02 * H + lift, fz + 0.05 * H]; S.tube(smoothPts([hip, knee, ank, ball], 4), [lw * 1.2, lw * 0.9, lw * 0.5, lw * 0.5], { col: sp.skin, pat: 'none' }); foot(S, sp, add(ball, [0, -0.015 * H, 0.0]), 0.03 * H, sp.legStyle === 'hoof' ? 'hoof' : 'claw'); }
  }
  S.ell([0, hipY + 0.01 * H, 0], [0.105 * H * B.tw, 0.065 * H, 0.075 * H], { col: sp.skin, tex: skinTex(sp, {}) });
  const tc = [0, hipY + 0.17 * H, 0.01 * H * lean * 3 + sway * H], torso = S.ell(tc, [0.13 * H * B.tw, 0.17 * H, 0.085 * H], { col: sp.skin, rot: [lean + sway, 0, 0], tex: body });
  if (B.bel) S.ell([0, hipY + 0.1 * H, 0.07 * H], [0.12 * H, 0.11 * H, 0.09 * H], { col: sp.skin, bias: 0.01, tex: skinTex(sp, { belly: 0 }) });
  const shY = tc[1] + 0.14 * H * Math.cos(lean), shZ = tc[2] + 0.14 * H * Math.sin(lean), headC = [0, shY + 0.075 * H, shZ + 0.03 * H + lean * 0.08 * H];
  S.tube([[0, shY - 0.03 * H, shZ], headC], [0.04 * H * B.lw, 0.035 * H], { col: sp.skin, bias: -0.02 });
  const aL = 0.16 * H * (sp.armLen || 1);
  for (let pair = 0; pair < Math.ceil((sp.arms || 2) / 2); pair++) for (const s of [-1, 1]) {
    const sh = [s * 0.15 * H * B.tw, shY - 0.02 * H - pair * 0.1 * H, shZ - pair * 0.01 * H], ph = W + (s > 0 ? 0 : Math.PI) + pair;
    let tg = [s * (0.17 * H * B.tw + 0.05 * H + pair * 0.06 * H), hipY - 0.03 * H - pair * 0.1 * H + Math.sin(t * 1.2 + s + pair) * 0.01 * H, shZ + 0.04 * H + Math.sin(ph) * (W ? 0.08 * H : 0)];
    if (pose === 'reach' || pose === 'loom') tg = [s * 0.14 * H, shY + 0.02 * H - pair * 0.1 * H + Math.sin(t * 2 + s) * 0.03 * H, shZ + aL * 1.9];
    limb(S, sp, sh, tg, aL, aL, [0, -0.2, -1], lw * 0.9, lw * 0.5);
    hand(S, sp, tg, norm(sub(tg, sh)), 0.03 * H, s);
  }
  const hd = buildHead(S, sp, headC, hs, sp.head, [lean * 0.5 + Math.sin(t * 0.9) * 0.03 + (sp.headPitch || 0), 0, Math.sin(t * 0.7) * 0.04 + (sp.headTilt || 0)]);
  if (sp.trophy) { const tr = sp.trophy, ts = sp.trophySide || 1, tp = [ts * 0.12 * H * B.tw, shY - 0.005 * H, shZ + 0.05 * H], tsp = { ...sp, skin: '#efeae6', belly: '#fff', dark: '#8a8088', eyes: { n: 2, col: '#8adcff', pupil: 'round', size: 1.3, glow: true, layout: 'auto' }, head: tr, horns: 'none', teeth: 'few', pattern: 'smooth', jawOpen: 0.12, trophy: null, drool: false, headOpts: null };
    S.tube([[ts * 0.04 * H, shY, shZ], tp], [0.012 * H, 0.01 * H], { col: sp.garbCol, bias: 0.05 }); buildHead(S, tsp, tp, hs * 0.58, tr, [0.15, ts * 0.2, ts * 0.3]); }
  if (sp.tentacles && (sp.tentacles.where === 'face' || sp.tentacles.where === 'beard')) { const n = sp.tentacles.n || 5; for (let i = 0; i < n; i++) { const x = (i / Math.max(1, n - 1) - 0.5) * hs * 1.1; tentacle(S, sp, add(headC, [x, -hs * 0.55, hs * 0.75]), [x * 0.5, -0.5, 1], (sp.tentacles.len || 0.25) * H, hs * 0.16, { ph: i * 1.3, wave: 0.6, droop: 1.2, seg: 14, bias: 0.05, spd: 1.8 }); } }
  else if (sp.tentacles) { const n = sp.tentacles.n || 4; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; tentacle(S, sp, [s * 0.05 * H, shY - 0.05 * H, shZ - 0.07 * H], [s * 0.7, 0.4 + (i % 3) * 0.3, -0.7], (sp.tentacles.len || 0.7) * H, 0.03 * H * (sp.tentacles.thick || 1), { ph: i * 1.1, wave: 0.7, bias: -0.04 }); } }
  if (sp.wings !== 'none') wings(S, sp, [0, shY - 0.05 * H, shZ - 0.07 * H], H * 0.55, sp.wings);
  if (sp.tail !== 'none') tail(S, sp, [0, hipY - 0.02 * H, -0.06 * H], H * 0.45, 0.03 * H, sp.tail);
  if (sp.spines) spines(S, sp, torso, H);
  garb(S, sp, hipY, H, shY);
};
PLANS.quad = (S, sp) => {
  const H = sp.height, t = S.t, W = sp.walk || 0, B = BUILD[sp.build] || BUILD.average, lw = 0.04 * H * B.lw, by = 0.55 * H, bl = (sp.length || 0.4) * H;
  for (const z of [1, -1]) for (const s of [-1, 1]) {
    const ph = W + (s > 0 ? 0 : Math.PI) + (z > 0 ? 0 : Math.PI * 0.5), lift = Math.max(0, Math.sin(ph)) * 0.07 * H, fz = z * 0.26 * H + Math.cos(ph) * 0.08 * H * (W ? 1 : 0), hip = [s * 0.12 * H, by - 0.04 * H, z * 0.26 * H], ft = [s * 0.13 * H, 0.03 * H + lift, fz];
    if (z < 0 || sp.legStyle !== 'plantigrade') { const knee = add(hip, [0, -by * 0.4, 0.09 * H]), ank = [ft[0], 0.2 * H + lift, fz - 0.05 * H]; S.tube(smoothPts([hip, knee, ank, ft], 4), [lw * 1.3, lw * 0.9, lw * 0.5, lw * 0.5], { col: sp.skin }); }
    else limb(S, sp, hip, ft, by * 0.5, by * 0.5, [0, 0, 1], lw * 1.1, lw * 0.6);
    foot(S, sp, add(ft, [0, -0.02 * H, 0]), 0.03 * H, sp.legStyle === 'hoof' ? 'hoof' : 'claw');
  }
  const body = S.ell([0, by, 0], [0.17 * H * B.tw, 0.19 * H, bl], { col: sp.skin, rot: [Math.sin(t * 1.3) * 0.015, 0, 0], tex: skinTex(sp, { belly: -0.2 }) });
  const hc = [0, by + 0.2 * H, bl + 0.05 * H];
  S.tube([[0, by + 0.05 * H, bl * 0.7], hc], [0.11 * H * B.lw, 0.07 * H], { col: sp.skin, bias: -0.02 });
  buildHead(S, sp, hc, 0.1 * H * (sp.headScale || 1), sp.head === 'human' ? 'wolf' : sp.head, [0.1, 0, Math.sin(t) * 0.03]);
  if (sp.wings !== 'none') wings(S, sp, [0, by + 0.15 * H, bl * 0.3], H * 0.8, sp.wings);
  if (sp.tail !== 'none') tail(S, sp, [0, by + 0.05 * H, -bl * 0.95], H * 0.5, 0.035 * H, sp.tail); if (sp.spines) spines(S, sp, body, H);
};
PLANS.arachnid = (S, sp) => {
  const H = sp.height, t = S.t, W = sp.walk || 0, nl = sp.legs && sp.legs !== 2 ? sp.legs : 8, lw = 0.034 * H, by = 0.4 * H;
  for (let i = 0; i < nl; i++) { const s = i % 2 ? 1 : -1, k = (i >> 1) / Math.max(1, nl / 2 - 1), z = (0.5 - k) * 0.3 * H + 0.05 * H, ph = W + i * 1.9, lift = Math.max(0, Math.sin(ph)) * 0.04 * H, spread = (0.42 + 0.1 * Math.sin(k * 3)) * H * (sp.legSpan || 1);
    const root = [s * 0.1 * H, by, z * 0.5], knee = [s * spread * 0.5, H * 0.95 - k * 0.1 * H + Math.sin(t * 1.5 + i) * 0.01 * H, z * 1.1 + 0.05 * H], foot_ = [s * spread, lift, z * 1.9 + (0.5 - k) * 0.1 * H], mid = lerp(knee, foot_, 0.5);
    S.tube(smoothPts([root, knee, add(mid, [s * 0.03 * H, 0, 0]), foot_], 4), [lw * 1.3, lw * 1.1, lw * 0.7, lw * 0.15], { col: sp.skin, pat: sp.pattern === 'stripes' ? 'bands' : 'none', pc: sp.dark }); }
  S.ell([0, by + 0.02 * H, -0.28 * H], [0.22 * H, 0.2 * H, 0.3 * H], { col: sp.skin, tex: skinTex(sp, {}), rot: [-0.25 + Math.sin(t * 1.4) * 0.02, 0, 0] });
  S.ell([0, by, 0.05 * H], [0.14 * H, 0.1 * H, 0.17 * H], { col: sp.skin, tex: skinTex(sp, {}) });
  const hc = [0, by - 0.01 * H, 0.26 * H];
  buildHead(S, sp, hc, 0.085 * H, sp.head === 'human' ? 'insect' : sp.head, [0.3, 0, 0]);
  for (const s of [-1, 1]) S.spike([s * 0.03 * H, by - 0.05 * H, 0.32 * H], [s * 0.025 * H, by - 0.16 * H, 0.4 * H], 0.025 * H, { col: sp.horn, bend: [s * 0.03 * H, 0, 0], bias: 0.05 });
};
PLANS.serpent = (S, sp) => {
  const H = sp.height, t = S.t, N = 34, L = (sp.length || 1.6) * H, R = 0.1 * H * (sp.thick || 1), pts = [], rs = [];
  for (let i = 0; i <= N; i++) { const s = i / N, back = L * (1 - s), z = 0.2 * H - back * 0.9, rise = Math.max(0, (s - 0.68) / 0.32), y = R * 0.9 + Math.pow(rise, 1.6) * H * 0.85 + (s < 0.68 ? Math.abs(Math.sin(s * 14)) * 0.02 * H : 0), x = Math.sin(s * 9 - t * 1.4) * 0.28 * H * (1 - rise * 0.9) * (0.4 + (1 - s));
    pts.push([x, y, z + rise * 0.25 * H]); rs.push(R * (0.15 + 0.85 * Math.pow(Math.sin(Math.min(1, s * 1.25) * Math.PI * 0.5), 0.6)) * (s > 0.9 ? 0.9 : 1)); }
  const body = S.tube(pts, rs, { col: sp.skin, pat: sp.pattern === 'smooth' ? 'rings' : (sp.pattern === 'scales' ? 'rings' : sp.pattern), pc: sp.dark });
  if (sp.legs > 2) for (let i = 4; i < N - 8; i += 2) for (const s of [-1, 1]) S.tube([pts[i], add(pts[i], [s * R * 1.4, -R * 0.8, 0.02 * H]), add(pts[i], [s * R * 2.2, -R * 0.9, 0.05 * H])], [R * 0.2, R * 0.08], { col: sp.dark, bias: -0.02 });
  const hp = pts[N], hs = R * 1.5 * (sp.headScale || 1);
  buildHead(S, sp, add(hp, [0, hs * 0.2, hs * 0.5]), hs, sp.head === 'human' ? 'croc' : sp.head, [0.2, 0, 0]);
};
PLANS.tentacle = (S, sp) => {
  const H = sp.height, t = S.t, T = sp.tentacles || { n: 8 }, n = T.n || 8, stance = T.stance || 'rise', core = T.core || 'mass', bob = Math.sin(t * 1.1) * 0.012 * H;
  const cy = stance === 'sprawl' ? 0.22 * H : stance === 'hang' ? 0.78 * H : 0.46 * H + bob, cz = 0, cr = 0.2 * H;
  const rr = rng(sp.seed + 11);
  const mass = S.ell([0, cy + 0.07 * H, cz], core === 'mass' ? [cr, 0.3 * H, cr] : [cr * 1.2, cr * 1.2, cr * 1.2], { col: sp.skin, rot: core === 'mass' ? [-0.25, 0, 0] : [0, 0, 0], tex: skinTex(sp, { belly: -0.3 }), bias: 0.002 });
  const E = sp.eyes, hs = cr;
  if (core === 'eye') { mass.add(0, 0.05, (g, K) => eyeArt(g, K, { r: cr * 0.75, col: '#ece4d0', pupil: E.pupil, glow: false, pc: sp.accent, squash: 1, lid: 0.05 }), 0.02); }
  else {
    for (const [lon, lat, r] of eyePos(sp, { }, hs * 1.1, [0.5, -0.25])) mass.add(lon, lat, (g, K) => eyeArt(g, K, { r: r * 1.15, col: E.col, pupil: E.pupil, glow: E.glow, lid: E.lid ?? 0.1, lidSlope: lon < 0 ? 0.4 : -0.4 }), 0.02);
    if (core === 'maw') mass.add(0, -0.45, (g, K) => maw(g, K, cr * 0.8, 1), 0.02);
    else { const beakC = [0, cy - 0.07 * H, cz + cr * 0.75]; S.ell(beakC, [cr * 0.42, cr * 0.34, cr * 0.4], { col: sp.accent, tex: (e) => e.add(0, -0.1, (g, K) => maw(g, K, cr * 0.3, 1), 0.02), bias: 0.01 }); }
  }
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.3, bx = Math.sin(a) * cr * 0.8, bz = Math.cos(a) * cr * 0.8, out = [Math.sin(a), 0, Math.cos(a)], kind = stance === 'sprawl' ? 'ground' : stance === 'hang' ? 'hang' : (i % 3 === 0 ? 'reach' : 'leg');
    let L = (T.len || 1) * H * (0.65 + rr() * 0.3), d0, o = { ph: i * 1.7, wave: 0.55 };
    if (kind === 'leg') { d0 = norm([out[0] * 0.8, 0.1, out[2] * 0.8]); o = { ...o, ground: true, curlP: -2.2, wave: 0.2, droop: 0 }; L *= 0.55; }
    else if (kind === 'reach') { d0 = norm([out[0] * 0.5, 1.3, out[2] * 0.5 + 0.35]); o = { ...o, wave: 0.8, curlP: -0.4, curlY: (i % 2 ? 1 : -1) * 0.6 }; }
    else if (kind === 'ground') { d0 = norm([out[0], 0.05, out[2]]); o = { ...o, ground: true, wave: 0.9, curlY: (i % 2 ? 1 : -1) * 1.2 }; }
    else { d0 = norm([out[0] * 0.5, -1, out[2] * 0.5]); o = { ...o, wave: 0.35, droop: 0 }; }
    tentacle(S, sp, [bx, cy - 0.08 * H, cz + bz], d0, L, 0.065 * H * (T.thick || 1), { ...o, bias: out[2] > 0 ? 0.01 : -0.01 });
  }
  if (core === 'eye') for (let i = 0; i < Math.min(5, sp.eyes.n); i++) { const a = i * 1.26 + 0.5; tentacle(S, sp, [Math.sin(a) * cr, cy + cr * 0.9, Math.cos(a) * cr * 0.6], [Math.sin(a) * 0.5, 1, 0.2], 0.3 * H, 0.025 * H, { tip: 'eye', ph: i, wave: 0.5, seg: 14 }); }
};
PLANS.blob = (S, sp) => {
  const H = sp.height, t = S.t, R = rng(sp.seed + 21), nl = sp.lumps || 7, lumps = [];
  for (let i = 0; i < nl; i++) { const a = R() * TAU, d = i ? R() * 0.28 * H : 0, r = (i ? 0.1 + R() * 0.12 : 0.3) * H; lumps.push({ c: [Math.sin(a) * d, r * 0.85 + (i ? R() * 0.35 * H : 0) + Math.sin(t * 1.5 + i) * 0.01 * H, Math.cos(a) * d * 0.7], r }); }
  lumps.sort((a, b) => a.c[2] - b.c[2]);
  for (const l of lumps) { const e = S.ell(l.c, [l.r * 1.1, l.r * (1 + Math.sin(t * 2 + l.c[0] * 9) * 0.05), l.r], { col: sp.skin, gloss: sp.pattern === 'slime', tex: skinTex(sp, {}), shade: 0.2 }); const E = sp.eyes; if (R() < 0.7) e.add((R() - 0.5) * 1.2, (R() - 0.4) * 0.9, (g, K) => eyeArt(g, K, { r: l.r * 0.24, col: E.col, pupil: E.pupil, glow: E.glow, lid: 0.1 }), 0.02); else e.add((R() - 0.5) * 1.2, (R() - 0.5) * 0.8, (g, K) => maw(g, K, l.r * 0.3, 1), 0.02); }
  const T = sp.tentacles; for (let i = 0; i < (T ? T.n || 4 : 3); i++) { const a = R() * TAU; tentacle(S, sp, [Math.sin(a) * 0.2 * H, 0.1 * H, Math.cos(a) * 0.15 * H], [Math.sin(a), 0.3, Math.cos(a)], 0.45 * H, 0.04 * H, { ph: i * 2, ground: true, wave: 0.7, tip: T?.tip }); }
  for (let i = 0; i < (sp.limbs || 0); i++) { const l = lumps[Math.floor(R() * lumps.length)], s = R() < 0.5 ? -1 : 1, st = add(l.c, [s * l.r * 0.8, 0, l.r * 0.6]), tg = add(st, [s * 0.15 * H, 0.1 * H * (R() - 0.2), 0.15 * H]); limb(S, sp, st, tg, 0.1 * H, 0.1 * H, [0, 1, 0], 0.025 * H, 0.015 * H); hand(S, { ...sp, hands: sp.hands === 'claws' ? 'fingers' : sp.hands }, tg, sub(tg, st), 0.02 * H, s); }
  for (let i = 0; i < 4; i++) { const l = lumps[i % lumps.length], x = l.c[0] + (R() - 0.5) * l.r; S.tube([[x, l.c[1], l.c[2] + l.r * 0.8], [x, l.c[1] - l.r * 0.6 - Math.sin(t * 2 + i) * 0.01 * H, l.c[2] + l.r * 0.9], [x, 0.03 * H, l.c[2] + l.r * 0.9]], [0.012 * H, 0.008 * H], { col: lighten(sp.skin, 0.2), bias: 0.05, gloss: true }); }
};
PLANS.wraith = (S, sp) => {
  const H = sp.height, t = S.t, fl = (sp.float ?? 0.12) * H + Math.sin(t * 1.3) * 0.015 * H, R = rng(sp.seed + 31), robe = sp.garbCol, tipY = fl;
  for (let i = 0; i < 9; i++) { const x = (i / 8 - 0.5) * 0.3 * H, len = (0.14 + R() * 0.12) * H; const pts = []; for (let k = 0; k <= 8; k++) pts.push([x * (1 + k * 0.06) + Math.sin(t * 2 + k * 0.6 + i) * 0.015 * H * k * 0.3, fl + 0.06 * H - k / 8 * len + 0.0, (R() - 0.5) * 0.1 * H]); S.tube(pts, [0.028 * H, 0.004 * H], { col: robe, shade: 0.3, bias: i % 2 ? 0.03 : -0.03, gloss: false }); }
  S.tube([[0, fl + 0.08 * H, 0], [0, 0.62 * H, 0.01 * H]], [0.17 * H, 0.07 * H], { col: robe, shade: 0.3, gloss: false });
  const hc = [0, 0.74 * H, 0.03 * H], hs = 0.08 * H;
  S.ell(hc, [hs * 1.15, hs * 1.4, hs * 1.15], { col: darken(robe, 0.2), shade: 0.3 }).add(0, 0.0, (g, K) => { g.fillStyle = '#07040a'; g.beginPath(); g.ellipse(0, 0, hs * 0.75, hs * 0.95, 0, 0, TAU); g.fill(); }, 0.05);
  const hood = S.ell(add(hc, [0, 0, hs * 0.2]), [hs * 0.8, hs * 1.0, hs * 0.5], { col: '#07040a', shade: 0, ink: 0, bias: 0.02 });
  for (const [lon, lat, r] of eyePos(sp, {}, hs, [0.3, 0.0])) hood.add(lon, lat, (g, K) => eyeArt(g, K, { r: r * 0.9, col: sp.eyes.col, pupil: 'none', glow: true, squash: 0.7 }), 0.02);
  const sh = 0.62 * H;
  for (const s of [-1, 1]) { const tg = [s * 0.18 * H, 0.42 * H + Math.sin(t * 1.7 + s) * 0.03 * H, 0.3 * H + (sp.pose === 'reach' ? 0.15 * H : 0)]; limb(S, { ...sp, skin: darken(robe, 0.1) }, [s * 0.1 * H, sh, 0.01 * H], tg, 0.16 * H, 0.16 * H, [0, -1, -0.4], 0.025 * H, 0.012 * H); hand(S, { ...sp, hands: 'fingers', skin: sp.belly }, tg, [0, -0.2, 1], 0.028 * H, s); }
  if (sp.wings !== 'none') wings(S, sp, [0, 0.58 * H, -0.05 * H], H * 0.7, sp.wings);
};

// ------------------------------------------------------------------ sprite
const cache = new Map();
export function measure(spec) {
  const sp = normSpec(spec), key = JSON.stringify({ ...sp, t: 0, walk: 0 });
  if (cache.has(key)) return cache.get(key);
  let top = 0, R = 0, low = 0;
  for (const t of [0, 1.3, 2.6, 3.9, 5.2]) { const S = new Scene(null, 0, 1, sp.seed, t); PLANS[sp.plan]?.(S, { ...sp, walk: 0 }); top = Math.max(top, S.bb.maxY); R = Math.max(R, S.bb.R); low = Math.min(low, S.bb.minY); }
  const cardH = Math.max(top * 1.06 + 0.02, R / 0.27), m = { cardH, top, R, K: 1000 / cardH };
  cache.set(key, m); return m;
}
defineSprite('beast', { height: 2, draw(g, ang, o) {
  const sp = normSpec(o.beast ?? o), m = measure(o.beast ?? o), S = new Scene(g, ang, m.K, sp.seed, o.t || 0);
  g.lineJoin = 'round'; g.lineCap = 'round';
  if (sp.rim) { // v0.13 rim outline: a thin bright halo around the whole silhouette (like a sticker edge) so the creature pops against dark sets
    const cv = g.canvas, tmp = document.createElement('canvas'); tmp.width = cv.width; tmp.height = cv.height; const tg = tmp.getContext('2d'); tg.setTransform(g.getTransform()); tg.lineJoin = 'round'; tg.lineCap = 'round';
    const S2 = new Scene(tg, ang, m.K, sp.seed, o.t || 0); PLANS[sp.plan]?.(S2, { ...sp, walk: o.walk || 0 }); S2.flush();
    const mk = document.createElement('canvas'); mk.width = cv.width; mk.height = cv.height; const mg = mk.getContext('2d'); mg.drawImage(tmp, 0, 0); mg.globalCompositeOperation = 'source-in'; mg.fillStyle = sp.rim; mg.fillRect(0, 0, mk.width, mk.height);
    const k = cv.width / 600, r = (sp.rimW || 3.2) * k; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.shadowColor = sp.rim; g.shadowBlur = r * 2.2;
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.drawImage(mk, Math.cos(a) * r, Math.sin(a) * r); } g.shadowBlur = 0; g.drawImage(tmp, 0, 0); g.restore(); return;
  }
  PLANS[sp.plan]?.(S, { ...sp, walk: o.walk || 0 }); S.flush();
} });
/** actor for story.js actorsAt. spec = preset name or spec object. o: heading (REQUIRED, radians), t (seconds), walk (radians), size (override real height in m) */
export function beastActor(id, spec, pos, o = {}) {
  const sp = normSpec(spec), m = measure(spec), size = o.size ? (o.size / sp.height) * m.cardH : m.cardH, UNIT = 0.00225;
  return { id, kind: 'sprite', pos, res: 'hi', seed: o.seed ?? sp.seed, s: size / (1000 * UNIT), heading: o.heading ?? 0, blob: o.blob, noShadow: o.noShadow, order: o.order, tint: o.tint, ground: pos[1], spec: { sprite: 'beast', beast: typeof spec === 'string' ? spec : sp, t: o.t || 0, walk: o.walk || 0 } };
}
