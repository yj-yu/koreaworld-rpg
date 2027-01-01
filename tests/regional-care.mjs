// node tests/regional-care.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { alignCare } from '../scripts/road-furniture/care.mjs';
import { careFoot, careShapes } from '../public/props-ext/care-signs.js';
import { decodeTile, encodeTile, tileOf, inSeoul } from '../public/props-ext/road-furniture-core.js';
import { createFurnitureTiles } from '../public/props-ext/road-furniture-tiles.js';
import { signPlates } from '../public/props-ext/sign-plates.js';
import { deps } from './helpers/furniture-world.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const source = JSON.parse(read('data/road-furniture/care.json'));
assert.equal(source.source, 'https://www.data.go.kr/data/15034532/standard.do');
assert.ok(source.points.length >= 3000 && source.points.length <= source.rows);
for (const row of source.points) {
  const [lon, lat, district, day] = row;
  assert.equal(row.length, 4);
  assert.ok(lon >= 124.5 && lon <= 132 && lat >= 33 && lat <= 38.7);
  assert.match(district, /^[가-힣]{2}\|[가-힣]+[시군구]$/);
  assert.ok(!district.startsWith('서울'));
  assert.ok(day >= '2025-01-01' && new Date(day).toISOString().startsWith(day));
}

const line = { ax: -40, az: 0, bx: 40, bz: 0, half: 3, c: 4, walkable: true };
const turn = { ...line, ax: 1, az: -50, bx: 1, bz: 40 };
assert.equal(alignCare(0, 5, [line]).u, 1);
assert.equal(alignCare(0, -5, [line]).u, -1);
assert.equal(alignCare(0, 5, [line, turn]), undefined);
assert.equal(alignCare(0, 50, [line]), undefined);
for (const patch of [{ bridge: true }, { walkable: false }, { c: 2 }, { half: 1 }, { ax: 20 }]) {
  assert.equal(alignCare(0, 5, [{ ...line, ...patch }]), undefined);
}

const way = { c: 4, w: 6, pts: [[40, 0], [-40, 0]] };
const ground = () => 4;
const collider = {
  kindAt: (x, z) => Math.abs(z) <= 3 ? 1 : 2,
  sidewalkAt: (x, z) => Math.abs(z) <= 3 ? -Infinity : 4.1,
  hits: () => false,
};
const streamer = { roadWaysAround: () => [way], collider };
const foot = (patch, extra = []) => careFoot({
  roadWaysAround: () => [way, ...extra], collider: { ...collider, ...patch },
}, ground, [0, 0, 0]);
assert.ok(foot().z > 3, 'a reversed runtime line keeps the assigned kerb');
assert.ok(careFoot(streamer, ground, [0, 0, 128]).z < -3);
assert.equal(careFoot(streamer, ground, [0, 0, 64]), undefined, 'wrong street');
assert.equal(foot({}, [{ ...way, pts: [[3, -15], [3, 15]] }]), undefined, 'junction');
assert.equal(foot({ sidewalkAt: (x, z) => x === 2 ? 4 : collider.sidewalkAt(x, z) }), undefined, 'crossing');
assert.equal(foot({ hits: () => true }), undefined, 'building or another prop');
assert.equal(foot({ kindAt: () => 1 }), undefined, 'no verge');
assert.equal(foot({ sidewalkAt: (x, z) => z > 3 ? 6 : -Infinity }), undefined, 'ledge');

const labels = [];
const B = signPlates({ ...deps, line(...args) {
  labels.push(args[5]);
  // A glyph is one quad in the game. Count each one, not one per string.
  for (const ch of args[5]) deps.line(...args.slice(0, 5), ch, ...args.slice(6));
} });
const group = [[12, 0, 0], [-12, 0, 0], [5, 0, 0], [-5, 0, 0], [0, 0, 0]];
assert.equal(careShapes(B, { streamer }, ground, group, 0, 0), 4);
assert.deepEqual([...new Set(labels)], ['보행자', '보호']);
const mesh = B.mesh('test');
assert.ok(mesh.geometry.index.count / 3 <= 256);
mesh.geometry.dispose();

const legacy = encodeTile('0_0', { hump: [[11, 22, 0]] });
assert.equal(Buffer.from(legacy).toString('ascii', 0, 4), 'KRF1');
assert.equal(decodeTile('0_0', legacy).hump.length, 1);
const mix = encodeTile('-1_0', { stop: [[-5, 10, 0]], care: [[-11, 22, 255]] });
assert.equal(Buffer.from(mix).toString('ascii', 0, 4), 'KRF2');
assert.equal(decodeTile('-1_0', mix).care[0][2], 255);
assert.equal(decodeTile('-1_0', mix).stop.length, 1);
assert.throws(() => decodeTile('-1_0', mix.slice(0, -1)));
assert.throws(() => decodeTile('-1_0', Uint8Array.from([...mix, 0])));

const requests = [];
let told = 0;
const directory = createFurnitureTiles(async file => {
  requests.push(file);
  if (file.endsWith('.json')) return { tiles: ['5_-4', '-1_0', '-2_0', '2_1'] };
  return mix;
}, () => told++);
directory.follow(-8000, 8000);
await new Promise(resolve => setImmediate(resolve));
assert.equal(directory.rows('care', -120, 1, 0, 70)[0][2], 255);
directory.follow(8000, 8000);
await new Promise(resolve => setImmediate(resolve));
assert.deepEqual(requests, ['road-furniture/index.json', 'road-furniture/-1_0.bin']);
assert.equal(told, 1);
assert.deepEqual(directory.rows('care', -120, 1, 0, 70), []);
directory.dispose();
directory.follow(-8000, 8000);
assert.equal(directory.size, 0);

const index = JSON.parse(read('public/data/road-furniture/index.json'));
const all = [];
for (const id of index.tiles) {
  const tile = read('public/data/road-furniture/' + id + '.bin');
  const rows = decodeTile(id, tile);
  assert.deepEqual(Buffer.from(encodeTile(id, rows)), tile);
  for (const p of rows.care || []) {
    assert.ok(!inSeoul(p[0], p[1]));
    assert.equal(tileOf(p[0], p[1]), id);
    assert.ok(!all.some(q => Math.abs(q[0] - p[0]) < 99 && Math.hypot(q[0] - p[0], q[1] - p[1]) < 99));
    all.push(p);
  }
}
assert.equal(all.length, index.care.count);
assert.ok(all.length > 500);
console.log('[PASS] pedestrian reminders', all.length, 'sign sites, up to 4 in one existing mesh');
