// Soongsil University: street lots, facade model and names stay in step.
// node tests/soongsil-campus.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';
import { minAreaRect } from '../src/footprint-metrics.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { ANCHOR, BUILDINGS, ENTRANCES } from '../scripts/lib/soongsil-buildings.mjs';

const json = path => JSON.parse(readFileSync(path));
const { retired, lots } = json('scripts/soongsil-campus.json');
const tiles = Object.fromEntries(Object.keys(retired).map(t => [t, decodeChunk(readFileSync(`public/chunks/c_${t}.bin`)).buildings]));
const corners = b => Array.from({ length: b.pts.length / 2 }, (_, i) => [b.pts[2 * i], b.pts[2 * i + 1]]);
const mean = v => v.reduce((a, b) => a + b, 0) / v.length;
const roof = b => {
  const p = corners(b), g = p.map(q => heightAt(...q));
  return Math.max(Math.min(mean(g), heightAt(mean(p.map(q => q[0])), mean(p.map(q => q[1])))) + b.h, Math.max(...g) + 2.6);
};
const inside = (x, z, P) => {
  let odd = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [a, b] = P[i], [u, v] = P[j];
    if ((b > z) !== (v > z) && x < (u - a) * (z - b) / (v - b) + a) odd = !odd;
  }
  return odd;
};

// Old lots are gone unless a new building took their place.
const kept = new Map(lots.map(l => [l.tile + '#' + l.index, l]));
for (const [tile, rows] of Object.entries(retired)) for (const [index] of rows) {
  const b = tiles[tile][index], l = kept.get(tile + '#' + index);
  if (!l) { assert.ok(b.pts.every((v, i) => v === b.pts[i & 1]), `${tile}#${index} still stands`); continue; }
  assert.equal(b.pts.length, l.pts.length * 2, l.id);
  assert.ok(Math.abs(roof(b) - l.top) < .2, `${l.id} roof ${roof(b)}`);
  assert.ok(b.hEst, l.id + ' height is an estimate');
}
// Seen from afar, every new lot is one block of its own size on its own ground.
{
  const manifest = json('public/chunks/manifest.json'), far = decodeHLOD(Uint8Array.from(readFileSync('public/' + manifest.hlod.file)).buffer);
  assert.ok(far.every(b => b.w > 0 && b.d > 0), 'A far block has no size');
  for (const l of lots) {
    const { h } = tiles[l.tile][l.index], r = minAreaRect(l.pts.flat());
    const own = far.filter(q => Math.abs(q.h - h) < .1 && Math.hypot(q.cx - r.cx, q.cz - r.cz) < .2);
    assert.equal(own.length, 1, l.id + ' far blocks');
    assert.ok(Math.abs(own[0].w * own[0].d - r.w * r.d) < 2, l.id + ' far block size');
  }
  const { stats, hlod } = manifest;
  assert.equal(stats.initialBootBytes, stats.initial3x3Bytes + stats.initialTerrainBytes + hlod.bytes);
}
// No lot covers the site of the old Kyungsang Hall. 헐린 옛 경상관 자리
assert.ok(!tiles['-5_15'].some(b => inside(-2020, 7762, corners(b))));

// The wings of Hyungnam rise from one base: 15, 9 and 5 storeys.
const top = id => { const b = BUILDINGS.find(v => v.id === id); return roof(tiles[b.tile][b.index]); };
assert.ok(top('hyungnam-west') > top('hyungnam-east') + 20 && top('hyungnam-east') > top('hyungnam-south') + 15);
assert.ok(BUILDINGS.every(b => tiles[b.tile][b.index].k === 4), 'A hall is recorded as shops');
assert.equal(new Set(BUILDINGS.map(b => b.tile + b.index)).size, BUILDINGS.length);

// Every named door stands on open ground at its own building.
for (const { of, at } of ENTRANCES) {
  const b = BUILDINGS.find(v => v.id === of), P = corners(tiles[b.tile][b.index]);
  const gap = Math.min(...P.map(([ax, az], i) => {
    const [bx, bz] = P[(i + 1) % P.length], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((at[0] - ax) * dx + (at[1] - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(at[0] - ax - t * dx, at[1] - az - t * dz);
  }));
  assert.ok(gap < 3, `${of} door is ${gap.toFixed(1)} m from the wall`);
}

const meta = json('public/data/landmarks-meta.json').meta, own = meta.filter(e => /soongsil/.test(e.id) && !/entry/.test(e.id));
assert.equal(own.length, 1);
assert.ok(own[0].approxDims && own[0].approxFacade && !own[0].coll.length);
const { origin, namedBuildings } = json('public/chunks/manifest.json');
assert.ok(Math.hypot((own[0].lon - origin.lon) * origin.kx - ANCHOR.x, (origin.lat - own[0].lat) * origin.kz - ANCHOR.z) < .02);
assert.ok(Math.abs(json('public/data/world-static.json').landmarkDemY['campus-soongsil'] - heightAt(ANCHOR.x, ANCHOR.z)) < .01);
assert.ok(!existsSync('public/models/heroes/campus-city-soongsil.glb'));

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const root = (await io.read('public/' + own[0].glb)).getRoot(), parts = root.listMeshes().flatMap(m => m.listPrimitives());
const triangles = parts.reduce((s, p) => s + p.getIndices().getCount() / 3, 0);
assert.ok(parts.length <= 4 && triangles < 25500, `${parts.length} parts, ${triangles} triangles`);
assert.equal(root.listTextures().length, 0);

const en = json('public/i18n/en.json'), names = namedBuildings.map(v => v[3]).filter(n => n.startsWith('숭실대학교 '));
assert.ok(names.length >= 24);
for (const n of [own[0].name, ...names]) assert.ok(en[n], 'English name for ' + n);

// Both scripts find nothing left to do.
for (const args of [['scripts/fit-soongsil-campus.mjs'], ['scripts/gen-soongsil-campus.mjs', '--check']]) execFileSync(process.execPath, args);
console.log(`Soongsil campus: ${BUILDINGS.length} lots, ${ENTRANCES.length} entrances, ${triangles} triangles`);
