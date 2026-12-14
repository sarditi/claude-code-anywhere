# platforms/macos

The macOS half of claude-code-anywhere — everything OS-specific for running the always-on
harness on a Mac. The shared pieces (`client/`, `server/`, `docs/`) live at the repo root.

## Contents

| Path | What |
|------|------|
| `setup.sh` | One-shot: deps, client build, prime the harness, optional launchd install |
| `scripts/start-harness.sh` | Start the `claude` harness in a `tmux` session (subscription auth) |
| `deploy/launchd/` | Auto-start agents: the bridge + `caffeinate` (never sleep) |
| `deploy/cloudflared/` | Tunnel + WARP private-network + Access setup (zero inbound) |

## Quickstart

```bash
brew install tmux                 # the one macOS dependency
bash platforms/macos/setup.sh     # from the repo root
```

macOS specifics handled here: `tmux` persistence (via `server/harness/unix.js`), launchd
auto-start, `caffeinate` keep-awake, and the `ifconfig lo0 alias` private-loopback trick
for the WARP route. The Windows equivalents live under `platforms/windows/`.
