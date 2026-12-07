# Narration and video package

Read this when the story will be narrated or turned into a video. The optional video package at the end is only produced when the user mentions video, YouTube, TikTok or thumbnails.

## Contents
1. Writing for the ear
1b. Punctuation is the performance
2. Timing
3. On-screen rule cards
4. Video package (titles, thumbnail, shot list)
5. Shorts adaptation

---

## 1. Writing for the ear

A narrator reads this once, out loud, and the listener can't scroll back. So:

- **Shorter sentences than on the page.** Vary them, but let the scary ones be short. Cap most sentences at ~25 words.
- **No dense lists inside paragraphs.** Spread them across sentences.
- **Repeat key names and rules.** On the page it's padding; in audio it's orientation. Reintroduce a rule by its number ("Rule seven.") before it matters.
- **Say each new rule like a rule.** When a rule is revealed, the narrator reads it aloud in full, number first ("Rule eleven. Do not open the cold room between three and four."), then a beat of silence. Because the reveals come one at a time, every new rule is a small event for the listener. `narration.txt` turns the `> **11.**` lines into "Rule 11." for the voice actor.
- **Pronounceable names.** Avoid names that look the same on a page (Mara / Mira) and unusual spellings.
- **Time stamps as anchors.** "It was 3:12." The listener tracks the night through the clock.
- **Silences are written.** A one-line paragraph is a pause. Use for the scare beat.
- **Don't format with symbols that can't be spoken** (slashes, emoji, parentheses with long asides).
- **Write cue lines for the voice actor only if asked.** Otherwise keep stage directions out of the narration text.

## 1b. Punctuation is the performance

A voice actor or text-to-speech engine reads punctuation as instructions: a comma is a short breath, a period drops the pitch and pauses, a question mark lifts, an ellipsis trails, a colon sets up a reveal. A script with no punctuation gets read in one flat rush. Keep every sentence punctuated, quote all dialogue and keep apostrophes, even in caption layout. `narration.txt` keeps the punctuation exactly as written. Full standard: `prose-style.md`.

## 2. Timing

Long-form YouTube narration runs about 150 words per minute (130-160 with pauses). Short-form voiceovers for TikTok, Shorts and Reels are read faster, about 170 words per minute (160-185). `audit.py --mode announced` uses 170 automatically; pass `--wpm` to change it.

| Words | Long-form (150 wpm) | Short-form (170 wpm) |
|---|---|---|
| 600 | ~4 min | ~3.5 min |
| 1,000 | ~6.5 min | ~6 min |
| 1,200 | ~8 min | ~7 min |
| 2,000 | ~13 min | ~12 min |
| 5,000 | ~33 min | n/a |
| 10,000 | ~65-70 min | n/a |
| 15,000 | ~100 min | n/a |

`scripts/audit.py` prints the runtime and each chapter's start time, which feeds chapter markers for YouTube. `scripts/make_narration.py --timed` writes `captions.txt` with an estimated `MM:SS` before every short caption chunk, which is the starting point for a caption track.

## 3. On-screen rule cards

Style each card to the in-world medium the rule appeared on (jumbotron, PA, taped paper, wall TV...) and list that medium per rule in the shot list. See `rule-display.md`.

Rules horror videos often show the rules on screen. When rules are revealed gradually, the screen should *not* show rules the narrator hasn't seen yet. Produce:

- **The opening card:** the opening set only, numbered. In Drip mode this is ~30% of the rules, and the rest of the card area stays empty or shows locked slots ("7. ???") if you want the audience to see how many are coming.
- **A reveal card for every later rule:** the exact rule text, shown the moment it is revealed, with a short "NEW RULE" sting and a running counter ("RULES 7 / 15"). Take the timestamps from the audit's reveal schedule.
- **Per-rule reminder cards:** the exact rule text, shown again at the moment it is tested (level 2+). Tag each with the chapter and the approximate line it should appear near.
- **A "broken" variant** for rules the narrator breaks (red strike, or the text slightly altered, but only if the story supports it).
- **An amendment card** for revised rules: the old wording struck through and the new wording beside it.
- **The full list card** only at the very end (or as a recap), once every rule has been revealed.

Format as a table in `video-package.md`:

```
| Chapter | Timestamp (est.) | Card type (opening / reveal / reminder / broken / amended / recap) | Rule # | Text |
```

## 4. Video package

When requested, write `video-package.md` containing:

1. **Title options (5).** Formula: place + the number of rules + an unsettling constraint. In a drip story, the rule count in the title is a promise: the audience will be counting the reveals. Examples: "The 15 Rules You Must Follow at the Night Hospital", "Don't Stay In The Room: Night Shift Rules". Avoid clickbait that the story can't back up; the title is a promise.
2. **Thumbnail concepts (3).** One striking object or text overlay: the rule card, a door, a single lit window. State subject, text (≤4 words), and mood.
3. **Description and chapter markers** from the audit timings.
4. **Shot list per chapter.** B-roll ideas (original or stock-style: empty corridors, flickering lights, hands on keys), ambient sound notes, and where the music drops out.
5. **Content note.** One line if the story has implied violence or disturbing themes, for platform age settings.

Only suggest visuals that can be made without copyrighted characters, real brands or identifiable real people.

## 5. Shorts adaptation

If the story was written as a Survival guide, it is already short-form: keep the Advisor's hook as the first caption, show each rule as a card as the Advisor says it, and split a ~2,000-word script into two parts at a cliffhanger (see `survival-guide.md` §10). For a 60-90 second vertical cut of a longer story:
- 5 rules max, shown as fast text cards, revealed one at a time (3 up front, 1 at the breach, the last as the final sting).
- Open with the most alarming rule, not the first.
- One scene, one breach, one sting.
- ~150-220 words of narration.
- Final line should loop back to rule 1 for replays.
