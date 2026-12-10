// [BLDG-A70] public/data/streamer-shaders.json(한 줄 JSON) 닫힌 가게 롤 셔터 적용 스크립트. 사용: node scripts/patches/a70.mjs (main 3643b1fa 기준, A69와 독립 — 둘 다 붙이면 계단 출입구가 셔터 위에 그려짐)
// 결함: 밤에 불 꺼진 가게(창 비율 uWindowRates.w 밖, 약 14%)가 어두운 유리 그대로 — 한국 상가는 문 닫으면 금속 롤 셔터를 내림. 낮에도 모든 가게가 열려 있음.
// 고침(`estimated`): 닫힘 = 깊은 밤(uNight > 0.85) 그 가게 밝힘(shOcc) 0 또는 칸 해시 h7 < 0.22(밝힘 0인 칸은 실제로 몇 % 안 됨 — 늦은 밤 문 닫은 가게 22% 이상, 셔터 칸은 유리 발광도 0), 그 밖(낮,아침,노을)은 가게 칸 해시 h7 < 0.05 — 노을(0.48)엔 r11 밝힘 비율이 낮아 0.3 기준이면 70%가 셔터로 닫혀 버림(저녁은 영업 시간). 닫힌 칸 유리,틀,킥플레이트(띠 아래 전부, 위 간판 띠는 그대로) → 회색 금속 셔터:
//   8cm 슬랫 줄(멀리선 fwidth로 평균 회색 — 무아레 방지), 위 셔터 통(0.63~0.70, 조금 어둡게), 아래 손잡이 바, 칸마다 밝기 ±8%. 셔터는 shG 0,shK 1(밤 발광 0, 반사 없음, 거칠기 0.86).
// 각 대상이 정확히 기대 개수만큼 있어야 하고 아니면 아무것도 쓰지 않고 실패(exit 1). 대상이 결과에도 남으므로 이미 적용됐으면 실패.
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/streamer-shaders.json', import.meta.url);
let s = readFileSync(P, 'utf8');
const C = 'float h7=t45Sample(shCl.x,shCl.y,29),cl=(uNight>.85?max(1.-shOcc,step(h7,.22)):step(h7,.05))*step(su.y,.7);if(cl>.5){float sl=mix(step(.18,fract(su.y*52.)),.82,S(.25,.7,fwidth(su.y*52.)));'
  + 'diffuseColor.rgb=vec3(.36,.37,.38)*(.92+.16*fract(h7*23.))*(.72+.28*sl)*(1.-.25*step(.63,su.y))*(1.-.5*step(abs(su.y-.04),.008)*step(abs(su.x-.5),.08));shG=0.;shK=1.;}';
const A = ';diffuseColor.rgb=mix(diffuseColor.rgb,dot(fc,vec3(.3,.59,.11))<.13?';
if (s.includes('float h7=t45Sample(')) { console.error('a70: 이미 적용됨'); process.exit(1); }
const c = s.split(A).length - 1;
if (c !== 1) { console.error(`a70: 대상 ${c}개(기대 1): ${A}`); process.exit(1); }
s = s.split(A).join(';' + C + A.slice(1));
JSON.parse(s);
writeFileSync(P, s);
console.log('a70: streamer-shaders.json 적용 1 건');
