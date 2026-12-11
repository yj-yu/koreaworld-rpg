// 서울시 교차로,횡단보도 엑셀(build-seoul-signals.mjs)에 빠진 신호 교차로를 OSM 신호등 점으로 채운다.
// 입력: public/data/seoul-signals.bin (엑셀 레코드), raw/overture/signals.json (scripts/fetch-overture-signals.py, ODbL)
// 출력: 같은 bin 뒤쪽에 OSM 레코드를 덧붙이고 헤더 예약칸(offset 12)에 엑셀 레코드 수를 적는다(다시 돌려도 엑셀 부분만 남기고 새로 붙임).
// 위치는 OSM 실측 점(40m 안 군집 평균), 좌회전 화살표,4방향 여부는 노드 수와 도로 폭으로 추정한 값이다.
// 사용: node scripts/build-osm-signal-gaps.mjs
import fs from 'node:fs';
import zlib from 'node:zlib';
import { buildRoadGrid, normPi } from './build-seoul-signals.mjs';

const BIN = 'public/data/seoul-signals.bin', SRC = 'raw/overture/signals.json';
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const { lat: lat0, lon: lon0, kx, kz } = manifest.origin;
const old = fs.readFileSync(BIN), STEP = old.readUInt16LE(6) / 1000, total = old.readUInt32LE(8);
const nX = old.readUInt32LE(12) || total;
const recs = [];
for (let i = 0; i < nX; i++) recs.push({
  x: old.readInt16LE(16 + i * 2) * STEP, z: old.readInt16LE(16 + total * 2 + i * 2) * STEP,
  f: old[16 + total * 4 + i], y: old[16 + total * 5 + i],
});
const G = new Map(), key = (x, z) => `${Math.floor(x / 100)},${Math.floor(z / 100)}`;
for (const r of recs) { const k = key(r.x, r.z); (G.get(k) || G.set(k, []).get(k)).push(r); }
const nearX = (x, z) => {
  let d = Infinity;
  for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++)
    for (const r of G.get(`${Math.floor(x / 100) + a},${Math.floor(z / 100) + c}`) || []) d = Math.min(d, Math.hypot(r.x - x, r.z - z));
  return d;
};
const { rows } = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const LIM = 32767 * STEP - 50, cl = [];
for (const [sig, lat, lon] of rows) {
  const x = (lon - lon0) * kx, z = -(lat - lat0) * kz;
  if (Math.abs(x) > LIM || Math.abs(z) > LIM || nearX(x, z) < 60) continue;
  const c = cl.find(c => Math.hypot(c.sx / c.n - x, c.sz / c.n - z) < 40);
  if (c) { c.sx += x; c.sz += z; c.n++; c.sig += sig; } else cl.push({ sx: x, sz: z, n: 1, sig });
}
const nearestRoad = buildRoadGrid(manifest.mapRoads), out = [], SG = new Map();
for (const r of manifest.mapRoads) for (let i = 2; i + 3 < r.length; i += 2) {
  const ax = r[i], az = r[i + 1], bx = r[i + 2], bz = r[i + 3], seg = [ax, az, bx, bz, normPi(Math.atan2(bx - ax, bz - az))];
  for (let gx = Math.floor((Math.min(ax, bx) - 20) / 100); gx <= Math.floor((Math.max(ax, bx) + 20) / 100); gx++)
    for (let gz = Math.floor((Math.min(az, bz) - 20) / 100); gz <= Math.floor((Math.max(az, bz) + 20) / 100); gz++) (SG.get(`${gx},${gz}`) || SG.set(`${gx},${gz}`, []).get(`${gx},${gz}`)).push(seg);
}
// 18m 안에 방향이 40도 넘게 다른 도로가 둘 이상 지나면 교차로
const crossing = (x, z) => {
  const angs = [];
  for (const [ax, az, bx, bz, a] of SG.get(`${Math.floor(x / 100)},${Math.floor(z / 100)}`) || []) {
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(ax + dx * t - x, az + dz * t - z) < 18) angs.push(a);
  }
  return angs.some(a => angs.some(b => { const d = Math.abs(a - b) % Math.PI; return Math.min(d, Math.PI - d) > 0.7; }));
};
let maj = 0;
for (const c of cl) {
  const x = c.sx / c.n, z = c.sz / c.n, rm = nearestRoad(x, z);
  // 신호 노드 3개 이상(정지선마다 찍힌 교차로)이거나 간선끼리 만나는 자리면 4방향 교차로로 본다. 하나뿐인 횡단보도 신호는 보행등만.
  const major = c.sig >= 3 || (c.sig >= 2 && rm?.w >= 14) || (c.sig >= 1 && crossing(x, z));
  const span = Math.max(8, Math.min(36, rm ? rm.w * 0.55 + 4 : 10));
  out.push({ x, z, f: 8 | (major ? 5 : 0) | (Math.max(0, Math.min(15, Math.round((span - 6) / 2))) << 4), y: Math.round((normPi(rm ? rm.ang : 0) / Math.PI) * 256) & 255 });
  if (major) maj++;
}
out.sort((a, b) => Math.floor(a.x / 500) - Math.floor(b.x / 500) || Math.floor(a.z / 500) - Math.floor(b.z / 500) || a.x - b.x);
const all = recs.concat(out), N = all.length, buf = Buffer.alloc(16 + N * 6);
buf.write('SSIG', 0, 'ascii'); buf.writeUInt16LE(1, 4); buf.writeUInt16LE(old.readUInt16LE(6), 6); buf.writeUInt32LE(N, 8); buf.writeUInt32LE(nX, 12);
all.forEach((r, i) => {
  buf.writeInt16LE(Math.round(r.x / STEP), 16 + i * 2); buf.writeInt16LE(Math.round(r.z / STEP), 16 + N * 2 + i * 2);
  buf[16 + N * 4 + i] = r.f; buf[16 + N * 5 + i] = r.y;
});
fs.writeFileSync(BIN, buf);
console.log(`[osm-signal-gaps] excel=${nX} + osm=${out.length} (4way=${maj}) from ${rows.length} OSM points | raw=${(buf.length / 1024).toFixed(1)}KB gz=${(zlib.gzipSync(buf, { level: 9 }).length / 1024).toFixed(1)}KB`);
