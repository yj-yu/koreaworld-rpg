#!/usr/bin/env node
// 도로 위로 지형이 솟아 길이 끊겨 보이는 문제(2026-12-12, 공릉동 태릉 학교 앞) 회귀 시험
//   1) grade-road-terrain --check: 표본 지역에서 더 낮출 지형 꼭짓점이 없다 (데이터 단계가 적용된 상태)
//   2) audit-road-terrain: 표본 지역의 지상 도로 위 10 cm 넘게 솟은 5 m 칸 수가 상한 아래
import assert from 'node:assert/strict';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const run = (s, a) => spawnSync(process.execPath, ['--max-old-space-size=6000', path.join(ROOT, 'scripts', s), ...a], { encoding: 'utf8' });
const AREAS = [
  // [이름, 범위, 도로 삼각형 1천 개당 남아도 되는 칸 수]: 언덕 동네는 옹벽, 절벽 옆 길(CLIFF 규칙으로 남김)이 많다
  ['taereung-school', '37.6185,127.0747,250', .5],
  ['gongneung', '37.6173,127.0753,700', .6],
  ['sillim-hills', '37.4800,126.9300,400', 3.5],
  ['bukchon', '37.5826,126.9836,400', 2],
];
for (const [name, near, perK] of AREAS) {
  const g = run('grade-road-terrain.mjs', ['--check', `--near=${near}`]);
  assert.equal(g.status, 0, `${name}: grade-road-terrain --check\n${g.stdout}${g.stderr}`);
  const a = run('audit-road-terrain.mjs', [`--near=${near}`, '--top=0']);
  assert.equal(a.status, 0, `${name}: audit failed\n${a.stderr}`);
  const sum = JSON.parse(a.stdout.split('\n')[0]), k = sum.byKind || {};
  const ground = (k.carriageway || 0) + (k.sidewalk || 0) + (k.marking || 0) + (k.minor || 0);
  console.log(`[road-terrain] ${name}: ground spots over 10 cm ${ground}, deck ${k.deck || 0}, road tris ${sum.roadTris}`);
  // 고치기 전 공릉 일대는 1천 개당 2.6
  assert.ok(ground <= sum.roadTris / 1000 * perK, `${name}: ${ground} ground road spots still under terrain`);
}
// OSM 다리나 복개가 있는데 골짜기로 꺼진 도로가 없어야 한다
const sc = run('fix-stream-crossings.mjs', ['--check']);
assert.equal(sc.status, 0, `fix-stream-crossings --check\n${sc.stdout}${sc.stderr}`);
// 도로 종단과 횡단이 지형 굴곡을 따라 출렁이지 않아야 한다 (고치기 전 1 km당 출렁임 80, 옆기울기 47)
const sm = run('smooth-road-profiles.mjs', ['--check', '--lim-bump=45', '--lim-xs=20']);
assert.equal(sm.status, 0, `smooth-road-profiles --check\n${sm.stdout}${sm.stderr}`);
console.log(sm.stdout.trim().split('\n').pop());
console.log('[road-terrain] ok');
