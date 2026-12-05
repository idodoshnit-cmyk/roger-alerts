#!/bin/bash
# mrun.sh <prefix> <views.json> [size] [preset] [flags...] — runs mshot.js on work/mats/snap/gk3, retrying when no browser slot frees up within the harness's 40 min.
ROOT=$(cd "$(dirname "$0")/../.." && pwd);P=$1;V=$2;S=${3:-900x420};Q=${4:-medium};shift 4;LOG=$ROOT/work/mats/tmp/$P.log
cd $ROOT/tools/tex
for i in 1 2 3 4 5; do GK_DIR=${GK_SNAP:-$ROOT/work/mats/snap/gk3} GK_SHOTS=$ROOT/work/mats/shots timeout 7100 node mshot.js $P $V $S $Q "$@" > $LOG 2>&1; grep -q "slot after" $LOG && break; done
echo DONE >> $LOG
