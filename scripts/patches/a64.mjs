// [BLDG-A64] public/data/streamer-shaders.json(한 줄 JSON) 벽 셰이더 수정 적용 스크립트 — 2~4층 가로 간판 글자(워커 글자 줄 uv: u = 길이 m, 표식 v -2~-1 → vT45 = -512, vMapUv.y 510~511).
// 각 대상이 정확히 기대 개수만큼 있어야 하고 아니면 아무것도 쓰지 않고 실패(exit 1). 사용: node scripts/patches/a64.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/streamer-shaders.json', import.meta.url);
let s = readFileSync(P, 'utf8');
const G = 'if(tG>.5){float gy=vMapUv.y-510.,gq=vMapUv.x*1.6,sc=fract(gq),hc=trH(vec2(floor(gq),floor(vR01W.y*2.)+dot(floor(vR01W.xz*.025),vec2(7.1,3.7)))),gx=(sc-.14)/.72;float g=step(0.,gx)*step(gx,1.)*max(max(max(step(gy,.2)*step(.45,fract(hc*2.)),step(.8,gy)*step(.4,fract(hc*4.))),max(step(abs(gy-.5),.1)*step(.5,fract(hc*8.)),step(gx,.2)*step(.25,fract(hc*16.)))),max(step(.8,gx)*step(.5,fract(hc*32.)),step(abs(gx-.5),.1)*step(.55,fract(hc*64.))));if(g<.5&&(S(.12,.45,fwidth(gq))<.5||abs(gy-.5)>.12))discard;diffuseColor.rgb=vColor.rgb;}';
const R = [
  // 글자 줄 표식: 창·벽 무늬 계산에서 빼기
  ['float wFc=(1.-step(.45,abs(rN.y)))*(1.-max(rRf,rPl)),', 'float tG=step(vT45,-256.),wFc=(1.-step(.45,abs(rN.y)))*(1.-max(rRf,rPl))*(1.-tG),', 1],
  // 획 조합 글자(가까이) · 가는 줄(멀리, 예전 모습) — 벽 color_fragment 끝
  ['WSN*(.94+.12*wSn),wS);', 'WSN*(.94+.12*wSn),wS);' + G, 1],
  // 밤: 밝은 글자(아이보리)만 발광
  ['totalEmissiveRadiance*(1.-max(rRf,rPl)),uFacadeFill*vec3(.68,.75,.86));', 'totalEmissiveRadiance*(1.-max(rRf,rPl)),uFacadeFill*vec3(.68,.75,.86))+tG*vColor.rgb*step(.5,vColor.g)*uNight*1.3;', 1],
];
for (const [a, b, n] of R) {
  const c = s.split(a).length - 1;
  if (c !== n) { console.error(`a64: 대상 ${c}개(기대 ${n}): ${a.slice(0, 60)}`); process.exit(1); }
}
for (const [a, b] of R) s = s.split(a).join(b);
JSON.parse(s);
writeFileSync(P, s);
console.log('a64: streamer-shaders.json 적용', R.length, '건');
