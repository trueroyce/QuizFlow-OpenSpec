#!/bin/bash
set -e
cd -- "$(dirname -- "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "請先安裝 README 指定的 Node 與 pnpm。"
  exit 1
fi
exec node tools/launch.mjs "$@"
