// DREADRULES ENGINE (v0.14), pure data + math, no DOM, no three.js: runs in Node (tools/dreadrules.mjs) and in the browser (dread.js).
//   input -> generateRules -> buildBeats -> applyEditBudget -> buildSoundCues -> validate -> plan   (plan.json)
//   compile(plan, fps) -> frame timeline (shots, rule reveals, fear keys, scares, blacks) that dreadstory.js turns into the kit's story hooks.
// SCENE-ONLY by default: the scene is the main character. Rules appear ON objects inside the world (TV, clipboard, chalkboard, monitor, printer,
// mirror, intercom, door note), the room gets worse after every rule, the rule object keeps its damage, the final rule is corrupted.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (f, a, b) => clamp((f - a) / ((b - a) || 1));
export const rr = (i, s = 1) => { const x = Math.sin((i + 1) * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };

export const SCENE_ONLY_AI_RULES = [
  'Every rule must appear on a physical or digital object inside the scene.',
  'The scene must remain scary even with no visible character.',
  'Spacious scenes must include negative space, deep perspective, and at least one background threat zone.',
  'Each new rule must visibly change the environment.',
  'The main rule object must decay over time if reused (damage only ever goes up).',
  'Closeups must focus on object detail: cracks, dust, fingerprints, screen burn, ink smear, static, reflections, dents, scratches, or flickering pixels.',
  'The camera must react to fear through slow push-ins, handheld drift, sudden cuts, locked security angles, or impossible viewpoint changes.',
  'Jumpscares must come from the environment: a screen flash, door slam, light snap, shadow teleport, or object impact.',
  'The threat is hinted (reflection, silhouette, background movement, audio, object behaviour) before any direct reveal, and never shown walking.',
  'The final rule must be corrupted, rewritten, incomplete, interrupted, or delivered by the environment itself.',
  'No floating overlay text unless the style is VHS, analog tape, or security footage.',
  'Do not depend on a person reacting. The room, camera, and sound must carry the fear.',
];

// fear 1..10: what the room does (DreadRules scene behaviour) + audio + editing
export const FEAR = [
  null,
  { room: 'Normal room tone, stable lights', audio: 'low room tone', edit: 'slow intro, long cuts' },
  { room: 'Small flicker, low hum', audio: 'quiet hum', edit: 'longer cuts' },
  { room: 'Rule object turns on by itself, small object moved', audio: 'distant knock', edit: 'slow push-in' },
  { room: 'Background area darkens, a shadow shape in the dark', audio: 'whisper under the hum', edit: 'cutaway insert' },
  { room: 'Rule object cracks or smears, glitches', audio: 'static burst', edit: 'sudden black frame' },
  { room: 'A door opens or a figure is visible far away', audio: 'reversed breathing', edit: 'faster cuts' },
  { room: 'Camera angle changes impossibly', audio: 'bass drop', edit: 'micro-jumpscare' },
  { room: 'Object shows the viewer POV, things break', audio: 'audio distortion', edit: 'glitch cuts' },
  { room: 'The room responds to the rule; threat interrupts it', audio: 'silence, then impact', edit: 'hard jumpscare' },
  { room: 'Final rule corrupts the scene', audio: 'screaming static', edit: 'smash cut ending' },
];

/** SceneDecayState for a fear level 1..10 (fractional ok). Every field only grows with fear. */
export function decayState(fear, style = 'static') {
  const t = clamp((fear - 1) / 9), e = t * t * (3 - 2 * t);
  return {
    fear, darkness: lerp(0, 0.62, e), flickerRate: lerp(0.02, 0.55, t), cameraShake: lerp(0.0, 1, Math.pow(t, 1.4)), objectDamage: clamp(Math.pow(t, 0.9) * 1.05),
    staticAmount: lerp(0.08, 0.85, t), shadowDistance: lerp(1, 0.18, Math.pow(t, 1.1)), audioDistortion: lerp(0, 1, Math.pow(t, 1.6)), impossibleGeometry: fear >= 7 ? lerp(0.25, 1, (fear - 7) / 3) : 0, style,
  };
}

// ------------------------------------------------------------------ rule templates (kind = object that shows it)
const T = (text, obj, env, cam, audio, edit) => ({ text, obj, env, cam, audio, edit });
export const TEMPLATES = {
  school: { set: 'school', main: 'tv', mediums: ['tv', 'chalkboard', 'intercom', 'clipboard'], place: 'empty school hallway', rules: [
    T('If the TV turns on by itself, do not change the channel.', 'tv', 'The hallway lights buzz but stay on.', 'wide', 'electrical buzz', 'slow push-in'),
    T('If the hallway on the screen is brighter than the real one, step away.', 'tv', 'The TV shows the same hallway from a slightly wrong angle.', 'medium', 'low hum, faint whispering', 'cut to half a second of black'),
    T('If the lockers open on the screen, do not look at the real lockers.', 'tv', 'One locker in the real hallway clicks open.', 'medium', 'metal click', 'cutaway to the locker'),
    T('If the screen shows someone behind the camera, keep the camera still.', 'tv', 'A crack spreads across the glass.', 'closeup', 'static burst', 'hold, then glitch cut'),
    T('If the bell rings once, turn off every light you can see.', 'intercom', 'The ceiling lights shut off from far to near.', 'wide', 'school bell, then silence', 'black frame'),
    T('If the TV shows the hallway empty, it is lying.', 'tv', 'A shadow appears at the far end of the real hallway.', 'wide', 'reversed breathing', 'background teleport'),
    T('If the screen goes black, count the reflections before they move.', 'tv', 'Three reflections appear in the glass where there should be one.', 'closeup', 'bass drop', 'micro-jumpscare'),
    T('RULE 8: DO NOT READ RULE', 'tv', 'The TV breaks, but the rule keeps typing across the glass.', 'closeup', 'screaming static', 'smash cut'),
  ] },
  doctor: { set: 'clinic', main: 'clipboard', mediums: ['clipboard', 'tv', 'monitor'], place: "doctor's office after closing", rules: [
    T('If the clipboard has your name on it, do not sit down.', 'clipboard', 'The waiting room lights hum a half-tone lower.', 'medium', 'fluorescent hum', 'slow push-in'),
    T('If the waiting room TV shows a surgery room, leave before the doctor speaks.', 'tv', 'The TV turns itself on, volume off.', 'wide', 'distant knock', 'cut to the TV glass'),
    T('If you hear your heartbeat from the hallway, hold your breath.', 'monitor', 'The monitor line starts to follow a heartbeat that is not in the room.', 'medium', 'slow heartbeat', 'cutaway insert'),
    T('Do not look into Exam Room 3 unless the light is off.', 'clipboard', 'The exam room door is open a hand-width. The light is on.', 'wide', 'whisper under the hum', 'black frame'),
    T('If the doctor enters without footsteps, pretend to be asleep.', 'clipboard', 'Frosted glass: a tall shape stands behind it, not moving.', 'closeup', 'reversed breathing', 'background teleport'),
    T('If the monitor flatlines while you are standing, run.', 'monitor', 'The monitor flatlines. The tone does not stop.', 'closeup', 'long tone', 'glitch cut'),
    T('If the prescription says "stay", tear it in half.', 'clipboard', 'Ink on the page rewrites itself, wet.', 'closeup', 'bass drop', 'micro-jumpscare'),
    T('If your reflection is wearing a hospital gown, it is too late.', 'clipboard', 'The rule smears across the page, unfinished.', 'closeup', 'screaming static', 'smash cut'),
  ] },
  office: { set: 'office', main: 'monitor', mediums: ['monitor', 'printer', 'clipboard'], place: 'corporate office at night', rules: [
    T('If the printer starts by itself, do not read the first page.', 'printer', 'The printer wakes. A page slides out face down.', 'medium', 'printer whirr', 'slow push-in'),
    T('If the elevator opens on your floor but nobody exits, do not get in.', 'monitor', 'The elevator chime sounds. Nobody is there.', 'wide', 'distant chime', 'long hold'),
    T('If your computer camera turns on, cover your face.', 'monitor', 'The monitor light flickers on; the camera icon blinks.', 'medium', 'low hum', 'cutaway insert'),
    T('If a coworker messages you after midnight, ask them what day it is.', 'monitor', 'A message appears from a colleague who left at five.', 'closeup', 'keyboard clicks, nobody typing', 'black frame'),
    T('If every desk chair turns toward you, crawl under your desk.', 'monitor', 'Every chair has turned. None of them squeaked.', 'wide', 'chair rollers', 'background teleport'),
    T('If the exit sign points the wrong way, follow the humming instead.', 'monitor', 'The exit sign flickers and points into the dark.', 'wide', 'rising hum', 'glitch cut'),
    T('If your reflection keeps typing after you stop, close your eyes.', 'monitor', 'The glass wall shows the room one second late.', 'closeup', 'bass drop', 'micro-jumpscare'),
    T('If HR calls your name, do not answer.', 'monitor', 'The monitor types your name by itself.', 'closeup', 'screaming static', 'smash cut'),
  ] },
  motel: { set: 'motel', main: 'tv', mediums: ['tv', 'doornote', 'mirror'], place: 'motel room, 3 AM', rules: [
    T('If the TV turns on by itself, leave it on.', 'tv', 'The room goes quiet except the TV.', 'medium', 'tv hum', 'slow push-in'),
    T('If the TV shows the room you are in, do not wave.', 'tv', 'The TV shows the room from the ceiling corner.', 'wide', 'faint whispering', 'cut to half a second of black'),
    T('If someone knocks twice, do not answer. Knocks come in threes.', 'doornote', 'The door note curls. The chain rattles.', 'medium', 'two knocks', 'cutaway to the door'),
    T('If the bathroom mirror is fogged, do not wipe it.', 'mirror', 'Fog on the mirror. Something is already written there.', 'closeup', 'dripping tap', 'black frame'),
    T('If the TV channel changes, count the faces on it.', 'tv', 'A crack runs across the glass. One more face every channel.', 'closeup', 'static burst', 'glitch cut'),
    T('If the phone rings, it is already in the room.', 'tv', 'The room phone rings once, then the TV answers.', 'wide', 'phone ring, cut dead', 'background teleport'),
    T('If the lights go out, do not look at the TV.', 'tv', 'The ceiling light dies. The TV is the only light.', 'closeup', 'bass drop', 'micro-jumpscare'),
    T('RULE 8: YOU WATCHED TOO LONG', 'tv', 'The glass breaks outward. The rule keeps typing.', 'closeup', 'screaming static', 'smash cut'),
  ] },
  hospital: { set: 'clinic', main: 'monitor', mediums: ['monitor', 'clipboard', 'intercom'], place: 'hospital night shift', rules: [
    T('If the monitor shows a name that is not the patient, do not read it aloud.', 'monitor', 'The name on the monitor changes by one letter.', 'medium', 'steady beep', 'slow push-in'),
    T('If the intercom calls a code that does not exist, stay where you are.', 'intercom', 'The ward lights dip once.', 'wide', 'intercom crackle', 'long hold'),
    T('If the heartbeat speeds up while the room is empty, hold still.', 'monitor', 'The line climbs. The bed is empty.', 'closeup', 'fast heartbeat', 'cutaway insert'),
    T('If a bed is rolling toward you, it is already too late to move it.', 'clipboard', 'Wheels squeal far away, getting no closer.', 'wide', 'distant wheels', 'black frame'),
    T('If the chart says "discharged", do not open the door.', 'clipboard', 'Ink on the chart bleeds into the next line.', 'closeup', 'static burst', 'glitch cut'),
    T('If the monitor flatlines, the voice that follows is not the patient.', 'monitor', 'The tone holds. Something speaks inside it.', 'closeup', 'long tone, whisper', 'background teleport'),
  ] },
  daycare: { set: 'custom', theme: 'nursery', main: 'clipboard', mediums: ['clipboard', 'doornote', 'intercom'], place: 'daycare after hours', rules: [
    T('If a toy sings by itself, do not sing along.', 'clipboard', 'A music box starts somewhere in the room.', 'medium', 'music box', 'slow push-in'),
    T('If the cubby labels have changed, do not read them out.', 'clipboard', 'One cubby label has your name.', 'medium', 'faint humming', 'cutaway insert'),
    T('If the nap mats are full, do not count them.', 'doornote', 'The mats are lined up. Each has a small shape on it.', 'wide', 'many slow breaths', 'black frame'),
    T('If the crayon drawing has a new person in it, do not look for the door.', 'clipboard', 'The drawing on the wall has one more figure.', 'closeup', 'crayon scratching', 'glitch cut'),
    T('If the intercom says "all children present", say nothing.', 'intercom', 'The speaker grille vibrates.', 'closeup', 'static, child laughter', 'micro-jumpscare'),
    T('RULE 6: THEY ARE ALL PRESENT', 'clipboard', 'The page smears. The writing is a child\'s.', 'closeup', 'screaming static', 'smash cut'),
  ] },
  mall: { set: 'custom', theme: 'lobby', main: 'monitor', mediums: ['monitor', 'intercom', 'clipboard'], place: 'mall after closing', rules: [
    T('If the directory lights up, do not touch the screen.', 'monitor', 'The directory wakes: YOU ARE HERE, in the wrong place.', 'medium', 'electric hum', 'slow push-in'),
    T('If a shutter rattles, do not go toward it.', 'intercom', 'One shutter shivers far down the concourse.', 'wide', 'metal rattle', 'long hold'),
    T('If the mannequins have moved, do not count how many.', 'monitor', 'The security monitor shows the shop window one pose later.', 'closeup', 'faint footsteps', 'cutaway insert'),
    T('If the escalator is running, it is waiting for you.', 'intercom', 'Every light dies except the escalator.', 'wide', 'machine whirr', 'black frame'),
    T('If the security camera shows you from behind, do not turn around.', 'monitor', 'The feed shows the room from just behind the camera.', 'closeup', 'bass drop', 'glitch cut'),
    T('RULE 6: DO NOT LOOK AT THE CAMERA', 'monitor', 'The feed breaks. Something looks back.', 'closeup', 'screaming static', 'smash cut'),
  ] },
  custom: { set: 'custom', theme: 'house', main: 'clipboard', mediums: ['clipboard', 'tv', 'doornote'], place: 'empty house at night', rules: [
    T('If the lights flicker twice, keep walking. If three times, hide.', 'clipboard', 'The lights hum, then dip once.', 'wide', 'low hum', 'slow push-in'),
    T('If the phone rings once, do not answer it.', 'clipboard', 'A phone somewhere rings once.', 'medium', 'phone ring, cut dead', 'cutaway insert'),
    T('If a door is open that was closed, close it slowly.', 'doornote', 'A door at the far end is open a hand-width.', 'wide', 'distant knock', 'black frame'),
    T('If something is written on the wall, do not read it twice.', 'clipboard', 'The ink on the page smears into a new line.', 'closeup', 'static burst', 'glitch cut'),
    T('If the TV is on, it is not showing this room.', 'tv', 'The TV shows the hallway from impossible angle.', 'closeup', 'reversed breathing', 'micro-jumpscare'),
    T('RULE 6: DO NOT READ RUL', 'clipboard', 'The page tears. Writing continues across the wall.', 'closeup', 'screaming static', 'smash cut'),
  ] },
};
export const SETTINGS = Object.keys(TEMPLATES);
const ALIAS = { doctors_office: 'doctor', doctor_office: 'doctor', clinic: 'doctor', hospital: 'hospital', daycare: 'daycare', mall: 'mall', office: 'office', motel: 'motel', school: 'school', custom: 'custom' };
export const MEDIA = ['tv', 'clipboard', 'chalkboard', 'monitor', 'printer', 'mirror', 'intercom', 'doornote'];

export const PRESETS = {
  'haunted-school-tv': { title: 'Rules for the School TV', setting: 'school', durationSeconds: 60, ruleCount: 8, scareIntensity: 8, sceneScale: 'spacious', mainRuleObject: 'tv', ruleMediums: ['tv'], jumpscareFrequency: 'low', decayStyle: 'cracks', cameraMode: 'cinematic' },
  'doctor-clipboard': { title: 'Rules for the Waiting Room', setting: 'doctor', durationSeconds: 60, ruleCount: 8, scareIntensity: 7, sceneScale: 'spacious', mainRuleObject: 'clipboard', ruleMediums: ['clipboard', 'tv', 'monitor'], jumpscareFrequency: 'low', decayStyle: 'rot', cameraMode: 'cinematic' },
  'office-night': { title: 'Night Shift Rules', setting: 'office', durationSeconds: 60, ruleCount: 8, scareIntensity: 7, sceneScale: 'spacious', mainRuleObject: 'monitor', ruleMediums: ['monitor', 'printer'], jumpscareFrequency: 'medium', decayStyle: 'glitch', cameraMode: 'security_cam' },
  'motel-tv': { title: 'Do Not Watch the TV After 3:00 AM', setting: 'motel', durationSeconds: 45, ruleCount: 7, scareIntensity: 8, sceneScale: 'normal', mainRuleObject: 'tv', ruleMediums: ['tv', 'mirror', 'doornote'], jumpscareFrequency: 'low', decayStyle: 'static', cameraMode: 'vhs' },
  'ten-second': { title: 'Rules for the School TV (10s)', setting: 'school', durationSeconds: 10, ruleCount: 3, scareIntensity: 9, sceneScale: 'spacious', mainRuleObject: 'tv', ruleMediums: ['tv'], jumpscareFrequency: 'low', decayStyle: 'cracks', cameraMode: 'cinematic' },
};
const DEFAULTS = { title: 'Rules', setting: 'school', durationSeconds: 60, ruleCount: 8, scareIntensity: 8, sceneScale: 'spacious', jumpscareFrequency: 'low', decayStyle: 'cracks', cameraMode: 'cinematic', fps: 30, sceneOnly: true, seed: 1 };
const BUDGET = { none: 0, low: 2, medium: 3, high: 4 };
const words = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;

/** 1. rules: pick from the setting's template, scale scare levels to scareIntensity, last rule corrupted, every rule gets an object */
export function generateRules(inp) {
  if (Array.isArray(inp.rules) && inp.rules.length) return fromGiven(inp);   // YOUR rules (from the rules-horror-writer skill or anywhere): used as written
  const tpl = TEMPLATES[ALIAS[inp.setting] || inp.setting] || TEMPLATES.custom, n = clamp(Math.round(inp.ruleCount), 1, tpl.rules.length), mediums = (inp.ruleMediums && inp.ruleMediums.length ? inp.ruleMediums : tpl.mediums).filter((m) => MEDIA.includes(m));
  const main = inp.mainRuleObject && MEDIA.includes(inp.mainRuleObject) ? inp.mainRuleObject : tpl.main, hi = clamp(inp.scareIntensity, 1, 10);
  // keep the template's first rules and ALWAYS end on its corrupted last rule (the final rule is never a normal one)
  const pick = Array.from({ length: n }, (_, i) => (i === n - 1 && n > 1 ? tpl.rules.length - 1 : i));
  let prev = 1;
  return pick.map((ti, i) => {
    const r = tpl.rules[ti], t = n === 1 ? 1 : i / (n - 1), base = Math.round(lerp(2, hi, Math.pow(t, 0.9))), scare = Math.max(prev, clamp(i === n - 1 ? 10 : base, 1, 10)); prev = scare;
    const kind = mediums.includes(r.obj) ? r.obj : (i === 0 ? main : mediums[i % mediums.length] || main);
    const last = i === n - 1, text = r.text.replace(/^RULE \d+:/, `RULE ${i + 1}:`);
    return { number: i + 1, text, displayObject: kind, kind, location: tpl.place, scareLevel: scare, environmentChange: r.env, cameraStyle: r.cam, audioCue: r.audio, editTip: r.edit, corrupt: last ? 1 : (i >= n - 2 && n > 3 ? 0.25 : 0), glitchWord: i === 1 || i === Math.floor(n / 2) ? glitchFor(text) : null, final: last };
  });
}
/** "DO NOT LOOK AWAY" -> briefly "LOOK AT ME" for 2 frames: a swap word pair for the rule glitch */
function glitchFor(text) { const w = text.replace(/[.,"]/g, '').split(/\s+/); const i = w.findIndex((x) => /^(not|never|nobody|nothing|stay|still|alone|answer|look|turn|read|count)$/i.test(x)); return i >= 0 ? [i, ['LOOK AT ME', 'BEHIND YOU', 'TOO LATE', 'STAY', 'IT HEARD'][i % 5]] : [Math.floor(w.length / 2), 'BEHIND YOU']; }


/** rules supplied by the user's own story skill: strings or {text, kind?, environmentChange?, audioCue?, cameraStyle?, editTip?}. Only the engine fields are filled in. */
function fromGiven(inp) {
  const tpl = TEMPLATES[ALIAS[inp.setting] || inp.setting] || TEMPLATES.custom, list = inp.rules, n = list.length, hi = clamp(inp.scareIntensity, 1, 10), mediums = (inp.ruleMediums && inp.ruleMediums.length ? inp.ruleMediums : [inp.mainRuleObject || tpl.main]).filter((m) => MEDIA.includes(m)), main = inp.mainRuleObject && MEDIA.includes(inp.mainRuleObject) ? inp.mainRuleObject : tpl.main;
  const ENV = ['The lights hum a half-tone lower.', 'The object flickers; the far end gets darker.', 'Something small has moved.', 'A crack runs across the glass.', 'A door clicks open somewhere.', 'A shadow stands at the far end.', 'The room answers the rule.', 'The object breaks, but the rule keeps appearing.'], CAM = ['wide', 'medium', 'medium', 'closeup', 'wide', 'closeup', 'wide', 'closeup'];
  let prev = 1; return list.map((it, i) => {
    const o = typeof it === 'string' ? { text: it } : it, last = i === n - 1, t = n === 1 ? 1 : i / (n - 1), scare = Math.max(prev, last ? 10 : o.scareLevel ?? Math.round(lerp(2, hi, Math.pow(t, 0.9)))); prev = scare;
    const kind = MEDIA.includes(o.kind) ? o.kind : (mediums[i % mediums.length] || main);
    return { number: i + 1, text: String(o.text).trim(), displayObject: kind, kind, location: tpl.place, scareLevel: scare, environmentChange: o.environmentChange || ENV[Math.min(i, ENV.length - 1)] + (i >= ENV.length ? ' ' + i : ''), cameraStyle: o.cameraStyle || CAM[i % CAM.length], audioCue: o.audioCue || (last ? 'screaming static' : 'low hum'), editTip: o.editTip || (last ? 'smash cut' : 'slow push-in'), corrupt: last ? 1 : 0, glitchWord: i === 1 ? glitchFor(String(o.text)) : null, final: last };
  });
}

/** a rule's text with a fraction of letters eaten by block glyphs (deterministic: same seed -> same holes, so damage never "heals") */
export function corruptText(text, amt, seed = 1) {
  if (amt <= 0) return text; const keep = clamp(1 - amt);
  return text.split('').map((c, i) => (c === ' ' || /[.,:]/.test(c)) ? c : (rr(i, seed) > keep + (i > text.length * 0.55 ? 0.0 : 0.25) ? (rr(i, seed + 9) > 0.7 ? '▓' : '█') : c)).join('');
}

const SHOT_CYCLE = { wide: 'wide', medium: 'mid', closeup: 'insert', handheld: 'mid', static: 'wide' };
/** 2. beats: intro, fake-out, per rule a reveal beat (+ an escalation beat between rules when the video is long enough), final smash */
export function buildBeats(inp, rules) {
  const D = inp.durationSeconds, n = rules.length, spacious = ['spacious', 'huge'].includes(inp.sceneScale), beats = [];
  const short = D <= 15, tpl = TEMPLATES[ALIAS[inp.setting] || inp.setting] || TEMPLATES.custom;
  let t = 0; const push = (id, len, o) => { beats.push({ id, start: t, end: t + len, ...o }); t += len; };
  const intro = short ? D * 0.16 : clamp(D * 0.14, 4, 12), fake = short ? 0.3 : 0.4, fin = short ? D * 0.2 : clamp(D * 0.12, 3, 9);
  const body = D - intro - fake - fin, per = body / n;
  push('intro', intro, { settingArea: tpl.place, shotType: 'wide', sceneDescription: `Empty ${tpl.place}: long perspective, deep shadows, one practical light, a ${rules[0].kind} in frame. Nothing happens.`, ruleObjectState: 'dormant', environmentChange: 'none, the room is quiet', cameraInstruction: 'slow creeping push-in from a wide establishing angle', lightingInstruction: 'stable practical lights, cold colour, dark far end', soundInstruction: 'low room tone', editingInstruction: 'slow intro, hold the empty frame', fear: 1, threatHint: spacious ? 'a pitch-black far end (the threat zone)' : 'a dark corner' });
  push('intro_jumpscare', fake, { settingArea: tpl.place, shotType: 'closeup', sceneDescription: `The ${rules[0].kind} flashes: a stretched face with black eyes for 4 frames.`, ruleObjectState: 'flash', environmentChange: 'none, it never happened', cameraInstruction: 'hard cut to the object glass', lightingInstruction: 'white flash then black', soundInstruction: 'sharp static hit, then silence', editingInstruction: '4-frame face flash after the intro, then silence. Do not explain it.', fear: 5, jumpscare: 'face_flash' });
  rules.forEach((r, i) => {
    const long = per > 9 && !short && i < n - 1, revealLen = long ? per * 0.62 : per, restLen = long ? per - revealLen : 0, st = r.final ? 'closeup' : (SHOT_CYCLE[r.cameraStyle] || 'mid');
    push(`rule_${r.number}`, revealLen, { settingArea: tpl.place, rule: r, shotType: st, sceneDescription: `Rule ${r.number} appears on the ${r.kind}. ${r.environmentChange}`, ruleObjectState: r.final ? 'corrupted' : (r.scareLevel >= 5 ? 'damaged' : 'normal'), environmentChange: r.environmentChange, cameraInstruction: st === 'closeup' ? 'push to the object: glass, dust, ink, cracks' : st === 'wide' ? 'wide, negative space, object small and off-centre' : 'medium shot with the rule object readable', lightingInstruction: FEAR[clamp(r.scareLevel, 1, 10)].room, soundInstruction: r.audioCue, editingInstruction: r.editTip, fear: r.scareLevel, threatHint: r.scareLevel >= 4 ? 'dark shape deeper in the space' : undefined });
    if (restLen > 0) push(`hall_${r.number}`, restLen, { settingArea: tpl.place, shotType: 'wide', sceneDescription: `Wide of the empty space. The room reacts to rule ${r.number}.`, ruleObjectState: 'damaged', environmentChange: r.environmentChange, cameraInstruction: 'locked wide, then a slow drift toward the dark end', lightingInstruction: FEAR[clamp(r.scareLevel, 1, 10)].room, soundInstruction: 'hum drops, one far sound', editingInstruction: 'long hold, no cut', fear: r.scareLevel, threatHint: r.scareLevel >= 4 ? 'threat stands in the dark zone, closer than the last cut' : 'dark far end' });
  });
  push('final', fin, { settingArea: tpl.place, shotType: 'closeup', sceneDescription: 'The final rule corrupts the object. The room answers it.', ruleObjectState: 'broken', environmentChange: 'the rule object breaks; the rule keeps typing', cameraInstruction: 'impossible angle, then a hard push to the glass', lightingInstruction: 'object-only light, everything else dead', soundInstruction: 'silence, then screaming static', editingInstruction: 'final rule glitches mid-word, smash cut to black', fear: 10, threatHint: 'the threat fills the glass for 0.3s', jumpscare: 'smash_cut' });
  const s = D / (beats[beats.length - 1].end || D); beats.forEach((b) => { b.start = +(b.start * s).toFixed(3); b.end = +(b.end * s).toFixed(3); });
  return beats;
}

/** 3. edit director: jumpscare budget (none 0, low 2, medium 3, high 4); intro fake-out first, final smash last, "teleport" mid, never two in a row */
export function applyEditBudget(inp, beats) {
  let budget = BUDGET[inp.jumpscareFrequency] ?? 2; const out = beats.map((b) => ({ ...b })), intro = out.find((b) => b.id === 'intro_jumpscare'), fin = out[out.length - 1];
  if (budget === 0) { intro.jumpscare = 'fake_out'; intro.editingInstruction = 'Fake-out: the object clicks on, nothing appears. Hold silence 1s.'; fin.jumpscare = 'fade'; fin.editingInstruction = 'Final rule glitches mid-word. Slow fade to black. No face.'; }
  else { budget -= 2; } // intro + final always take their slots
  let last = -9; const mid = Math.floor(out.length / 2);
  for (let i = mid; i < out.length - 1 && budget > 0; i++) { const b = out[i]; if (!b.rule && b.id !== 'intro') continue; if (i - last < 2 || b.jumpscare || b.fear < 5) continue; b.jumpscare = 'teleport'; b.editingInstruction += ' Background teleport: between cuts the threat is 40% closer. Never show it walking.'; last = i; budget--; }
  return out;
}

/** 4. sound director: bed gets quieter as fear rises (silence is scarier), silence before every scare, a sting on it */
export function buildSoundCues(beats) {
  const cues = [];
  for (const b of beats) {
    const s = b.fear ?? 1; cues.push({ time: b.start, cue: 'fluorescent room hum', layer: 'bed', gainDb: -18 - s });
    if (s >= 4) cues.push({ time: b.start + 0.5, cue: 'distant whisper', layer: 'texture', gainDb: -24 + s }); if (s >= 6) cues.push({ time: b.start + 0.2, cue: 'slow heartbeat', layer: 'texture', gainDb: -20 + s });
    if (b.soundInstruction) cues.push({ time: b.start + 0.1, cue: b.soundInstruction, layer: 'texture', gainDb: -14 });
    if (b.jumpscare && b.jumpscare !== 'fade' && b.jumpscare !== 'fake_out') { cues.push({ time: Math.max(0, b.start - 0.6), cue: 'cut all audio', layer: 'silence', gainDb: -90 }); cues.push({ time: b.start, cue: 'distorted static impact', layer: 'sting', gainDb: -2 }); }
    if (/glitch/i.test(b.editingInstruction || '')) cues.push({ time: b.start, cue: 'short digital tear', layer: 'sting', gainDb: -8 });
  }
  return cues.sort((a, b) => a.time - b.time);
}

/** 5. validation = the developer checklist */
export function validate(plan) {
  const err = [], warn = [], R = plan.rules, B = plan.beats, ok = (c, m) => { if (!c) err.push(m); }, soft = (c, m) => { if (!c) warn.push(m); };
  ok(R.every((r) => r.displayObject && MEDIA.includes(r.kind)), 'Rule visibility: every rule needs an in-world display object');
  ok(R.every((r, i) => i === 0 || r.scareLevel >= R[i - 1].scareLevel), 'Escalation: scare level must never go down');
  ok(R.every((r, i) => i === 0 || (r.environmentChange && r.environmentChange !== R[i - 1].environmentChange)), 'Escalation: every rule must change the room differently');
  ok(R[R.length - 1].corrupt >= 1 && R[R.length - 1].scareLevel === 10, 'Final rule must be corrupted at scare level 10');
  ok(plan.mode !== 'scene_only' || !plan.overlayText || ['vhs', 'security_cam', 'found_footage'].includes(plan.cameraMode), 'No floating overlay text unless VHS / security / found footage');
  if (plan.jumpscareFrequency !== 'none') { const j = B.filter((b) => b.jumpscare && !['fade', 'fake_out'].includes(b.jumpscare)); ok(j.length >= 1, 'Editing: at least one environmental jumpscare'); ok(B.find((b) => b.id === 'intro_jumpscare'), 'Editing: needs a jumpscare after the intro'); soft(j.length <= BUDGET[plan.jumpscareFrequency] + 1, 'Too many jumpscares for the budget'); }
  for (let i = 1; i < B.length; i++) soft(!(B[i].jumpscare && B[i - 1].jumpscare && B[i].id !== 'final'), `Two scares in a row at ${B[i].id}`);
  if (['spacious', 'huge'].includes(plan.sceneScale)) ok(B.some((b) => b.shotType === 'wide' && b.threatHint), 'Spacious scenes need a wide shot with negative space and a background threat zone');
  ok(B.some((b) => b.shotType === 'closeup'), 'Object closeups needed (cracks, dust, static, ink)');
  R.forEach((r) => soft(words(r.text) <= 14, `Rule ${r.number} is ${words(r.text)} words: the on-object text may be hard to read (aim for 14 or less)`));
  const cues = plan.soundCues; B.filter((b) => b.jumpscare && !['fade', 'fake_out'].includes(b.jumpscare)).forEach((b) => ok(cues.some((c) => c.layer === 'sting' && Math.abs(c.time - b.start) < 0.05), `Sound: scare at ${b.id} has no sting`));
  const dur = B.reduce((s, b) => s + (b.end - b.start), 0); soft(Math.abs(dur - plan.durationSeconds) < 0.1, 'Beats do not add up to the duration');
  // each rule must stay on its object long enough to be read: 2 s + 0.2 s per word (kit rule: 60 frames + 6 per word)
  B.filter((b) => b.rule).forEach((b) => soft(b.end - b.start >= 2 + 0.2 * words(b.rule.text) - (plan.durationSeconds <= 15 ? 1.3 : 0.01), `Rule ${b.rule.number} is on screen ${(b.end - b.start).toFixed(1)}s: too short to read`));
  return { ok: err.length === 0, errors: err, warnings: warn, checked: 11 };
}

/** the whole engine */
export function runDreadRules(input = {}) {
  const inp = { ...DEFAULTS, ...(PRESETS[input.preset] || {}), ...input }; inp.durationSeconds = clamp(inp.durationSeconds, 6, 600);
  const key = ALIAS[inp.setting] || inp.setting, tpl = TEMPLATES[key] || TEMPLATES.custom;
  const rules = generateRules(inp), beats = applyEditBudget(inp, buildBeats(inp, rules)), soundCues = buildSoundCues(beats);
  const plan = { title: inp.title, mode: inp.sceneOnly ? 'scene_only' : 'scene_with_characters', setting: inp.setting, set: tpl.set, theme: tpl.theme || null, place: tpl.place, ruleObject: rules[0].kind, ruleObjects: [...new Set(rules.map((r) => r.kind))],
    sceneScale: inp.sceneScale, scareIntensity: inp.scareIntensity, jumpscareFrequency: inp.jumpscareFrequency, decayStyle: inp.decayStyle, cameraMode: inp.cameraMode, durationSeconds: inp.durationSeconds, fps: inp.fps, N: Math.round(inp.durationSeconds * inp.fps), seed: inp.seed,
    overlayText: ['vhs', 'security_cam', 'found_footage'].includes(inp.cameraMode), logline: `${rules.length} rules appear on objects inside the ${tpl.place}, and the room changes after each one.`, rules, beats, soundCues, aiRules: SCENE_ONLY_AI_RULES };
  plan.validation = validate(plan); return plan;
}

/** frame timeline for the renderer. Rule i is "on the object" from its reveal beat until the next rule replaces it. */
export function compile(plan) {
  const fps = plan.fps || 30, N = plan.N || Math.round(plan.durationSeconds * fps), fr = (s) => Math.min(N, Math.round(s * fps));
  const shots = plan.beats.map((b, i) => ({ name: `${b.id}`, a: i === 0 ? 0 : fr(b.start), b: i === plan.beats.length - 1 ? N : fr(b.end), tier: b.shotType === 'wide' ? 'wide' : b.shotType === 'closeup' ? 'insert' : 'mid', type: b.shotType, fear: b.fear, id: b.id, ruleN: b.rule ? b.rule.number : 0, jumpscare: b.jumpscare || null, threat: !!b.threatHint, rule: b.rule || null }));
  for (let i = 1; i < shots.length; i++) shots[i].a = shots[i - 1].b; shots.forEach((s) => { if (s.b <= s.a) s.b = s.a + 1; });
  const rules = plan.rules.map((r, i) => { const rs = shots.find((s) => s.ruleN === r.number), a = rs ? rs.a : 0, nxt = plan.rules[i + 1] ? shots.find((s) => s.ruleN === plan.rules[i + 1].number) : null, b = nxt ? nxt.a : N; return { ...r, at: a, until: b, typeFrames: Math.min(36, Math.round(words(r.text) * 3 + 6)) }; });
  const fearKeys = shots.filter((s) => s.id !== 'intro_jumpscare').map((s) => [s.a, s.fear]);
  const scares = shots.filter((s) => s.jumpscare && !['fade', 'fake_out'].includes(s.jumpscare)).map((s) => ({ at: s.a, type: s.jumpscare, id: s.id }));
  const blacks = []; shots.forEach((s) => { if (s.jumpscare === 'smash_cut') blacks.push([Math.max(s.a - 6, 0), s.a]); if (s.jumpscare === 'face_flash') blacks.push([s.b, Math.min(N, s.b + 4)]); });
  return { N, fps, shots, rules, fearKeys, scares, blacks };
}
/** fear at frame f, stepped up at each beat and eased between keys; never decreases except after the intro (monotonic = R8) */
export function fearAt(tl, f) { let best = 1, k = tl.fearKeys; for (let i = 0; i < k.length; i++) { if (k[i][0] <= f) best = Math.max(best, k[i][1]); } const nx = k.find((q) => q[0] > f); return nx ? lerp(best, Math.max(best, nx[1]), seg(f, nx[0] - 18, nx[0])) : best; }
