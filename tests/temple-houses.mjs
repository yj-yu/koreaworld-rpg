// 서울 절 건물(public/props/temple-houses.js): 1. 목록의 건물이 모두 청크에 있고 종교 시설(5, 십자가 탑)이 아니다
//   2. 기와지붕 전각마다 휜 기와지붕이 건물 위에 하나 이상, 낮은 전각에는 벽 판이 있다  3. 다른 건물에는 지붕도 벽 판도 없다
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import * as sp from '../src/street-props.js';
import { decodeChunk } from '../src/chunk-decode.js';
import { TILED, PLAIN, hallCircles, inTile } from '../public/props/temple-houses.js';
import { make as makeRoofs } from '../public/props/hanok-roofs.js';
import { make as makeWalls } from '../public/props/precinct-walls.js';

const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin, L = { THREE, ...sp }, flat = () => 0;
const roofs = makeRoofs(L), walls = makeWalls(L), C = hallCircles(O), want = [...TILED, ...PLAIN].map(([la, lo]) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz]);
const seen = new Set(), roofed = new Set();
const chunks = new Set(want.flatMap(([x, z]) => [-60, 0, 60].flatMap(a => [-60, 0, 60].map(b => `${Math.floor((x + a) / 500)}_${Math.floor((z + b) / 500)}`))));
let panels = 0, low = 0;
for (const key of chunks) {
  const file = `public/chunks/c_${key}.bin`, [tx, tz] = key.split('_').map(Number);
  if (!fs.existsSync(file)) continue;
  const buf = fs.readFileSync(file);
  const coll = decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length)).buildings.map(({ pts, k, h, flags }) => {
    const X = pts.filter((_, i) => i % 2 === 0), Z = pts.filter((_, i) => i % 2);
    return { pts, k, flags, top: h, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) };
  });
  const near = (list, b) => { const [x, z] = sp.ring(b.pts, flat); return list.findIndex(c => Math.hypot(c[0] - x, c[1] - z) < 1.5); };
  for (const b of coll) { const i = near(want, b); if (i >= 0) { seen.add(i); assert.equal(b.k, 0, `use of the temple house ${want[i]}`); } }
  const hk = inTile(C, { tx, tz });
  if (!hk.length) continue;
  const halls = coll.filter(b => near(hk, b) >= 0), R = roofs.place({ coll, H: flat, hk, hall: true });
  const W = walls.place({ coll, H: flat, zones: hk.map(([x, z]) => ({ x, z, r: 1.5 })), hall: true });
  for (const b of halls) {
    assert.equal(b.flags >> 2, 8, 'dark tile colour');
    assert.ok(R.some(r => sp.pip(r.x, r.z, b.pts) && r.y >= b.top), 'a roof on the hall');
    if (R.some(r => sp.pip(r.x, r.z, b.pts))) roofed.add(near(C, b));
    if (b.top <= 8.5) low++;
  }
  for (const r of R) assert.ok(halls.some(b => r.x > b.x0 && r.x < b.x1 && r.z > b.z0 && r.z < b.z1), 'no roof elsewhere');
  for (const w of W) assert.ok(halls.some(b => w.x > b.x0 - .2 && w.x < b.x1 + .2 && w.z > b.z0 - .2 && w.z < b.z1 + .2), 'no wall panel elsewhere');
  panels += W.length;
}
assert.equal(seen.size, want.length, 'every listed house stands');
assert.equal(roofed.size, TILED.length, 'every tiled hall has its roof');
assert.ok(panels > low * 8, `${panels} wall panels on ${low} low halls`);
console.log(`ok temple-houses: ${want.length} houses without a cross, ${TILED.length} tiled roofs, ${panels} wall panels`);
