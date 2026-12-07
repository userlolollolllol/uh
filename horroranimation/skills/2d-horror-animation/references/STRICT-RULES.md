# STRICT RULES (read fully before writing ANY story.js / world.js / ui.js code)

These are hard rules, not tips. They exist so a smaller model still ships a clean video. Obey them literally. If a rule and your taste disagree, the rule wins.
After building run `node ../../../tools/rules_check.mjs web` (from the kit/project) and `node tools/scene_audit.mjs`. Fix every FAIL.

## A. Frame and safe zones (9:16, 1080x1920)
1. Top 28% = rule cards. Bottom 20% = captions. NOTHING important (faces, the key prop, the threat's eyes) goes in those bands.
2. The horizontal field is only 56% of the vertical one. Frame the subject by WIDTH. A person at 1.7 m needs the camera at least 2.2 m away at fov 40.
3. Max ONE focal subject per shot. Never more than 3 characters/sprites on screen at once.
4. Camera never inside a wall, never below 0.4 m or above 3.5 m (except the opening wide). Distance to any wall in front: at least 0.8 m.
5. Every shot has a `tier`: wide, mid, close or insert. Never two shots in a row with the same tier AND the same camera side.

## B. Rule cards / on-screen UI
6. Use only the 7 built-in skins (`RULE_SKIN`) chosen by the setting table in SKILL.md. Do not invent a new skin unless the setting has none.
7. Text size: never below 44 px on a 1080 canvas. Max 3 lines per rule card, max 14 words per rule. Longer rules get cut down, not shrunk.
8. Contrast: text vs background at least 7:1 (dark ink on light card, or white on near-black). Never coloured text on a coloured card except the red "broken" mark.
9. Colours: max 5 on screen for UI: ink `#241726`, paper `#ece5cd`, one accent red `#c23a3a`, one highlight yellow `#FFD21F`, white. Nothing else.
10. One font family per skin (the skin's own). Never mix more than 2 sizes in one card (title size, body size).
11. Every `rule` item in `uiAt` passes `age: f - showStart`. Reveal = fade in over 12 frames, hold, fade out over 10. A rule card is on screen at least 60 frames (2 s) + 6 frames per word.
12. Never cover a face or the threat with a card. If they overlap, move the camera, not the card.
13. Counter, cards and stings never overlap each other: 1 item per screen zone at a time.

## C. Sets and light
14. Sets are never empty (SCENE-DETAIL.md). Every shot: at least 12 distinct props/surfaces visible, 3 light sources or pools, 1 story prop.
15. Max 8 point lights + 1 spot. Everything else is a glow mesh + `pool`.
16. Never write a bare stack of boxes for an object. Use `props.js`/`props2.js`, or `model.js` (MODELING.md) and look at it in the gallery first.
17. Something always moves in every shot: flicker, dust, breathing, rain, a swaying thing.
18. Dust is ON in every preset (`dust` >= 0.5). Do not set it to 0 to "clean up" a shot; lower `dust` to 0.4 at most for daylight.
19. Colour budget per set: 1 dominant hue, 1 accent hue, 1 warning colour (the practical light). Never more.
20. Light must come from something visible in the set. If a character is lit, a lamp, window or screen must exist nearby.

## D. Characters, sprites, sitting (multi-angle)
21. Anything 2D that moves around or turns (people, a ball, a doll, a creature, a dropped bag) MUST have a `heading` (world yaw in radians, `Math.atan2(dx, dz)` = direction it faces). The engine then shows the drawn angle for the camera per `references/ANGLES-2D.md`. An actor without `heading` is always drawn front-on: allowed only for things that never turn.
22. Angle sets follow `references/ANGLES-2D.md`: characters and monsters get 8 yaws, 3 pitch tiers for front and front 3/4, and 4 closeup heads (minimum when tight: front, front 3/4, side, back 3/4, back at eye level plus a low-angle front for the monster). Only mirror left from right when the subject is flip-safe (no one-sided mark, text, held object or asymmetric mass). Assets: far things one billboard (never closer than 5 m), near things two crossed cards or four yaws, wall/floor decals one fixed-plane view. Never reuse the front drawing for the back; never both eyes in a true side view. Name files `subject_yaw_pitch_state`. Check with `node work/views.mjs sprite:<name> stills/v.png`.
23. Moving things: update `heading` every frame from the path (`headingBetween(prevPos, nextPos)`); a ball also gets `roll += distance / radius`.
24. Characters: `sit: true` only on something with a seat. Put the chair/sofa at the same x,z; seat height 0.45 m (chair) -> default `sitH` 0.26. Sofa/low seat: `sitH` 0.2. Bench/stool 0.55 m: `sitH` 0.32. The person's feet stay on the floor at `pos`; `pos` is the floor point under the knees' feet, put it 0.35 m in front of the seat front edge toward the facing direction.
25. A seated person uses arm poses `seat`, `hang` or `clutch` only. No `up`, `reach`, `wave` while seated.
26. Check every new look: `node work/views.mjs <name> stills/v.png` (and with `sit` as 3rd arg). Look at the picture before using it.
27. Scale: people 1.72 m (`CAST_SCALE`), doll 0.55 m, ball 0.22 m. Never scale a person individually; use `tall` in the outfit.
28. Characters never face away from the camera for more than 60 frames in a row unless the shot is the scare.

## E. Editing and sound (mandatory)
29. Cold-open scare after the hook; thump (shake + punch + flash + sound) on every rule reveal; smash-cut to black before the main scare; glitch on broken rules.
30. Voice is never edited. Music -16 dB under the voice, ducked to silence ~14 frames before a scare. Max 3 SFX at once.
31. Captions only in the bottom 20% (burned in for 9:16, .srt for 16:9).

## F. Process rules (so nothing gets skipped)
32. Order: PLAN.md -> Scene Bible -> build set -> build story -> `rules_check` -> `scene_audit` -> look at stills -> sound -> render. Never render before both checks pass.
33. Edit project copies, never the kit. Do not change thresholds in the audit or the lint.
34. When unsure, copy the worked example ("The Night Desk") and change it; do not invent a new structure.
35. Final answer to the user: the MP4, two thumbnails, post text. No process recap.

36. Characters of other ages use `age:` (baby/toddler/child/preteen/teen/elder) in the outfit, never `s` or `tall` alone. Children and elders sitting get a `sitH` that fits their height (child 0.4, toddler 0.55). Elders may hold `cane`. Preview the line-up before using them.
37. Body variety: when a story has 3+ people, they must differ in age OR build (not all adults of average build). Use `build:` and `age:`; never fake a body type with `tall` alone.
38. After adding any new outfit, run `node work/views.mjs <name> stills/v.png` and check every angle in `references/ANGLES-2D.md` (all 8 yaws, low/high tiers) before using it.

## G. Room sizes and layouts (read references/ROOM-LAYOUT.md first)
39. Every room has a `kind` (bedroom, lobby, kitchen, hallway... table in `web/roomsize.js`) and is AT LEAST that kind's minimum size. `D.room({kind})`, `K.themedRoom`, or a `const ROOM = {x0,x1,z0,z1} // kind: ...` rect. `rules_check` FAILS a room with no kind or under its minimum.
40. Rooms are normal-sized by default. NEVER shrink a room to save effort, to fit the camera, or because it is easier to dress. If a room feels too big to dress, dress it more (more furniture, clutter, decals), do not shrink it.
41. A room may be smaller than its minimum ONLY if (a) its kind is small by nature (closet, bathroom, toilet, lift, booth, cell, crawlspace, utility, stairwell) or (b) you pass `small: '<the story reason>'` that quotes or follows the narration (it is checked: "easier", "cozy", "for the camera" are rejected). Never under 0.9 m on a side.
42. A small room is shot as an insert or close and has a cutaway wall (`sides:{x:{skip:true}}`) on the camera side. Never a wide, never a camera inside it.
43. Any room that hosts a wide or mid shot is at least 5 x 6 m (camera 0.8 m off the wall, subject 2.2 m+ away, threat behind them: about 6 m of depth).
44. Rooms never overlap and never share one wall plane: leave a gap of 0.16 m (the wall thickness) between neighbours. A door between two rooms is an opening in BOTH walls at the same world position. Use `K.planFloor` + `K.buildFloor`, or check by hand with `K.assessLayout`.
45. Corridors are 1.5-2.4 m wide and at least 2.5x longer than wide; a "corridor" wider than 3.2 m is a hall (use `lobby`). Doors in a corridor are at least 2.5 m apart.
46. Before building, draw the floor: `node work/floor.mjs '<json>' stills/floor` and LOOK at `plan.jpg` and `walk.jpg`. Fix every `ROOM TOO SMALL`, `LAYOUT` and `room too crowded` line it prints.
