#!/usr/bin/env node
// 시민 집을 실제 주거 건물에 배정한다 -> data/places/npc-homes.json (bake-npc-routines.mjs가 routines.json homes로 싣는다)
// 시민 데이터의 집 좌표는 동 단위 합성 점이라 건물 안이나 도로 위일 수 있다. 그 점에서 가까운 건물 중 주거 형태에 맞는 것을 고른다:
//   아파트: 아파트 동(kind 1, 높이 15m 이상) / 다세대,연립: 주택 동(kind 2) 6~16m / 단독: 주택 동 7.5m 미만
//   주택 이외의 거처(오피스텔, 고시원 등): 상업,기타 동 9m 이상 / 비주거용 건물 내 주택: 상업 동 15m 이하
// 건물 종류와 높이는 청크(public/chunks, V-World, OSM 가공)를 그대로 쓰고, "누가 어느 건물에 사는지"는 추정 배정이다.
// 문 위치: 건물 외곽선 중 가장 가까운 도로 쪽 점에서 1.4m 밖. 단독주택은 한 집에 한 시민만.
import fs from 'node:fs';
import { decodeChunk, CHUNK_SIZE } from '../src/chunk-decode.js';
import { SEOUL_ORIGIN as O } from '../src/districts.js';

const data = JSON.parse(fs.readFileSync('public/data/npc/seoul-citizens.json', 'utf8'));
const toX = lo => (lo - O.lon) * O.kx, toZ = la => -(la - O.lat) * O.kz, toLat = z => O.lat - z / O.kz, toLon = x => O.lon + x / O.kx;
const cache = new Map(), chunk = (tx, tz) => {
  const k = tx + ',' + tz; if (cache.has(k)) return cache.get(k);
  const f = `public/chunks/c_${tx}_${tz}.bin`, b = fs.existsSync(f) ? fs.readFileSync(f) : null;
  const v = b ? decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) : { buildings: [], roads: [] };
  cache.set(k, v); return v;
};
const RULE = {
  '아파트': b => b.k === 1 && b.h >= 15,
  '다세대주택': b => b.k === 2 && b.h >= 6 && b.h <= 16, '연립주택': b => b.k === 2 && b.h >= 6 && b.h <= 16,
  '단독주택': b => b.k === 2 && b.h < 7.5,
  '주택 이외의 거처': b => (b.k === 3 || b.k === 0) && b.h >= 9,
  '비주거용 건물 내 주택': b => b.k === 3 && b.h <= 15,
};
const cen = p => { let x = 0, z = 0; const n = p.length >> 1; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return [x / n, z / n]; };
const segP = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l)) : 0; return [ax + dx * t, az + dz * t]; };
const nearOn = (px, pz, pts, closed) => {
  let best = null, bd = Infinity; const n = pts.length;
  for (let i = 0; i + (closed ? 0 : 2) < n; i += 2) {
    const j = (i + 2) % n, q = segP(px, pz, pts[i], pts[i + 1], pts[j], pts[j + 1]), d = Math.hypot(q[0] - px, q[1] - pz);
    if (d < bd) { bd = d; best = q; }
  }
  return [best, bd];
};
const taken = new Set(), homes = {}, stat = {};
for (const c of data.citizens) {
  const hm = c.anchors.home, ax = toX(hm.lon), az = toZ(hm.lat), tx = Math.floor(ax / CHUNK_SIZE), tz = Math.floor(az / CHUNK_SIZE);
  const ok = RULE[c.housing_type] || (b => b.k === 1 || b.k === 2), bs = [], rs = [];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const ch = chunk(tx + i, tz + j); bs.push(...ch.buildings); rs.push(...ch.roads); }
  let best = null, bd = 1200;
  for (const b of bs) {
    if (b.pts.length < 6 || !ok(b)) continue;
    const [cx, cz] = cen(b.pts), d = Math.hypot(cx - ax, cz - az), key = cx.toFixed(1) + ',' + cz.toFixed(1);
    if (d < bd && !(c.housing_type === '단독주택' && taken.has(key))) { bd = d; best = { b, cx, cz, key }; }
  }
  if (!best) { stat.none = (stat.none || 0) + 1; continue; }
  taken.add(best.key);
  let rp = null, rd = Infinity;
  for (const r of rs) { if (r.c > 6 || r.pts.length < 4) continue; const [q, d] = nearOn(best.cx, best.cz, r.pts, false); if (d < rd) { rd = d; rp = q; } }
  const [wp] = nearOn(rp ? rp[0] : best.cx, rp ? rp[1] : best.cz + 1, best.b.pts, true);
  let ux = (rp ? rp[0] : wp[0]) - wp[0], uz = (rp ? rp[1] : wp[1]) - wp[1]; const ul = Math.hypot(ux, uz) || 1;
  if (!rp || ul < .01) { ux = wp[0] - best.cx; uz = wp[1] - best.cz; }
  const L = Math.hypot(ux, uz) || 1, dx = wp[0] + ux / L * 1.4, dz = wp[1] + uz / L * 1.4, fl = Math.max(1, Math.round(best.b.h / 3));
  homes[c.uuid] = { lat: +toLat(dz).toFixed(6), lon: +toLon(dx).toFixed(6), label: `${hm.label} ${fl}층 ${c.housing_type === '주택 이외의 거처' ? '오피스텔' : c.housing_type}`, fl, moved: Math.round(bd) };
  stat[c.housing_type] = (stat[c.housing_type] || 0) + 1;
}
fs.mkdirSync('data/places', { recursive: true });
fs.writeFileSync('data/places/npc-homes.json', JSON.stringify({
  source: 'public/chunks building kind and height (V-World GIS building data, OpenStreetMap); assignment of citizen to building is estimated',
  generator: 'scripts/bake-npc-homes.mjs', estimated: true, homes,
}) + '\n');
const mv = Object.values(homes).map(h => h.moved).sort((a, b) => a - b);
console.log('homes', Object.keys(homes).length, stat, 'moved median', mv[mv.length >> 1], 'max', mv[mv.length - 1]);
