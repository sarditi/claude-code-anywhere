# server — WS↔PTY bridge

Attaches the phone client to the **real interactive `claude`** running in a `tmux` session.

## Run

```bash
npm install          # builds node-pty (needs Xcode Command Line Tools on macOS)
npm start            # = node server.js
```

Serves the built client (`../client/dist`) and a `/ws` WebSocket on `127.0.0.1:7771`.

## How it works

- On each WebSocket it spawns `tmux new-session -A -s claude claude` in a PTY — attaching
  to the existing session if present, else creating it. The harness therefore **persists**
  across disconnects and is shared with a local `tmux attach -t claude`.
- `ANTHROPIC_API_KEY` (configurable via `CCA_STRIP_ENV`) is removed from the harness
  environment so it uses your **subscription** login, not API billing.
- Protocol (JSON per WS message): client→server `{t:'i',d}` input, `{t:'r',c,r}` resize;
  server→client `{t:'o',d}` output, `{t:'exit'}`.
- Optional `CF_ACCESS_*` env enables per-connection Cloudflare Access JWT verification
  (`access.js`).

## Config

See `.env.example` (auto-loaded from `server/.env`).

## Notes

- `node-pty` is a native module. If `npm install` fails, install Xcode CLT
  (`xcode-select --install`) and retry.
- Keep `CCA_HOST=127.0.0.1` so the bridge is never exposed on the LAN or internet; reach it
  only through the Cloudflare tunnel.
