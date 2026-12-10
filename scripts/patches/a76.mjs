// [BLDG-A76] public/data/streamer-shaders.json(한 줄 JSON) 상가,사무실 위층 창 블라인드 적용 스크립트. 사용: node scripts/patches/a76.mjs (main bf93fd25 기준, A71,A73~A75와 독립)
// 결함: 상가 건물 2층 이상(학원,사무실) 창이 모두 같은 회색 반사 유리, 칸마다 내린 높이가 다른 블라인드,롤스크린이 없음(관악,강동,동작,동대문 눈높이 6m 4컷).
//   기존 bl(w2 > .64)은 유리 바탕만 어둡게 해 반사에 묻혀 안 보임.
// 고침(`estimated`): wall color_fragment 창 유리(wWm) 블록 끝에, 사무실 표식 창(wCl.w 1, windowUvOffset office: k 3,7,유리 건물)만 칸 해시로 60%에 블라인드:
//   위에서 내린 높이 칸마다 다름(창 높이의 14~70%), 흰 롤스크린,베이지,회색 세로 블라인드 3종(세로 블라인드는 날개 줄), 아래 끝 바(어둡게), 유리 반사가 비스듬할수록 덜 보임.
//   멀리선 줄 무늬를 fwidth로 흐림(무아레 방지). 주택 창(wCl.w 0)은 그대로.
// 각 대상이 정확히 기대 개수만큼 있어야 하고 아니면 아무것도 쓰지 않고 실패(exit 1).
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/streamer-shaders.json', import.meta.url);
let s = readFileSync(P, 'utf8');
if (s.includes('float wbH=')) { console.error('a76: 이미 적용됨'); process.exit(1); }
const C = 'if(wCl.w==1){float wbH=fract(w2*7.31+w1*3.7);if(wbH<.6){float wby=mix(.86,.42,wbH/.6),wbt=fract(w1*5.3),wsl=wbt>.66?fract(wFu.x*9.):fract(wFu.y*34.);'
  + 'vec3 wbc=(wbt<.33?vec3(.8,.79,.75):wbt<.66?vec3(.7,.64,.53):vec3(.58,.6,.62))*(1.-.14*step(.85,wsl)*(1.-S(.15,.5,fwidth(wbt>.66?wFu.x*9.:wFu.y*34.))))*(1.-.45*step(abs(wFu.y-wby),.014))*(1.-uNight*.5);'
  + 'diffuseColor.rgb=mix(diffuseColor.rgb,wbc,step(wby-.014,wFu.y)*.82*(1.-.6*wFr));}}';
const A = 'min(wFu.x,1.-wFu.x)));}else diffuseColor.rgb=wlC';
const c = s.split(A).length - 1;
if (c !== 1) { console.error(`a76: 대상 ${c}개(기대 1): ${A}`); process.exit(1); }
s = s.split(A).join('min(wFu.x,1.-wFu.x)));' + C + '}else diffuseColor.rgb=wlC');
JSON.parse(s);
writeFileSync(P, s);
console.log('a76: streamer-shaders.json 적용 1 건');
