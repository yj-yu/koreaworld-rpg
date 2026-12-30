// Two isolated browser profiles and a second tab. Real WebSockets, SQLite and
// IndexedDB, accelerated synthetic server. Also exercise a full slot with a
// deterministic responder, separately from the real transport.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { MindService, serve as serveMinds } from '../research/seoulsim/society/mind-service.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { PY, runBackbone, stop } from '../research/nationsim/client/live-process.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
execFileSync(PY, ['-B', '-m', 'unittest', 'nationsim.tests.test_shared_world', 'nationsim.tests.test_visit_mix'],
  { cwd: join(root, 'research'), stdio: 'inherit' });
const dir = mkdtempSync(join(tmpdir(), 'koop-shared-'));
const modules = new Map(['nationsim-feed.js', 'community.js'].map(f => ['/' + f, readFileSync(join(root, 'public/nationsim', f))]));
const http = createServer((req, res) => {
  if (modules.has(req.url)) res.writeHead(200, { 'content-type': 'text/javascript' }).end(modules.get(req.url));
  else if (req.url === '/') res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>Shared world test</title>');
  else res.writeHead(404).end();
});
await new Promise(resolve => http.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + http.address().port;
const errors = [];
let browser, service;
let port = 0;
async function launch(folder) {
  service = await runBackbone([
    'research/nationsim/backbone.py', '--profile', 'rtx5080-dev', '--backend', 'numpy', '--device', 'cpu',
    '--synthetic', '4x4', '--agents', '512', '--port', String(port), '--tick', '.1', '--idle-tick', '.2',
    '--shared-world', '--state-dir', join(dir, folder), '--shared-hour-s', '4', '--shared-origin', origin,
  ], root);
  port = service.port;
}
async function halt() {
  const child = service.p;
  service = null;
  await stop(child);
  assert.equal(child.exitCode, 0);
}
async function page(context, sido = '서울') {
  const tab = await context.newPage();
  tab.setDefaultTimeout(12000);
  tab.on('pageerror', e => errors.push(e.message));
  await tab.goto(origin);
  await tab.evaluate(async ({ server, region }) => {
    const { start } = await import('./nationsim-feed.js');
    window.reports = [];
    window.server = server;
    window.WebSocket = class extends WebSocket {
      constructor(url) {
        super(url);
        window.transport = this;
        this.addEventListener('message', ev => {
          if (window.loseAck && typeof ev.data === 'string' && JSON.parse(ev.data).community?.ack?.length) {
            ev.stopImmediatePropagation();
            window.loseAck = false;
            window.lost = true;
          }
        });
      }
      send(text) {
        const m = JSON.parse(text);
        if (m.community) window.reports.push(m);
        super.send(text);
      }
    };
    window.feed = start({ wsUrl: server, reconnectBaseMs: 120, reconnectMaxMs: 360,
      getPlayerXZ: () => [123.456, 987.654], areaAt: () => ({ sido: region, gu: 'private' }) });
  }, { server: 'ws://127.0.0.1:' + port + '/ws', region: sido });
  return tab;
}
const info = p => p.evaluate(() => feed.community());
const attached = p => p.waitForFunction(() => feed.community().attached);
const eligible = p => p.waitForFunction(() => feed.community().instance);
const consent = p => p.evaluate(() => feed.joinCommunity(server, feed.community().instance));
const disconnected = p => p.waitForFunction(() => !feed.status().connected && !feed.community().attached);

// No subscriptions, no hand-authored profiles. Re-observing the same lunch
// across a mind checkpoint must not create a second encounter.
async function idleLunch() {
  const checkpoint = join(dir, 'lunch.jsonl');
  for (const reload of [false, true]) {
    const minds = new MindService({ personaCorpusPath: null });
    if (reload) assert.equal(minds.load(checkpoint).loaded, 8);
    const server = await serveMinds(minds, 0, { servedOnly: true, host: '127.0.0.1' });
    try {
      const { stdout } = await promisify(execFile)(PY, ['-B', '-c',
        'import json,sys; from nationsim.tests.test_shared_world import idle_lunch; print(json.dumps(idle_lunch(sys.argv[1])))',
        'http://127.0.0.1:' + server.address().port],
      { cwd: join(root, 'research'), env: { ...process.env, NO_PROXY: '127.0.0.1' } });
      const { candidates, overrides, rounds: [first, again] } = JSON.parse(stdout);
      assert.equal(candidates, 4);
      assert.equal(overrides, 0);
      if (reload) assert.equal(first, 0);
      else assert.ok(first > 0 && first <= candidates);
      assert.equal(again, 0);
      console.log('Idle lunch', { reload, candidates, first, again, overrides });
      if (!reload) minds.save(checkpoint);
    } finally { await new Promise(resolve => server.close(resolve)); }
  }
}

try {
  await idleLunch();
  await launch('one');
  const denied = await fetch('http://127.0.0.1:' + port + '/api/chat', {
    method: 'POST', headers: { origin: 'http://unpaired.invalid' }, body: '{}',
  });
  assert.equal(denied.status, 403);
  const chrome = '/usr/bin/google-chrome';
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || (existsSync(chrome) ? chrome : undefined) });
  const mobile = await browser.newContext({ isMobile: true, viewport: { width: 390, height: 844 } });
  const pc = await browser.newContext();
  const [a, b] = await Promise.all([page(mobile), page(pc, '부산')]);
  await Promise.all([eligible(a), eligible(b)]);
  const id = (await info(a)).instance;
  assert.equal((await info(b)).instance, id);
  assert.equal(await a.evaluate(() => feed.observe('meal')), false);
  assert.equal(await a.evaluate(() => feed.joinCommunity(server + '2', feed.community().instance)), false);
  assert.deepEqual(await a.evaluate(() => indexedDB.databases()), [], 'a feed link does not opt in');
  assert.deepEqual(await Promise.all([consent(a), consent(b)]), [true, true]);
  assert.equal(await b.evaluate(() => feed.observe('salary')), false);
  assert.equal(await a.evaluate(() => { window.loseAck = true; return feed.observe('meal'); }), true);
  assert.equal(await b.evaluate(() => feed.observe('meet')), true);
  await a.waitForFunction(() => window.lost);
  await b.waitForFunction(() => !feed.community().pending && feed.community().snapshot.areas['서울']?.meal === 4);
  assert.equal((await info(a)).pending, 1, 'a missed reply preserves the original ID');
  const first = await a.evaluate(() => reports[0].community.events[0]);
  assert.deepEqual(Object.keys(first).sort(), ['area', 'base', 'id', 'kind']);
  await halt();
  await Promise.all([disconnected(a), disconnected(b)]);
  const frozen = (await info(a)).snapshot;
  const other = await page(mobile);
  await other.waitForFunction(() => feed.community().pending === 1);
  assert.deepEqual(await Promise.all([a, other].map(p => p.evaluate(() => feed.observe('walk')))), [true, true]);
  assert.equal(await b.evaluate(() => feed.observe('meal')), true);
  assert.deepEqual((await info(a)).snapshot, frozen);
  assert.equal(await b.evaluate(() => feed.leaveCommunity()), true);
  await a.close();
  await other.close();
  const restored = await page(mobile);
  await restored.waitForFunction(() => feed.community().pending === 3);
  assert.deepEqual((await info(restored)).snapshot, frozen, 'a local branch never advances the shared revision');
  await launch('replacement');
  await restored.waitForFunction(() => feed.community().foreign);
  assert.equal(await consent(restored), false, 'joining another world requires explicitly leaving the current one');
  assert.equal((await info(restored)).pending, 3, 'a rejected switch preserves the original branch');
  assert.equal(await restored.evaluate(() => feed.observe('meet')), false);
  assert.equal(await restored.evaluate(() => reports.length), 0);
  await halt();
  await Promise.all([disconnected(restored), disconnected(b)]);
  await launch('one');
  await Promise.all([attached(restored), eligible(b)]);
  assert.equal(await consent(b), true);
  await restored.waitForFunction(() => !feed.community().pending);
  await b.waitForFunction(() => feed.community().snapshot.areas['서울']?.walk === 8);
  const result = (await info(b)).snapshot;
  assert.equal(result.instance, id);
  assert.deepEqual(result.areas, { '서울': { meal: 4, walk: 8 }, '부산': { meet: 4 } });
  assert.equal((await info(b)).pending, 0, 'revoked grants do not reappear');
  const batch = await restored.evaluate(() => reports[0].community.events);
  assert.equal(batch.length, 3);
  assert.deepEqual(batch[0], first, 'retry reuses the committed observation');
  // A gateway silently switches the world on an otherwise open socket.
  assert.deepEqual(await b.evaluate(async () => {
    const s = feed.community().snapshot;
    const instance = s.instance.replace(/^./, c => c === '0' ? '1' : '0');
    const communityState = { ...s, instance, weekday0: 0, msPerS: 1000 };
    transport.dispatchEvent(new MessageEvent('message', { data: JSON.stringify({ communityState }) }));
    const c = feed.community(), connected = feed.status().connected;
    const observation = await feed.observe('walk');
    feed.setServer('');
    return [connected, c.attached, c.foreign, observation];
  }), [false, false, true, false], 'a replacement needs a new handshake');

  // Withdrawal in one tab still revokes another tab if setItem fails
  // but the browser can remove the original consent and discard its queue.
  const sibling = await page(pc);
  await attached(sibling);
  assert.equal(await b.evaluate(async () => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new DOMException('quota', 'QuotaExceededError'); };
    try { return await feed.leaveCommunity(); }
    finally { Storage.prototype.setItem = write; }
  }), true);
  assert.equal((await info(sibling)).attached, false);
  assert.equal(await sibling.evaluate(() => feed.observe('meet')), false);
  // If all consent writes are blocked, pending removal must fail visibly.
  // A second tab must not re-create the deleted queue from its stale grant.
  assert.equal(await consent(sibling), true);
  assert.equal(await b.evaluate(async () => {
    const { setItem, removeItem } = Storage.prototype;
    Storage.prototype.setItem = Storage.prototype.removeItem = () => { throw Error('read only'); };
    try { return await feed.leaveCommunity(); }
    finally { Object.assign(Storage.prototype, { setItem, removeItem }); }
  }), false);
  assert.equal(await sibling.evaluate(() => feed.observe('meal')), false);
  assert.equal(await sibling.evaluate(() => feed.leaveCommunity()), true);
  await sibling.close();

  // An action completed before switching to local play still belongs to A.
  assert.equal(await restored.evaluate(() => {
    const walk = feed.observe('walk');
    feed.setServer('');
    return walk;
  }), true);
  assert.equal(await restored.evaluate(async () => {
    const open = indexedDB.open;
    indexedDB.open = () => { throw Error('blocked'); };
    try { return await feed.leaveCommunity(); }
    finally { indexedDB.open = open; }
  }), false, 'storage failure is not a successful purge');
  const retry = await page(mobile);
  await eligible(retry);
  assert.equal(await consent(retry), false, 'no reactivation while deletion is pending');
  assert.equal(await retry.evaluate(() => feed.observe('walk')), false);
  assert.equal(await retry.evaluate(() => reports.length), 0);
  assert.equal(await retry.evaluate(async () => {
    feed.setServer('');
    if (!await feed.leaveCommunity()) return false;
    const db = await new Promise(resolve => {
      const req = indexedDB.open('seoulworld-rpg.community');
      req.onsuccess = () => resolve(req.result);
    });
    try {
      const n = await new Promise(resolve => {
        const req = db.transaction('branches').objectStore('branches').count();
        req.onsuccess = () => resolve(req.result);
      });
      return n === 0;
    } finally { db.close(); }
  }), true, 'retry from a new tab removes the original queue after switching to local play');
  await retry.close();
  assert.equal(await restored.evaluate(() => { feed.stop(); return feed.observe('walk'); }), false);
  // Simulate 15 minutes in a full slot. IndexedDB is real. This isolated
  // grant has no socket, and never sends anything to the live test server.
  assert.deepEqual(await restored.evaluate(async () => {
    const { outbox, forget } = await import('./community.js');
    const instance = 'a'.repeat(32), calls = [];
    const cfg = { server: 'local', instance, grant: 'full', allowed: () => true };
    const sync = rev => box.sync({ v: 1, world: 'seoulworld-rpg', instance, rev, gameS: rev * 900, areas: {} });
    const box = outbox({ ...cfg, create: true, send: async ({ events }) => {
      const ids = events.map(e => e.id);
      calls.push(ids);
      if (calls.length === 3) return null; // A lost reply must still retry.
      const ack = calls.length === 1 ? [] : calls.length === 2 ? ids.slice(0, 2) : ids;
      return { ok: true, instance, rev: box.status().snapshot.rev, ack, refused: {} };
    } });
    const put = IDBObjectStore.prototype.put;
    let writes = 0;
    try {
      await box.ready;
      await sync(10);
      for (let i = 0; i < 8; i++) await box.observe('meal', '서울');
      IDBObjectStore.prototype.put = function (...args) { writes++; return put.apply(this, args); };
      for (let ms = 0; ms < 900000; ms += 1000) await box.flush(ms);
      const full = [calls.length, writes, box.status().pending];
      await sync(11);
      await box.flush(900000);
      await box.flush(910000);
      const partial = [calls.length, box.status().pending];
      await sync(12);
      await box.flush(1800000);
      await box.flush(1810000);
      return { full, partial, attempts: calls.length, pending: box.status().pending,
        original: calls[0].slice(2).join() === calls[2].join() && calls[2].join() === calls[3].join() };
    } finally {
      IDBObjectStore.prototype.put = put;
      box.close();
      await forget(cfg);
    }
  }), { full: [1, 0, 8], partial: [2, 6], attempts: 4, pending: 0, original: true });
  assert.deepEqual(errors, []);
  console.log('shared world passed', { profiles: 2, offlineQueue: batch.length, areas: result.areas });
} finally {
  await browser?.close();
  if (service) await halt();
  http.closeAllConnections();
  await new Promise(resolve => http.close(resolve));
  rmSync(dir, { recursive: true, force: true });
}
