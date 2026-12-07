# Rules horror → animation

Source of truth for story: the `rules-horror-writer` skill (rule bible, reveal schedule, audit.py, `references/narration-and-video.md`). This file maps its output onto the kit.

## 0. What the writer hands over

| File | Use here |
|---|---|
| `narration.txt` | The voice. Copy to `<project>/script.txt`; TTS (`tools/tts.py`) or the voice actor reads it. Rules are already spoken as "Rule number N." |
| `script.md` | Source for `python <plugin>/tools/rules_extract.py script.md --media`: writes `rules.txt` (one rule per line, a revised rule keeps its slot) and prints each rule's number, in-world medium and text. `rules.txt` also feeds `tools/dreadrules.mjs --rules`. |
| `rules.md` | The rule bible: the hidden truth, first test and payoff of each rule. Use it to plan the plant/payoff shots (item 4 below). |
| audit reveal schedule / `captions.txt` | **Estimates only.** Real frames come from `work/words.json`: find the words of each rule line there and set `RULES[i].at` from them. |

**Medium to skin.** The writer prints a caption such as `> *[WALL TV, white letters on blue]*` above each rule. Pick the closest on-screen overlay skin for it: set `RULE_SKIN`, or, when the rules arrive on different mediums, give each rule its own skin where `uiAt` builds the item (the overlay reads `it.skin`; the example uses one `RULE_SKIN` for all). The laminated 3D card prop (`ruleCardProp`) has one fixed look; if a rule's medium matters in the set, build that object with `model.js` (MODELING.md) and show it in an insert. Anything not listed uses `paper`.

| Medium in the story | `RULE_SKIN` (normal kit) | DreadRules object |
|---|---|---|
| laminated card, handbook page, taped paper, letter, receipt | `paper` or `handbook` | `doornote` |
| clipboard, chart, patient board, checklist, form | `clipboard` | `clipboard` |
| wall TV, jumbotron, scoreboard, welcome screen, announcement screen | `tv` | `tv` |
| worksheet, homework, detention slip, test paper | `worksheet` | `clipboard` |
| phone, texts, group chat, voicemail transcript | `phone` | `monitor` |
| sticky note, locker note, handwritten note, fridge magnet | `sticky` | `doornote` |
| terminal, kiosk, vending screen, elevator display, ticker | `terminal` | `monitor` |
| whiteboard, chalkboard, menu board | `paper` | `chalkboard` |
| PA, intercom, radio, announcer | `paper` card plus the voice cue | `intercom` |
| mirror, window, glass | `paper` | `mirror` |
| printer, receipt, ticket | `paper` | `printer` |

Use at least three different skins in a list of 8 or more rules, as the writer does with mediums. For a Survival guide the rules are the Advisor's spoken lines, so use one skin for the whole video and keep the card short (the rule's trigger first).

**Cards from `video-package.md`.** If the person already has the writer's card table (opening / reveal / reminder / broken / amended / recap), it maps 1:1 onto the beats below: opening and reveal = `mode:'new'`, reminder = `'remind'`, broken = `'broken'`, amended = `'amend'`, recap = the full list card at the end. Do not show a rule before the narrator says it.


1. **Reveal schedule → `RULES` in story.js.** Each rule: `at` (frame the narrator starts it), `show: [from, to]` (how long its overlay card stays). Only rules the narrator has said may appear: the 3D rule card (`ruleCardProp.setRules`) and the counter use `revealed(f)`; unrevealed rules show as `??????????` slots.
2. **Beat types** and what to put on screen:
   - New rule: overlay card `mode:'new'` (+ counter pip) while the line is spoken; the 3D card in the set updates.
   - Obeyed (reminder): `REMIND [..., 'remind', ...]` when the narrator follows it.
   - Broken: `'broken'` (strike-through + stamp) on the word that breaks it, plus the world reacts the same frame (light stutter, sound dropout).
   - Amended / counterfeit rule: `'amend'` with `old` text struck above the new one.
3. **Skin:** pick `RULE_SKIN` from the setting (clipboard for a doctor, tv/sticky for a house, worksheet for school, phone, handbook, terminal, paper). The reveal, reminder, broken and amended beats work in every skin; the narration keeps saying "rule" even if the on-screen object calls it a checklist item.
   **Thump:** every reveal also gets `ED.ruleThump` (shake + punch-in + flash) and `H.rule_hit`.
4. **Plant → payoff.** A rule names an object (bell, keys, door): build it as a story prop early, make it readable in an insert shot, and put one detail in the set that the rule makes meaningful (the empty hook). The payoff shot reuses the same object and angle.
5. **The threat** is a `shadow:true` card. Stage: not visible → visible behind/beside the narrator → closer on the next cut. Hit on the flash frame (`flashAt`, `postAt`), cut the music to silence ~14 frames before.
6. **Loop:** final rule repeats rule 1 (different handwriting is a good tell) and the last image breaks it (the bell on the right). The last frame should invite a replay.
7. Not rules horror: delete `RULES`/`REMIND`, return `[]` from `uiAt`, keep the rest.
8. Keep the overlay in the top 28% of the frame and captions at the bottom, so neither fights the shot.
