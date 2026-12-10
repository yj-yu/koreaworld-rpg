// [BLDG-A71] public/data/streamer-shaders.json(한 줄 JSON) 가게 유리문 적용 스크립트. 사용: node scripts/patches/a71.mjs (main 3643b1fa 기준, A69·A70과 독립)
// 결함: 가게 앞면이 유리 칸 + 세로 창틀 하나(su.x 0.648)뿐 — 손잡이·문틀 있는 출입문이 어느 가게에도 없음(3643 + A69·A70 낮 상가 12컷, 가게 쪽 ±50°).
// 고침(`estimated` — 실제 문 위치·모양 아님): 가게마다 가운데 창틀 오른쪽(su.x 0.666부터) 폭 1m(칸 폭은 A65 법선 y 값, 창틀 0.964 앞 0.95에서 자름), 높이 약 2.35m(su.y < 0.56) 유리문
//   — 금속 문틀(양옆 5%·위 6cm·아래 레일 13cm, 짙은 회색), 오른쪽 세로 손잡이(은색, 높이 0.7~1.7m), 눈높이 1.7m 흰 스티커 띠. 유리색(gc)에만 그려 문 안으로 가게 안쪽(A66)이 비치고,
//   A70 셔터·A69 계단 출입구는 이 뒤에 그려져 그 칸에선 덮임.
// 각 대상이 정확히 기대 개수만큼 있어야 하고 아니면 아무것도 쓰지 않고 실패(exit 1). 대상이 결과에도 남으므로 이미 적용됐으면 실패.
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/streamer-shaders.json', import.meta.url);
let s = readFileSync(P, 'utf8');
const C = 'float d1=min(.666+1./clamp(vShN.y*500.,1.,40.),.95),dq=(su.x-.666)/(d1-.666);if(dq>0.&&dq<1.&&su.y<.56){'
  + 'gc=mix(gc,vec3(.16,.165,.17),max(max(step(dq,.05),step(.95,dq)),max(step(.545,su.y),step(su.y,.125))));'
  + 'gc=mix(gc,vec3(.55,.56,.58),step(.86,dq)*step(dq,.9)*step(.17,su.y)*step(su.y,.4));gc=mix(gc,vec3(.85,.84,.8),step(.3,dq)*step(dq,.7)*step(.4,su.y)*step(su.y,.42));}';
const A = 'gc=mix(gc,shSig*.32+.04,shFm*.9);';
if (s.includes('float d1=min(.666+')) { console.error('a71: 이미 적용됨'); process.exit(1); }
const c = s.split(A).length - 1;
if (c !== 1) { console.error(`a71: 대상 ${c}개(기대 1): ${A}`); process.exit(1); }
s = s.split(A).join(A + C);
JSON.parse(s);
writeFileSync(P, s);
console.log('a71: streamer-shaders.json 적용 1 건');
