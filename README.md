# claude-code-anywhere

Talk to your **always-on desktop Claude Code harness** from your phone or tablet — a
mobile-friendly terminal UI that bridges the *real interactive* harness over a
zero-inbound Cloudflare tunnel.

- **Subscription only, no API key.** The UI drives the real interactive `claude`, which
  uses your subscription login. Headless/SDK mode was ruled out because it bills the API —
  see [`docs/design.md`](docs/design.md).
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

**Shared (cross-platform):**

| Path | What |
|------|------|
| `docs/design.md` | Full architecture, the verified auth finding, security model, confidence levels |
| `server/` | Node WebSocket↔PTY bridge (core + protocol); per-OS harness strategy in `server/harness/` |
| `client/` | React + xterm.js mobile PWA (terminal, voice compose bar, key/macro bars) |

**Per-OS (`platforms/`):**

| Path | What |
|------|------|
| `platforms/macos/` | **Complete** — `setup.sh`, `scripts/start-harness.sh`, `deploy/launchd/`, `deploy/cloudflared/` |
| `platforms/windows/` | **Stubs, open for contribution** — parallel structure; see its `README.md` |

The server selects its harness strategy at runtime by `process.platform`
(`server/harness/`: `unix.js` = tmux; `windows.js` = stub).

## Quickstart (macOS, local — before Cloudflare)

```bash
bash platforms/macos/setup.sh     # tmux + deps + client build + optional always-on
# or manually:
#   brew install tmux
#   cd server && npm install && cd ..
#   cd client && npm install && npm run build && cd ..
node server/server.js             # serves the built client + /ws on 127.0.0.1:7771
```

Then follow [`platforms/macos/deploy/cloudflared/README.md`](platforms/macos/deploy/cloudflared/README.md)
to expose it securely to your phone, and
[`platforms/macos/deploy/launchd/README.md`](platforms/macos/deploy/launchd/README.md) to make
it always-on.

## Windows

Not implemented yet — the shared core is cross-platform, so Windows needs only the
OS-specific pieces (harness persistence, auto-start, keep-awake, PowerShell scripts). If
you'd like to build it, see [`platforms/windows/README.md`](platforms/windows/README.md).

> Status: **v0 scaffold.** macOS runs locally; the Cloudflare/WARP steps are documented and
> scripted but must be completed in your Cloudflare account.
