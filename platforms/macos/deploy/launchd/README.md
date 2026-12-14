# launchd — always-on agents

Two agents keep things up without you remembering anything:

- `cca.caffeinate.plist` — `caffeinate -dimsu` so the Mac never sleeps.
- `cca.server.plist` — runs the WS↔PTY bridge, relaunched if it dies.

The server agent runs via a login shell (`/bin/sh -lc`) so `$HOME` and your `node` on PATH
resolve at runtime — no username or Node version is hardcoded. (launchd does not expand
`~`/`$HOME` in its own path keys, which is why the wrapper exists.)

> `cloudflared` is installed separately as a service — see
> `platforms/macos/deploy/cloudflared/README.md` (`sudo cloudflared service install`).

## Install

```bash
cp platforms/macos/deploy/launchd/cca.*.plist ~/Library/LaunchAgents/
launchctl load -w ~/Library/LaunchAgents/cca.caffeinate.plist
launchctl load -w ~/Library/LaunchAgents/cca.server.plist
```

## Check / logs

```bash
launchctl list | grep cca
tail -f /tmp/cca-server.log /tmp/cca-server.err.log
```

## Uninstall

```bash
launchctl unload -w ~/Library/LaunchAgents/cca.server.plist
launchctl unload -w ~/Library/LaunchAgents/cca.caffeinate.plist
rm ~/Library/LaunchAgents/cca.*.plist
```
