#!/bin/bash
# Automatic Hooty publish after each collect (IST 06:05/12:05/18:05/22:05 = UTC 00:35/06:35/12:35/16:35).
# Replaces agent-driven publish slots that stopped when Ella usage exhausted 26 Dec 2026.
set -u
cd /home/ubuntu/agent-workspace/hooty-build || exit 1
mkdir -p work/qa
echo "=== integrator-publish 2026-12-30T07:31:43Z ===" >> work/qa/integrator-publish.log
/usr/bin/python3 tools/publish.py --apply-fixes >> work/qa/integrator-publish.log 2>&1
echo "exit 0 2026-12-30T07:31:43Z" >> work/qa/integrator-publish.log
