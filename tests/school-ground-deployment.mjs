// The prefetch and the actual renderer must agree on one local URL,
// including on a split deployment with the legacy files on another host.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { encodeSchoolGround } from '../scripts/lib/pack-school-ground.mjs';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json'));
const { lat, lon, kx, kz } = manifest.origin;
const x = Math.floor((127.5035 - lon) * kx / 1000), z = Math.floor((lat - 36.6145) * kz / 1000);
const key = Math.floor(x / 16) + '_' + Math.floor(z / 16);
const host = 'https://assets.invalid/', base = 'https://game.invalid/world/';
const old = 'korea/sg_' + key + '.bin', packed = encodeSchoolGround(fs.readFileSync('public/' + old));
const version = '123456abcdef', local = base + 'korea/sp' + version + '_' + key + '.bin';
const assetUrl = file => new URL(file, host).href;
let urls, respond;
globalThis.fetch = async url => {
  urls.push(url);
  if (url === local) return respond();
  if (!url.startsWith(host)) return new Response(null, {status:404});
  const path = 'public/' + url.slice(host.length);
  return fs.existsSync(path) ? new Response(fs.readFileSync(path)) : new Response(null, {status:404});
};

async function terrain(reply) {
  urls = [];
  respond = reply;
  const kr = createKoreaStreamer({scene:null, manifest, assetUrl});
  await kr.readyP;
  const result = await kr.buildTerrain(x, z);
  assert.equal(!!kr.demMissed(x,z), false);
  return new Uint8Array(result);
}

const original = await terrain();
assert.ok(urls.includes(host + old));
assert.ok(original.length > 1000);
globalThis.document = { baseURI: base, documentElement: { dataset: { sg: version } }, querySelector: () => null };
const { streetTiles } = await import('../public/app-ext/first-files.js');
const warm = [];
await streetTiles(manifest, 2*x, 2*z, {
  chunkKey: (a,b) => a + ',' + b, hd: Promise.resolve({hdChunk(){}}),
  ahead(file) {
    warm.push(assetUrl(file));
    if (file === 'data/korea-atlas.json') return fs.readFileSync('public/' + file);
  }
});
assert.ok(warm.includes(local) && !warm.includes(host + old));
assert.deepEqual(await terrain(() => new Response(packed)), original);
assert.equal(urls.filter(u => u === local).length, 1);
assert.ok(!urls.includes(host + old));
for (const fail of [
  () => new Response(null, {status:404}),
  () => new Response(deflateRawSync(Buffer.alloc(5008))),
  () => new Response(packed.subarray(0, 20)),
  () => Promise.reject(Error('disconnected'))
]) {
  assert.deepEqual(await terrain(fail), original);
  assert.equal(urls.filter(u => u === local).length, 1);
  assert.equal(urls.filter(u => u === host + old).length, 1);
}
console.log('Packed school layer and canonical fallback agree in Cheongju');
