#!/bin/zsh
# The scheduled run. launchd starts it every hour (see the plist /setup installs); it decides from config/settings.json
# whether this hour scouts, applies, both or neither. Run it by hand any time:
#   .claude/skills/auto-apply/run.sh            # behaves like a scheduled run at this hour
#   .claude/skills/auto-apply/run.sh now        # scout + apply right now, ignoring the hour lists
#   SKIP_APPLY=1 .claude/skills/auto-apply/run.sh now   # scout only (cheap test)
# Output: logs/<timestamp>.* next to this script. Every claude -p step adds a line to logs/usage.tsv.

SKILL_DIR="${0:A:h}"
WS="${SKILL_DIR:h:h:h}"
SETTINGS="$WS/config/settings.json"
LOG_DIR="$SKILL_DIR/logs"
LOCK="$SKILL_DIR/.run.lock"
STAMP=$(date +%Y-%m-%d_%H%M)
STARTED=$(date "+%Y-%m-%d %H:%M")
NOW="$STARTED"
HOUR=$((10#$(date +%H)))
FORCE=0; [[ "$1" == now ]] && FORCE=1

[[ -f "$SETTINGS" ]] || { echo "No config/settings.json. Run /setup first."; exit 1; }
cfg() { python3 -c 'import json,sys
d=json.load(open(sys.argv[1]))
for k in sys.argv[2].split("."): d=d[k]
print(" ".join(map(str,d)) if isinstance(d,list) else ("1" if d is True else "" if d is False else d))' "$SETTINGS" "$1" 2>/dev/null; }

CLAUDE_BIN_DIR="$(cfg claude_bin)"; CLAUDE_BIN_DIR="${CLAUDE_BIN_DIR:h}"
export PATH="$CLAUDE_BIN_DIR:$HOME/.local/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin"
mkdir -p "$LOG_DIR"
LIVE="$LOG_DIR/$STAMP.live.log"

in_hours() { [[ " $(cfg "$1") " == *" $HOUR "* ]]; }
DO_SCOUT=0; DO_APPLY=0
if (( FORCE )) || in_hours schedule.scout_hours; then DO_SCOUT=1; fi
if (( FORCE )) || in_hours schedule.apply_hours; then DO_APPLY=1; fi
[[ -n "$SKIP_APPLY" ]] && DO_APPLY=0
(( DO_SCOUT || DO_APPLY )) || exit 0

# Never two runs at once. A lock is stale only if no scout/apply session is still running.
if [[ -d "$LOCK" ]] && ! pgrep -f "claude -p /(linkedin-scout|auto-apply)" >/dev/null; then rmdir "$LOCK" 2>/dev/null; fi
if ! mkdir "$LOCK" 2>/dev/null; then echo "$(date) previous run still going, skipping" >> "$LOG_DIR/skipped.log"; exit 0; fi
trap 'rmdir "$LOCK"' EXIT

# Chrome must be open for the browser tools
if ! pgrep -xq "Google Chrome"; then echo "$(date) Chrome not running, skipping" >> "$LOG_DIR/skipped.log"; exit 0; fi

cd "$WS" || exit 1
# Every turn is seconds apart, so the 5-minute prompt cache is enough and cheaper than the 1-hour default.
export CLAUDE_CODE_PROMPT_CACHE_TTL=5m
python3 "$SKILL_DIR/archive_log.py" >> "$LOG_DIR/archive.log" 2>&1

SCOUT_MODEL=${SCOUT_MODEL:-haiku}    # the scout is one script call: Haiku is plenty and very cheap
APPLY_MODEL=${APPLY_MODEL:-sonnet}   # forms need judgement; this is where almost all usage goes
SHEET_TOOLS=("mcp__claude_ai_Google_Sheets__get_values" "mcp__claude_ai_Google_Sheets__append_values" "mcp__claude_ai_Google_Sheets__update_values")

json_field() { python3 -c 'import json,sys
try:
  v=json.load(open(sys.argv[1]))["structured_output"].get(sys.argv[2], -1); print(v)
except Exception: print(-1)' "$1" "$2"; }

ADDED=0; POSTS_NEW=0; CONNECT_DUE=0; SCOUT_BLOCKED=""
# 1. Scout. The window reaches back to the last clean scout plus 1h (min 2h, max 24h), so missed hours are caught up.
if (( DO_SCOUT )); then
  LAST_OK="$LOG_DIR/.last_scout_ok"
  WINDOW=$(python3 -c 'import sys,time,math
try: last=float(open(sys.argv[1]).read())
except Exception: last=0
print(3600*min(24,max(2,math.ceil((time.time()-last)/3600)+1)))' "$LAST_OK")
  EXTRA=""
  POSTS_BACKFILLED="$LOG_DIR/.posts_backfilled"
  if [[ -n "$(cfg features.posts_search)" ]]; then
    if [[ -f "$POSTS_BACKFILLED" ]]; then EXTRA="CHECK_POSTS=past-24h"; else EXTRA="CHECK_POSTS=past-month"; fi
  fi
  [[ -n "$(cfg features.connect_requests)" ]] && EXTRA="$EXTRA CHECK_CONNECTIONS"
  claude -p "/linkedin-scout WINDOW=$WINDOW NOW=$NOW $EXTRA" \
    --chrome --model "$SCOUT_MODEL" --permission-mode dontAsk \
    --allowedTools "mcp__claude-in-chrome" "Read" "Glob" "Grep" "${SHEET_TOOLS[@]}" \
    --output-format stream-json --verbose \
    --json-schema "$(cat "$WS/.claude/skills/linkedin-scout/schema.json")" \
    2>"$LOG_DIR/$STAMP.scout.err" | python3 "$SKILL_DIR/stream_view.py" "$LOG_DIR/$STAMP.scout.json" "LinkedIn scout" | tee -a "$LIVE"
  python3 "$SKILL_DIR/usage.py" "$LOG_DIR/$STAMP.scout.json" "$STARTED" scout "$SCOUT_MODEL"
  ADDED=$(json_field "$LOG_DIR/$STAMP.scout.json" rows_added)
  POSTS_NEW=$(json_field "$LOG_DIR/$STAMP.scout.json" posts_added)
  CONNECT_DUE=$(json_field "$LOG_DIR/$STAMP.scout.json" connect_due)
  SCOUT_BLOCKED=$(python3 -c 'import json,sys
try:
  b=json.load(open(sys.argv[1]))["structured_output"]["blocked"].strip().strip(chr(34)+chr(39)+chr(96)+" ")
  print("" if b.lower().strip(".") in ("","none","no","n/a","na","-","null","false","empty","not blocked") else b)
except Exception: print("")' "$LOG_DIR/$STAMP.scout.json")
  if (( ADDED >= 0 )) && [[ -z "$SCOUT_BLOCKED" ]]; then date +%s > "$LAST_OK"; fi
  if [[ "$EXTRA" == *past-month* ]] && (( POSTS_NEW >= 0 )) && [[ -z "$SCOUT_BLOCKED" ]]; then date +%s > "$POSTS_BACKFILLED"; fi
  if [[ -n "$SCOUT_BLOCKED" ]]; then
    printf "LinkedIn scout blocked at %s\nThe LinkedIn scout stopped: %s\n\nIt will retry on the next scheduled hour and catch up on missed postings (up to 24h) once this is cleared.\n" "$NOW" "$SCOUT_BLOCKED" > "$LOG_DIR/$STAMP.scout.email.txt"
    "$SKILL_DIR/send_summary.sh" "$LOG_DIR/$STAMP.scout.email.txt"
  fi
  [ -s "$LOG_DIR/$STAMP.scout.err" ] || rm -f "$LOG_DIR/$STAMP.scout.err"
fi

# 2. Auto-apply. Pending flags remember new rows until an apply hour handles them all, so scouting often and applying
#    rarely loses nothing. Each source is worked in short sessions of BATCH listings, at most MAX_BATCHES per run,
#    which keeps any one run from eating a whole usage window. Whatever is left waits for the next apply hour.
PENDING="$LOG_DIR/.scout_pending"; POSTS_PENDING="$LOG_DIR/.posts_pending"
(( ADDED > 0 )) && touch "$PENDING"
(( POSTS_NEW > 0 )) && touch "$POSTS_PENDING"
SRC=()
[[ -f "$PENDING" ]] && SRC+=(linkedin-scout)
[[ -f "$POSTS_PENDING" ]] && SRC+=(linkedin-posts)
(( CONNECT_DUE > 0 )) && SRC+=(linkedin-connect)
BATCH=$(cfg schedule.batch_size); BATCH=${BATCH:-3}
MAX_BATCHES=$(cfg schedule.max_apply_batches_per_run); MAX_BATCHES=${MAX_BATCHES:-2}

APPLY_TOOLS=("mcp__claude-in-chrome" "Read" "Glob" "Grep" "${SHEET_TOOLS[@]}"
             "Edit(/$WS/Applications/_Auto_Apply_Log.md)"
             "Edit(/$WS/.claude/skills/auto-apply/reference/form-playbook.md)")
# Drafts only: send_message is never allowed here.
[[ -n "$(cfg features.email_drafts)" ]] && APPLY_TOOLS+=("mcp__claude_ai_Gmail__create_draft" "mcp__claude_ai_Gmail__get_draft" \
  "mcp__claude_ai_Gmail__list_drafts" "mcp__claude_ai_Gmail__update_draft" "mcp__claude_ai_Gmail__search_threads")

BATCH_FILES=()
if (( DO_APPLY )) && (( ${#SRC} > 0 )); then
  for src in $SRC; do
    prev=-1
    for (( i=1; i<=MAX_BATCHES; i++ )); do
      out="$LOG_DIR/$STAMP.$src.$i.json"
      claude -p "/auto-apply SOURCES=$src BATCH=$BATCH NOW=$NOW" \
        --chrome --model "$APPLY_MODEL" --permission-mode dontAsk \
        --allowedTools "${APPLY_TOOLS[@]}" \
        --output-format stream-json --verbose \
        --json-schema "$(cat "$SKILL_DIR/schema.json")" \
        2>>"$LOG_DIR/$STAMP.err" | python3 "$SKILL_DIR/stream_view.py" "$out" "auto-apply $src, batch $i" | tee -a "$LIVE"
      BATCH_FILES+=("$out")
      python3 "$SKILL_DIR/usage.py" "$out" "$STARTED" "apply $src #$i" "$APPLY_MODEL"
      rem=$(python3 -c 'import json,sys
try:
  d=json.load(open(sys.argv[1])); print(-1 if d.get("is_error") else d["structured_output"]["remaining"])
except Exception: print(-1)' "$out")
      (( rem < 0 )) && break                                     # failed batch (usage limit, crash): retry next apply hour
      if (( rem == 0 )); then [[ $src == linkedin-scout ]] && rm -f "$PENDING"; [[ $src == linkedin-posts ]] && rm -f "$POSTS_PENDING"; break; fi
      (( prev >= 0 && rem >= prev )) && break                    # no progress: stop instead of looping
      prev=$rem
    done
  done
  python3 "$SKILL_DIR/merge.py" "$LOG_DIR/$STAMP.json" "${BATCH_FILES[@]}"
  python3 "$SKILL_DIR/report.py" "$LOG_DIR/$STAMP.json" "$STARTED"
  "$SKILL_DIR/send_summary.sh" "$LOG_DIR/$STAMP.email.txt"
  [ -s "$LOG_DIR/$STAMP.err" ] || rm -f "$LOG_DIR/$STAMP.err"
fi

# Keep 30 days of logs
find "$LOG_DIR" -name '20*' -mtime +30 -delete
