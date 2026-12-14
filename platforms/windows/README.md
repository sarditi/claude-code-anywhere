# platforms/windows — contributor guide (not yet implemented)

The Windows half of claude-code-anywhere. **This is a stub open for contribution.** The
shared `client/`, `server/` core, protocol, and Cloudflare design are done and
cross-platform — Windows needs only the OS-specific pieces below. None of the shared code
should need changes.

## What to build

| Concern | macOS reference | Windows target |
|---------|-----------------|----------------|
| **Harness spawn + persistence** | `server/harness/unix.js` (tmux) | `server/harness/windows.js` (stub) — implement `spawnHarness()` |
| **Auto-start** | `platforms/macos/deploy/launchd/` | Scheduled Task or Windows Service (`deploy/` here) |
| **Keep awake** | `caffeinate` | `powercfg` / `SetThreadExecutionState` |
| **Private loopback IP for WARP** | `ifconfig lo0 alias 100.80.0.1/32` | `netsh interface ip add address` |
| **Setup / launcher** | `setup.sh`, `scripts/start-harness.sh` (bash) | `setup.ps1`, `scripts/start-harness.ps1` (PowerShell) |
| **cloudflared** | same binary + `config.yml`; `sudo cloudflared service install` | `cloudflared service install` (Windows service) |

## The one contract that matters: `server/harness/windows.js`

The server core calls `spawnHarness({ cols, rows, env, session })` and expects back a
**node-pty `IPty`** exposing `onData`, `onExit`, `write(data)`, `resize(cols, rows)`, and
`kill()`. node-pty works on Windows via ConPTY, so the bridge and the message protocol
need **no** changes — just return a pty running the real interactive `claude`.

Key difference from macOS: **there is no tmux on Windows**, so session *persistence* across
reconnects is yours to solve. Options, simplest first:

1. **No persistence** — `pty.spawn('claude', [], …)` per connection. The harness dies when
   the socket/bridge closes. Fine for a first PR; see the commented example in the stub.
2. **Persistent child in the server** — keep one long-lived `claude` child and re-attach
   its output stream on reconnect (buffer between connections).
3. **WSL** — run the whole stack under WSL and reuse `server/harness/unix.js` (tmux) as-is.

Strip `ANTHROPIC_API_KEY` from the harness env the same way the server already does, so
the harness uses the subscription login — see `docs/design.md` §2.

## How to test your work

```powershell
cd server; npm install; cd ..\client; npm install; npm run build; cd ..
node server\server.js            # should log "listening … windows:claude"
# open http://127.0.0.1:7771 in a browser; the terminal should show a live claude prompt
```

Then wire the Cloudflare side exactly as the macOS cloudflared guide describes (the tunnel
config is identical; only the private-IP command and service install differ).

## Scope for PRs

Everything you add should stay under `platforms/windows/**` and `server/harness/windows.js`.
If you find yourself needing to change the shared `server/` core or `client/`, open an
issue first — that likely means the contract needs discussion.
