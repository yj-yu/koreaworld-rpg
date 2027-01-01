// 택시 승강장,밤 배달 오토바이(public/data/rest-veh, scripts/bake-rest-vehicles.mjs) 검사:
// 1) 타일 형식(6km, 0.15 m), 차종 9 taxi,10 delivery만, 수량, parked-tiles.json 목록, 런타임 PK_K 순서(9 taxi, 10 delivery)
// 2) 표본이 건물 안이나 차도(서울 c 0~2, 밖 c 0~4, 반폭) 위에 없고, 오토바이는 맛 지도 장소 120 m 안
// 3) 런타임: 맛 지도 장소 옆에서 낮에는 오토바이가 없고 밤에는 있으며, 택시 승강장 옆에서는 세운 택시가 보인다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { cellOf, inPoly, segD, xz } from '../scripts/lib/korea-cells.mjs';
import { FOOD_DATA } from '../public/journey/food-data.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const ROOT = process.cwd(), D = 'public/data/rest-veh', files = fs.readdirSync(D).filter(f => /^p_-?\d+_-?\d+\.bin$/.test(f));
const idx = JSON.parse(fs.readFileSync('public/data/parked-tiles.json', 'utf8'));
assert.deepEqual(idx['rest-veh'].split(',').sort(), files.map(f => f.slice(2, -4)).sort(), 'parked-tiles.json lists every rest-veh tile');
assert.match(fs.readFileSync('src/traffic/index.js', 'utf8'), /PK_K = \['sedan', 'sedan_l', 'suv', 'suv_mid', 'kcar_box', 'ev', 'truck', 'dump', 'excav', 'taxi', 'delivery'\]/, 'runtime kind order');
const spots = FOOD_DATA.cities.flatMap(c => c.spots.map(s => xz(s[3], s[2])));
const cars = [], kinds = [0, 0];
for (const f of files) {
  const [, X, Z] = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/).map(Number), b = fs.readFileSync(`${D}/${f}`);
  assert.equal(b.readUInt32LE(0), 0x4b504c41, f); const n = b.readUInt32LE(4); assert.equal(b.length, 8 + n * 6, f);
  for (let i = 0; i < n; i++) { const o = 8 + i * 6, m = b[o + 5]; assert.ok(m === 9 || m === 10, f); kinds[m - 9]++; cars.push([X * 6000 + b.readUInt16LE(o) * 0.15, Z * 6000 + b.readUInt16LE(o + 2) * 0.15, b[o + 4] * Math.PI / 128, m]); }
}
assert.ok(kinds[0] >= 300 && kinds[1] >= 100, `taxis ${kinds[0]}, bikes ${kinds[1]}`);
let inB = 0, onR = 0, far = 0;
for (const [x, z, y, m] of cars) {
  const fx = Math.sin(y), fz = Math.cos(y), hl = m === 9 ? 2.3 : 0.9, hw = m === 9 ? 0.9 : 0.35, pts = [[x, z]];
  for (const a of [hl, -hl]) for (const s of [hw, -hw]) pts.push([x + fx * a + fz * s, z + fz * a - fx * s]);
  const tx = Math.floor(x / 500), tz = Math.floor(z / 500); let b = false, r = false;
  for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) {
    const C = cellOf(tx + a, tz + c);
    if (!b && C.b.some(B => pts.some(([px, pz]) => inPoly(px, pz, B)))) b = true;
    if (!r) for (const [h, P, rc, br] of C.r) { if (br || rc > (C.seoul ? 2 : 4)) continue; for (let i = 0; i + 3 < P.length && !r; i += 2) if (pts.some(([px, pz]) => segD(px, pz, P[i], P[i + 1], P[i + 2], P[i + 3]) < h)) r = true; }
  }
  inB += b; onR += r;
  if (m === 10 && !spots.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 120)) far++;
}
assert.equal(inB, 0, `${inB} rest vehicles in buildings`);
assert.equal(onR, 0, `${onR} rest vehicles on a carriageway traffic drives`);
assert.equal(far, 0, `${far} bikes more than 120 m from a food spot`);

globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
const TM = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')), ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
setTrafficMeta(TM); await loadTrafficPack('models/traffic-pack.fmb');
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const streamer = { get committedCount() { return 1; }, *roadWaysAround() {}, roadSegsAround: () => [] };
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
globalThis.__game = { env: { tod: 'noon' } };
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
const run = async (x, z, tod) => { globalThis.__game.env.tod = tod; st.pos.set(x, 0, z); T.onTeleport(st.pos); for (let k = 0; k < 4; k++) { T.update(1 / 30, st.pos, null, null); await new Promise(r => setTimeout(r, 30)); } return T.parked.reduce((o, p) => (o[p.model] = (o[p.model] || 0) + 1, o), {}); };
const bike = cars.find(c => c[3] === 10), taxi = cars.find(c => c[3] === 9);
const day = await run(bike[0] + 3, bike[1] + 3, 'noon'), night = await run(bike[0] + 3, bike[1] + 3, 'night'), rank = await run(taxi[0] + 3, taxi[1] + 3, 'noon');
assert.ok(!day['traffic-delivery'], `no bikes by day (${JSON.stringify(day)})`);
assert.ok(night['traffic-delivery'] >= 3, `bikes at night (${JSON.stringify(night)})`);
assert.ok(rank['traffic-taxi'] >= 3, `parked taxis at a rank (${JSON.stringify(rank)})`);
console.log(`[PASS] rest vehicles: ${kinds[0]} taxis + ${kinds[1]} bikes in ${files.length} tiles, 0 in buildings, 0 on carriageways; runtime: bikes day ${day['traffic-delivery'] || 0}, night ${night['traffic-delivery']}, rank taxis ${rank['traffic-taxi']}`);
process.exit(0);
