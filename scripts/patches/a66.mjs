// [BLDG-A66] public/data/streamer-shaders.json(한 줄 JSON) 상가 유리 안쪽(낮) 적용 스크립트. 사용: node scripts/patches/a66.mjs (main f09731e4 기준, A65와 독립)
// 결함: 낮 상가 유리가 모든 칸에서 같은 파란 하늘 반사 + 어두운 단색 안쪽(텍스처 × .58 + 사인파 밝기)이라 가게마다 똑같음(f98c 낮 상가 12컷).
// 고침(가게 칸 t45Cell 해시 h3·h4 — 실제 업종·진열 아님, `estimated`): 안쪽 바탕 3종(밝은 매장 35% · 나무색 30% · 어두운 35%) · 앞 두 종은 진열대 상품(칸 폭에 36~56개·8단 — 10~20cm 크기, 채도 낮게, 선반·상품 사이 틈)
//   · 유리 위쪽 천장 조명 점 줄 · 28% 칸은 유리 아래쪽 시트지 띠(간판 색 어둡게, 하늘 반사 거의 없음). 반사 비율(프레넬)은 그대로라 비스듬히 보면 지금처럼 하늘.
// 각 대상이 정확히 기대 개수만큼 있어야 하고 아니면 아무것도 쓰지 않고 실패(exit 1).
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/streamer-shaders.json', import.meta.url);
let s = readFileSync(P, 'utf8');
const I = 'float h3=t45Sample(shCl.x,shCl.y,13),h4=t45Sample(shCl.x,shCl.y,17),py=(su.y-.12)/.56,sx=su.x*(36.+20.*h4),hp=trH(floor(vec2(sx,py*8.))+h3*37.),pm=step(h3,.65)*step(0.,py)*step(py,.62)*step(.3,fract(py*8.))*step(.15,fract(sx))*step(.2,hp),shFm=step(.72,h4)*step(.11,su.y)*step(su.y,.3);'
  + 'vec3 shI=mix(diffuseColor.rgb*.3+(h3<.35?vec3(.3,.29,.27):h3<.65?vec3(.2,.13,.08):vec3(.07,.075,.085))*(.6+.4*shC),mix(vec3(.1),(.5+.5*cos(6.283*(hp*1.7+vec3(0.,.33,.67))))*.2+.04,.55),pm*.75)+vec3(1.,.93,.8)*.55*step(.63,su.y)*step(su.y,.675)*step(.45,fract(su.x*(4.+3.*h4)+h4));';
const R = [
  ['vec3 gc=mix(diffuseColor.rgb*.58+mix(vec3(.03,.036,.046),vec3(.25,.18,.105),shC*.72),', I + 'vec3 gc=mix(shI,', 1],
  ['clamp(.18+shFr*.66+shSt*.26,0.,.92));', 'clamp(.18+shFr*.66+shSt*.26,0.,.92));gc=mix(gc,shSig*.32+.04,shFm*.9);', 1],
];
for (const [a, , n] of R) {
  const c = s.split(a).length - 1;
  if (c !== n) { console.error(`a66: 대상 ${c}개(기대 ${n}): ${a.slice(0, 60)}`); process.exit(1); }
}
for (const [a, b] of R) s = s.split(a).join(b);
JSON.parse(s);
writeFileSync(P, s);
console.log('a66: streamer-shaders.json 적용', R.length, '건');
