# Editing tricks (what makes it feel like a real horror edit)

All tricks are frame-exact helpers in `web/edit.js`, hooked up in the example's `story.js` and `audio/audio.py`. Pair every visual trick with a sound on the SAME frame.

## The standard package (use all of these in every video)
| trick | when | how (story.js) | sound (audio.py) |
|---|---|---|---|
| **Cold-open scare** | 1-2 s after the hook line, in the gap before the next sentence | add a tiny shot `S` (8-10 frames): camera on the threat far away or glowing eyes, strobing lights, 1 white flash frame, a hard push-in, 1-2 black frames, then the story starts. Example: shot `S coldopen` (139-148) | `H.cold_open_hit`, music cut 8 frames before |
| **Rule thump** | every time a rule card appears | `ED.ruleThump(ruleFrames)`: shake + punch-in + 2 flash frames + chroma kick. Spread into `camAt`, `flashAt`, `postAt` | `H.rule_hit` on the same frame |
| **Smash-cut to black** | 6 frames before the big scare | `BLACKS = [[from, to]]` -> `ED.black` in `postAt` (expo 0) | silence (duck music to 0), then `H.stinger` on the flash frame |
| **Glitch tear on a broken rule** | the frame a rule is broken | `ED.tear` events (`post.tear`), card turns BROKEN | `H.glitch` |
| **Hit-stop / freeze** | the moment a character looks, opens, or realises | `TIME = [{type:'freeze', at, dur: 6}]` -> `timeMap` | a 6-frame silence |
| **Light as the cut** | a scare without a camera cut | `lightFor`: kill the lights (`fx.desk = 0`), flash, bring them back wrong | hum dropout (`H.hum(dropouts=...)`) |

## More tricks (each is a few lines)
- **Fake-out then real:** a false scare (cat, door swing, bell) at ~60% then the real one 8-12 s later. Never put the fake after the real.
- **Accelerating cuts:** shot length 4 s -> 3 s -> 2 s -> 1 s toward the climax; heartbeat `H.heartbeat(bpm0, bpm1)` speeds up with it.
- **Dutch angle escalation:** roll 0° -> 2° -> 4° across the last third (`camFromKeys` roll arg). Never more than 8°.
- **Slow creep + sudden stop:** every hold slowly pushes in (kit does this: `creep`); the push stops dead when the thing appears.
- **Rack focus reveal:** focus on the narrator, threat sits blurred behind her; pull focus to it (`dofAt`).
- **Zoom punch on a key word:** `ED.punch` events on the word's frame from `words.json`.
- **Rewind:** `{type:'rewind', at, dur: 12, speed: 2}` replays the last half second backwards (for "wait, what was that?"). Keep it under 15 frames.
- **Negative-space hold:** 1-2 s of an empty doorway/corridor with no sound but the hum. Then one thing is different.
- **Wrong-detail cutaway:** an insert shot of one object that changed (the bell on the right, a door now open, a hook now empty). Hold 20-30 frames.
- **Loop ending:** last frame matches the first; or the final rule repeats rule 1 (see RULES-TO-VIDEO.md).
- **Audio dropout before every scare:** the single most effective trick. 8-14 frames of nothing.

## Pacing rules
- First scare within 5 seconds (cold open), second beat (rule or bell) by 20 s, a quiet stretch, then escalate. Do not scare more than once every ~8 s or it stops working.
- Shakes: 0.03-0.06 m, 6-10 frames. Bigger only for the main scare. Flash frames: 1-2 frames, never a long white screen.
- Photosensitivity: no more than 3 flashes per second; the example's strobe (cold open) lasts 9 frames. Keep it that way.

## Editing helpers v2 (web/edit.js)
| helper | use |
|---|---|
| `ED.handheld(c, f)` | always-on breathing camera. First line after `camFromKeys` in `camAt` (the example does it). A locked frame looks dead. |
| `ED.sentenceStarts(words)` + `ED.reframe(c, f, breaks, 0.05)` | jump-cut energy on a single shot: framing changes slightly at every sentence. Skip on insert shots and over rule cards. |
| `ED.wordPunches(words, ['bell','never'])` | zoom punch on the exact frame of each key word; spread into `ED.punch`. 4-6 keys per video, no more. |
| `ED.vertigo(c, f, [{at, dur:14, fov:-10}])` | dolly zoom for the moment of realisation (use once). |
| `ED.pulse(f, bpm, from, to)` | heartbeat 0..1: add to `post.vig` or a 0.5 degree punch so the picture beats with `H.heartbeat`. |
| timeMap `{type:'slow', at, dur:20, speed:0.35}` | slow motion on a look or a fall (picture only, keep it short). |
| `ED.limitFlashes(events)` | drops flash events beyond 3 per second. Wrap `flash` events in it. |
| `ED.audit({N, flashes, shakes, scares, blacks})` | lint: flash rate, oversized shakes, scares closer than 8 s, first scare after 5 s, no smash-cut before a scare. Run it from `probe.mjs` before rendering and fix every warning. |

## Rule cards on screen (web/ui.js)
Every rule card now has: **emphasis words** (never / not / no / always / only / must... are coloured and hand-underlined automatically; add more with `emph:['door']`), a **typed reveal** (words land one by one over ~0.8 s; needs `age: f - showStart` in the `uiAt` item, the example passes it), a **sheen** sweep when a card lands, **judder + red flash** when a rule breaks, and paper life (grain, worn edges, fold crease, coffee ring, soft text shadow; glow skins get a phosphor glow). Rules for good cards:
- One sentence, 6-14 words. Longer text shrinks nothing, it wraps and covers the picture.
- Put the dangerous word in the rule itself (the emphasis pass underlines it); do not rely on the narrator.
- Sync: the first word types on the frame the narrator starts the rule, the thump lands on the same frame (`ED.ruleThump`).
- Broken cards: the stamp and strike-through appear with the glitch tear and `H.glitch` on the same frame.
- Keep the top 28% for the card; captions stay in the bottom 20%.
