// Runtime DreadRules painters.
// Supports built-ins plus unknown custom rule-object kinds through a generic screen/paper fallback.

import { corruptText, rr, clamp } from './dreadcore.js';

export const SIZES = {
  tv: [512, 384],
  monitor: [512, 384],
  clipboard: [420, 560],
  chalkboard: [640, 320],
  printer: [380, 520],
  mirror: [420, 560],
  intercom: [384, 96],
  doornote: [300, 400],
  phone: [360, 760],
  tablet: [520, 740],
  paper: [420, 560],
  note: [300, 420],
  poster: [520, 700],
  board: [640, 360],
  screen: [512, 384],
};

const MONO = '"DejaVu Sans Mono","Courier New",monospace';
const HAND = '"Comic Sans MS","Segoe Print","Bradley Hand",cursive';

const noise = document.createElement('canvas');
noise.width = 128;
noise.height = 96;
const ng = noise.getContext('2d');
const nd = ng.createImageData(128, 96);

function staticOver(g, W, H, amt, f, tint = [255, 255, 255]) {
  if (amt <= 0.01) return;
  const d = nd.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = 255 * rr(i * 0.37, f * 1.7 + 3) * (0.55 + 0.45 * rr(i * 0.011, f));
    d[i] = v * tint[0] / 255;
    d[i + 1] = v * tint[1] / 255;
    d[i + 2] = v * tint[2] / 255;
    d[i + 3] = 255 * amt;
  }
  ng.putImageData(nd, 0, 0);
  g.save();
  g.imageSmoothingEnabled = false;
  g.drawImage(noise, 0, 0, W, H);
  g.restore();
}

function lines(g, text, maxW) {
  const words = String(text || '').split(/\s+/), out = [];
  let cur = '';
  for (const x of words) {
    const t = cur ? cur + ' ' + x : x;
    if (g.measureText(t).width > maxW && cur) {
      out.push(cur);
      cur = x;
    } else cur = t;
  }
  if (cur) out.push(cur);
  return out;
}

export function shown(st) {
  let t = st.glitch || st.text || '';
  if (!st.glitch && st.corrupt > 0) t = corruptText(t, st.corrupt, st.seed);
  return t.slice(0, Math.max(0, Math.floor(t.length * clamp(st.typed ?? 1))));
}

export function cracks(g, W, H, seed, dmg, col = 'rgba(235,245,255,0.85)', shade = 'rgba(0,0,0,0.7)') {
  if (dmg <= 0.08) return;
  const ox = W * (0.28 + 0.44 * rr(1, seed));
  const oy = H * (0.3 + 0.4 * rr(2, seed));
  const n = Math.ceil(dmg * 9);
  const grow = clamp(0.35 + dmg * 0.9);
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (let k = 0; k < n; k++) {
    let a = k * 2.399 + rr(k, seed) * 0.7, x = ox, y = oy;
    const L = (0.22 + 0.55 * rr(k + 9, seed)) * Math.max(W, H) * grow;
    const pts = [[x, y]];
    for (let s = 1; s <= 8; s++) {
      a += (rr(k * 31 + s, seed) - 0.5) * 0.9;
      x += Math.cos(a) * L / 8;
      y += Math.sin(a) * L / 8;
      pts.push([x, y]);
    }
    for (const [c, w, o] of [[shade, 4, 1.5], [col, 1.6, 0]]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      pts.forEach(([px, py], i) => i ? g.lineTo(px + o, py + o) : g.moveTo(px + o, py + o));
      g.stroke();
    }
  }
  g.restore();
}

function faceBehind(g, W, H, a, seed) {
  if (a <= 0.02) return;
  const cx = W * (0.45 + 0.1 * rr(3, seed)), cy = H * 0.5;
  g.save();
  g.globalAlpha = clamp(a);
  g.fillStyle = '#000';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(cx + s * W * 0.07, cy - H * 0.06, W * 0.032, H * 0.075, 0, 0, 7);
    g.fill();
  }
  g.beginPath();
  g.ellipse(cx, cy + H * 0.14, W * 0.05, H * 0.02 + a * H * 0.12, 0, 0, 7);
  g.fill();
  g.restore();
}

function figure(g, x, y, s, a) {
  g.save();
  g.globalAlpha = a;
  g.fillStyle = '#05070a';
  g.beginPath();
  g.ellipse(x, y - 1.55 * s, 0.17 * s, 0.22 * s, 0, 0, 7);
  g.fill();
  g.beginPath();
  g.moveTo(x - 0.34 * s, y);
  g.lineTo(x - 0.26 * s, y - 1.32 * s);
  g.lineTo(x + 0.26 * s, y - 1.32 * s);
  g.lineTo(x + 0.34 * s, y);
  g.fill();
  g.fillStyle = '#e8f6ff';
  for (const e of [-1, 1]) {
    g.beginPath();
    g.ellipse(x + e * 0.07 * s, y - 1.56 * s, 0.025 * s, 0.04 * s, 0, 0, 7);
    g.fill();
  }
  g.restore();
}

const scan = (g, W, H, a = 0.28, step = 4) => {
  g.fillStyle = `rgba(0,0,0,${a})`;
  for (let y = 0; y < H; y += step) g.fillRect(0, y, W, 1.5);
};

function vign(g, W, H, a = 0.55) {
  const r = g.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.8);
  r.addColorStop(0, 'rgba(0,0,0,0)');
  r.addColorStop(1, `rgba(0,0,0,${a})`);
  g.fillStyle = r;
  g.fillRect(0, 0, W, H);
}

function tearBands(g, W, H, f, amt) {
  if (amt <= 0.05) return;
  const n = 1 + Math.floor(amt * 3);
  for (let i = 0; i < n; i++) {
    const y = ((f * 13 + i * 97) % H), h = 6 + 18 * rr(i + f * 0.1);
    const dx = (rr(i, f) - 0.5) * 60 * amt;
    g.drawImage(g.canvas, 0, y, W, h, dx, y, W, h);
  }
}

function drawRuleText(g, W, H, st, opts = {}) {
  const t = shown(st);
  const erratic = clamp((st.fear - 4) / 6);
  const size = opts.size || (t.length > 75 ? Math.max(20, W * 0.058) : Math.max(24, W * 0.072));
  g.font = `bold ${size}px ${opts.hand || erratic > 0.45 ? HAND : MONO}`;
  g.textAlign = 'center';
  const L = lines(g, t || ' ', W * (opts.max || 0.82));
  const gap = size * 1.45;
  const y0 = H * (opts.y || 0.5) - (L.length - 1) * gap * 0.5;
  L.forEach((s, i) => {
    const jx = (rr(i * 7, st.f) - 0.5) * erratic * 10;
    const jy = (rr(i * 13, st.f) - 0.5) * erratic * 6;
    if (st.fear >= 5 || st.glitch) {
      for (const [dx, c] of [[-3, 'rgba(255,40,60,0.62)'], [3, 'rgba(40,220,255,0.55)']]) {
        g.fillStyle = c;
        g.fillText(s, W / 2 + dx + jx, y0 + i * gap + jy);
      }
    }
    g.fillStyle = st.glitch ? '#ff6a6a' : opts.color || (st.fear >= 7 ? '#ffb0b0' : '#eaf8ff');
    g.fillText(s, W / 2 + jx, y0 + i * gap + jy);
  });
  g.textAlign = 'left';
}

function screenPainter(g, W, H, st, cfg = {}) {
  g.fillStyle = st.off ? '#04060a' : (cfg.bg || '#0a1218');
  g.fillRect(0, 0, W, H);
  if (!st.off) {
    const gl = g.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, W * 0.78);
    gl.addColorStop(0, cfg.glow || `rgba(120,190,200,${0.18 + st.fear * 0.012})`);
    gl.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gl;
    g.fillRect(0, 0, W, H);
    staticOver(g, W, H, clamp(0.04 + st.static * 0.45), st.f, cfg.tint || [200, 225, 255]);
    g.font = `bold ${Math.max(14, W * 0.04)}px ${MONO}`;
    g.fillStyle = 'rgba(200,235,255,0.72)';
    g.fillText(st.fear >= 8 ? 'NO SIGNAL' : cfg.label || 'RULE FEED', W * 0.04, H * 0.08);
    drawRuleText(g, W, H, st, cfg);
    if (st.face) {
      g.fillStyle = '#e8f0f8';
      g.fillRect(0, 0, W, H);
      faceBehind(g, W, H, 1, st.seed);
    } else {
      faceBehind(g, W, H, (st.dmg - 0.55) * 1.4 * 0.35, st.seed);
    }
    tearBands(g, W, H, st.f, st.dmg * 0.9);
  } else {
    for (let k = 0; k < st.reflections; k++) figure(g, W * (0.3 + 0.2 * k), H * 1.05, H * 0.62, 0.22 + 0.1 * k);
  }
  scan(g, W, H, 0.26);
  vign(g, W, H, 0.58);
  cracks(g, W, H, st.seed, st.dmg, cfg.crack || 'rgba(235,245,255,0.85)');
}

function paperPainter(g, W, H, st, cfg = {}) {
  g.fillStyle = cfg.paper || '#e9e2cb';
  g.fillRect(0, 0, W, H);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, 'rgba(0,0,0,0)');
  gr.addColorStop(1, 'rgba(70,50,20,0.18)');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.font = `bold ${Math.max(18, W * 0.055)}px ${MONO}`;
  g.fillStyle = '#1b1a18';
  g.fillText(cfg.title || 'RULE NOTICE', W * 0.07, H * 0.08);
  g.fillRect(W * 0.07, H * 0.105, W * 0.86, 3);
  drawRuleText(g, W, H, st, { y: 0.5, max: 0.78, color: '#171410', hand: cfg.hand ?? true, size: Math.max(20, W * 0.055) });
  if (st.dmg > 0.16) {
    const sx = W * (0.55 + 0.25 * rr(5, st.seed)), sy = H * (0.6 + 0.2 * rr(6, st.seed));
    const rg = g.createRadialGradient(sx, sy, 4, sx, sy, 30 + st.dmg * 150);
    rg.addColorStop(0, `rgba(95,18,22,${0.35 + st.dmg * 0.55})`);
    rg.addColorStop(1, 'rgba(80,20,22,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, W, H);
  }
  cracks(g, W, H, st.seed + 4, st.dmg * 0.65, 'rgba(60,45,35,0.4)', 'rgba(0,0,0,0.12)');
  vign(g, W, H, 0.23);
}

const P = {
  tv(g, W, H, st) { screenPainter(g, W, H, st, { label: st.fear >= 8 ? 'CH ??' : 'CH 03' }); },
  monitor(g, W, H, st) { screenPainter(g, W, H, st, { bg: '#03110a', tint: [120, 255, 170], color: '#b8ffd0', label: 'CAM FEED' }); },
  phone(g, W, H, st) { screenPainter(g, W, H, st, { bg: '#0c131a', tint: [150, 220, 200], label: st.fear >= 8 ? '!! NO SIGNAL' : 'LUNCH 12:0' + ((st.f >> 5) % 6), max: 0.78, y: 0.52 }); },
  tablet(g, W, H, st) { screenPainter(g, W, H, st, { bg: '#10151c', tint: [170, 210, 255], label: 'SURVIVAL VIDEO' }); },
  screen(g, W, H, st) { screenPainter(g, W, H, st); },
  clipboard(g, W, H, st) { paperPainter(g, W, H, st, { title: 'RULE CHECKLIST' }); },
  doornote(g, W, H, st) { paperPainter(g, W, H, st, { title: 'DOOR NOTICE' }); },
  paper(g, W, H, st) { paperPainter(g, W, H, st); },
  note(g, W, H, st) { paperPainter(g, W, H, st, { title: 'NOTE' }); },
  poster(g, W, H, st) { paperPainter(g, W, H, st, { title: 'POSTED RULES', paper: '#f1e7bd' }); },
  printer(g, W, H, st) { paperPainter(g, W, H, st, { title: 'PRINTING...' }); },
  mirror(g, W, H, st) {
    screenPainter(g, W, H, st, { bg: '#1a2022', tint: [190, 210, 220], label: 'REFLECTION' });
  },
  intercom(g, W, H, st) {
    g.fillStyle = '#161616';
    g.fillRect(0, 0, W, H);
    for (let y = 12; y < H - 12; y += 18) {
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.fillRect(20, y, W - 40, 4);
    }
    drawRuleText(g, W, H, st, { y: 0.53, max: 0.9, color: '#ffdddd', size: Math.max(18, W * 0.052) });
    vign(g, W, H, 0.5);
  },
  chalkboard(g, W, H, st) {
    g.fillStyle = '#1d2924';
    g.fillRect(0, 0, W, H);
    for (let k = 0; k < 40; k++) {
      g.fillStyle = `rgba(210,220,210,${0.012 + 0.02 * rr(k, st.seed)})`;
      g.beginPath();
      g.ellipse(rr(k + 1, st.seed) * W, rr(k + 2, st.seed) * H, 50 + rr(k, 3) * 120, 14 + rr(k, 4) * 30, rr(k, 5), 0, 7);
      g.fill();
    }
    drawRuleText(g, W, H, st, { y: 0.5, max: 0.8, color: '#e6eee0', hand: true, size: shown(st).length > 60 ? 34 : 40 });
    vign(g, W, H, 0.38);
  },
  board(g, W, H, st) {
    P.chalkboard(g, W, H, st);
  },
};

export function paint(kind, g, W, H, st = {}) {
  const k = P[kind] ? kind : (kind === 'paper' || kind === 'note' || kind === 'poster' ? kind : 'screen');
  P[k](g, W, H, st);
}
