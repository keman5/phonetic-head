#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
if [ ! -f dist/index.html ]; then
  echo "dist/ 不存在，先构建前端…" >&2
  npm run build:react
fi
exec node --env-file-if-exists=.env server.mjs
