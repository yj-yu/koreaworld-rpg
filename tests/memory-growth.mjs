// Memory that stays after a round trip, on phone settings: Gangnam, a drive by the car itself, four other places,
// the big map, and back to Gangnam. Whatever a place needs must be given back once the player has left it.
// The page is asked for a full clean up before each count, so the numbers hold what is still referenced.
// When it fails, two heap snapshots (start and end) in the browser's memory panel show who keeps the difference.
// Needs a build: npm run build && node tests/memory-growth.mjs (DIST=folder to use another build)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { launch } from './helpers/webgpu-browser.mjs';

// MB over the start at Gangnam. Two rounds: the first trip may fill bounded caches, the second must not add.
// Between what was measured with these caches bounded (16 to 33, 69 to 105, 60) and before (52, 126, 216).
const LIMIT = { drive: 42, trip: 105, again: 25, map: 75 };
// node tests/memory-growth.mjs --regional exercises the same budgets on
// two complete mainland and island loops. Coordinates are in world metres.
const regional = process.argv.includes('--regional');
const countryside = [
  { name: 'Jinbu, Pyeongchang', x: 138959, z: -7885 },
  { name: 'Yeonpyeong, Ongjin', x: -112305, z: -10823 },
  { name: 'Imja, Sinan', x: -76460, z: 275395 },
  { name: 'Seongsan, Seogwipo', x: -5907, z: 457624 },
];
const HOME = [37.4979, 127.0276];
const PLACES = [[37.5663, 126.9779], [37.5549, 126.9230], [37.5133, 127.1001]];

const root = path.resolve(process.env.DIST || 'dist');
assert.ok(fs.existsSync(path.join(root, 'index.html')), `no build in ${root}: run npm run build first`);
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.webp': 'image/webp', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (file.endsWith(path.sep)) file += 'index.html';
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return void res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));

// Nothing here looks at the picture: count the drawing calls away, and remember every canvas to add up their sizes.
const SETUP = `(() => {
  const P = WebGL2RenderingContext.prototype, none = () => {};
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) P[k] = none;
  const ext = P.getExtension;
  P.getExtension = function (n) { const e = ext.call(this, n); if (n === 'WEBGL_multi_draw' && e) for (const k of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL', 'multiDrawElementsInstancedWEBGL', 'multiDrawArraysInstancedWEBGL']) e[k] = none; return e; };
  const seen = [], make = Document.prototype.createElement;
  Document.prototype.createElement = function (t, ...r) { const e = make.call(this, t, ...r); if (String(t).toLowerCase() === 'canvas') seen.push(new WeakRef(e)); return e; };
  window.__canvasMB = () => { const all = new Set([...document.querySelectorAll('canvas'), ...seen.map(r => r.deref()).filter(Boolean)]); let n = 0; for (const c of all) n += c.width * c.height * 4; return n / 1048576; };
  Math.random = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);
})()`;

const browser = await launch(), t0 = Date.now(), log = [], errors = [];
const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
await page.route(/cdn\.jsdelivr\.net/, r => r.fulfill({ status: 200, body: '', contentType: 'text/css' }));
await page.addInitScript(SETUP);
const cdp = await page.context().newCDPSession(page);
await cdp.send('HeapProfiler.enable');
const wait = ms => page.waitForTimeout(ms);

async function settle() {
  for (let i = 0, calm = 0; i < 150 && calm < 4; i++) {
    await wait(300);
    calm = await page.evaluate(() => { const s = __game.streamer.stats(); return !s.inFlight && !s.queued && !s.commitQueueLen && s.near > 1; }) ? calm + 1 : 0;
  }
  await wait(3000);
}
const go = async place => {
  const t = Date.now();
  await page.evaluate(async target => {
    const g = __game, { origin } = g.manifest;
    if (g.st.mode !== 'walk') g.setMode('walk');
    if (target.name) return g.safeTeleport(target.x, target.z, 'test');
    const [lat, lon] = target;
    await g.safeTeleport((lon - origin.lon) * 111320 * Math.cos(origin.lat * Math.PI / 180), -(lat - origin.lat) * 110950, 'test');
  }, place);
  await settle();
  if (regional) {
    const { x, z, near } = await page.evaluate(() => {
      const { x, z } = __game.st.pos;
      return { x, z, near: __game.streamer.stats().near };
    });
    if (place.name) assert.ok(Math.hypot(x - place.x, z - place.z) < 50, place.name + ' not reached');
    assert.ok(near > 1, 'no nearby tiles at ' + (place.name || 'Gangnam'));
    console.log('[regional]', place.name || 'Gangnam', Date.now() - t, 'ms including settle', near, 'near tiles');
  }
};
// Caches let go 15 to 75 s after their last use, so ask again for up to 100 s until the count is within its limit.
async function count(name, limit = Infinity) {
  let best = Infinity;
  const end = Date.now() + 100e3;
  for (let i = 0; i < 3 || best > limit && Date.now() < end; i++) {
    await cdp.send('HeapProfiler.collectGarbage');
    const h = await cdp.send('Runtime.getHeapUsage');
    best = Math.min(best, (h.usedSize + (h.backingStorageSize || 0)) / 1048576);
    await wait(i < 3 ? 1200 : 4000);
  }
  log.push(`${name} ${best.toFixed(0)} (${Math.round((Date.now() - t0) / 1e3)} s)`);
  return best;
}
// The start counts once nothing more comes in: modules, people and signs keep loading after the city stands, longest on a slow machine.
// A slow runner needs about two minutes and pauses between two loads for longer than four counts, so six in a row must agree.
// Stopping early gives a start that is 10 to 20 MB too low, and the rest of the city then looks like a leak.
async function steady(name) {
  const seen = [], calm = 6, end = Date.now() + 180e3, spread = () => Math.max(...seen.slice(0, calm)) - Math.min(...seen.slice(0, calm));
  do {
    await cdp.send('HeapProfiler.collectGarbage');
    const h = await cdp.send('Runtime.getHeapUsage');
    seen.unshift((h.usedSize + (h.backingStorageSize || 0)) / 1048576);
    await wait(3000);
  } while (Date.now() < end && (seen.length < calm || spread() > 3));
  log.push(`${name} ${seen[0].toFixed(0)} (first ${seen.at(-1).toFixed(0)}, ${Math.round((Date.now() - t0) / 1e3)} s${spread() > 3 ? ', still moving' : ''})`);
  return seen[0];
}

let start, drive, first, second, canvases;
try {
  await page.goto(`http://127.0.0.1:${server.address().port}/?server=off&lang=en&touch=1&lat=${HOME[0]}&lon=${HOME[1]}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game && getComputedStyle(document.getElementById('start')).display !== 'none', null, { timeout: 120e3 });
  // As long as the wait above: with another browser test beside it on a slow runner, the page answered after more than the usual 30 s.
  await page.click('#start', { timeout: 120e3 });
  await wait(4000);
  await page.evaluate(() => { if (__game.frameGuard) __game.frameGuard.sample = () => null; });
  await go(HOME);
  start = await steady('start');

  await page.evaluate(async () => {
    const g = __game;
    await g.ensureFleet(); g.toggleCar(true);
    (await g.ensureTraffic()).autopilot(true);
  });
  await wait(8000);
  assert.ok(await page.evaluate(() => __game.st.mode === 'drive'), 'the car did not start');
  await go(HOME);
  drive = await count('after driving', start + LIMIT.drive);

  const trip = async places => { for (const place of places) await go(place); await go(HOME); };
  await trip(regional ? countryside : PLACES);
  first = await count('after one trip', start + LIMIT.trip);
  await trip(regional ? countryside : PLACES.slice(1));
  second = await count('after two', first + LIMIT.again);

  canvases = await page.evaluate(async () => {
    const g = __game, before = __canvasMB(), pause = ms => new Promise(r => setTimeout(r, ms));
    g.map.toggleBig(g.st); await pause(2500);
    const open = __canvasMB();
    g.map.toggleBig(g.st); await pause(500);
    return [before, open, __canvasMB()];
  });
} finally { await browser.close(); server.close(); }

const fail = [], over = (what, mb, limit) => { if (mb > limit) fail.push(`${what}: ${mb.toFixed(0)} MB, at most ${limit}`); };
console.log(`[memory-growth] MB referenced: ${log.join(', ')}; canvases before, with and after the big map ${canvases.map(v => v.toFixed(0)).join(', ')}; ${((Date.now() - t0) / 1e3).toFixed(0)} s`);
over('left behind by driving', drive - start, LIMIT.drive);
over('left behind by one trip', first - start, LIMIT.trip);
over('added by the same trip again', second - first, LIMIT.again);
over('big map while open', canvases[1] - canvases[0], LIMIT.map);
over('big map after closing', canvases[2] - canvases[0], 3);
if (errors.length) fail.push('page errors: ' + errors.join(' | '));
assert.deepEqual(fail, [], 'the game keeps memory it no longer needs');
process.exit(0);
