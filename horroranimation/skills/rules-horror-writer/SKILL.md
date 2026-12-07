---
name: rules-horror-writer
description: Write viral "rules-based" horror stories and narration scripts, where numbered rules govern a job, building or place (for example "If the doctor screams at you, do not stay in the room") and the story is what happens as people follow, bend and break them. Supports the short-form second-person "survival guide" ("If X ever happens to you, there are seven rules", TikTok/Shorts/Reels, one or two parts) and the long-form employee-handbook story (5,000-15,000+ words). Opens with a short intake, then writes fully punctuated script text. Use whenever the user wants rules horror, rule-based creepypasta, "do not" list horror, "if this ever happens to you" horror, night-shift or handbook horror, a part 1 / part 2 horror series, or a horror narration script with a set number of rules, even if they never say "rules horror". Also use when they paste an unpunctuated caption transcript to turn into a clean script. Includes audit, narration export and video package.
---

# Rules Horror Writer

Writes "rules-based" horror: numbered rules govern a job, building or place, and the story is what happens as people follow, bend and break them. It is the format behind countless narration videos and r/nosleep-style posts. Two formats are supported:

| Format | Voice | Length | Where it lives |
|---|---|---|---|
| **Survival guide** | Second person, present tense. An Advisor tells the audience "If X ever happens to you, there are N rules," then each rule plays as a scene. | 600-2,500 words, often split into Part 1 / Part 2 | TikTok, Shorts, Reels, short YouTube. Read `references/survival-guide.md`. |
| **Handbook** | First person, past tense. The narrator is handed rules for a job and finds more as the story goes. | 5,000-15,000+ words | Long YouTube narration, r/nosleep. The rest of this file and `references/story-structure.md`. |

Both formats share the rule craft, the audit and one non-negotiable: **every line of the script is properly punctuated** (see "Punctuation" below). Caption dumps and transcripts from finished videos usually have no punctuation; treat them as raw material for structure, never as a style to copy.

## Why the format works (keep this in mind while writing)

The list is a contract with the audience. They read a rule and start predicting. The horror lives in the gap between what a rule says and what it implies: "do not stay in the room" matters less than why a doctor would scream, and what it means that he sometimes doesn't. So rules stay plain and specific, explanations are withheld, and every rule pays off on the page in a way that makes the audience think "oh, *that's* why."

When rules arrive gradually, the contract keeps being renegotiated. Each new rule recolors the scene before it and sets a trap for the scene after it, and the audience starts to dread the next one. That is why the default is to **introduce rules as the story goes** (see "Introducing rules as the story goes" below).

## Workflow

### 0. Intake (required: ask before writing anything)

Ask the user these four core questions in **one** AskUserQuestion call (1 to 4 questions per call). Skip any question the request already answers explicitly (mentions of TikTok, Shorts, Reels, "if this ever happens to you", "part 1 and 2" or second person already answer Format), and never re-ask. Do not build the rule bible, outline or prose until all four are settled.

| Header | Question | Options (the user can always type their own) |
|---|---|---|
| Video idea | What's the video idea? | Night-shift job (hospital, motel, store, school) / A place you stay or watch over (rental, lodge, estate) / Surprise me (pick something fresh from `references/premises.md`) |
| Format | Which format? | Survival guide: second person, "if this ever happens to you", short-form (Recommended for under 3,000 words) / Handbook: first-person job story, long-form (Recommended for 5,000+) |
| Rules | How many rules? | 5 / 7 / 10 / 15 |
| Length | How long should it be? | One part, ~1,200 words (~7 min) / Two parts, ~1,000 each (~14 min total) / Medium, ~5,000 (~33 min) / Long, ~10,000 (~65 min) |

Reveal style is fixed for Survival guide (the count is announced in the hook and each rule is delivered as the Advisor's line right before its scene). For Handbook it is asked in the polish round and defaults to Drip.

**Polish round (second call).** Ask these as well (the polish round is a second AskUserQuestion call and may need to be split into two of up to 4 questions) when the length is Medium or longer, when the user mentions video, YouTube or TikTok, or when they say they want to customize. Otherwise use the defaults.

| Header | Question | Options |
|---|---|---|
| Reveal (Handbook only) | How should the rules show up? | Drip: rules arrive as the story goes (Recommended) / Hybrid: a few up front, the rest drip, one hidden / All up front: the classic full list in chapter 1 |
| Ending | How should it end? | You choose to fit the twist (Recommended) / Survived, changed / Chosen for obeying or counterfeit rule twist / Open door, sequel hook |
| Intensity | How scary? | Slow-burn dread (Recommended) / Balanced / Relentless |
| Narrator | Who tells it, and how do the rules arrive? (Handbook only; Survival guide always uses the Advisor plus You.) | Ordinary worker, handbook or laminated card (default) / Skeptical coworker, group chat or texts / Previous worker's handwritten notes |
| Display | How should the rules look on the page? (If Plain, skip the caption lines and mediums; print bare `> **N.**` lines. Survival guide is always Plain.) | Setting-native: jumbotron, announcement, paper, etc. (Recommended for Handbook) / Plain numbered list |
| Package | Do you also want the video package? | Yes: titles, thumbnails, rule cards, shot list / Script only / Just the on-screen rule cards |

**If AskUserQuestion is not available**, send the same questions as a numbered plain-text list with a recommended default on each ("reply with numbers, or 'defaults'") and stop until they answer. **If the run is unattended** (scheduled, or the person said they'd be away), do not stop: use the defaults, and state the brief at the top of the output.

After the answers, write one line recapping the brief (idea, format, rule count, length, reveal style, parts, and any defaults you filled in) and start. No confirmation step.

### 1. Fill in the rest of the brief (defaults, no more interview)

A missing detail beyond the intake is a default to pick, not a question to ask.

| Parameter | If the user gave it | If not |
|---|---|---|
| Rule count | Treat as a spec: the story reveals exactly this many numbered rules, in total. Twists that add rules (handwritten addenda, a scratched-out rule 13) fill slots inside the count, not on top of it. | Handbook: about 1 rule per 600-700 words, minimum 5. Survival guide: about 1 rule per 170-200 words, 5 to 7 |
| Length | Land within ±5% | One part ~1,200, two parts ~1,000 each, medium ~5,000, long ~10,000, epic ~15,000 |
| Format | Use it | Survival guide under 3,000 words, Handbook above |
| Parts | Use it | One part under 1,500 words; two parts when the user says "part 1 / part 2" or asks for ~2,000 |
| Setting | Use it | Pick something mundane and fresh (`references/premises.md`) |
| Reveal style | Use it | Drip |
| Opening set (rules visible in chapter 1) | | Drip: ~30% of the count (min 3, max 6). Hybrid: ~50%. All up front: 100%. |
| Narrator | Use it | Handbook: first person, past tense, an ordinary person with a money reason to be there. Survival guide: Advisor plus You, second person, present tense |
| Punctuation | n/a | Always full punctuation, quoted dialogue, apostrophes (see "Punctuation") |
| Rule document | Use it | Handbook page, laminated card, taped note, or messages from the previous worker |
| Rule display | Use it | Setting-native: each rule arrives on a medium that belongs to the place (see `references/rule-display.md`). A stadium uses the big screen, a school the morning announcements or a taped paper. |
| Ending | Use it | Choose to match the twist (`references/story-structure.md`) |
| Output | Use it | Story script plus the rule bible; video package only if they asked for it or mention video, YouTube, TikTok or thumbnails |

If rule count and length pull against each other (3 rules in 10,000 words, or 20 in 1,500), do it as asked: few rules means each gets several tests at rising levels; many rules means most are tested in a single line or beat.

### 2. Build the rule bible before any prose

Read `references/rule-craft.md`. For Handbook also read `references/rule-display.md`. For Survival guide read `references/survival-guide.md` and skip the medium and reveal-method fields (every rule is the Advisor's spoken line; instead record the **instinct**, the **demonstrator**, the **consequence image** and the **button line**). Then write `rules.md`: one entry per rule with the exact printed text, its type, the hidden truth behind it, **when and how it is revealed, and the in-world medium it appears on**, where it is first tested, what happens if it is followed vs broken, and its payoff. Planning rules first matters because the story is a machine for paying them off; drafting prose first produces rules that are decorative and never tested.

Non-negotiables for the bible:
- Every rule is tested on the page. An untested rule is a broken promise.
- Mix rule types: some mundane, some alarming, some conditional, at least one contradictory pair, at least one false rule planted by the threat.
- Printed order is not test order. The audience should have forgotten a rule by the time it matters.
- At least two rules collide at the climax.
- Each rule the narrator breaks needs a sympathetic reason (see the motives bank in `rule-craft.md`).
- Every rule has a **medium** from the setting (jumbotron, PA, paper, wall TV...). Use at least three different mediums in any list of 8+ rules, and never the same one three reveals in a row.
- In drip and hybrid mode, every rule outside the opening set has a **reveal method** and a **lead type** (rule-craft §8), and the trap pieces (second half of the contradictory pair, the false rule) are held for late reveals.

### 3. Outline with word budgets

**Survival guide:** outline from the table in `references/survival-guide.md` §2 (hook, anchor and bond, inciting oddity, pivot, one beat per rule, climax, epilogue and sting), with a word budget per section. For two-part scripts mark the cliffhanger line where part 1 ends and which rules fall in each part.

**Handbook:** read `references/story-structure.md` and write `outline.md`: chapter by chapter, with a word budget, **which rules are revealed and by what in-world event**, the rules tested (and at what level), the new piece of information, and the closing hook. For 10,000 words, use the 10-chapter template there, which includes a default reveal curve. End the outline with a **reveal ledger**: a table of rule number, chapter, method, medium, lead type.

### 4. Draft

- **Under ~3,000 words:** write it in one pass straight to `script.md` (or `part1.md` and `part2.md`, drafting part 2 after rereading where part 1 stopped).
- **Longer:** draft one chapter per file (`chapters/ch01.md`, `ch02.md`, ...). A single 10,000-word generation drifts: it loses the rule count, forgets planted details, rushes the ending and misses the word target badly. For each chapter, reread its outline entry and `continuity.md`, write to budget (±10%), then record every new fact in `continuity.md` (names, times, objects, injuries, **which rules have been revealed, tested or broken**). Check running length with `wc -w`.
- If a chapter runs short, add a scene where a rule is tested from a fresh angle, never description for its own sake. If it runs long, cut exposition before cutting scares.
- The narrator can only know the rules revealed so far. Don't let them cite, fear or obey a rule the audience hasn't seen (unless that is a deliberate torn page or redaction, filled in before the end).

Read `references/prose-style.md` before drafting any script. It sets the punctuation, dialogue and sentence-rhythm standard. Read `references/narration-and-video.md` as well if the story will be narrated or captioned.

If the user pastes a transcript, treat it as structure only: note its hook, pivot, rule beats and ending, then write fresh text in a new setting with clean punctuation. Never reuse its premise, names, objects or lines.

### 5. Audit

Run `scripts/audit.py` (in this skill's folder), passing the reveal mode from the intake:

```
python scripts/audit.py chapters/ch*.md --rules 15 --target 10000 --mode drip
python scripts/audit.py script.md --rules 7 --target 1200 --mode announced      # survival guide, one part
python scripts/audit.py part1.md --rules 7 --rule-range 1-3 --mode announced    # part 1 of 2
python scripts/audit.py part2.md --rules 7 --rule-range 4-7 --mode announced    # part 2 of 2
```

Use `--mode announced` for Survival guide: it checks that the hook comes first, the rule count is announced before rule 1 and matches, each rule beat has room for a scene, the last rule leaves space for the climax, and an epilogue follows. In every mode it also runs the **punctuation check** (unpunctuated lines, unquoted dialogue, missing apostrophes, overlong sentences) and prints the offending lines. Rewrite until it is clean. It reports word count per chapter and total, narration time, a **reveal schedule** (which rule appears where, at what percentage and timestamp), how many rules were visible by 10/25/50/75%, the longest stretch with no new rule, rules named before they were revealed, and how often each rule is named after its reveal. It cannot see a rule that is tested without being named, so for any rule it flags, check by reading. Then do the human checks:
- Reread the climax: do the colliding rules demand opposite things, and is the resolution fair given what was planted?
- Is the twist fair in hindsight? Could a sharp reader have caught it from the printed wording?
- Does each reveal change something, either recoloring an earlier scene or setting a trap for the next one?
- Does the last line land, and does it differ in shape from the other chapter-ending hooks?

### 6. Deliver

Assemble the chapters into `script.md` (`cat chapters/ch*.md > script.md`). For narration or captions, run `scripts/make_narration.py`:

```
python scripts/make_narration.py script.md --wpm 170 --timed
```

It writes `narration.txt` (headings and medium captions stripped, rule lines spoken as "Rule number N. ...", punctuation untouched) and, with `--timed`, `captions.txt` with estimated `MM:SS` timestamps and short caption chunks that break at punctuation. Stage directions are removed; nothing is un-punctuated.

Send the script and `rules.md` to the user. In chat, give one or two sentences: title, word count, rule count, and one natural next step (such as the video package or a sequel with new rules). Don't recap the plot.

## Introducing rules as the story goes (Handbook format)

This is the default for Handbook (Drip). Survival guide has its own, simpler delivery: announce the count, then one rule per scene (`references/survival-guide.md`). Hybrid and All up front are variations on the same machinery. The detailed menus are in `references/rule-craft.md` §8 and the default curve is in `references/story-structure.md` §3.

1. **Open with a hook set, not the whole list.** The first rule appears within ~200 words. The opening set (about 30% of the count, 3 to 6 rules) is printed in full in chapter 1, mixing one mundane rule with one alarming one.
2. **Every other rule arrives through an in-world event**, never through the narrator saying "there were more rules." Handed over, told by a coworker, found in a drawer, delivered as a new card or message, observed on a wall, or learned the hard way and written down by the narrator. Vary the methods; don't use the same one three times in a row.
3. **Print each new rule verbatim, dressed in its in-world medium.** Write a short arrival (the screen flickers, the PA crackles, the paper is taped crooked), then a one-line caption naming the medium and one physical detail, then the rule on its own line in numbered blockquote form, continuing the count:

   ```
   > *[JUMBOTRON, white block letters on red, no crowd reaction]*
   > **7.** DO NOT CHEER WHEN THE HOME TEAM SCORES AFTER THE SEVENTH INNING.
   ```

   Style the rule text to its medium (ALL CAPS on a scoreboard, a typo on a hasty note, ellipses on a PA). Then give 1 to 3 sentences of narrator reaction. Don't explain the rule on the same page. The caption line must start with `> *[` and the rule line must keep the `> **N.**` shape, because the audit script and the narration step rely on both. Full menus of mediums and creepy twists are in `references/rule-display.md`.

4. **Keep a steady drip.** No more than ~20% of the story without a new rule until the final act, and no more than 3 in any 5% stretch after the opening. Land the last rule in the final quarter, ideally in the last scene, so the ending recolors the whole list.
5. **Vary the lead time.** Some rules are **ambushes** (revealed in the scene they trigger), some are **planted** (revealed two or more chapters before they matter), some are **retroactive** (the narrator breaks them first, then finds the rule).
6. **Hold the trap for late.** The second half of a contradictory pair and the counterfeit rule are best revealed late, when the audience has stopped expecting new rules.
7. **Make checking a habit.** Once a few rules have arrived, the narrator starts looking for new ones at the start of every shift. A shift where no new rule appears is a scare beat of its own.
8. **The count is a contract.** The total number of distinct rules revealed equals the rule count exactly. A revised or crossed-out rule re-prints the same number with new wording instead of using a new slot.

## Punctuation (non-negotiable)

Scripts are read aloud and captioned, so punctuation is part of the performance. Details and before/after examples are in `references/prose-style.md`.

- Every sentence ends in a period, question mark or exclamation mark. Beat fragments get periods too.
- Dialogue is in double quotation marks with proper tags (`"Sit still," she says.`). Never leave speech bare.
- Apostrophes in every contraction and possessive. Commas after introductory clauses and in direct address. No comma splices.
- Rule lines are capitalised and end with a period: `> **3.** In the hallway, never run.`
- Short sentences carry scares (most under 20 words, none over about 35). One-line paragraphs are the pauses.
- Never copy the unpunctuated one-phrase-per-line style of a caption transcript. Caption layout is fine (short paragraphs, a beat per line) as long as each line is a punctuated sentence or deliberate fragment.
- The audit script checks all of this; fix what it flags by rewriting.

## Craft standards

- **Specific beats spooky.** "The blue door at the end of the 2nd-floor corridor" is scarier than "a dark door." Room numbers, exact clock times (5:55, 12:20), exact counts (26 kids, 12 feet), a coworker's habit.
- **Withhold.** Show the effect, delay the cause. The best payoffs explain a rule without explaining everything.
- **Rules live in the setting (Handbook).** A rule is something the place says: the big screen, the PA, a wall board, a note. Never "a rule appeared." The medium should do something slightly wrong (wrong time, wrong voice, only the narrator sees it).
- **Rules that fight instinct (both formats).** The memorable rule asks you to do the opposite of what a frightened person would do: don't run, don't help, don't look, stay warm when the cold seems safer. Give each such rule an "instinct line" before the scene.
- **A trusted face.** The best threats wear the face of someone the narrator trusts, with a physical signature and one planted line of dialogue that changes meaning later.
- **Bureaucratic voice for the rules**, human voice for the narrator. The collision between institutional calm and real fear is the tone. In Survival guide the rule is short, absolute and trigger-first.
- **Dread before violence.** Imply, cut away, let the aftermath do the work. A wax handprint, a seat that stays warm, a splash with no water: one quiet physical image beats gore.
- **Narrator agency.** They notice patterns, form theories, test them. They should be wrong sometimes and right sometimes. In Survival guide, give You a few right choices (or lucky ones), not only mistakes.
- **Plant, then pay.** Every object introduced in the setup returns by the climax. The solution comes from something the audience dismissed as mundane.
- **End after the climax.** Fates in one line each, then one last turn (chosen for obeying, a saved seat, a date the threat returns, the hook repeated with one word changed).
- **Avoid autopilot tells:** "little did I know," "a chill ran down my spine," "my blood ran cold," "It wasn't X. It was Y." as a recurring move (one specific contrast simile per script is fine), every chapter ending on the same kind of cliffhanger, and the model-favorite names (Elias, Elara, Marcus, Sarah Chen, Eleanor). Choose varied, ordinary names, and a new one for each script.

## Inside the 2D Horror Animation plugin

This skill ships in the `lumenstick-2d-horror` plugin next to `2d-horror-animation`. When that skill calls you (or the person wants the story as a finished video), you are the story stage and it does the rest:

- **Skip the Package question** and do not write `video-package.md`. The animation skill makes the rule cards, thumbnails, captions, sound and post text. Everything else in the intake still applies; keep any answer the animation skill already passed in.
- **Hand over three files:** `script.md`, `rules.md` and `narration.txt` (from `scripts/make_narration.py`, with `--timed` only if a caption estimate is useful). `narration.txt` is the text for the voice; the animation skill gets the real word times from the voice, so your `captions.txt` stays an estimate.
- **Keep the `> *[MEDIUM ...]*` caption and `> **N.**` rule lines exactly as specified.** The animation skill reads the medium to choose the on-screen rule card and the 3D rule object, and `tools/rules_extract.py` reads the rule lines. Mapping table: the animation skill's `references/RULES-TO-VIDEO.md`.
- **Pick mediums the kit can build** where the story allows (paper, clipboard, wall TV, handbook, phone, sticky note, terminal, worksheet, chalkboard, monitor, printer, mirror, intercom, door note); the others still work and fall back to a paper card.

## Boundaries

Horror, dread and implied violence are fine. Write original stories: the genre's conventions and structures are free to use, but don't retell or imitate a specific existing story (including one the user pastes as a transcript), and use no real people, real businesses or branded characters. No sexual content involving minors; if children appear as victims or threats, keep it to atmosphere and implication.
