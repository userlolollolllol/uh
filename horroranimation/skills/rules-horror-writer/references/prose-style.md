# Prose style and punctuation

Rules-horror scripts get read aloud by a voice actor or a text-to-speech engine, and they get turned into captions. Both depend on punctuation: it sets where the voice breathes, where it drops, and where a caption breaks. Transcripts pulled from finished videos often have no punctuation at all, because they are caption dumps. **That is never the model for the script.** Write every script as clean, fully punctuated prose, even when it is formatted one beat per line.

## Contents
1. The punctuation standard
2. Dialogue
3. Sentence rhythm
4. Tense and person
5. Line formatting (paragraph vs caption lines)
6. Punctuation for rules
7. Before and after
8. What the audit checks

---

## 1. The punctuation standard

- **Every sentence ends with terminal punctuation:** a period, question mark or exclamation mark. Fragments used as beats (`Alive.` `Cold.` `Not walking, just there.`) are fine, and they still get a period.
- **Commas do the voice's breathing.** Put a comma after an introductory clause (`When the lights go out, get to the stairwell.`), around direct address (`Good evening, folks.`), before a quoted attribution, and between items in a series. Do not chain unrelated clauses with commas (comma splices); use a period instead.
- **Colons** introduce a list, a reveal or a rule (`Rule number two: never let the room get cold.`). Use sparingly.
- **Em dashes** mark a cut-off line of dialogue or a sudden turn. At most a handful per script, and no spaced hyphens. A dash is not a substitute for a period.
- **Ellipses** (`...` or `…`) mark trailing voices and slow reveals. At most a few per script. Never use them as filler instead of punctuation.
- **Apostrophes everywhere they belong:** `don't`, `can't`, `she's`, `Mr. Ruiz's sub`. A script containing `dont`, `cant` or `shes` is a transcript, not a script.
- **Numbers:** write times as digits with a colon (`9:41`, `3:00 AM`). Spell out numbers under ten in narration unless they are times, room numbers or counts that the audience should *see* (`room 14`, `12 feet`, `31 passengers`). Rule numbers print as digits in the rule line (`> **3.**`) and are spoken as words in narration.
- **Capital letters** begin sentences and names. ALL CAPS is reserved for a rule printed on a sign or screen in handbook-style stories, never for emphasis in the prose.
- **Quotation marks:** double quotes for dialogue. Italics (`*like this*`) for thoughts and for remembered speech set apart from the scene, used sparingly.

## 2. Dialogue

Dialogue is always inside quotation marks, with the comma or period inside the closing mark and the speaker tag set off properly.

- `"Evening, folks," the attendant says. "Keys on the hook, please."`
- `"Count again," she whispers. "Count again and tell me what you see."`
- `"Plenty of room," he says. "Who's first?"`
- `"Stay behind me," she said, "and keep your hands where I can see them."`

Rules of thumb:
- A new speaker gets a new line (new paragraph).
- Don't tag every line. In a two-person exchange, drop tags after the first two lines.
- Prefer `says` / `whispers` / `asks`. Present tense for second-person scripts (`she says`), past tense in remembered scenes (`he said`).
- A remembered line from the past (the planted line) is quoted the first time and may be repeated as a bare callback later, with its quote marks and a speaker reminder (`Stay behind me, you hear her say.`).
- Texts and messages: put the sender, then the message in quotes, or print as a quoted line. Do not leave a text unpunctuated just because it is a text.

## 3. Sentence rhythm

- Short declaratives carry the scare. Keep most sentences under 20 words and cap almost all of them at 25.
- Use a longer sentence to build, then break it: `The hallway is empty, every classroom door is closed, and on the floor there is a trail of white, hard drips going all the way down to the end.` Then: `You follow it.`
- One-line paragraphs are the pause. Write them: `She's following.`
- Lists of three build, lists of four turn: `Don't move, don't run, don't scream, don't even blink.`
- Use the contrast simile once or twice per script and make it specific: `Not cold like someone who walked in from outside. Cold like something that came out of a fridge.` Do not turn "Not X, but Y" into a tic.
- Repetition is a tool for audio. A phrase can return, with a change, at the end.
- Cut adverbs. Cut "suddenly". Cut "I couldn't help but".

## 4. Tense and person

- **Survival-guide format:** second person, present tense. The Advisor's lines about the future use "will" or "if this ever happens". Backstory (a newspaper, a closed depot) is past tense.
- **Handbook format:** first person, past tense by default, unless the user picks otherwise.
- Never slip tenses inside a scene. If You walks, You walks; do not say `walked` two lines later.
- Do not address a named audience ("guys", "you guys"). "You" is the protagonist and the viewer at once.

## 5. Line formatting

Two layouts are allowed. Both are fully punctuated.

**Paragraph layout (default for handbook stories and anything over 3,000 words).** Paragraphs of 1 to 5 sentences. Blank line between paragraphs.

**Caption layout (default for survival-guide scripts under 3,000 words).** Short paragraphs of one to three sentences, and an important beat gets a line of its own. Optionally one sentence per line with a blank line between beats. Each line is still a complete, punctuated sentence or a deliberate fragment ending in a period.

Do **not** emit the unpunctuated one-phrase-per-line style (`Her head tilted` / `Listening` / `Rule number four`). If the user pastes a caption dump and asks for a rewrite, restore punctuation, quote the dialogue and merge phrase fragments back into sentences. `scripts/make_narration.py --timed` can re-split the clean script into caption chunks later.

## 6. Punctuation for rules

- In the script file, a rule is `> **N.** Text of the rule.` Capitalise the first word, finish with a period (or a question mark if the rule is a question). The period is part of the rule.
- The Advisor's spoken lead-in, if written out in the prose instead, is `Rule number three: in the hallway, never run.` Use a colon or comma after the number, then the lowercase instruction, and end with a period.
- A rule printed on a sign or screen may break the rules above on purpose (ALL CAPS, a typo, ellipses) in handbook stories, with a caption line naming the medium. The *prose around it* stays clean.
- In `narration.txt`, rule lines become `Rule number N. Text.` so the voice pauses after the number.

## 7. Before and after

Transcript style (do not write this):

```
Evening folks the attendant says
Keys on the hook please
Nobody has talked to you like that ever
He doesnt use the radio
```

Script style (write this):

```
"Evening, folks," the attendant says. "Keys on the hook, please."

Nobody has talked to you like that. Ever.

He doesn't use the radio. He doesn't use the lights. He just stands at the gate, in July, wearing a scarf.
```

The second version gives the voice actor breaths, makes the dialogue unmistakable, preserves the staccato rhythm and keeps the scare lines short.

## 8. What the audit checks

`scripts/audit.py` flags, outside heading, caption and rule lines:

- lines of four or more words that end without any punctuation (transcript style);
- dialogue tags with no quotation marks (`..., she says` with no quotes on the line);
- apostrophe-less contractions (`dont`, `cant`, `youre`, `thats`, `shes`);
- sentences over 35 words (ear-unfriendly), as a note;
- rule lines that do not end in punctuation, as a note.

Fix every flagged line by rewriting, not by adding a stray period. The audit prints the first few offending lines with line numbers.
