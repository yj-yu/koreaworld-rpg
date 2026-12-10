// [BLDG-A75] public/data/streamer-shaders.json(한 줄 JSON) 밤 가게 유리 발광에 안쪽 명암 적용 스크립트. 사용: node scripts/patches/a75.mjs (main a21ae23a 기준, A71,A73,A74와 독립)
// 결함: 밤에 불 켜진 가게 유리가 안쪽 무늬 없이 균일한 베이지 라이트박스(A73 밤 컷, 강서,금천), 발광 sGlC가 진열(A66 pm)을 모름.
// 고침(`estimated`): 전역 shP(기본 1)를 두고 color_fragment에서 천장 쪽 밝고 바닥 쪽 어두운 세로 명암(0.6~1.15) × 진열품 실루엣(pm, 최대 −45%) × 시트지 띠(shFm −50%)를 담아
//   emissivemap의 유리 발광 sGlC에 곱함. 간판 발광 sSigC,낮 모습은 그대로(낮엔 sG 0이라 sGlC 0).
// 각 대상이 정확히 기대 개수만큼 있어야 하고 아니면 아무것도 쓰지 않고 실패(exit 1).
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/streamer-shaders.json', import.meta.url);
let s = readFileSync(P, 'utf8');
if (s.includes('shP=(.6+')) { console.error('a75: 이미 적용됨'); process.exit(1); }
const R = [
  ['float shT=0.,', 'float shP=1.,shT=0.,'],
  [',shFm=step(.72,h4)*step(.11,su.y)*step(su.y,.3);', ',shFm=step(.72,h4)*step(.11,su.y)*step(su.y,.3);shP=(.6+.55*S(.05,.75,su.y))*(1.-.45*pm*(.5+.5*hp))*(1.-.5*shFm);'],
  ['*sG*shOcc;totalEmissiveRadiance=', '*sG*shOcc*shP;totalEmissiveRadiance='],
];
for (const [a] of R) { const c = s.split(a).length - 1; if (c !== 1) { console.error(`a75: 대상 ${c}개(기대 1): ${a}`); process.exit(1); } }
for (const [a, b] of R) s = s.split(a).join(b);
JSON.parse(s);
writeFileSync(P, s);
console.log(`a75: streamer-shaders.json 적용 ${R.length} 건`);
