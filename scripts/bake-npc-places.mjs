#!/usr/bin/env node
// NPC 장소별 일상 데이터 -> public/data/npc/places.json (public/npc/npc-places.js가 읽음, 번들 밖)
//   st: 지하철역 307곳 (public/data/subway-stations.json, OSM, Wikidata)
//   sc: 초,중,고 학교 점 (data/places/overture-schools.json, Overture Maps places; scripts/fetch-overture-schools.py로 갱신)
//   vd: 노점, 가판 소품(InstancedMesh 이름)과 상인이 서는 로컬 오프셋 [이름, ox, oz, 방향 더하기(라디안)]
//   bn, sbR, sbAct: 벤치 소품과 좌판 오프셋 (공원 어르신 모임, 쉬는 시민 앉기)
//   cv, lu, mk, ch: 편의점, 식당 밀집 거리, 시장, 교회와 절 (Overture places, 생활 장면 자리)
//   k: 시간대, 배율 표 (run: 한강 러너, stopR: 버스 대기줄 반경, umb/dog: 우산, 강아지 색). 모두 추정 규칙이며 실측 유동인구가 아니다 (서울 생활인구 자료는 아직 못 받음).
import fs from 'node:fs';
const sub = JSON.parse(fs.readFileSync('public/data/subway-stations.json', 'utf8'));
const sch = JSON.parse(fs.readFileSync('data/places/overture-schools.json', 'utf8'));
const scn = JSON.parse(fs.readFileSync('data/places/overture-npc-scenes.json', 'utf8'));
const r5 = v => Math.round(v * 1e5) / 1e5;
const out = {
  schemaVersion: 'seoulsim.npc-places.v1',
  source: ['subway-stations.json (OpenStreetMap ODbL, Wikidata CC0)', sch.source, scn.source],
  estimated: true,
  st: sub.stations.map(s => [r5(s.lat), r5(s.lon)]),
  sc: sch.rows.map(([la, lo, l]) => [la, lo, l]),
  vd: [['market-stall-awning', 0, -0.75, 0], ['hanriver-ramen-kiosk', 0, -0.9, 0]],
  // 벤치 [이름, 좌판 로컬 오프셋 x, z]: 어르신 모임 자리이자 쉬는 시민이 앉는 자리 (sbR m 안, sbAct 활동일 때)
  bn: [["park-bench-lamp", -0.28, 0], ["park-bench-illustrative-front-stretcher-gussets-vc", 0, 0], ["seoul-park-seat-block-illustrative-tapered-supports", 0, 0]],
  sbR: 7, sbAct: ["park_leisure", "social_chat", "lunch_local", "cafe_break", "dog_walk", "home_rest", "errand_shop"],
  // 거리 공연 자리 [lat, lon, 공연자가 보는 방향(라디안, 0 = 북쪽 반대 +z), 이름]: 공연자 1명(손짓)과 앞쪽 반원에 관객
  bk: [[37.556404, 126.925819, 0.3, '홍대 걷고싶은거리', '37.55395']], // 레드로드 공연장 (red-road-plaza.js FLOOR), 끝 값은 자리를 옮기기 전부터 쓰던 id라 기억과 저장이 이어진다. 신촌 연세로는 평일 버스가 다니는 차도라 뺐다
  // 밤 번화가 [lat, lon, 이름]: 19시~새벽 2시 인파 배율 ntMul(주말 ntWe 배 더), 새로 나오는 사람 중 ntAr 비율은 청년 모습
  nt: [[37.5563, 126.9236, '홍대입구'], [37.5345, 126.9946, '이태원'], [37.4979, 127.0276, '강남역'], [37.5559, 126.9369, '신촌'], [37.5404, 127.0692, '건대입구']],
  // 생활 장면 자리 (data/places/overture-npc-scenes.json, scripts/fetch-overture-npc-scenes.py): 정수 [lat*1e5-3742000, lon*1e5-12676000] 평평한 배열, ch는 [.., .., 0 교회 1 절]
  cv: scn.cv, lu: scn.lu, mk: scn.mk, ch: scn.ch,
  // 12월 자선냄비 자리 [lat, lon, 이름]: 큰 역 앞 (추정 자리, 실제 배치표 아님). 가장 가까운 보도에 선다
  sa: [[37.5609, 126.9863, '명동역'], [37.5702, 126.983, '종각역'], [37.5547, 126.9707, '서울역'], [37.4979, 127.0276, '강남역'], [37.5552, 126.9369, '신촌역'], [37.5571, 126.9245, '홍대입구역'],
    [37.5133, 127.1001, '잠실역'], [37.5156, 126.9074, '영등포역'], [37.5088, 126.8912, '신도림역'], [37.6551, 127.0613, '노원역'], [37.5404, 127.0692, '건대입구역'], [37.4812, 126.9527, '서울대입구역']],
  // 낮 번화가 보행가 [lat, lon, 이름]: 11~21시 인파 배율 dyMul (주말 ntWe 배 더)
  dy: [[37.5636, 126.985, '명동'], [37.5740, 126.9850, '인사동'], [37.5592, 126.9773, '남대문시장'], [37.5669, 127.0090, '동대문'], [37.5210, 127.0230, '가로수길'], [37.5446, 127.0560, '성수']],
  k: {
    rush: [[7, 9.5], [17.5, 19.75]], stR: 380, stMul: 1.8, stAr: 0.45,
    school: [[[7.9, 8.75], [12.6, 15.2]], [[7.6, 8.4], [15.4, 17]], [[7.4, 8.1], [16, 17.5], [21.5, 22.3]]], scR: 260, scMul: 1.35, scAr: 0.6,
    park: [[6, 11], [14, 18]], parkAr: 0.45,
    vend: [9.5, 21.5], busk: [[18, 22.5]], buskWe: [[14, 22.5]], buskN: 8,
    night: [[19, 24], [0, 2]], ntR: 550, ntMul: 2, ntWe: 1.25, ntAr: 0.6,
    run: [[5.5, 8.5], [18.5, 22]], runP: 0.4, runR: 700, stopR: 150,
    pick: [12.6, 15.4], pickR: 220, umb: [0x1f2937, 0x111827, 0x1e3a8a, 0x7f1d1d, 0xf8fafc, 0x0f766e, 0xca8a04, 0x6b21a8, 0x334155, 0xbe185d],
    dog: [0xf5f5f4, 0x8b5a2b, 0xd6a35c, 0x1c1917, 0xe7d3b0, 0x57534e], circle: [9, 17.5], circleR: 85, vendR: 90,
    // 점심 줄과 식후 수다, 심야 편의점, 시장 흥정, 주말 교회(예배 뒤)와 절 시간대 (추정)
    lunch: [11.67, 13.25], luR: 170, late: [[22, 24], [0, 3.5]], cvR: 150, mkH: [9, 19.5], mkR: 200, chH: [[10.5, 13.5], [9, 16]], chR: 300, scGate: 40, sa: [10, 21], saR: 200, fb: [15, 18], fbWe: [9.5, 17], fbR: 260, day: [11, 21], dyR: 380, dyMul: 1.8, home: [[20, 24], [0, 1.5]], homeP: 0.35, dlv: [[11.5, 13.5], [17.5, 21.5], [22, 24]], dlR: 150, dlN: 14, dlMax: 4, dlC: [0x2ac1bc, 0xdc2626, 0x111827, 0xfacc15, 0x2563eb], mask: 0, cof: [[10, 11], [14.5, 16]], cfR: 180, cfA: 900, cfN: 3, cfMax: 3, grd: [6.5, 22], gdA: 700, gdN: 4, gdMax: 2,
  },
};
out.k.psol = {"note": "한여름 맑은 한낮 양산: 체감온도 31도 이상, 10~17시, 구름 적을 때 걷는 시민 몫(추정, 2025~2026 남성 양산 보도 경향만, 거리 집계 없음)", "p": 15, "t": 31, "h": [10, 17], "c": [1513239, 15987699, 3355443, 16447992, 13882323, 7829367]};
// Compact mesh in millimetres. Raised seams, a curved crown, bound hem,
// ferrule and a wider grip. All use the existing single instance batch.
const mesh = out.k.umbrellaMesh = { p:[], c:[], i:[] };
// Small weight shift over a full stride. Two rises, with the hand trailing
// the torso. Values in metres are an animation estimate.
out.k.umbrellaStride = Array.from({length:48}, (_,i) => {
  const t = i*Math.PI/24;
  return [r5(.012*Math.sin(t)), r5(.016*Math.sin(t*2-.45)), r5(.014*Math.cos(t-.25))];
});
function ring(n, profile) {
  const base = mesh.c.length;
  for (const [j,[r,y,shade,scallop=0]] of profile.entries()) {
    for (let k=0; k<n; k++) {
      const angle = 2*Math.PI*k/n, mid = k%2;
      const radius = r - (mid ? scallop : 0);
      mesh.p.push(Math.round(radius*Math.sin(angle)),y+(mid ? scallop : 0),Math.round(radius*Math.cos(angle)));
      mesh.c.push(shade - (mid && scallop ? 10 : 0));
      if (!j) continue;
      const a=base+j*n+k, b=base+j*n+(k+1)%n;
      mesh.i.push(a-n,a,b,b,b-n,a-n);
    }
  }
}
ring(16,[[10,0,100],[345,-61,95,6],[559,-207,89,19],[561,-220,48,19]]);
ring(6,[[5,23,45],[11,0,25],[9,-684,28],[18,-691,9],[18,-842,12],[9,-850,32]]);
fs.writeFileSync('public/data/npc/places.json', JSON.stringify(out) + '\n');
console.log('places.json', fs.statSync('public/data/npc/places.json').size, 'B; stations', out.st.length, 'schools', out.sc.length, 'cv', out.cv.length / 2, 'lu', out.lu.length / 2, 'mk', out.mk.length / 2, 'ch', out.ch.length / 3);
