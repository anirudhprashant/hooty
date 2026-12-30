#!/bin/bash
# Automatic Hooty publish after each collect (IST 06:05/12:05/18:05/22:05 = UTC 00:35/06:35/12:35/16:35).
set -u
cd /home/ubuntu/agent-workspace/hooty-build || exit 1
mkdir -p work/qa
echo "=== integrator-publish $(date -u +%FT%TZ) ===" >> work/qa/integrator-publish.log
/usr/bin/python3 tools/publish.py --apply-fixes >> work/qa/integrator-publish.log 2>&1
rc=$?
echo "exit $rc $(date -u +%FT%TZ)" >> work/qa/integrator-publish.log
exit $rc
