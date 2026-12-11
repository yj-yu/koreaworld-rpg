// [BLDG-A] 지방 시내버스 도시별 띠 도색과 고속,시외 코치 투톤(public/data/traffic-meta.json veh 셰이더 + busLivery 표).
//   모두 일반 색띠(상표,글자,운수사 표시 없음), 실제 도색이 아닌 추정 색이다.
//   버스 칸 instanceColor에 [몸 색, 띠 색, 무늬]를 담는다: 채널마다 2 + 몸(0~255) + 띠(0~255)/256, 파랑 채널 정수부에 무늬 x 256(1보다 크면 도색 칸).
//   꼭짓점 셰이더(veh[1])가 풀어 vC.rgb = 몸 색, vB = (띠 색, 무늬)로 두고 칠하는 면(k 0)은 원래 꼭짓점 색으로 넘긴다. 조각 셰이더(veh[3])가 차 좌표 높이 y,
//   길이 z로 띠인지 정해 몸 색이나 띠 색을 곱한다. 바퀴 정점(wM, 790c91dc8 휠 고침: 모델 원래 색)은 vLv = 0이라 칠하지 않는다. 서울 버스(파랑,초록,빨강)와 다른 차는 0~1 색 그대로라 화면이 같다. 새 버퍼,그리기 없음.
//   무늬: 1 치마(y < 0.75)와 창 밑 줄(1.45~1.55), 2 허리띠(0.95~1.29), 3 앞으로 올라가는 사선, 4 지붕(y > 2.75)과 치마(y < 0.7), 5 코치 투톤(y < 1.1 아래 색, 1.1~1.2 회색 줄).
// 사용: node scripts/patches/bus-livery.mjs (여러 번 돌려도 같음)
import fs from 'node:fs';
const P = 'public/data/traffic-meta.json', J = JSON.parse(fs.readFileSync(P, 'utf8')), V = J.veh;
const add = (i, at, s) => { if (V[i].includes(s)) return 0; if (at !== null && !V[i].endsWith(at)) throw new Error(`veh[${i}] 끝이 바뀜: ${at}`); V[i] += s; return 1; };
let n = 0;
n += add(0, null, 'flat varying vec4 vB;varying float vLv;');
n += add(1, 'if(k>.5)vColor.xyz=k==5.?vec3(.01):c;if(wM>.5)vColor.xyz=c;', '\nvB=vec4(0);vLv=1.-wM;\n#ifdef USE_INSTANCING_COLOR\nif(instanceColor.r>1.5){vec3 x=instanceColor-2.;float P=floor(x.b/256.);x.b-=P*256.;vC.rgb=floor(x)/255.;vB=vec4(fract(x)*256./255.,P);if(k<.5)vColor.xyz=c;}\n#endif');
n += add(2, null, 'flat varying vec4 vB;varying float vLv;');
n += add(3, '#endif', '\nif(vB.a>.5&&k<.5&&vLv>.5){float y=p.y,P=vB.a;bool s=P<1.5?y<.75||abs(y-1.5)<.05:P<2.5?abs(y-1.12)<.17:P<3.5?y<min(.45+.11*(p.z+4.9),1.6):P<4.5?y>2.75||y<.7:y<1.1;vec3 t=s?vB.rgb:vC.rgb;if(P>4.5&&abs(y-1.15)<.05)t=vec3(.55);diffuseColor.rgb*=t;}');
// [몸, 띠, 무늬] (16진 sRGB). 광역,특별자치시는 도시마다 하나, 도(道)는 시군 이름 해시로 generic 중 하나
J.busLivery = {
  metro: {
    '부산': [0xf2f2ee, 0x1e63b8, 1], '대구': [0xe9e4d8, 0xc8102e, 3], '인천': [0x2a8fd0, 0xf4f4f0, 2], '광주': [0xf4f4f0, 0x13a05a, 4],
    '대전': [0xf0f0ec, 0x7b3fb0, 3], '울산': [0x0f8a8a, 0xf2b600, 1], '세종': [0xf5f5f2, 0x00a0b0, 2],
  },
  generic: [[0xf2f2ee, 0x2f6fd0, 2], [0x23944f, 0xf3c300, 1], [0xf2f2ee, 0xd9532c, 3], [0x6b4fc2, 0xf2f2ee, 4], [0xf2f2ee, 0x0f8a8a, 1], [0xe9e4d8, 0xbf3a5a, 2]],
  coach: [[0xf3f3f0, 0x1f3550], [0xf3f3f0, 0x5d636b], [0xe8e8e4, 0x7a1f2a], [0xf3f3f0, 0x1d5a3a]],
};
fs.writeFileSync(P, JSON.stringify(J));
console.log('[bus-livery] shader parts added', n, '; liveries', Object.keys(J.busLivery.metro).length, 'metro,', J.busLivery.generic.length, 'generic,', J.busLivery.coach.length, 'coach');
