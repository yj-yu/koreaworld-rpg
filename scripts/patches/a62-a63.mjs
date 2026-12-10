// [BLDG-A62,A63] public/data/streamer-shaders.json(한 줄 JSON) 셰이더,텍스처 문자열 수정 적용 스크립트 — 줄 패치 대신 문자열 replace(다른 루프가 같은 줄을 바꿔도 대상 문자열만 있으면 붙음).
// 각 대상이 정확히 기대 개수만큼 있어야 하고 아니면 아무것도 쓰지 않고 실패(exit 1). 사용: node scripts/patches/a62-a63.mjs (main a12a8fa0 기준)
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/streamer-shaders.json', import.meta.url);
let s = readFileSync(P, 'utf8');
const R = [
  // A62 nit①: t45Cell 정수 재조합(창 GLSL 3벌 — 유리 px,벽,상가 띠). src/streamer.js t45Uv의 replaceAll(float 재조합)은 같은 패치에서 뺌
  ['ivec4 t45Cell(vec2 uv) {\\n  ivec2 ij = ivec2(floor(uv));', 'ivec4 t45Cell(vec2 uv) {\\n  ivec2 ij = ivec2(floor(uv)) + ivec2(0, int(floor(vT45 / 512. + .5)) * 512);', 3],
  // A62 nit②: emissiveMap 없는 재질에서도 컴파일되게 vEmissiveMapUv 가드
  ['vMapUv.y-=vT45;vEmissiveMapUv.y-=vT45;\\n#ifdef USE_ROUGHNESSMAP', 'vMapUv.y-=vT45;\\n#ifdef USE_EMISSIVEMAP\\nvEmissiveMapUv.y-=vT45;\\n#endif\\n#ifdef USE_ROUGHNESSMAP', 1],
  // A62: 밤 간판 텍스처(tex.s1) — 띠 가운데 작은 상자 → 띠 전체 어둑한 아크릴 판
  ['["#000",0,0,256,256],["#d8d2c6",26,22,146,20]', '["#000",0,0,256,256],["#7a756c",4,8,248,52]', 1],
  // A62,A63: 간판 판 밤 발광 상한 .66 → 1.05(판 넓어지고 어두워진 만큼), 글자는 판의 3배
  ['shSig*mix(.08,.66,sG*sG)', 'shSig*mix(.08,1.05,sG*sG)*(1.+2.*shT)', 1],
  // A63: 가게 칸별 절차적 글자 줄
  ['float shOcc=1.,shG=0.,', 'float shT=0.,shOcc=1.,shG=0.,', 1],
  ['vec3 rawC=vec3(.2);', 'float h1=t45Sample(shCl.x,shCl.y,7),h2=t45Sample(shCl.x,shCl.y,9),sL=.3+.42*h2,sX=.07+(.86-sL)*(h1<.5?.08:h1),sq=(su.x-sX)/sL,sn=floor(3.+5.*h2),sc=fract(sq*sn),sv=(su.y-.75)/.234;float ci=floor(sq*sn),hc=t45Sample(shCl.x,shCl.y*16+int(ci),11),gx=(sc-.14)/.72,gy=(sv-.26)/.5;shT=step(0.,sq)*step(sq,1.)*step(0.,gy)*step(gy,1.)*mix(step(0.,gx)*step(gx,1.)*max(max(max(step(gy,.2)*step(.45,fract(hc*2.)),step(.8,gy)*step(.4,fract(hc*4.))),max(step(abs(gy-.5),.1)*step(.5,fract(hc*8.)),step(gx,.2)*step(.25,fract(hc*16.)))),max(step(.8,gx)*step(.5,fract(hc*32.)),step(abs(gx-.5),.1)*step(.55,fract(hc*64.)))),.3,S(.12,.45,fwidth(sq*sn)));vec3 rawC=vec3(.2);', 1],
  ['S(0.,.34,su.y));}', 'S(0.,.34,su.y));diffuseColor.rgb=mix(diffuseColor.rgb,dot(fc,vec3(.3,.59,.11))<.13?(h1>.78?vec3(.95,.8,.3):vec3(.9,.88,.84)):vec3(.05,.05,.06),shT*shF);}', 1],
];
for (const [a, , n] of R) {
  const c = s.split(a).length - 1;
  if (c !== n) { console.error(`a62-a63: 대상 ${c}개(기대 ${n}): ${a.slice(0, 60)}`); process.exit(1); }
}
for (const [a, b] of R) s = s.split(a).join(b);
JSON.parse(s);
writeFileSync(P, s);
console.log('a62-a63: streamer-shaders.json 적용', R.length, '건');
