// Raw PeerServer protocol probe: open, then reclaim with same/different token.
const BASE = 'wss://0.peerjs.com/peerjs?key=peerjs&version=1.5.5';
const rnd = () => Math.random().toString(36).slice(2, 10);
function connect(id, token, {heartbeat = true} = {}) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const ws = new WebSocket(`${BASE}&id=${id}&token=${token}`);
    let hb;
    ws.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.type === 'OPEN' || msg.type === 'ID-TAKEN' || msg.type === 'ERROR') {
        if (heartbeat && msg.type === 'OPEN') hb = setInterval(() => ws.readyState === 1 && ws.send(JSON.stringify({type:'HEARTBEAT'})), 5000);
        resolve({ ws, type: msg.type, ms: Math.round(performance.now() - t0), stop: () => clearInterval(hb) });
      }
    };
    ws.onerror = () => resolve({ ws, type: 'WS-ERROR', ms: Math.round(performance.now() - t0) });
  });
}
const mode = process.argv[2];
const id = `wisdomkeeper-spike-${rnd()}`, token = rnd();
const a = await connect(id, token);
console.log(mode, 'first open:', a.type, a.ms + 'ms');
if (mode === 'clean-same' || mode === 'clean-diff') {
  a.stop(); a.ws.close(); await new Promise(r => setTimeout(r, 300));
  const b = await connect(id, mode === 'clean-same' ? token : rnd());
  console.log(' reclaim after clean close:', b.type, b.ms + 'ms'); b.stop?.(); b.ws.close();
} else if (mode === 'live-same' || mode === 'live-diff') {
  // old socket still open (silent): like a refresh where the old socket isn't closed yet
  a.stop();
  const b = await connect(id, mode === 'live-same' ? token : rnd());
  console.log(' reclaim while old socket open:', b.type, b.ms + 'ms'); b.stop?.(); b.ws.close(); a.ws.close();
} else if (mode === 'silent-diff') {
  // unclean drop: old socket stays open but stops heartbeating; poll with new token every 5s
  a.stop(); const start = performance.now();
  for (;;) {
    const b = await connect(id, rnd());
    const s = Math.round((performance.now() - start) / 1000);
    if (b.type === 'OPEN') { console.log(` new-token reclaim OPEN after ${s}s`); b.stop(); b.ws.close(); break; }
    b.ws.close(); if (s > 300) { console.log(' gave up at 300s'); break; }
    await new Promise(r => setTimeout(r, 5000));
  }
  a.ws.close();
}
process.exit(0);
