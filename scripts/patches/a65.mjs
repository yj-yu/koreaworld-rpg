// [BLDG-A65] public/data/streamer-shaders.json(한 줄 JSON) 상가 띠 글자 비율 수정 적용 스크립트. 사용: node scripts/patches/a65.mjs (main 4831bf68 기준)
// 결함: A63 글자 칸 폭 = 칸(bay) 폭 × 줄 비율 / 글자 수 — 칸 폭(워커 L / round(L / 4.5), 3~6.75m)과 무관하게 정해져 넓은 칸·적은 글자에선 글자가 가로 2배로 늘고 듬성듬성(f98c 낮 강북 컷 '- ㄴ ㅡ').
// 고침: 워커가 칸 폭(m) / 500을 상가 띠 법선 y에 실음(src/chunk-worker.js — 최대 0.0135, 기울기 0.8° 미만이라 조명 차이 무시). 셰이더는 vShN.y × 500으로 읽음(면마다 상수라 보간 오차 0).
//   화면 미분(fwidth(vShW.xz)/fwidth(u))으로 구하는 판은 좌표 크기(수천 m) 때문에 화소마다 2% 잡음 → 글자가 점 잡음으로 깨져 버림.
//   글자 간격을 띠 높이에 맞춰 0.17 × 4.2m(셰이더 v 1 = 4.2m, 워커 상가 띠 고정) = 0.71m로 고정하고 줄 길이 = 글자 수 × 간격(칸 86%를 넘으면 간격을 줄여 맞춤). 법선 y가 0(옛 데이터)이면 칸 폭 1m로 보아 줄이 칸 86%.
// 각 대상이 정확히 기대 개수만큼 있어야 하고 아니면 아무것도 쓰지 않고 실패(exit 1).
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/streamer-shaders.json', import.meta.url);
let s = readFileSync(P, 'utf8');
const R = [
  ['sL=.3+.42*h2,sX=.07+(.86-sL)*(h1<.5?.08:h1),sq=(su.x-sX)/sL,sn=floor(3.+5.*h2),',
    'sn=floor(3.+5.*h2),shB=clamp(vShN.y*500.,1.,40.),sL=max(sn*min(.714,.86*shB/sn)/shB,.05),sX=.07+(.86-sL)*(h1<.5?.08:h1),sq=(su.x-sX)/sL,', 1],
  // 획 6종이 각각 반반 확률이라 획 하나뿐인 글자('ㅡ'·'-')가 11% — 듬성듬성해 보임. 오른쪽 세로획이 없으면 왼쪽 세로획을 늘 넣어 글자마다 세로획 최소 1개(상가 띠 A63·2~4층 판 A64 같은 식 2벌)
  ['step(gx,.2)*step(.25,fract(hc*16.))', 'step(gx,.2)*max(step(.25,fract(hc*16.)),step(fract(hc*32.),.5))', 2],
];
for (const [a, , n] of R) {
  const c = s.split(a).length - 1;
  if (c !== n) { console.error(`a65: 대상 ${c}개(기대 ${n}): ${a.slice(0, 60)}`); process.exit(1); }
}
for (const [a, b] of R) s = s.split(a).join(b);
JSON.parse(s);
writeFileSync(P, s);
console.log('a65: streamer-shaders.json 적용', R.length, '건');
