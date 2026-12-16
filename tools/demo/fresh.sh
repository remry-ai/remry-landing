#!/bin/sh
# Fresh demo notebook, and the Remry dev server on 127.0.0.1:5173 running against it.
# Remry runs with APP_ENV=test, so its data is the clone's data/test (the integration tests' folder,
# wiped here) and it trusts the test-only signing key: the demo shows Pro features (sync docs)
# with a key signed by tests/license-test-key.ts, never a real license.
set -e
D=$(cd "$(dirname "$0")" && pwd)
REPO=${REMRY_REPO:-$D/../../../remry}
export PATH=$HOME/.bun/bin:$PATH APP_ENV=test
fuser -k 5173/tcp >/dev/null 2>&1 || true
sleep 1
rm -rf "$REPO/data/test" "$D/.data"; mkdir -p "$D/.data"
cd "$REPO"
bin/remry notebook.list >/dev/null 2>&1
KEY=$(bun -e "import { testLicenseKey } from './tests/license-test-key.ts'; console.log(testLicenseKey())")
bin/remry license.activate --key "$KEY" 2>/dev/null | grep -q '"ok": true'
bin/remry notebook.create --name Work --id work --profile work 2>/dev/null | grep -q '"ok": true'
bin/remry notebook.setDefault --id work 2>/dev/null | grep -q '"ok": true'
python3 "$D/seed.py"
nohup bun run dev > "$D/.data/dev.log" 2>&1 &
for i in $(seq 1 60); do curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:5173/app 2>/dev/null | grep -q 200 && break; sleep 1; done
curl -s -o /dev/null -w "server %{http_code}\n" http://127.0.0.1:5173/app
