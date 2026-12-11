// Geocode Seoul senior halls (경로당) from road name addresses with the road name address map already in the game
// (public/data/road-names, 행정안전부 도로명주소 전자지도 TL_SPRD_MANAGE, 기초번호 = 10 m steps from the road start).
// Input: data/social/seoul-senior-halls-addr.txt, one hall per line: <district index base36><road name> <building main number>
//   from 서울 열린데이터광장 OA-15052 서울시 경로당 정보 (서울시 경로당(노인여가복지시설) 현황_20261105.xlsx), 공공누리 제1유형,
//   read 2026-12-11 through the laptop browser; district order in GU below.
// Output: data/social/seoul-senior-halls.json [lat, lon] per geocoded hall (positions estimated from address numbers, about 10 to 30 m).
// Usage: node scripts/build-seoul-senior-halls.mjs
import fs from 'node:fs';
import './lib/world-static.mjs';
import { parseRoadNames } from '../src/traffic/road-names.js';
import { SEOUL_ORIGIN as O, setSeoulDistrictBoundaries, detectSeoulDistrictStrict } from '../src/districts.js';

const GU = ['종로구', '중구', '용산구', '성동구', '광진구', '동대문구', '중랑구', '성북구', '강북구', '도봉구', '노원구', '은평구', '서대문구', '마포구', '양천구', '강서구', '구로구', '금천구', '영등포구', '동작구', '관악구', '서초구', '강남구', '송파구', '강동구'];
setSeoulDistrictBoundaries(JSON.parse(fs.readFileSync('public/data/seoul-district-boundaries.json', 'utf8')));
const idx = JSON.parse(fs.readFileSync('public/data/road-names/index.json', 'utf8'));
// per road name: list of numbered segments [ax, az, bx, bz, cumStart]
const byName = new Map();
const seen = new Set();
for (const t of idx.tiles) {
  const b = fs.readFileSync(`public/data/road-names/rn_${t}.bin`);
  const R = parseRoadNames(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); if (!R) continue;
  const S = R.segs;
  for (let i = 0; i < S.length; i += 6) {
    if (S[i + 5] < 0) continue;
    const name = R.names[S[i + 4]][0], key = name + '|' + S[i].toFixed(0) + ',' + S[i + 1].toFixed(0) + ',' + S[i + 5].toFixed(0);
    if (seen.has(key)) continue; seen.add(key);
    (byName.get(name) || byName.set(name, []).get(name)).push([S[i], S[i + 1], S[i + 2], S[i + 3], S[i + 5]]);
  }
}
const ll = (x, z) => [O.lat - z / O.kz, O.lon + x / O.kx];
const lines = fs.readFileSync('data/social/seoul-senior-halls-addr.txt', 'utf8').split('\n').filter(Boolean);
const out = []; let miss = 0, wrongGu = 0;
for (const line of lines) {
  const g = GU[parseInt(line[0], 36)], m = line.slice(1).match(/^(\S+) (\d+)$/); if (!m) { miss++; continue; }
  const segs = byName.get(m[1]), t = +m[2] * 10; if (!segs) { miss++; continue; }
  let best = null, bd = Infinity;
  for (const [ax, az, bx, bz, c0] of segs) {
    const L = Math.hypot(bx - ax, bz - az), c1 = c0 + L;
    const d = t < c0 ? c0 - t : t > c1 ? t - c1 : 0; // metres of numbering outside this segment
    const f = Math.max(0, Math.min(1, (t - c0) / (L || 1))), x = ax + (bx - ax) * f, z = az + (bz - az) * f;
    const p = ll(x, z), inGu = detectSeoulDistrictStrict(p[0], p[1])?.name === g;
    const score = d + (inGu ? 0 : 5000);
    if (score < bd) { bd = score; best = p; }
  }
  if (!best || bd > 5000 + 150) { miss++; continue; }
  if (bd >= 5000) { wrongGu++; continue; } // same road name only in another district: skip
  if (bd > 150) { miss++; continue; }
  out.push([+best[0].toFixed(6), +best[1].toFixed(6)]);
}
fs.writeFileSync('data/social/seoul-senior-halls.json', JSON.stringify({ source: '서울 열린데이터광장 OA-15052 서울시 경로당 정보 (2026-11-05 현황, 공공누리 제1유형). Geocoded by scripts/build-seoul-senior-halls.mjs from road name address numbers on the 도로명주소 전자지도 road lines; estimated positions.', cols: ['lat', 'lon'], rows: out }));
console.log('halls', lines.length, 'geocoded', out.length, 'missing road/number', miss, 'other district', wrongGu);
