#!/usr/bin/env python3
"""Find sliders that show a child a developer's numbering instead of a word.

A slider whose positions are *choices* ("Direction: 0 forward, 1 back",
"Which bin? (0 green, 1 blue, 2 not chosen)") or whose range is short enough
that the engine hides the number (max-min <= 6, see explore.js `showVal`) tells
the child nothing about what is chosen unless the widget supplies `sliderText`,
which explore.js prints under the track.

Flags, per slider:
  enum  - the label spells out the mapping in digits
  blind - the range is short so no value shows, and no word is printed
A widget is clean only when every flagged slider has a sliderText that answers
for that key (a per-key table, or a function we cannot inspect -> assume ok).

Usage: python3 tools/slider-label-audit.py [--file public/engine/core/explorables.js]
Exit 1 if anything is flagged, so it can gate a pass.
"""
import argparse
import json
import re
import sys

PAIR = re.compile(r"\b(\d+)\s*(?:=|:)?\s*[^\d\s,)]")
# A label is a mapping from numbers to words when it spells out two or more of
# them ("0 forward, 1 back", "(1 Sun, 2 Wind, ...)") or says "0 or 1".
ENUM = re.compile(r"(?:\b\d+\s*(?:=|:)?\s*[^\d\s,)]).*(?:\b\d+\s*(?:=|:)?\s*[^\d\s,)])|\b\d+\s+or\s+\d\b")
RANGE_HINT = re.compile(r"\(\s*-?\d+\s+to\s+-?\d+\s*\)$")
TUPLE = re.compile(
    r"\[\s*'(?P<key>[\w-]+)'\s*,\s*'(?P<label>(?:[^'\\]|\\.)*)'\s*,\s*(?P<min>-?[\d.]+)\s*,\s*(?P<max>-?[\d.]+)\s*,\s*(?P<step>[\d.]+)",
    re.S,
)


def widgets(src):
    starts = [(m.start(), m.group(1)) for m in re.finditer(r"^  (\w+):\s*\{", src, re.M)]
    for i, (pos, name) in enumerate(starts):
        end = starts[i + 1][0] if i + 1 < len(starts) else len(src)
        yield name, src[pos:end]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--file", default="public/engine/core/explorables.js")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--blind", action="store_true", help="also list short-range sliders that print no word at all")
    a = ap.parse_args()
    src = open(a.file, encoding="utf-8").read()
    rows, flagged = [], 0
    for name, body in widgets(src):
        has_text = "sliderText" in body
        keys_named = set()
        if has_text:
            m = re.search(r"sliderText:\s*(?:\(([^)]*)\)|(\w+))\s*=>", body)
            if m:
                keys_named = set(re.findall(r"key\s*===\s*'([\w-]+)'", body)) | set(
                    re.findall(r"([\w-]+)\s*:", body[m.end(): m.end() + 900])
                )
        for t in TUPLE.finditer(body):
            key, label = t.group("key"), t.group("label").replace("\\'", "'")
            lo, hi = float(t.group("min")), float(t.group("max"))
            why = None
            if ENUM.search(label) and not RANGE_HINT.search(label):
                why = "enum"
            elif a.blind and hi - lo <= 6 and not has_text:
                why = "blind"
            if not why:
                continue
            covered = has_text and (not keys_named or key in keys_named)
            rows.append({"widget": name, "key": key, "label": label, "why": why,
                         "covered": bool(covered)})
            if not covered:
                flagged += 1
    if a.json:
        print(json.dumps({"flagged": flagged, "rows": rows}, ensure_ascii=False, indent=1))
    else:
        for r in rows:
            mark = "ok  " if r["covered"] else "FLAG"
            print(f"{mark} {r['widget']:14s} {r['key']:9s} [{r['why']}] {r['label']}")
        print(f"\n{len(rows)} choice sliders, {flagged} shown to a child as numbers")
    return 1 if flagged else 0


if __name__ == "__main__":
    sys.exit(main())
