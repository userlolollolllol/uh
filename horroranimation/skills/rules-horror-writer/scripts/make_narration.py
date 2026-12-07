#!/usr/bin/env python3
"""Turn a finished script into narration text and (optionally) timed captions.

Usage:
    python make_narration.py script.md --wpm 170 --timed
    python make_narration.py part1.md part2.md --out-dir export --wpm 170 --timed

Writes next to the input (or into --out-dir):
    narration.txt   headings, medium caption lines and stage directions removed;
                    rule lines become "Rule number N. Text of the rule."
                    Punctuation and quotation marks are left exactly as written.
    captions.txt    (--timed) "MM:SS  caption chunk" lines. Chunks are short (default
                    9 words max) and break only at punctuation or between sentences,
                    so every caption is a readable fragment, never a bare phrase soup.

Standard library only. Timestamps are estimates from words per minute; retime in
your editor after the voiceover exists.
"""
import argparse
import os
import re
import sys

RULE_BLOCK = re.compile(r"^\s*>\s*\*\*(\d{1,2})\.\*\*\s*(.+?)\s*$")
CAPTION_LINE = re.compile(r"^\s*>\s*\*\[")
HEADING = re.compile(r"^\s*#")
STAGE = re.compile(r"^\s*\[.*\]\s*$")
WORD = re.compile(r"[A-Za-z0-9]+(?:['\u2019-][A-Za-z0-9]+)*")


def clean_lines(text):
    out = []
    for line in text.splitlines():
        if HEADING.match(line) or CAPTION_LINE.match(line) or STAGE.match(line):
            continue
        if line.strip() in ("---", "***"):
            continue
        m = RULE_BLOCK.match(line)
        if m:
            out.append(f"Rule number {int(m.group(1))}. {m.group(2)}")
            continue
        line = re.sub(r"^\s*>\s*", "", line)          # leftover blockquote marks
        line = re.sub(r"(\*\*|__)(.*?)\1", r"\2", line)  # bold
        line = re.sub(r"(?<!\w)[*_](\S.*?\S|\S)[*_](?!\w)", r"\1", line)  # italics
        out.append(line.rstrip())
    # collapse runs of blank lines
    res, blank = [], False
    for l in out:
        if not l.strip():
            if not blank:
                res.append("")
            blank = True
        else:
            res.append(l)
            blank = False
    return res


def sentences(par):
    return [s for s in re.split(r"(?<=[.!?\u2026])[\"\u201d\u2019')]*\s+", par) if s.strip()]


def chunk(sentence, max_words):
    words = sentence.split()
    if len(words) <= max_words:
        return [sentence]
    # split at commas/colons/dashes nearest the middle until chunks fit
    parts = re.split(r"(?<=[,;:\u2014])\s+", sentence)
    chunks, cur = [], ""
    for p in parts:
        cand = (cur + " " + p).strip()
        if cur and len(cand.split()) > max_words:
            chunks.append(cur)
            cur = p
        else:
            cur = cand
    if cur:
        chunks.append(cur)
    final = []
    for c in chunks:  # hard split any chunk still too long, on word boundaries
        w = c.split()
        for i in range(0, len(w), max_words):
            final.append(" ".join(w[i:i + max_words]))
    return final


def fmt(t):
    t = int(round(t))
    return f"{t // 60:02d}:{t % 60:02d}"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("files", nargs="+", help="script files in order (one or more parts)")
    ap.add_argument("--wpm", type=int, default=170)
    ap.add_argument("--timed", action="store_true", help="also write captions.txt with estimated timestamps")
    ap.add_argument("--max-caption-words", type=int, default=9)
    ap.add_argument("--out-dir", default=None)
    args = ap.parse_args()

    out_dir = args.out_dir or os.path.dirname(os.path.abspath(args.files[0]))
    os.makedirs(out_dir, exist_ok=True)
    lines = []
    for i, f in enumerate(args.files):
        with open(f, encoding="utf-8") as fh:
            lines += clean_lines(fh.read())
        if i < len(args.files) - 1:
            lines += ["", "[PART BREAK]", ""] if len(args.files) > 1 else []
    text = "\n".join(lines).strip() + "\n"
    with open(os.path.join(out_dir, "narration.txt"), "w", encoding="utf-8") as fh:
        fh.write(text)

    words_total = len(WORD.findall(text.replace("[PART BREAK]", "")))
    print(f"narration.txt: {words_total:,} words, about {words_total / args.wpm:.1f} min at {args.wpm} wpm")

    if args.timed:
        t, rows = 0.0, []
        spw = 60.0 / args.wpm
        for par in text.split("\n\n"):
            par = par.strip()
            if not par:
                continue
            if par == "[PART BREAK]":
                rows.append(("--:--", "---- PART BREAK ----"))
                t = 0.0
                continue
            for sent in sentences(par.replace("\n", " ")):
                for c in chunk(sent, args.max_caption_words):
                    rows.append((fmt(t), c))
                    t += len(WORD.findall(c)) * spw
            t += 0.35  # paragraph pause
        with open(os.path.join(out_dir, "captions.txt"), "w", encoding="utf-8") as fh:
            for ts, c in rows:
                fh.write(f"{ts}  {c}\n")
        print(f"captions.txt: {len(rows)} caption lines (estimated times; retime after recording)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
