#!/bin/bash
# Testy e2e stołu (Python 3 + Playwright z Chromium).
#   table/test/run.sh                 → wszystkie testy, równolegle
#   table/test/run.sh e2e188 e2e189   → wybrane testy
# Buduje świeży stół do katalogu tymczasowego, serwuje go na :8123,
# a dla testów chmury uruchamia lokalny serwer Workera na :8787.
set -u
D=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$D/../.." && pwd)
OUT=${E2E_OUT:-/tmp/gv-e2e}; SRV="$OUT/serve"; LOG="$OUT/logs"
mkdir -p "$SRV" "$LOG"; rm -f "$LOG"/*.log
node "$ROOT/table/build.mjs" --out "$SRV/dnd-mates.html" || exit 1
for f in dice3d.js srd-5.2-pack.json favicon.ico; do cp "$ROOT/$f" "$SRV/"; done
for d in icons art sfx; do rm -rf "$SRV/$d"; cp -r "$ROOT/$d" "$SRV/$d"; done
cp "$D/fixtures/sample-pack.json" "$SRV/"

if ! curl -s -m 2 -o /dev/null localhost:8123/; then
  (cd "$SRV" && setsid nohup python3 -m http.server 8123 </dev/null &) >/dev/null 2>&1
fi
# strona z Workerem: :8787 z otwartą rejestracją, :8788 jako prywatny stół (tylko z zaproszeniem)
SITE="$OUT/site"; rm -rf "$SITE"; mkdir -p "$SITE"; cp -r "$ROOT/site/." "$SITE/"; cp "$SRV/dnd-mates.html" "$SITE/table.html"
for f in dice3d.js srd-5.2-pack.json favicon.ico icons art sfx; do cp -r "$SRV/$f" "$SITE/"; done
pkill -f "devserver.mjs 878[78]" 2>/dev/null; sleep 0.5
(cd "$ROOT/cloudflare" && PUB="$SITE" setsid nohup node test/devserver.mjs 8787 </dev/null &) >"$OUT/dev.log" 2>&1
(cd "$ROOT/cloudflare" && PUB="$SITE" SIGNUP=invite DISCORD_CLIENT_ID=x DISCORD_CLIENT_SECRET=y setsid nohup node test/devserver.mjs 8788 </dev/null &) >"$OUT/dev8788.log" 2>&1
sleep 1

cd "$D/e2e"
if [ $# -gt 0 ]; then LIST=$(for t in "$@"; do echo "${t%.py}.py"; done); else LIST=$(ls e2e*.py | sort -V); fi
echo "$LIST" | xargs -P "${E2E_JOBS:-6}" -I{} sh -c 'timeout 300 python3 {} > "'"$LOG"'/{}.log" 2>&1; echo "rc=$?" >> "'"$LOG"'/{}.log"'

ok=0; bad=0
for t in $LIST; do
  f="$LOG/$t.log"
  if grep -q "Traceback\|  FAIL" "$f" || ! grep -q "rc=0" "$f"; then bad=$((bad+1)); echo "✗ $t"; else ok=$((ok+1)); fi
done
echo "OK: $ok   z błędami: $bad   (logi: $LOG)"
[ $bad -eq 0 ]
