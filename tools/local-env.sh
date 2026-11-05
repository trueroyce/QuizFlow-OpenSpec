# Source from a non-login shell when system Node/Git are incompatible.
qf_runtime="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies"
if [ -x "$qf_runtime/node/bin/node" ] && [ -x "$qf_runtime/bin/fallback/pnpm" ]; then
  export PATH="$qf_runtime/node/bin:$qf_runtime/bin/fallback:$qf_runtime/python/bin:$PATH"
fi
unset qf_runtime
