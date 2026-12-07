// Multi-angle 2D sprites: anything flat that is NOT fixed in the set (a ball, a doll, a bike, a creature, a dropped bag).
// Each sprite draws itself from 5 angles (0 front, 45, 90 side, 135, 180 back); the engine mirrors them for the other side and picks the
// angle from where the camera is relative to the object's `heading`. So when the camera orbits, or the object turns, the right view shows.
// Add one:  defineSprite('name', { height: <metres>, draw(g, ang, o) { ...draw in a 600x1000 box, feet/bottom at y=975, centred x=300... } })
//   `o` = the actor's spec (roll, colour, ...). ang is 0|45|90|135|180. Use ink() helper for outlines. Then in story.js actorsAt:
//   A.push(spriteActor('doll1', 'doll', [x,0,z], { heading: Math.atan2(dx, dz) }))
import { INK } from './toonbase.js';
export const SPRITES = {};
export const defineSprite = (name, def) => { SPRITES[name] = { drawH: 1000, ...def }; };
const UNIT = 0.00225;
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
/** which drawn angle the camera sees. heading = world yaw the object faces (0 = +z, atan2(dx,dz)). returns {ang, flip} */
export function viewFor(heading, objPos, camPos) {
  const rel = wrap(Math.atan2(camPos.x - objPos[0], camPos.z - objPos[2]) - heading);
  const ang = Math.min(180, Math.round(Math.abs(rel) * 180 / Math.PI / 45) * 45);
  return { ang, flip: rel > 0 };           // camera on the object's left => it faces screen-left => mirror the right-facing drawing
}
export const headingBetween = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]);
/** an actor for story.js actorsAt. size = real height in metres (default from the sprite). heading in radians. */
export function spriteActor(id, name, pos, o = {}) {
  const d = SPRITES[name]; const size = o.size ?? d.height;
  return { id, kind: 'sprite', pos, res: 'hi', seed: o.seed ?? 1, s: size / (d.drawH * UNIT), heading: o.heading ?? 0, blob: o.blob, noShadow: o.noShadow, order: o.order, tint: o.tint, ground: o.ground ?? pos[1], spec: { sprite: name, ...o } };
}
export function drawSprite(canvas, s) {
  const g = canvas.getContext('2d'), k = canvas.width / 600, d = SPRITES[s.sprite];
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.setTransform(k, 0, 0, k, 0, 0);
  g.lineJoin = 'round'; g.lineCap = 'round';
  if (s.vflip) { g.translate(600, 0); g.scale(-1, 1); }
  d.draw(g, s.view || 0, s);
}
const ol = (g, w = 7) => { g.lineWidth = w; g.strokeStyle = INK; g.stroke(); };
const ellipse = (g, x, y, rx, ry, fill, w = 7) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = fill; g.fill(); ol(g, w); };

// ---- shared drawing helpers: every sprite uses flat colour + one hard cel-shade side + ink line + a little rim light ----
const shadeSide = (g, drawPath, a = 0.22) => { g.save(); drawPath(); g.clip(); const b = g.getTransform(); g.fillStyle = `rgba(24,10,40,${a})`; g.beginPath(); g.ellipse(430, 560, 330, 700, 0, 0, 7); g.rect(300, 0, 400, 1000); g.fill(); g.restore(); };
const blob = (g, pts, fill, w = 7, shade = true) => { const path = () => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  path(); g.fillStyle = fill; g.fill(); if (shade) { g.save(); path(); g.clip(); g.fillStyle = 'rgba(24,10,40,0.2)'; const xs = pts.map((p) => p[0]), x1 = Math.max(...xs), x0 = Math.min(...xs); g.fillRect(x0 + (x1 - x0) * 0.68, 0, x1, 1000); g.restore(); } path(); ol(g, w); };
const smooth = (g, pts, fill, w = 7, shade = 0.2, flipShade = false) => {  // closed smooth curve through pts
  const path = () => { g.beginPath(); const n = pts.length; g.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2); for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } g.closePath(); };
  path(); g.fillStyle = fill; g.fill();
  if (shade) { g.save(); path(); g.clip(); const xs = pts.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs); g.fillStyle = `rgba(24,10,40,${shade})`; g.fillRect(x0 + (x1 - x0) * 0.7, 0, x1, 1000); g.restore(); }
  path(); ol(g, w); };

// ---- BALL: rolls. spec.roll = rotation in radians (distance travelled / radius), spec.col, spec.col2 ----
defineSprite('ball', { height: 0.22, drawH: 340, draw(g, ang, o) {
  const cx = 300, r = 160, cy = 975 - r, a = o.roll || 0, col = o.col || '#efe8d6', col2 = o.col2 || '#c23a3a';
  g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip();
  g.fillStyle = col; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  // panels wrap around a sphere: each patch is foreshortened toward the edge and slides as the ball rolls
  g.fillStyle = col2;
  for (let i = 0; i < 6; i++) { const t = a + i * 1.047, c = Math.cos(t), z = Math.sin(t); if (z < -0.05) continue; const px = cx + c * r * 0.62, py = cy + Math.sin(a * 0.7 + i * 2.1) * r * 0.45, wv = r * 0.3 * (0.35 + 0.65 * Math.abs(z)); g.beginPath(); g.ellipse(px, py, wv, r * 0.3, 0, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
  g.strokeStyle = 'rgba(36,23,38,0.35)'; g.lineWidth = 4; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(cx, cy, r * (0.35 + i * 0.3), r, 0, 0, 7); g.save(); g.translate(cx, cy); g.rotate(a * 0.5); g.translate(-cx, -cy); g.stroke(); g.restore(); }
  g.fillStyle = 'rgba(24,10,40,0.26)'; g.beginPath(); g.arc(cx - r * 0.35, cy - r * 0.35, r * 1.35, -0.9, 2.3, true); g.arc(cx, cy, r, 2.3, -0.9); g.fill();     // cel shade: hard terminator on the lower right
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(cx - r * 0.42, cy - r * 0.46, r * 0.17, r * 0.1, -0.7, 0, 7); g.fill();  // highlight
  g.restore(); g.beginPath(); g.arc(cx, cy, r, 0, 7); ol(g, 9);
} });

// ---- DOLL: a porcelain doll with a real silhouette for each angle (front, 3/4, profile, back-3/4, back). o.dress, o.hair, o.skin ----
defineSprite('doll', { height: 0.55, drawH: 540, draw(g, ang, o) {
  const dress = o.dress || '#6a2a3a', trim = o.trim || '#e8dcc0', hair = o.hair || '#2a1a14', skin = o.skin || '#efdccb', cx = 300, yB = 975, back = ang >= 135;
  const t = ang / 90 > 1 ? 2 - ang / 90 : ang / 90;                    // 0 front/back .. 1 profile
  const sw = 1 - 0.55 * t;                                             // body width factor
  const hx = cx + 14 * t, hy = yB - 405;                               // head turns toward screen-right
  // legs + shoes
  for (const s of [-1, 1]) { const x = cx + s * 36 * sw + (s * t * 8); blob(g, [[x - 16, yB - 150], [x + 16, yB - 150], [x + 14, yB - 40], [x - 14, yB - 40]], skin, 6, false);
    blob(g, [[x - 22 - (t > 0.4 ? 6 : 0), yB - 42], [x + 20 + 26 * t * (ang > 90 ? -1 : 1), yB - 42], [x + 26 + 30 * t * (ang > 90 ? -1 : 1), yB - 6], [x - 24, yB - 2]], '#1c1216', 6, false); }
  // dress: bell skirt + bodice + ruffle hem
  smooth(g, [[cx - 112 * sw, yB - 130], [cx - 100 * sw, yB - 215], [cx - 58 * sw, yB - 300], [cx + 58 * sw, yB - 300], [cx + 100 * sw, yB - 215], [cx + 112 * sw, yB - 130], [cx, yB - 118]], dress, 7, 0.22);
  g.strokeStyle = trim; g.lineWidth = 8; g.beginPath(); g.moveTo(cx - 108 * sw, yB - 134); for (let i = 0; i <= 8; i++) g.quadraticCurveTo(cx - 108 * sw + (i + 0.5) * 27 * sw, yB - 112, cx - 108 * sw + (i + 1) * 27 * sw, yB - 134); g.stroke();
  g.strokeStyle = INK; g.lineWidth = 4; g.stroke();
  g.fillStyle = trim; g.fillRect(cx - 62 * sw, yB - 302, 124 * sw, 14); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(cx - 62 * sw, yB - 302, 124 * sw, 14);
  // arms: down at the sides in front/back, forward in profile
  for (const s of (ang === 90 ? [1] : [-1, 1])) { const ax = cx + s * (82 * sw) + (ang === 90 ? 18 : 0); smooth(g, [[ax - 16, yB - 296], [ax + 16, yB - 296], [ax + 16 + s * 6, yB - 190], [ax, yB - 170], [ax - 16 + s * 6, yB - 190]], skin, 6, 0.12); }
  // neck
  g.fillStyle = skin; g.fillRect(hx - 14, hy + 70, 28, 40); g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(hx - 14, hy + 70, 28, 40);
  // hair behind the head (bob)
  smooth(g, [[hx - 92 * (1 - 0.15 * t), hy + 30], [hx - 86, hy - 70], [hx, hy - 112], [hx + 86, hy - 70], [hx + 92 * (1 - 0.15 * t), hy + 30], [hx + 70, hy + 78], [hx - 70, hy + 78]], hair, 7, 0.0);
  // head
  const hw = 78 * (1 - 0.1 * t);
  if (!back) smooth(g, [[hx - hw, hy], [hx - hw + 8, hy - 70], [hx, hy - 92], [hx + hw - 8, hy - 70], [hx + hw, hy], [hx + hw - 18, hy + 62], [hx, hy + 84], [hx - hw + 18, hy + 62]], skin, 7, 0.1);
  if (!back) {
    const fx = (ang === 0 ? 0 : ang === 45 ? 30 : 58) * (ang > 90 ? 0 : 1);
    const eyes = ang === 90 ? [0] : [-1, 1];
    for (const s of eyes) { const ex = hx + fx + s * 32 * (1 - 0.45 * t), ey = hy + 4, er = ang === 90 ? 14 : 15 * (1 - 0.12 * t * (s > 0 ? -1 : 1));
      g.fillStyle = '#fbf8f2'; g.beginPath(); g.ellipse(ex, ey, er, er * 1.15, 0, 0, 7); g.fill(); ol(g, 4); g.fillStyle = '#0c0a0e'; g.beginPath(); g.ellipse(ex + 3 * t, ey + 1, er * 0.62, er * 0.8, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 3 * t - 3, ey - 5, 3.6, 0, 7); g.fill();
      g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(ex - er, ey - er * 1.2); g.lineTo(ex + er, ey - er * 1.3); g.stroke(); }
    if (ang === 90) { g.fillStyle = skin; g.beginPath(); g.moveTo(hx + hw - 4, hy + 8); g.quadraticCurveTo(hx + hw + 26, hy + 34, hx + hw - 8, hy + 42); g.closePath(); g.fill(); ol(g, 5); }   // little nose
    g.fillStyle = '#a82838'; g.beginPath(); g.ellipse(hx + fx, hy + 52, ang === 90 ? 5 : 15 - 5 * t, 6, 0, 0, 7); g.fill(); ol(g, 3);
    g.fillStyle = 'rgba(224,96,96,0.5)'; for (const s of eyes) { g.beginPath(); g.ellipse(hx + fx + s * 46 * (1 - 0.5 * t), hy + 30, 13, 8, 0, 0, 7); g.fill(); }
    // fringe + side locks
    smooth(g, [[hx - hw - 8, hy + 8], [hx - hw + 4, hy - 76], [hx, hy - 106], [hx + hw - 4, hy - 76], [hx + hw + 8, hy + 8], [hx + hw - 24, hy - 34], [hx, hy - 52], [hx - hw + 24, hy - 34]], hair, 7, 0.0);
  } else {
    smooth(g, [[hx - hw - 8, hy + 8], [hx - hw + 4, hy - 76], [hx, hy - 108], [hx + hw - 4, hy - 76], [hx + hw + 8, hy + 8], [hx + hw - 16, hy + 70], [hx, hy + 86], [hx - hw + 16, hy + 70]], hair, 7, 0.18);
    g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 5; g.beginPath(); g.moveTo(hx - 30, hy - 70); g.quadraticCurveTo(hx - 50, hy, hx - 30, hy + 50); g.stroke();
  }
  // bow on top (back view: bow on the back of the dress as well)
  blob(g, [[hx - 38, hy - 100], [hx - 8, hy - 96], [hx - 8, hy - 120], [hx - 40, hy - 128]], '#c23a4a', 5, false); blob(g, [[hx + 38, hy - 100], [hx + 8, hy - 96], [hx + 8, hy - 120], [hx + 40, hy - 128]], '#c23a4a', 5, false); ellipse(g, hx, hy - 106, 9, 9, '#a82838', 5);
  if (back) { blob(g, [[cx - 34, yB - 262], [cx - 4, yB - 252], [cx - 6, yB - 278], [cx - 38, yB - 286]], '#e8dcc0', 5, false); blob(g, [[cx + 34, yB - 262], [cx + 4, yB - 252], [cx + 6, yB - 278], [cx + 38, yB - 286]], '#e8dcc0', 5, false); }
} });
