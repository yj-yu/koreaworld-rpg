// 버스정류장 쉘터 셰이더(public/data/traffic-meta.json shelterFrag)의 가짜 글자,숫자 무늬를 지운다.
//   이름판(kind 4): 해시로 그리던 가짜 한글,영문 이름 줄과 오른쪽 번호 칸 숫자 → 비움(남색 판, 버스 아이콘은 그대로)
//   BIS(kind 3): 머리줄 가짜 이름,시계, 노선 칩 가짜 숫자, 행선지 가짜 글자, 오른쪽 도착 표시 → 비움(어두운 화면과 줄 구분선만)
//   실제 글자는 public/props-ext/bus-boards.js가 OSM 정류장 이름,번호(ref),노선(route_ref)으로 그린다.
// 사용: node scripts/patches/bus-shelter-real-text.mjs (여러 번 돌려도 같음)
import fs from 'node:fs';
const P = 'public/data/traffic-meta.json', J = JSON.parse(fs.readFileSync(P, 'utf8'));
let f = J.shelterFrag[4];
const cut = (a, b) => { const i = f.indexOf(a); if (i < 0) return 0; const j = f.indexOf(b, i); if (j < 0) throw new Error('끝 못 찾음: ' + b); f = f.slice(0, i) + f.slice(j); return 1; };
let n = 0;
// kind 3 머리줄: hl,tm 무늬 제거(파란 그라데이션만)
n += cut('float hl=pxBox(u,vec2(.04,.82)', '}else if(u.y>.03&&u.y<.75)');
// kind 3 줄 안: 칩,숫자,행선지,도착 표시 제거(구분선 c=mix(...step(.91,rf)) 뒤부터 줄 블록 끝까지)
n += cut('if(rf>.10&&rf<.86){vec3 bc=', '}float led=');
// kind 4: 가짜 이름(kr,en)과 오른쪽 번호 칸 숫자
n += cut('else if(u.x>.16&&u.x<.79){vec2 fg=', 'diffuseColor.rgb=c;}if(isKind(5.)');
J.shelterFrag[4] = f;
fs.writeFileSync(P, JSON.stringify(J));
console.log('[bus-shelter-real-text] 지운 블록', n);
