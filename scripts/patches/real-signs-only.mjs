// [SIGN-R1] public/data/streamer-shaders.json(한 줄 JSON) 상가 띠 셰이더의 가짜 상호 글자(SH_N 48개 고정 이름) 끄기.
// 1층 상가 띠에는 이제 실제 상가정보 간판(src/signs.js, 공용 글리프 아틀라스)만 붙고, 데이터가 없는 띠는 업종 아이콘과 빈 판만 남습니다.
// 대상이 정확히 1개가 아니면 아무것도 쓰지 않고 실패(exit 1). 사용: node scripts/patches/real-signs-only.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/streamer-shaders.json', import.meta.url);
let s = readFileSync(P, 'utf8');
const A = 'float shGl(vec2 p,int code,float sw){\\n  if(code<=0)return 9.;', B = 'float shGl(vec2 p,int code,float sw){\\n  if(code<=0||code>0)return 9.;';
if (s.includes(B)) { console.log('real-signs-only: 이미 적용됨'); process.exit(0); }
const c = s.split(A).length - 1;
if (c !== 1) { console.error(`real-signs-only: 대상 ${c}개(기대 1)`); process.exit(1); }
s = s.split(A).join(B);
JSON.parse(s);
writeFileSync(P, s);
console.log('real-signs-only: streamer-shaders.json 적용 1 건');
