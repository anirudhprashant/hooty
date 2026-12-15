#!/usr/bin/env python3
"""Apply work/<book>/chNN/images.json to the pack when assemble-pack cannot run (missing sources index).

Usage: python3 tools/apply-images-direct.py <pack-id> [--dry]
Sets (or clears) topicScene/sceneAlt/sceneCaption/sceneCredit on lessons exactly as assemble-pack does,
for every chapter that has an images.json. Safe to re-run.
"""
import glob, json, os, sys

B = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, f'{B}/tools')
from subjects import SUBJECTS

DRY = '--dry' in sys.argv
packs = [a for a in sys.argv[1:] if not a.startswith('--')]
if not packs:
    packs = [v['pack'] for v in SUBJECTS.values()]
work_of = {v['pack']: v['work'] for v in SUBJECTS.values()}

changed_total = 0
for pack in packs:
    if pack not in work_of:
        print('unknown pack', pack); continue
    pf = f'{B}/public/content/packs/{pack}/pack.json'
    if not os.path.exists(pf):
        print('no pack', pack); continue
    d = json.load(open(pf)); work = f"{B}/{work_of[pack]}"
    changed = 0
    for u in d['units']:
        for c in u['chapters']:
            m = c['id'].split('-')[0]
            if not m.startswith('ch') or not m[2:].isdigit():
                continue
            img_path = f'{work}/ch{int(m[2:]):02d}/images.json'
            if not os.path.exists(img_path):
                continue
            imgs = json.load(open(img_path))
            media = f'{B}/public/content/packs/{pack}'
            own = lambda v: v if isinstance(v, dict) and v.get('file') else None
            # same rule as assemble-pack (#423/#424): a picture belongs to its own lesson; only an explicit
            # `"share": true` chapter-wide picture fills a lesson that has no entry at all, and `"none"` refuses
            shared = next((v for k, v in sorted(imgs.items())
                           if k != 'boss' and own(v) and v.get('share') and os.path.exists(f"{media}/{v['file']}")), None)
            for lesson in c['lessons'] + [c['boss']]:
                key = 'boss' if lesson is c['boss'] else lesson['id'].split('-l')[-1]
                if key in imgs:
                    im = own(imgs[key])
                    if im and not os.path.exists(f"{media}/{im['file']}"):
                        im = None
                else:
                    im = shared
                if not im:
                    if any(k in lesson for k in ('topicScene', 'sceneAlt', 'sceneCaption', 'sceneCredit')):
                        for k in ('topicScene', 'sceneAlt', 'sceneCaption', 'sceneCredit'):
                            lesson.pop(k, None)
                        changed += 1
                    continue
                if lesson.get('topicScene') == im['file'] and lesson.get('sceneAlt') == im.get('alt') \
                        and lesson.get('sceneCaption') == im.get('caption') and lesson.get('sceneCredit') == im.get('credit'):
                    continue
                lesson.update({'topicScene': im['file'], 'sceneAlt': im['alt'], 'sceneCaption': im['caption'], 'sceneCredit': im['credit']})
                changed += 1
    if changed and not DRY:
        json.dump(d, open(pf, 'w'), indent=1, ensure_ascii=False)
    print(f'{pack}: {changed} lesson(s) would update' if DRY else f'{pack}: {changed} lesson(s) updated')
    changed_total += changed

print('total', changed_total, '(dry run)' if DRY else '')
