// 2D overlay drawn on top of the finished 3D frame: rule cards (8 skins), the rule counter, stings.
// story.uiAt(f) returns items; set export const RULE_SKIN in story.js to match the setting:
//   paper     laminated card / index card (motel, shop, generic)       clipboard  doctor, hospital, clinic, dentist
//   tv        a CRT television (a house, a basement, a late-night broadcast)   worksheet  school, classroom, tutoring
//   phone     a text message from an unknown number (apartment, rental, babysitting)   sticky  note on the fridge / mirror (home)
//   handbook  employee handbook page (office, factory, hotel, store)   terminal  security desk / bunker / data centre
// item: {type:'rule', n, total, text, mode:'new'|'remind'|'broken'|'amend', a:0..1 in, o:0..1 out, age?, emph?, old?, title?, org?}
//   age = frames since the card appeared (f - show start): turns on word-by-word typing, the landing sheen and the broken-rule judder. emph = extra words to underline
//   (never/not/no/always/only/must... are emphasised automatically). Cards also get paper grain, edge wear, a fold and a coffee ring.
const TYPE = '"Courier New", "Liberation Mono", "DejaVu Sans Mono", monospace';
const SANS = '"DejaVu Sans", Arial, sans-serif';
const HAND = '"Comic Sans MS", "Bradley Hand", "DejaVu Sans", cursive';
const SERIF = 'Georgia, "DejaVu Serif", serif';
const ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;
const back = (t) => { t = Math.min(1, Math.max(0, t)); const u = t - 1; return 1 + u * u * (2.6 * u + 1.6); };
const rnd = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function wrap(g, text, maxW) { const out = []; let line = ''; for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; }
const red = '#b3261e';
export function drawUI(g, items, f, W, H) {
  for (const it of items || []) {
    if (it.type === 'rule') rule(g, it, W, H, f); else if (it.type === 'counter') counter(g, it, W, H); else if (it.type === 'sting') sting(g, it, W, H); else if (it.type === 'camhud') camhud(g, it, W, H, f);
  }
}

// ---------- skins: each gives the font, the look of the card, a header, and how new/broken/remind/amend are marked ----------
const SKINS = {
  paper: { font: TYPE, bodyK: 0.052, hdrK: 0.13, cw: 0.84, rot: -0.018, color: '#1b1a18',
    paint(g, x, y, w, h) { g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 40; g.shadowOffsetY = 14; g.fillStyle = '#ece5cd'; g.fillRect(x, y, w, h); g.shadowColor = 'transparent'; const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(120,90,40,0.22)'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.strokeStyle = '#8a8470'; g.lineWidth = 5; g.strokeRect(x + 3, y + 3, w - 6, h - 6); g.fillStyle = 'rgba(210,200,150,0.75)'; for (const sx of [x + w * 0.12, x + w * 0.78]) { g.save(); g.translate(sx, y - 4); g.rotate(sx < x + w / 2 ? -0.1 : 0.12); g.fillRect(0, -10, w * 0.1, 34); g.restore(); } },
    head(g, x, y, w, hh, it, W) { g.fillStyle = '#1b1a18'; g.textAlign = 'left'; g.font = `bold ${Math.round(W * 0.085)}px ${TYPE}`; g.fillText(`RULE ${it.n}`, x, y + hh * 0.82); g.textAlign = 'right'; g.font = `bold ${Math.round(W * 0.04)}px ${TYPE}`; g.fillStyle = '#6a6554'; g.fillText(`${it.n} / ${it.total}`, x + w, y + hh * 0.8); g.fillStyle = '#1b1a18'; g.fillRect(x, y + hh, w, 5); },
    tag: 'stamp' },
  clipboard: { font: HAND, bodyK: 0.05, hdrK: 0.16, cw: 0.82, rot: 0.012, color: '#16255a', pad: 0.07,
    paint(g, x, y, w, h, W) { g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 40; g.shadowOffsetY = 16; g.fillStyle = '#7a5a38'; g.beginPath(); g.roundRect(x - W * 0.03, y - W * 0.07, w + W * 0.06, h + W * 0.1, 18); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = '#5a4026'; g.fillRect(x - W * 0.03, y + h + W * 0.02, w + W * 0.06, 6);
      g.fillStyle = '#f3f0e2'; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(80,120,200,0.45)'; g.lineWidth = 2; for (let ly = y + W * 0.2; ly < y + h - 8; ly += W * 0.066) { g.beginPath(); g.moveTo(x, ly); g.lineTo(x + w, ly); g.stroke(); } g.strokeStyle = 'rgba(200,60,60,0.45)'; g.beginPath(); g.moveTo(x + w * 0.1, y); g.lineTo(x + w * 0.1, y + h); g.stroke();
      const cw = w * 0.42, cx = x + (w - cw) / 2, cy = y - W * 0.095; g.fillStyle = '#8f949a'; g.beginPath(); g.roundRect(cx, cy, cw, W * 0.1, 10); g.fill(); g.fillStyle = '#5a5f66'; g.fillRect(cx + 8, cy + W * 0.06, cw - 16, 6); g.fillStyle = '#c8ccd2'; g.fillRect(cx + 12, cy + 10, cw - 24, 8); g.fillStyle = '#4a4d52'; g.beginPath(); g.arc(cx + cw / 2, cy + W * 0.04, 8, 0, 7); g.fill(); },
    head(g, x, y, w, hh, it, W) { g.fillStyle = '#16255a'; g.textAlign = 'left'; g.font = `bold ${Math.round(W * 0.03)}px ${SANS}`; g.fillText(it.title || 'PATIENT INTAKE', x, y + hh * 0.28); g.font = `bold ${Math.round(W * 0.075)}px ${HAND}`; g.fillText(`Rule ${it.n}`, x, y + hh * 0.82); g.textAlign = 'right'; g.font = `${Math.round(W * 0.036)}px ${HAND}`; g.fillText(`${it.n} of ${it.total}`, x + w, y + hh * 0.8); },
    bullet(g, x, y, px, it) { g.strokeStyle = '#16255a'; g.lineWidth = 4; g.strokeRect(x - px * 0.95, y - px * 0.78, px * 0.7, px * 0.7); if (it.mode === 'broken') { g.strokeStyle = red; g.lineWidth = 7; g.beginPath(); g.moveTo(x - px * 1.05, y - px * 0.9); g.lineTo(x - px * 0.15, y + px * 0.05); g.moveTo(x - px * 0.15, y - px * 0.9); g.lineTo(x - px * 1.05, y + px * 0.05); g.stroke(); } else if (it.mode === 'remind') { g.strokeStyle = '#1a6a2a'; g.lineWidth = 6; g.beginPath(); g.moveTo(x - px * 0.9, y - px * 0.4); g.lineTo(x - px * 0.6, y - px * 0.1); g.lineTo(x - px * 0.1, y - px * 0.9); g.stroke(); } },
    tag: 'pen' },
  tv: { font: TYPE, bodyK: 0.05, hdrK: 0.19, cw: 0.9, rot: 0, color: '#e8f4e8', pad: 0.075, noShadowText: false,
    paint(g, x, y, w, h, W, f) { g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 50; g.shadowOffsetY = 18; g.fillStyle = '#2a2220'; g.beginPath(); g.roundRect(x - W * 0.04, y - W * 0.04, w + W * 0.08, h + W * 0.11, 26); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = '#3a302c'; g.beginPath(); g.roundRect(x - W * 0.025, y - W * 0.025, w + W * 0.05, h + W * 0.05, 20); g.fill();
      const gr = g.createRadialGradient(x + w / 2, y + h / 2, 10, x + w / 2, y + h / 2, w * 0.7); gr.addColorStop(0, '#16302a'); gr.addColorStop(1, '#050c0a'); g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, w, h, 22); g.fill();
      g.save(); g.beginPath(); g.roundRect(x, y, w, h, 22); g.clip(); g.fillStyle = 'rgba(0,0,0,0.28)'; for (let ly = y; ly < y + h; ly += 5) g.fillRect(x, ly, w, 2); g.fillStyle = 'rgba(255,255,255,0.05)'; const by = y + ((f * 3) % (h + 80)) - 40; g.fillRect(x, by, w, 40);
      for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.04 + rnd(i + f) * 0.1})`; g.fillRect(x + rnd(i * 3 + f * 0.7) * w, y + rnd(i * 5 + f) * h, 2 + rnd(i) * 10, 1); } g.restore();
      g.fillStyle = '#6a6058'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + w * (0.78 + i * 0.08), y + h + W * 0.052, 11, 0, 7); g.fill(); } },
    head(g, x, y, w, hh, it, W, f) { g.textAlign = 'left'; g.fillStyle = '#9fe8b0'; g.font = `bold ${Math.round(W * 0.034)}px ${TYPE}`; g.fillText(`CH 0${3 + (it.n % 3)}   ${it.title || 'LATE NIGHT BROADCAST'}`, x, y + hh * 0.22); if (Math.floor(f / 15) % 2) { g.fillStyle = red; g.beginPath(); g.arc(x + w - 20, y + hh * 0.2, 9, 0, 7); g.fill(); } g.fillStyle = '#e8f4e8'; g.font = `bold ${Math.round(W * 0.075)}px ${TYPE}`; g.fillText(`RULE ${it.n}`, x, y + hh * 0.9); },
    glow: true, tag: 'tv', emph: '#ffd36a' },
  worksheet: { font: HAND, bodyK: 0.052, hdrK: 0.25, cw: 0.84, rot: -0.012, color: '#33343e', pad: 0.07,
    paint(g, x, y, w, h, W) { g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 36; g.shadowOffsetY = 12; g.fillStyle = '#fdfdf8'; g.fillRect(x, y, w, h); g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(90,140,210,0.4)'; g.lineWidth = 2; for (let ly = y + W * 0.2; ly < y + h - 6; ly += W * 0.07) { g.beginPath(); g.moveTo(x, ly); g.lineTo(x + w, ly); g.stroke(); } g.strokeStyle = 'rgba(210,60,60,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + w * 0.09, y); g.lineTo(x + w * 0.09, y + h); g.stroke(); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + w * 0.035, y + h * (0.2 + i * 0.3), 9, 0, 7); g.fill(); } g.fillStyle = '#9aa0a8'; g.fillRect(x + 10, y + 12, 36, 6); g.fillRect(x + 10, y + 12, 6, 24); },
    head(g, x, y, w, hh, it, W) { g.textAlign = 'left'; g.fillStyle = '#4a4e58'; g.font = `${Math.round(W * 0.032)}px ${HAND}`; g.fillText(`Name: __________   Date: _____`, x + W * 0.04, y + hh * 0.2); g.font = `bold ${Math.round(W * 0.03)}px ${SANS}`; g.fillStyle = '#2a2e48'; g.fillText((it.title || 'CLASSROOM RULES').toUpperCase(), x + W * 0.04, y + hh * 0.46); g.fillStyle = '#33343e'; g.font = `bold ${Math.round(W * 0.07)}px ${HAND}`; g.fillText(`Rule ${it.n}.`, x + W * 0.04, y + hh * 0.92); },
    tag: 'teacher' },
  phone: { font: SANS, bodyK: 0.044, hdrK: 0.27, cw: 0.82, rot: 0, color: '#f2f2f4', pad: 0.06,
    paint(g, x, y, w, h, W) { g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 44; g.shadowOffsetY = 16; g.fillStyle = '#0c0c10'; g.beginPath(); g.roundRect(x - 18, y - 18, w + 36, h + 36, 54); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = '#16161c'; g.beginPath(); g.roundRect(x, y, w, h, 40); g.fill(); g.fillStyle = '#d8d8e0'; g.font = `bold ${Math.round(W * 0.028)}px ${SANS}`; g.textAlign = 'left'; g.fillText('3:12', x + 28, y + 44); g.textAlign = 'right'; g.fillText('LTE', x + w - 28, y + 44); },
    head(g, x, y, w, hh, it, W) { g.textAlign = 'center'; g.fillStyle = '#6a6a78'; g.beginPath(); g.arc(x + w / 2, y + hh * 0.42, W * 0.04, 0, 7); g.fill(); g.fillStyle = '#e8e8f0'; g.font = `bold ${Math.round(W * 0.036)}px ${SANS}`; g.fillText(it.title || 'Unknown Number', x + w / 2, y + hh * 0.86); },
    bubble: true, tag: 'phone', emph: '#ff9a8a' },
  sticky: { font: HAND, bodyK: 0.06, hdrK: 0.12, cw: 0.7, rot: -0.04, color: '#2a2a30', pad: 0.07,
    paint(g, x, y, w, h, W) { g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 30; g.shadowOffsetY = 12; const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, '#f4e67c'); gr.addColorStop(1, '#e8d65a'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.shadowColor = 'transparent'; g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x, y, w, 12); g.fillStyle = 'rgba(210,200,150,0.8)'; g.save(); g.translate(x + w / 2, y - 6); g.rotate(0.03); g.fillRect(-W * 0.07, -12, W * 0.14, 34); g.restore(); },
    head(g, x, y, w, hh, it, W) { g.textAlign = 'left'; g.fillStyle = '#6a5a20'; g.font = `bold ${Math.round(W * 0.04)}px ${HAND}`; g.fillText(`${it.title || 'REMEMBER'} #${it.n}`, x, y + hh * 0.8); },
    tag: 'marker' },
  handbook: { font: SERIF, bodyK: 0.044, hdrK: 0.2, cw: 0.84, rot: 0.008, color: '#1e1e22', pad: 0.07,
    paint(g, x, y, w, h, W) { g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 36; g.shadowOffsetY = 12; g.fillStyle = '#f6f4ec'; g.fillRect(x, y, w, h); g.shadowColor = 'transparent'; g.fillStyle = '#d8d4c4'; g.fillRect(x, y, w, 6); g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(x + w * 0.92, y, w * 0.08, h); },
    head(g, x, y, w, hh, it, W) { g.textAlign = 'left'; g.fillStyle = '#1e1e22'; g.font = `bold ${Math.round(W * 0.03)}px ${SANS}`; g.fillText((it.org || 'EMPLOYEE HANDBOOK').toUpperCase(), x, y + hh * 0.26); g.fillRect(x, y + hh * 0.36, w, 3); g.font = `bold ${Math.round(W * 0.052)}px ${SERIF}`; g.fillText(`Section ${it.n}.0`, x, y + hh * 0.82); g.textAlign = 'right'; g.font = `${Math.round(W * 0.028)}px ${SERIF}`; g.fillText(`Page ${it.n + 11}`, x + w, y + hh * 0.8); },
    tag: 'stamp' },
  terminal: { font: TYPE, bodyK: 0.046, hdrK: 0.12, cw: 0.86, rot: 0, color: '#6dff8e', pad: 0.07,
    paint(g, x, y, w, h, W, f) { g.shadowColor = 'rgba(40,255,120,0.35)'; g.shadowBlur = 36; g.fillStyle = '#020804'; g.fillRect(x, y, w, h); g.shadowColor = 'transparent'; g.strokeStyle = '#2a8a4a'; g.lineWidth = 4; g.strokeRect(x + 2, y + 2, w - 4, h - 4); g.fillStyle = 'rgba(40,255,120,0.06)'; for (let ly = y; ly < y + h; ly += 4) g.fillRect(x, ly, w, 2); },
    head(g, x, y, w, hh, it, W, f) { g.textAlign = 'left'; g.fillStyle = '#3ab868'; g.font = `${Math.round(W * 0.03)}px ${TYPE}`; g.fillText(`${(it.org || 'SECURITY TERMINAL 04').toUpperCase()}  ${new Date(0).getFullYear() > 0 ? '' : ''}  LOG ${it.n}/${it.total}`, x, y + hh * 0.3); g.fillStyle = '#6dff8e'; g.font = `bold ${Math.round(W * 0.06)}px ${TYPE}`; g.fillText(`> RULE ${it.n}${Math.floor(f / 12) % 2 ? '_' : ' '}`, x, y + hh * 0.9); },
    glow: true, tag: 'term', emph: '#ffe14a' },
};
export const SKIN_NAMES = Object.keys(SKINS);

// ---------- rule polish: emphasis words, typed reveal, paper wear, sheen ----------
// Negations and absolutes are what a rule is ABOUT: they get a colour + a hand-drawn underline automatically. Add more per rule with item.emph = ['door'].
const EMPH = new Set(['never', 'not', 'dont', "don't", 'no', 'nobody', 'none', 'nothing', 'always', 'must', 'only', 'stop', 'ever', 'without', 'cannot', "can't", 'everyone', 'anyone']);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
/** draw one wrapped line word by word. reveal(i) 0..1 per global word index (typed reveal); emphasised words get colour + wobbly underline. returns next word index */
function words(g, ln, x, y, o) {
  const sp = g.measureText(' ').width; let cx = x, i = o.i0;
  for (const wd of ln.split(' ')) {
    const w = g.measureText(wd).width, key = wd.toLowerCase().replace(/[^a-z']/g, ''), v = o.reveal(i);
    if (v > 0) {
      const em = EMPH.has(key) || (o.it.emph || []).some((e) => e.toLowerCase() === key);
      g.globalAlpha = v; g.fillStyle = em ? o.emph : o.col; g.fillText(wd, cx, y + (1 - v) * o.px * 0.22);
      if (em) { g.strokeStyle = o.emph; g.lineWidth = Math.max(3, o.px * 0.08); g.lineCap = 'round'; g.beginPath(); const uy = y + o.px * 0.13; g.moveTo(cx, uy); for (let k = 1; k <= 6; k++) g.lineTo(cx + (w * k) / 6 * clamp01(v * 1.4), uy + (k % 2 ? 1 : -1) * o.px * 0.025); g.stroke(); }
      g.globalAlpha = 1;
    }
    cx += w + sp; i++;
  }
  return i;
}
/** paper life under the text: fold crease + coffee ring (seeded by rule number so every card is different but stable) */
function paperUnder(g, x, y, w, h, n) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = 'rgba(0,0,0,0.055)'; g.fillRect(x, y + h * 0.5 - 1.5, w, 3); g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(x, y + h * 0.5 + 1.5, w, 2);
  const cx = x + w * (0.2 + 0.6 * rnd(n * 3.1)), cy = y + h * (0.55 + 0.35 * rnd(n * 5.7)), r = w * 0.065;
  g.strokeStyle = 'rgba(110,70,30,0.22)'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, r, 0.3, 5.6); g.stroke(); g.strokeStyle = 'rgba(110,70,30,0.12)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r * 0.92, 0.5, 5.2); g.stroke();
  g.restore();
}
/** over the text: print grain + darkened edges so a card reads as an object, not a flat rectangle */
function paperOver(g, x, y, w, h, n) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(60,50,30,${0.04 + 0.07 * rnd(i + n * 17)})`; g.fillRect(x + rnd(i * 2.3 + n) * w, y + rnd(i * 3.1 + n) * h, 1 + rnd(i) * 2, 1 + rnd(i * 1.7) * 2); }
  const gr = g.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.3, x + w / 2, y + h / 2, Math.max(w, h) * 0.75); gr.addColorStop(0, 'rgba(60,40,10,0)'); gr.addColorStop(1, 'rgba(60,40,10,0.24)'); g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.restore();
}
/** one diagonal highlight sweeping across a card that just landed (first 24 frames) */
function sheen(g, x, y, w, h, age) {
  if (age === undefined || age < 0 || age > 24) return; const t = age / 24, cx = x - w * 0.3 + w * 1.6 * t;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); const gr = g.createLinearGradient(cx - w * 0.14, y, cx + w * 0.14, y + h * 0.45);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${0.3 * (1 - t * 0.6)})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.restore();
}
function rule(g, it, W, H, f) {
  const a = back(it.a ?? 1), o = ease(it.o ?? 0); if (a <= 0.01 || o >= 1) return;
  const S = SKINS[window.UI_SKIN || it.skin || 'paper'] || SKINS.paper;
  const cw = W * S.cw, pad = W * (S.pad ?? 0.05), bodyPx = Math.round(W * S.bodyK * 1.07), bullet = !!S.bullet, ind = bullet ? bodyPx * 1.3 : 0, paperish = !S.glow && !S.bubble;
  const age = it.age;                                                   // frames since the card appeared (story.uiAt passes it); undefined = no animation
  g.save(); g.font = `bold ${bodyPx}px ${S.font}`;
  const lines = wrap(g, it.text, cw - pad * 2.2 - ind), oldLines = it.old ? wrap(g, it.old, cw - pad * 2.2 - ind) : [];
  const lh = bodyPx * 1.3, hdr = W * S.hdrK + (S.bubble ? W * 0.06 : 0), ch = hdr + pad * 0.6 + (lines.length + oldLines.length) * lh + pad * (S.bubble ? 2.2 : 1.1);
  const x = (W - cw) / 2, y = H * 0.085 - (1 - a) * (ch + H * 0.12) - o * (ch + H * 0.12), rot = S.rot + (it.mode === 'broken' ? 0.02 : 0) + (1 - a) * 0.08;
  const jit = it.mode === 'broken' && age !== undefined && age < 16 ? (rnd(f * 1.3) - 0.5) * 16 * (1 - age / 16) : 0;   // broken rules judder when they break
  g.translate(W / 2 + jit, y + ch / 2 + jit * 0.4); g.rotate(rot); g.translate(-W / 2, -(y + ch / 2));
  S.paint(g, x, y, cw, ch, W, f);
  if (paperish) paperUnder(g, x, y, cw, ch, it.n);
  const tx = x + pad, tw = cw - pad * 2;
  S.head(g, tx, y + (S.bubble ? W * 0.04 : pad * 0.35), tw, hdr - (S.bubble ? 0 : pad * 0.35), it, W, f);
  let ty = y + hdr + pad * 0.6 + bodyPx; g.textAlign = 'left'; g.font = `bold ${bodyPx}px ${S.font}`;
  let bx = tx, by = y + hdr - W * 0.01, bw = tw, bh = (lines.length + oldLines.length) * lh + pad * 0.9;
  if (S.bubble) { g.fillStyle = it.mode === 'broken' ? '#5a1a1a' : '#34343e'; g.beginPath(); g.roundRect(bx, by, bw, bh, 34); g.fill(); ty = by + pad * 0.5 + bodyPx; bx += pad * 0.55; }
  const col = it.mode === 'broken' ? (S.color === '#f2f2f4' || S.color === '#e8f4e8' || S.color === '#6dff8e' ? '#ff8a80' : '#4a4638') : S.color, emph = S.emph || red;
  // typed reveal: only brand-new / amended rules type on (a reminder was already read); words land one after another, ~0.8 s for a full rule
  const total = lines.join(' ').split(' ').length, step = Math.min(2.2, 24 / Math.max(1, total)), typed = age !== undefined && (it.mode === 'new' || it.mode === 'amend');
  const reveal = (i) => (typed ? clamp01((age - 5 - i * step) / 2.5) : 1);
  g.shadowOffsetX = 0; g.shadowOffsetY = 0;   // skins leave a card drop-shadow offset behind: clear it or every letter gets a ghost
  if (S.glow) { g.shadowColor = S.color; g.shadowBlur = 14; } else { g.shadowColor = 'rgba(0,0,0,0.22)'; g.shadowBlur = 1.5; }
  if (oldLines.length) { g.fillStyle = '#8a8676'; for (const ln of oldLines) { g.fillText(ln, bx + ind, ty); g.fillRect(bx + ind, ty - bodyPx * 0.3, g.measureText(ln).width, 5); ty += lh; } }
  let wi = 0;
  lines.forEach((ln, i) => {
    if (S.bullet && i === 0) S.bullet(g, bx + ind, ty, bodyPx, it);
    wi = words(g, ln, bx + ind, ty, { col, emph, px: bodyPx, it, i0: wi, reveal });
    if (it.mode === 'broken') { g.fillStyle = S.tag === 'term' || S.tag === 'phone' || S.tag === 'tv' ? '#ff5a4a' : red; g.fillRect(bx + ind - 6, ty - bodyPx * 0.32, g.measureText(ln).width + 12, 7); }
    ty += lh;
  });
  g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0;
  if (S.bubble) { g.fillStyle = '#7a7a8a'; g.font = `${Math.round(W * 0.026)}px ${SANS}`; g.textAlign = 'right'; g.fillText(it.mode === 'broken' ? 'Not Delivered ❗' : it.mode === 'remind' ? 'Read 3:12 AM' : 'Delivered', x + cw - pad, y + ch - pad * 0.45); }
  if (paperish) paperOver(g, x, y, cw, ch, it.n);
  if (it.mode === 'broken' && age !== undefined && age < 10) { g.fillStyle = `rgba(179,38,30,${0.2 * (1 - age / 10)})`; g.fillRect(x, y, cw, ch); }   // red flash on the break
  sheen(g, x, y, cw, ch, it.mode === 'new' ? age : undefined);
  mark(g, S, it, x, y, cw, ch, W, f); g.restore();
}
// how each skin marks NEW / BROKEN / AMENDED (red pen, teacher pen, stamp, tv overlay...)
function mark(g, S, it, x, y, w, h, W, f) {
  const tx = it.mode === 'new' ? 'NEW RULE' : it.mode === 'broken' ? 'BROKEN' : it.mode === 'amend' ? 'AMENDED' : null; if (!tx) return;
  const px = Math.round(W * 0.065);
  g.save();
  if (S.tag === 'stamp' || !S.tag) {
    g.translate(x + w * (it.mode === 'new' ? 0.0 : 0.62), y + h * (it.mode === 'new' ? -0.02 : 0.62)); g.rotate(it.mode === 'new' ? -0.05 : -0.18); g.font = `bold ${px}px ${SANS}`; const tw = g.measureText(tx).width + px * 0.9; g.textAlign = 'left';
    if (it.mode === 'new') { g.fillStyle = red; g.fillRect(0, -px * 1.1, tw, px * 1.25); g.fillStyle = '#f6efe0'; g.fillText(tx, px * 0.45, -px * 0.14); } else { g.strokeStyle = red; g.lineWidth = 9; g.strokeRect(0, -px * 1.1, tw, px * 1.3); g.fillStyle = red; g.fillText(tx, px * 0.45, -px * 0.1); }
  } else if (S.tag === 'pen' || S.tag === 'teacher' || S.tag === 'marker') {
    g.strokeStyle = red; g.fillStyle = red; g.lineWidth = 7; g.lineCap = 'round'; g.font = `bold ${Math.round(px * 0.8)}px ${HAND}`; g.textAlign = 'left';
    if (it.mode === 'new') { g.translate(x + w * 0.52, y + h * 0.1); g.rotate(-0.12); g.fillText(S.tag === 'teacher' ? 'new!!' : 'NEW', 0, 0); g.beginPath(); g.ellipse(g.measureText('NEW').width / 2, -px * 0.28, g.measureText('NEW').width * 0.7, px * 0.6, 0, 0, 7); g.stroke(); }
    else if (it.mode === 'broken') { g.translate(x + w * 0.1, y + h * 0.3); g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.8, h * 0.45); g.moveTo(w * 0.8, 0); g.lineTo(0, h * 0.45); g.stroke(); g.font = `bold ${Math.round(px * 1.1)}px ${HAND}`; g.translate(w * 0.12, h * 0.5); g.rotate(-0.1); g.fillText(S.tag === 'teacher' ? 'SEE ME' : 'NO NO NO', 0, 0); }
    else if (it.mode === 'amend') { g.translate(x + w * 0.4, y + h * 0.08); g.fillText('(changed)', 0, 0); }
  } else if (S.tag === 'tv' || S.tag === 'term') {
    g.textAlign = 'right'; g.font = `bold ${Math.round(px * 0.7)}px ${TYPE}`; g.fillStyle = it.mode === 'broken' ? '#ff5a4a' : S.tag === 'tv' ? '#e8f4e8' : '#6dff8e'; const lab = it.mode === 'broken' ? (S.tag === 'tv' ? 'SIGNAL LOST' : 'ERROR: RULE VIOLATED') : it.mode === 'new' ? (S.tag === 'tv' ? 'NEW \u25CF' : 'NEW ENTRY') : tx;
    g.fillText(lab, x + w - w * 0.05, y + h - h * 0.06);
    if (it.mode === 'broken') { g.fillStyle = 'rgba(255,60,40,0.14)'; g.fillRect(x, y, w, h); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + (rnd(i + f) - 0.2) * 40, y + rnd(i * 3 + f * 0.3) * h, w, 3 + rnd(i) * 6); } }
  } else if (S.tag === 'phone') {
    if (it.mode === 'new') { g.fillStyle = red; g.beginPath(); g.arc(x + w - 30, y + 28, 22, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `bold ${Math.round(px * 0.6)}px ${SANS}`; g.textAlign = 'center'; g.fillText('1', x + w - 30, y + 38); }
  }
  g.restore();
}
function counter(g, it, W, H) {
  const a = ease(it.a ?? 1); if (a <= 0.01) return;
  const n = it.total, s = W * 0.045, gap = s * 0.35, tw = n * s + (n - 1) * gap, x0 = W - tw - W * 0.06, y0 = H * 0.035;
  g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < n; i++) { const x = x0 + i * (s + gap); g.fillStyle = i < it.have ? '#ece5cd' : 'rgba(20,20,20,0.55)'; g.fillRect(x, y0, s, s * 1.3); g.strokeStyle = i < it.have ? '#1b1a18' : '#8a8470'; g.lineWidth = 3; g.strokeRect(x, y0, s, s * 1.3); g.fillStyle = i < it.have ? '#1b1a18' : '#8a8470'; g.font = `bold ${Math.round(s * 0.75)}px ${TYPE}`; g.fillText(i < it.have ? String(i + 1) : '?', x + s / 2, y0 + s * 0.68); }
  g.restore();
}
function sting(g, it, W, H) {
  const a = back(it.a ?? 1); if (a <= 0.01) return; const px = Math.round(W * 0.11);
  g.save(); g.translate(W / 2, H * (it.y ?? 0.5)); g.rotate(-0.05); g.scale(a, a); g.font = `bold ${px}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = px * 0.14; g.strokeStyle = '#000'; g.strokeText(it.text, 0, 0); g.fillStyle = it.col || red; g.fillText(it.text, 0, 0); g.restore();
}

// DreadRules (v0.14): the only overlay allowed in scene-only mode: security-cam / VHS / found-footage HUD ({type:'camhud', style:'security'|'vhs'|'found', cam:'CAM 02', fear}).
function camhud(g, it, W, H, f) {
  const px = Math.round(W * 0.034), fnt = '"DejaVu Sans Mono","Courier New",monospace', s = Math.floor(f / 30), tc = (n) => String(n).padStart(2, '0');
  g.save(); g.font = `bold ${px}px ${fnt}`; g.textBaseline = 'top'; g.fillStyle = it.style === 'vhs' ? '#f4f4f0' : '#9dffc0'; g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 6;
  const x = W * 0.06, y = H * 0.045; if (it.style === 'vhs') { g.fillText('PLAY \u25B6', x, y); g.textAlign = 'right'; g.fillText(`SP 3:${tc(Math.floor(s / 60) % 60)}:${tc(s % 60)}`, W * 0.94, y); }
  else { if (((f >> 4) & 1) || it.fear > 7) { g.fillStyle = '#ff3040'; g.beginPath(); g.arc(x + px * 0.4, y + px * 0.5, px * 0.38, 0, 7); g.fill(); g.fillStyle = '#9dffc0'; } g.fillText('REC  ' + (it.cam || 'CAM 01'), x + px * 1.2, y); g.textAlign = 'right'; g.fillText(`03:${tc(Math.floor(s / 60) % 60)}:${tc(s % 60)}:${tc(f % 30)}`, W * 0.94, y); }
  g.restore();
}
