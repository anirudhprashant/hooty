# Muse critics — standing branch

This branch collects validated question-critic fixes from five local prep lanes
(critic-english, critic-hindi, critic-science, critic-maths, critic-sst).
Each lane works locally in its own worktree on `shift/<lane>`, validated by
`tools/question-audit.py` and `tools/ownership-gate.py`. A daily shipper
collects the unshipped lane files and lands them here in one snapshot commit
for review before merging to `main`.
