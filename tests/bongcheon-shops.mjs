// Match the surveyed façades to the visible in-game sign and the original door on the built tile.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createShopFronts } from '../src/shop-fronts.js';
import { DOOR } from '../public/props/shop-fronts.js';
import { nearBuilder } from '../scripts/lib/near-builder.mjs';
import { centre, buildingsOf } from '../scripts/snu-station/build.mjs';
import { check, small } from '../scripts/snu-station/fronts.mjs';
import { decodeTerrainTile, decodeTerrainOverview } from '../src/chunk-format.js';
import { ChunkCollider, pointInPoly, sampleTri } from '../src/streamer.js';
import { loadWorkerData } from '../src/worker-init-data.js';
import { planChunkSigns, setSignBrands } from '../src/signs.js';
import { wallIndex } from '../public/props-ext/storefronts.js';
import { shopFronts, shopShut, roomSlot, taken } from '../public/props-ext/shop-frames.js';
import { doorOf, writer, front, S } from '../public/props-ext/storefront-kit.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const json = path => JSON.parse(read(path));
const buf = path => new Uint8Array(read('public/' + path)).buffer;
const src = json('data/snu-station/fronts/north.json');
assert.deepEqual(check('north', src), []);
assert.equal(read('public/data/storefronts/north.json').toString(), small(src));
const lookup = wallIndex([json('public/data/storefronts/north.json')]);
const manifest = json('public/chunks/manifest.json'), key = '-5,18';
const fetch = globalThis.fetch;
let data;
try {
  globalThis.fetch = async p => p === 'data/building-colors.json' || p === 'data/worker-tables.json'
    ? Response.json(json('public/' + p)) : new Response(null, { status: 404 });
  data = await loadWorkerData(p => p);
} finally { globalThis.fetch = fetch; }
const build = await nearBuilder(manifest.grid, decodeTerrainOverview(buf(manifest.terrain.overview)), data);
const dem = buf('chunks/height_-3_9.bin'), tile = decodeTerrainTile(dem, 1);
const heightAt = (x, z) => sampleTri(tile.heights, tile.n, tile.n, tile.x0, tile.z0, tile.cell, x, z, tile.cover);
const nbBufs = [];
for (let tx = -6; tx <= -4; tx++) for (let tz = 17; tz <= 19; tz++) {
  const k = tx + ',' + tz;
  if (k !== key) nbBufs.push(buf('chunks/' + manifest.chunks[k].file));
}
const { shop, coll, road, roadSegs } = await build(key, buf('chunks/' + manifest.chunks[key].file), dem, { nbBufs });
const collider = new ChunkCollider();
collider.setChunk(key, coll);
collider.setRoad(key, road);
const fronts = shopFronts(shop.pos, shop.norm, shop.uv, 0, 0, Infinity);
const { brands, look } = json('public/data/sign-brands.json');
setSignBrands(brands, look);
let open;
const signs = planChunkSigns(json('public/chunks/s_-5_18.json'), {
  rooms: (_, always) => { open = always; },
  blds: coll, shop, pip: pointInPoly, heightAt, signFaces: data.signFaces.get(key), signMountCm: manifest.signMountCm?.[key],
});

const cases = [
  [332, 3, 0, '라이라이켄', 'slats'],
  [329, 4, 1, '경성꽈배기', 'showcase'],
  [479, 1, 0, '후안타이', 'fold'],
  [485, 1, 1, '제일막창', 'fold'],
  [489, 2, 0, '베이크&베이글', 'big'],
  [581, 0, 2, '양계장집아들서울대', 'showcase'],
];
const totals = [0, 0, 0];
for (const [b, edge, i, name, kind] of cases) {
  const house = buildingsOf('-5_18')[b], p = house.pts, [cx, cz] = centre(p);
  const X = (p[edge * 2] + p[(edge * 2 + 2) % p.length]) / 2;
  const Z = (p[edge * 2 + 1] + p[(edge * 2 + 3) % p.length]) / 2;
  const owner = coll.find(c => c.k === house.k && Math.hypot(centre(c.pts)[0] - cx, centre(c.pts)[1] - cz) < .05);
  assert.ok(owner, name);
  const face = fronts.find(([x, z, rx, rz, , , , , w, , , n]) => Math.hypot(x + rx * w * n / 2 - X, z + rz * w * n / 2 - Z) < .45);
  assert.ok(face, name);
  const [x, z, rx, rz, nx, nz, y, height, w, first, dir, n, , , , start] = face;
  const bay = first + i * dir, [a, end] = doorOf(w, bay), o = lookup(X, Z, nx, nz)?.bays[i];
  assert.ok(i < n && Math.abs(end - a - .95) < 1e-6);
  assert.equal(o?.win, kind, name);
  if (b === 581) {
    // The all-night store and takeaway occupy different bays on a reversed quad.
    assert.equal(dir, -1);
    assert.equal(shopShut(face, 0, 1, .22), true);
    assert.equal(shopShut(face, 0, 1, .22, open), false);
    assert.equal(shopShut(face, i, 1, .22, open), true);
    assert.equal(shopShut(face, i, 0, .22, open), false);
    await checkRoller(face);
  }
  // A real ground floor sign also takes priority over the generic stair.
  const own = [];
  for (const [f, t, half, , lo, hi, , , label] of signs) {
    if (f[11] !== owner || nx * f[6] + nz * f[7] < .9) continue;
    const dx = f[0] + t * f[8] - x, dz = f[1] + t * f[9] - z;
    const m = dx * rx + dz * rz - w * i;
    if (Math.abs(dx * nx + dz * nz) < 1.2 && lo < y + 4.15 && hi > y + 3.1) own.push({ m, half, lo, hi, label });
  }
  assert.ok(own.some(s => s.label === name && taken(s.m, w, bay - start)), name);
  const can = (t, d) => {
    const u = x + rx * (t + w * i) + nx * d, v = z + rz * (t + w * i) + nz * d;
    return collider.kindAt(u, v) !== 1 && !(collider.roofAt(u, v, Infinity) > y + 2);
  };
  const draw = (lv, open = true, allow = can) => {
    const W = writer();
    W.put({ x: 0, y: 0, z: 0, rx: 1, rz: 0, nx: 0, nz: 1, ky: height / 4.2 });
    front(W, o, w, bay, lv, allow, open);
    return W;
  };
  for (let lv = 0; lv <= 2; lv++) {
    const W = draw(lv);
    totals[lv] += W.triangles;
    assert.ok(W.triangles <= (lv ? 900 : 120));
    assert.ok([...W.P, ...W.C, ...W.N, ...W.F].every(Number.isFinite));
    for (let j = 0; j < W.I.length; j += 3) {
      const range = k => W.I.slice(j, j + 3).map(t => W.P[t * 3 + k]);
      const l = Math.min(...range(0)), r = Math.max(...range(0)), lo = Math.min(...range(1)), hi = Math.max(...range(1));
      assert.ok(l >= 0 && r <= w && hi <= height, name);
      if (r > a + .001 && l < end - .001) assert.ok(hi <= .12 || lo >= 2.1, 'clear doorway ' + name);
      for (const s of own) {
        if (r > s.m - s.half && l < s.m + s.half && hi + y > s.lo && lo + y < s.hi)
          assert.ok(Math.max(...range(2)) <= .06, 'clear the sign and its backing across bay boundaries ' + name);
      }
    }
  }
  if (kind === 'showcase' || kind === 'slats') {
    const active = draw(2), shut = draw(2, false);
    assert.ok(active.triangles > shut.triangles, name);
    if (kind === 'slats') {
      const cloth = W => W.F.filter((v, k) => k % 3 === 0 && v === S.cloth).length;
      assert.equal(cloth(active) - cloth(shut), 24);
    } else {
      const trays = W => W.P.some((v, k) => k % 3 === 2 && v > .29 && W.P[k - 1] > .8 && W.P[k - 1] < 1.6 && W.F[k - 2] === S.steel);
      assert.ok(trays(active) && !trays(shut) && !trays(draw(2, true, () => false)), name);
    }
  }
}
console.log('Bongcheon shops', cases.length, 'doorways and ground signs', totals, 'triangles');

// This shutter is a separate physical mesh in front of the painted one.
// Reproduce a sign arriving while the player is standing still at 02:00.
async function checkRoller(face) {
  assert.equal(roomSlot(0, 16), -1, 'a wide frontage cannot borrow the next opening schedule');
  const group = new THREE.Group(), mat = new THREE.MeshBasicMaterial(), roadMat = new THREE.MeshBasicMaterial();
  function geometry(raw) {
    const g = new THREE.BufferGeometry();
    for (const [attr, channel, n] of [['position', 'pos', 3], ['normal', 'norm', 3], ['color', 'col', 3], ['uv', 'uv', 2]]) {
      if (raw[channel]) g.setAttribute(attr, new THREE.BufferAttribute(raw[channel], n));
    }
    if (raw.idx) g.setIndex(new THREE.BufferAttribute(raw.idx, 1));
    g.computeBoundingSphere();
    return g;
  }
  const geo = geometry(shop);
  group.add(new THREE.Mesh(geo, mat), new THREE.Mesh(geometry(road), roadMat));
  mat.emissiveIntensity = 1.15;
  const streamer = {
    root: { children: [group] }, mats: { shop: mat, road: roadMat }, committedCount: 1,
    relief: { night: { value: 1 } }, windowRates: [0, 0, 0, .22], hasTerrainAt: () => true,
    *roadWaysAround() { yield* roadSegs; },
  };
  const p = { x: -2420.5, y: 37.3, z: 9320 };
  const layer = createShopFronts({ scene: new THREE.Scene(), streamer, coll: collider, isLowSpec: () => false, heightAt });
  const [x, z, rx, rz, , , , , w] = face;
  function inFirstBay(t) {
    const mesh = layer.meshes[t], matrix = new THREE.Matrix4(), hits = [];
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      const dx = matrix.elements[12] - x, dz = matrix.elements[14] - z;
      const u = dx * rx + dz * rz;
      if (Math.abs(dx * rz - dz * rx) < .25 && u >= 0 && u < w) hits.push(matrix.elements[10]);
    }
    return hits;
  }
  const door = () => inFirstBay(DOOR).length + inFirstBay(0).filter(scale => scale < 0).length;
  const oldGame = globalThis.__game;
  try {
    globalThis.__game = { clockH: () => 2 };
    for (let n = 0; !layer.items.length && n < 3000; n++) {
      layer.update(1 / 60, p);
      await new Promise(resolve => setImmediate(resolve));
    }
    assert.equal(inFirstBay(1).length, 1, 'unsigned frontage has a roller');
    assert.equal(door(), 0);
    geo.userData.open = open;
    group.children[0].userData.signInfo = [[x, z, 0, 'GS25관악한빛점', 1, -rz, rx, 1]];
    layer.update(3, p);
    assert.equal(inFirstBay(1).length, 0, 'no physical shutter over the all-night window');
    assert.equal(door(), 1);
    geo.userData.open = new Set();
    group.children[0].userData.signInfo = [[x, z, 0, '약국', 1, -rz, rx, 1]];
    layer.update(3, p);
    assert.equal(inFirstBay(1).length, 1, 'opening hours did not leak to the replacement');
    assert.equal(door(), 0);
  } finally {
    if (oldGame === undefined) delete globalThis.__game;
    else globalThis.__game = oldGame;
    layer.dispose();
  }
}
