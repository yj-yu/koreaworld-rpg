// No MVT or DEM service. Exercise the same offline terrain path as a player
// entering the neighbouring tile before visiting the greenhouse itself.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import make from '../public/app-ext/korea-stream.js';
import { koreaStreamDeps } from '../src/korea-stream-deps.js';
import { regionPack } from '../src/region-pack.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';

const file = path => new URL('../public/' + path, import.meta.url);
const sites = [
  // tile retaining the building, neighbouring tile, shared grid point
  [99,53,99,54,99060,54000],
  [109,154,108,154,109000,154400],
  [65,291,65,290,65680,291000],
  [-41,353,-41,352,-40650,353000],
  [-37,476,-37,477,-36930,477000],
];

test('SKRB bits match the actual greenhouse record slots and do not tag roads', () => {
  const { decodeBuildingSlot, terrainBounds } = make(koreaStreamDeps());
  for (const [tx,tz] of sites) {
    const gx = tx >> 4, gz = tz >> 4;
    const read = tag => Uint8Array.from(inflateRawSync(readFileSync(file(`korea/${tag}_${gx}_${gz}.bin`)))).buffer;
    const pack = regionPack(read('m'), true);
    assert.equal(pack.greenhouses.byteLength, 128);
    assert.equal(regionPack(read('r'), false).greenhouses, undefined);
    const bounds = terrainBounds(gx*16000,gz*16000,(gx+1)*16000,(gz+1)*16000,10);
    for (let i = 0; i < 1024; i++) {
      const x = gx*32 + (i & 31), z = gz*32 + (i >> 5);
      const all = decodeBuildingSlot(pack,x,z,false);
      const green = b => b.k === 7 && b.h <= 2;
      assert.equal(!!(pack.greenhouses[i >> 5] & 1 << (i & 31)), !!all?.blds.some(green));
      if (!all?.blds.some(green)) continue;
      const clipped = decodeBuildingSlot(pack,x,z,false,bounds);
      const only = decodeBuildingSlot(pack,x,z,false,bounds,true);
      assert.deepEqual(only.blds, clipped.blds.filter(green));
    }
  }
});

async function offline(indexed) {
  const reads = [], original = globalThis.fetch;
  globalThis.fetch = async url => {
    const name = String(url);
    if (/^https?:/.test(name) || !existsSync(file(name))) return new Response(null, { status: 404 });
    if (/korea\/m_/.test(name)) reads.push(name);
    return new Response(readFileSync(file(name)));
  };
  try {
    const deps = koreaStreamDeps();
    if (!indexed) deps.regionPack = (...args) => {
      const { dv, u8 } = regionPack(...args);
      return { dv, u8 };
    };
    const kr = make(deps).createKoreaStreamer({
      scene: null, manifest: JSON.parse(readFileSync(file('chunks/manifest.json'))),
      assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map(),
    });
    await kr.readyP;
    const terrain = async (tx,tz) => decodeTerrainTile(await kr.buildTerrain(tx,tz,undefined,false),1);
    const pairs = [];
    for (const [tx,tz,a,b,x,z] of sites) {
      const neighbour = await terrain(a,b), owner = await terrain(tx,tz);
      const at = t => t.cover[(z-t.z0)/10*t.n + (x-t.x0)/10];
      assert.equal(at(owner), 11);
      assert.equal(at(neighbour) === 11, indexed);
      pairs.push(owner,neighbour);
    }
    return { reads, pairs };
  } finally {
    globalThis.fetch = original;
  }
}

test('offline shared cells agree without additional building requests or height and water changes', async () => {
  const before = await offline(false), after = await offline(true);
  assert.deepEqual(after.reads, before.reads);
  assert.ok(after.reads.length >= sites.length);
  for (let i = 0; i < before.pairs.length; i++) {
    const old = before.pairs[i], next = after.pairs[i];
    assert.deepEqual(next.heights, old.heights);
    for (let q = 0; q < old.cover.length; q++) if (old.cover[q] !== next.cover[q]) {
      assert.notEqual(old.cover[q], 3);
      assert.equal(next.cover[q], 11);
    }
  }
});
