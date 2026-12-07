#!/usr/bin/env python3
"""Audit a rules-horror script made of one or more chapter files.

Usage:
    python audit.py chapters/ch*.md --rules 15 --target 10000 --mode drip
    python audit.py script.md --rules 12 --mode upfront

A rule is "revealed" on the line where it is printed, in any of these forms:
    > **7.** Do not open the cold room.      (canonical reveal format)
    7. Do not open the cold room.
    Rule 7: Do not open the cold room.
The first appearance of each number is its reveal. Later appearances of the
same number are reprints (flagged if the wording changed, e.g. an amendment).

Spoken survival-guide forms also count as reveals:
    Rule number 7, don't move.      Rule No. 7: don't move.      Rule seven. Don't move.

Modes: drip, hybrid, upfront (handbook stories) and announced (second-person
survival-guide scripts: count announced in the hook, one rule per scene).
Use --rule-range 4-7 for a later part of a multi-part script.

Reports (standard library only):
  - words per file and total, vs. an optional target (+/-5% tolerance)
  - narration runtime and each file's start time (for chapter markers)
  - reveal schedule: where, when (percent and timestamp) each rule appears
  - how many rules are visible by 10/25/50/75% of the story
  - checks against the chosen --mode (drip, hybrid, upfront):
      front-loading, longest stretch without a new rule, late-reveal,
      bunched reveals
  - punctuation check: unpunctuated lines, unquoted dialogue, missing
    apostrophes, overlong sentences
  - announced mode: count announced before rule 1, beat length per rule,
    room left for climax and epilogue
  - rules named by number BEFORE they are revealed
  - how often each rule is named after its reveal. A rule tested without
    being named will show 0, so read the story for those before you trust it.
"""
import argparse
import math
import os
import re
import sys

NUM_WORDS = {
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6,
    "seven": 7, "eight": 8, "nine": 9, "ten": 10, "eleven": 11,
    "twelve": 12, "thirteen": 13, "fourteen": 14, "fifteen": 15,
    "sixteen": 16, "seventeen": 17, "eighteen": 18, "nineteen": 19,
    "twenty": 20,
}
for tens_word, tens in (("twenty", 20), ("thirty", 30)):
    for ones_word, ones in list(NUM_WORDS.items())[:9]:
        NUM_WORDS[f"{tens_word}-{ones_word}"] = tens + ones
        NUM_WORDS[f"{tens_word} {ones_word}"] = tens + ones
NUM_WORDS["thirty"] = 30

MAX_RULE = 40
LIST_LINE = re.compile(r"^\s*(?:>\s*)*(?:\*\*)?(\d{1,2})[.)](?:\*\*)?\s+(\S.*)$")
RULE_LINE = re.compile(
    r"^\s*(?:>\s*)*(?:\*\*)?rule\s+(?:number\s+|no\.?\s*|#)?(\d{1,2}|[a-z]+(?:[- ][a-z]+)?)\s*[:–—,.-]\s*(?:\*\*)?\s*(\S.*)$",
    re.IGNORECASE,
)
WORD = re.compile(r"[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*")
RULE_REF = re.compile(
    r"\brule\s+(?:number\s+|no\.?\s*|#)?(\d{1,2}|[a-z]+(?:[- ][a-z]+)?)\b", re.IGNORECASE
)

OPENING_WINDOW_PCT = 15      # "opening set" = rules revealed in the first 15% of the story
BUNCH_WINDOW_PCT = 5         # no dumps: >3 reveals inside this window after the opening
DEFAULT_MAX_GAP = {"drip": 20, "hybrid": 30}
FRONT_LOAD_LIMIT = {"drip": 0.40, "hybrid": 0.65}
LATE_REVEAL_PCT = 70         # drip: last new rule should land after this point
LAST_LINE_PCT = 90           # a rule revealed after this point is a last-scene reveal: exempt from
                             # the stall check and from "never named after its reveal"


ANNOUNCE_MAX_PCT = 45        # announced: the rule count is stated before this point
MIN_BEAT_WORDS = 60          # announced: a rule needs room for a scene
MAX_BEAT_WORDS = 400
MIN_AFTER_LAST_PCT = 12      # announced: room for climax + epilogue after the last rule
LONG_SENTENCE = 35

COUNT_WORDS = {v: k for k, v in NUM_WORDS.items() if v <= 20}
SPEECH = r"(?:says|said|whispers|whispered|asks|asked|replies|replied|shouts|shouted|murmurs|murmured|snaps|snapped|calls|called)"
UNQUOTED = [
    re.compile(r",\s+(?:she|he|they|[A-Z][a-z]+)\s+" + SPEECH + r"\b"),
    re.compile(r"\b(?:she|he|they|[A-Z][a-z]+)\s+" + SPEECH + r"\s*[,:]\s*\S"),
]
QUOTE_CHARS = '"\u201c\u201d'
NO_APOSTROPHE = re.compile(
    r"\b(dont|doesnt|didnt|cant|couldnt|wouldnt|shouldnt|wont|isnt|wasnt|arent|werent|havent|hasnt|"
    r"youre|theyre|thats|theres|hes|shes|im|ive|youll|theyll|youve)\b", re.IGNORECASE)
END_OK = ".!?\u2026,;:\u2014"


def is_special_line(line):
    t = line.strip()
    return (not t or t.startswith("#") or t.startswith("> *[") or t.startswith("---")
            or match_reveal(line)[0] is not None)


def punctuation_report(files):
    """Return (problems, notes, printable lines) for the punctuation check."""
    prose = unpunct = 0
    unq, apos, longs, rule_noend = [], [], [], []
    unp_lines = []
    for path, lines in files:
        base = os.path.basename(path)
        for i, line in enumerate(lines, 1):
            n, text = match_reveal(line)
            if n is not None:
                t = text.rstrip("*_\"\u201d\u2019') ")
                if t and t[-1] not in ".!?\u2026":
                    rule_noend.append((base, i, line.strip()))
                continue
            if is_special_line(line):
                continue
            t = line.strip().lstrip("> ").strip()
            words = len(WORD.findall(t))
            if words >= 4:
                prose += 1
                core = t.rstrip("*_\"\u201d\u2019')] ")
                if not core or core[-1] not in END_OK:
                    unpunct += 1
                    unp_lines.append((base, i, t))
            if not any(c in t for c in QUOTE_CHARS) and any(rx.search(t) for rx in UNQUOTED):
                unq.append((base, i, t))
            if NO_APOSTROPHE.search(t):
                apos.append((base, i, t))
            for sent in re.split(r"(?<=[.!?\u2026])\s+", t):
                if len(WORD.findall(sent)) > LONG_SENTENCE:
                    longs.append((base, i, sent))
    problems, notes, out = [], [], []
    out.append("\nPUNCTUATION")
    pct_un = unpunct / prose * 100 if prose else 0
    out.append(f"  prose lines checked: {prose}; ending without punctuation: {unpunct} ({pct_un:.0f}%)")
    out.append(f"  dialogue tags without quotation marks: {len(unq)}; apostrophe-less contractions: {len(apos)}; "
               f"sentences over {LONG_SENTENCE} words: {len(longs)}")
    def show(label, items):
        if items:
            out.append(f"  {label}:")
            for b, i, t in items[:4]:
                out.append(f"    {b}:{i}: {short(t, 70)}")
            if len(items) > 4:
                out.append(f"    ... and {len(items) - 4} more")
    show("unpunctuated lines", unp_lines)
    show("unquoted dialogue", unq)
    show("missing apostrophes", apos)
    show("overlong sentences", longs)
    if prose and (unpunct > 2 and pct_un > 5):
        problems.append(f"{unpunct} prose lines have no punctuation ({pct_un:.0f}%); this reads like a caption "
                        "transcript. Rewrite them as punctuated sentences")
    if len(unq) >= 2:
        problems.append(f"{len(unq)} lines have dialogue tags but no quotation marks; quote the dialogue")
    if len(apos) >= 2:
        problems.append(f"{len(apos)} lines have contractions without apostrophes (dont, cant, shes...)")
    if longs:
        notes.append(f"{len(longs)} sentences exceed {LONG_SENTENCE} words; split them for the ear")
    if rule_noend:
        notes.append(f"{len(rule_noend)} rule lines do not end in punctuation (e.g. {short(rule_noend[0][2], 50)})")
    if not problems:
        out.append("  Punctuation looks clean.")
    return problems, notes, out


def read_files(paths):
    files = []
    for p in paths:
        with open(p, encoding="utf-8") as fh:
            files.append((p, fh.read().splitlines()))
    return files


def line_words(line):
    if line.lstrip().startswith("#"):
        return 0  # headings are not narrated
    return len(WORD.findall(line))


def count_words(lines):
    return sum(line_words(l) for l in lines)


def to_num(token):
    token = token.lower()
    return int(token) if token.isdigit() else NUM_WORDS.get(token)


def match_reveal(line):
    """Return (rule number, rule text) if this line prints a rule, else (None, None)."""
    if line.lstrip().startswith("#"):
        return None, None
    m = LIST_LINE.match(line)
    if m:
        n = int(m.group(1))
        if 1 <= n <= MAX_RULE:
            return n, m.group(2).strip().strip("*").strip()
    m = RULE_LINE.match(line)
    if m:
        n = to_num(m.group(1))
        text = m.group(2).strip().strip("*").strip()
        if n and 1 <= n <= MAX_RULE and len(text.split()) >= 3:
            return n, text
    return None, None


def norm(text):
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]+", "", text.lower())).strip()


BARE_RULE = re.compile(
    r"^\s*(?:>\s*)*(?:\*\*)?rule\s+(?:number\s+|no\.?\s*|#)?(\d{1,2}|[a-z]+(?:[- ][a-z]+)?)\s*[.:,]?\s*(?:\*\*)?\s*$",
    re.IGNORECASE,
)


def scan(files):
    """One pass over the story. Returns (reveals, refs, total_words).
    reveals: list of dicts (num, text, path, pos); refs: list of (num, pos).
    A line holding only "Rule number four." counts as a reveal whose text is the next non-empty line."""
    reveals, refs, pos = [], [], 0
    for path, lines in files:
        for idx, line in enumerate(lines):
            n, text = match_reveal(line)
            if n is None:
                m = BARE_RULE.match(line)
                if m:
                    k = to_num(m.group(1))
                    nxt = next((l.strip() for l in lines[idx + 1:] if l.strip()), "")
                    if k and 1 <= k <= MAX_RULE and len(nxt.split()) >= 3:
                        n, text = k, nxt
            if n is not None:
                reveals.append({"num": n, "text": text, "path": os.path.basename(path), "pos": pos})
            else:
                for m in RULE_REF.finditer(line):
                    r = to_num(m.group(1))
                    if r and 1 <= r <= MAX_RULE:
                        refs.append((r, pos))
            pos += line_words(line)
    return reveals, refs, pos


def fmt_time(minutes):
    secs = int(round(minutes * 60))
    h, rem = divmod(secs, 3600)
    m, sec = divmod(rem, 60)
    return f"{h}:{m:02d}:{sec:02d}" if h else f"{m}:{sec:02d}"


def pct(pos, total):
    return pos / total * 100 if total else 0.0


def short(text, n=56):
    return text if len(text) <= n else text[: n - 3] + "..."


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("files", nargs="+", help="chapter or script markdown files, in order")
    ap.add_argument("--rules", type=int, help="expected number of rules revealed in total")
    ap.add_argument("--target", type=int, help="target total word count")
    ap.add_argument("--wpm", type=int, default=None,
                    help="narration words per minute (default 150; 170 in announced mode)")
    ap.add_argument("--mode", choices=["drip", "hybrid", "upfront", "announced"], default="drip",
                    help="how rules are meant to be revealed (default drip; announced = "
                         "second-person survival guide)")
    ap.add_argument("--rule-range", default=None, metavar="A-B",
                    help="rules expected in THIS file, e.g. 4-7 for part 2 of a two-part script "
                         "(--rules is then the total count announced in part 1)")
    ap.add_argument("--max-gap-pct", type=float, default=None,
                    help="longest allowed stretch (%% of story) without a new rule; "
                         "default 20 for drip, 30 for hybrid, raised automatically "
                         "when few rules are left to drip (short stories)")
    args = ap.parse_args()

    if args.wpm is None:
        args.wpm = 170 if args.mode == "announced" else 150
    files = read_files(args.files)
    problems, notes = [], []
    lo, hi = 1, args.rules
    if args.rule_range:
        try:
            lo, hi = (int(x) for x in args.rule_range.split("-"))
        except ValueError:
            ap.error("--rule-range must look like 4-7")
    continuation = lo > 1

    # ---- LENGTH ------------------------------------------------------------
    print("LENGTH")
    total, clock = 0, 0.0
    for path, lines in files:
        n = count_words(lines)
        print(f"  {path}: {n:,} words, starts at {fmt_time(clock)}")
        total += n
        clock += n / args.wpm
    print(f"  TOTAL: {total:,} words, about {fmt_time(clock)} narrated at {args.wpm} wpm")
    if args.target:
        drift = (total - args.target) / args.target * 100
        status = "ok" if abs(drift) <= 5 else "OUT OF RANGE"
        print(f"  target {args.target:,}: {drift:+.1f}% ({status})")
        if status != "ok":
            problems.append(f"word count is {drift:+.1f}% from the target")

    reveals, refs, total = scan(files)

    # ---- REVEAL SCHEDULE ---------------------------------------------------
    print(f"\nRULE REVEALS (mode: {args.mode})")
    first, reprints = {}, []
    for r in reveals:
        if r["num"] not in first:
            first[r["num"]] = r
        else:
            reprints.append(r)

    if not first:
        print("  No revealed rules found. Print each rule on its own line, e.g.")
        print("  '> **7.** Do not open the cold room.' or '7. Do not ...' or 'Rule 7: Do not ...'.")
        problems.append("no revealed rules found")
        pp, pn, pout = punctuation_report(files)
        print("\n".join(pout))
        problems += pp
        notes += pn
        print("\nSUMMARY")
        for p in problems:
            print(f"  - {p}")
        return 0

    ordered = sorted(first.values(), key=lambda r: r["pos"])
    print("  Rule  Where             ~%     Time    Text")
    for r in ordered:
        t = fmt_time(r["pos"] / args.wpm)
        print(f"  {r['num']:>3}   {r['path'][:16]:<16} {pct(r['pos'], total):>4.0f}%  {t:>7}   {short(r['text'])}")

    n_found = len(first)
    expected = hi or max(first)
    want = set(range(lo, expected + 1))
    spec = (f"rules {lo}-{expected}" if args.rule_range else (f"{args.rules}" if args.rules else ""))
    print(f"\n  Revealed: {n_found} distinct rules" + (f" (expected {spec})." if spec else "."))
    missing = sorted(want - set(first))
    extra = sorted(n for n in first if n not in want)
    if (args.rules or args.rule_range) and (missing or extra):
        if missing:
            problems.append(f"rules never revealed: {missing}")
        if extra:
            problems.append(f"rules revealed outside the expected range {lo}-{expected}: {extra}")
        print(f"  MISMATCH: missing {missing or 'none'}, extra {extra or 'none'}.")
    elif missing:
        problems.append(f"gaps in rule numbering: {missing}")
        print(f"  Gaps in numbering: {missing}")
    else:
        print("  Count matches." if (args.rules or args.rule_range) else "  Numbering is contiguous.")

    order = [r["num"] for r in ordered]
    if order != sorted(order):
        notes.append(f"rules first appear out of numeric order: {order} (fine if deliberate, e.g. a torn page)")

    for r in reprints:
        old = first[r["num"]]
        if norm(r["text"]) != norm(old["text"]):
            notes.append(
                f"rule {r['num']} re-printed at ~{pct(r['pos'], total):.0f}% with changed wording "
                f"(amendment?): \"{short(r['text'], 50)}\""
            )

    # ---- PACING ------------------------------------------------------------
    print("\n  Visible by:")
    marks = (10, 25, 50, 75, 100)
    row = []
    for m in marks:
        c = sum(1 for r in ordered if pct(r["pos"], total) <= m)
        row.append(f"{m}%: {c}")
    print("    " + "   ".join(row))

    positions = [r["pos"] for r in ordered]
    gaps = []
    for a, b, ra, rb in zip(positions, positions[1:], ordered, ordered[1:]):
        gaps.append((pct(b - a, total), ra["num"], rb["num"], pct(a, total)))
    tail = pct(total - positions[-1], total)
    longest = max(gaps, default=(0, 0, 0, 0))
    print(f"    Longest stretch with no new rule: {longest[0]:.0f}% of the story "
          f"(between rules {longest[1]} and {longest[2]}, from ~{longest[3]:.0f}%)")
    print(f"    Last new rule appears at ~{pct(positions[-1], total):.0f}% ({tail:.0f}% of the story follows it)")

    opening_n = sum(1 for r in ordered if pct(r["pos"], total) <= OPENING_WINDOW_PCT)
    print(f"    Opening set (first {OPENING_WINDOW_PCT}%): {opening_n} of {n_found} rules "
          f"({opening_n / n_found * 100:.0f}%)")

    if args.mode in ("drip", "hybrid"):
        limit = max(3, math.ceil(FRONT_LOAD_LIMIT[args.mode] * n_found))
        if n_found > 3 and opening_n > limit:
            problems.append(
                f"front-loaded for {args.mode}: {opening_n} of {n_found} rules appear in the first "
                f"{OPENING_WINDOW_PCT}% (limit {limit}). Move some to later reveal scenes."
            )
        if n_found >= 4 and opening_n < 2:
            problems.append("thin opening: fewer than 2 rules in the first "
                            f"{OPENING_WINDOW_PCT}% (open with a hook set of 3-6)")
        if args.max_gap_pct is not None:
            max_gap = args.max_gap_pct
        else:
            # few rules left to drip (short stories) means naturally longer gaps:
            # allow 1.5x the average spacing of the rules after the opening set
            remaining = max(1, n_found - opening_n)
            max_gap = max(DEFAULT_MAX_GAP[args.mode], 1.5 * (100 - OPENING_WINDOW_PCT) / remaining)
        # a gap that ends in a last-scene reveal is a deliberate quiet final act
        checked = [g for g in gaps if pct(first[g[2]]["pos"], total) < LAST_LINE_PCT]
        worst = max(checked, default=(0, 0, 0, 0))
        if worst[0] > max_gap:
            problems.append(
                f"drip stalls: {worst[0]:.0f}% of the story with no new rule "
                f"(between rules {worst[1]} and {worst[2]}; limit {max_gap:.0f}%)"
            )
        if len(checked) < len(gaps):
            notes.append("the final rule lands in the last "
                         f"{100 - LAST_LINE_PCT}% of the story; the quiet stretch before it is exempt from the stall check")
        if pct(positions[-1], total) < LATE_REVEAL_PCT and n_found > opening_n:
            problems.append(
                f"drip dries up early: the last new rule appears at ~{pct(positions[-1], total):.0f}% "
                f"(aim for after {LATE_REVEAL_PCT}%, ideally in the last scene)"
            )
        window = total * BUNCH_WINDOW_PCT / 100
        for r in ordered:
            if pct(r["pos"], total) <= OPENING_WINDOW_PCT:
                continue
            c = sum(1 for q in ordered if r["pos"] <= q["pos"] <= r["pos"] + window)
            if c > 3:
                problems.append(
                    f"reveal dump: {c} rules appear within {BUNCH_WINDOW_PCT}% of the story "
                    f"starting at ~{pct(r['pos'], total):.0f}% (rule {r['num']}); spread them out"
                )
                break
    elif args.mode == "announced":
        # 1. count announced before rule 1 (first parts only)
        first_pos = ordered[0]["pos"]
        if not continuation:
            total_rules = args.rules or expected
            words_txt = COUNT_WORDS.get(total_rules, str(total_rules))
            announce = re.compile(r"\b(?:%s|%d)\s+rules\b" % (re.escape(words_txt), total_rules), re.IGNORECASE)
            found_at = None
            run = 0
            for path, lines in files:
                for line in lines:
                    if announce.search(line):
                        found_at = run
                        break
                    run += line_words(line)
                if found_at is not None:
                    break
            if found_at is None:
                problems.append(f"the hook/pivot never announces the count (expected a phrase like "
                                f"\"there are {words_txt} rules\")")
            else:
                print(f"    Count announced at ~{pct(found_at, total):.0f}% (word {found_at}).")
                if found_at > first_pos:
                    problems.append("the rule count is announced after rule 1 appears; announce it in the pivot line")
                if pct(found_at, total) > ANNOUNCE_MAX_PCT and len(files) == 1:
                    problems.append(f"the count is announced too late (~{pct(found_at, total):.0f}%); "
                                    "tighten the hook and setup")
            if pct(first_pos, total) > 50:
                problems.append(f"rule 1 appears at ~{pct(first_pos, total):.0f}%; cut setup so the rules have room")
            elif pct(first_pos, total) < 8:
                notes.append("rule 1 appears in the first 8%: is there a hook, anchor and trusted figure before it?")
        # 2. beat length
        beats = [(a["num"], b["pos"] - a["pos"]) for a, b in zip(ordered, ordered[1:])]
        thin = [(n, w) for n, w in beats if w < MIN_BEAT_WORDS]
        fat = [(n, w) for n, w in beats if w > MAX_BEAT_WORDS]
        if beats:
            avg = sum(w for _, w in beats) / len(beats)
            print(f"    Rule beats (rule line to next rule line): avg {avg:.0f} words; "
                  + ", ".join(f"{n}:{w}" for n, w in beats))
        if thin:
            problems.append("rule beats under %d words (no room for a scene): %s"
                            % (MIN_BEAT_WORDS, ", ".join(f"rule {n} ({w})" for n, w in thin)))
        if fat:
            notes.append("rule beats over %d words: %s" % (MAX_BEAT_WORDS, ", ".join(f"rule {n} ({w})" for n, w in fat)))
        # 3. room for climax + epilogue (only the part that holds the final rule)
        is_last_part = (not args.rules) or (hi == args.rules)
        if is_last_part:
            left = 100 - pct(positions[-1], total)
            print(f"    After the last rule: {left:.0f}% of the story (climax + epilogue).")
            if left < MIN_AFTER_LAST_PCT:
                problems.append(f"only {left:.0f}% of the story follows the last rule; the climax and epilogue need "
                                f"at least {MIN_AFTER_LAST_PCT}%")
        else:
            notes.append("this part ends before the final rule: confirm it stops mid-tension on a cliffhanger line")
        # 4. quick hook check
        with_first = [l for _, ls in files[:1] for l in ls if l.strip() and not l.lstrip().startswith("#")]
        if with_first and not continuation:
            opener = with_first[0].strip()
            if not re.match(r"^(if|when|at\s+\d)", opener, re.IGNORECASE):
                notes.append("the script does not open with an If/When warning or a clock time; check the hook shape")
    else:  # upfront
        if opening_n < 0.9 * n_found:
            problems.append(
                f"mode is upfront but only {opening_n} of {n_found} rules appear in the first "
                f"{OPENING_WINDOW_PCT}%; print the full list in chapter 1 or switch to --mode drip"
            )

    # ---- NAMED BEFORE / AFTER REVEAL --------------------------------------
    early = {}
    after = {n: 0 for n in first}
    for n, pos in refs:
        if n not in first:
            early.setdefault(n, []).append(("never", pos))
        elif pos < first[n]["pos"]:
            early.setdefault(n, []).append(("before", pos))
        else:
            after[n] += 1

    print("\nNAMED IN STORY (by number, outside the reveal lines)")
    for n in sorted(first):
        r = first[n]
        flag = ""
        if after[n] == 0 and pct(r["pos"], total) < LAST_LINE_PCT and args.mode != "announced":
            flag = "   <-- never named after its reveal; confirm it is tested"
        print(f"  {n:>3}. x{after[n]}  {short(r['text'], 50)}{flag}")
    silent = [n for n in sorted(first) if after[n] == 0 and pct(first[n]["pos"], total) < LAST_LINE_PCT]
    if silent and args.mode != "announced":
        problems.append(f"rules never named after their reveal: {silent}")
    elif silent:
        notes.append("announced mode: rules are tested inside their own beat, so 'never named again' is expected; "
                     "just confirm each beat has a scene, a consequence image and a button line")

    if early:
        print("\nNAMED BEFORE THEY WERE REVEALED")
        for n in sorted(early):
            where = ", ".join(f"~{pct(p, total):.0f}%" for _, p in early[n][:3])
            when = f"revealed at ~{pct(first[n]['pos'], total):.0f}%" if n in first else "never revealed"
            print(f"  rule {n}: named at {where}, {when}")
        problems.append(
            "rules named by number before their reveal: "
            f"{sorted(early)} (the narrator can't cite a rule the audience hasn't seen; "
            "ignore if it is a deliberate torn page or redaction)"
        )

    # ---- PUNCTUATION -------------------------------------------------------
    pp, pn, pout = punctuation_report(files)
    print("\n".join(pout))
    problems += pp
    notes += pn

    # ---- SUMMARY -----------------------------------------------------------
    print("\nSUMMARY")
    if problems:
        for p in problems:
            print(f"  - {p}")
        print("  (A rule can be tested without being named by number; check these by reading.)")
    else:
        print("  No issues flagged. Still do the reading checks in SKILL.md step 5.")
    for n in notes:
        print(f"  note: {n}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
