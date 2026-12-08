# PeerJS feasibility without a backend

Research for issue #5. Researched 2026-12-08.

**Question:** Can PeerJS carry two-player online Versus play (room links `#/room/:id`, desktop and mobile browsers) with no backend of our own, and what are the limits?

## Answer

**Yes for signalling, with caveats. Fully reliable connectivity does not fit the "no backend" premise.**

- PeerJS 1.5.5 plus the free public PeerServer (`0.peerjs.com`) can do signalling without a server of our own. A room id can map directly to the host's peer id.
- PeerJS's own free TURN servers were **shut down in December 2023**, but their hard-coded credentials are still in the library's defaults. Without TURN, some pairs of players, most often one on cellular data or a strict corporate or CGNAT network, will never connect. The most-cited estimate is about 20% of sessions needing a relay. That figure is old and soft (see below).
- Using TURN safely needs short-lived credentials minted by a server. A static site can only ship a long-lived key in the JS bundle, and anyone can then spend our relay quota.

**Recommendation:** build v2 Versus on PeerJS and `0.peerjs.com` with no backend. Configure `iceServers` explicitly: free STUN (Google and/or `stun.cloudflare.com`). Optionally add Metered Open Relay's free 20 GB/month tier with its key in the bundle. Treat "can't connect" as an expected outcome that the UI handles: a timeout, a clear message, and a "try another network" hint. Do not promise that it always connects. If playtests show that many connections fail, add one tiny serverless function (for example a Cloudflare Worker) to mint Cloudflare TURN credentials. That is a single endpoint and still no database, but it is technically a backend, and it is a decision to make deliberately.

## Findings

### 1. Version and maintenance

- Latest stable on npm is **`peerjs@1.5.5`**, published 2025-06-07. A `2.0.0-beta.3` dist-tag also exists. (npm registry: `npm view peerjs`)
- The GitHub repo `peers/peerjs` is not archived and has about 13.5k stars and about 206 open issues. Its last functional commit was the 1.5.5 release (2025-06-07). Later commits through mid-2025 are Renovate dependency bumps, and the last push was 2026-02-27. (GitHub API: `repos/peers/peerjs`, commits, releases)
- The previous releases were 1.5.4 (2024-05) and 1.5.2 (2023-12). **Assessment:** maintained, but in slow, low-activity mode with essentially a single maintainer. The API is stable enough for a small game. Do not expect fast fixes.

### 2. Public PeerServer (`0.peerjs.com`): reliability and terms

- The library defaults to `CLOUD_HOST = "0.peerjs.com"` on port 443, with `secure` forced to true for the cloud host. (`lib/util.ts`, `lib/peer.ts`)
- **There are no published terms of service, usage limits or SLA.** Neither peerjs.com nor the docs page describes them. The only first-party statement is from the maintainer's TURN shutdown announcement: the public PeerServer "will remain operational". (GitHub Discussion peers/peerjs#1172, 2023-12-05)
- The server is live. `https://0.peerjs.com/` answers `{"name":"PeerJS Server", ... "location":"EU"}` and `/peerjs/id` returns a UUID (probed 2026-12-08). A status page exists at `status.peerjs.com/ib0l`.
- Reliability record: issue #1350 (Oct 2025, still open) reports the `open` event taking **from tens of seconds to 6+ minutes** on 0.peerjs.com over several days, while the status page showed green. Older outages appear in #941 (2022) and #851 (2021).
- **Assessment:** fine for a hobby game, but it is best-effort and owned by someone else. The game should show a "connecting to lobby..." state with a timeout. The server is open source (`peers/peerjs-server`, deployable with one command), so moving to a self-hosted signalling server later means changing only `host`/`port`/`path` options. Note that self-hosting would be a backend.

### 3. Custom peer ids (room id = host's peer id)

- Supported: `new Peer(id, options)`. The id must match `^[A-Za-z0-9]+(?:[ _-][A-Za-z0-9]+)*$`: alphanumerics, with single `-`, `_` or space allowed only between them. Otherwise the error is `invalid-id`. (`lib/utils/validateId.ts`, `lib/enums.ts`)
- If the id is already registered, the server replies `ID_TAKEN` and the client gets `unavailable-id`. (`peerjs-server/src/services/webSocketServer/index.ts`)
- **Namespace is global and shared by every PeerJS user of 0.peerjs.com.** Use a prefixed, high-entropy id, for example `wisdomkeeper-<10+ random base62 chars>`, so collisions and guessing are impractical. The room URL becomes `#/room/<random>`, and both sides derive the peer id `wisdomkeeper-<random>`. Hash routes are irrelevant to PeerJS, so they cause no problem.
- Anyone who knows the room id can connect. The host must accept the first guest's `connection` and reject or close later ones.
- `listAllPeers()` discovery is disabled on the cloud server. (`lib/peer.ts` doc comment) It isn't needed anyway.

### 4. STUN/TURN defaults, failure rates, TURN options

- **The library defaults are partly dead.** `DEFAULT_CONFIG.iceServers` = `stun:stun.l.google.com:19302` plus `turn:{eu-0,us-0}.turn.peerjs.com:3478` with user `peerjs` / `peerjsp`. (`lib/util.ts`, v1.5.5) The maintainer confirmed: "we can no longer offer free TURN services" because of abuse (Discussion #1172, Dec 2023; issue #1187). So by default **there is no working TURN**. Always pass `config: { iceServers: [...] }` explicitly.
- When ICE fails, PeerJS closes the connection with a `negotiation-failed` error. (`lib/negotiator.ts`, `iceConnectionState === "failed"`) Our UI must handle this event.
- **How often does it fail without TURN?** No current authoritative measurement exists. The widely quoted figure is about **20% of sessions needing a relay**, from callstats.io (2016) and vendor anecdotes. Philipp Hancke (WebRTC stats) cautions that the measurement method is error-prone and that the rate depends heavily on the network mix. ([fippo, "So I read that 20% of WebRTC calls fail"](https://medium.com/@fippo/67b185e49765)) Issues #1287 ("Works on wifi but fails over cellular", 2024), #948 ("Works on WIFI but not in 4G"), #1302 (iPhone hotspot) and #1324 show that **mobile carrier networks (symmetric NAT/CGNAT) are the typical failure case.** That matters because the game targets mobile. Treat the 20% figure as low confidence, but the direction is clear.
- **TURN options:**

  | Provider | Free allowance | Credentials | Static-site safe? |
  |---|---|---|---|
  | Metered Open Relay | 20 GB/month free (API key account); also a public static-auth secret | Browser fetches `iceServers` from Metered's endpoint using `apiKey` in the URL | Works from the browser, but the key is visible in the bundle and anyone can burn the 20 GB. The published static secret is shared with everyone. ([metered.ca/tools/openrelay](https://www.metered.ca/tools/openrelay/)) |
  | Cloudflare Realtime TURN | 1,000 GB/month free (shared with SFU), then $0.05/GB egress | Backend calls `generate-ice-servers` with the TURN key; TTL chosen by us (up to 48 h) | **No.** The docs say the key "stays on your server" and "Clients never receive the TURN key". It needs a backend or a Worker. ([CF docs](https://developers.cloudflare.com/realtime/turn/generate-credentials/), [FAQ](https://developers.cloudflare.com/realtime/turn/faq/)) Supports TURN over TLS on 443, which helps with strict firewalls. |
  | Self-hosted coturn | n/a | Shared-secret HMAC (REST) credentials need a server to mint | No, it is a backend by definition. |
  | Xirsys / Twilio (paid) | Small or no free tier | Server-side token APIs | No. Mentioned by users in #1187 and #1287. |

- **Free STUN:** Google `stun.l.google.com:19302` (PeerJS default) and Cloudflare `stun.cloudflare.com` (free and unlimited per Cloudflare). STUN credentials are not secret.
- Game traffic is tiny: turn-based card moves, likely a few KB per match. Even a leaked 20 GB/month key would serve a very large number of matches if used only by us. The risk is abuse by others, not our own use.

### 5. Reconnecting after a drop or refresh

- Two separate layers:
  1. **Signalling socket** (to 0.peerjs.com). `peer.on('disconnected')` then `peer.reconnect()` re-registers the same id. Existing P2P connections stay open. (`lib/peer.ts` `reconnect()`)
  2. **P2P DataConnection.** PeerJS does **not** auto-reconnect or do an ICE restart. A `failed` ICE state closes the connection. ICE `disconnected` is only logged and may recover by itself. (`lib/negotiator.ts`) The fix is app-level: on `close`, the guest calls `peer.connect(roomId)` again. (MDN's `restartIce()` exists, but PeerJS doesn't expose renegotiation.)
- **Page refresh:** a refresh destroys the `Peer`, so all connection state is lost.
  - The **host** re-registering the same room id works only after the server frees it. On a clean close (tab refresh) the server removes the client when its socket closes. On an unclean drop (mobile network loss) the id is held until the server's `alive_timeout`: 60 s per the README, 90 s in the current source default. Cloud server config is unknown. Until then, `new Peer(sameId)` gets `unavailable-id`. (`peerjs-server` README; `src/config/index.ts`; `webSocketServer/index.ts`)
  - The server lets a reconnecting client reclaim an id if it presents the same `token`. `token` is a `PeerOptions` field that defaults to a random value per `Peer`. Persisting it in `sessionStorage` and passing it back in theory allows an instant reclaim after refresh. This is an **undocumented** option: verify it in a spike before relying on it.
  - **Game state must survive on our side.** Host is authoritative: the host keeps match state in `sessionStorage`/`localStorage`, and after a reconnect the guest receives a full state snapshot, not a replay of deltas. Design the protocol around "snapshot on (re)connect".

### 6. Data channel reliability and ordering

- **Gotcha:** `peer.connect(id)` defaults to `reliable: false`, and PeerJS maps this to `createDataChannel(label, { ordered: !!reliable })`. So the default is **ordered: false**. (`lib/negotiator.ts`, `lib/dataconnection/DataConnection.ts`) PeerJS sets no `maxRetransmits`/`maxPacketLifeTime`, so delivery is still retransmitted (reliable), but **messages may arrive out of order**. (MDN `createDataChannel`: those limits apply "in unreliable mode" and default to `null`.)
- **Always call `peer.connect(roomId, { reliable: true, serialization: 'json' })`.** That gives an ordered, reliable SCTP channel, which is right for a turn-based card game. Still add a sequence number or turn counter to messages so that duplicates after a reconnect can be detected.
- Default serialization is `binary` (BinaryPack). `json` is simpler and enough for game messages.

### 7. Mobile browser issues

- All current mobile browsers support RTCDataChannel. iOS has WebKit-only engines, and iOS Safari has supported WebRTC since iOS 11.
- Main problems (from PeerJS issues; engine docs don't spell these out):
  - **Cellular NAT failures without TURN**: see section 4. This is the dominant risk.
  - **Backgrounding:** when a mobile user switches apps or locks the screen, the browser suspends the page's JS. The WebSocket to PeerServer and often the data channel drop, and the server will reap the id after `alive_timeout`. Expect "opponent left" whenever a player checks a message. Handle `visibilitychange` by reconnecting on return, and rely on the snapshot-on-reconnect design. (Inferred from platform behaviour; there is no single first-party doc. Treat as a design assumption to verify on real devices.)
  - iPhone hotspot and cross-network reports: #1302, #1303, #599 (old iOS 13).
- Must be served over HTTPS. Hostinger serves HTTPS, and the cloud host is forced secure, so there is no mixed-content issue.

## What breaks the "no backend" premise

1. **Reliable TURN with secret credentials.** This is the only hard break. Cloudflare (and coturn, Twilio, Xirsys) need a server to mint credentials. Options: (a) accept roughly 10-20% of hard-NAT pairs failing; (b) ship Metered's key in the bundle and accept that the quota can be abused; (c) add one serverless function to mint credentials.
2. **Dependence on a third-party signalling server with no terms or SLA.** This does not break the premise, but the game's online mode is only as available as `0.peerjs.com`. The fallback is to self-host `peerjs-server`, which is a backend.
3. Nothing else needs a backend. Room ids, matchmaking-by-link, game state and reconnect logic can all live in the client.

## Sources

- npm registry metadata: `npm view peerjs` (version 1.5.5, dist-tags)
- PeerJS source v1.5.5: `lib/util.ts` (DEFAULT_CONFIG, CLOUD_HOST), `lib/peer.ts` (options, `reconnect`, `listAllPeers`), `lib/utils/validateId.ts`, `lib/enums.ts` (PeerErrorType), `lib/negotiator.ts`, `lib/dataconnection/DataConnection.ts`, https://github.com/peers/peerjs
- PeerServer source and README: https://github.com/peers/peerjs-server (`src/config/index.ts`, `src/services/webSocketServer/index.ts`)
- TURN shutdown announcement: https://github.com/orgs/peers/discussions/1172 and https://github.com/peers/peerjs/issues/1187
- Cloud server issues: https://github.com/peers/peerjs/issues/1350, /941, /851
- Mobile/NAT issues: https://github.com/peers/peerjs/issues/1287, /948, /1302, /1324
- PeerJS docs: https://peerjs.com/docs/ (no cloud terms published)
- MDN: https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/createDataChannel, https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/restartIce
- Metered Open Relay: https://www.metered.ca/tools/openrelay/
- Cloudflare TURN: https://developers.cloudflare.com/realtime/turn/, /turn/generate-credentials/, /turn/faq/
- TURN-need estimate (secondary, low confidence): https://medium.com/@fippo/67b185e49765
