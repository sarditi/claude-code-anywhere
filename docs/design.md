# claude-code-anywhere — Design

Status: **v0 scaffold** · Last updated: 2026-12-14

## 1. Goal

Reach the **always-on desktop Claude Code harness** from an iPhone/Android/tablet while
away — voice-first, with a usable mobile UI — under hard constraints:

1. **Subscription only — no API key.** Must use the logged-in subscription session.
2. **Zero inbound exposure.** No open ports on the desktop; no port-forwarding.
3. **Super-secured, vendor = Cloudflare.** Device-/identity-gated, content end-to-end.
4. **$0** where possible.

## 2. The decision that shapes everything: interactive harness, not headless

A native **chat-bubble UI** would need Claude Code's headless mode
(`--output-format stream-json`) or the Agent SDK. **Both bill the API, not the
subscription** — verified empirically on this machine (Claude Code v2.1.159, 2026-12-14):

```
$ claude -p "…" --output-format json                 # ANTHROPIC_API_KEY set
  → {"is_error":true,"api_error_status":400,"result":"Credit balance is too low"}

$ env -u ANTHROPIC_API_KEY claude -p "…" --output-format json   # key removed
  → {"is_error":true,"api_error_status":400,"result":"Credit balance is too low"}
```

Both hit **API billing** (an empty API account) — with the key set *and* unset. The
interactive harness, by contrast, runs on the subscription. (~92% confidence; the residual
is whether a `claude setup-token` / `CLAUDE_CODE_OAUTH_TOKEN` path could route headless to
the subscription — unverified, and a ToS gray area, so not pursued.)

**Consequence:** the phone UI must bridge the **real interactive `claude`**, not drive
headless. That means the surface is a **polished mobile terminal** (xterm.js), not chat
bubbles — meaningfully nicer than a raw SSH app (voice compose, touch key bar, macros,
auto-reconnect), but terminal-shaped by necessity.

Docs: [headless](https://code.claude.com/docs/en/headless.md) ·
[auth](https://platform.claude.com/docs/en/cli-sdks-libraries/cli/authentication.md)

## 3. Architecture

```
 Phone PWA (client/)                     Desktop
 ┌───────────────────┐                   ┌─────────────────────────────────────────┐
 │ xterm.js terminal │   wss  /ws        │ cloudflared (outbound-only)               │
 │ voice compose bar │◄─────────────────►│   │ localhost                             │
 │ key bar / macros  │   Cloudflare      │   ▼                                       │
 └───────────────────┘   WARP + Access   │ WS↔PTY bridge (server/server.js)          │
         ▲                                │   │ spawns                                │
         │ WARP tunnel (private net)      │   ▼                                       │
         └────────────────────────────────  tmux session "claude" → real `claude`    │
                                          │  (ANTHROPIC_API_KEY stripped ⇒ subscription)│
                                          │ caffeinate ⇒ never sleeps                 │
                                          └─────────────────────────────────────────┘
```

- **WS↔PTY bridge** (`server/`): binds `127.0.0.1` only; serves the built client and a
  `/ws` WebSocket; spawns the harness via a **per-OS strategy** (`server/harness/` —
  `unix.js` runs `tmux new-session -A -s claude claude` on macOS/Linux; `windows.js` is a
  stub for contributors) in a PTY; relays input/output/resize. On disconnect it detaches
  (the session + harness keep running). Strips `ANTHROPIC_API_KEY` from the harness env to
  force subscription auth. Optional Cloudflare Access JWT verification per connection.
- **Client** (`client/`): Vite + React + xterm.js PWA. Terminal + a voice **compose bar**
  (dictate with the on-device OS keyboard mic, then Send), a scrollable **key bar**
  (Esc/Tab/arrows/^C/…), and editable **macro** buttons. Auto-reconnects.
- **Transport**: Cloudflare Tunnel (private-network route) reached over WARP; Access
  policy gates it.
- **Always-on**: `launchd` agents run the bridge and `caffeinate`.

## 4. Security model

| Property | Verdict | Conf | Note |
|----------|---------|------|------|
| Zero inbound on desktop | ✅ | 95% | `cloudflared` dials out; bridge bound to `127.0.0.1` |
| No public domain needed | ✅ | 88% | Private-IP-over-WARP route; free `teamname.cloudflareaccess.com` suffices |
| Content end-to-end | ✅* | 85% | Over WARP private route Cloudflare carries ciphertext; *holds only if TLS inspection is **off***. Metadata still visible. |
| Subscription, no API key | ✅ | 92% | Bridge strips `ANTHROPIC_API_KEY`; harness uses `claude login` session |
| $0 | ✅ | 85% | Free Zero Trust tier (50 seats); set a $0 spend cap to be safe |

Defense in depth: (1) outbound-only tunnel; (2) bridge on loopback only; (3) Access gate
(identity + Require WARP); (4) optional per-connection Access-JWT check in the bridge.

### Avoid the public-hostname / browser-SSH path
A public-hostname ingress behind Access would make Cloudflare **TLS-terminate** at the
edge and see session content. Use the **WARP private-network** path instead, where it does
not. (See `platforms/macos/deploy/cloudflared/README.md`.)

## 5. Device lock — honest ceiling on mobile

Locking to one *exact device* is **not clean on iOS/Android**:

- mTLS client-certificate and device-serial posture checks are **unsupported on mobile**.
- The only per-device identifier, **Device UUID**, is **MDM-only** on mobile (no manual
  single-device assignment).

So the realistic lock is **account-bound**: restrict *enrollment* to your single identity +
**Require WARP** in the Access policy. A true one-device bind requires adding a (free-tier)
MDM to push a Device UUID. Ceiling = "my one enrolled identity," not hardware-attested.
(~85% confidence; source: Cloudflare posture-check platform tables.)

## 6. Setup (summary — macOS; details in `platforms/macos/`)

1. `brew install tmux`; `npm install` + `npm run build` in `client/`; `npm install` in `server/`.
   (or just `bash platforms/macos/setup.sh`)
2. Confirm subscription auth: `platforms/macos/scripts/start-harness.sh` → `tmux attach -t
   claude` → the harness should respond with no billing error. If it errors, run `claude login`.
3. `cloudflared` tunnel + private-network route + WARP + Access — `platforms/macos/deploy/cloudflared/README.md`.
4. Install launchd agents (bridge + caffeinate) — `platforms/macos/deploy/launchd/README.md`.
5. On the phone: install WARP (enroll in your org) + open the PWA; dictate and Send.

## 7. Open items / future

- **Voice**: v0 uses on-device OS dictation via the compose field (trustworthy, nothing
  leaves the phone). Optional Web Speech API mic = cloud on Android — not default.
- **Device UUID lock** via a free MDM tier (stronger bind) — deferred.
- **Richer UI**: only possible via headless/structured output = API key; revisit only if
  the subscription-via-`setup-token` path is verified and ToS-cleared.
- **Notifications** (task-done push) would need a native wrapper — deferred.

## 8. Repo layout & platform split

Shared/cross-platform at the root: `client/` (PWA), `server/` (bridge core + protocol),
`docs/`. OS-specific lives under `platforms/`:

- `platforms/macos/` — `setup.sh`, `scripts/start-harness.sh`, `deploy/launchd/`,
  `deploy/cloudflared/`. **Complete.**
- `platforms/windows/` — parallel structure, **stubs open for contribution**. The only
  shared-code touch point is `server/harness/windows.js` (implement `spawnHarness()`
  returning a node-pty `IPty`); everything else stays under `platforms/windows/**`. See
  that folder's `README.md`.

The server picks the harness strategy at runtime by `process.platform`
(`server/harness/index.js`).
