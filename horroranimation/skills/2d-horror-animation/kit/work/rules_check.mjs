// node tools/rules_check.mjs [webdir]   static lint for STRICT-RULES.md. Exit 1 on FAIL.
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
const dir = process.argv[2] || 'web'; const rd = (f) => { try { return fs.readFileSync(path.join(dir, f), 'utf8'); } catch { return ''; } };
const story = rd('story.js'), world = rd('world.js'), eng = rd('engine.js'), ui = rd('ui.js'); let fails = 0, warns = 0;
const F = (r, m) => { fails++; console.log(`FAIL [${r}] ${m}`); }, Wn = (r, m) => { warns++; console.log(`warn [${r}] ${m}`); };
if (!story) { console.log('cannot read', path.join(dir, 'story.js')); process.exit(2); }
// 5: every shot has a tier
const shots = [...story.matchAll(/\{\s*name:\s*'[^']+'[^}]*\}/g)].map((m) => m[0]); if (shots.length) { for (const s of shots) if (!/tier:/.test(s)) F(5, `shot without tier: ${s.slice(0, 60)}`); }
else Wn(5, 'could not find SHOTS entries to check tiers');
// 6: RULE_SKIN
const skin = story.match(/RULE_SKIN\s*=\s*'(\w+)'/); if (!skin) F(6, 'RULE_SKIN not set'); else if (!['clipboard', 'tv', 'sticky', 'worksheet', 'phone', 'handbook', 'terminal', 'paper'].includes(skin[1])) F(6, `unknown skin ${skin[1]}`);
// 11: age on rule items
for (const l of story.split('\n')) if (/type:\s*'rule'/.test(l) && !/age:/.test(l)) F(11, 'rule item without age: ' + l.trim().slice(0, 70));
// 18: dust on
for (const m of eng.matchAll(/(\w+):\s*\{[^}]*?\bdust:\s*([\d.]+)/g)) { const n = +m[2]; if (n < 0.4 && !/^(day)$/.test(m[1])) Wn(18, `preset ${m[1]} has dust ${n} (<0.5)`); }
// 15: lights
const nl = (world.match(/\b(ceilingLight|lamp)\s*\(/g) || []).length; if (nl > 9) Wn(15, `${nl} light builders; max 8 point lights + 1 spot`);
// 21/23: actors that move should have heading; sprites must have heading
if (/(spriteActor|beastActor)\(/.test(story) && !/heading:/.test(story)) F(21, 'spriteActor used without heading');
if (/\bsit:\s*true/.test(story) && /armR:\s*'(up|reach|wave)'|armL:\s*'(up|reach|wave)'/.test(story)) Wn(25, 'check: seated person with raised-arm pose (grep sit:true near up/reach/wave)');
if (/\bchair\(|\bsofa\(|\bbench\(/.test(world) === false && /\bsit:\s*true/.test(story)) Wn(24, 'sit:true but no chair/sofa/bench in world.js');
// 16: bare boxes
const boxes = (world.match(/\bbox\(/g) || []).length, models = (world.match(/\bmodel\(|rbox\(|lathe\(|extrude\(/g) || []).length; if (boxes > 12 && models < 2) Wn(16, `${boxes} bare box() calls and almost no model()/rbox(): build props with model.js`);
// 7: text size in ui
for (const m of ui.matchAll(/(\d+)px\s+['"]?[A-Za-z]/g)) if (+m[1] < 44 && +m[1] > 10 && /font\s*=/.test(ui.slice(Math.max(0, m.index - 40), m.index + 5))) { Wn(7, `font ${m[1]}px < 44 in ui.js`); break; }
// sprites: all 5 angles
const sp = rd('sprites.js'); for (const m of sp.matchAll(/defineSprite\('(\w+)'/g)) if (!/ang/.test(sp.slice(m.index, m.index + 3000))) F(22, `sprite ${m[1]} ignores the angle argument`);
// 39-41: ROOM SIZES (STRICT-RULES G, references/ROOM-LAYOUT.md). Every room needs a kind; a room under its kind's minimum FAILS unless the kind is small by nature
// or carries a real story reason:  small: '<why the story needs it tight>'  (in the call, or in a  // small: ...  comment on a const room rect).
let RS = null; try { RS = await import(pathToFileURL(path.resolve(dir, 'roomsize.js')).href); } catch { Wn(39, `roomsize.js not found in ${dir}: room sizes were NOT checked`); }
if (RS && world) {
  const lineOf = (i) => world.slice(0, i).split('\n').length, num = (t, k) => { const m = t.match(new RegExp('\\b' + k + ':\\s*(-?\\d+(?:\\.\\d+)?)')); return m ? +m[1] : null; };
  const rectOf = (t) => { const r = { x0: num(t, 'x0'), x1: num(t, 'x1'), z0: num(t, 'z0'), z1: num(t, 'z1') }; return Object.values(r).every((v) => v !== null) ? r : null; };
  const smallOf = (t) => { const m = t.match(/\bsmall:\s*(['"`])(.*?)\1/) || t.match(/\/\/\s*small:\s*(.+)$/m); return m ? (m[2] ?? m[1]).trim() : null; };
  const judge = (where, kind, b, small) => {
    if (!kind) { Wn(40, `${where}: cannot tell what kind of room this is. Add "// kind: bedroom" (see SIZES in web/roomsize.js).`); return; }
    const a = RS.assessRoom(kind, b, { small, name: where });
    for (const i of a.issues) { if (i.level === 'fail') F(39, i.msg); else Wn(40, i.msg); }
    if (!a.issues.length && small && !RS.SIZES[RS.resolveKind(kind)]?.small && a.short >= a.ideal[0] * 0.9) Wn(41, `${where}: small: '...' given but the room is a normal size, drop it`);
  };
  const rects = {};
  for (const m of world.matchAll(/(?:export\s+)?const\s+(\w+)\s*=\s*\{([^{}]*)\}[^\n]*/g)) {
    const b = rectOf(m[2]); if (!b) continue; const line = m[0], km = line.match(/\/\/\s*kind:\s*([a-z]+(?: [a-z]+)?)/i); if (km) km[1] = km[1].replace(/\s+small$/i, '');
    rects[m[1]] = { b, kind: km ? km[1].trim() : RS.resolveKind(m[1]), small: smallOf(line) };
    if (/^[A-Z0-9_]+$/.test(m[1]) || km) judge(`${m[1]} (line ${lineOf(m.index)})`, rects[m[1]].kind, b, rects[m[1]].small);
  }
  for (const m of world.matchAll(/(?:const\s+(\w+)\s*=\s*)(\w+)\s*;/g)) if (rects[m[2]] && !rects[m[1]]) rects[m[1]] = rects[m[2]];   // const L = LOBBY;
  const callArgs = (src, i) => { let d = 0, q = null; for (let k = i; k < src.length; k++) { const c = src[k]; if (q) { if (c === '\\') k++; else if (c === q) q = null; continue; } if (c === "'" || c === '"' || c === '`') q = c; else if (c === '(') d++; else if (c === ')') { d--; if (!d) return src.slice(i + 1, k); } } return src.slice(i + 1); };
  const code = world.replace(/\/\/[^\n]*/g, (c) => ' '.repeat(c.length));   // calls are looked for outside comments
  for (const m of code.matchAll(/\b(D\.room|themedRoom|K\.themedRoom|dressRoom|K\.dressRoom)\s*\(/g)) {
    const args = callArgs(code, m.index + m[0].length - 1), fn = m[1].replace(/^[KD]\./, ''), at = `${m[1]}() line ${lineOf(m.index)}`;
    const kind = (args.match(/\bkind:\s*['"`]([^'"`]+)['"`]/) || [])[1], theme = (args.match(/\btheme:\s*['"`]([^'"`]+)['"`]/) || [])[1];
    if (fn === 'room' && !kind) { F(39, `${at}: no kind: 'bedroom' (etc). A room without a kind skips the size check. See web/roomsize.js SIZES.`); continue; }
    if (fn !== 'room' && !kind && !theme && !/\btheme\b/.test(args)) { F(39, `${at}: neither theme nor kind: the room cannot be size-checked.`); continue; }
    let b = rectOf(args); if (!b) { const sp = args.match(/\.\.\.(\w+)/); if (sp && rects[sp[1]]) b = rects[sp[1]].b; }
    if (b) judge(at, kind || theme, b, smallOf(args) || (args.match(/\.\.\.(\w+)/) && rects[args.match(/\.\.\.(\w+)/)[1]]?.small) || null);
  }
}
console.log(`\nrules_check: ${fails} FAIL, ${warns} warn`); process.exit(fails ? 1 : 0);
