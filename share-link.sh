#!/usr/bin/env bash
#
# Share EmpowerHer on the internet with one command.
#
#   Git Bash:   ./share-link.sh
#   Windows:    double-click share-link.cmd
#
# What it does, in order:
#   1. builds the frontend so the API can serve it (one origin, no CORS)
#   2. starts the API on port 5000 and the ML recommender on 8000
#   3. loads the demo data if the database is empty, so the link is worth opening
#   4. opens a fast public HTTPS tunnel and prints the link to send people
#
# Options:
#   --seed      reload the demo data even if the database already has mentors
#               (this clears the configured database — only for a demo database)
#   --no-seed   never touch the database
#
# Keep this window open while you are sharing: closing it, sleeping the laptop
# or losing the internet takes the link down. Run the script again for a new one.

set -u

SEED_MODE=auto
for arg in "$@"; do
  case "$arg" in
    --seed)    SEED_MODE=always ;;
    --no-seed) SEED_MODE=never ;;
    -h|--help)
      printf 'Usage: %s [--seed | --no-seed]\n' "$(basename "$0")"
      exit 0
      ;;
    *) printf 'Unknown option: %s (try --help)\n' "$arg"; exit 2 ;;
  esac
done

ROOT="$(cd "$(dirname "$0")" && pwd)"
SHARE_DIR="$ROOT/.share"
LOG_BACKEND="$SHARE_DIR/backend.log"
LOG_ML="$SHARE_DIR/ml.log"
LOG_TUNNEL="$SHARE_DIR/tunnel.log"
API_PORT=5000
ML_PORT=8000

mkdir -p "$SHARE_DIR"

say() { printf '%s\n' "$*"; }
ok() { printf '  [ok]   %s\n' "$*"; }
warn() { printf '  [warn] %s\n' "$*"; }
die() { printf '\n  [stop] %s\n\n' "$*"; exit 1; }

port_answer() { # port_answer <port> <path>
  curl -s -o /dev/null -m 3 "http://localhost:$1$2" && return 0 || return 1
}

say ""
say "EmpowerHer — preparing a public link"
say "------------------------------------"

# --- prerequisites ---------------------------------------------------------
command -v node >/dev/null 2>&1 || die "Node.js is not on PATH. Install it from https://nodejs.org and reopen this window."
command -v npm  >/dev/null 2>&1 || die "npm is not on PATH. It ships with Node.js — reinstall Node.js and reopen this window."
command -v ssh  >/dev/null 2>&1 || die "ssh is not available. Use Git Bash (it includes ssh) to run this script."

# --- frontend build --------------------------------------------------------
say ""
say "1/4  Frontend"
# npm install is skipped only when the build tool itself is present: a
# node_modules folder can exist while a dependency inside it is missing, and
# checking the folder alone would then fail at build time.
if [ ! -x "$ROOT/frontend/node_modules/.bin/vite" ] && [ ! -f "$ROOT/frontend/node_modules/.bin/vite" ]; then
  say "     installing dependencies (first run only, needs internet)..."
  ( cd "$ROOT/frontend" && npm install --no-audit --no-fund >/dev/null 2>&1 ) \
    || die "npm install failed in frontend. Run 'npm install' in the frontend folder to see why."
fi
say "     building (API URL is relative, so the link works on any domain)..."
( cd "$ROOT/frontend" && MSYS_NO_PATHCONV=1 VITE_API_BASE_URL="/api" npm run build >"$SHARE_DIR/build.log" 2>&1 ) \
  || { tail -20 "$SHARE_DIR/build.log"; die "Frontend build failed — see $SHARE_DIR/build.log"; }
ok "built to frontend/dist"

# --- API -------------------------------------------------------------------
say ""
say "2/4  Servers"
if port_answer "$API_PORT" "/api/health"; then
  ok "API already running on port $API_PORT — reusing it"
  BACKEND_STARTED=0
else
  # same reasoning as the frontend: check for a dependency, not the folder
  [ -d "$ROOT/backend/node_modules/express" ] || {
    say "     installing backend dependencies (first run only)..."
    ( cd "$ROOT/backend" && npm install --no-audit --no-fund >/dev/null 2>&1 ) \
      || die "npm install failed in backend. Run 'npm install' in the backend folder to see why."
  }
  ( cd "$ROOT/backend" && nohup node server.js >"$LOG_BACKEND" 2>&1 & echo $! >"$SHARE_DIR/backend.pid" )
  BACKEND_STARTED=1
  for _ in $(seq 1 30); do
    port_answer "$API_PORT" "/api/health" && break
    sleep 2
  done
  if port_answer "$API_PORT" "/api/health"; then
    ok "API on http://localhost:$API_PORT (pid $(cat "$SHARE_DIR/backend.pid" 2>/dev/null))"
  else
    tail -20 "$LOG_BACKEND" 2>/dev/null
    die "The API did not start. Is MongoDB running? (Windows: Services -> MongoDB -> Start)"
  fi
fi

# ML recommender is optional: without it the API falls back to keyword matching
if port_answer "$ML_PORT" "/health"; then
  ok "ML recommender already running on port $ML_PORT — reusing it"
elif [ -f "$ROOT/ml-service/.venv/Scripts/python.exe" ] || [ -f "$ROOT/ml-service/.venv/bin/python" ]; then
  PY="$ROOT/ml-service/.venv/Scripts/python.exe"
  [ -f "$PY" ] || PY="$ROOT/ml-service/.venv/bin/python"
  ( cd "$ROOT/ml-service" && nohup "$PY" app.py >"$LOG_ML" 2>&1 & echo $! >"$SHARE_DIR/ml.pid" )
  for _ in $(seq 1 20); do
    port_answer "$ML_PORT" "/health" && break
    sleep 2
  done
  port_answer "$ML_PORT" "/health" \
    && ok "ML recommender on http://localhost:$ML_PORT" \
    || warn "ML recommender did not start; recommendations will use keyword matching"
else
  warn "ML virtualenv not found — skipping the recommender (keyword matching still works)"
fi

# --- demo data -------------------------------------------------------------
# A fresh machine has an empty database, and a mentor list with nothing in it is
# not worth sharing a link to. Nothing is deleted here unless the database is
# already empty, which is where the demo data belongs anyway.
say ""
say "3/4  Demo data"

mentor_total() { # how many mentors the API can see, or empty when unknown
  curl -s -m 10 "http://localhost:$API_PORT/api/mentors?limit=1" 2>/dev/null \
    | grep -o '"total":[0-9]*' | head -1 | grep -o '[0-9]*'
}

TOTAL=$(mentor_total)
if [ "$SEED_MODE" = "never" ]; then
  ok "skipped (--no-seed)"
elif [ "$SEED_MODE" = "always" ]; then
  say "     reloading the demo data (--seed, this clears the configured database)..."
  ( cd "$ROOT/backend" && npm run seed >"$SHARE_DIR/seed.log" 2>&1 ) \
    && ok "demo data loaded" \
    || { tail -10 "$SHARE_DIR/seed.log"; warn "seeding failed — the link will still work, but with whatever data is there"; }
elif [ -z "$TOTAL" ]; then
  warn "could not read the mentor count; leaving the database alone"
elif [ "$TOTAL" = "0" ]; then
  say "     the database is empty, so the demo data is being loaded..."
  ( cd "$ROOT/backend" && npm run seed >"$SHARE_DIR/seed.log" 2>&1 ) \
    && ok "demo data loaded ($(mentor_total) mentors)" \
    || { tail -10 "$SHARE_DIR/seed.log"; warn "seeding failed — the link will still work, but with an empty mentor list"; }
else
  ok "$TOTAL mentors already present — left untouched (use --seed to reload)"
fi

# --- tunnel ----------------------------------------------------------------
# Two providers are tried, both without an account:
#   1. Pinggy         — fast (~2 s for the app bundle); free tunnels last 60 min
#   2. localhost.run  — slower on its free tier, but it works when Pinggy is busy
# A tunnel that is up but crawling is worse than none, so the bundle is timed
# and a slow tunnel is replaced.

tunnel_url_pinggy() {
  sed 's/\x1b\[[0-9;]*m//g' "$1" 2>/dev/null \
    | grep -oE 'https://[a-z0-9-]+\.(free\.pinggy\.net|run\.pinggy-free\.link)' | tail -1
}

tunnel_url_lhr() {
  grep -oE 'https://[a-z0-9]{8,}\.app\.lhr\.life' "$1" 2>/dev/null | tail -1
}

bundle_seconds() { # bundle_seconds <url>  -> prints seconds, or 999 when unusable
  local js
  js=$(curl -s -m 20 "$1/" | grep -oE '/assets/[^"]*\.js' | head -1)
  [ -z "$js" ] && { echo 999; return; }
  curl -s -o /dev/null -m 45 -w '%{time_total}' "$1$js" || echo 999
}

open_tunnel() { # open_tunnel <provider>
  # Launched with the shell's own & so the pid is a child of this script and can
  # be waited on. Output goes straight to that provider's log file: reading it
  # through a pipe would make $! point at the pipe's last stage instead of ssh,
  # and one log per provider means a failed attempt leaves a readable trace
  # instead of being overwritten by the next one.
  case "$1" in
    pinggy)
      ssh -p 443 -o StrictHostKeyChecking=no -o ServerAliveInterval=30 \
          -o ExitOnForwardFailure=yes -T -R0:localhost:$API_PORT a.pinggy.io \
          >"$LOG_TUNNEL" 2>&1 &
      ;;
    localhostrun)
      ssh -o StrictHostKeyChecking=no -o ServerAliveInterval=30 \
          -o ServerAliveCountMax=3 -o ExitOnForwardFailure=yes \
          -R 80:localhost:$API_PORT nokey@localhost.run \
          >"$LOG_TUNNEL" 2>&1 &
      ;;
  esac
  TUNNEL_PID=$!
}

say ""
say "4/4  Public link"

URL=""
PROVIDER=""
VERIFIED=0
FAILED_ATTEMPTS=""

for PROVIDER_TRY in pinggy localhostrun; do
  say "     opening a tunnel via $PROVIDER_TRY..."
  # every attempt starts from a clean slate: its own pid, its own log
  TUNNEL_PID=""
  LOG_TUNNEL="$SHARE_DIR/tunnel-$PROVIDER_TRY.log"
  rm -f "$LOG_TUNNEL"
  open_tunnel "$PROVIDER_TRY"

  ATTEMPT_URL=""
  for _ in $(seq 1 25); do
    if [ "$PROVIDER_TRY" = "pinggy" ]; then
      ATTEMPT_URL=$(tunnel_url_pinggy "$LOG_TUNNEL")
    else
      ATTEMPT_URL=$(tunnel_url_lhr "$LOG_TUNNEL")
    fi
    [ -n "$ATTEMPT_URL" ] && break
    sleep 2
  done

  if [ -z "$ATTEMPT_URL" ]; then
    warn "$PROVIDER_TRY did not give a link; its log is $LOG_TUNNEL"
    FAILED_ATTEMPTS="$FAILED_ATTEMPTS $PROVIDER_TRY"
    [ -n "$TUNNEL_PID" ] && kill "$TUNNEL_PID" 2>/dev/null
    continue
  fi

  say "     link is $ATTEMPT_URL — waiting for it to answer..."
  READY=0
  for _ in $(seq 1 12); do
    if curl -s -m 20 "$ATTEMPT_URL/api/health" 2>/dev/null | grep -q '"status":"healthy"'; then
      READY=1; break
    fi
    sleep 4
  done

  if [ "$READY" != "1" ]; then
    warn "$ATTEMPT_URL did not answer a health check; trying the other provider"
    FAILED_ATTEMPTS="$FAILED_ATTEMPTS $PROVIDER_TRY"
    [ -n "$TUNNEL_PID" ] && kill "$TUNNEL_PID" 2>/dev/null
    continue
  fi

  SECONDS_TAKEN=$(bundle_seconds "$ATTEMPT_URL")
  if [ "$SECONDS_TAKEN" = "999" ]; then
    warn "the app bundle did not download through $ATTEMPT_URL; trying the other provider"
    FAILED_ATTEMPTS="$FAILED_ATTEMPTS $PROVIDER_TRY"
    [ -n "$TUNNEL_PID" ] && kill "$TUNNEL_PID" 2>/dev/null
    continue
  fi

  if awk "BEGIN { exit !($SECONDS_TAKEN > 30) }" 2>/dev/null; then
    warn "this tunnel is too slow (${SECONDS_TAKEN}s for one file); trying the other provider"
    FAILED_ATTEMPTS="$FAILED_ATTEMPTS $PROVIDER_TRY"
    [ -n "$TUNNEL_PID" ] && kill "$TUNNEL_PID" 2>/dev/null
    continue
  fi

  say "     app bundle downloaded in ${SECONDS_TAKEN}s"
  URL="$ATTEMPT_URL"
  PROVIDER="$PROVIDER_TRY"
  VERIFIED=1
  break
done

if [ "$VERIFIED" != "1" ]; then
  warn "tunnels that did not work:${FAILED_ATTEMPTS:- none}"
  for _log in "$SHARE_DIR"/tunnel-*.log; do
    [ -f "$_log" ] || continue
    warn "last lines of $(basename "$_log"):"
    sed 's/\x1b\[[0-9;]*m//g' "$_log" 2>/dev/null | tail -3
  done
  die "Could not open a working tunnel. Check the internet connection and run this again."
fi

if [ "$PROVIDER" = "pinggy" ]; then
  say ""
  say "     note: a free Pinggy link expires after 60 minutes."
  say "     Run this script again for a fresh one — before a demo, start it a minute early."
fi

say ""
say "=============================================================="
say "  SHARE THIS LINK:"
say ""
say "    $URL"
say ""
say "  Verified working. Logins (password: password123):"
say "    Mentor  mentor.demo@womentech.org"
say "    Learner maya.learner@example.com"
say "    Admin   admin@womentech.org"
say ""
say "  Keep this window open while people are using it."
say "  Stop sharing: press Ctrl+C."
say "=============================================================="
say ""
echo "$URL" > "$SHARE_DIR/last-link.txt"
say "  (also saved to .share/last-link.txt)"

# keep the tunnel in the foreground so Ctrl+C closes it cleanly
wait "$TUNNEL_PID"
say ""
say "Tunnel closed."

if [ "${BACKEND_STARTED:-0}" = "1" ]; then
  say "Stopping the API this script started..."
  kill "$(cat "$SHARE_DIR/backend.pid" 2>/dev/null)" 2>/dev/null
fi
if [ -f "$SHARE_DIR/ml.pid" ]; then
  kill "$(cat "$SHARE_DIR/ml.pid" 2>/dev/null)" 2>/dev/null
fi
say "Done."
