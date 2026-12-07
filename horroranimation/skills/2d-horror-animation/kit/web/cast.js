// Cast: flat 2D characters (toonbase Pen library). Define people in OUT, shadow figures with spec.shadow:true.
import { Pen, bodyFront, bodySide, INK, SKIN, SKINS, mix, shade, fxBurst, fxPuff } from './toonbase.js';
import { bodyLanky, frameFor } from './lanky.js';
import { isFem, backOfHead } from './hair.js';

export const OUT = {
  // The plugin's own cast, restyled lanky (same colours as before)
  tess: { frame: 'm', top: 'jacket', jacket: '#5a6a4a', pants: '#2e3446', bottom: 'pants', boots: '#2a2220', shoes: 'boots', hairStyle: 'short', hair: '#3a2418', skin: SKINS[2], buttons: '#d8d0b8' },
  mara: { frame: 'f', top: 'jacket', jacket: '#7a3a3a', dress: '#3a3040', bottom: 'skirt', boots: '#1a1614', shoes: 'flat', hairStyle: 'long', hair: '#1a1210', skin: SKINS[3], buttons: '#c8b890', tights: '#26222c' },
  guest: { frame: 'm', top: 'jacket', jacket: '#1a1a1e', pants: '#141418', boots: '#0c0c0e', hairStyle: 'short', hair: '#0c0c0e', skin: '#2a2a30', buttons: '#1a1a1e', tall: 1.1 }, // used with shadow:true
  // Style references (the look to match): bearded man in plaid, lifeguard, woman with a leash
  // v0.16 THE WARDEN (replaces the old gaunt smiler), built from references/UNIVERSAL-MONSTER-PROMPT.md: ~9 heads tall, grey-green leathery skin pulled tight, black void eyes, tiny puckered mouth,
  // one cheek swollen tight and the other hollow and folded, one heavy drooping lid, right shoulder hiked, right arm longer, swollen throat. Use expr:'pucker' (headTilt ~8). No gore: the scare is texture, proportion and asymmetry.
  // v0.17 BAGFACE: a tall lanky hunter with a burlap sack over his head (cinched with rope, ragged eyeholes, sewn mouth). Carries a pump shotgun: holdR:'shotgun', angR ~0.1, armR:'hang'. expr:'bag'.
  // Plaid hunting jacket gone to rags, orange vest-stained, shell bandolier, mud boots. Right arm long, right shoulder hiked (md asymmetry). Gaunt frame, ~9.5 heads tall.
  bagface: { frame: 'mo', creature: { ribs: false, sores: 1, veins: 1, scars: 0, tears: false, drool: false, throat: false, bandolier: true }, hairStyle: 'sack', hatCol: '#a58a5a', stretch: 1.4, tall: 0.8, top: 'plaid', jacket: '#7a2a22', accent: '#1c1414', bottom: 'pants', pants: '#4a4630', shoes: 'boots', boots: '#2a2018', skin: '#8a7a68', noBrows: true, noNose: true, noBlush: true, armLen: 1.38, armAsym: 0.16, shoulderUp: 0.05, fingerLen: 1.9, fingerW: 0.8, claws: '#8a7a60', curl: 1.4 },
  monster: { frame: 'mo', creature: { pucker: true, swell: 1, lidDroop: -1, scars: 1, sores: 2, veins: 2, drool: false, ribs: false }, stretch: 1.34, tall: 0.86, top: 'longsleeve', jacket: '#2a2630', bottom: 'pants', pants: '#1a181f', shoes: 'none', boots: '#8c9a90', hairStyle: 'bald', skin: '#8f9c92', noBrows: true, noNose: true, noBlush: true, lip: '#2a1218', armLen: 1.35, armAsym: 0.22, shoulderUp: 0.07, fingerLen: 2.3, fingerW: 0.72, claws: '#cdbf9f', curl: 1.7, footLen: 1.25, toeLen: 1.4 },
  // v0.11 THE STAG: a second, bigger monster. Bone antlers growing out of a cracked skull, three extra eyes, torn open chest with the ribs showing, stitched scars,
  // long hooked claws, ragged long coat. Shorter `tall` leaves room above the head for the antlers inside the card. Use expr:'creep' (optional headTilt ~6).
  stag: { frame: 'mo', creature: { antlers: true, extraEyes: 3, scars: 2, sores: 4, ribsX: 0, ribsW: 0.4, ribsK0: 1.75, ribsK1: 3.0 }, stretch: 1.3, tall: 0.76, top: 'jacket', jacket: '#2a2420', buttons: '#6a5a3a', bottom: 'pants', pants: '#1c1814', shoes: 'none', boots: '#8a9a96', hairStyle: 'bald', skin: '#8e9a96', noBrows: true, noNose: true, noBlush: true, lip: '#2a1218', armLen: 1.45, fingerLen: 2.3, fingerW: 0.72, claws: '#cdbf9f', curl: 1.8, footLen: 1.25, toeLen: 1.4 },
  woodsman: { frame: 'm', top: 'plaid', jacket: '#b8312f', accent: '#17121a', bottom: 'jeans', pants: '#3b5a8f', shoes: 'boots', boots: '#3a2c26', hairStyle: 'beanie', hatCol: '#4b86b8', hatPatch: '#e9e1c8', hair: '#6a3f26', beard: '#6a3f26', skin: '#e6b98f' },
  lifeguard: { frame: 'm', top: 'tank', jacket: '#fbfaf6', bottom: 'shorts', pants: '#d9262f', shoes: 'sneaker', boots: '#f2efe8', hairStyle: 'swept', hair: '#e9c56b', skin: '#f0c49c', logo: { cross: true, text: 'LIFEGUARD', col: '#d8222c' } },
  // v0.17.2 ODALYS MARROW: night custodian. Stocky, grey-streaked bun, thick glasses, faded work hoodie, scuffed boots. Test character for references/ANGLES-2D.md.
  odalys: { build: 'stocky', frame: 'f', top: 'hoodie', jacket: '#5a6a68', bottom: 'pants', pants: '#3a3c44', shoes: 'boots', boots: '#2a2420', hairStyle: 'lowbun', hair: '#7a6a62', hairTie: '#8a3a3a', skin: SKINS[3], glasses: '#2a2a30', wrinkles: true, necklace: '#b8a878' },
  // --- all ages (v8.1) ---
  // --- builds (v8.2): any outfit takes build: skinny|slim|average|stocky|fat|obese|muscular|pear ---
  fatman: { build: 'fat', frame: 'm', top: 'tee', jacket: '#c8b44a', bottom: 'pants', pants: '#3a3a46', shoes: 'sneaker', boots: '#3a3a3a', hairStyle: 'cap', hatCol: '#2a5a8a', hair: '#3a2418', skin: SKINS[2], beard: '#3a2418' },
  skinnyman: { build: 'skinny', frame: 'm', top: 'longsleeve', jacket: '#7a8a9a', bottom: 'jeans', pants: '#2e3a5a', shoes: 'sneaker', boots: '#d8d0c0', hairStyle: 'swept', hair: '#1a1210', skin: SKINS[1], glasses: '#2a2a30' },
  bigwoman: { build: 'fat', frame: 'f', top: 'cardigan', jacket: '#c8567a', shirt: '#f6f3ee', bottom: 'skirt', dress: '#3a4a6a', skirtW: 0.86, tights: '#d8bfa8', shoes: 'flat', boots: '#4a2a34', hairStyle: 'bun', hair: '#4a2a1a', skin: SKINS[3] },
  thinwoman: { build: 'skinny', frame: 'f', top: 'jacket', jacket: '#4a6a5a', bottom: 'pants', pants: '#2a2a32', shoes: 'flat', boots: '#1a1614', hairStyle: 'long', hair: '#c8a060', skin: SKINS[1] },
  bruiser: { build: 'muscular', frame: 'm', top: 'tank', jacket: '#e8e2d0', bottom: 'jeans', pants: '#3b4a6f', shoes: 'boots', boots: '#2a2220', hairStyle: 'bald', skin: SKINS[3], beard: '#2a1a12' },
  chubbykid: { age: 'child', build: 'fat', frame: 'm', top: 'tee', jacket: '#d8584a', bottom: 'shorts', pants: '#4a6a9a', shoes: 'sneaker', boots: '#e8e2d0', hairStyle: 'short', hair: '#6a3a1a', skin: SKINS[1], freckles: '#c88a64' },
  oldfatgrandpa: { age: 'elder', build: 'fat', frame: 'm', top: 'cardigan', jacket: '#6a4a46', shirt: '#e8e2d0', bottom: 'pants', pants: '#4a4a52', shoes: 'flat', boots: '#3a2c26', hairStyle: 'bald', skin: '#e8c4a4', moustache: '#d6d6da', glasses: '#2a2a30' },
  baby: { age: 'baby', frame: 'm', top: 'tee', jacket: '#f2e4d0', bottom: 'shorts', pants: '#f2e4d0', shoes: 'none', hairStyle: 'bald', skin: SKINS[1] },
  toddler: { age: 'toddler', frame: 'm', top: 'tee', jacket: '#e8b84a', bottom: 'shorts', pants: '#4a78b8', shoes: 'sneaker', boots: '#e8e2d0', hairStyle: 'short', hair: '#7a4a2a', skin: SKINS[1], freckles: '#c88a64' },
  kidboy: { age: 'child', frame: 'm', top: 'hoodie', jacket: '#3a8a5a', bottom: 'jeans', pants: '#3b5a8f', shoes: 'sneaker', boots: '#e8e2d0', hairStyle: 'short', hair: '#2a1a12', skin: SKINS[2], freckles: '#b8704a' },
  kidgirl: { age: 'child', frame: 'f', top: 'cardigan', jacket: '#c8486a', shirt: '#f6f3ee', bottom: 'skirt', dress: '#4a4a7a', skirtW: 0.7, tights: '#e8d8d0', shoes: 'flat', boots: '#7a3a4a', hairStyle: 'bun', hair: '#8a5a2a', skin: SKINS[3] },
  preteen: { age: 'preteen', frame: 'f', top: 'tee', jacket: '#7a5ac8', bottom: 'jeans', pants: '#2e3a5a', shoes: 'sneaker', boots: '#f2efe8', hairStyle: 'long', hair: '#1a1210', skin: SKINS[1], glasses: '#2a2a30' },
  teenboy: { age: 'teen', frame: 'm', top: 'hoodie', jacket: '#2a2a32', bottom: 'jeans', pants: '#2e3446', shoes: 'sneaker', boots: '#d8d0c0', hairStyle: 'swept', hair: '#4a2e1a', skin: SKINS[2], freckles: '#b8704a' },
  teengirl: { age: 'teen', frame: 'f', top: 'jacket', jacket: '#c24a3a', bottom: 'jeans', pants: '#4a5a8a', shoes: 'sneaker', boots: '#f2efe8', hairStyle: 'long', hair: '#3a1a14', skin: SKINS[3] },
  grandpa: { age: 'elder', frame: 'm', top: 'cardigan', jacket: '#6a5a46', shirt: '#e8e2d0', bottom: 'pants', pants: '#4a4a52', shoes: 'flat', boots: '#3a2c26', hairStyle: 'bald', skin: '#e8c4a4', moustache: '#d6d6da', glasses: '#2a2a30' },
  grandma: { age: 'elder', frame: 'f', top: 'cardigan', jacket: '#8a6a9a', shirt: '#f6f3ee', bottom: 'skirt', dress: '#5a4a6a', skirtW: 0.74, tights: '#e8d4c4', shoes: 'flat', boots: '#4a3a34', hairStyle: 'bun', hair: '#e2e2e6', skin: '#f0d4bc', glasses: '#8a6a4a', necklace: '#d8c8a8' },
  dogwalker: { frame: 'f', top: 'cardigan', jacket: '#8795a9', shirt: '#f6f3ee', bottom: 'skirt', dress: '#4a5568', skirtW: 0.72, tights: '#efd2bb', shoes: 'flat', boots: '#6b5a48', hairStyle: 'bun', hair: '#26242a', skin: '#f2d5be', necklace: '#8a7a68' },
};

// ---------- AGES (v8.1): outfit.age = baby | toddler | child | preteen | teen | adult | elder ----------
// Proportions come from `tall` (overall size) + `stretch` (<1 = shorter body under the same head, so kids get big heads).
// Extras on any outfit: freckles:'#b8704a', glasses:'#2a2a30', wrinkles:true (auto for elder), cane (hold item 'cane'), gap:true (missing front tooth look = none; reserved).
export const AGES = {
  baby: { tall: 0.8, stretch: 0.35 }, toddler: { tall: 0.9, stretch: 0.42 }, child: { tall: 0.95, stretch: 0.6 }, preteen: { tall: 0.95, stretch: 0.76 },
  teen: { tall: 0.95, stretch: 0.96 }, adult: {}, elder: { tall: 0.97, stretch: 0.94, wrinkles: true, hair: '#d6d6da' },
};
// approx. standing height in metres at CAST_SCALE 0.9 (adult 1.72): baby .6  toddler .8  child 1.05  preteen 1.3  teen 1.62  elder 1.6  -> sitH for a 0.45 m chair = 0.45 / height
export function withAge(o) { if (!o || !o.age || !AGES[o.age]) return o; return { ...AGES[o.age], ...o, hair: o.hair ?? AGES[o.age].hair ?? o.hair }; }

// ---------- arm poses (side -1 = canvas left, +1 = canvas right) ----------
const L2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function poseP(name, side, c) {
  const { S, T, HH, u, tcx, chin, torsoBot } = c, X = (k, d = 0) => tcx + side * (k * T.a + d * u);
  switch (name) {
    case 'hang': return { pts: [S, [X(1.12, 4), S[1] + 0.48 * HH], [X(1.12, 7), chin + 1.04 * HH]], front: false };
    case 'string': return { pts: [S, [X(1.15, 10), S[1] + 0.32 * HH], [X(1.1, 16), S[1] + 0.06 * HH]], front: false }; // balloon string held up by the shoulder
    case 'stringLow': return { pts: [S, [X(1.12, 6), S[1] + 0.44 * HH], [X(1.05, 10), S[1] + 0.56 * HH]], front: false }; // drooping, string at the hip
    case 'clutch': return { pts: [S, [X(1.0, 4), S[1] + 0.42 * HH], [X(0.1), S[1] + 0.2 * HH]], front: true }; // both fists at the chest
    case 'heart': return { pts: [S, [X(1.0, 2), S[1] + 0.4 * HH], [X(-0.2), S[1] + 0.2 * HH]], front: true }; // hand on the heart
    case 'reach': return { pts: [S, [X(1.15, 14), S[1] + 0.22 * HH], [X(1.25, 42), S[1] + 0.16 * HH]], front: false };
    case 'photo': return { pts: [S, [X(1.05, 6), S[1] + 0.46 * HH], [X(0.3), S[1] + 0.3 * HH]], front: true };
    case 'open': return { pts: [S, [X(1.15, 12), S[1] + 0.05 * HH], [X(1.25, 22), S[1] - 0.24 * HH]], front: false }; // palm up, just let go
    case 'seat': return { pts: [S, [X(1.15, 6), S[1] + 0.4 * HH], [X(1.35, 14), torsoBot + 0.04 * HH]], front: false };
    case 'up': return { pts: [S, [X(1.12, 12), S[1] - 0.22 * HH], [X(1.15, 16), S[1] - 0.66 * HH]], front: false };
    case 'wave': return { pts: [S, [X(1.12, 14), S[1] - 0.1 * HH], [X(1.25, 22), S[1] - 0.5 * HH]], front: false };
    case 'hip': return { pts: [S, [X(1.25, 12), S[1] + 0.3 * HH], [X(0.95, 2), torsoBot - 0.18 * HH]], front: false };
    case 'cheek': return { pts: [S, [X(1.1, 6), S[1] + 0.3 * HH], [X(0.55), chin - 0.32 * HH]], front: true };
    case 'sad': return { pts: [S, [X(1.0, 2), S[1] + 0.5 * HH], [X(0.85), chin + 1.1 * HH]], front: false };
    default: return null;
  }
}
/** a pose is a name or [nameA, nameB, t] */
function pose(spec, side, c) {
  if (!spec) return null;
  if (typeof spec === 'string') return poseP(spec, side, c);
  const a = poseP(spec[0], side, c), b = poseP(spec[1], side, c), t = spec[2];
  return { pts: a.pts.map((q, i) => L2(q, b.pts[i], t)), front: t < 0.5 ? a.front : b.front };
}

// ---------- held props (drawn at the hand, design units) ----------
export function drawProp(p, kind, hx, hy, u, side, ang = 0) {
  const g = p.g;
  g.save();
  const [x, y] = p.P(hx, hy);
  g.translate(x, y); g.rotate(ang); g.translate(-x, -y);
  const keep = p.rot; p.rot = null;
  if (kind === 'flashlight') { // held forward: body + lens
    p.poly([[x - 9 * u, y - 52 * u], [x + 9 * u, y - 52 * u], [x + 12 * u, y + 6 * u], [x - 12 * u, y + 6 * u]], '#3a3a40', 1.6 * u);
    p.poly([[x - 17 * u, y - 70 * u], [x + 17 * u, y - 70 * u], [x + 9 * u, y - 52 * u], [x - 9 * u, y - 52 * u]], '#6a6a72', 1.6 * u);
    p.ell(x, y - 70 * u, 16 * u, 5 * u, '#fff6c0', 1.2 * u);
  } else if (kind === 'key') {
    p.ell(x, y - 8 * u, 7 * u, 7 * u, '#c8a24a', 1.4 * u); p.poly([[x - 2 * u, y - 2 * u], [x + 2 * u, y - 2 * u], [x + 2 * u, y + 30 * u], [x - 2 * u, y + 30 * u]], '#c8a24a', 1.2 * u);
    p.poly([[x + 2 * u, y + 20 * u], [x + 10 * u, y + 20 * u], [x + 10 * u, y + 26 * u], [x + 2 * u, y + 26 * u]], '#c8a24a', 1 * u);
  } else if (kind === 'card') {
    const w = 26 * u, h = 36 * u; p.poly([[x - w, y - h], [x + w, y - h], [x + w, y + 8 * u], [x - w, y + 8 * u]], '#ece5cd', 1.6 * u);
    for (let i = 0; i < 4; i++) p.stroke([[x - w + 5 * u, y - h + 8 * u + i * 8 * u], [x + w - 5 * u - (i % 2) * 8 * u, y - h + 8 * u + i * 8 * u]], 1.6 * u, '#3a362c');
  } else if (kind === 'leash') { // red leash from the hand down to the ground
    p.stroke([[x, y], [x + 18 * u, y + 90 * u], [x + 70 * u, y + 250 * u], [x + 120 * u, y + 330 * u]], 3.2 * u, '#d8323a'); p.ell(x, y + 2 * u, 7 * u, 5 * u, '#d8323a', 1.2 * u);
  } else if (kind === 'cane') { // walking stick from the hand to the floor (y 975 in design space)
    p.stroke([[x, y - 6 * u], [x + 4 * u, y + 40 * u], [x + 8 * u, 975]], 5 * u, '#5a3a22'); p.arc(x - 6 * u, y - 10 * u, 11 * u, 11 * u, 180, 360, 5 * u);
  } else if (kind === 'shotgun') { // v0.17 pump shotgun carried at the balance, barrel down (use angR/angL to tilt or raise it). Hand sits on the receiver.
    const wood = '#6a4326', woodD = '#3e2614', steel = '#2a2d33', steelL = '#6a7078';
    p.poly([[x - 11 * u, y - 96 * u], [x + 8 * u, y - 100 * u], [x + 13 * u, y - 30 * u], [x + 9 * u, y - 4 * u], [x - 10 * u, y - 4 * u], [x - 14 * u, y - 40 * u]], wood, 1.8 * u);                     // stock
    p.poly([[x - 12 * u, y - 100 * u], [x + 9 * u, y - 104 * u], [x + 9 * u, y - 94 * u], [x - 12 * u, y - 90 * u]], woodD, 1.4 * u);                                                            // butt plate
    for (let i = 0; i < 6; i++) p.stroke([[x - 8 * u + (i % 2) * 2 * u, y - 90 * u + i * 13 * u], [x - 3 * u, y - 82 * u + i * 13 * u]], 1.1 * u, woodD);                                            // wood grain
    p.poly([[x - 12 * u, y - 4 * u], [x + 13 * u, y - 4 * u], [x + 12 * u, y + 40 * u], [x - 11 * u, y + 40 * u]], steel, 1.8 * u);                                                               // receiver
    p.ell(x + 12 * u, y + 14 * u, 2.5 * u, 5 * u, '#c8a24a', 1 * u); p.stroke([[x - 8 * u, y + 2 * u], [x - 8 * u, y + 36 * u]], 1.4 * u, steelL);                                                // ejected brass + highlight
    p.poly([[x - 6 * u, y + 40 * u], [x + 6 * u, y + 40 * u], [x + 6 * u, y + 250 * u], [x - 6 * u, y + 250 * u]], steel, 1.8 * u);                                                               // barrel
    p.poly([[x + 6 * u, y + 40 * u], [x + 14 * u, y + 44 * u], [x + 14 * u, y + 196 * u], [x + 6 * u, y + 196 * u]], '#1a1c21', 1.6 * u);                                                         // magazine tube
    p.poly([[x - 12 * u, y + 66 * u], [x + 15 * u, y + 66 * u], [x + 14 * u, y + 112 * u], [x - 11 * u, y + 112 * u]], wood, 1.8 * u);                                                            // pump forend
    for (let i = 0; i < 5; i++) p.stroke([[x - 10 * u, y + 72 * u + i * 8 * u], [x + 12 * u, y + 72 * u + i * 8 * u]], 1 * u, woodD);
    p.stroke([[x - 3 * u, y + 44 * u], [x - 3 * u, y + 246 * u]], 1.3 * u, steelL);                                                                                                               // barrel highlight
    p.ell(x, y + 250 * u, 6 * u, 2.6 * u, '#030204', 1.4 * u);                                                                                                                                    // dark muzzle
    p.stroke([[x - 12 * u, y + 40 * u], [x - 24 * u, y + 46 * u], [x - 26 * u, y + 66 * u]], 1.6 * u, '#14110d');                                                                                    // trigger guard
  } else if (kind === 'mug') {
    p.poly([[x - 10 * u, y - 18 * u], [x + 10 * u, y - 18 * u], [x + 8 * u, y + 4 * u], [x - 8 * u, y + 4 * u]], '#c8c0b0', 1.4 * u); p.arc(x + 12 * u, y - 8 * u, 6 * u, 7 * u, -80, 80, 1.4 * u);
  }
  p.rot = keep;
  g.restore();
}

// ---------- small shared shapes ----------
export function heartPts(cx, cy, r, n = 40) {
  const pts = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; pts.push([cx + r * 16 * Math.sin(t) ** 3 / 16, cy - r * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]); }
  return pts;
}
function heart(p, cx, cy, r, fill, ol) { p.poly(heartPts(cx, cy, r), fill, ol); }

/** draw a character card. spec: {outfit, expr, mode, phase, facing, look, blink, tilt, headTilt, armL, armR, holdL, holdR, angL, angR, seed, side, flip, tear, blush} */
function faceExtras(p, o, cx, hc, u, facing, s) {   // freckles, wrinkles, glasses (hc = eye line, cx = face centre). v0.17.2: ANGLE-AWARE.
  if (!o || s.shadow) return; const g = p.g;
  // vw = camera angle (0 front .. 90 side .. 180 back), vs = sin(vw), fd = screen direction she faces, near side = the +fd side (same convention as the eyes in lanky.js)
  const vw = s.pview || 0, vs = Math.sin(vw * Math.PI / 180), fd = vw ? (s.pdir || 1) : (Math.sign(facing) || 1), af = Math.abs(facing), HHU = 155;
  const ex = 23 * u * (1 - 0.1 * af) * (1 - 0.5 * vs);                  // eye offset from face centre (matches lanky.js)
  const seen = (sd) => !(vs > 0.85 && sd * fd < 0);                      // in profile the far side is hidden
  const sq = (sd) => (sd * fd >= 0 ? 1 : 1 - 0.3 * vs);                  // far side compresses as she turns
  const wx = (1 - 0.5 * vs);                                             // overall width of the face
  g.save(); g.lineCap = 'round';
  if (o.freckles) { g.fillStyle = o.freckles; g.globalAlpha = 0.8; for (const sd of [-1, 1]) { if (!seen(sd)) continue; for (const [dx, dy] of [[20, 16], [28, 20], [16, 24], [26, 27], [33, 14]]) { g.beginPath(); g.arc(cx + sd * dx * u * wx * sq(sd), hc + dy * u, 1.7 * u, 0, 7); g.fill(); } } g.globalAlpha = 1; }
  if (o.wrinkles || o.age === 'elder') { g.strokeStyle = 'rgba(70,40,40,0.55)'; g.lineWidth = 1.5 * u;
    for (let i = 0; i < 3; i++) { const hw = 24 * u * (1 - 0.55 * vs), c0 = cx + fd * 4 * u * vs; g.beginPath(); g.moveTo(c0 - hw, hc - (40 - i * 6) * u); g.quadraticCurveTo(c0, hc - (45 - i * 6) * u, c0 + hw, hc - (40 - i * 6) * u); g.stroke(); }   // forehead lines narrow with the turn
    for (const sd of [-1, 1]) { if (!seen(sd)) continue; const k = wx * sq(sd);
      for (const j of [0, 1]) { g.beginPath(); g.moveTo(cx + sd * 38 * u * k, hc + (-2 + j * 6) * u); g.lineTo(cx + sd * 46 * u * k, hc + (-6 + j * 9) * u); g.stroke(); }                       // crow's feet
      g.beginPath(); g.moveTo(cx + sd * 12 * u * k, hc + 14 * u); g.quadraticCurveTo(cx + sd * 22 * u * k, hc + 28 * u, cx + sd * 18 * u * k, hc + 42 * u); g.stroke(); } }                   // nose-to-mouth folds
  if (o.glasses) { g.strokeStyle = o.glasses; g.lineWidth = 2.6 * u;
    const ry = 14 * u * (1 - 0.1 * vs), rxN = 17 * u * (1 - 0.5 * vs * vs), rxF = 17 * u * (1 - 0.8 * vs), cN = cx + fd * ex, cF = cx - fd * ex;
    const lens = (x, rx) => { g.beginPath(); g.ellipse(x, hc, rx, ry, 0, 0, 7); g.fillStyle = 'rgba(210,225,235,0.14)'; g.fill(); g.stroke(); };
    lens(cN, rxN); if (vs < 0.85) lens(cF, rxF);
    if (vs < 0.85) { const x0 = cN - fd * rxN, x1 = cF + fd * rxF; g.beginPath(); g.moveTo(x0, hc - 2 * u); g.quadraticCurveTo((x0 + x1) / 2, hc - 6 * u, x1, hc - 2 * u); g.stroke(); }   // bridge
    else { g.beginPath(); g.moveTo(cN - fd * rxN, hc - 2 * u); g.lineTo(cN - fd * (rxN + 4 * u), hc - 5 * u); g.stroke(); }                                                                    // profile: nose pad edge
    if (vs < 0.3) { for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(cx + sd * (ex + rxN), hc - 2 * u); g.lineTo(cx + sd * 52 * u, hc - 4 * u); g.stroke(); } }                                // front: both arms go out to the ears
    else { // turned: one arm runs from the near lens to the near ear; ear slides from the head edge (front) to behind the jaw (profile)
      const t = vs / 0.707, off = vs <= 0.707 ? 0.385 + (0.2 - 0.385) * t : 0.2 + (-0.28 - 0.2) * (vs - 0.707) / 0.293, earX = cx + fd * off * HHU * u / (u || 1) * 0 + fd * off * HHU * u, sx = earX >= cN ? cN + rxN : cN - rxN;
      g.beginPath(); g.moveTo(sx, hc - 2 * u); g.lineTo(earX, hc - 4 * u); g.stroke(); } }
  g.restore();
}
function drawCharBase(canvas, s) {
  const g = canvas.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
  const k = canvas.width / 600; g.setTransform(k, 0, 0, k, 0, 0);
  if (s.flip) { g.translate(600, 0); g.scale(-1, 1); }
  const p = new Pen(g);
  const o = withAge(typeof s.outfit === 'string' ? OUT[s.outfit] : s.outfit);
  canvas.hands = {};
  const bean = s.style === 'bean' || (o && o.style === 'bean');
  if (!bean && !s.side) {
    bodyLanky(p, o, {
      expr: s.expr || 'neutral', look: s.look || 0, blink: s.blink || 0, tilt: s.tilt || 0, headTilt: s.headTilt || 0, facing: s.facing ?? 0, seed: s.seed || 1,
      armL: s.armL, armR: s.armR, skipLegs: s.skipLegs, pview: s.pview, pdir: s.pdir, detail: s.detail || 0,
      onHand: (pp, side, hx, hy, u) => { canvas.hands[side < 0 ? 'L' : 'R'] = pp.P(hx, hy); const it = side < 0 ? s.holdL : s.holdR; if (it) drawProp(pp, it, hx, hy, u, side, (side < 0 ? s.angL : s.angR) || 0); },
      onFace: (pp, cx, hc, W, u, facing) => {
        canvas.face = { cx, hc, u: u * (s.shadow ? 1.9 : 1) }; faceExtras(pp, o, cx, hc, u, 0, s);
        if (s.blush) for (const sd of [-1, 1]) { pp.g.globalAlpha = 0.5; pp.ell(cx + sd * 24 * u, hc + 14 * u, 8 * u, 4.5 * u, '#ff8a8a', 0); pp.g.globalAlpha = 1; }
        if (s.tear) { const ty = hc + 8 * u + s.tear * 24 * u; pp.ell(cx - 15 * u, ty, 3.6 * u, 5.2 * u, '#9fd4ff', 1.4 * u); }
      },
    });
  } else if (s.side) { bodySide(p, o, { phase: s.phase || 0, expr: s.expr || 'neutral', mode: s.mode || 'march', blink: s.blink || 0, seed: s.seed || 1, stride: s.stride ?? 0.7, stomp: 0.6 }); return; }
  else bodyFront(p, o, {
    phase: s.phase || 0, expr: s.expr || 'neutral', mode: s.mode || 'stand', look: s.look || 0, blink: s.blink || 0,
    tilt: s.tilt || 0, headTilt: s.headTilt || 0, facing: s.facing ?? 0, seed: s.seed || 1, light: s.light ?? (-120 * Math.PI / 180),
    armFn: (side, c) => pose(side < 0 ? s.armL : s.armR, side, c),
    onHand: (pp, side, hx, hy, u) => {
      canvas.hands[side < 0 ? 'L' : 'R'] = pp.P(hx, hy);
      const it = side < 0 ? s.holdL : s.holdR; if (it) drawProp(pp, it, hx, hy, u, side, (side < 0 ? s.angL : s.angR) || 0);
    },
    onFace: (pp, cx, hc, W, u, facing) => {
      canvas.face = { cx: cx + 7 * u * facing, hc, u }; faceExtras(pp, o, cx, hc, u, facing, s);
      if (s.blush) for (const sd of [-1, 1]) { pp.g.globalAlpha = 0.55; pp.ell(cx + 7 * u * facing + sd * 24 * u, hc + 11 * u, 8 * u, 4.5 * u, '#ff8a8a', 0); pp.g.globalAlpha = 1; }
      if (s.tear) { const ty = hc + 6 * u + s.tear * 22 * u; pp.ell(cx + 7 * u * facing - 15 * u, ty, 3.6 * u, 5.2 * u, '#9fd4ff', 1.8 * u); }
    },
  });
  if (s.shadow) { // the threat: same body, filled flat black, with two pale eyes
    g.save(); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#050507'; g.fillRect(0, 0, 600, 1000); g.restore();
    const F = canvas.face; if (F) { const u = F.u, ey = F.hc - 2 * u, dx = 15 * u, r = (s.eyes ?? 1) * 6 * u; g.save(); g.shadowColor = s.eyeCol || '#ffffff'; g.shadowBlur = 18 * u; g.fillStyle = s.eyeCol || '#f4f4ff';
      for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(F.cx + sd * dx, ey, r * 0.8, r * 1.5, 0, 0, 7); g.fill(); } if (s.mouth) { g.beginPath(); g.ellipse(F.cx, ey + 28 * u, 14 * u * s.mouth, 4 * u + 16 * u * s.mouth, 0, 0, 7); g.fill(); } g.restore(); }
  }
}

// ---------- 2D effect cards (600 x 1000 design space, centred around (300, 500)) ----------
const rnd = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function bean(p, x, y, r, skin, hair, body) { // tiny person for the dream bubble
  p.ell(x, y + r * 2.1, r * 0.85, r * 1.15, body, 4);
  p.ell(x, y, r, r * 0.94, skin, 4);
  p.ell(x, y - r * 0.35, r * 1.02, r * 0.62, hair, 0, 180, 360);
}
export function drawFx(canvas, s) {
  const g = canvas.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
  const k = canvas.width / 600; g.setTransform(k, 0, 0, k, 0, 0);
  const p = new Pen(g); p.ol = 8;
  const t = s.t ?? 0;
  g.translate(300, 500); const kk = s.scale ?? 1; g.scale(kk, kk); g.translate(-300, -500);
  switch (s.fx) {
    case 'burst': fxBurst(p, t, s.col || '#ffffff', s.rays || 12, 60, 280); break;
    case 'puff': fxPuff(p, t); break;
    case 'eyes': { // two eyes floating in the dark (t blinks them)
      const o = Math.max(0, 1 - Math.abs(Math.sin(t * Math.PI * 3)) * 0.0); g.fillStyle = s.col || '#f4f4ff'; g.shadowColor = s.col || '#ffffff'; g.shadowBlur = 30;
      for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(300 + sd * 70, 500, 22, 40 * o, 0, 0, 7); g.fill(); } break;
    }
    case 'rain': {
      g.lineCap = 'round';
      for (let i = 0; i < 46; i++) { const x = rnd(i * 3.1 + (s.seed || 0)) * 640 - 20, y = ((rnd(i * 7.7 + (s.seed || 0)) + t) % 1) * 1150 - 100; g.strokeStyle = i % 3 ? '#9fb2d8' : '#7a90bc'; g.globalAlpha = 0.55; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 10, y + 70); g.stroke(); }
      g.globalAlpha = 1; break;
    }
    case 'moths': { // a few insects circling a light
      for (let i = 0; i < 5; i++) { const a = t * 6.283 * (1 + i * 0.3) + i * 1.9, r = 60 + 50 * rnd(i + 2), x = 300 + Math.cos(a) * r, y = 500 + Math.sin(a * 1.3) * r * 0.7; g.fillStyle = '#d8d0b8'; g.beginPath(); g.ellipse(x, y, 8, 5 + 4 * Math.sin(t * 90 + i), 0, 0, 7); g.fill(); }
      break;
    }
    case 'steam': { for (let i = 0; i < 3; i++) { const x = 240 + i * 60, ph = (t * 1.5 + i * 0.33) % 1; p.line([[x, 700 - ph * 120], [x + 20, 640 - ph * 120], [x - 10, 580 - ph * 120], [x + 12, 520 - ph * 120]], '#cfd6d8', 12); } break; }
    case 'glow': { const c = s.col || '#ffe9a0'; for (let i = 0; i < 4; i++) p.ell(300, 500, 260 - i * 50, 260 - i * 50, mix(c, '#ffffff', i * 0.25), 0); break; }
  }
}


// =====================================================================
// v8: VIEWS + SITTING.  drawChar(canvas, spec) is what the engine calls.
//   spec.view  0 | 45 | 90 | 135 | 180  = angle the camera sees the person from (0 front, 90 side, 180 back). The engine sets it for you
//              when the actor has a `heading` (see story.js `ch`). spec.vflip mirrors it (camera on the other side).
//   spec.sit   true = seated. spec.sitH = seat height as a fraction of body height (default 0.26 = a 45 cm chair on a 172 cm person).
// =====================================================================
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const SQUASH = { 0: 1, 45: 1, 90: 1, 135: 1, 180: 1 };   // v8.2: side views are drawn natively by lanky.js (pview), not squashed
export function drawChar(canvas, s) {
  const view = s.view || 0, sit = !!s.sit, o0 = withAge(typeof s.outfit === 'string' ? OUT[s.outfit] : s.outfit);
  if ((!view && !sit) || s.side || s.style === 'bean' || (o0 && o0.style === 'bean')) return drawCharBase(canvas, s);
  const W = canvas.width, Hc = canvas.height, k = W / 600, o = o0 || {};
  const back = view >= 135, fc = view === 0 ? (s.facing ?? 0) : (view === 45 || view === 135 ? 0.75 : 1), sx = SQUASH[view] ?? 1;
  const dir = s.vflip ? -1 : 1;                                  // screen direction the person faces (unflipped = right)
  const base = { ...s, view: 0, pview: view, pdir: 1, vflip: false, flip: false, sit: false, facing: back ? 0 : fc, eyes: back ? 0 : s.eyes, mouth: back ? 0 : s.mouth };
  const A = mkCanvas(W, Hc); drawCharBase(A, base);              // whole standing body
  const hh = 118 * (o.tall || 1), st = o.stretch || 1, crown = 975 - hh * (1 + 6.2 * st), Y = (q) => crown + hh * (q <= 1 ? q : 1 + (q - 1) * st);
  let U = A;
  if (sit) { U = mkCanvas(W, Hc); drawCharBase(U, { ...base, skipLegs: true }); }   // torso + arms + head, no legs
  // back of the head: cover the face with hair / hat / skin
  if (back && A.face) {
    const col = s.shadow ? '#050507' : (o.hair || '#3a2418');
    for (const cv of (sit ? [A, U] : [A])) { const g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
      backOfHead(g, { cx: A.face.cx, Y, hh, o, col, INK, ow: 2.7 * hh / 118, lod: s.detail || 0, shade, mix, skin: s.shadow ? '#050507' : (o.skin || '#e6b98f'), view, pdir: 1 });
      if (o.glasses && !s.shadow) { // from behind only the temple arms show, hooked over the ears (both at 180, the near one at 135)
        const vsb = Math.sin(view * Math.PI / 180), ey = A.face.hc, u0 = hh / 118; g.strokeStyle = o.glasses; g.lineWidth = 2.6 * u0; g.lineCap = 'round';
        for (const sd of [-1, 1]) { if (vsb > 0.5 && sd < 0) continue; const xe = A.face.cx + sd * (0.4 - 0.18 * vsb) * hh; g.beginPath(); g.moveTo(xe, ey - 3 * u0); g.lineTo(xe - sd * 11 * u0, ey - 5 * u0); g.stroke(); } } }
  }
  const g = canvas.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, Hc);
  const mx = (x) => 300 + (x - 300) * sx * dir;                 // design-space x after squash/mirror
  const put = (src, sy0, sy1, dy, dx) => {                        // draw rows sy0..sy1 of src, squashed, shifted
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.translate(300 * k + dx * k, 0); g.scale(sx * dir, 1); g.translate(-300 * k, 0);
    g.drawImage(src, 0, sy0 * k, W, (sy1 - sy0) * k, 0, (sy0 + dy) * k, W, (sy1 - sy0) * k); g.restore(); };
  let dy = 0, thigh = 0;
  if (!sit) put(A, 0, 1000, 0, 0);
  else {
    const H = 975 - crown, seatY = 975 - (s.sitH ?? 0.26) * H; dy = seatY - Y(3.45);
    thigh = 1.75 * hh * st * Math.sin(view * Math.PI / 180);
    const dx = dir * thigh, bottom = o.bottom || (o.dress ? 'skirt' : 'pants');
    const botCol = (bottom === 'skirt' || bottom === 'dress') ? (o.dress ?? o.pants ?? '#3a3a48') : (o.pants ?? '#2e3446');
    put(A, Y(5.5), 1000, 0, dx);                                  // shins + feet, moved forward to the knee
    g.save(); g.setTransform(k, 0, 0, k, 0, 0); g.lineJoin = 'round'; g.lineWidth = 2.7 * hh / 118; g.strokeStyle = INK; g.fillStyle = botCol;
    const Fz = frameFor(o, o.frame || (o.dress || isFem(o.hairStyle) ? 'f' : 'm'), Math.sin(view * Math.PI / 180)), lt = Math.pow(Fz.legK || 1, 0.6), lf = lt > 1 ? 1 + (lt - 1) * 0.5 : lt;
    const th = 0.34 * hh * lf * 1.12, vS = Math.sin(view * Math.PI / 180), kneeY = Y(5.5) - th * 0.28, hipY = seatY - th * 0.52, ow2 = 2.7 * hh / 118;
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const sd of [-1, 1]) {                                   // each thigh: a rounded tube from the hip forward to the knee (round cap = knee)
      const lx = 300 + sd * 0.2 * hh * (1 - 0.7 * vS) * (0.6 + 0.4 * lf), x0 = lx - dir * 0.06 * hh, x1 = lx + dx;
      g.beginPath(); g.moveTo(x0, hipY); g.lineTo(x1, kneeY); g.strokeStyle = INK; g.lineWidth = th + 2 * ow2; g.stroke();
      g.beginPath(); g.moveTo(x0, hipY); g.lineTo(x1, kneeY); g.strokeStyle = botCol; g.lineWidth = th; g.stroke();
      g.beginPath(); g.moveTo(x0 + dir * 0.1 * hh, hipY + th * 0.18); g.lineTo(x1 - dir * 0.05 * hh, kneeY + th * 0.18); g.strokeStyle = 'rgba(24,10,40,0.18)'; g.lineWidth = th * 0.45; g.stroke(); }
    g.restore();
    put(U, 0, 1000, dy, 0);                                       // torso, arms, head sit down onto the lap
  }
  canvas.hands = {};
  for (const sd of ['L', 'R']) if (A.hands && A.hands[sd]) canvas.hands[sd] = [mx(A.hands[sd][0]) + (sit ? 0 : 0), A.hands[sd][1] + dy];
  if (A.face) canvas.face = { cx: mx(A.face.cx), hc: A.face.hc + dy, u: A.face.u };
}
