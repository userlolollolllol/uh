// Editing tricks as pure helpers: call them from story.js (camAt / postAt / timeMap). Frames are 30 fps.
// They stack: every rule reveal can get a thump (shake + punch-in + 2 flash frames + chroma kick) in a few lines.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const decay = (f, at, dur) => (f < at || f >= at + dur ? 0 : (1 - (f - at) / dur) ** 1.6);

/** camera shake events [{at, amp (metres), dur (frames), roll (deg)}]: decaying, alternating, includes a small roll. Mutates and returns the camera. */
export function shake(c, f, events) {
  for (const e of events) { const k = decay(f, e.at, e.dur); if (!k) continue; const s = ((f - e.at) % 2 ? -1 : 1) * k * (e.amp ?? 0.04);
    c.pos[1] += s; c.pos[0] += s * 0.6; c.look[1] += s * 0.7; c.look[0] -= s * 0.4; c.roll = (c.roll || 0) + s * (e.roll ?? 30); }
  return c;
}
/** zoom punch: the lens snaps in by `fov` degrees (negative = tighter) then eases back. events [{at, dur, fov}] */
export function punch(c, f, events) { for (const e of events) { const k = decay(f, e.at, e.dur); if (k) c.fov += (e.fov ?? -3) * k; } return c; }
/** brightness flash events [{at, dur, v}] -> 0..1 for post.flash */
export function flash(f, events) { let m = 0; for (const e of events) if (f >= e.at && f < e.at + (e.dur ?? 2)) m = Math.max(m, (e.v ?? 0.3) * (1 - (f - e.at) / (e.dur ?? 2) * 0.5)); return m; }
/** hard black frames: [[from, to)] -> exposure multiplier (0 inside). The classic smash-cut: black, silence, then the hit. */
export function black(f, ranges) { for (const [a, b] of ranges) if (f >= a && f < b) return 0; return 1; }
/** horizontal glitch tear strength 0..1 inside ranges [{at, dur, amt}] */
export function tear(f, events) { let m = 0; for (const e of events) { const k = decay(f, e.at, e.dur); if (k) m = Math.max(m, (e.amt ?? 0.06) * (k > 0.2 ? 1 : k * 5)); } return m; }
/** chromatic aberration kick events [{at, dur, amt}] */
export function aber(f, events, base = 0.0012) { let m = base; for (const e of events) m += (e.amt ?? 0.005) * decay(f, e.at, e.dur); return m; }
/** story-clock remap for freeze-frames and rewinds. rules: [{type:'freeze', at, dur}] holds frame `at` for dur frames;
 *  [{type:'slow', at, dur, speed:0.35}] slow motion (picture only: 0.35 = a third speed, keep to ~20 frames);
 *  [{type:'rewind', at, dur, speed:2}] plays backwards from `at` for dur frames (the picture only; audio/narration are untouched, so keep it short) */
export function timeMap(f, rules) {
  for (const r of rules) { if (f < r.at || f >= r.at + r.dur) continue; if (r.type === 'freeze') return r.at; if (r.type === 'slow') return Math.round(r.at + (f - r.at) * (r.speed ?? 0.35)); if (r.type === 'rewind') return Math.max(0, Math.round(r.at - (f - r.at) * (r.speed ?? 2))); }
  return f;
}
/** the standard "a rule just appeared" hit, bundled: shake + punch + flash + chroma. Spread the returned parts into camAt/postAt. */
export function ruleThump(ats, o = {}) {
  return { shake: ats.map((at) => ({ at, amp: o.amp ?? 0.035, dur: o.dur ?? 7, roll: o.roll ?? 1.6 })), punch: ats.map((at) => ({ at, dur: 10, fov: o.fov ?? -3 })),
    flash: ats.map((at) => ({ at, dur: 2, v: o.flash ?? 0.2 })), aber: ats.map((at) => ({ at, dur: 6, amt: o.aber ?? 0.004 })) };
}

// =====================================================================  v2 helpers: motion, rhythm, safety
const hash = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** always-on handheld breathing: slow drift + faint roll so no frame is ever dead still. amp in metres (0.004-0.01). Call it FIRST in camAt, before shakes. */
export function handheld(c, f, amp = 0.006, seed = 1) {
  const a = Math.sin(f * 0.047 + seed) + 0.5 * Math.sin(f * 0.113 + seed * 2.3), b = Math.sin(f * 0.039 + seed * 1.7) + 0.5 * Math.sin(f * 0.097 + 4);
  c.pos[0] += a * amp; c.pos[1] += b * amp * 0.7; c.look[0] += a * amp * 0.8; c.look[1] += b * amp * 0.6; c.roll = (c.roll || 0) + Math.sin(f * 0.031 + seed) * amp * 40;
  return c;
}
/** sentence starts (frames) from word timings [{w, s, e}] (words.json): the word after one that ends in . ? ! or a pause > gap seconds */
export function sentenceStarts(words, fps = 30, gap = 0.45) {
  const out = [Math.round((words[0]?.s ?? 0) * fps)];
  for (let i = 1; i < words.length; i++) if (/[.?!]["')]?$/.test(words[i - 1].w) || words[i].s - words[i - 1].e > gap) out.push(Math.round(words[i].s * fps));
  return out;
}
/** jump-cut energy without new shots: at every sentence start the framing changes a little (tighter / looser, nudged), like an editor cutting between two takes.
 *  breaks = sentenceStarts(...). amt 0.05 = +-5 % field of view. Skip it on insert shots and during rule cards. */
export function reframe(c, f, breaks, amt = 0.05) {
  let k = -1; for (let i = 0; i < breaks.length && breaks[i] <= f; i++) k = i; if (k < 0) return c;
  const r = hash(k * 3.3), side = k % 2 ? 1 : -1; c.fov *= 1 + side * amt * (0.6 + 0.8 * r);
  c.pos[0] += (hash(k * 7.7) - 0.5) * 0.05; c.look[0] += (hash(k * 9.1) - 0.5) * 0.06; return c;
}
/** zoom punches on key words. words = [{w, s, e}], keys = ['bell', 'never', ...] (case-insensitive, punctuation ignored) -> events for punch() */
export function wordPunches(words, keys, { fps = 30, fov = -2, dur = 8 } = {}) {
  const set = new Set(keys.map((k) => k.toLowerCase())); const out = [];
  for (const w of words) if (set.has(w.w.toLowerCase().replace(/[^a-z']/g, ''))) out.push({ at: Math.round(w.s * fps), dur, fov });
  return out;
}
/** dolly zoom (vertigo): the lens widens/tightens while the camera moves to keep the subject the same size. events [{at, dur, fov}] (fov change in degrees at the peak). Use on the moment of realisation. */
export function vertigo(c, f, events) {
  for (const e of events) { const k = decay(f, e.at, e.dur); if (!k) continue; const f0 = c.fov, f1 = f0 + e.fov * k, r = Math.tan((f0 * Math.PI) / 360) / Math.tan((f1 * Math.PI) / 360);
    for (let i = 0; i < 3; i++) c.pos[i] = c.look[i] + (c.pos[i] - c.look[i]) * r; c.fov = f1; }
  return c;
}
/** heartbeat pulse 0..1 (double thump per beat) between frames from..to at bpm: feed it into post.vig, expo or a tiny punch so the picture beats with the sound */
export function pulse(f, bpm, from = 0, to = Infinity, fps = 30) {
  if (f < from || f >= to) return 0; const p = (((f - from) / fps) * bpm / 60) % 1;
  return Math.max(Math.exp(-((p - 0.05) ** 2) / 0.0012), 0.6 * Math.exp(-((p - 0.22) ** 2) / 0.002));
}
/** photosensitivity: drops flash events so no more than `max` start within any rolling second. Run your flash events through it. */
export function limitFlashes(events, max = 3, fps = 30) {
  const kept = []; for (const e of [...events].sort((a, b) => a.at - b.at)) if (kept.filter((k) => e.at - k.at < fps && e.at >= k.at).length < max) kept.push(e); return kept;
}
/** edit lint: returns human-readable warnings. pass {N, fps, flashes:[{at}], shakes:[{at,amp}], scares:[frames], blacks:[[a,b]]} */
export function audit({ N, fps = 30, flashes = [], shakes = [], scares = [], blacks = [] }) {
  const w = [], fl = [...flashes].sort((a, b) => a.at - b.at);
  for (let i = 0; i < fl.length; i++) if (fl.filter((k) => k.at >= fl[i].at && k.at < fl[i].at + fps).length > 3) { w.push(`more than 3 flashes inside one second at frame ${fl[i].at}: photosensitivity risk (use limitFlashes)`); break; }
  for (const s of shakes) if ((s.amp ?? 0.04) > 0.08) w.push(`shake at ${s.at} is ${s.amp} m: over 0.08 m reads as a bug, not a hit`);
  const sc = [...scares].sort((a, b) => a - b); for (let i = 1; i < sc.length; i++) if ((sc[i] - sc[i - 1]) / fps < 8) w.push(`scares at ${sc[i - 1]} and ${sc[i]} are under 8 s apart: the second one will not land`);
  if (sc.length && sc[0] / fps > 6) w.push(`first scare at ${(sc[0] / fps).toFixed(1)} s: put a cold-open scare within 5 s`);
  if (!sc.length) w.push('no scares listed'); if (sc.length && !blacks.some(([a, b]) => sc.some((s) => s >= b && s - b <= 12))) w.push('no smash-cut to black within 12 frames before a scare');
  return w;
}
