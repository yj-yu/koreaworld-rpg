// [BLDG-A74] public/data/streamer-shaders.json(한 줄 JSON) 가게 안 진열 깊이(시차) 적용 스크립트. 사용: node scripts/patches/a74.mjs (main a21ae23a 기준, A71,A73과 독립)
// 결함: A66 가게 안 진열(선반 칸 색 무늬)이 유리면 위에 그려져 가까이서 보면 유리에 붙은 색 타일 모자이크(신촌,명동 근접 컷), 보는 방향이 바뀌어도 같은 자리.
// 고침(`estimated`): 진열 무늬만 유리 1.2m 뒤 평면에서 본 자리로 옮김(인테리어 매핑 시차), 시선 shV를 칸 법선,칸 가로 방향으로 나눠 su 오프셋.
//   가로 방향은 c093 상가 띠 셰이더가 이미 구한 sR0와 uDir 부호(화면 미분)를 그대로 씀, 칸 폭 bayW, 세로 4.2m. 진열 좌표 spy, ssx만 바꿈. 비스듬히 볼 때 오프셋 상한(법선 성분 ≥ 0.25).
//   유리,틀,간판,셔터(A70),출입문(A71),기둥(A73)은 그대로.
// 각 대상이 정확히 기대 개수만큼 있어야 하고 아니면 아무것도 쓰지 않고 실패(exit 1).
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/streamer-shaders.json', import.meta.url);
let s = readFileSync(P, 'utf8');
if (s.includes('vec2 sP=su+')) { console.error('a74: 이미 적용됨'); process.exit(1); }
const R = [
  ['float h3=t45Sample(shCl.x,shCl.y,13)', 'vec2 sP=su+vec2(-dot(shV,sR0)*sign(uDir+1e-9)/bayW,-shV.y/4.2)*1.2/max(dot(shV,sN0),.25);float h3=t45Sample(shCl.x,shCl.y,13)'],
  ['spy=(su.y-.12)/.56,ssx=su.x*(36.+20.*h4)', 'spy=(sP.y-.12)/.56,ssx=sP.x*(36.+20.*h4)'],
];
for (const [a] of R) { const c = s.split(a).length - 1; if (c !== 1) { console.error(`a74: 대상 ${c}개(기대 1): ${a}`); process.exit(1); } }
for (const [a, b] of R) s = s.split(a).join(b);
JSON.parse(s);
writeFileSync(P, s);
console.log(`a74: streamer-shaders.json 적용 ${R.length} 건`);
