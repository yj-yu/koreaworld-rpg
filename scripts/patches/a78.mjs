// public/data/traffic-meta.json(한 줄 JSON) 밤 주황 택시 색 적용 스크립트. 사용: node scripts/patches/a78.mjs (V5 이전,이후 main 모두, agentSpec과 독립)
// 결함(gpu-a shots-1211-b 3절): 밤 광화문 택시가 진한 빨강,적갈색.
//   원인 1(V4에서 고침): 옛 근거리 GLB 택시 정점 팔레트가 주황이라 인스턴스 주황과 곱해져 (0.90, 0.03, 0.00) 빨강. V4가 GLB 팔레트를 흰색으로 바꿈.
//   원인 2(이 패치): 밤 빛이 파랗다(hemiSky 0x657791, 달빛 0x9badcc, 노출 .42). 선형 주황 (0.95, 0.17, 0.03) x 달빛 (0.33, 0.42, 0.60) = (0.31, 0.07, 0.02), 적갈색.
// 고침: 차량 셰이더 veh[3](emissivemap_fragment 뒤, 조명 전) 맨 앞에서, 등이 아닌 면(k < .5)이고 인스턴스 색이 주황(선형 r > .8, g .1~.3, b < .06)인 차만
//   밤 정도(uNight)만큼 바탕색을 (1.15, 2.3, 1.6)배: 달빛 아래 (0.36, 0.16, 0.03)으로 r/g 4.4 → 2.2(주황 쪽). 낮(uNight 0)은 그대로, 흰,은색,검정 택시와 다른 차종 색은 조건 밖.
// 대상이 정확히 1개가 아니면 아무것도 쓰지 않고 실패(exit 1).
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/traffic-meta.json', import.meta.url);
let s = readFileSync(P, 'utf8');
if (s.includes('vC.g<.3&&vC.b<.06')) { console.error('a78: 이미 적용됨'); process.exit(1); }
const A = 'float k=vC.a,n=uNight,l=.12+3.2*n;';
const c = s.split(A).length - 1;
if (c !== 1) { console.error(`a78: 대상 ${c}개(기대 1): ${A}`); process.exit(1); }
s = s.split(A).join(A + 'if(k<.5&&vC.r>.8&&vC.g>.1&&vC.g<.3&&vC.b<.06)diffuseColor.rgb*=1.+n*vec3(.15,1.3,.6);');
JSON.parse(s);
writeFileSync(P, s);
console.log('a78: traffic-meta.json 적용 1 건');
