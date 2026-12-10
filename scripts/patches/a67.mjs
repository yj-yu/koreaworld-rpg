// [BLDG-A67] public/data/streamer-shaders.json(한 줄 JSON) 상가 띠 간판 색 칸별 적용 스크립트. 사용: node scripts/patches/a67.mjs (main f09731e4 기준, A65·A66과 독립)
// 결함: 1층 간판 띠 색이 면 전체 한 색(워커 정점 색 + 4m 격자 어두운 팔레트) → 긴 상가 면이 한 간판처럼 이어짐(f98c 낮 금천·강서 컷).
// 고침(가게 칸 t45Cell 해시 h5 — 실제 상호·색 아님, `estimated`): 60% 칸은 간판 색을 칸마다 6종(흰·노랑·빨강·파랑·초록·검정, 밝기 ±15%)으로 바꾸고 밤 발광색(shSig)도 따라감,
//   40%는 면 색 그대로(체인점·한 가게가 여러 칸). 칸 경계 양끝 1.2%는 어둡게(간판 사이 이음). 글자색은 A63 규칙(판 밝기)대로 자동.
// 각 대상이 정확히 기대 개수만큼 있어야 하고 아니면 아무것도 쓰지 않고 실패(exit 1).
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/streamer-shaders.json', import.meta.url);
let s = readFileSync(P, 'utf8');
const C = 'float h5=t45Sample(shCl.x,shCl.y,19);if(h5<.6){vec3 bc=h5<.1?vec3(.62,.61,.58):h5<.2?vec3(.62,.46,.06):h5<.3?vec3(.4,.04,.035):h5<.4?vec3(.03,.11,.32):h5<.5?vec3(.025,.2,.09):vec3(.035,.035,.04);fc=bc*(.85+.3*fract(h5*17.));shSig=mix(shSig,bc/max(max(bc.r,bc.g),max(bc.b,.04)),.75);}fc*=1.-.7*step(.988,abs(su.x*2.-1.));';
const R = [
  [';float shFr=', ';' + C + 'float shFr=', 1],
];
// 대상 문자열이 바꾼 결과 안에도 남으므로 이미 적용된 JSON이면 실패(두 번 적용 — h5 중복 선언 방지)
if (s.includes('float h5=t45Sample(')) { console.error('a67: 이미 적용됨'); process.exit(1); }
for (const [a, , n] of R) {
  const c = s.split(a).length - 1;
  if (c !== n) { console.error(`a67: 대상 ${c}개(기대 ${n}): ${a.slice(0, 60)}`); process.exit(1); }
}
for (const [a, b] of R) s = s.split(a).join(b);
JSON.parse(s);
writeFileSync(P, s);
console.log('a67: streamer-shaders.json 적용', R.length, '건');
