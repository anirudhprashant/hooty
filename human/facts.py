#!/usr/bin/env python3
"""Numbers for human/index.html, measured from the repo on every render.

Nothing here is typed by hand. If a number in the doc is wrong, it is because
the repo is in a state this file could not read, which prints as 0 or "?".
"""
from __future__ import annotations

import json
import subprocess
from collections import Counter, defaultdict
from pathlib import Path

QUIZ = {"mcq", "truefalse", "fillblank", "matchpairs", "dragorder"}


def _git(root: Path, *args: str) -> str:
    try:
        r = subprocess.run(["git", *args], cwd=root, capture_output=True, text=True, timeout=20)
        return r.stdout.strip()
    except Exception:
        return ""


def facts(root: Path) -> dict:
    packs_dir = root / "public" / "content" / "packs"
    index = json.loads((root / "public" / "content" / "index.json").read_text())

    chapters = lessons = tests = questions = 0
    types: Counter = Counter()
    sims: Counter = Counter()
    langs: Counter = Counter()
    by_grade: dict[str, set] = defaultdict(set)

    for pf in sorted(packs_dir.glob("*/pack.json")):
        d = json.loads(pf.read_text())
        langs[d.get("language") or "?"] += 1
        g = str(d.get("grade") or "?")
        by_grade[g].add(d.get("subject") or "?")
        for unit in d.get("units", []):
            for ch in unit.get("chapters", []):
                chapters += 1
                for les in ch.get("lessons", []):
                    lessons += 1
                    if str(les.get("id", "")).endswith(("-exam", "-boss")):
                        tests += 1
                    for act in les.get("activities", []):
                        t = act.get("type")
                        types[t] += 1
                        if t in QUIZ:
                            questions += 1
                        if t == "explore" and act.get("widget"):
                            sims[act["widget"]] += 1

    audio = {"keys": []}
    man = root / "public" / "audio" / "manifest.json"
    if man.exists():
        audio = json.loads(man.read_text())

    build = {}
    bj = root / "public" / "content" / "build.json"
    if bj.exists():
        build = json.loads(bj.read_text())

    defects: list = []
    defects_note = "no register file yet"
    df = root / "work" / "qa" / "defects.json"
    if df.exists():
        try:
            dd = json.loads(df.read_text())
            items = dd if isinstance(dd, list) else dd.get("defects", [])
            defects = [x for x in items if x.get("state") not in ("verified", "closed", "done")]
            defects_note = str(len(defects))
        except Exception:
            defects = []
            defects_note = "register unreadable"

    grades = sorted(by_grade, key=lambda x: int(x) if x.isdigit() else 99)
    coverage = [
        [f"Class {g}", ", ".join(sorted(by_grade[g]))] for g in grades
    ]

    engine = sorted(p.stem for p in (root / "public" / "engine" / "core").glob("*.js"))
    activity_files = sorted(p.stem for p in (root / "public" / "engine" / "activities").glob("*.js"))
    tools = sorted(p.name for p in (root / "tools").glob("*") if p.suffix in (".py", ".mjs", ".sh", ".js"))

    values = {
        "books": ("books live", len(index.get("packs", []))),
        "chapters": ("chapters", chapters),
        "lessons": ("lessons", lessons),
        "questions": ("questions", questions),
        "sim_kinds": ("kinds of simulation", len(sims)),
        "sim_cards": ("simulation cards", sum(sims.values())),
        "audio": ("audio clips", len(audio.get("keys", []))),
        "tests": ("chapter tests", tests),
        "tools": ("build tools", len(tools)),
        "engine_modules": ("engine modules", len(engine)),
        "commits": ("commits", int(_git(root, "rev-list", "--count", "HEAD") or 0)),
        "build_sha": ("build", build.get("commit", "?")),
        "build_at": ("built at", (build.get("built_at") or "?")[:16].replace("T", " ")),
    }

    groups = [
        {
            "title": "what the 43 books cover",
            "rows": coverage,
        },
        {
            "title": "how the app is put together",
            "rows": [
                ["activity kinds", ", ".join(sorted(k for k in types if k))],
                ["engine modules", ", ".join(engine)],
                ["activity files", ", ".join(activity_files)],
                ["languages in the packs", ", ".join(f"{k} ({v} books)" for k, v in langs.items())],
                ["open defects on the register", defects_note],
            ],
        },
    ]

    return {"values": values, "groups": groups}
