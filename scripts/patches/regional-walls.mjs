// public/data/streamer-shaders.json(한 줄 JSON) 벽 셰이더 지방 외벽 적용 스크립트. 사용: node scripts/patches/regional-walls.mjs
// 결함(bldg-d 지방 조사, 2026-12-11): 서울 밖 건물도 서울과 같은 워커 외벽(용도 k 팔레트)이라
//   부산 산동네(감천,흰여울 등) 다세대가 서울 다세대처럼 벽돌색, 지방 구도심 상가가 서울 상가처럼 회청색 판넬,유리 무늬.
// 고침(추정 규칙, 외벽 재질,색 데이터 없음): 벽 color_fragment에서 바탕색 bC(정점 색 = 워커 건물 외벽색)를 무늬(wA) 고르기 전에 바꿈.
//   건물 판정값은 셰이더에 이미 있는 것만: 세계 위치 vR01W, 건물 씨앗 wCl.x(night-windows windowBuildingSeed, 건물마다 0~31),
//   벽 정점의 지면 위 높이 vR01D(surfaceDetail) → 건물 발치 고도 = vR01W.y − vR01D. 덮어쓴 외벽(building-colors, wOv)은 그대로.
//   서울 판정 = 상자 x −19300~18800, z −14900~16300(서울 25구 위경도 범위 37.42~37.70N, 126.76~127.19E를 세계 좌표로), 그 안은 바뀌지 않음.
//   구역 판정은 100m 칸 floor(vR01W.xz/100.)(local-anchor-textures 정밀도 규칙: 절대 x/z는 거친 칸,구역 조회만)
//   1) 산동네 색 벽: 부산 상자(34.98~35.40N, 128.83~129.32E) 안, 벽돌색 바탕(rb ≥ .125 = 다세대 팔레트 9색 중 7, 학교,종교 일부),
//      발치 고도 > 18 + 씨앗 해시 × 20m(산비탈), 씨앗 해시 70% → 파스텔 8색(하늘,민트,노랑,분홍,주황,연보라,청록,미색) 칠한 미장 벽(무늬 1).
//   2) 벽돌 상가: 서울 밖 어디든, 회청색 바탕(rb < −.075 = 상가 팔레트 회청 2색, 산업 회청 1색. 워커 색 기울기 지터 ±.02 포함해
//      공동주택 최저 −.067, 공공 −.073이라 겹치지 않는 경계. 베이지,회색 상가는 공동주택,기타와 색 범위가 겹쳐 대상 아님),
//      씨앗 해시 60% → 다세대 벽돌 팔레트 4색 중 하나(무늬 4 = 기존 벽돌 질감,창). 셰이더엔 층수가 없어 높이 무관(고층 유리 재질 glassB는 다른 재질이라 대상 아님).
//   창 없는 면(옆벽, 창 격자 없음)은 같은 판정으로 색만 바꾸고, 산동네 색 벽은 벽돌 질감을 건너뜀.
//   밤 창: 발광은 벽 무늬의 창 가림(wWm, 무늬 1,4에 창 있음)과 기존 r11Lit을 그대로 써서 그대로 켜짐.
// 대상 문자열이 정확히 1개가 아니면 아무것도 쓰지 않고 실패(exit 1). 이미 적용됐으면 실패.
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/streamer-shaders.json', import.meta.url);
let s = readFileSync(P, 'utf8');
if (s.includes('vec3 r12Rg(')) { console.error('regional-walls: 이미 적용됨'); process.exit(1); }
// 판정 함수: 바꿀 색과 무늬 a(0 그대로, 1 칠한 벽, 4 벽돌)
const FN = 'vec3 r12Rg(vec3 c,int sd,float by,out int a){a=0;vec2 p=floor(vR01W.xz/100.);if(p.x>-194.&&p.x<188.&&p.y>-150.&&p.y<163.)return c;'
  + 'float rb=(c.r-c.b)/max(c.r+c.g+c.b,1e-4);if(rb<.125&&rb>=-.075)return c;float h=t45Sample(sd,-29,-31),g=t45Sample(sd,-37,-41);int i=int(g*8.);'
  + 'if(rb>=.125){if(p.x>1633.&&p.x<2067.&&p.y>2403.&&p.y<2870.&&h<.7&&by>18.+t45Sample(sd,-43,-47)*20.){a=1;'
  + 'return i==0?vec3(.212,.451,.665):i==1?vec3(.275,.651,.468):i==2?vec3(.888,.637,.147):i==3?vec3(.888,.381,.451):i==4?vec3(.871,.366,.111):i==5?vec3(.485,.381,.693):i==6?vec3(.117,.533,.552):vec3(.879,.838,.686);}}'
  + 'else if(rb<-.075&&h<.6){a=4;i=i&3;return i==0?vec3(.4,.133,.076):i==1?vec3(.279,.071,.043):i==2?vec3(.349,.133,.087):vec3(.428,.218,.119);}return c;}';
// Keep the HD declaration next to the brick function when replaying the patch.
const hd = 'float hdBrick(vec2 m,vec2 dx,vec2 dy);';
const brick = (s.includes(hd) ? hd : '') + 'vec3 r02Brk(vec3 c,vec2 m,vec2 dx,vec2 dy){';
const EDITS = [
  // 공용부: 기존 벽돌 함수 앞에(t45Sample, vR01W 선언 뒤)
  [brick, FN + brick, 'before'],
  // 창 격자 면: 무늬를 고른 직후 바탕색,무늬 교체
  ['rb<.088?1:rb<.125?2:4);', 'rb<.088?1:rb<.125?2:4);if(wOv<.5){int rA;vec3 rC=r12Rg(bC,wCl.x,vR01W.y-vR01D,rA);if(rA>0){bC=rC;wA=rA;}}', 'after'],
  // 창 없는 면: 색 비율만 바꾸고, 칠한 벽은 벽돌 질감 조건(pC 붉은 정도)을 중립 회색으로 피함
  ['vec3 pC=vColor.rgb;if(uR01Fac>.5&&(pC.r-pC.b)', 'vec3 pC=vColor.rgb;if(vR01D<5000.){int rA;vec3 rC=r12Rg(pC,wCl.x,vR01W.y-vR01D,rA);if(rA>0){diffuseColor.rgb*=rC/max(pC,vec3(.02));pC=rA==1?vec3(.5):rC;}}if(uR01Fac>.5&&(pC.r-pC.b)', 'after'],
];
for (const [a] of EDITS) {
  const c = s.split(a).length - 1;
  if (c !== 1) { console.error(`regional-walls: 대상 ${c}개(기대 1): ${a}`); process.exit(1); }
}
for (const [a, b] of EDITS) s = s.split(a).join(b);
JSON.parse(s);
writeFileSync(P, s);
console.log(`regional-walls: streamer-shaders.json 적용 ${EDITS.length} 건`);
