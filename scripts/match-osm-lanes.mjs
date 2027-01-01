#!/usr/bin/env node
// OSM 차로 수를 AI 교통 지도 도로(manifest.mapRoads)에 붙인다 -> public/data/road-lanes.json
// 입력: OSM 서울 도로 추출(jsonl.gz, 줄마다 {id, hw, coords: [[lon, lat], ...], tags: {lanes, lanes:forward, lanes:backward, oneway, ...}}),
//   Geofabrik 대한민국 추출에서 pyosmium으로 뽑은 것 (OpenStreetMap contributors, ODbL).
// 출력: {src, sig, v}: v는 지도 도로마다 두 글자(선 점 순서 방향 차로 수, 반대 방향 차로 수), '0'은 모름. sig는 build-speed-limits와 같은 roadSig.
// 맞춤: 지도 도로를 20 m마다 표본으로 나눠, 그 점 max(8, 폭/2 + 4) m 안의 OSM 도로 조각 중 방향이 거의 같은(|cos| > 0.9) 가장 가까운 것의 값을 투표.
//   OSM 값: oneway(yes, -1)면 lanes 전부 그 방향, 아니면 lanes:forward/backward, 없으면 lanes 짝수면 반씩(홀수는 알 수 없음, 큰 쪽 반올림 안 함).
// 사용: node scripts/match-osm-lanes.mjs --osm=<seoul-road-lanes.jsonl.gz> [--check]
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = k => process.argv.find(a => a.startsWith(k + '='))?.slice(k.length + 1);
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), R = man.mapRoads, O = man.origin;
// build-speed-limits.mjs와 같은 지도 도로 서명
const sigOf = rs => { let h = 2166136261; for (const r of rs) for (let i = 0; i < r.length; i += 7) h = Math.imul(h ^ Math.round(r[i] * 10), 16777619); return (h >>> 0).toString(36) + ':' + rs.length; };
const OUT = path.join(ROOT, 'public/data/road-lanes.json');
if (process.argv.includes('--check')) {
  const j = JSON.parse(fs.readFileSync(OUT, 'utf8'));
  if (j.sig !== sigOf(R) || j.v.length !== R.length * 2) { console.error('[road-lanes] mapRoads changed: rerun with --osm'); process.exit(1); }
  console.log('[road-lanes] ok'); process.exit(0);
}
const src = arg('--osm'); if (!src) { console.error('need --osm=<jsonl.gz>'); process.exit(2); }
const xz = (lon, lat) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const n = v => { const k = parseInt(v, 10); return k >= 1 && k <= 9 ? k : 0; };
const G = new Map(), C = 30, key = (gx, gz) => gx * 100003 + gz;
let ways = 0;
for (const line of zlib.gunzipSync(fs.readFileSync(src)).toString('utf8').split('\n')) {
  if (!line) continue;
  const w = JSON.parse(line), t = w.tags || {};
  let f = n(t['lanes:forward']), b = n(t['lanes:backward']);
  const L = n(t.lanes), ow = t.oneway === 'yes' || t.oneway === '1' || t.oneway === 'true' ? 1 : t.oneway === '-1' ? -1 : 0;
  if (ow === 1) { f = f || L; b = 0; } else if (ow === -1) { b = b || L; f = 0; }
  else if (!f && !b && L && L % 2 === 0) f = b = L / 2;
  else if (L && f && !b) b = L - f; else if (L && b && !f) f = L - b;
  if (!f && !b) continue;
  ways++;
  const P = w.coords.map(([lo, la]) => xz(lo, la));
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], s = { ax, az, bx, bz, f, b };
    for (let gx = Math.floor(Math.min(ax, bx) / C); gx <= Math.floor(Math.max(ax, bx) / C); gx++)
      for (let gz = Math.floor(Math.min(az, bz) / C); gz <= Math.floor(Math.max(az, bz) / C); gz++) (G.get(key(gx, gz)) || G.set(key(gx, gz), []).get(key(gx, gz))).push(s);
  }
}
let v = '', hit = 0;
for (const r of R) {
  const vote = new Map(), rad = Math.max(8, (r[1] || 14) / 2 + 4);
  for (let i = 2; i + 3 < r.length; i += 2) {
    const ax = r[i], az = r[i + 1], dx = r[i + 2] - ax, dz = r[i + 3] - az, l = Math.hypot(dx, dz); if (l < 1) continue;
    const ux = dx / l, uz = dz / l;
    for (let t = 10; t < l; t += 20) {
      const px = ax + ux * t, pz = az + uz * t; let best = null, bd = rad;
      for (let gx = Math.floor((px - rad) / C); gx <= Math.floor((px + rad) / C); gx++) for (let gz = Math.floor((pz - rad) / C); gz <= Math.floor((pz + rad) / C); gz++)
        for (const s of G.get(key(gx, gz)) || []) {
          const sx = s.bx - s.ax, sz = s.bz - s.az, sl = Math.hypot(sx, sz) || 1, c = (sx * ux + sz * uz) / sl;
          if (Math.abs(c) < 0.9) continue;
          const q = Math.max(0, Math.min(1, ((px - s.ax) * sx + (pz - s.az) * sz) / (sl * sl))), d = Math.hypot(s.ax + sx * q - px, s.az + sz * q - pz);
          if (d < bd) { bd = d; best = c > 0 ? s.f + ',' + s.b : s.b + ',' + s.f; }
        }
      if (best) vote.set(best, (vote.get(best) || 0) + 1);
    }
  }
  let bk = null, bc = 0, tot = 0; for (const [k, c] of vote) { tot += c; if (c > bc) { bc = c; bk = k; } }
  if (bk && bc >= 2 && bc >= tot * 0.6) { const [a, b] = bk.split(','); v += a + b; hit++; } else v += '00';
}
fs.writeFileSync(OUT, JSON.stringify({ src: 'OpenStreetMap lanes, lanes:forward/backward, oneway (Geofabrik south-korea extract, ODbL) matched to manifest.mapRoads by scripts/match-osm-lanes.mjs; 0 = unknown', sig: sigOf(R), v }));
console.log(`[road-lanes] ${ways} OSM ways with lanes, ${hit} of ${R.length} map roads matched, ${fs.statSync(OUT).size} bytes`);
