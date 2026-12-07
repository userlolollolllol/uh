// creature.js (v0.11): the MONSTER DETAIL LAYER for lanky.js.
// A monster outfit (frame:'mo' or creature:true|{...}) gets, on top of the normal lanky body: mottled bruised skin, sunken sockets and cheeks,
// veins, cracked skin and weeping sores, black tear streaks, stitched scars, slit nostrils, a wet red-rimmed void eye, an irregular fanged mouth
// with gums + saliva + drool, corded neck tendons, torn clothes (ribs through the shirt, ragged cuffs and hems, stains), knuckled veiny hands with
// hooked glossy claws, torn knees, veiny dirty feet, and optional antlers / extra eyes.
// Everything is a pure function of the seed (repeatable renders) and scales with lod: 0 wide shot, 1 mid, 2 close-up (more veins, pores, gloss).
// v0.16: UNIVERSAL MONSTER PROMPT layer (references/UNIVERSAL-MONSTER-PROMPT.md): form-following contour lines, asymmetry (swollen cheek vs sagging cheek, drooping lid, puckered mouth,
// raised shoulder, longer arm), internal pressure (swollen throat, tight skin over ribs), three-tone shading, small wet highlights. On by default; cfg.md:false turns it off.
// cfg adds: bandolier (v0.17 shell strap), swell (+1|-1 cheek side, default 1), lidDroop (+1|-1, default -1), pucker (true: radial lip creases), throat (false), md (false), contour (0..2 line density, default 1)
// outfit.creature = true | { antlers, extraEyes (n), ribs (false to turn off), scars (n), tears (false), drool (false), sores (n), veins (0..2) }

const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgba = (h, a) => { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; };
const rngK = (seed, k) => { let s = (Math.floor(seed * 9973) + k * 7919 + 12345) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

export function isCreature(o) { return !!(o && (o.creature || o.frame === 'mo')); }

export function makeCreature(X) {
  const { g, hh, u, ow, Y, cx, hx, shade, mix, INK, seed, lod, part, stroke, cr, ribbon, trace, bbox, skin, o, vSide, vDir, facing, isBack } = X;
  const cfg = typeof o.creature === 'object' ? o.creature : {};
  const rng = (k) => rngK(seed, k);
  const dark = '#140a1e', blood = '#5a0f18', bruise = '#5b3a62', sick = '#4d6a58', bone = '#cdbf9f';
  const fr = 1 - vSide;                                     // how frontal the face is
  const blob = (x, y, rx, ry, col, a) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore(); };
  const mottle = (pts, k, n = 14, al = 0.14) => { const [x0, y0, x1, y1] = bbox(pts), r = rng(k); g.save(); trace(pts); g.clip(); const cols = [bruise, sick, dark, '#8a7a3a', blood];
    for (let i = 0; i < n; i++) blob(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), (0.04 + r() * 0.12) * hh, (0.04 + r() * 0.12) * hh, cols[i % cols.length], al * (0.6 + r() * 0.8)); g.restore(); };
  /** a branching vein; depth = how many times it forks */
  const vein = (x, y, ang, len, w, depth, r, col = '#3a3a6a', al = 0.5) => { const pts = [[x, y]]; let a = ang; const n = 6;
    for (let i = 0; i < n; i++) { a += (r() - 0.5) * 0.8; x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; pts.push([x, y]); }
    stroke(cr(pts, false, 3), w, col, al);
    if (depth > 0) for (const k of [2, 4]) { const sg = r() < 0.5 ? -1 : 1; vein(pts[k][0], pts[k][1], a + sg * (0.6 + r() * 0.5), len * 0.55, w * 0.7, depth - 1, r, col, al * 0.9); } };
  const sore = (x, y, rad, r) => { // weeping lesion: ring of inflamed skin, dark red wet centre, gloss
    blob(x, y, rad * 1.9, rad * 1.7, '#7a2a3a', 0.35);
    g.beginPath(); for (let i = 0; i <= 12; i++) { const a = (i / 12) * 6.283, rr = rad * (0.8 + 0.35 * r()); i ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8); } g.closePath();
    g.fillStyle = '#3a0a14'; g.fill(); g.lineWidth = 0.9 * u; g.strokeStyle = rgba(INK, 0.7); g.stroke();
    g.fillStyle = 'rgba(200,70,80,0.55)'; g.beginPath(); g.ellipse(x + rad * 0.1, y + rad * 0.1, rad * 0.55, rad * 0.4, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(x - rad * 0.3, y - rad * 0.3, rad * 0.22, rad * 0.12, -0.5, 0, 7); g.fill(); };
  const crack = (x, y, ang, len, r, w = 1) => { // fissure with dark-red inside and raised lips
    const pts = [[x, y]]; let a = ang; for (let i = 0; i < 6; i++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * len / 6; y += Math.sin(a) * len / 6; pts.push([x, y]); }
    stroke(pts, 3.4 * u * w, '#e8b8a8', 0.28); stroke(pts, 2 * u * w, blood, 0.9); stroke(pts, 0.9 * u * w, '#000', 0.9);
    if (lod >= 1) for (let i = 2; i < pts.length - 1; i += 2) stroke([pts[i], [pts[i][0] + (r() - 0.5) * 0.05 * hh, pts[i][1] + (r() - 0.2) * 0.05 * hh]], 0.9 * u, '#000', 0.7); };
  /** a stitched scar: slit + puffy edges + thread crossings with knots */
  const scar = (pts, r) => { const L = cr(pts, false, 6);
    stroke(L, 5 * u, '#d89a98', 0.4); stroke(L, 2.6 * u, blood, 0.95); stroke(L, 1 * u, '#000', 0.9);
    for (let i = 2; i < L.length - 2; i += 2) { const a = L[i - 1], b = L[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, w = 0.035 * hh;
      stroke([[L[i][0] - nx * w, L[i][1] - ny * w], [L[i][0] + nx * w, L[i][1] + ny * w]], 1.5 * u, '#17120f', 0.95);
      g.fillStyle = '#17120f'; for (const s of [-1, 1]) { g.beginPath(); g.arc(L[i][0] + s * nx * w, L[i][1] + s * ny * w, 1.3 * u, 0, 7); g.fill(); } } };


  // ---------- v0.16 universal monster prompt layer ----------
  const MD = cfg.md !== false, SW = cfg.swell ?? 1, LD = cfg.lidDroop ?? -1, CD = cfg.contour ?? 1;
  const W_ = (a) => a * hh;
  /** concentric contour arcs that wrap around a bulge: tight at the bulge, wider apart outward (lines behave like topographic contours) */
  const arcLines = (x, y, rx, ry, a0, a1, n, w, col, al) => { for (let i = 0; i < n; i++) { const k = 1 + i * 0.22 * (1 + 0.25 * i), P = [];
    for (let j = 0; j <= 8; j++) { const a = a0 + (a1 - a0) * (j / 8); P.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
    stroke(cr(P, false, 4), w * (1 - 0.1 * i), col, al * (1 - 0.12 * i)); } };
  /** parallel sagging lines under a heavy soft mass (spacing opens toward the bottom) */
  const sagLines = (x0, x1, y0, n, sag, w, al) => { for (let i = 0; i < n; i++) { const y = y0 + i * W_(0.016) * (1 + 0.3 * i), d = sag * (1 + 0.15 * i);
    stroke(cr([[x0, y], [(x0 + x1) / 2, y + d], [x1, y - d * 0.2]], false, 5), w, INK, al * (1 - 0.1 * i)); } };
  const wet = (x, y, rx, ry, a = 0.5, rot = -0.4) => { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); };

  const C = {};

  // ---------- antlers (behind the head) ----------
  C.antlers = () => {
    if (!cfg.antlers || vSide > 0.7) return; const crown = Y(0), sp = 1 - 0.55 * vSide;
    const branch = (pts, w0, w1, depth, s, r) => { // pts in head units relative to the skull top; s = side
      const K = 0.74, P = pts.map(([a, b]) => [hx + s * a * K * hh * sp, crown + b * K * hh]);
      const wd = P.map((_, i) => (w0 + (w1 - w0) * (i / (P.length - 1))) * hh * 1.9);
      const L = cr(P, false, 5), wl = []; for (let i = 0; i < L.length; i++) wl.push(wd[Math.min(wd.length - 1, Math.floor(i / 5))] * (1 - 0.1 * ((i % 5) / 5)));
      part(ribbon(L, wl, 'round', 'round'), bone, { shadeA: 0.3, shadeFrom: 0.5, w: ow * 0.9 });
      for (let i = 4; i < L.length - 3; i += 5) stroke([L[i], L[i + 3]], 1 * u, '#6a5a3a', 0.5);               // grooves along the bone
      if (depth > 0) for (let k = 1; k < P.length - 1; k++) { if (r() < 0.8) { const [a, b] = pts[k], t = pts[k + 1][0] - a, v = pts[k + 1][1] - b;
        branch([[a, b], [a + 0.5 * t + 0.05 * (r() - 0.2), b - 0.18 - r() * 0.16], [a + 0.3 + 0.18 * r(), b - 0.5 - r() * 0.2]], w0 * 0.5, w1 * 0.3, depth - 1, s, r); } }
    };
    for (const s of [-1, 1]) { const r = rng(900 + (s > 0 ? 1 : 2)); // main beam sweeps out and up
      branch([[0.16, 0.08], [0.3, -0.32], [0.62, -0.62], [0.98, -0.8], [1.3, -1.28], [1.35, -1.6]], 0.075, 0.016, 1, s, r);
      branch([[0.24, -0.1], [0.5, -0.3], [0.7, -0.22], [0.88, -0.42]], 0.045, 0.012, 0, s, r);
      // shreds of dried velvet hanging off the bone
      for (let i = 0; i < 4; i++) { const a = 0.5 + r() * 0.5, b = -0.4 - r() * 0.3, x = hx + s * a * hh * sp, y = crown + b * hh, L = (0.12 + r() * 0.15) * hh;
        part(ribbon([[x, y], [x + s * 0.02 * hh, y + L * 0.5], [x + s * (0.005 + 0.03 * r()) * hh, y + L]], [0.03 * hh, 0.022 * hh, 0.004 * hh], 'round', 'round'), '#5a2a30', { shade: false, w: ow * 0.5 }); } }
  };
  C.coronet = (hp) => { if (!cfg.antlers || vSide > 0.7) return; for (const s of [-1, 1]) { // rough bone burrs where the antlers leave the skull
    const x = hx + s * 0.2 * hh * (1 - 0.55 * vSide), y = Y(0.1); const r = rng(950 + s);
    for (let i = 0; i < 9; i++) { const a = r() * 6.283; g.fillStyle = shade(bone, 0.85 + 0.2 * r()); g.beginPath(); g.ellipse(x + Math.cos(a) * 0.05 * hh, y + Math.sin(a) * 0.025 * hh, 0.018 * hh, 0.012 * hh, a, 0, 7); g.fill(); g.lineWidth = 0.7 * u; g.strokeStyle = INK; g.globalAlpha = 0.6; g.stroke(); g.globalAlpha = 1; }
    blob(x, y + 0.03 * hh, 0.09 * hh, 0.05 * hh, blood, 0.5); } };

  // ---------- the head ----------
  C.head = (hp, fcx, eyeY, ex) => {
    if (isBack) return; const r = rng(10);
    g.save(); trace(hp); g.clip();
    mottle(hp, 11, lod >= 1 ? 22 : 14, 0.15);
    if (fr > 0.25) {
      for (const s of [-1, 1]) {
        blob(fcx + s * ex * 2.15, Y(0.4), 0.17 * hh, 0.22 * hh, dark, 0.24);                          // sunken temples
        blob(fcx + s * 0.26 * hh * fr, Y(0.84), 0.15 * hh, 0.15 * hh, dark, 0.3);                       // hollow cheeks
        blob(fcx + s * ex, eyeY + 0.015 * hh, 0.24 * hh, 0.23 * hh, '#3a1f45', 0.6);                    // bruised sockets
        blob(fcx + s * ex, eyeY + 0.02 * hh, 0.19 * hh, 0.19 * hh, '#0a0510', 0.85);
        stroke(cr([[fcx + s * (ex - 0.14 * hh), eyeY - 0.17 * hh], [fcx + s * ex, eyeY - 0.2 * hh], [fcx + s * (ex + 0.15 * hh), eyeY - 0.14 * hh]], false, 5), 3.2 * u, dark, 0.35);   // heavy brow ridge
        stroke(cr([[fcx + s * (ex - 0.12 * hh), eyeY + 0.19 * hh], [fcx + s * ex, eyeY + 0.23 * hh], [fcx + s * (ex + 0.14 * hh), eyeY + 0.18 * hh]], false, 5), 2.4 * u, '#2a1030', 0.5);   // eye bag
        if (lod >= 1) stroke(cr([[fcx + s * (ex - 0.1 * hh), eyeY + 0.24 * hh], [fcx + s * ex, eyeY + 0.27 * hh], [fcx + s * (ex + 0.12 * hh), eyeY + 0.23 * hh]], false, 5), 1 * u, INK, 0.35);
      }
      // slit nostrils (no nose)
      for (const s of [-1, 1]) { g.fillStyle = '#0a0408'; g.beginPath(); g.ellipse(fcx + s * 0.032 * hh, Y(0.605), 0.011 * hh, 0.027 * hh, s * 0.45, 0, 7); g.fill(); }
      stroke([[fcx, Y(0.46)], [fcx - 0.005 * hh, Y(0.57)]], 1.1 * u, INK, 0.2);
      // black tears
      if (cfg.tears !== false) for (const s of [-1, 1]) { const x0 = fcx + s * ex * 0.95, y0 = eyeY + 0.12 * hh, tr = rng(40 + s), P = [[x0, y0]]; let x = x0, y = y0;
        for (let i = 0; i < 6; i++) { x += s * (0.004 + 0.012 * tr()) * hh; y += (0.065 + 0.02 * tr()) * hh * (s > 0 ? 0.92 : 1); P.push([x, y]); }
        part(ribbon(P, [0.03 * hh, 0.034 * hh, 0.028 * hh, 0.024 * hh, 0.02 * hh, 0.017 * hh, 0.022 * hh], 'round', 'round'), '#08040c', { shade: false, w: 0.01 });
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(P[2][0] - 0.006 * hh, P[2][1], 0.004 * hh, 0.03 * hh, 0, 0, 7); g.fill(); }
    }
    // veins spreading from the temples / over the crown
    const vc = cfg.veins ?? 1;
    if (vc) { const vr = rng(21); for (const s of [-1, 1]) { vein(fcx + s * 0.3 * hh * fr, Y(0.38), -1.2 + (s < 0 ? 0 : -0.7) , 0.34 * hh, 1.5 * u, lod >= 1 ? 2 : 1, vr, '#33336a', 0.55);
      vein(fcx + s * 0.28 * hh * fr, Y(0.6), 1.2 * (s < 0 ? 1 : 1.0) + (s > 0 ? 0.4 : 1.6), 0.2 * hh, 1.2 * u, 1, vr, '#5a2a5a', 0.45); }
      vein(fcx, Y(0.02), 1.55, 0.2 * hh, 1.2 * u, 1, vr, '#33336a', 0.45); }
    // skull seams across the crown
    { const zr = rng(31), P = [[hx - 0.3 * hh, Y(0.12)]]; for (let i = 1; i <= 7; i++) P.push([hx - 0.3 * hh + i * 0.085 * hh, Y(0.1) + (i % 2 ? -1 : 1) * 0.02 * hh * (0.6 + zr())]); stroke(P, 1.1 * u, INK, 0.28); }
    // cracked skin + sores
    { const cr2 = rng(51); const n = (lod >= 1 ? 4 : 3); for (let i = 0; i < n; i++) crack(hx + (cr2() - 0.5) * 0.6 * hh, Y(0.1 + cr2() * 0.35), 1.6 + (cr2() - 0.5) * 2.4, (0.1 + cr2() * 0.14) * hh, cr2);
      const ns = cfg.sores ?? (lod >= 1 ? 3 : 2); for (let i = 0; i < ns; i++) { const s = i % 2 ? 1 : -1; sore(fcx + s * (0.22 + 0.1 * cr2()) * hh * fr, Y(0.55 + cr2() * 0.2) + (i % 2 ? 0.07 * hh : -0.17 * hh), (0.017 + cr2() * 0.014) * hh, cr2); } }
    // extra eyes (row on the forehead)
    if (cfg.extraEyes) { const n = cfg.extraEyes, er = rng(61); for (let i = 0; i < n; i++) { const t = n === 1 ? 0.5 : i / (n - 1), x = fcx + (t - 0.5) * 0.32 * hh * fr, y = Y(0.2) - Math.abs(t - 0.5) * 0.06 * hh;
      blob(x, y, 0.07 * hh, 0.06 * hh, dark, 0.55); g.beginPath(); g.ellipse(x, y, 0.03 * hh, 0.04 * hh * (0.8 + 0.3 * er()), 0, 0, 7); g.fillStyle = '#050507'; g.fill(); g.lineWidth = 1.2 * u; g.strokeStyle = INK; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(x - 0.008 * hh, y - 0.012 * hh, 0.006 * hh, 0, 7); g.fill(); } }
    // scars with stitches
    { const ns = cfg.scars ?? 1; if (fr > 0.35) { if (ns >= 1) scar([[fcx - 0.34 * hh, Y(0.2)], [fcx - 0.22 * hh, Y(0.12)], [fcx - 0.08 * hh, Y(0.06)]], rng(71));
      if (ns >= 2) scar([[fcx + 0.3 * hh, Y(0.5)], [fcx + 0.36 * hh, Y(0.62)], [fcx + 0.3 * hh, Y(0.8)], [fcx + 0.2 * hh, Y(0.95)]], rng(72)); } }
    // pores, blemishes, fine wrinkles
    if (lod >= 1) { const pr = rng(81); g.fillStyle = 'rgba(20,6,30,0.35)'; for (let i = 0; i < (lod >= 2 ? 90 : 40); i++) { g.beginPath(); g.arc(hx + (pr() - 0.5) * 0.7 * hh, Y(0.08 + pr() * 0.88), (0.4 + pr() * 0.8) * u, 0, 7); g.fill(); }
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) stroke([[fcx + s * (0.12 + 0.02 * i) * hh, Y(0.24 + 0.035 * i)], [fcx + s * (0.3 + 0.02 * i) * hh, Y(0.23 + 0.035 * i)]], 0.9 * u, INK, 0.2); }
    // wet sheen along the forehead + cheekbones
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.ellipse(hx - 0.14 * hh, Y(0.17), 0.1 * hh, 0.028 * hh, -0.25, 0, 7); g.fill();
    g.restore();
  };


  // ---------- v0.16 face layer: drawn AFTER the eyes and mouth (hook C.face), clipped to the head ----------
  C.face = (hp, fcx, eyeY, ex) => {
    if (!MD || isBack || fr < 0.25) return;
    const r = rng(1100), cd = CD, mx = fcx + facing * 0.03 * hh, my = Y(0.78);
    g.save(); trace(hp); g.clip();
    // forehead creases: tight and deep just over the brows, wider apart higher up, parted in the middle
    for (let i = 0; i < 3 + cd; i++) { const yy = Y(0.17 + i * (0.04 + 0.012 * i)), sg = W_(0.014 + 0.004 * i), L = W_(0.3 - 0.015 * i) * fr;
      for (const s of [-1, 1]) stroke(cr([[fcx + s * W_(0.035), yy + sg * 0.4], [fcx + s * L * 0.55, yy - sg], [fcx + s * L, yy + sg * 0.6]], false, 5), (1.2 - 0.12 * i) * u, INK, 0.34 - 0.04 * i); }
    // radial creases round each eye socket (outer corners) and a pressure ridge under each bag
    for (const s of [-1, 1]) { const x = fcx + s * (ex + W_(0.11)), y = eyeY, base = s > 0 ? 0 : Math.PI;
      for (let i = 0; i < 5; i++) { const a = base + (i - 2) * 0.34 * s * (s > 0 ? 1 : -1) * -1, L = W_(0.045 + 0.04 * r());
        stroke([[x, y], [x + Math.cos(a) * L, y + Math.sin(a) * L * 1.2]], 0.9 * u, INK, 0.34); }
      stroke(cr([[fcx + s * (ex - W_(0.13)), eyeY + W_(0.27)], [fcx + s * ex, eyeY + W_(0.3)], [fcx + s * (ex + W_(0.14)), eyeY + W_(0.25)]], false, 5), 1.1 * u, INK, 0.26); }
    // internal pressure: one cheek swollen tight (few lines wrap round the bulge, small wet highlight), the other hollow and folded (dense sagging lines)
    { const bx = fcx + SW * W_(0.27) * fr, by = Y(0.86);
      blob(bx, by, W_(0.17), W_(0.17), '#ffffff', 0.1);
      const a0 = SW > 0 ? -0.35 * Math.PI : 0.45 * Math.PI, a1 = SW > 0 ? 0.6 * Math.PI : 1.4 * Math.PI;
      arcLines(bx - SW * W_(0.03), by, W_(0.075), W_(0.085), a0, a1, 3 + cd, 1.1 * u, INK, 0.3);
      wet(bx + SW * W_(0.02), by - W_(0.05), W_(0.03), W_(0.012), 0.5, SW * 0.5);
      const hx2 = fcx - SW * W_(0.26) * fr; sagLines(hx2 - W_(0.1), hx2 + W_(0.1), Y(0.8), 4 + cd, W_(0.012), 1 * u, 0.36);
      if (lod >= 1) for (let i = 0; i < 5; i++) stroke([[hx2 - W_(0.09) + i * W_(0.045), Y(0.77)], [hx2 - W_(0.07) + i * W_(0.045), Y(0.95)]], 0.7 * u, INK, 0.18); }   // fine cross-lines: dry, leathery side
    // heavy jowl: parallel sagging lines under the jaw
    sagLines(fcx - W_(0.24) * fr, fcx + W_(0.24) * fr, Y(0.97), 3, W_(0.014), 1.1 * u, 0.3);
    // puckered mouth: radial lip creases, a dark pinch, wet lower lip
    if (cfg.pucker) { for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 0.1 * r(), r0 = W_(0.04), r1 = W_(0.07 + 0.035 * r());
        stroke([[mx + Math.cos(a) * r0, my + Math.sin(a) * r0 * 1.15], [mx + Math.cos(a) * r1, my + Math.sin(a) * r1 * 1.15]], 0.9 * u, INK, 0.5); }
      blob(mx, my + W_(0.01), W_(0.07), W_(0.075), '#050208', 0.35); wet(mx - W_(0.012), my + W_(0.03), W_(0.012), W_(0.006), 0.6, 0); }
    // heavy lid dragging over one eye (asymmetry): lid, crease, wet lower rim
    { const x = fcx + LD * ex, y = eyeY, w = W_(0.12);
      g.beginPath(); g.moveTo(x - w, y - W_(0.012)); g.quadraticCurveTo(x, y + W_(0.06), x + w, y - W_(0.012)); g.quadraticCurveTo(x, y - W_(0.23), x - w, y - W_(0.012)); g.closePath();
      g.fillStyle = shade(skin, 0.74); g.globalAlpha = 0.93; g.fill(); g.globalAlpha = 1; g.lineWidth = 1.6 * u; g.strokeStyle = INK; g.stroke();
      for (let i = 0; i < 3; i++) stroke(cr([[x - w * 0.85, y - W_(0.07 + 0.03 * i)], [x, y - W_(0.1 + 0.035 * i)], [x + w * 0.85, y - W_(0.07 + 0.03 * i)]], false, 5), 0.9 * u, INK, 0.34 - 0.07 * i);
      stroke(cr([[x - w * 0.8, y + W_(0.085)], [x, y + W_(0.1)], [x + w * 0.8, y + W_(0.085)]], false, 5), 1.2 * u, '#ff8a9a', 0.35); wet(x + w * 0.3, y + W_(0.098), W_(0.025), W_(0.005), 0.5, 0); }
    // three-tone shading: mid shadow down the far side of the face, deep core shadow under the chin
    blob(fcx + vDir * W_(0.3), Y(0.6), W_(0.2), W_(0.42), '#140a1e', 0.22 * cd);
    blob(fcx, Y(1.04), W_(0.3), W_(0.07), '#050208', 0.5);
    // controlled highlights on raised forms: brow ridge, nose bridge, chin
    wet(fcx - W_(0.14), Y(0.27), W_(0.06), W_(0.012), 0.4, -0.2); wet(fcx + W_(0.004), Y(0.58), W_(0.006), W_(0.04), 0.3, 0.05); wet(fcx - W_(0.03), Y(1.0), W_(0.04), W_(0.01), 0.35, 0);
    g.restore();
  };

  // ---------- eye (void) extras: wet rim, veins, ring glow ----------
  C.eye = (x, y, vw, vh, ls) => {
    g.save(); const er = rng(Math.round(x + 3));
    for (let i = 0; i < (lod >= 1 ? 9 : 5); i++) { const a = (i / 9) * 6.283 + er(), r0 = 1.0, r1 = 1.4 + er() * 0.7; stroke([[x + Math.cos(a) * vw * r0, y + Math.sin(a) * vh * r0], [x + Math.cos(a) * vw * r1, y + Math.sin(a) * vh * r1 + 0.01 * hh]], 0.9 * u, '#7a1a2a', 0.55); }
    g.beginPath(); g.ellipse(x, y, vw, vh, 0, 0.15 * Math.PI, 0.85 * Math.PI); g.lineWidth = 2.4 * u; g.strokeStyle = 'rgba(150,30,50,0.85)'; g.stroke();     // red lower rim
    g.beginPath(); g.ellipse(x, y, vw * 0.9, vh * 0.9, 0, 0, 7); g.lineWidth = 1 * u; g.strokeStyle = 'rgba(70,70,110,0.55)'; g.stroke();
    blob(x + ls * 1.2, y + 0.01 * hh, 0.05 * hh, 0.05 * hh, '#a8e6c0', 0.35);                                                                           // faint sick glow around the pupil
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(x + vw * 0.38, y + vh * 0.45, vw * 0.1, vh * 0.07, 0.5, 0, 7); g.fill();            // second highlight
    g.restore();
  };

  // ---------- mouth: irregular teeth with gums, fangs, stains ----------
  C.tooth = (i, N, x0, tw, yt, yb) => {
    const r = rng(300 + i), r2 = rng(400 + i); const fang = i % 5 === 2, broken = r() < 0.05;
    const gum = '#6a2a36', lenU = (fang ? 0.15 : 0.055 + 0.03 * r()) * hh, lenL = (i % 5 === 4 ? 0.13 : 0.05 + 0.03 * r2()) * hh, tilt = (r() - 0.5) * 0.12 * tw;
    g.fillStyle = gum; g.fillRect(x0, yt - 3 * u, tw, 0.014 * hh); g.fillRect(x0, yb - 0.014 * hh + 1 * u, tw, 0.016 * hh + 2 * u);
    g.fillStyle = 'rgba(255,170,180,0.25)'; g.fillRect(x0, yt - 2 * u, tw, 0.007 * hh);
    const tooth = (yBase, len, dirv, pointed) => { if (broken && dirv > 0) len *= 0.4; const gr = g.createLinearGradient(0, yBase, 0, yBase + dirv * len), stain = r() < 0.35 ? '#a8905a' : '#cfc6a2';
      gr.addColorStop(0, '#d9d2b8'); gr.addColorStop(0.35, '#f1eddc'); gr.addColorStop(0.75, '#e6dec0'); gr.addColorStop(1, stain); g.fillStyle = gr; g.beginPath();
      if (pointed) { g.moveTo(x0 + 0.4 * u, yBase); g.lineTo(x0 + tw - 0.4 * u, yBase); g.lineTo(x0 + tw / 2 + tilt, yBase + dirv * len * 1.15); } else { g.moveTo(x0 + 0.4 * u, yBase); g.lineTo(x0 + tw - 0.4 * u, yBase); g.lineTo(x0 + tw - 0.4 * u + tilt, yBase + dirv * len); g.lineTo(x0 + 0.4 * u + tilt, yBase + dirv * len); }
      g.closePath(); g.fill(); g.lineWidth = 0.7 * u; g.strokeStyle = 'rgba(40,15,20,0.8)'; g.stroke();
      if (lod >= 1) { g.strokeStyle = 'rgba(120,90,40,0.5)'; g.beginPath(); g.moveTo(x0 + tw * 0.5, yBase + dirv * len * 0.3); g.lineTo(x0 + tw * 0.45 + tilt, yBase + dirv * len * 0.85); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x0 + tw * 0.2, Math.min(yBase, yBase + dirv * len * 0.5), tw * 0.12, len * 0.5); };
    tooth(yt - 1 * u, lenU, 1, fang);
    tooth(yb + 1 * u, lenL, -1, i % 5 === 4);
  };
  C.mouthOver = (cxm, cy0, W, dep) => {
    const r = rng(500);
    // swollen cracked lips around the opening + corner splits
    for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) stroke([[cxm + s * (W - 0.01 * hh), cy0 - 0.04 * hh], [cxm + s * (W + (0.02 + 0.015 * k) * hh), cy0 - (0.03 - 0.03 * k + (r() - 0.5) * 0.02) * hh]], 1.1 * u, blood, 0.8); }
    for (let k = 0; k < 7; k++) { const x = cxm + (r() - 0.5) * 1.6 * W, y = cy0 + 0.1 * hh * 0 - 0.075 * hh + (x - cxm) * (x - cxm) / (W * W) * 0.06 * hh; stroke([[x, y], [x + (r() - 0.5) * 0.01 * hh, y - (0.02 + r() * 0.025) * hh]], 0.8 * u, '#3a0a14', 0.6); }
    if (cfg.drool !== false) { // drool strands from the lower lip + a drip
      const lipY = cy0 + dep * 0.98; for (let k = 0; k < (lod >= 1 ? 3 : 2); k++) { const x = cxm + (k - 1) * 0.12 * hh + (r() - 0.5) * 0.04 * hh, L = (0.12 + r() * 0.16) * hh;
        stroke([[x, lipY - 0.01 * hh], [x + 0.004 * hh, lipY + L * 0.5], [x - 0.002 * hh, lipY + L]], 1.6 * u, '#dfe8e0', 0.55); g.fillStyle = 'rgba(225,235,228,0.65)'; g.beginPath(); g.ellipse(x - 0.002 * hh, lipY + L + 0.012 * hh, 0.011 * hh, 0.017 * hh, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(x - 0.005 * hh, lipY + L + 0.008 * hh, 0.003 * hh, 0, 7); g.fill(); } }
  };
  C.saliva = (cxm, W, yt, yb) => { const r = rng(600); for (let k = 0; k < 4; k++) { const x = cxm + (r() - 0.5) * 1.5 * W, ya = yt + 0.05 * hh, yb2 = yb - 0.05 * hh; stroke([[x, ya], [x + (r() - 0.5) * 0.01 * hh, (ya + yb2) / 2 + 0.01 * hh], [x, yb2]], 1 * u, '#ffffff', 0.4); } };

  // ---------- neck: cords, tendons, adam's apple ----------
  C.neck = (nw) => {
    const r = rng(700);
    for (const s of [-1, 1]) { const P = [[cx + s * nw * 0.35, Y(0.95)], [cx + s * nw * 0.75, Y(1.15)], [cx + s * nw * 0.35, Y(1.38)]]; stroke(cr(P, false, 5), 2.2 * u, shade(skin, 0.6), 0.35); stroke(cr(P.map(([a, b]) => [a - s * 0.012 * hh, b]), false, 5), 1 * u, '#fff', 0.2); }
    g.fillStyle = shade(skin, 1.12); g.globalAlpha = 0.6; g.beginPath(); g.ellipse(cx, Y(1.14), nw * 0.3, 0.05 * hh, 0, 0, 7); g.fill(); g.globalAlpha = 1;
    stroke([[cx - nw * 0.25, Y(1.1)], [cx + nw * 0.25, Y(1.1)]], 1 * u, INK, 0.3);
    if (lod >= 0) { vein(cx + nw * 0.6, Y(0.9), 1.6, 0.18 * hh, 1.3 * u, 1, r, '#33336a', 0.55); vein(cx - nw * 0.5, Y(1.4), -1.5, 0.2 * hh, 1.2 * u, 1, r, '#5a2a5a', 0.5); }
    if (MD) { // v0.16: neck bands wrap round the neck; a swollen throat sac (internal pressure) with contour lines hugging the bulge and one wet highlight
      for (let i = 0; i < 4; i++) { const y = Y(1.0 + i * 0.1); stroke(cr([[cx - nw * 0.42, y], [cx, y + W_(0.012 + 0.002 * i)], [cx + nw * 0.42, y]], false, 5), 1 * u, INK, 0.3); }
      if (cfg.throat !== false) { const ty = Y(1.2); blob(cx + W_(0.02), ty, nw * 0.62, W_(0.11), '#ffffff', 0.1); arcLines(cx + W_(0.02), ty, nw * 0.28, W_(0.05), 0.15 * Math.PI, 0.85 * Math.PI, 3, 1 * u, INK, 0.32); wet(cx - nw * 0.1, ty - W_(0.035), nw * 0.1, W_(0.012), 0.5, -0.3); }
    }
  };

  // ---------- torso: stains, strain lines, a torn hole showing ribs, ragged hem ----------
  C.torso = (tp, topCol) => {
    const r = rng(800); g.save(); trace(tp); g.clip();
    mottle(tp, 801, 8, 0.2); blob(cx - 0.2 * hh, Y(3.3), 0.5 * hh, 0.35 * hh, '#000', 0.3);
    for (let i = 0; i < 3; i++) { const x = cx + (r() - 0.5) * 0.9 * hh, y = Y(2.9 + r() * 0.4); g.fillStyle = 'rgba(40,6,14,0.45)'; g.fillRect(x, y, (0.018 + r() * 0.02) * hh, (0.25 + r() * 0.3) * hh); }  // dried drips
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) stroke([[cx + s * 0.55 * hh, Y(1.7 + i * 0.12)], [cx + s * 0.1 * hh, Y(2.0 + i * 0.3)]], 1.1 * u, '#000', 0.2);   // strain wrinkles from the armpits
    if (cfg.bandolier) { // v0.17 shell bandolier: leather strap across the chest with brass-capped red shells
      const A = [cx - 0.5 * hh, Y(1.7)], B = [cx + 0.5 * hh, Y(3.2)]; stroke([A, B], 0.1 * hh, '#2a1a10', 0.95); stroke([A, B], 0.1 * hh, INK, 0.0); stroke([[A[0], A[1] - 0.04 * hh], [B[0], B[1] - 0.04 * hh]], 1 * u, '#8a6a4a', 0.5);
      for (let i = 0; i < 8; i++) { const t = (i + 0.5) / 8, x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t; g.fillStyle = '#b8352a'; g.fillRect(x - 0.017 * hh, y - 0.032 * hh, 0.034 * hh, 0.062 * hh); g.fillStyle = '#c8a24a'; g.fillRect(x - 0.017 * hh, y + 0.012 * hh, 0.034 * hh, 0.02 * hh); g.lineWidth = 0.8 * u; g.strokeStyle = INK; g.strokeRect(x - 0.017 * hh, y - 0.032 * hh, 0.034 * hh, 0.064 * hh); wet(x - 0.008 * hh, y - 0.015 * hh, 0.003 * hh, 0.012 * hh, 0.5, 0); } }
    if (MD) { // v0.16: compression folds fan out from the raised shoulder, a tight cluster near the collar and wider spacing lower; saggy parallel folds low on the belly
      for (let i = 0; i < 5; i++) stroke(cr([[cx + 0.55 * hh, Y(1.6 + 0.03 * i)], [cx + (0.32 - 0.03 * i) * hh, Y(1.78 + 0.1 * i + 0.01 * i * i)], [cx + (0.1 - 0.02 * i) * hh, Y(1.95 + 0.2 * i + 0.02 * i * i)]], false, 5), (1.2 - 0.1 * i) * u, '#000', 0.34 - 0.04 * i);
      sagLines(cx - 0.5 * hh, cx + 0.45 * hh, Y(2.95), 3, W_(0.03), 1.2 * u, 0.3);
      if (lod >= 1) for (let i = 0; i < 8; i++) stroke([[cx - 0.5 * hh + i * 0.14 * hh, Y(3.05)], [cx - 0.48 * hh + i * 0.14 * hh, Y(3.3)]], 0.8 * u, '#000', 0.18);
    }
    g.restore();
    if (cfg.ribs === false) return;
    const hx0 = cx + (cfg.ribsX ?? -0.1) * hh, hw = (cfg.ribsW ?? 0.36) * hh, k0 = cfg.ribsK0 ?? 1.9, k1 = cfg.ribsK1 ?? 2.95;
    const L = [], R = [], n = 9;                                   // ragged hole outline
    for (let i = 0; i <= n; i++) { const k = k0 + (k1 - k0) * (i / n), j = (i % 2 ? 0.05 : -0.04) * hh * r(); L.push([hx0 - hw * (0.7 + 0.3 * Math.sin(Math.PI * i / n)) + j, Y(k) + (r() - 0.5) * 0.03 * hh]); R.push([hx0 + hw * (0.7 + 0.3 * Math.sin(Math.PI * i / n)) - j, Y(k) + (r() - 0.5) * 0.03 * hh]); }
    const hole = [...L, ...R.reverse()];
    g.save(); trace(tp); g.clip(); trace(hole); g.fillStyle = shade(skin, 0.7); g.fill(); g.clip();
    blob(hx0, Y((k0 + k1) / 2), hw, 0.5 * hh, '#0a0510', 0.55);
    const rr = rng(810);
    for (let i = 0; i < 6; i++) { const k = k0 + 0.16 + i * ((k1 - k0 - 0.3) / 5), y = Y(k); // ribs: curved bones with a shadow under each
      for (const s of [-1, 1]) { const P = [[hx0 + s * 0.02 * hh, y - 0.01 * hh], [hx0 + s * hw * 0.5, y + 0.03 * hh], [hx0 + s * hw * 1.05, y + 0.09 * hh]];
        stroke(cr(P.map(([a, b]) => [a, b + 0.04 * hh]), false, 5), 5 * u, '#000', 0.35); stroke(cr(P, false, 5), 4.4 * u, bone, 0.95); stroke(cr(P.map(([a, b]) => [a, b - 0.006 * hh]), false, 5), 1.2 * u, '#fff', 0.45); stroke(cr(P, false, 5), 0.8 * u, '#6a5a3a', 0.45); } }
    stroke([[hx0, Y(k0 + 0.08)], [hx0, Y(k1 - 0.08)]], 6 * u, '#b8aa8a', 0.95); stroke([[hx0, Y(k0 + 0.08)], [hx0, Y(k1 - 0.08)]], 1 * u, '#000', 0.4);        // sternum
    for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(110,20,34,0.5)'; g.beginPath(); g.ellipse(hx0 + (rr() - 0.5) * hw * 1.6, Y(k0 + 0.1 + rr() * (k1 - k0 - 0.2)), (0.02 + rr() * 0.03) * hh, 0.014 * hh, 0, 0, 7); g.fill(); }  // wet flesh
    if (lod >= 1) vein(hx0 + hw * 0.5, Y(k0 + 0.15), 1.4, 0.3 * hh, 1.2 * u, 1, rr, '#5a1a3a', 0.6);
    g.restore();
    trace(hole); g.lineWidth = ow * 0.9; g.strokeStyle = INK; g.stroke();
    for (let i = 0; i < 6; i++) { const t = r(), p = hole[Math.floor(t * hole.length)]; stroke([p, [p[0] + (r() - 0.5) * 0.05 * hh, p[1] + (0.03 + r() * 0.05) * hh]], 1.1 * u, topCol, 0.9); }   // loose threads
  };
  C.hem = (L0 = 3.38) => { // ragged lower hem: pointed strips of cloth
    const r = rng(830); const col = X.topCol; const wdt = 0.66 * hh * 2; const n = lod >= 1 ? 13 : 9;
    for (let i = 0; i < n; i++) { const x0 = cx - wdt / 2 + (i / n) * wdt, x1 = x0 + wdt / n, len = (0.05 + r() * 0.16) * hh, y = Y(L0);
      g.beginPath(); g.moveTo(x0, y - 1.5 * u); g.lineTo(x1, y - 1.5 * u); g.lineTo(x0 + (x1 - x0) * (0.3 + 0.4 * r()), y + len); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = ow * 0.55; g.strokeStyle = INK; g.stroke();
      g.fillStyle = 'rgba(24,10,40,0.25)'; g.fill(); }
  };
  C.sleeve = (E, W, wTop) => { // ragged cuff + a rip with skin showing + stain
    const r = rng(840 + Math.round(W[0])); const dl = Math.hypot(W[0] - E[0], W[1] - E[1]) || 1, d = [(W[0] - E[0]) / dl, (W[1] - E[1]) / dl], nn = [-d[1], d[0]];
    for (let i = 0; i < 5; i++) { const t = (i + 0.5) / 5 - 0.5, base = [W[0] + nn[0] * t * wTop * 0.9, W[1] + nn[1] * t * wTop * 0.9], len = (0.05 + r() * 0.1) * hh, w = wTop * 0.17;
      g.beginPath(); g.moveTo(base[0] + nn[0] * w, base[1] + nn[1] * w); g.lineTo(base[0] - nn[0] * w, base[1] - nn[1] * w); g.lineTo(base[0] + d[0] * len + nn[0] * w * (r() - 0.5), base[1] + d[1] * len); g.closePath(); g.fillStyle = X.topCol; g.fill(); g.lineWidth = ow * 0.5; g.strokeStyle = INK; g.stroke(); }
    const m = [E[0] + (W[0] - E[0]) * 0.4, E[1] + (W[1] - E[1]) * 0.4];
    g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, rr = (0.05 + 0.03 * r()) * hh; i ? g.lineTo(m[0] + Math.cos(a) * rr * 0.7, m[1] + Math.sin(a) * rr * 1.3) : g.moveTo(m[0] + Math.cos(a) * rr * 0.7, m[1] + Math.sin(a) * rr * 1.3); } g.closePath();
    g.fillStyle = shade(skin, 0.75); g.fill(); g.lineWidth = ow * 0.5; g.strokeStyle = INK; g.stroke(); blob(m[0], m[1], 0.05 * hh, 0.07 * hh, '#000', 0.35);
  };
  C.leg = (s, poly) => { const r = rng(860 + s); g.save(); trace(poly); g.clip();
    mottle(poly, 861 + s, 5, 0.2);
    const kx = cx + s * 0.3 * hh, ky = Y(5.15); // torn knee
    g.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, rr = (0.06 + 0.04 * r()) * hh; i ? g.lineTo(kx + Math.cos(a) * rr * 0.8, ky + Math.sin(a) * rr * 1.2) : g.moveTo(kx + Math.cos(a) * rr * 0.8, ky + Math.sin(a) * rr * 1.2); } g.closePath();
    g.fillStyle = shade(skin, 0.72); g.fill(); g.lineWidth = ow * 0.6; g.strokeStyle = INK; g.stroke(); blob(kx, ky, 0.08 * hh, 0.1 * hh, '#000', 0.35); if (lod >= 0) vein(kx - 0.03 * hh, ky - 0.05 * hh, 1.6, 0.1 * hh, 1 * u, 1, r, '#33336a', 0.6);
    for (let i = 0; i < 4; i++) stroke([[cx + s * (0.15 + r() * 0.25) * hh, Y(3.4 + r() * 1.5)], [cx + s * (0.15 + r() * 0.25) * hh, Y(3.8 + r() * 1.8)]], 1 * u, '#000', 0.16);
    if (MD) { // v0.16: stretched thigh lines, creases behind the knee, shin ridge, dark crease shadow
      for (let i = 0; i < 4; i++) stroke(cr([[cx + s * (0.1 + 0.05 * i) * hh, Y(3.6 + 0.05 * i)], [cx + s * (0.2 + 0.03 * i) * hh, Y(4.3)], [cx + s * (0.14 + 0.05 * i) * hh, Y(5.0)]], false, 5), 1 * u, '#000', 0.2);
      for (let i = 0; i < 3; i++) stroke(cr([[kx - 0.11 * hh, ky + (0.14 + 0.05 * i) * hh], [kx, ky + (0.17 + 0.05 * i) * hh], [kx + 0.11 * hh, ky + (0.14 + 0.05 * i) * hh]], false, 4), 1 * u, '#000', 0.3);
      stroke([[kx + s * 0.02 * hh, ky + 0.25 * hh], [kx + s * 0.03 * hh, Y(6.5)]], 1.4 * u, '#fff', 0.14);
    }
    g.restore(); };
  C.legHem = (s) => { const r = rng(870 + s); for (let i = 0; i < 6; i++) { const x0 = cx + s * (0.075 + i * 0.058) * hh, y = Y(6.78), len = (0.04 + 0.1 * r()) * hh; g.beginPath(); g.moveTo(x0, y - 1.5 * u); g.lineTo(x0 + 0.06 * hh * s, y - 1.5 * u); g.lineTo(x0 + 0.02 * hh * s + (r() - 0.5) * 0.02 * hh, y + len); g.closePath(); g.fillStyle = X.botCol; g.fill(); g.lineWidth = ow * 0.5; g.strokeStyle = INK; g.stroke(); } };

  // ---------- hands: tendons, knuckles, veins, hooked claws ----------
  C.hand = (P, pl, pw, inner) => {
    const r = rng(880 + Math.round(P(0, 0)[0]));
    for (const f of [0.375, 0.125, -0.125, -0.375]) stroke([P(0.02 * hh, inner * f * pw * 0.45), P(0.5 * pl, inner * f * pw * 0.9), P(0.9 * pl, inner * f * pw)], 1 * u, shade(skin, 0.55), 0.38);   // tendons on the back of the hand
    for (const f of [0.375, 0.125, -0.125, -0.375]) { const k = P(0.9 * pl, inner * f * pw); g.fillStyle = shade(skin, 1.1); g.globalAlpha = 0.6; g.beginPath(); g.arc(k[0], k[1], 0.034 * hh, 0, 7); g.fill(); g.globalAlpha = 1; g.lineWidth = 0.8 * u; g.strokeStyle = INK; g.globalAlpha = 0.4; g.stroke(); g.globalAlpha = 1; }
    const a = P(0.1 * pl, inner * 0.3 * pw); vein(a[0], a[1], Math.atan2(P(1, 0)[1] - P(0, 0)[1], P(1, 0)[0] - P(0, 0)[0]), 0.38 * pl, 1.1 * u, 1, r, '#33336a', 0.6);
    if (lod >= 1) { const s2 = P(0.5 * pl, -inner * 0.2 * pw); sore(s2[0], s2[1], 0.016 * hh, r); }
    blob(P(0.5 * pl, 0)[0], P(0.5 * pl, 0)[1], 0.14 * hh, 0.14 * hh, dark, 0.18);
    if (MD) for (const f of [0.375, 0.125, -0.125, -0.375]) for (const t of [0.45, 0.68]) { const a = P(t * pl, inner * (f - 0.05) * pw), b = P(t * pl, inner * (f + 0.05) * pw), c = P((t + 0.02) * pl, inner * f * pw); stroke(cr([a, c, b], false, 4), 0.8 * u, INK, 0.42); }   // v0.16: knuckle creases across every finger joint
  };
  C.claw = (p3, dir, fw, FL, col) => { // hooked, glossy, chipped claw
    const nn = [-dir[1], dir[0]], len = 0.1 * hh * FL, w = fw * 0.42, hook = 0.45 * w * 4, r = rng(Math.round(p3[0] * 7 + p3[1]));
    const base1 = [p3[0] + nn[0] * w, p3[1] + nn[1] * w], base2 = [p3[0] - nn[0] * w, p3[1] - nn[1] * w], mid = [p3[0] + dir[0] * len * 0.55 + nn[0] * w * 0.6, p3[1] + dir[1] * len * 0.55 + nn[1] * w * 0.6];
    const tip = [p3[0] + dir[0] * len + nn[0] * hook * 0.1, p3[1] + dir[1] * len + nn[1] * hook * 0.1 + 0.012 * hh], mid2 = [p3[0] + dir[0] * len * 0.55 - nn[0] * w * 0.5, p3[1] + dir[1] * len * 0.55 - nn[1] * w * 0.5];
    part(cr([[base1[0], base1[1], 1], mid, [tip[0], tip[1], 1], mid2, [base2[0], base2[1], 1]], true, 4), col, { shade: false, w: ow * 0.6 });
    stroke([[base1[0] - dir[0] * 0.2 * w, base1[1]], mid, [tip[0] - dir[0] * 2 * u, tip[1] - 2 * u]], 1 * u, '#fff', 0.45);
    g.fillStyle = 'rgba(120,20,30,0.6)'; g.beginPath(); g.ellipse(p3[0] + dir[0] * 0.7 * u, p3[1] + dir[1] * 0.7 * u, w * 0.7, w * 0.45, Math.atan2(dir[1], dir[0]), 0, 7); g.fill();   // dried blood at the base
  };

  // ---------- bare foot: veins + dirt ----------
  C.foot = (X0, Yh, hA, s) => { const r = rng(890 + s);
    blob(X0(0.3), Yh(0.03), 0.26 * hh, 0.05 * hh, '#2a1a10', 0.45);
    for (let i = 0; i < 3; i++) stroke(cr([[X0(0.18 + 0.06 * i), Yh(hA * 0.75)], [X0(0.32 + 0.05 * i), Yh(0.2 - 0.02 * i)], [X0(0.5 + 0.03 * i), Yh(0.14 - 0.01 * i)]], false, 4), 1.1 * u, '#33336a', 0.5);
    if (lod >= 0) stroke([[X0(0.02), Yh(0.03)], [X0(0.06), Yh(0.09)], [X0(0.03), Yh(0.12)]], 0.9 * u, '#000', 0.45);   // cracked heel
  };
  return C;
}
