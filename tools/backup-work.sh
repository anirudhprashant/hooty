#!/usr/bin/env bash
# Back up work/ (the facts, lesson drafts and simulation matches that are not in the public repo, because they derive from the
# NCERT textbooks) to the PRIVATE repo anirudhprashant/hooty-work. It uses its own git folder outside the project, so the
# public repo's rules are untouched. Safe to run any time; does nothing when nothing changed. publish.py runs it after each publish.
#   tools/backup-work.sh
set -u
# A shell that sourced hooty-env/env.sh (or an earlier backup) carries GIT_DIR/GIT_WORK_TREE, and then
# `git worktree list` below answers for that repo instead of this one. Start from a clean slate.
unset GIT_DIR GIT_WORK_TREE
# The lane worktrees reach work/ through a symlink to the main repo, so `$(dirname $0)/../work` resolves to
# a symlink in three of the five lanes. Running the backup with that path made git record EVERY entry as a
# symlink to /home/ubuntu/agent-workspace/hooty-build/work/... (24,461 "changed" files, none of them
# content), so the off-box copy restored to a tree of dangling links while the log said it had saved 24,461
# files. Resolve to the real directory: the backup is only worth anything if the files are in it.
#
# A lane's work/ is a REAL directory of 58 per-book symlinks (not a symlink itself), so readlink -f returns
# the lane copy and the same accident happened again on 30 Nov from shift/teach: 27,526 files became 58
# links. Always back up the main worktree's work/, whatever tree the command ran from.
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MAIN="$(git -C "$ROOT" worktree list --porcelain 2>/dev/null | awk 'NR==1{sub(/^worktree /,""); print}')"
WORK_TREE="$(readlink -f "${MAIN:-$ROOT}/work")"
# Belt and braces: a top-level of symlinks is a lane's link farm, never the tree to archive.
if [ "$(find "$WORK_TREE" -maxdepth 1 -type l 2>/dev/null | wc -l)" -gt 10 ]; then
  echo "backup-work: $WORK_TREE is a link farm $(find "$WORK_TREE" -maxdepth 1 -type l | wc -l) links; not archiving it" >&2
  exit 1
fi
export GIT_DIR="${HOOTY_WORK_GIT:-$HOME/.hooty-work.git}" GIT_WORK_TREE="$WORK_TREE"
# The systemd units export HOOTY_WORK_GIT; a manual publish from a plain shell does not. Look where the private repo
# actually lives before giving up, which is how drafts sat unbacked until someone noticed.
if [ ! -d "$GIT_DIR" ] && [ -d "$HOME/agent-workspace/hooty-env/hooty-work.git" ]; then
  export GIT_DIR="$HOME/agent-workspace/hooty-env/hooty-work.git"
fi
[ -d "$GIT_DIR" ] || { echo "backup-work: no $GIT_DIR (see tools/backup-work.sh header)"; exit 0; }
cd "$GIT_WORK_TREE" || exit 0
git add -A >/dev/null 2>&1
# A path the repo already tracks as a symlink, but which is a real file now, has to be re-added by name:
# on 28 Nov `git add -A` answered nothing for `PLAYBOOK.md`, `LOOP.md` and `TEAM.md`, so the commit
# claimed "27,365 changed" while the off-box copy held 70 entries, 59 of them absolute-path links.
git ls-files -s | awk '$1=="120000"{print $4}' | while IFS= read -r p; do
  if [ -f "$p" ] && [ ! -L "$p" ]; then git add -f -- "$p"; fi
done
links=$(git ls-files -s | awk '$1=="120000"' | wc -l)
if git diff --cached --quiet; then
  echo "backup-work: nothing new${links:+ (still $links symlinked path(s) in the repo — check)}"
  exit 0
fi
n=$(git diff --cached --name-only | wc -l)
git commit -q -m "Back up working files ($n changed) $(date '+%Y-%m-%d %H:%M')" || exit 0
if git push -q origin main 2>/tmp/backup-work.err; then echo "backup-work: $n files saved to the private repo"; else echo "backup-work: push failed: $(head -c 120 /tmp/backup-work.err)"; fi
