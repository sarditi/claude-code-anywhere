# platforms/windows/deploy — STUB (contribution welcome)

Windows equivalents of the macOS `deploy/` pieces. None implemented yet.

## Needed

- **Auto-start** — run the bridge at logon/boot and keep it alive. Options: a **Scheduled
  Task** (`schtasks` / Task Scheduler XML) with "run whether logged on or not" + restart
  on failure, or a **Windows Service** wrapper (e.g. `nssm`, or a native service). The
  equivalent of the two launchd agents (`cca.server`, `cca.caffeinate`).
- **Keep awake** — prevent sleep while the bridge runs: `powercfg /requests` +
  `SetThreadExecutionState`, or a small helper holding `ES_SYSTEM_REQUIRED`.
- **cloudflared/** — the tunnel setup. The `config.yml` is identical to macOS; what differs:
  - private loopback IP: `netsh interface ip add address` (vs macOS `ifconfig lo0 alias`)
  - service install: `cloudflared service install` registers a Windows service
  See `platforms/macos/deploy/cloudflared/README.md` for the shared tunnel/Access/WARP flow.

Keep additions under `platforms/windows/**`.
