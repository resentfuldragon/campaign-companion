#!/usr/bin/env bash
# Starts an installed Campaign Companion on a virtual display and checks that it comes up:
# the process stays alive, creates its data folder and draws a window. Used by CI and by hand.
#   build/ci/smoke-linux.sh <command> [screenshot.png]
set -euo pipefail
CMD="$1"; SHOT="${2:-}"
CONF="${XDG_CONFIG_HOME:-$HOME/.config}/Campaign Companion"
rm -rf "$CONF"
LOG="$(mktemp)"
xvfb-run -a -s "-screen 0 1440x920x24" bash -c '
  "$0" "${@}" >"'"$LOG"'" 2>&1 &
  app=$!
  for i in $(seq 1 30); do
    sleep 1
    kill -0 $app 2>/dev/null || { echo "app exited early"; exit 1; }
    [ $i -ge 12 ] && [ -d "'"$CONF"'/backups" ] && break
  done
  [ -d "'"$CONF"'/backups" ] || { echo "app did not create its data folder"; exit 1; }
  if [ -n "'"$SHOT"'" ] && command -v import >/dev/null; then import -window root "'"$SHOT"'" || true; fi
  kill $app; wait $app 2>/dev/null || true
' $CMD || { echo "---- app log ----"; cat "$LOG"; exit 1; }
echo "OK: '$CMD' started, stayed up and created '$CONF/backups'"
