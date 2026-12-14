# cloudflared on Windows — STUB (contribution welcome)

The Cloudflare tunnel + WARP private-network + Access design is shared and documented for
macOS at [`platforms/macos/deploy/cloudflared/README.md`](../../../macos/deploy/cloudflared/README.md).
The `config.yml` and the Zero Trust dashboard steps are **identical** on Windows. Only the
host-level commands differ:

| Step | macOS | Windows (to document/verify) |
|------|-------|------------------------------|
| Private loopback IP for the bridge | `sudo ifconfig lo0 alias 100.80.0.1/32 up` | `netsh interface ip add address "Loopback" 100.80.0.1 255.255.255.255` (via a Loopback adapter) |
| Run tunnel as a service | `sudo cloudflared service install` | `cloudflared service install` (registers a Windows service) |
| Credentials path | `/Users/<you>/.cloudflared/<ID>.json` | `%USERPROFILE%\.cloudflared\<ID>.json` |

Copy `platforms/macos/deploy/cloudflared/config.yml.example`, adjust the credentials path,
and route the private IP the same way. Verify the `netsh` loopback approach actually routes
through WARP before documenting it as final.
