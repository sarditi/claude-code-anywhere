#!/usr/bin/env bash
# Ensure the always-on Claude Code harness runs in a tmux session, on the SUBSCRIPTION
# (ANTHROPIC_API_KEY stripped so it can't fall back to API billing).
# The bridge (server/server.js) attaches to this same session; so can you, locally, with:
#   tmux attach -t claude
set -euo pipefail

SESSION="${CCA_TMUX_SESSION:-claude}"
unset ANTHROPIC_API_KEY

if ! command -v tmux >/dev/null 2>&1; then
  echo "tmux not found — install it first (brew install tmux)" >&2
  exit 1
fi

if tmux has-session -t "$SESSION" 2>/dev/null; then
  echo "harness already running in tmux session '$SESSION'."
else
  tmux new-session -d -s "$SESSION" 'claude'
  echo "started harness in tmux session '$SESSION'."
fi
