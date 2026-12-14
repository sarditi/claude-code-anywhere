#!/usr/bin/env bash
# claude-code-anywhere — macOS setup helper.
# Installs deps, builds the client, primes the harness, and (optionally) installs the
# launchd agents. Cloudflare account steps are manual — see deploy/cloudflared/README.md.
set -euo pipefail

MACOS="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"   # platforms/macos
ROOT="$(cd "$MACOS/../.." && pwd)"                        # repo root
cd "$ROOT"
echo "==> repo: $ROOT"

# 1. tmux
if ! command -v tmux >/dev/null 2>&1; then
  echo "==> tmux missing — installing via Homebrew"
  brew install tmux
fi

# 2. deps + build (shared, cross-platform)
echo "==> server deps"; ( cd server && npm install )
echo "==> client deps + build"; ( cd client && npm install && npm run build )

# 3. harness session (subscription auth: ANTHROPIC_API_KEY stripped)
echo "==> priming harness tmux session"
bash "$MACOS/scripts/start-harness.sh" || true

# 4. launchd agents (optional)
read -r -p "Install always-on launchd agents (caffeinate + bridge)? [y/N] " yn
if [[ "${yn:-N}" =~ ^[Yy]$ ]]; then
  cp "$MACOS"/deploy/launchd/cca.*.plist "$HOME/Library/LaunchAgents/"
  launchctl load -w "$HOME/Library/LaunchAgents/cca.caffeinate.plist" || true
  launchctl load -w "$HOME/Library/LaunchAgents/cca.server.plist" || true
  echo "    loaded. check: launchctl list | grep cca ; logs: /tmp/cca-server*.log"
fi

cat <<EOF

==> Local setup done.
    Smoke test:  node server/server.js   then open http://127.0.0.1:7771
    Verify subscription auth: tmux attach -t claude  (no billing error; else run: claude login)

Next — expose securely to your phone (manual, in your Cloudflare account):
    platforms/macos/deploy/cloudflared/README.md
EOF
