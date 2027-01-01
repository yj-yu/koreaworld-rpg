// Wave B2 verification: byte-identity, backward-compatible client tests, resilient client state machine,
// HTTP fallback + auth/timeout handling, and live cross-language Python backbone.py E2E + auto-reconnect.
import { PY, runBackbone, stop as stopService } from '../research/nationsim/client/live-process.mjs';
import { hasNumpy } from '../scripts/lib/python.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeTile, start } from '../public/nationsim/nationsim-feed.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const requirePython = process.argv.includes('--require-python');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(fn, { timeoutMs = 10000, stepMs = 40, label = 'condition' } = {}) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await fn()) return;
    await sleep(stepMs);
  }
  throw new Error(`Timed out waiting for ${label} after ${timeoutMs} ms`);
}

function makeTileWithSnapMs(srcBuf, snapMs) {
  const copy = srcBuf.slice(0);
  new DataView(copy).setFloat64(16, snapMs, true);
  return copy;
}

// -----------------------------------------------------------------------------
// 1. Byte-identity & punctuation/ASCII checks
// -----------------------------------------------------------------------------
{
  const pubPath = path.join(root, 'public/nationsim/nationsim-feed.js');
  const resPath = path.join(root, 'research/nationsim/client/nationsim-feed.js');
  const selfPath = path.join(root, 'tests/nationsim-backbone-client.mjs');
  const pubBuf = fs.readFileSync(pubPath);
  const resBuf = fs.readFileSync(resPath);
  assert.equal(Buffer.compare(pubBuf, resBuf), 0, 'public and research nationsim-feed.js must be byte-identical');

  const banned = /[\u2014\u2013\u00B7]/;
  for (const [label, buf] of [
    ['public/nationsim/nationsim-feed.js', pubBuf],
    ['research/nationsim/client/nationsim-feed.js', resBuf],
    ['tests/nationsim-backbone-client.mjs', fs.readFileSync(selfPath)],
  ]) {
    assert.ok(!banned.test(buf.toString('utf8')), `${label} must not contain U+2014, U+2013, or U+00B7`);
  }
  assert.ok(!/[\uAC00-\uD7A3]/.test(pubBuf.toString('utf8')), 'public/nationsim/nationsim-feed.js must stay ASCII English for i18n');
}

// -----------------------------------------------------------------------------
// 2. Existing client regression suites
// -----------------------------------------------------------------------------
for (const rel of [
  'research/nationsim/client/test-decode.mjs',
  'research/nationsim/client/test-npc-feed.mjs',
]) {
  execFileSync(process.execPath, [path.join(root, rel)], { cwd: root, stdio: 'pipe' });
}

// -----------------------------------------------------------------------------
// 3. Pure-Node unit & resilience tests (unconditional, zero Python dependency)
// -----------------------------------------------------------------------------
const rawFix = fs.readFileSync(path.join(root, 'research/nationsim/client/fixture-tile.bin'));
const fixBuf = rawFix.buffer.slice(rawFix.byteOffset, rawFix.byteOffset + rawFix.byteLength);
const fixExp = JSON.parse(fs.readFileSync(path.join(root, 'research/nationsim/client/fixture-expected.json'), 'utf8'));
const fixCenter = [fixExp.tx * 1000 + 500, fixExp.tz * 1000 + 500];
const fixUtcNow = (fixExp.query_ms * 25) / 1000;
const fixTileUrlSuffix = `nsim_${fixExp.tx}_${fixExp.tz}_${fixExp.hour}.bin`;
assert.equal(decodeTile(fixBuf).snapMs, fixExp.snap_ms);

// 3.0 Forged huge record count in decodeTile must reject before allocating huge array
{
  const forged = new ArrayBuffer(56);
  const dv = new DataView(forged);
  dv.setUint32(0, 0x4d49534e, true);
  dv.setUint8(4, 1);
  dv.setUint8(5, 0);
  dv.setUint16(6, 20, true);
  dv.setUint32(24, 0xffffffff, true);
  const t0 = Date.now();
  assert.throws(() => decodeTile(forged), /truncated NSIM tile records/);
  assert.ok(Date.now() - t0 < 200, 'forged huge count threw immediately without huge allocation');
}

// 3a. Pure static mode contract
{
  const feed = start({ staticBase: '', getPlayerXZ: () => [0, 0] });
  try {
    assert.deepEqual(feed.status(), {
      mode: 'static',
      wsUrl: '',
      connected: false,
      retries: 0,
      tiles: 0,
      lastSnapMs: null,
    });
    assert.equal(await feed.world(), null);
    assert.equal(await feed.chat(1, 'hello'), null);
    assert.equal(await feed.ask(1), null);
  } finally {
    feed.stop();
  }
}

// Mock WebSocket helper for deterministic unit tests
function createMockWSClass() {
  const instances = [];
  class MockWebSocket {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSING = 2;
    static CLOSED = 3;
    constructor(url) {
      this.url = url;
      this.readyState = 0;
      this.binaryType = 'blob';
      this.sent = [];
      this.closed = false;
      this.onopen = null;
      this.onmessage = null;
      this.onerror = null;
      this.onclose = null;
      instances.push(this);
    }
    send(data) {
      if (this.readyState !== 1) throw new Error('socket not open');
      this.sent.push(data);
    }
    close() {
      if (this.closed) return;
      this.closed = true;
      this.readyState = 3;
    }
    emitOpen() {
      this.readyState = 1;
      this.onopen?.({});
    }
    emitMessage(data) {
      this.onmessage?.({ data });
    }
    emitError() {
      this.readyState = 3;
      this.onerror?.({});
    }
    emitClose() {
      this.readyState = 3;
      this.onclose?.({});
    }
  }
  return { MockWebSocket, instances };
}

// 3b. Reconnect + static fallback + no double retry increment + late static fetch race guard
{
  const origWS = globalThis.WebSocket;
  const origFetch = globalThis.fetch;
  const { MockWebSocket, instances } = createMockWSClass();
  let deferStatic = false;
  let deferredResolvers = [];

  globalThis.WebSocket = MockWebSocket;
  globalThis.fetch = async (url) => {
    const s = String(url);
    if (!s.endsWith(fixTileUrlSuffix)) return { ok: false };
    if (deferStatic) {
      return await new Promise((resolve) => {
        deferredResolvers.push(() => resolve({ ok: true, arrayBuffer: async () => fixBuf }));
      });
    }
    return { ok: true, arrayBuffer: async () => fixBuf };
  };

  let feed = null;
  try {
    feed = start({
      wsUrl: 'http://127.0.0.1:9999/ws',
      token: 'tok-abc',
      staticBase: 'https://static.example/nsim',
      getPlayerXZ: () => fixCenter,
      nowMs: () => fixUtcNow,
      reconnect: true,
      reconnectBaseMs: 50,
      reconnectMaxMs: 120,
    });
    assert.equal(instances.length, 1);
    assert.equal(feed.status().wsUrl, 'ws://127.0.0.1:9999/ws');
    assert.equal(instances[0].url, 'ws://127.0.0.1:9999/ws?token=tok-abc');
    assert.equal(feed.status().mode, 'reconnecting');

    // Fire BOTH onerror and onclose on the same socket: retries must increment exactly once
    instances[0].emitError();
    instances[0].emitClose();
    assert.equal(feed.status().mode, 'reconnecting');
    assert.equal(feed.status().connected, false);
    assert.equal(feed.status().retries, 1, 'onerror + onclose must not double-increment retries');

    // Immediate static fallback must serve tiles and clear busy()
    await waitFor(() => !feed.busy(), { timeoutMs: 2000, stepMs: 10, label: 'static fallback settle' });
    assert.equal(feed.busy(), false);
    assert.ok(feed.status().tiles >= 1, 'static fallback populated tile cache');
    assert.equal(feed.status().lastSnapMs, fixExp.snap_ms);
    assert.ok(feed.segmentsNear(fixCenter[0], fixCenter[1], 2000).length > 0);

    // Wait for backoff reconnect socket #1 to be created and open
    await waitFor(() => instances.length >= 2, { timeoutMs: 2000, stepMs: 15, label: 'reconnect socket #1' });
    const sock1 = instances[1];
    sock1.emitOpen();
    assert.equal(feed.status().mode, 'live');
    assert.equal(feed.status().connected, true);
    assert.equal(feed.status().retries, 0, 'retries resets on open');
    assert.ok(sock1.sent.some((m) => JSON.parse(m).sub), 're-subscribes immediately on open');

    // Heartbeat without rid is ignored cleanly; Uint8Array binary frame is decoded cleanly
    sock1.emitMessage(JSON.stringify({ hb: 123456, n: 1, mode: 'active' }));
    const liveSnap1 = fixExp.snap_ms + 60000;
    const liveView = new Uint8Array(makeTileWithSnapMs(fixBuf, liveSnap1));
    sock1.emitMessage(liveView);
    assert.equal(feed.status().lastSnapMs, liveSnap1);

    // Late static fetch race guard: drop sock1 while static fetch is deferred, then reconnect before static resolves
    deferStatic = true;
    sock1.emitClose();
    assert.equal(feed.status().mode, 'reconnecting');
    assert.equal(feed.status().retries, 1);
    assert.ok(deferredResolvers.length >= 1, 'deferred static fetch kicked off on disconnect');

    await waitFor(() => instances.length >= 3, { timeoutMs: 2000, stepMs: 15, label: 'reconnect socket #2' });
    const sock2 = instances[2];
    sock2.emitOpen();
    const liveSnap2 = fixExp.snap_ms + 120000;
    sock2.emitMessage(makeTileWithSnapMs(fixBuf, liveSnap2));
    assert.equal(feed.status().lastSnapMs, liveSnap2);

    // Resolve stale static fetch AFTER live reconnect: must NOT overwrite live tile!
    for (const r of deferredResolvers) r();
    deferredResolvers = [];
    await sleep(30);
    assert.equal(feed.status().lastSnapMs, liveSnap2, 'late static fetch must not overwrite live tile');
    assert.equal(feed.status().mode, 'live');
  } finally {
    feed?.stop();
    globalThis.WebSocket = origWS;
    globalThis.fetch = origFetch;
  }
}

// 3c. reconnect: false degrades cleanly to static with 0 retries scheduled
{
  const origWS = globalThis.WebSocket;
  const origFetch = globalThis.fetch;
  const { MockWebSocket, instances } = createMockWSClass();
  globalThis.WebSocket = MockWebSocket;
  globalThis.fetch = async () => ({ ok: false });

  let feed = null;
  try {
    feed = start({
      wsUrl: 'ws://127.0.0.1:9998',
      staticBase: 'https://static.example/nsim',
      getPlayerXZ: () => fixCenter,
      nowMs: () => fixUtcNow,
      reconnect: false,
      reconnectBaseMs: 25,
      reconnectMaxMs: 50,
    });
    assert.equal(instances.length, 1);
    instances[0].emitError();
    instances[0].emitClose();
    await sleep(90);
    assert.equal(instances.length, 1, 'reconnect:false must not schedule reconnects');
    assert.equal(feed.status().mode, 'static');
    assert.equal(feed.status().retries, 0);
    assert.equal(feed.status().connected, false);
  } finally {
    feed?.stop();
    globalThis.WebSocket = origWS;
    globalThis.fetch = origFetch;
  }
}

// 3d. setServer() + persist localStorage
{
  const origWS = globalThis.WebSocket;
  const origLS = globalThis.localStorage;
  const { MockWebSocket, instances } = createMockWSClass();
  const store = new Map();
  globalThis.WebSocket = MockWebSocket;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
  };

  let feed = null;
  try {
    feed = start({ staticBase: '', getPlayerXZ: () => [0, 0] });
    assert.equal(feed.status().mode, 'static');

    const st1 = feed.setServer('https://gpu.example:8443/ws', { persist: true });
    assert.equal(st1.wsUrl, 'wss://gpu.example:8443/ws');
    assert.equal(st1.mode, 'reconnecting');
    assert.equal(store.get('nationsim'), 'wss://gpu.example:8443/ws');
    assert.equal(instances.length, 1);

    instances[0].emitOpen();
    assert.equal(feed.status().mode, 'live');
    assert.equal(feed.status().connected, true);

    const st2 = feed.setServer('', { persist: true });
    assert.equal(st2.wsUrl, '');
    assert.equal(st2.mode, 'static');
    assert.equal(st2.connected, false);
    assert.equal(store.has('nationsim'), false, 'setServer empty must remove localStorage key');
    assert.equal(instances[0].closed, true, 'previous WS must be closed on setServer');

    // Invalid URL degrades cleanly to static without throwing
    const stBad = feed.setServer('not-a-url', { persist: true });
    assert.equal(stBad.wsUrl, '');
    assert.equal(stBad.mode, 'static');
    assert.equal(stBad.connected, false);

    // Optional token update via setServer()
    const stTok = feed.setServer('ws://127.0.0.1:9997/ws', { token: 'updated-tok' });
    assert.equal(stTok.mode, 'reconnecting');
    assert.equal(instances[instances.length - 1].url, 'ws://127.0.0.1:9997/ws?token=updated-tok');

    // Throwing localStorage in setServer(..., { persist: true }) must not throw
    globalThis.localStorage = {
      getItem: () => { throw new Error('storage blocked'); },
      setItem: () => { throw new Error('quota exceeded'); },
      removeItem: () => { throw new Error('storage blocked'); },
    };
    const stThrow1 = feed.setServer('ws://127.0.0.1:9996/ws', { persist: true });
    assert.equal(stThrow1.wsUrl, 'ws://127.0.0.1:9996/ws');
    const stThrow2 = feed.setServer('', { persist: true });
    assert.equal(stThrow2.wsUrl, '');

    // setServer() after stop() is a safe no-op that does not spawn a new socket
    const countBeforeStop = instances.length;
    feed.stop();
    const stAfterStop = feed.setServer('ws://127.0.0.1:9995/ws');
    assert.equal(stAfterStop.mode, 'static');
    assert.equal(stAfterStop.connected, false);
    assert.equal(instances.length, countBeforeStop, 'setServer after stop must not create a socket');
  } finally {
    feed?.stop();
    globalThis.WebSocket = origWS;
    if (origLS === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = origLS;
  }
}

// 3e. HTTP fallback against local Node HTTP server (auth header, structured 503, timeout abort)
{
  const origWS = globalThis.WebSocket;
  const { MockWebSocket, instances } = createMockWSClass();
  const seenAuth = [];
  const srv = http.createServer((req, res) => {
    seenAuth.push(req.headers.authorization || '');
    if (req.headers.authorization !== 'Bearer secret-xyz') {
      res.writeHead(401, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'unauthorized' }));
      return;
    }
    if (req.method === 'GET' && req.url === '/api/world') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: true, agents: 1234, estimated: true }));
      return;
    }
    if (req.method === 'POST' && req.url === '/api/chat') {
      let body = '';
      req.on('data', (c) => { body += c; });
      req.on('end', () => {
        const msg = JSON.parse(body || '{}');
        if (msg.text === 'offline') {
          res.writeHead(503, { 'content-type': 'application/json' });
          res.end(JSON.stringify({ ok: false, available: false, error: 'minds_unavailable', estimated: true }));
          return;
        }
        if (msg.text === 'broken503') {
          res.writeHead(503, { 'content-type': 'application/json' });
          res.end(JSON.stringify({ error: 'proxy_down' }));
          return;
        }
        if (msg.text === 'slow') {
          const t = setTimeout(() => {
            if (!res.writableEnded) {
              res.writeHead(200, { 'content-type': 'application/json' });
              res.end(JSON.stringify({ ok: true, available: true, reply: 'too late' }));
            }
          }, 500);
          t.unref();
          return;
        }
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ ok: true, available: true, id: msg.id, reply: 'hi back', estimated: true }));
      });
      return;
    }
    res.writeHead(404);
    res.end();
  });

  await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
  const httpPort = srv.address().port;
  globalThis.WebSocket = MockWebSocket;

  let feed = null;
  let feedQ = null;
  try {
    feed = start({
      wsUrl: `ws://127.0.0.1:${httpPort}`,
      token: 'secret-xyz',
      reconnect: false,
      getPlayerXZ: () => [0, 0],
    });
    instances[0].emitClose();

    const w = await feed.world(2000);
    assert.deepEqual(w, { ok: true, agents: 1234, estimated: true });

    const cOk = await feed.chat(7, 'hi', 2000);
    assert.equal(cOk.ok, true);
    assert.equal(cOk.reply, 'hi back');

    const c503 = await feed.chat(7, 'offline', 2000);
    assert.equal(c503.available, false);
    assert.equal(c503.error, 'minds_unavailable');

    const cBroken = await feed.chat(7, 'broken503', 2000);
    assert.equal(cBroken, null, 'unstructured 503 must return null');

    const t0 = Date.now();
    const cTimeout = await feed.chat(7, 'slow', 60);
    assert.equal(cTimeout, null, 'slow HTTP chat must abort on timeout');
    assert.ok(Date.now() - t0 < 400, 'timeout abort should resolve promptly');

    // Query-string token extraction fallback & URL ?token= precedence over initial token
    feedQ = start({
      wsUrl: `ws://127.0.0.1:${httpPort}?token=secret-xyz`,
      token: 'wrong-initial-token',
      reconnect: false,
      getPlayerXZ: () => [0, 0],
    });
    assert.ok(instances[1].url.includes('token=secret-xyz'), 'WS connect URL prefers URL ?token= over initial token');
    assert.ok(!instances[1].url.includes('wrong-initial-token'), 'WS connect URL does not leak overridden initial token');
    instances[1].emitClose();
    const wQ = await feedQ.world(2000);
    assert.equal(wQ.agents, 1234, 'HTTP Authorization header prefers URL ?token= over initial token');
    assert.ok(seenAuth.every((h) => h === 'Bearer secret-xyz'), 'all HTTP fallbacks sent expected Bearer token');
  } finally {
    feed?.stop();
    feedQ?.stop();
    globalThis.WebSocket = origWS;
    await new Promise((resolve) => srv.close(resolve));
  }
}

// 3f. Pending WS requests resolve to null on disconnect/stop; httpJson stale response discarded across setServer();
// fetchStatic passes AbortSignal and aborts cleanly on stop() (both per-tile and hour-pack modes)
{
  const origWS = globalThis.WebSocket;
  const origFetch = globalThis.fetch;
  const { MockWebSocket, instances } = createMockWSClass();
  globalThis.WebSocket = MockWebSocket;

  let feedWs = null;
  let feedHttp = null;
  let feedStaticTile = null;
  let feedStaticPack = null;
  try {
    // Pending WS ask/world/chat resolve cleanly to null on disconnect and on stop()
    feedWs = start({
      wsUrl: 'ws://127.0.0.1:9994',
      reconnect: false,
      getPlayerXZ: () => [0, 0],
    });
    instances[0].emitOpen();
    const pendingDisc = Promise.all([
      feedWs.ask(1, 5000),
      feedWs.world(5000),
      feedWs.chat(1, 'hello', 5000),
    ]);
    instances[0].emitClose();
    assert.deepEqual(await pendingDisc, [null, null, null], 'pending WS calls resolve to null on disconnect');

    feedWs.setServer('ws://127.0.0.1:9994');
    instances[1].emitOpen();
    const pendingStop = Promise.all([
      feedWs.ask(2, 5000),
      feedWs.world(5000),
      feedWs.chat(2, 'hi', 5000),
    ]);
    feedWs.stop();
    assert.deepEqual(await pendingStop, [null, null, null], 'pending WS calls resolve to null on stop()');

    // httpJson stale response discarded across setServer() even when buffered response resolves after switch
    let releaseFetch = null;
    let releaseJson = null;
    let callIdx = 0;
    globalThis.fetch = (_url, _opts) => {
      callIdx++;
      if (callIdx === 1) {
        return new Promise((resolve) => {
          releaseFetch = () => resolve({ ok: true, json: async () => ({ agents: 777, stale: true }) });
        });
      }
      return Promise.resolve({
        ok: true,
        json: () => new Promise((resolve) => {
          releaseJson = () => resolve({ agents: 888, stale: true });
        }),
      });
    };
    feedHttp = start({
      wsUrl: 'ws://127.0.0.1:9993',
      reconnect: false,
      getPlayerXZ: () => [0, 0],
    });
    instances[instances.length - 1].emitClose();

    const pStaleFetch = feedHttp.world(5000);
    await waitFor(() => typeof releaseFetch === 'function', { timeoutMs: 1000, stepMs: 5, label: 'deferred fetch' });
    feedHttp.setServer('ws://127.0.0.1:9992');
    releaseFetch();
    assert.equal(await pStaleFetch, null, 'httpJson discards response resolved after setServer()');

    instances[instances.length - 1].emitClose();
    const pStaleJson = feedHttp.world(5000);
    await waitFor(() => typeof releaseJson === 'function', { timeoutMs: 1000, stepMs: 5, label: 'deferred json' });
    feedHttp.setServer('ws://127.0.0.1:9991');
    releaseJson();
    assert.equal(await pStaleJson, null, 'httpJson discards r.json() resolved after setServer()');

    // fetchStatic passes AbortSignal and aborts cleanly on stop() (per-tile and pack modes)
    const tileSignals = [];
    globalThis.fetch = (_url, opts) => {
      assert.ok(opts && opts.signal instanceof AbortSignal, 'fetchStatic must pass AbortSignal');
      tileSignals.push(opts.signal);
      return new Promise((_resolve, reject) => {
        opts.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
      });
    };
    feedStaticTile = start({
      staticBase: 'https://static.example/tiles',
      pack: false,
      getPlayerXZ: () => fixCenter,
      nowMs: () => fixUtcNow,
    });
    assert.ok(tileSignals.length === 9, 'per-tile static fetch started 9 tile requests');
    assert.ok(tileSignals.every((s) => !s.aborted));
    feedStaticTile.stop();
    assert.ok(tileSignals.every((s) => s.aborted), 'stop() aborted all per-tile static fetches');

    const packSignals = [];
    globalThis.fetch = (_url, opts) => {
      assert.ok(opts && opts.signal instanceof AbortSignal, 'fetchStatic pack mode must pass AbortSignal');
      packSignals.push(opts.signal);
      return new Promise((_resolve, reject) => {
        opts.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
      });
    };
    feedStaticPack = start({
      staticBase: 'https://static.example/tiles',
      pack: true,
      getPlayerXZ: () => fixCenter,
      nowMs: () => fixUtcNow,
    });
    assert.equal(packSignals.length, 1, 'hour-pack static fetch started 1 pack request');
    assert.equal(packSignals[0].aborted, false);
    feedStaticPack.stop();
    assert.equal(packSignals[0].aborted, true, 'stop() aborted hour-pack static fetch');
  } finally {
    feedWs?.stop();
    feedHttp?.stop();
    feedStaticTile?.stop();
    feedStaticPack?.stop();
    globalThis.WebSocket = origWS;
    globalThis.fetch = origFetch;
  }
}

// -----------------------------------------------------------------------------
// 4. Cross-language live Python backbone.py E2E + Kill/Restart Auto-Reconnect
// -----------------------------------------------------------------------------
async function spawnBackbone(port = 0, originUtcMs = 0) {
  const args = [
    path.join(root, 'research/nationsim/backbone.py'),
    '--profile', 'rtx5080-dev',
    '--synthetic', '4x4',
    '--agents', '4000',
    '--port', String(port),
    '--origin-utc-ms', String(originUtcMs),
    '--tick', '0.2',
    '--idle-tick', '1.0',
  ];
  const { p: proc, port: boundPort } = await runBackbone(args, root);
  let closed;
  const stop = () => closed ??= stopService(proc, 5000).then(() => proc.exitCode);
  return { proc, port: boundPort, stop };
}

if (!hasNumpy(PY)) {
  if (requirePython) {
    throw new Error('Python with NumPy is required (--require-python)');
  }
  console.log('[SKIP] Python/NumPy unavailable; pure-Node backbone client tests passed');
} else {
  // Cover CUDA detection and the missing-module case even on a CPU-only CI runner.
  execFileSync(PY, ['-B', '-m', 'unittest', 'nationsim.tests.test_backbone.TestProfilesAndPreflight'], {
    cwd: path.join(root, 'research'), windowsHide: true, stdio: 'pipe',
  });
  // Pin WorldClock to Thursday 12:00 PM game time (matching test-talk.mjs) for deterministic daytime street traffic
  const originUtcMs = Math.round(Date.now() - (3 * 86400 + 12 * 3600) * 25);
  let srv1 = null;
  let srv2 = null;
  let feed = null;
  try {
    srv1 = await spawnBackbone(0, originUtcMs);
    const port = srv1.port;

    // HTTP /healthz & /api/world
    const hz = await (await fetch(`http://127.0.0.1:${port}/healthz`)).json();
    assert.equal(hz.ok, true);
    assert.equal(hz.agents, 4000);

    const wHttp = await (await fetch(`http://127.0.0.1:${port}/api/world`)).json();
    assert.equal(wHttp.agents, 4000);
    assert.equal(wHttp.estimated, true);
    assert.ok(Array.isArray(wHttp.hot_tiles) && wHttp.hot_tiles.length > 0, 'hot_tiles populated');

    const [tx, tz] = String(wHttp.hot_tiles[0][0]).split('_').map(Number);
    const cx = tx * 1000 + 500;
    const cz = tz * 1000 + 500;

    // Live WebSocket client via nationsim-feed.js
    feed = start({
      wsUrl: `ws://127.0.0.1:${port}`,
      getPlayerXZ: () => [cx, cz],
      clock: { originUtcMs },
      reconnectBaseMs: 150,
      reconnectMaxMs: 600,
    });

    await waitFor(
      () => feed.status().mode === 'live' && feed.status().connected && feed.segmentsNear(cx, cz, 800).length > 0,
      { timeoutMs: 10000, stepMs: 50, label: 'initial live WS tiles' },
    );

    const stLive = feed.status();
    assert.equal(stLive.mode, 'live');
    assert.equal(stLive.connected, true);
    assert.ok(stLive.tiles > 0);
    assert.equal(typeof stLive.lastSnapMs, 'number');

    const segs = feed.segmentsNear(cx, cz, 800);
    const sampleId = segs[0].id;
    const asked = await feed.ask(sampleId, 4000);
    assert.ok(asked && asked.id === sampleId, 'ask() returned live agent facts');

    const wWs = await feed.world(4000);
    assert.ok(wWs && wWs.agents === 4000 && wWs.estimated === true && wWs.clock);

    const chatRes = await feed.chat(sampleId, 'hello', 4000);
    assert.ok(chatRes && chatRes.available === false && chatRes.error === 'minds_unavailable' && chatRes.estimated === true);

    // Kill & Restart Automatic Reconnect Proof (live -> reconnecting -> live with fresh srv2 tiles)
    const snapBeforeKill = feed.status().lastSnapMs;
    assert.equal(typeof snapBeforeKill, 'number', 'lastSnapMs recorded before kill');
    const exitCode1 = await srv1.stop();
    assert.equal(exitCode1, 0, 'backbone.py shut down cleanly');
    srv1 = null;

    await waitFor(
      () => feed.status().mode === 'reconnecting' && feed.status().connected === false,
      { timeoutMs: 5000, stepMs: 40, label: 'reconnecting state after server shutdown' },
    );

    srv2 = await spawnBackbone(port, originUtcMs);
    assert.equal(srv2.port, port, 'respawned on exact same port');

    await waitFor(
      () => feed.status().mode === 'live'
        && feed.status().connected === true
        && feed.status().retries === 0
        && feed.segmentsNear(cx, cz, 800).length > 0
        && typeof feed.status().lastSnapMs === 'number'
        && feed.status().lastSnapMs > snapBeforeKill,
      { timeoutMs: 10000, stepMs: 50, label: 'automatic live reconnect with fresh tiles after server restart' },
    );
    assert.ok(feed.status().lastSnapMs > snapBeforeKill, 'fresh binary tiles arrived from restarted srv2');

    const wAfter = await feed.world(4000);
    assert.ok(wAfter && wAfter.agents === 4000 && wAfter.estimated === true, 'world() succeeds after auto-reconnect');

    // Runtime setServer() disconnect & reconnect
    const stStatic = feed.setServer('');
    assert.equal(stStatic.mode, 'static');
    assert.equal(stStatic.connected, false);
    assert.equal(stStatic.wsUrl, '');

    feed.setServer(`ws://127.0.0.1:${port}`);
    await waitFor(
      () => feed.status().mode === 'live' && feed.status().connected === true && feed.segmentsNear(cx, cz, 800).length > 0,
      { timeoutMs: 10000, stepMs: 50, label: 'setServer reconnect' },
    );

    console.log(`[PASS] nationsim-backbone-client: byte-identical, unit/resilience/HTTP-fallback, live Python backbone E2E + kill/restart auto-reconnect (port ${port}, ${segs.length} segs)`);
  } finally {
    feed?.stop();
    if (srv1) await srv1.stop();
    if (srv2) await srv2.stop();
  }
}
