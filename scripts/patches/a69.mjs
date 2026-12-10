// [BLDG-A69] public/data/streamer-shaders.json(한 줄 JSON) 상가 1층 계단 출입구 적용 스크립트. 사용: node scripts/patches/a69.mjs (main 3643b1fa 기준)
// 결함: 상가 1층 띠가 모든 칸 가게 유리 — 한국 근린생활시설 건물에 거의 늘 있는 위층 계단 출입구(가게 사이 좁은 유리문 + 양옆 돌 마감 + 건물번호판)가 없음(d3e7 낮 상가 12컷).
// 고침(가게 칸 t45Cell 해시 h6 < 0.14 — 실제 출입구 위치 아님, `estimated`): 그 칸 한쪽 끝(해시로 왼/오) 폭 1.6m(칸 폭은 A65가 법선 y에 실은 값, 칸의 45% 이하)를 출입구로, 나머지는 가게 그대로
//   — 가운데 76% 유리문(두 짝, 금속 틀, 높이 2.5m, 안쪽 어두운 계단 단 코·천장등) · 양옆·문 위는 돌판(줄눈, 판마다 밝기 ±6%) · 문 위 돌판 가운데 파란 건물번호판(약 0.36 × 0.25m).
//   위 간판 띠는 그대로(가게 간판 밑 계단문). 돌판·문틀은 shK = 1 − 유리로 밤 발광 0·거칠기 0.86, 문 유리 밤 발광은 가게의 30%. 칸 전체를 출입구로 하던 첫 판은 칸 1개짜리 면에서 가게·간판이 통째로 사라져 버림.
// 각 대상이 정확히 기대 개수만큼 있어야 하고 아니면 아무것도 쓰지 않고 실패(exit 1). 대상이 결과에도 남으므로 이미 적용됐으면 실패.
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/streamer-shaders.json', import.meta.url);
let s = readFileSync(P, 'utf8');
const C = 'float h6=t45Sample(shCl.x,shCl.y,23);if(h6<.14){float ew=min(1.6/clamp(vShN.y*500.,1.,40.),.45),ex=(h6<.07?su.x:1.-su.x)/ew,dx=abs(ex-.5);if(ex<1.&&su.y<.71){float dr=step(dx,.38)*step(.095,su.y)*step(su.y,.6),fr=dr*max(step(.36,dx),max(step(dx,.012),step(.585,su.y)));'
  + 'vec3 eS=vec3(.44,.42,.39)*(.94+.12*trH(floor(vec2(ex*3.,su.y*8.))+h6*9.))*(1.-.35*max(step(fract(ex*3.),.06),step(fract(su.y*8.),.05))),'
  + 'di=vec3(.06,.062,.068)+vec3(.06)*step(.8,fract(su.y*14.))*S(.1,.55,su.y)+vec3(.5,.46,.4)*step(.555,su.y)*step(dx,.15);'
  + 'diffuseColor.rgb=mix(mix(eS,vec3(.06,.18,.45),step(dx,.11)*step(.635,su.y)*step(su.y,.695)),mix(mix(di,uSkyTint*.4,.25),vec3(.1,.1,.11),fr),dr);shG=dr*(1.-fr);shK=1.-shG;shOcc*=.3;}}';
const A = 'vec3(.05,.05,.06),shT*shF);}';
if (s.includes('float h6=t45Sample(')) { console.error('a69: 이미 적용됨'); process.exit(1); }
const c = s.split(A).length - 1;
if (c !== 1) { console.error(`a69: 대상 ${c}개(기대 1): ${A}`); process.exit(1); }
s = s.split(A).join('vec3(.05,.05,.06),shT*shF);' + C + '}');
JSON.parse(s);
writeFileSync(P, s);
console.log('a69: streamer-shaders.json 적용 1 건');
