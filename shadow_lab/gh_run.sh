#!/bin/bash
# George 2026-12-01 (user approved): the SHADOW LAB on GitHub, so it never dies with the chat container.
# SENDS NOTHING: this job gets no secrets and no issues permission; shadow_live.py also disables live.send.
# The mode follows the New York clock, so any extra/queued run just does the right thing:
#   before 13:30 ET -> morning: watch live until 14:00 ET (GitHub stops a job after 6 h), then save
#   13:30-16:30 ET  -> afternoon: resume (missed candles are replayed), watch to the last entry,
#                      after 16:10 ET backfill + end-of-day scoring (shadow_eod, limit_check, board_eod)
# Results live on branch shadow-data under shadow/YYYY-MM-DD/ and are pushed every 10 minutes.
set -u
REPO=$(pwd)
DAY=$(TZ=America/New_York date +%F)
DOW=$(TZ=America/New_York date +%u)
HM=$(TZ=America/New_York date +%H%M)
[ "$DOW" -ge 6 ] && { echo "weekend, nothing to do"; exit 0; }
BASE=/mnt/project-files/trading-bot
sudo mkdir -p $BASE/shadow $BASE/research /tmp/claude-0 && sudo chown -R "$(id -u)" /mnt/project-files /tmp/claude-0
cp shadow_lab/*.py shadow_lab/exit_clones.csv $BASE/shadow/ && cp shadow_lab/news_feed.py $BASE/research/
ln -sfn "$REPO" /tmp/claude-0/ra
mkdir -p $BASE/research/data/news $BASE/data/news

# results branch, checked out in its own folder
DATA=/tmp/shadow-data
git config --global user.name "roger-shadow"; git config --global user.email "roger-shadow@users.noreply.github.com"
if git ls-remote --exit-code --heads origin shadow-data >/dev/null 2>&1; then
  git worktree add -q $DATA origin/shadow-data && git -C $DATA checkout -q -B shadow-data
else
  git worktree add -q --orphan -b shadow-data $DATA 2>/dev/null || { git worktree add -q -b shadow-data $DATA && git -C $DATA rm -rq . ; }
fi
OUT=$BASE/shadow/$DAY
mkdir -p $DATA/shadow/$DAY && rm -rf $OUT && ln -sfn $DATA/shadow/$DAY $OUT
if [ -f $OUT/board.csv ]; then echo "today's board is already done"; exit 0; fi

save() {
  cd $DATA && git add -A shadow && git commit -qm "shadow $DAY $(TZ=America/New_York date +%H:%M) ET" || true
  for i in 1 2 3 4; do git pull -q --rebase -X theirs origin shadow-data 2>/dev/null; git push -q origin shadow-data && break; sleep $((i*5)); done
  cd $REPO
}
strat() {   # strategy bots 33+ (user 12-03): every 10 min during the session, own rules, sends nothing
  git -C $REPO fetch -q origin main 2>/dev/null && for f in $(git -C $REPO ls-tree --name-only origin/main shadow_lab/ | grep -E 'shadow_lab/(batch_[0-9]+\.py|batch_common\.py|conds_[0-9]+\.py|top_mail\.py|uncapped\.py|bot_numbers\.csv|bot_check\.py|tuned_clones_[0-9]+\.csv|committee\.py|committee_methods\.csv|bot_live_from\.csv)$'); do git -C $REPO show origin/main:$f > $BASE/shadow/.tmp_f && mv $BASE/shadow/.tmp_f $BASE/shadow/$(basename $f); done  # 12-08: batches added after the run started
  local hm=$(TZ=America/New_York date +%H%M)
  if [ "$hm" -ge 0935 ] && [ "$hm" -le 1615 ]; then (cd /tmp && timeout 480 python3 $BASE/shadow/strat_bots.py $OUT --live > /dev/null 2>&1; if [ "$hm" -ge 1031 ] && [ "$hm" -le 1036 ]; then for i in $(seq 1 40); do [ -f /tmp/early_bk.lock ] || break; sleep 1; done; DISPATCH_TOKEN=$DISPATCH_TOKEN timeout 100 python3 $BASE/shadow/early_pass.py $OUT 10:30 --standin --tag _1032 >> $OUT/early_1032.txt 2>&1; fi; DISPATCH_TOKEN=$DISPATCH_TOKEN timeout 60 python3 $BASE/shadow/dipch_mail.py $OUT >> /tmp/dipch_mail.log 2>&1; timeout 300 python3 $BASE/shadow/combo_bots.py $OUT --live > /dev/null 2>&1; DISPATCH_TOKEN=$DISPATCH_TOKEN timeout 60 python3 $BASE/shadow/top_mail.py $OUT >> /tmp/top_mail.log 2>&1; timeout 300 python3 $BASE/shadow/guide_bots.py $OUT --live > /dev/null 2>&1; DISPATCH_TOKEN=$DISPATCH_TOKEN timeout 60 python3 $BASE/shadow/top_mail.py $OUT >> /tmp/top_mail.log 2>&1; timeout 120 python3 $BASE/shadow/uncapped.py $OUT > /dev/null 2>&1; timeout 120 python3 $BASE/shadow/bot_check.py $OUT > /dev/null 2>&1); fi  # combos 45-92 (12-05)
}
# 12-09 (audit: lab emails reached the user 8-13 min after the entry candle): cycles every 5 min, 2 min 15 s after each 5-min candle
# opens (the previous candle is final on Yahoo by then; top_mail needs entry+2 min) instead of a free-running 10-min sleep
# 12-15 FAST pass LIVE (user 12-15 13:01Z: email at most 1 min after the decision; the DIPCH decision is final when the 10:25 candle closes
# at 10:30:00): one early pass at 10:30:20 ET with its own fresh Yahoo fetch, SENDS the 10:30 emails. The 10:32 early pass stays the
# fallback (skips tickers in top_sent.txt) and checks the fast emails (cancel / label / price corrections, top_mail).
# 12-16 (user 16:35Z: within ~35 s; coordinator OK 12-15 16:36Z): (1) 10:29:00 a dipch_email "mailbox wait" run is dispatched by this
# job, so the fast pass's email needs no runner start; (2) --standin: every candidate without a 10:30 candle yet gets a stand-in row, so
# the cap ranking sees all candidates (A78); (3) a DRY probe at 10:30:05 logs the 5-s-old 10:25 candles and its signals (audit (a):
# the send stays at 10:30:20 until 3 days show no DIPCH flip between a 10:30:05 fetch and the final bars).
# 12-15 17:06Z USER: when the fast email does not go out, backups at 10:31:30, 10:31:40, 10:32:00 (same fast pass, fresh fetch, marked
# "גיבוי"); each skips tickers already sent. The 10:32:15 early pass stays the last fallback + the checks.
# 12-17 (user 12-16 16:21Z: no late backup emails, under a minute, else retry every 3 s): the fast pass itself re-checks every 3 s until
# 10:32:00 the tickers with no trade after 10:30 yet (sent the moment a price exists) and any failed send; it holds /tmp/early_bk.lock the
# whole time, so the 10:32 pass waits for it. The marked backup now runs only if the fast pass crashed (rc != 0).
( now=$(TZ=America/New_York date +%H%M%S); if [ "$now" -lt 102900 ]; then sleep $(( $(TZ=America/New_York date -d "10:29:00" +%s) - $(date +%s) )); \
  curl -s -o /dev/null -w "mailbox wait dispatched: HTTP %{http_code}\n" -X POST -H "Authorization: Bearer $DISPATCH_TOKEN" -H "Accept: application/vnd.github+json" \
    "https://api.github.com/repos/$GITHUB_REPOSITORY/actions/workflows/dipch_email.yml/dispatches" -d '{"ref":"main","inputs":{"mode":"wait","wait_until":"10:32:30"}}' >> $OUT/early_fast_1030.txt 2>&1; fi ) &
# 12-21 (audit (a) passed 3/3 days 12-16..18, audit C1-C4 12-18): the SENDING fast pass moves to 10:30:05 (FAST_AT); the DRY pass moves to
# 10:30:20 as a re-check (tag _recheck, logs its sets beside early_1030_*_trades.csv). A ticker the re-check finds that the fast pass did not
# send is sent by the 10:32 early pass (fallback, skips top_sent.txt) and the 10:32/10:37 checks correct labels as before.
FAST_AT=${FAST_AT:-10:30:05}; RECHECK_AT=${RECHECK_AT:-10:30:20}
( now=$(TZ=America/New_York date +%H%M%S); if [ "$now" -lt 103000 ]; then sleep $(( $(TZ=America/New_York date -d "$RECHECK_AT" +%s) - $(date +%s) )); \
  cd /tmp && EARLY_ROOT=/tmp/early_probe timeout 60 python3 $BASE/shadow/early_pass.py $OUT 10:30 --fetch --standin --dry --keep --no-mail --tag _recheck > $OUT/early_recheck_1030.txt 2>&1; fi ) &
( now=$(TZ=America/New_York date +%H%M%S); if [ "$now" -lt 103000 ]; then sleep $(( $(TZ=America/New_York date -d "$FAST_AT" +%s) - $(date +%s) )); \
  touch /tmp/early_bk.lock; cd /tmp && EARLY_ROOT=/tmp/early_fast TOPMAIL_FAST=1 TOPMAIL_MAILBOX=1 DISPATCH_TOKEN=$DISPATCH_TOKEN timeout 160 python3 $BASE/shadow/early_pass.py $OUT 10:30 --fetch --standin --keep >> $OUT/early_fast_1030.txt 2>&1; rc=$?; \
  date -u +"%H:%M:%S fast pass done rc=$rc" >> $OUT/early_fast_1030.txt; \
  if [ $rc -ne 0 ]; then EARLY_ROOT=/tmp/early_bk TOPMAIL_FAST=1 TOPMAIL_BACKUP=1 TOPMAIL_MAILBOX=1 DISPATCH_TOKEN=$DISPATCH_TOKEN timeout 25 python3 $BASE/shadow/early_pass.py $OUT 10:30 --fetch --standin --tag _bkfail >> $OUT/early_fast_1030.txt 2>&1; \
    date -u +"%H:%M:%S failsafe backup done" >> $OUT/early_fast_1030.txt; fi; rm -f /tmp/early_bk.lock; fi ) &  # 12-17 (user 12-16 16:21Z): the fast pass retries every 3 s itself (top_mail, to 10:32:00); the marked backup runs only if the fast pass crashed
( while true; do s=$(date +%s); m=$(( s / 60 + 1 )); while [ $(( m % 5 )) -ne 2 ]; do m=$(( m + 1 )); done; sleep $(( m * 60 + 15 - s )); strat; save; done ) &
SAVER=$!
# new live data types for the 12-11 overhaul (quotes 1 min, halts 5 min, news 30 min, premarket 09:31/09:46); sends nothing
(cd /tmp && python3 $BASE/shadow/collector.py $OUT > /tmp/collector.log 2>&1) &
COLL=$!
# C2 critic (12-28 month program): Nasdaq second price for each new TAKEN within ~1 min -> $OUT/second_px.csv; log only
(cd /tmp && python3 $BASE/shadow/second_px.py $OUT > /tmp/second_px.log 2>&1) &

if [ "$HM" -lt 1330 ]; then
  STOP=$(( $(TZ=America/New_York date -d "$DAY 14:00" +%s) - $(date +%s) ))
  MAXS=$(( 350*60 ))
  [ $STOP -gt $MAXS ] && STOP=$MAXS
  echo "morning mode: watch for $((STOP/60)) min"
  timeout $STOP python3 $BASE/shadow/shadow_live.py $REPO
  # queue the afternoon run ourselves (GitHub crons are unreliable); concurrency makes it start when this one ends
  curl -s -o /dev/null -w "afternoon run queued: HTTP %{http_code}\n" -X POST -H "Authorization: Bearer $DISPATCH_TOKEN" \
    -H "Accept: application/vnd.github+json" "https://api.github.com/repos/$GITHUB_REPOSITORY/actions/workflows/shadow.yml/dispatches" -d '{"ref":"main"}'
else
  echo "afternoon mode"
  [ "$HM" -lt 1530 ] && python3 $BASE/shadow/shadow_live.py $REPO
  while [ "$(TZ=America/New_York date +%H%M)" -lt 1610 ]; do sleep 60; done
  python3 $BASE/shadow/backfill_day.py
  python3 $BASE/shadow/shadow_eod.py $REPO
  (cd /tmp && python3 $BASE/shadow/limit_check.py)
  (cd /tmp && python3 $BASE/shadow/board_eod.py)
  (cd /tmp && python3 $BASE/shadow/strat_bots.py $OUT --live)
  (cd /tmp && python3 $BASE/shadow/combo_bots.py $OUT --live)
  (cd /tmp && python3 $BASE/shadow/guide_bots.py $OUT --live)
  (cd /tmp && python3 $BASE/shadow/uncapped.py $OUT)
  (cd /tmp && python3 $BASE/shadow/bot_check.py $OUT)
fi
kill $SAVER $COLL 2>/dev/null
save
echo "saved"
