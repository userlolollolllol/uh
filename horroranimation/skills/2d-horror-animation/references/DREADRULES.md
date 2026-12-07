# DreadRules scene-only mode (v0.14)

The scene is the main character. No person has to be on screen. Fear comes from rules written ON objects, a room that gets worse after every rule, a camera that stops being stable, sound, silence and editing.

Use it when the user asks for "DreadRules", "scene-only", "empty room", "rules on a TV / clipboard / chalkboard / monitor", "no characters", or a rules video where the room itself is the threat. For people-in-rooms stories use the normal Night Desk flow.

## One-minute flow
1. Rules come from the user's own story skill (or the user). Put them one per line in `rules.txt`. The LAST rule is corrupted automatically (`RULE 6: DO NOT READ RUL`). If they have no rules, `--preset` or `--setting` falls back to the built-in templates.
2. `python <plugin>/tools/new_project.py dread <project> [--preset haunted-school-tv]`, then `npm install` in the project.
3. `node tools/dreadrules.mjs --setting school --rules rules.txt --duration 30 --object tv --scare 8 --project .`
   Writes `work/plan.json` (the full plan: rules, beats, fear per beat, sound cues, validation) and `web/plan.js` (what the renderer reads). Fix every `ERROR` it prints; read the `warn` lines (a rule on screen for under 2 s is too short to read).
4. Look first: `STORY=dread SWIFTSHADER=1 node render.mjs stills/a "20,100,200"` (the default story in a dread project already is dread). Then `node render.mjs frames "0-<N-1>"`.
5. `python tools/dread_audio.py work/plan.json audio/mix.wav`, then ffmpeg as in the normal skill (no voice needed). In `STORY=dread` mode `uiAt` is empty unless the camera mode is `security_cam`, `vhs` or `found_footage` (then a REC / PLAY HUD is drawn).

`node tools/dreadrules.mjs --help` lists every option. Presets: `haunted-school-tv`, `doctor-clipboard`, `office-night`, `motel-tv`, `ten-second`.

## What the engine does (`web/dreadcore.js`, pure JS, also runs in Node)
- **Rules -> beats.** intro (wide, empty, a dark far end), a 4-frame fake-out jumpscare, one reveal beat per rule (+ a wide "the room reacts" beat when the video is long), a final beat. Scare level per rule never goes down.
- **Fear 1..10 -> `decayState`:** darkness, flicker rate, camera shake, object damage, static, shadow distance, audio distortion, impossible geometry. Everything only grows.
- **Edit director:** jumpscare budget (none 0, low 2, medium 3, high 4): intro fake-out first, final smash last, "background teleport" mid, never two in a row. **Sound director:** bed quieter as fear rises, 0.6 s of silence before each scare, a sting on it.
- **Validator** = the developer checklist (rule on an in-world object, escalation, different room change per rule, final rule corrupted, closeups, spacious wide shot with a threat zone, a jumpscare after the intro, a sting for every scare, no overlay text unless VHS/security).
- The 12 `SCENE_ONLY_AI_RULES` are in `dreadcore.js` and in every plan.

## The 3D side
- **Rule objects** (`web/dread.js` + `web/dreadpaint.js`): `tv`, `clipboard`, `chalkboard`, `monitor`, `printer`, `mirror`, `intercom`, `doornote`. Real housings (bracket, knobs, clip, tray, grille) with a canvas face that types the rule on, shows static, scan lines, cracks, ink smears, a stain, scratches, a face behind the glass, reflections when the screen is off, a 2-frame word glitch, and block-corrupted text. **Damage is persistent:** every crack and smear comes from `(seed, index)`, so damage at 50% is exactly the first half of the damage at 100%. Proof sheet: `node work/dread_paint.mjs stills/dp.png tv,clipboard 0,0.5,1`.
- **Sets** (`web/dreadset.js`): `school` (spacious 3.2 x 21.6 m hallway, 40 lockers that click open as fear rises, doors that drift ajar, six ceiling tubes that die far -> near, a pitch-black far end) and generic `clinic`, `office`, `motel`, `custom` rooms (themed room + a dark far corner). Each set lists camera anchors per object (mid + close push-ins), wides, a far shot, a security-cam angle, an impossible angle (rolled 180) and the threat path (far -> near, placed per shot, never walking).
- **Story** (`web/dreadstory.js`): turns the plan into every engine hook. Thump on every rule reveal, flash/shake/tear on scares, black frames, objects powered by fear, object-only light in the final beat, camera drift that grows with fear, handheld / security / VHS modes.

## Add or change things
- New object: add a painter in `dreadpaint.js` (`P.<kind>` + `SIZES`) and a housing branch in `dread.js` `ruleObject`, list the kind in `MEDIA` (`dreadcore.js`), check it with `work/dread_paint.mjs`.
- New set: add an entry to `DATA` in `dreadset.js` (bounds, lights far -> near, `objects` with `mid`/`close` anchors, `cams`, `threat`) and a builder in `BUILDERS`. Use `D.room({kind})` / `K.themedRoom` so the room-size gate runs. Wall objects stand off the wall by their bracket depth (inner wall faces are at the room's `x0/x1` +- 0.08).
- Rule text is never edited by hand in the renderer: change `rules.txt`, re-run `dreadrules.mjs`.

## Known limits (be honest with the user)
- `scene_audit.mjs` is built for people-in-rooms sets; run it, but judge dread sets by looking at stills. `rules_check` passes.
- The `school` set is the fully dressed one; `clinic/office/motel/custom` are themed rooms with a dark far corner: dress them further with `dress.js` / `props.js` if a shot looks thin.
- Characters are not used in this mode (the optional threat is the flat silhouette from the example).
