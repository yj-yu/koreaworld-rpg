/**
 * build-bus-boards.mjs, 버스정류장 쉘터 글자(정류장 이름, 정류장 번호, 노선 번호) 데이터를 만든다.
 *   입력: raw/overture/bus-boards.json (scripts/fetch-overture-bus-boards.py, OSM ODbL: name, ref, route_ref).
 *   서울 25개 자치구 안 정류장만. 노선은 ';' 구분, 중복 제거, 숫자 순 정렬, 정류장마다 최대 24개.
 *   출력: public/busb/b_{gx}_{gz}.json (4 km 타일) { "gx,gz": [[x, z, name, ref, "노선;노선"], ...] } (1 km 칸), 목록 public/data/bus-boards.json { n, s }
 *   데이터에 없는 노선,번호는 비워 둔다(추정해 채우지 않음).
 * 사용: node scripts/build-bus-boards.mjs
 */
import fs from 'node:fs';
import { detectSeoulDistrictStrict, setSeoulDistrictBoundaries } from '../src/districts.js';
import './lib/world-static.mjs';
const RAW = 'raw/overture/bus-boards.json';
if (!fs.existsSync(RAW)) { console.log('[bus-boards] raw/overture/bus-boards.json 없음, python3 scripts/fetch-overture-bus-boards.py 먼저 (건너뜀)'); process.exit(0); }
setSeoulDistrictBoundaries(JSON.parse(fs.readFileSync('public/data/seoul-district-boundaries.json', 'utf8')));
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const t = {}; let n = 0, nr = 0;
for (const r of JSON.parse(fs.readFileSync(RAW, 'utf8')).rows) {
  if (!r.name || !detectSeoulDistrictStrict(r.lat, r.lon)) continue;
  const x = Math.round((r.lon - O.lon) * O.kx * 10) / 10, z = Math.round(-(r.lat - O.lat) * O.kz * 10) / 10;
  const routes = [...new Set(String(r.routes || '').split(/[;,]/).map(s => s.trim()).filter(s => s && s.length <= 8))]
    .sort((a, b) => (parseInt(a.replace(/\D/g, '')) || 1e9) - (parseInt(b.replace(/\D/g, '')) || 1e9) || a.localeCompare(b)).slice(0, 24);
  const k = Math.floor(x / 1000) + ',' + Math.floor(z / 1000);
  (t[k] ||= []).push([x, z, r.name.trim(), r.ref ? String(r.ref).trim() : '', routes.join(';')]);
  n++; if (routes.length) nr++;
}
// 4 km 타일(public/busb/b_{gx}_{gz}.json, 안은 1 km 칸 그대로)로 나눠 런타임이 근처만 받는다. 목록은 bus-boards.json s
const tiles = new Map();
for (const k of Object.keys(t).sort()) { const [gx, gz] = k.split(',').map(Number), tk = Math.floor(gx / 4) + '_' + Math.floor(gz / 4); (tiles.get(tk) || tiles.set(tk, {}).get(tk))[k] = t[k]; }
fs.mkdirSync('public/busb', { recursive: true });
for (const f of fs.readdirSync('public/busb')) if (/^b_-?\d+_-?\d+\.json$/.test(f) && !tiles.has(f.slice(2, -5))) fs.unlinkSync('public/busb/' + f);
for (const [k, v] of tiles) fs.writeFileSync(`public/busb/b_${k}.json`, JSON.stringify(v));
const keys = [...tiles.keys()].sort();
fs.writeFileSync('public/data/bus-boards.json', JSON.stringify({ src: 'OSM via Overture (ODbL); tiles in public/busb', n, s: keys.flatMap(k => k.split('_').map(Number)) }));
console.log(`[bus-boards] 정류장 ${n}곳 (노선 있음 ${nr}), 타일 ${keys.length}`);
