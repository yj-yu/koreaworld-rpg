import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import fs from 'node:fs';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { tileFiles, retrySources } from '../src/tile-files.js';
import { decodeSeoulCrossings } from '../src/crossing-data.js';
import { decodeCrossingSlot, encodeCrossingMacros, fitRegionalCrossings } from '../scripts/lib/korea-crossings.mjs';

const roads = [[0, 0, 100, 0, 4, 3], [70, 0, 100, 0, 4, 3], [70, 0, 70, 40, 4, 2], [70, 0, 70, -40, 4, 2]];
const fitted = fitRegionalCrossings([
  [0, 20, 'marked'], [0.2, 23, 'marked'], [0, 58, 'marked'], [0, 50, 'unmarked'], [0, 150, 'marked'],
], { toXZ: (lon, lat) => [lon, lat], segsNear: (x, z, r) => roads.filter(s => {
  const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2));
  return Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t) <= r;
}) });
assert.equal(fitted.counts.input, 5);
assert.equal(fitted.counts.fitted, 1);
assert.equal(fitted.counts.duplicate, 1);
assert.equal(fitted.counts.atJunction, 1);
assert.equal(fitted.counts.skipTag, 1);
assert.equal(fitted.counts.offRoad, 1);

const packed = encodeCrossingMacros(fitted.rows), bytes = packed.get('xw_0_0.bin');
assert.ok(bytes?.length);
const points = decodeCrossingSlot(zlib.inflateRawSync(bytes), 0, 0);
assert.equal(points.length, 6);
assert.ok(Math.abs(points[0] - (fitted.rows[0].px - fitted.rows[0].ux * 1.8)) < .2);
assert.ok(Math.abs(points[1] - (fitted.rows[0].pz - fitted.rows[0].uz * 1.8)) < .2);
assert.ok(Math.abs(points[4] - 4) < .1);
assert.equal(points[5], 3);
assert.deepEqual(decodeCrossingSlot(zlib.inflateRawSync(bytes), 1, 0), []);
assert.throws(() => decodeCrossingSlot(Buffer.from('bad'), 0, 0), /Invalid XWRK/);
const streamer = fs.readFileSync(new URL('../src/streamer.js', import.meta.url), 'utf8');
const regional = fs.readFileSync(new URL('../public/app-ext/korea-stream.js', import.meta.url), 'utf8');
assert.match(streamer, /m\.kr && lod === 'near' && krMod\?\.crossings/);
assert.match(regional, /xwTiles/);
assert.match(regional, /crossings: getCrossings/);
const atlas = JSON.parse(fs.readFileSync(new URL('../public/data/korea-atlas.json', import.meta.url), 'utf8'));
assert.ok(atlas.xwTiles?.length && atlas.xwTiles.length % 2 === 0);
const roadMacros = new Set(Array.from({ length: atlas.rTiles.length / 2 }, (_, i) => `${atlas.rTiles[i * 2]}_${atlas.rTiles[i * 2 + 1]}`));
let dataRows = 0;
for (let i = 0; i < atlas.xwTiles.length; i += 2) {
  const gx = atlas.xwTiles[i], gz = atlas.xwTiles[i + 1], key = `${gx}_${gz}`;
  assert.ok(roadMacros.has(key), `crossing macro without road macro ${key}`);
  const macro = zlib.inflateRawSync(fs.readFileSync(new URL(`../public/korea/xw_${key}.bin`, import.meta.url)));
  assert.equal(macro.readUInt32LE(0), 0x4b525758);
  for (let slot = 0; slot < 4096; slot++) {
    const o0 = macro.readUInt32LE(4 + slot * 4), o1 = macro.readUInt32LE(8 + slot * 4);
    if (o1 === o0) continue;
    assert.ok(o0 >= 16392 && o1 <= macro.length && o1 >= o0 + 2);
    const n = macro.readUInt16LE(o0); assert.equal(o0 + 2 + n * 10, o1); dataRows += n;
  }
}
assert.ok(dataRows > 10000, `regional coverage unexpectedly small: ${dataRows}`);
console.log('[korea-crossings] fit, exclusions, dedupe, regional macro pack and decode ok');

// Request two slots while the catalogue is still in flight. The first
// response for this listed pack is interrupted. The next one is truncated
// after the first slot. None of these is evidence of an empty crossing.
{
  const prevFetch = globalThis.fetch, clock = globalThis.performance;
  let release, reads = 0, now = 0;
  const loading = new Promise(resolve => { release = resolve; });
  const pair = encodeCrossingMacros([fitted.rows[0], {...fitted.rows[0], px: 510}]).get('xw_0_0.bin');
  const raw = zlib.inflateRawSync(pair);
  const bad = Buffer.from(raw);
  bad.writeUInt16LE(99, bad.readUInt32LE(8));
  const reversed = Buffer.from(raw);
  reversed.writeUInt32LE(128, 8);
  for (const broken of [raw.subarray(0,4104),raw.subarray(0,-1),bad,reversed])
    assert.throws(() => decodeCrossingSlot(broken,0,0), /Invalid XWRK/);
  try {
    globalThis.performance = { now: () => now };
    globalThis.fetch = async url => {
      if (url.endsWith('korea-atlas.json')) { await loading; return Response.json({xwTiles:[0,0]}); }
      if (!url.endsWith('xw_0_0.bin')) return new Response(null, {status:404});
      reads++;
      if (reads === 1) throw Error('interrupted');
      if (reads === 2) return new Response(zlib.deflateRawSync(raw.subarray(0,-1)));
      if (reads === 3) return new Response(zlib.deflateRawSync(bad));
      return new Response(pair);
    };
    const kr = createKoreaStreamer({ scene:null, manifest:{ origin:{} }, assetUrl:p=>p });
    const request = () => Promise.all([kr.crossings(0,0), kr.crossings(1,0), kr.crossings(0,0)]);
    const early = request();
    release();
    assert.deepEqual(await early, [null,null,null]);
    assert.equal(reads,1);
    assert.deepEqual(await kr.crossings(33,0),[]);
    assert.deepEqual(await kr.crossings(2,0),null);
    assert.equal(reads,1);
    for (const delay of [3000,6000]) {
      now += delay;
      assert.deepEqual(await request(),[null,null,null]);
    }
    now += 11999;
    await request();
    assert.equal(reads,3);
    now++;
    const [a,b,c] = await request();
    assert.deepEqual(a,points);
    assert.deepEqual(b,decodeCrossingSlot(raw,1,0));
    assert.equal(a,c);
    assert.deepEqual(await kr.crossings(2,0),[]);
    now += 120000;
    assert.equal(await kr.crossings(0,0),a);
    assert.equal(reads,4);
  } finally {
    globalThis.fetch = prevFetch;
    globalThis.performance = clock;
  }
}

{
  const bin = fs.readFileSync(new URL('../public/data/seoul-crossings.bin',import.meta.url));
  const raw = Uint8Array.from(bin).buffer, tiles = decodeSeoulCrossings(raw);
  assert.equal([...tiles.values()].reduce((n,v)=>n+v.length,0),bin.readUInt32LE(6)*6);
  for (const i of [0,4,6]) {
    const b = raw.slice(0);
    new Uint8Array(b)[i] ^= 1;
    assert.throws(()=>decodeSeoulCrossings(b),/Invalid SXWK/);
  }
  assert.throws(()=>decodeSeoulCrossings(raw.slice(0,-1)),/Invalid SXWK/);
  let hits = 0;
  const request = tileFiles(2,async key=>{ hits++; return [key]; });
  for (const k of [1,2,1,3,1,2]) assert.deepEqual(await request(k),[k]);
  assert.equal(hits,4,'evict the least recently visited pack');
}

// A stalled download should release all the neighbours waiting for it.
// Drive the same timeout and retry clock without making CI sleep.
{
  const clock = globalThis.performance, set = globalThis.setTimeout, clear = globalThis.clearTimeout;
  let calls = 0, expire, delay, cleared = 0, now = 0;
  try {
    globalThis.performance = { now: () => now };
    globalThis.setTimeout = (fn, ms) => { expire = fn; delay = ms; return 1; };
    globalThis.clearTimeout = () => { cleared++; };
    const get = tileFiles(1, (_, signal) => {
      if (++calls > 1) return points;
      return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
    });
    const p = get();
    assert.equal(get(), p);
    await Promise.resolve();
    assert.equal(delay, 8000);
    now += delay;
    expire();
    assert.equal(await p, null);
    now += 2999;
    assert.equal(await get(), null);
    now++;
    assert.equal(await get(), points);
    assert.equal(calls, 2);
    assert.equal(cleared, 2);
  } finally {
    globalThis.setTimeout = set;
    globalThis.clearTimeout = clear;
    globalThis.performance = clock;
  }
}

// A chunk may be evicted or replaced while its file recovers. Only the
// original, still visible chunk with newly restored paint needs a rebuild.
{
  const loaded = new Map();
  const show = (...readers) => {
    const cur = {key:'-1,0', tx:-1, tz:0, waitSources:{readers,next:3000}};
    loaded.set(cur.key,cur);
    return cur;
  };
  let count=0;
  const active = show(async()=>[], async()=>++count === 1 ? null : points);
  await retrySources(active,loaded,2999);
  assert.equal(count,0);
  await Promise.all([retrySources(active,loaded,3000),retrySources(active,loaded,3000)]);
  assert.equal(count,1);
  assert.ok(!active.staleT);
  assert.equal(active.waitSources.readers.length,1);
  await retrySources(active,loaded,6000);
  assert.ok(active.staleT);
  assert.equal(active.waitSources,null);
  const empty = show(async()=>[]);
  await retrySources(empty,loaded,3000);
  assert.ok(!empty.staleT);
  assert.equal(empty.waitSources,null);
  const old = show(async()=>points), pending = retrySources(old,loaded,3000);
  const current = show(async()=>[]);
  await pending;
  assert.ok(!current.staleT && !old.staleT);
  const lost = show(async()=>points), late = retrySources(lost,loaded,3000);
  loaded.delete(lost.key);
  await late;
  assert.ok(!lost.staleT);
  let retries = 0;
  const failed = show((x,z) => {
    if (!retries++) throw Error('unavailable');
    return x === -1 && z === 0 ? points : [];
  });
  await retrySources(failed,loaded,3000);
  assert.equal(failed.waitSources.next,6000);
  await retrySources(failed,loaded,6000);
  assert.ok(failed.staleT);
}
console.log('[korea-crossings] catalogue order, failed and truncated packs, nearby reload and eviction ok');
