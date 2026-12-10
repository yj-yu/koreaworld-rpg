// [BLDG-A73] public/data/streamer-shaders.json(한 줄 JSON) 가게 사이 기둥 적용 스크립트. 사용: node scripts/patches/a73.mjs (main a21ae23a 기준, A69,A70 포함, A71과 독립)
// 결함: 상가 줄에서 이웃 가게 사이에 기둥이 없어 유리가 끝없이 이어지고 가게 경계가 간판 색으로만 갈림(bf93 낮 상가 8컷, 강서,금천,관악).
// 고침(`estimated`, 실제 마감재 아님): 칸(가게) 양 끝 20cm씩(칸 폭 = A65 법선 y 값) 간판 띠 아래를 돌,타일 기둥으로, 건물마다(shS) 밝은 화강석,짙은 화강석,베이지 타일,
//   60cm 줄눈(멀리선 fwidth로 흐림), 판마다 밝기 ±5%. shG 0,shK 1(밤 발광 0, 반사 없음). A70 셔터 문장 뒤, A69 출입구 문장(float h6=t45Sample(...,23);) 바로 앞에 그려 셔터는 기둥 사이에 들어가고, A69 계단 출입구는 이 뒤에 그려짐.
// 각 대상이 정확히 기대 개수만큼 있어야 하고 아니면 아무것도 쓰지 않고 실패(exit 1). 대상이 결과에도 남으므로 이미 적용됐으면 실패.
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/streamer-shaders.json', import.meta.url);
let s = readFileSync(P, 'utf8');
const C = 'float pw=.2/clamp(vShN.y*500.,1.,40.);if(min(su.x,1.-su.x)<pw&&su.y<.725){diffuseColor.rgb=(shS<.4?vec3(.46,.45,.43):shS<.7?vec3(.24,.23,.23):vec3(.55,.5,.42))'
  + '*(.95+.1*trH(floor(vec2(su.x*2.,su.y*7.))+shS*5.))*(1.-.3*step(fract(su.y*7.),.04)*(1.-S(.1,.4,fwidth(su.y*7.))));shG=0.;shK=1.;}';
const A = 'float h6=t45Sample(shCl.x,shCl.y,23);';
if (s.includes('float pw=.2/')) { console.error('a73: 이미 적용됨'); process.exit(1); }
const c = s.split(A).length - 1;
if (c !== 1) { console.error(`a73: 대상 ${c}개(기대 1): ${A}`); process.exit(1); }
s = s.split(A).join(C + A);
JSON.parse(s);
writeFileSync(P, s);
console.log('a73: streamer-shaders.json 적용 1 건');
