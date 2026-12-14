# Cloudflare — zero-inbound, device-gated access

Goal: reach the bridge (`127.0.0.1:7771`) from the phone with **no inbound ports** on the
desktop and **without Cloudflare seeing your session content**. Use the **WARP
private-network** path, not a public hostname.

## Why private-network (not public hostname)

| Path | Domain needed | Cloudflare sees content? |
|------|---------------|--------------------------|
| **Private network over WARP** ✅ | No (free team domain) | No — carries ciphertext at L3/L4 |
| Public hostname + Access | Yes | Yes — TLS-terminates at the edge |

## One-time setup

### A. Zero Trust org
1. Create a free Zero Trust organization → you get `yourteam.cloudflareaccess.com`.
2. Set the account **spend limit to $0** (Billing) so you can't slip onto a paid tier.

### B. Tunnel on the desktop (outbound-only)
```bash
cloudflared tunnel login
cloudflared tunnel create cca
# note the Tunnel ID + the credentials json written to ~/.cloudflared/<ID>.json
```
Copy `config.yml.example` to `~/.cloudflared/config.yml`, fill in `<TUNNEL_ID>`, then:
```bash
cloudflared tunnel run cca        # or install as a service (below)
```

### C. Private route to the bridge
The bridge is on loopback. To keep it off the LAN too, bind it to a **private loopback
alias** and route just that /32 through the tunnel:
```bash
# add a private alias IP on the desktop (does not touch your LAN)
sudo ifconfig lo0 alias 100.80.0.1/32 up
# tell the bridge to listen there:  server/.env ->  CCA_HOST=100.80.0.1
# route that IP through the tunnel so WARP clients can reach it:
cloudflared tunnel route ip add 100.80.0.1/32 cca
```
(Alternatively keep `CCA_HOST=127.0.0.1` and route your LAN subnet — simpler, but then the
bridge is reachable on the LAN. The alias keeps zero LAN exposure.)

Enable WARP routing in `~/.cloudflared/config.yml` (see `config.yml.example`).

### D. Split Tunnels (so the phone sends that IP down WARP)
Zero Trust → Settings → WARP Client → Split Tunnels (Include mode) → add `100.80.0.1/32`.

### E. Access policy (device/identity gate)
Zero Trust → Access → add an application (Self-hosted / private) for the route, policy:
- **Allow** your identity (email OTP or your IdP), **Require → WARP**.
- Lock **enrollment** (Settings → WARP Client → Device enrollment permissions) to your one
  identity so no other device can join. (A true single-device bind needs MDM-pushed
  Device UUID — see `docs/design.md` §5.)
- (Optional, defense in depth) set `CF_ACCESS_TEAM_DOMAIN` + `CF_ACCESS_AUD` in
  `server/.env` to verify the Access JWT inside the bridge too.

### F. Phone
Install **WARP**, enroll in `yourteam.cloudflareaccess.com`, then open
`http://100.80.0.1:7771` (or `https://` if you front it with TLS). Add to Home Screen.

## Install cloudflared as a login service (always-on)
```bash
sudo cloudflared service install        # runs the tunnel from ~/.cloudflared/config.yml
```

> Verify the data path is direct/relayed and content stays opaque: `cloudflared tunnel
> info cca`. Never enable Gateway HTTP/TLS inspection for this route — that would let
> Cloudflare see content.
