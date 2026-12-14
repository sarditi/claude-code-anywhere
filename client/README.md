# client — mobile PWA (React + xterm.js)

A phone/tablet terminal into the real harness, served by the bridge in `server/`.

## Develop

```bash
npm install
npm run dev          # Vite dev server; proxies /ws -> 127.0.0.1:7771 (run the bridge too)
```

## Build (what the bridge serves)

```bash
npm run build        # -> dist/, served by server/server.js at http://127.0.0.1:7771
```

## UI

- **Terminal** (xterm.js) — the real harness; type directly, pinch-scroll, select.
- **Compose bar** — dictate with the **on-device OS keyboard mic** (nothing leaves the
  phone), then **Send** (adds Enter) or **↳** (no Enter).
- **Key bar** — Esc / Tab / arrows / ^C / ^D / ^L / ^R / `|` `/` `~` `-`.
- **Macro bar** — quick snippets; edit via `localStorage["cca.macros"]` (JSON array of
  `{label, text}`; a trailing `\r` sends Enter).
- Auto-reconnects; the `tmux` session keeps running server-side while disconnected.

Add it to your home screen (Share → Add to Home Screen) for a full-screen standalone app.
