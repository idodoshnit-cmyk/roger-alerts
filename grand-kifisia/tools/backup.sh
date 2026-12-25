#!/bin/bash
# Commit and push the Grand Kifisia folder (this repo folder is now the working copy itself).
# Usage: bash tools/backup.sh "<label>"   — commits everything under grand-kifisia/ (npm/, shots/ are ignored) on the current branch.
set -e
cd "$(dirname "$0")/.."
DIR=$(basename "$PWD")
cd ..
git add "$DIR"
git commit -q -m "Grand Kifisia: ${1:-backup}" || { echo "nothing to commit"; exit 0; }
BR=$(git rev-parse --abbrev-ref HEAD)
for i in 1 2 3 4; do git push -q -u origin "$BR" && break || sleep $((i*4)); done
git log --oneline | head -1
