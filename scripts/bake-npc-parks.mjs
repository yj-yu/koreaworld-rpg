// 시민이 산책, 운동, 반려견 산책을 가는 실제 공원 자리 -> public/data/npc/parks.json
//   입력: data/places/overture-parks.json (scripts/fetch-overture-parks.py, Overture base land_use subtype park = OpenStreetMap, ODbL)
//   출력 행: [이름, 위도, 경도, 넓이 m2]. 400 m2보다 작은 쌈지 터와 같은 이름이 60 m 안에 겹친 조각은 큰 것만 남긴다. '어린이놀이터'처럼 이름이 종류뿐인 곳은 뺀다.
//   쓰는 곳: public/npc/leisure-places.js (깃든 시민의 동네 여가 자리)
// 사용: node scripts/bake-npc-parks.mjs [--check]
import fs from 'node:fs';
const GENERIC = /^(?:어린이\s?)?(?:놀이터|공원)$/; // 고유 이름이 아닌 것
const src = JSON.parse(fs.readFileSync('data/places/overture-parks.json', 'utf8')), MIN = 400;
const rows = src.rows.filter(r => r[3] >= MIN && r[4] === 'park' && !GENERIC.test(r[0])).sort((a, b) => b[3] - a[3]), keep = [];
for (const r of rows) {
  if (keep.some(k => k[0] === r[0] && Math.hypot((k[1] - r[1]) * 111e3, (k[2] - r[2]) * 88.4e3) < 60 + Math.sqrt(k[3] / Math.PI))) continue;
  keep.push([r[0], r[1], r[2], r[3]]);
}
keep.sort((a, b) => a[1] - b[1] || a[2] - b[2] || (a[0] < b[0] ? -1 : 1));
const out = JSON.stringify({ schemaVersion: 'seoulsim.npc-parks.v1', source: `Overture Maps base land_use ${src.release} (OpenStreetMap contributors, ODbL 1.0)`, cols: ['name', 'lat', 'lon', 'areaM2'], parks: keep });
const file = 'public/data/npc/parks.json';
if (process.argv.includes('--check')) {
  if (fs.readFileSync(file, 'utf8') !== out) { console.error('parks.json is stale: run node scripts/bake-npc-parks.mjs'); process.exit(1); }
} else fs.writeFileSync(file, out);
console.log('parks.json', out.length, 'B;', keep.length, 'parks of', src.rows.length);
