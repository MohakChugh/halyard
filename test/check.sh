#!/bin/sh
# fast gate before any browser run: every module parses and the bundle builds
cd "$(dirname "$0")/.." || exit 1
for f in src/*.js src/*/*.js src/*/*/*.js; do node --check "$f" || exit 1; done
node -e "import('./tools/bundle.mjs').then(m=>m)" >/dev/null 2>&1; npx esbuild src/main.js --bundle --format=esm --outfile=/tmp/halyard-check.js --log-level=error || exit 1
echo ok
