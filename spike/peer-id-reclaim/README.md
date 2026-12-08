# Spike: Host reclaims its peer id after a refresh

Throwaway branch for https://github.com/lucasmelz/wisdom-keeper/issues/13. Never merged.

- `ws-probe.mjs`: raw PeerServer protocol probe against `0.peerjs.com` (Node 22+, global WebSocket).
  `node ws-probe.mjs clean-same|clean-diff|live-same|live-diff|silent-diff`
- `index.html` + `public/peerjs.min.js` (peerjs 1.5.5): browser page. Serve with `npx vite spike/peer-id-reclaim`,
  open `?role=host&token=1` (or `token=0`) in one tab and `?role=guest&id=<host id>` in another, then refresh the Host.

Results (2026-12-08, Chromium, macOS):

| Case | Same token | New token |
|---|---|---|
| Old socket closed (tab refresh / close) | OPEN ~0.16 s | OPEN ~0.17 s |
| Old socket still open | OPEN ~0.2 s | ID-TAKEN |
| Old socket silently dead (no heartbeat) | OPEN ~0.2 s (same as above) | held ~104 s (2/2 runs) |

Guest redialling every 2 s reconnected ~2.2 s after each Host refresh (6/6).
