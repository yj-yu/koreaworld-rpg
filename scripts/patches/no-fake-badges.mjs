// [SIGN-R2] public/data/streamer-shaders.json 상가 띠 셰이더의 업종 배지(십자, 고리, 마름모 등)를 끔.
// 배지는 띠 칸마다 해시로 고른 추정 아이콘이라, 약국이 아닌 가게에 초록 십자가 뜨는 식으로 실제와 어긋났습니다.
// 실제 상호 간판(src/signs.js)은 업종(약국, 병원)을 실제 상가정보로 그리므로 그대로입니다. 데이터 없는 띠는 빈 판만 남습니다.
// 대상이 정확히 1개가 아니면 아무것도 쓰지 않고 실패(exit 1). 사용: node scripts/patches/no-fake-badges.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/streamer-shaders.json', import.meta.url);
let s = readFileSync(P, 'utf8');
const A = 'float shBg(vec2 p,float h,float sw){\\n', B = 'float shBg(vec2 p,float h,float sw){return 9.;\\n';
if (s.includes(B)) { console.log('no-fake-badges: 이미 적용됨'); process.exit(0); }
const c = s.split(A).length - 1;
if (c !== 1) { console.error(`no-fake-badges: 대상 ${c}개(기대 1)`); process.exit(1); }
s = s.split(A).join(B);
JSON.parse(s);
writeFileSync(P, s);
console.log('no-fake-badges: streamer-shaders.json 적용 1 건');
