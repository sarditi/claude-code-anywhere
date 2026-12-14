# claude-code-anywhere

Talk to your **always-on desktop Claude Code harness** from your phone or tablet — a
mobile-friendly terminal UI that bridges the *real interactive* harness over a
zero-inbound Cloudflare tunnel.

- **Subscription only, no API key.** The UI drives the real interactive `claude`
  (in `tmux`), which uses your subscription login. Headless/SDK mode was ruled out
  because it bills the API — see [`docs/design.md`](docs/design.md).
- **Zero inbound exposure.** The desktop opens no ports to the internet; `cloudflared`
  dials out only.
- **End-to-end content.** Over the WARP private-network path, Cloudflare carries
  ciphertext — it does not terminate your session TLS.
- **$0** on the Cloudflare Zero Trust free tier.

```
 Phone/Tablet PWA  (xterm.js + voice compose + key/macro bars)
        │  WebSocket (wss)
        ▼
 Cloudflare  ── WARP private-network route, Access gate (identity + Require WARP)
        │  outbound-only
        ▼
 Desktop:  cloudflared → WS↔PTY bridge (server/) → tmux → real `claude` (subscription)
           + caffeinate (never sleeps), all auto-started by launchd
```

## Layout

| Path | What |
|------|------|
| `docs/design.md` | Full architecture, the verified auth finding, security model, confidence levels |
| `server/` | Node WebSocket↔PTY bridge that attaches the phone to the real harness |
| `client/` | React + xterm.js mobile PWA (terminal, voice compose bar, key/macro bars) |
| `deploy/cloudflared/` | Tunnel + Zero Trust Access + WARP setup (the secure private-network path) |
| `deploy/launchd/` | macOS auto-start agents: the bridge + `caffeinate` |
| `scripts/` | `start-harness.sh` — prime the `tmux` harness session |

## Quickstart (local, before Cloudflare)

```bash
# 1. deps
brew install tmux                 # tmux is required and not yet installed
cd server && npm install && cd ..
cd client && npm install && npm run build && cd ..

# 2. run the bridge (serves the built client + /ws)
node server/server.js
#   open http://127.0.0.1:7771 in a desktop browser to smoke-test the terminal
```

Then follow [`deploy/cloudflared/README.md`](deploy/cloudflared/README.md) to expose it
securely to your phone, and [`deploy/launchd/README.md`](deploy/launchd/README.md) to make
it always-on.

> Status: **v0 scaffold.** Everything runs locally; the Cloudflare/WARP steps are
> documented and scripted but must be completed in your Cloudflare account.
