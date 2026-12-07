# Monsters: any creature, any race (v0.12)

`web/beast.js` draws ANY monster from a spec, from every camera angle (angle set and per-view drawing rules: `references/ANGLES-2D.md`), animated (tentacles writhe, bodies breathe, legs swing when `walk` changes). Do not use the old gaunt-smiler outfit unless the story wants that exact figure.

```js
import { beastActor } from './beast.js';
// in story.js actorsAt(f):
A.push(beastActor('thing', 'kraken', [x, 0, z], { heading: Math.atan2(dx, dz), t: f / 30 }));
A.push(beastActor('thing', { plan: 'tentacle', skin: '#3a5a4a', tentacles: { n: 9, tip: 'eye' } }, [x, 0, z], { heading, t: f / 30 }));
```
`heading` is required (strict rule 21). `t` = seconds (animation), `walk` = radians (add distance/stride each frame while it moves), `size` = real height override in metres.

## Turning a request into a monster
1. Pick the closest preset (`BESTIARY` in `web/bestiary.js`), or write a spec. 2. Preview: `node work/beasts.mjs kraken,orc stills/b.png` (5 angles each; `node work/beasts.mjs '{"plan":"biped",...}' out.png`; `all` = every preset; 3rd arg = time in seconds). 3. Look at it, adjust, then place.

Presets: kraken eyebeast maweater ceilingthing tentacleface shoggoth | orc goblin lizardman deepone ghoul werewolf minotaur demon imp mantis cyclops bonewalker mothman harpy wendigo stitched faceless | hound boar crawler spider scorpion wyrm centipede leech | fleshheap ooze wraith reaper.

## v0.13: skull-headed stalkers + a detail pass on EVERY monster
Every monster now gets: a white **rim outline** (`rim:'#fff'`, `rimW`, `rim:false` to turn off), a **detail layer** on all large body parts (bruising, veins, stitched scars, weeping sores, pores, navel; `detail:0` off, `2` = heavy), knobbly joints, jointed fingers with claws, and **gape heads**: `wolf` and `croc` now have a hinged lower jaw, saw teeth, gums, tongue, drool and 3D glowing eyes in dark sockets.
New heads: `wolfskull deerskull gator catskull`. Gape heads take `jawOpen` (0.2 closed .. 1.0 screaming) and `headYaw` (turns the muzzle toward the camera, default 0.45).
New fields: `build:'gaunt'` (thin stalker), `hands:'strands'` (frayed strings hanging from the hands, `strandCol`), `garb:'frayed'` (ragged kilt with hanging strands), `trophy:'catskull'|'wolfskull'...` (small head on the shoulder, `trophySide`), `headTilt`, `footScale`, `drool:false`.
New presets: `jawman` (the long-jawed stalker with a cat skull on its shoulder), `stagwalker` (deer skull + antlers), `gatorman`.
```js
A.push(beastActor('stalker', 'jawman', [x, 0, z], { heading, t: f / 30 }));
A.push(beastActor('x', { preset: 'jawman', head: 'deerskull', horns: 'antlers', skin: '#b8a898', eyes: { col: '#ffe040' }, trophy: 'wolfskull' }, [x, 0, z], { heading, t: f / 30 }));
```
Preview: `node work/beasts.mjs jawman,stagwalker stills/b.png`.

**v0.13.1 `dread`** (default 1): darkens skin and adds grime, blood smears, drips and spatter to every monster; gape heads drool blood. `dread:0` off, `2` grimmer.

## Spec fields
- `plan`: biped | quad | arachnid | serpent | tentacle | blob | wraith. `height` metres. `seed`.
- `build`: lean average bulky hunched bloated. `pose`: stand crouch reach loom. `thick`, `armLen`, `headScale`, `float`.
- Colours (hex): `skin belly dark accent horn garbCol wingCol claw`. `pattern`: smooth spots warty scales chitin stripes bands bark veins cracks slime fur mottled rot.
- `head`: human ghoul skull orc demon wolf croc bull fish toad insect bird cyclops bulb bat. `headOpts`/`mouthOpts` override. `mouth:'none'`, `teeth`: none few many fangs. `jawOpen`.
- `eyes`: number or `{n, col, pupil: slit|round|hslit|dot|void|none|cross, size, glow, lid, layout: pair|one|row|cluster|spider|scatter}`.
- `horns`: ram bull antlers spikes crown single. `ears`: point long side round bat fin.
- `arms` (4 = two pairs), `legs` (arachnid/centipede count), `legStyle`: plantigrade digitigrade hoof webbed. `hands`: claws fingers pincer paw tentacles none.
- `tail`: whip lizard scorpion club fish. `wings`: bat moth insect skeletal. `spines:true`. `garb`: loincloth rags armor robe.
- `tentacles`: number or `{n, len, thick, tip: point|club|eye|claw|maw, suckers, where: face|back, core: mass|eye|maw, stance: rise|sprawl|hang}`. On plan `tentacle` they are the body; on any other plan `where:'face'` gives a tentacle beard, otherwise they sprout from the back.
- `extra`: `{ sores, ribs, stitches, eyesBody, mouthsBody }`. Plan `blob`: `lumps`, `limbs`.

## Rules
- Monsters are real subjects: one focal subject per shot, frame by width, keep eyes out of the caption band.
- Wide monsters (sprawl, ceiling) fill the card width: give them room, camera 4 m or more away.
- Dark scenes: give the creature a light pool near it, or it vanishes.

## v0.16: the Warden + universal monster prompt
- The default `monster` outfit is replaced by the Warden (see SKILL.md). Use `expr:'pucker'`, `headTilt` ~8. `creature:{ swell, lidDroop, pucker, throat, contour, md }` drive the md layer in `web/creature.js`; `armAsym` / `shoulderUp` on the outfit give the long arm and hiked shoulder.
- Every monster, beast or outfit, is judged by the 13-point check in `references/UNIVERSAL-MONSTER-PROMPT.md` section 13 (silhouette reads instantly, every surface has detail, contour lines follow form, focal feature intense, deep-set eyes, asymmetry, 3 tone levels, darkest shadow in the recesses, small highlights, not gore-led, scary on a plain backdrop, holds at full zoom). If any answer is no: more structure-aware detail, deeper shadow, denser contour lines, sharper focal feature, more uncanny proportion.
- Wiring a beast to the md: raise `detail:2`, keep `dread` at 1 (the md wants no gore as the main scare, so `dread:0` for a no-gore build), give it ONE focal feature, break symmetry (`headTilt`, `armLen`, `extra`), keep the rim outline.
