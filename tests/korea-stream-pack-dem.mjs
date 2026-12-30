// node tests/korea-stream-pack-dem.mjs
// Use the shipped projection, regional atlas and overview. Only network
// elevation and browser bitmap decoding are replaced for deterministic races.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setImmediate as turn } from 'node:timers/promises';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json'));
const { lon, lat, kx, kz } = manifest.origin;
// Adjacent kilometre squares near Yudalsan in Mokpo use a shared z12 source.
const tx = Math.floor((126.378 - lon) * kx / 1000);
const tz = Math.floor((lat - 34.788) * kz / 1000);
const requests = [];
let opened = 0, closed = 0;
globalThis.fetch = async (url, { signal } = {}) => {
  if (!String(url).includes('elevation-tiles')) {
    const file = 'public/' + url;
    return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response(null, { status: 404 });
  }
  const pending = Promise.withResolvers();
  requests.push({ url, signal, send: (status = 200, body = null) => pending.resolve(new Response(body, { status })) });
  signal.throwIfAborted();
  signal.addEventListener('abort', () => pending.reject(signal.reason), { once: true });
  return pending.promise;
};

let holdBitmap;
globalThis.createImageBitmap = async () => {
  opened++;
  if (holdBitmap) await holdBitmap.promise;
  return { close() { closed++; } };
};
globalThis.OffscreenCanvas = class {
  getContext() {
    const data = new Uint8ClampedArray(256 * 256 * 4);
    for (let i = 0; i < data.length; i += 4) {
      data[i] = 128;
      data[i + 1] = 199;
      data[i + 3] = 255;
    }
    return { clearRect() {}, drawImage() {}, getImageData: () => ({ data }) };
  }
};

async function start() {
  requests.length = 0;
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: path => path, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  return (x, controller) => kr.buildTerrain(x, tz, controller?.signal, true);
}
function reply(status) {
  for (const r of requests) r.send(status);
}

// Cancelling either subscriber must leave its neighbour able to finish.
// The warm neighbour then reuses the successful decode without a request.
for (const first of [true, false]) {
  const build = await start();
  const departing = new AbortController();
  const gone = () => build(tx, departing);
  const stay = () => build(tx + 1);
  const [cancelled, kept] = first ? [gone(), stay()] : [stay(), gone()].reverse();
  const rejected = assert.rejects(cancelled, { name: 'AbortError' });
  await turn();
  assert.ok(requests.length);
  const count = requests.length;
  assert.equal(new Set(requests.map(r => r.url)).size, count);
  departing.abort();
  reply();
  const [result] = await Promise.allSettled([kept]);
  await rejected;
  assert.equal(result.status, 'fulfilled', 'a departed view cannot cancel its neighbour');
  const tile = decodeTerrainTile(result.value);
  assert.equal(tile.tx, tx + 1);
  assert.ok(tile.heights.some(h => h > 150), 'neighbour uses the decoded elevation');
  assert.deepEqual(await build(tx + 1), result.value);
  assert.equal(requests.length, count);
}

// Once the last reader leaves, a return needs a new request, even if
// the abandoned image decoder is still running and cannot be stopped.
{
  const build = await start(), owner = new AbortController();
  const rejected = assert.rejects(build(tx, owner), { name: 'AbortError' });
  await turn();
  const initial = requests.slice(), before = opened;
  holdBitmap = Promise.withResolvers();
  reply();
  await turn();
  assert.ok(opened > before);
  owner.abort();
  await rejected;
  assert.ok(initial.every(r => r.signal.aborted));
  const back = build(tx);
  await turn();
  assert.equal(requests.length, initial.length * 2);
  holdBitmap.resolve();
  holdBitmap = null;
  await turn();
  reply(404);
  const coarse = await back;
  assert.ok(!decodeTerrainTile(coarse).heights.some(h => h > 150));
  assert.deepEqual(await build(tx), coarse, 'late imagery cannot overwrite the replacement 404');
  assert.equal(requests.length, initial.length * 2);
  assert.equal(closed, opened);
}

// A gateway can send headers and then leave its error page streaming.
// Leaving Mokpo during backoff must release those bodies and suppress retries.
{
  const build = await start(), owner = new AbortController();
  const rejected = assert.rejects(build(tx, owner), { name: 'AbortError' });
  await turn();
  const initial = requests.slice();
  assert.ok(initial.length);
  let cancelled = 0;
  for (const r of initial) r.send(503, new ReadableStream({ cancel() { cancelled++; } }));
  await turn();
  owner.abort();
  await rejected;
  await new Promise(resolve => setTimeout(resolve, 280));
  assert.equal(requests.length, initial.length, 'no retry after the last reader left');
  assert.equal(cancelled, initial.length, 'each unused gateway body was released');
}

// A cancelled view must not start downloads or consume cached results.
{
  const build = await start(), gone = new AbortController();
  gone.abort();
  await assert.rejects(build(tx, gone), { name: 'AbortError' });
  assert.equal(requests.length, 0);
}
console.log('Shared regional elevation requests passed');
