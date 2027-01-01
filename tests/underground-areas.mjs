// Where the lines lie under the streets, no utility pole stands (public/props/underground-areas.js and amongTowers in public/props/street-poles.js):
// new towns, Myeong-dong, apartment complexes. Lanes with houses keep their poles.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AREAS, underground } from '../public/props/underground-areas.js';
import { amongTowers } from '../public/props/street-poles.js';

const O = JSON.parse(readFileSync('public/chunks/manifest.json', 'utf8')).origin;
const at = (lat, lon) => underground((lon - O.lon) * O.kx, (O.lat - lat) * O.kz);
for (const [name, lat, lon] of [['Myeong-dong', 37.5633, 126.9850], ['Yeouido', 37.5255, 126.9265], ['Jeongja, Bundang', 37.3665, 127.1080], ['Pangyo', 37.3947, 127.1112],
  ['Jeongbalsan, Ilsan', 37.6705, 126.7770], ['Beomgye', 37.3897, 126.9508], ['Songdo', 37.3925, 126.6390], ['Sejong', 36.4990, 127.2650], ['Dunsan', 36.3515, 127.3780], ['Dongtan', 37.2005, 127.0720]])
  assert.ok(at(lat, lon), `${name} has its lines underground`);
for (const [name, lat, lon] of [['Mangwon-dong', 37.5565, 126.9050], ['Bongcheon-dong', 37.4823, 126.9478], ['Hwagok-dong', 37.5415, 126.8400], ['Yeoksam-dong', 37.4975, 127.0330], ['Euljiro 3-ga', 37.5655, 126.9920],
  ['Namdaemun market', 37.5592, 126.9776], ['old Seongnam', 37.4400, 127.1400], ['old Ilsan', 37.6860, 126.7700], ['Seomyeon', 35.1553, 129.0600], ['Gangneung', 37.7560, 128.8960]])
  assert.ok(!at(lat, lon), `${name} keeps its poles`);
assert.ok(AREAS.length > 30 && AREAS.every(s => s.split(',').length >= 6 && s.split(',').every(v => Number.isInteger(+v))));

const box = (x0, z0, x1, z1, top) => ({ x0, z0, x1, z1, top, pts: [x0, z0, x1, z0, x1, z1, x0, z1] });
const near = list => (x, z) => list.filter(b => x > b.x0 - 20 && x < b.x1 + 20 && z > b.z0 - 20 && z < b.z1 + 20);
const slab = box(10, -30, 24, 30, 64), house = box(-18, -5, -6, 6, 32), hall = box(-40, -20, -6, 20, 30), G = 20;
assert.ok(amongTowers(0, 0, G, near([slab])), 'inside a complex');
assert.ok(amongTowers(0, 0, G, near([hall, slab])), 'a low hall or a row of shops of the complex changes nothing');
assert.ok(!amongTowers(0, 0, G, near([slab, house])), 'houses opposite a tower are fed from poles');
assert.ok(amongTowers(0, 0, G, near([slab, box(-45, -5, -33, 6, 32)])), 'houses beyond the next street do not count');
assert.ok(!amongTowers(0, 0, G, near([house])) && !amongTowers(0, 0, G, near([])), 'no tower');
assert.ok(!amongTowers(0, 0, G, near([box(50, -30, 64, 30, 64)])), 'a tower far off');
assert.ok(!amongTowers(0, 0, 44, near([slab])), 'height counts from the ground of the pole');
console.log('[PASS] underground areas: no poles in new towns, Myeong-dong and between towers, poles stay in the lanes with houses');
