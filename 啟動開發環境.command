#!/bin/bash
set -e
cd -- "$(dirname -- "$0")"
. ./tools/local-env.sh
if ! command -v pnpm >/dev/null 2>&1; then
  echo "請先安裝 README 指定的 Node 與 pnpm。"
  exit 1
fi
exec pnpm dev
