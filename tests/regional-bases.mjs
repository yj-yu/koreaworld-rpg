// 서울 밖 출동 거점(data/bases, public/data/bases) 검사. 지역 id를 주면 그 지역만 길까지 본다.
//   칸(이름, 위도, 경도, 등급)과 출처, 구운 파일이 원본과 같은지, 그 지역 안인지, 같은 종류끼리 겹치지 않는지(서울 포함), 250 m 안에 차가 다니는 실제 길이 있는지
// Run: node tests/regional-bases.mjs [region ...]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { xz, korea, cellOf, segD, seoulChunk } from '../scripts/lib/korea-cells.mjs';
import { REGIONS, KINDS, regionOf, regionsNear, createBases } from '../public/traffic-ext/bases.js';

const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), O = read('public/chunks/manifest.json').origin, ROAD = 250;
const ids = process.argv.slice(2); for (const id of ids) assert.ok(REGIONS.some(r => r.id === id), `지역 이름: ${REGIONS.map(r => r.id).join(', ')}`);
execFileSync('node', ['scripts/bake-bases.mjs', '--check', ...ids], { stdio: ['ignore', 'ignore', 'inherit'] });

// 지역 나누기: 시군구 230곳이 저마다 한 지역이고 그 지역의 상자 안이다
const towns = read('data/gov/korea-sigungu-2025.json').rows.map(r => ({ name: r[0], sido: r[1], region: regionOf(r[1], r[0]), at: xz(r[6][1], r[6][0]) }));
for (const t of towns) if (t.sido.startsWith('서울')) assert.equal(t.region, null); else assert.ok(t.region && regionsNear(...t.at, O, 0).includes(t.region), `${t.sido} ${t.name}`);
assert.equal(regionOf('경기도', '고양시').id, 'gyeonggi-north'); assert.equal(regionOf('경기', '수원시 팔달구').id, 'gyeonggi-south'); assert.equal(regionOf('광주', '동구').id, 'jeolla');

// 불러오기: 그 둘레의 파일만 한 번씩
{
  const got = [], B = createBases({ origin: O, get: async p => { got.push(p); return { hospital: [] }; }, onLoad: () => {} });
  B.near(...xz(126.53, 33.49)); B.near(...xz(126.53, 33.49)); await new Promise(r => setTimeout(r, 5)); assert.deepEqual(got, ['data/bases/jeju.json']);
}

// 차가 다니는 길(c 4까지)까지의 거리
const roadAt = (x, z) => {
  let best = Infinity; const tx = Math.floor(x / 500), tz = Math.floor(z / 500);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [, P, c] of cellOf(tx + a, tz + b).r) if (c <= 4) for (let i = 0; i + 3 < P.length; i += 2) best = Math.min(best, segD(x, z, P[i], P[i + 1], P[i + 2], P[i + 3]));
  return best;
};
const seoul = read('public/data/seoul-bases.json'), all = Object.fromEntries(KINDS.map(k => [k, seoul[k].map(b => ({ name: b[0], x: b[1], z: b[2], id: 'seoul' }))])), wrong = [], count = [];
for (const R of REGIONS) {
  const isles = `data/bases/islands/${R.id}.json`; let n = 0;
  const boxes = fs.existsSync(isles) ? read(isles) : []; for (const q of boxes) assert.ok(typeof q[0] === 'string' && q.length === 5 && q.slice(1).every(Number.isFinite) && q[1] < q[3] && q[2] < q[4], `${isles}: [이름, 남, 서, 북, 동] ${q}`);
  for (const kind of KINDS) {
    const f = `data/bases/${kind}/${R.id}.json`; if (!fs.existsSync(f)) continue;
    const { sources, rows } = read(f), say = (row, w) => wrong.push(`${f} ${row?.[0]}: ${w}`);
    assert.ok(Array.isArray(sources) && Array.isArray(rows), `${f}: sources, rows`);
    if (rows.length && !(sources.length && sources.every(s => s.name && s.license))) say(null, 'sources에 name과 license가 있어야 한다');
    for (const row of rows) {
      const [name, la, lo, grade = 0] = row; n++;
      if (typeof name !== 'string' || !name.trim() || name !== name.trim()) { say(row, '이름'); continue; }
      // korea()의 휴전선은 어림한 선이라 연천, 철원, 고성의 실제 마을이 북쪽에 놓인다: .12도 봐준다
      if (!Number.isFinite(la) || !Number.isFinite(lo) || la < 33 || la > 38.7 || lo < 124 || lo > 132 || !korea(lo, la - .12) && !boxes.some(q => la >= q[1] && la <= q[3] && lo >= q[2] && lo <= q[4])) { // 국경선 자료가 바다 위에서 거칠어 백령도 같은 섬은 상자로 받는다
        say(row, `위도, 경도 ${la}, ${lo}`); continue; }
      if (kind === 'hospital' ? ![1, 2, 3, 4].includes(grade) : grade !== 0) say(row, `등급 ${grade}`);
      const [x, z] = xz(lo, la);
      // 가까운 시군구 청사 여섯 곳 가운데 이 지역이 하나도 없으면 다른 지역의 자리다
      if (!regionsNear(x, z, O, 0).includes(R) || !towns.map(t => [Math.hypot(t.at[0] - x, t.at[1] - z), t]).sort((a, b) => a[0] - b[0]).slice(0, 6).some(q => q[1].region === R)) say(row, `${R.name} 밖이다`);
      for (const b of all[kind]) if (Math.hypot(b.x - x, b.z - z) < 150 || b.id === R.id && b.name === name && (kind === 'hospital' || Math.hypot(b.x - x, b.z - z) < 2000)) say(row, `${b.id}의 ${b.name}와 겹친다`);
      all[kind].push({ name, x, z, id: R.id });
      if (ids.length && !ids.includes(R.id)) continue;
      const d = roadAt(x, z); if (d > ROAD) say(row, d < Infinity ? `가장 가까운 찻길이 ${Math.round(d)} m` : '둘레에 찻길이 없다(바다나 산)');
    }
  }
  count.push(`${R.id} ${n}`);
}
assert.ok(roadAt(...xz(129.0597, 35.1578)) < 60, '서면에는 길이 있다'); assert.equal(roadAt(...xz(130.2, 37.2)), Infinity, '동해에는 길이 없다'); assert.ok(seoulChunk(0, 0));
if (wrong.length) { console.error(wrong.join('\n')); console.error(`FAIL ${wrong.length} rows`); process.exit(1); }
console.log(`regional bases ok: ${count.join(', ')}`);
