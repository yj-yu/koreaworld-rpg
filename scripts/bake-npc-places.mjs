#!/usr/bin/env node
// NPC 장소별 일상 데이터 -> public/data/npc/places.json (public/npc/npc-places.js가 읽음, 번들 밖)
//   st: 지하철역 307곳 (public/data/subway-stations.json, OSM, Wikidata)
//   sc: 초,중,고 학교 점 (data/places/overture-schools.json, Overture Maps places; scripts/fetch-overture-schools.py로 갱신)
//   vd: 노점, 가판 소품(InstancedMesh 이름)과 상인이 서는 로컬 오프셋 [이름, ox, oz, 방향 더하기(라디안)]
//   bn, sbR, sbAct: 벤치 소품과 좌판 오프셋 (공원 어르신 모임, 쉬는 시민 앉기)
//   k: 시간대, 배율 표. 모두 추정 규칙이며 실측 유동인구가 아니다 (서울 생활인구 자료는 아직 못 받음).
import fs from 'node:fs';
const sub = JSON.parse(fs.readFileSync('public/data/subway-stations.json', 'utf8'));
const sch = JSON.parse(fs.readFileSync('data/places/overture-schools.json', 'utf8'));
const r5 = v => Math.round(v * 1e5) / 1e5;
const out = {
  schemaVersion: 'seoulsim.npc-places.v1',
  source: ['subway-stations.json (OpenStreetMap ODbL, Wikidata CC0)', sch.source],
  estimated: true,
  st: sub.stations.map(s => [r5(s.lat), r5(s.lon)]),
  sc: sch.rows.map(([la, lo, l]) => [la, lo, l]),
  vd: [['market-stall-awning', 0, -0.75, 0], ['hanriver-ramen-kiosk', 0, -0.9, 0]],
  // 벤치 [이름, 좌판 로컬 오프셋 x, z]: 어르신 모임 자리이자 쉬는 시민이 앉는 자리 (sbR m 안, sbAct 활동일 때)
  bn: [["park-bench-lamp", -0.28, 0], ["park-bench-illustrative-front-stretcher-gussets-vc", 0, 0], ["seoul-park-seat-block-illustrative-tapered-supports", 0, 0]],
  sbR: 7, sbAct: ["park_leisure", "social_chat", "lunch_local", "cafe_break", "dog_walk", "home_rest", "errand_shop"],
  k: {
    rush: [[7, 9.5], [17.5, 19.75]], stR: 380, stMul: 1.8, stAr: 0.45,
    school: [[[7.9, 8.75], [12.6, 15.2]], [[7.6, 8.4], [15.4, 17]], [[7.4, 8.1], [16, 17.5], [21.5, 22.3]]], scR: 260, scMul: 1.35, scAr: 0.6,
    park: [[6, 11], [14, 18]], parkAr: 0.45,
    vend: [9.5, 21.5], circle: [9, 17.5], circleR: 85, vendR: 90,
  },
};
fs.writeFileSync('public/data/npc/places.json', JSON.stringify(out) + '\n');
console.log('places.json', fs.statSync('public/data/npc/places.json').size, 'B; stations', out.st.length, 'schools', out.sc.length);
