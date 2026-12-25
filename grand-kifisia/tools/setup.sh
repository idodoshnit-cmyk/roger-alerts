#!/bin/bash
# One-time setup for the headless test harness (tools/harness.js, tools/shot.js, tools/probe.js).
# - npm/package = three@0.147.0 (the harness answers the game's cdn.jsdelivr.net three.js requests from here)
# - playwright + chromium (pre-installed in Claude Code cloud sessions; elsewhere: npm i playwright && npx playwright install chromium)
set -e
cd "$(dirname "$0")/.."
if [ ! -f npm/package/build/three.min.js ]; then
  mkdir -p npm && (cd npm && npm pack three@0.147.0 --silent >/dev/null && tar xzf three-0.147.0.tgz && rm -f three-0.147.0.tgz)
fi
node -e "require('playwright')" 2>/dev/null && echo "playwright: ok" || echo "playwright missing: npm i playwright && npx playwright install chromium"
mkdir -p shots
echo "setup done. Boot check: node tools/probe.js   |   screenshots: node tools/shot.js test '[{\"name\":\"start\"}]'"
