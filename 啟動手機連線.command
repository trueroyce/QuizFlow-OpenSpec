#!/bin/bash
cd "$(dirname "$0")" || exit 1
source tools/local-env.sh
export QF_LAN_AUTO=1
exec node tools/launch.mjs
