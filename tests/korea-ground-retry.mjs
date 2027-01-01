// Offline terrain depends on locally shipped cover files too. A temporary
// hole must not become a complete tile, even with no online DEM reader.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json'));
const { lat, lon, kx, kz } = manifest.origin;
let now = 0;
performance.now = () => now;
const create = async () => {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
  await kr.readyP;
  return kr;
};
const read = p => fs.readFileSync('public/' + p);
const local = p => /^https?:/.test(p) || !fs.existsSync('public/' + p)
  ? new Response(null, { status: 404 }) : new Response(read(p));

for (const [place, la, lo, kind, code, min] of [
  ['Jagalchi', 35.0955, 129.027, 'lc', 3, 2000],
  ['Cheongseok and Wonbong', 36.6145, 127.5035, 'sg', 4, 150],
]) {
  const x = Math.floor((lo - lon) * kx / 1000), z = Math.floor((lat - la) * kz / 1000);
  const file = 'korea/' + kind + '_' + Math.floor(x / 16) + '_' + Math.floor(z / 16) + '.bin';
  const cells = buf => decodeTerrainTile(buf).cover.reduce((sum, v) => sum + (v === code), 0);
  globalThis.fetch = async p => local(p);
  const clean = await create(), expected = await clean.buildTerrain(x, z);
  assert.ok(cells(expected) >= min, place);
  assert.ok(!clean.demMissed(x, z));

  const packed = read(file), raw = inflateRawSync(packed), wrong = Buffer.from(raw);
  wrong.writeUInt16LE(0, 6);
  let calls = 0;
  globalThis.fetch = async p => {
    if (p !== file) return local(p);
    switch (++calls) {
      case 1: return new Response(null, { status: 404 });
      case 2: return new Response(deflateRawSync(raw.subarray(0, -1)));
      case 3: return new Response(deflateRawSync(wrong));
      default: return new Response(packed);
    }
  };
  const kr = await create();
  const build = (a = x) => kr.buildTerrain(a, z);
  const [first] = await Promise.all([build(), build(x + 1)]);
  assert.ok(cells(first) < cells(expected), place + ' fallback');
  assert.ok(kr.demMissed(x + 1, z));
  for (const [attempt, delay] of [[1, 3000], [2, 6000], [3, 12000]]) {
    assert.ok(kr.demMissed(x, z));
    now += delay - 1;
    assert.ok(kr.demWait(x, z));
    assert.deepEqual(await build(), first, place + ' keeps the fallback while waiting');
    assert.equal(calls, attempt, 'one request for the shared file');
    now += 2;
    assert.ok(!kr.demWait(x, z));
    if (attempt < 3) assert.deepEqual(await build(), first, place + ' rejects malformed file');
  }
  await build(x + 1);
  assert.ok(!kr.demMissed(x + 1, z));
  assert.ok(!kr.demWait(x, z), 'the neighbouring tile recovered the file');
  assert.deepEqual(await build(), expected, place + ' heights and cover match the clean tile');
  assert.ok(!kr.demMissed(x, z));
  assert.equal(calls, 4, 'successful data stays cached');
  console.log('[PASS]', place, cells(expected), 'cells after missing, truncated and invalid ground maps');
}

// Nearby roads and buildings keep shore and river samples dry. The first
// case removes only the file across the 16 km boundary on the Taehwa.
for (const [x, z, file] of [
  [203, 223, 'korea/r_12_14.bin'],
  [181, 274, 'korea/m_11_17.bin'],
]) {
  globalThis.fetch = async p => local(p);
  const expected = await (await create()).buildTerrain(x, z);
  let calls = 0;
  globalThis.fetch = async p => p === file && ++calls === 1 ? new Response(null, { status: 404 }) : local(p);
  const kr = await create();
  const fallback = await kr.buildTerrain(x, z);
  const { cover } = decodeTerrainTile(expected), prior = decodeTerrainTile(fallback).cover;
  const changed = cover.reduce((n, c, i) => n + ((c === 3) !== (prior[i] === 3)), 0);
  assert.ok(changed > 0, file + ' affects the waterline');
  assert.ok(kr.demMissed(x, z) && kr.demWait(x, z));
  assert.equal(calls, 1, 'all local and adjacent slots share one request');
  now += 3001;
  assert.ok(!kr.demWait(x, z));
  assert.deepEqual(await kr.buildTerrain(x, z), expected);
  assert.equal(calls, 2);
  assert.ok(!kr.demMissed(x, z));
  console.log('[PASS]', file, changed, 'waterline samples restored');
}

// A browser response may arrive in chunks. Keep the compressed input out
// of a second, whole-file buffer, even when the first chunk is one byte.
{
  const files = new Set(), copies = [];
  const terrain = async () => {
    const kr = await create();
    return [await kr.buildTerrain(181, 274), await kr.crossings(362, 548)];
  };
  const pack = /^korea\/(m|r|sg|lc|xw)_11_17\.bin$/;
  globalThis.fetch = async p => pack.test(p)
    ? { ok: true, arrayBuffer: () => local(p).arrayBuffer() } : local(p);
  const expected = await terrain();
  globalThis.fetch = async p => {
    if (!pack.test(p)) return local(p);
    files.add(p);
    const bytes = read(p);
    const r = new Response(new ReadableStream({
      start(s) {
        s.enqueue(bytes.subarray(0, 1));
        s.enqueue(bytes.subarray(1));
        s.close();
      },
    }));
    r.arrayBuffer = () => { copies.push(p); return Response.prototype.arrayBuffer.call(r); };
    return r;
  };
  assert.deepEqual(await terrain(), expected);
  assert.equal(files.size, 5, 'Busan buildings, roads, school, land cover and crossings');
  assert.deepEqual(copies, [], 'inflate directly from the response body');
}
