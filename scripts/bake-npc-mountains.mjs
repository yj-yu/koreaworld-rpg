// 시민이 산행을 가는 실제 산 -> public/data/npc/mountains.json
//   입력: data/places/overture-peaks.json (scripts/fetch-overture-peaks.py, Overture base land class peak = OpenStreetMap, ODbL)
//   출력 행: [이름, 위도, 경도, 높이 m]. 높이가 없거나 100 m보다 낮은 언덕은 뺀다 (동네 뒷동산은 공원 산책 쪽, 기준은 추정).
//   같은 산의 여러 봉우리는 1.2 km 안에서 가장 높은 것만 남긴다 (봉우리마다 다른 산으로 세지 않으려는 단순화. 북한산처럼 큰 산은 몇 개가 남는다).
//   쓰는 곳: 아직 없음 (그래서 구운 파일은 저장소에 없다. 읽는 코드를 넣을 때 굽고 tests/data-contracts.mjs 에 등록한다). 산행 행의 목적지를 이 표로 옮기는 일은 docs/research/frontiers/findings/2026-12-20-hike-places.md 에 계획을 적었다.
// 사용: node scripts/bake-npc-mountains.mjs [--check]
import fs from 'node:fs';
const src = JSON.parse(fs.readFileSync('data/places/overture-peaks.json', 'utf8')), MIN = 100, NEAR = 1200;
const rows = src.rows.filter(r => r[3] != null && r[3] >= MIN).sort((a, b) => b[3] - a[3]), keep = [];
for (const r of rows) {
  if (keep.some(k => Math.hypot((k[1] - r[1]) * 111e3, (k[2] - r[2]) * 88.4e3) < NEAR)) continue;
  keep.push([r[0], r[1], r[2], Math.round(r[3])]);
}
keep.sort((a, b) => a[1] - b[1] || a[2] - b[2] || (a[0] < b[0] ? -1 : 1));
const out = JSON.stringify({ schemaVersion: 'seoulsim.npc-mountains.v1', source: `Overture Maps base land class peak ${src.release} (OpenStreetMap contributors, ODbL 1.0)`,
  note: 'Summits only: no trail or trailhead data. Elevation as tagged in the source. Peaks under 100 m and lower peaks within 1.2 km of a higher one are left out (simplification).',
  cols: ['name', 'lat', 'lon', 'elevationM'], mountains: keep });
const file = 'public/data/npc/mountains.json';
if (process.argv.includes('--check')) {
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== out) { console.error('mountains.json is stale: run node scripts/bake-npc-mountains.mjs'); process.exit(1); }
} else fs.writeFileSync(file, out);
console.log('mountains.json', out.length, 'B;', keep.length, 'mountains of', src.rows.length, 'named peaks');
