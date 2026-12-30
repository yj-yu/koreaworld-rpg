// 정상 전망 지점 데이터 굽기 (public/journey/view-data.js)
// 원본 1: public/data/korea-atlas.json places 의 산 정상(아래 PEAKS 이름, 아틀라스에 있는 그대로)
// 원본 2: public/journey/photo-data.js 사진 명소 가운데 전망대(v), 언덕 위 공원(h). 바닷가 공원(c)은 높은 곳이 아니라 뺌
// 위치는 원본 그대로(사진 명소는 정류장 근거 추정 위치). 정말 높은 곳인지는 게임 안에서 지형 높이(G.heightAt)로 확인(view-core.js)
// 사용: node scripts/bake-viewpoints.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';

import { regionalViews } from './viewpoint-peaks.mjs';

const root = new URL('../', import.meta.url);
const ATLAS = JSON.parse(readFileSync(new URL('public/data/korea-atlas.json', root), 'utf8'));
const { PHOTO_DATA } = await import(new URL('public/journey/photo-data.js', root).href);
const OUT = new URL('public/journey/view-data.js', root);
const PEAKS = ['강화 마니산', '설악산 대청봉', '지리산 천왕봉', '한라산 백록담', '성산일출봉'];

const views = [];
for (const n of PEAKS) {
  const p = ATLAS.places.find(q => q[0] === n);
  if (!p) throw Error('atlas place missing: ' + n);
  views.push([n, 'peak', p[3], p[4], p[1]]);
}
for (const c of PHOTO_DATA.cities) for (const [n, k, la, lo] of c.spots) if (k === 'v' || k === 'h') views.push([n, k === 'v' ? 'view' : 'hill', la, lo, c.id]);
views.push(...regionalViews);
// 기존 오프라인 지형 조각의 중심점. 아틀라스의 목포역 좌표는 정상에서 1 km 이상 떨어져 있음.
views.push(['목포 유달산', 'peak', 34.78995, 126.37251, '전남 목포시']);
if (new Set(views.map(v => v[0])).size !== views.length) throw Error('duplicate names');

const body = `// 자동 생성: node scripts/bake-viewpoints.mjs (손으로 고치지 말 것)
// 원본: public/data/korea-atlas.json places(산 정상), 유달산 지형 조각 중심, public/journey/photo-data.js(전망대, 언덕 위 공원; 위치는 정류장 근거 추정)
// 지역 정상: OpenStreetMap contributors, ODbL (scripts/viewpoint-peaks.mjs)
// views: [이름, 종류(peak 산 정상, view 전망대, hill 언덕 위 공원), 위도, 경도, 지역]
export const VIEW_DATA = ${JSON.stringify({ version: 1, estimated: true, views })};
`;
if (process.argv.includes('--check')) {
  let cur = ''; try { cur = readFileSync(OUT, 'utf8'); } catch {}
  if (cur !== body) { console.error('view-data.js 가 굽기 결과와 다름: node scripts/bake-viewpoints.mjs'); process.exit(1); }
  console.log(`view-data.js OK (${views.length} viewpoints)`);
} else { writeFileSync(OUT, body); console.log(views.map(v => v[0] + '(' + v[1] + ')').join(', ')); }
