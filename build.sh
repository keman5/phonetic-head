#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
output="${1:-/tmp/phonetic-head-site.tar.gz}"
release="${BUILD_RELEASE:-$(date -u +%Y%m%dT%H%M%SZ)}"
[[ "$release" =~ ^[0-9]{8}T[0-9]{6}Z$ ]] || { echo 'Invalid build release ID' >&2; exit 2; }
if command -v go >/dev/null 2>&1; then go clean -cache; fi
rm -rf .artifacts interactive-lab/.artifacts
cd interactive-lab
npm ci --no-audit --no-fund
bash models/build.sh
npm run build:react
npm test
npm run test:server
npm run test:admin-ui
npm run test:i18n-ui
npm run test:design
test -s dist/index.html
test -s dist/learn.html
test -s dist/assets/phonetic-head.glb
staging="$(mktemp -d /tmp/phonetic-head-build.XXXXXX)"
trap 'rm -rf "$staging"' EXIT
cp -R dist "$staging/dist"
cp package.json server.mjs admin-service.mjs course-store.mjs speech.mjs "$staging/"
mkdir -p "$staging/src/lib"
cp src/lib/*.js "$staging/src/lib/"
node --input-type=module -e 'await import(process.argv[1])' "$staging/server.mjs"
printf '{"release":"%s"}\n' "$release" > "$staging/dist/version.json"
chmod 755 "$staging"
node compress-models.mjs "$staging/dist/assets"
COPYFILE_DISABLE=1 tar --no-xattrs -czf "$output" -C "$staging" .
tar -tzf "$output" >/dev/null
echo "Built: $output"
