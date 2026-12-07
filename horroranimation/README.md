# 2D Horror Animation (Claude plugin)

Flat 2D characters in richly detailed, moodily lit 3D scenes, plus a rules-horror story writer.

Say things like: "make a 2D horror animation: rules for a night-shift motel", "turn this creepypasta script into a video", "give me horror video ideas".

What you get: finished MP4 (30 fps, 9:16 or 16:9), music + SFX, burned captions, two thumbnails, post text.

What is different from the other 2D styles:
- **Detail gate**: `tools/scene_audit.mjs` renders every shot without characters and fails any shot with too few objects, too little variety, flat bare surfaces, no visible lights or too much black. The AI must dress the set until every shot passes.
- **Room-size gate** (`web/roomsize.js`, `references/ROOM-LAYOUT.md`): every room has a kind and a minimum size, so the AI builds normal-sized rooms. Tiny rooms are only allowed when the kind is meant to be small (closet, bathroom, lift, cell) or the story gives a real reason. `K.planFloor` lays rooms out along a corridor with matching doors, `work/floor.mjs` draws the plan, and `rules_check` fails undersized rooms.
- **Universal monster prompt (v0.16)**: the full Universal High-Detail Monster Prompt is in `references/UNIVERSAL-MONSTER-PROMPT.md` (verbatim, every prompt and add-on) and drives the skill: monster design rules, hybrid 2D/3D scene rule, toon-shaded 3D (`web/toonhorror.js`), full-2D room mode, negative prompt. The default `monster` is now the Warden.
- **Any monster (v0.12)**: `web/beast.js` + `web/bestiary.js` draw any creature from a spec (tentacle monsters, orcs, lizardfolk, deep-ones, spiders, serpents, blobs, wraiths, 33 presets), from every angle, with writhing tentacles. Preview: `node work/beasts.mjs kraken,orc out.png`.
- **Hair (v0.10)**: 40 hairstyles in `web/hair.js` (bobs, curls, afro, ponytails, buns, pigtails, braids built from chunky plait links, cornrows, dreads, balding, veil...), accessories (`hairAcc`), streaks (`hairStreak`). Preview: `node work/hair.mjs out.png`.
- **Monsters (v0.11)**: `web/creature.js` is a detail layer for any monster outfit (`frame:'mo'` or `creature:true|{...}`): mottled bruised skin, sunken sockets and cheeks, branching veins, cracked skin and weeping sores, black tear streaks, stitched scars, slit nostrils, wet red-rimmed void eyes, an irregular fanged mouth with gums, saliva and drool, corded neck, torn clothes (ribs through the shirt, ragged cuffs and hems, stains), knuckled veiny hands with hooked glossy claws, torn knees, dirty veiny feet. New ready-made monster `stag` (antlers, extra eyes, open ribcage). Monsters switch to the detailed draw from further away. Preview: `node work/views.mjs monster,stag stills/m.png`.
- **Close-up detail**: when the camera is near a character the card is redrawn at 2x with extra detail (lashes, iris lines, brow hairs, nails, stitching, strands), and set surfaces gain fine grain and scratches.
- **Set-dressing library** (`dress.js`, `props.js`, `props2.js`, `paint.js`, `paint2.js`): rooms, doors, windows, 70+ furniture/props, 48 painted surface textures, 36 decals, light pools, beams, and auto-grime so sets come out lived-in.
- **3D model creator** (`model.js` + `references/MODELING.md`): rounded boxes, lathe, extrude, tubes, tapered limbs, cloth, organic blobs and a data-driven `model({...})` spec so the AI builds real objects (not box stacks), plus a gallery viewer (`work/gallery.mjs`) to check them.
- **Practical lighting rig**: flickerable lights, characters tinted by nearby light, dust, fog, grain, bloom.
- **Rule cards** (new / reminder / broken / amended), live 3D rule card prop, silhouette threat, horror sound library.
- Bundled `rules-horror-writer` skill for the story: short-form **survival guide** (second person, "if this ever happens to you", Part 1 / Part 2) and long-form **handbook** formats, rules that arrive on in-world mediums, a punctuation-checked script, `audit.py`, narration/caption export. `tools/rules_extract.py` turns its script into `rules.txt` + each rule's medium for the rule cards.

Setup: the first run installs Node, Python, ffmpeg and Playwright Chromium (the `animation-setup` skill does it). Rendering uses the GPU; set `SWIFTSHADER=1` for the slow CPU fallback.


### v0.13
All monsters upgraded: rim outline, skin detail layer (veins, scars, sores, bruising), knobbly joints, jointed fingers and claws, hinged saw-toothed jaws on wolf/croc heads. New skull-headed stalkers (`jawman`, `stagwalker`, `gatorman`), `hands:'strands'`, `garb:'frayed'`, shoulder `trophy` heads. See references/MONSTERS.md.

### v0.13.1
Scarier: every monster gets a `dread` layer (darker skin, grime, blood smears and drips, spatter; bloody multi-strand drool on gape heads). `dread:0` off, `dread:2` extra grim.


### v0.14: DreadRules scene-only mode
Merged the DreadRules engine and 3D into the plugin. `tools/dreadrules.mjs` + `web/dreadcore.js`: plan engine (rules you supply or built-in templates, fear 1-10 escalation, scene decay state, jumpscare budget, sound cues, 11-point validator). `web/dread.js` + `web/dreadpaint.js`: eight in-world rule objects (tv, clipboard, chalkboard, monitor, printer, mirror, intercom, door note) whose damage persists. `web/dreadset.js`: spacious school hallway (lockers that open, lights that die far to near) plus clinic, office, motel and custom rooms. `web/dreadstory.js`: plan -> every engine hook (security-cam / VHS / handheld camera modes, thump on every reveal, face flash, smash cut). `tools/dread_audio.py`: plan -> sound mix without a voice. `new_project.py dread <dir> --preset ...`. Use `STORY=dread` (or `?story=dread`) to render it from the normal kit. Details: `skills/2d-horror-animation/references/DREADRULES.md`.


### v0.15: writer skill merged in
Upgraded the bundled `rules-horror-writer` to the new version: Survival-guide format (`references/survival-guide.md`), setting-native rule display (`references/rule-display.md`), a prose and punctuation standard (`references/prose-style.md`), a much stricter `audit.py` (punctuation, announced-count mode, rule ranges) and `make_narration.py` (voice text + timed captions). The animation skill now takes `narration.txt` as the voice script, maps each rule's in-world medium to a rule-card skin (`references/RULES-TO-VIDEO.md`), and `tools/rules_extract.py` pulls `rules.txt` from a script (also feeds `dreadrules.mjs --rules`).


### v0.15.1: engine refinement
`web/engine.js`: lub-dub heartbeat under dread, glitch tears with a changing band count and harder colour split in slipped bands, chromatic fringe on the flash frame, luminance-weighted film grain, grain and vignette that follow W x H (no hard-coded 1080 x 1920), a depth-of-field pass with a third of the depth fetches (pixel-identical output), and a render path that restores materials and fog even if a frame throws. Quiet frames look the same apart from grain.



### v0.16: universal monster prompt + the Warden
Replaced the default `monster` (gaunt smiler) with the Warden: leathery grey-green skin, void eyes, tiny puckered mouth, one swollen cheek and one hollow folded one, a drooping lid, raised shoulder, longer arm, swollen throat. New md layer in `web/creature.js` for every monster outfit (form-following contour lines, asymmetry, internal pressure, three-tone shading, wet highlights; `md:false` off), `armAsym` / `shoulderUp` in `web/lanky.js`, `expr:'pucker'`. New `web/toonhorror.js` (cel-shaded material + ink outline + inner glow + fear). The whole prompt file ships as `references/UNIVERSAL-MONSTER-PROMPT.md`, and SKILL.md explains when each part applies.


### v0.17: Bagface
New monster `bagface`: tall lanky hunter with a burlap sack over his head (rope cinch, ragged eyeholes, sewn mouth), ripped plaid jacket, shell bandolier, pump shotgun prop (`holdR:'shotgun'`). New `hairStyle:'sack'`, `expr:'bag'`, `creature.bandolier`. Built with the universal monster prompt rules (asymmetry, form-following folds, three tones, no gore).


### v0.17.1: Bagface detail pass
Dense sack detail: irregular burlap slubs and thread knots, chunky side seam, faded stencil lettering, slits and a ragged hole, scorch marks, mildew, dirt streaks, tape, second patch, chaff and straw, contour rings and thick torn rims round the eyeholes, puckered cloth and grease stain round the mouth, frayed rope fibres and cloth bunching above it. Doubles again at close-up detail level.

**v0.17.2:** 2D angle logic replaced by `skills/2d-horror-animation/references/ANGLES-2D.md` (8 yaws, 3 pitch tiers, closeup heads, flip-safety, asset billboard rules).
