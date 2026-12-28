// node --test tests/region-island-data.mjs
// Real game coordinates, player window and compressed cells. Keep time and
// GC measurements out of these checks so CI does not depend on host load.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { inflateRawSync } from 'node:zlib';
import { buildKR, decodeKCap, regionPopulation, tilesFor } from '../public/npc/region-pop.js';
import { O } from '../scripts/lib/korea-cells.mjs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';
import { jurisdiction } from '../research/seoulsim/service-districts.mjs';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const json = name => JSON.parse(read('data/' + name + '.json'));
const idx = json('npc/korea-capacity');
const KR = buildKR(json('gov/korea-gov'), json('economy/national'), json('korea-demography'), idx);
const RW = 28;
const snap = t => Math.round(t / 8) * 8;
const toLL = (x, z) => [O.lat - z / O.kz, O.lon + x / O.kx];

function decode(key) {
  const buffer = inflateRawSync(read('korea/cp_' + key + '.bin'));
  assert.ok(buffer.length <= 8 + 16 * 1024);
  return decodeKCap(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));
}

// Count each visible typed array's backing store once. This excludes engine
// overhead, transient allocations and object storage, so it is not a heap size.
function arrayBytes(value, seen = new Set()) {
  if (!value || typeof value !== 'object' || seen.has(value)) return 0;
  seen.add(value);
  if (ArrayBuffer.isView(value)) return arrayBytes(value.buffer, seen);
  if (value instanceof ArrayBuffer) return value.byteLength;
  const entries = value instanceof Map ? value.values() : Object.values(value);
  let total = 0;
  for (const child of entries) total += arrayBytes(child, seen);
  return total;
}

function visit(cx, cz) {
  const keys = tilesFor(KR, cx, cz, RW);
  assert.equal(new Set(keys).size, keys.length);
  assert.ok(keys.length <= 4, '28 by 28 cells touch at most four 32 by 32 tiles');
  const loaded = new Map(keys.map(key => [key, decode(key)]));
  const probes = [];
  const p = regionPopulation(KR, cx, cz, {
    RW, toLL,
    tile(key) {
      probes.push(key);
      return loaded.get(key);
    },
  });
  assert.ok(probes.length <= 2 * RW, 'at most two tile lookups per row');
  const lookup = (x, z) => loaded.get((x >> 5) + '_' + (z >> 5))?.get(((z & 31) << 5) | (x & 31));
  return { p, lookup, probes };
}

test('isolated player windows have a verified district and only sample local capacity', () => {
  const areas = loadAreas(), centres = new Map();
  const hints = new Map(idx.islands.map(([x, z, short, name]) => [x + '_' + z, short + ' ' + name]));
  // Enumerate the published cells, independent of the hints, to catch
  // accidentally removing a remote county from the metadata.
  for (const key of KR.tiles) {
    const [gx, gz] = key.split('_').map(Number);
    for (const slot of decode(key).keys()) {
      const x = gx * 32 + (slot & 31), z = gz * 32 + (slot >> 5);
      const cx = snap(x), cz = snap(z);
      const [lat, lon] = toLL(cx * 500, cz * 500);
      if (KR.units.some(u => u.short !== '서울' && Math.abs(u.lat - lat) < .25 + RW * .0045 &&
          Math.abs(u.lon - lon) < .3 + RW * .0056)) continue;
      const label = areas.names[areas.at((x + .5) * 500, (z + .5) * 500)];
      if (!label) continue;
      assert.equal(hints.get(key), jurisdiction(label), key);
      centres.set(cx + ',' + cz, [cx, cz]);
    }
  }
  const live = new Set();
  let small = 0;
  for (const [cx, cz] of centres.values()) {
    const { p, lookup, probes } = visit(cx, cz);
    assert.ok(probes.every(k => hints.has(k)));
    let residents = 0;
    for (let j = 0; j < RW * RW; j++) {
      const x = cx - RW / 2 + j % RW, z = cz - RW / 2 + Math.floor(j / RW);
      const owner = hints.get((x >> 5) + '_' + (z >> 5));
      const row = owner && lookup(x, z);
      residents += row?.[0] || 0;
      if (!p) continue;
      assert.equal(p.cap.res[j], row?.[0] || 0);
      const i = p.region.unitOf[j];
      if (!row) assert.equal(i, -1, 'water has no district');
      else {
        const unit = p.region.near[i];
        assert.equal(unit.short + ' ' + unit.name, owner);
      }
    }
    if (residents <= 50) {
      assert.equal(p, null, 'do not manufacture a population for a tiny window');
      small++;
      continue;
    }
    assert.equal(p.region.real, true);
    assert.equal(Math.round(p.N * p.realPerAgent), residents);
    assert.equal(p.cap.n, RW * RW);
    assert.equal(p.N, 3000);
    assert.ok(arrayBytes(p) <= 128 * 1024);
    for (const home of p.home) assert.ok(p.cap.res[home] > 0);
    live.add(p.region.label);
  }
  assert.ok(small > 0);
  for (const label of ['전남 신안군', '인천 옹진군', '제주 제주시', '전남 영광군', '전남 여수시']) {
    assert.ok(live.has(label), 'missing populated island window in ' + label);
  }
});

test('returning after a mainland visit preserves seeded island households', () => {
  const first = visit(-272, 640).p;
  const mainland = visit(368, 536).p;
  assert.ok(mainland.N <= 12000 && arrayBytes(mainland) <= 320 * 1024);
  const again = visit(-272, 640).p;
  assert.equal(first.region.label, '전남 신안군');
  assert.deepEqual(first.home, again.home);
  assert.deepEqual(first.work, again.work);
  assert.deepEqual(first.role, again.role);
  assert.deepEqual(first.region.unitOf, again.region.unitOf);
  assert.equal(first.realPerAgent, again.realPerAgent);
});
