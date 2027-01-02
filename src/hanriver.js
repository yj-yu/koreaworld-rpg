// 한강 본류 실시간 물결 셰이더 + 서울 한강 교량 27개 실형상 3D (주간 3, 노을/야간 5 Draw Calls)
// 교량 야간 경관 라인 조명(1 call, 주간 숨김) + 수면 교량 조명 반사 띠,노을 윤슬 강화(셰이더, 0 call)
// [SENTINEL-10] public/data/han-river.json 지형 접합 프로파일 스윕, [Push8] 27개 교량 고유 공학 구조(주탑,아치,트러스,복층,분수,차선)
import * as THREE from './three-ns.js';
import { setHanBridgePacked, HAN_RIVER_URL } from './han-geo.js';

// 스파인,교량 27개 원천 좌표,지형 접합 packed 프로파일은 public/data/han-river.json (scripts/build-han-bridges.mjs 생성,
// 원천은 노드 전용 src/han-bridges-src.js), main.js가 매니페스트와 병렬로 받아 setHanRiverData()로 주입
export { HAN_RIVER_URL };
export let HAN_RIVER_SPINE = [];
// The terrain loader binds this once at dusk. Black until the map arrives.
export const tSeoulNight = { value: null };
export let HAN_BRIDGES = [];
let _hanWater = null, railSpans, hangang;
// 한강 물 팔레트(시간대마다 update가 바꿈). 호수, 지천 물 셰이더도 같은 색을 써서 한강과 지천 경계에서 색이 튀지 않게 한다.
export const HAN_PAL = [0x3a5f62, 0x52787a, 0xb3c8d2, 0xfff3db].map(x => new THREE.Color(x));
export const setHanWaterShader = s => { _hanWater = s; };
export function setHanRiverData(d) {
  HAN_RIVER_SPINE = d.spine;
  HAN_BRIDGES = d.bridges;
  railSpans = d.rail;
  hangang = d.hangang;
  setHanBridgePacked(d.packed,d.rail,d.bridges);
}
// Live view of the data above for the river builder (public/app-ext/han-river.js).
// How far (m) the river mesh runs on under the land at one spine station, left (0) or right (1) bank. The shader fades the last 15 m of 80.
// Behind the National Assembly (left bank, stations 17 and 18) dry ground lies lower than the river's one flat level and would flood.
export const shoreReach = (i, side) => !side && (i === 17 || i === 18) ? 0 : 80;
// Extra south bank between sections 29 and 30. The terrain sets the
// visible shore. Keep the river fade inland even at low graphics settings.
const SEORAE_REACH = [[765, 6683], [1020, 6688], [1170, 6604], [1365, 6404]];

// The extra reach belongs to the sheltered side channel. The swim
// system checks depth against the terrain and ignores walkers on decks.
export function inSeorae(x, z) {
  if (x < 742 || x > 1360 || z < 6310 || z > 6652 || z <= 6870 - .49 * x) return false;
  // The west end of the box lies fully inside the original mesh or
  // north of the first two points. Follow the tapered southeast shore.
  for (let i = 2; i < SEORAE_REACH.length; i++) {
    const [a, b] = SEORAE_REACH[i - 1], [c, d] = SEORAE_REACH[i];
    if (x <= c) return z <= b + (d - b) * (x - a) / (c - a);
  }
  return false;
}

export const H = { shoreReach, SEORAE_REACH, inSeorae, get HAN_BRIDGES() { return HAN_BRIDGES; }, get HAN_RIVER_SPINE() { return HAN_RIVER_SPINE; },
  get railSpans() { return railSpans; }, get hangang() { return hangang; }, get _hanWater() { return _hanWater; } };

// 반포 달빛무지개분수 가동: 3월 15일 ~ 10월 31일, 12:00, 19:30, 20:00, 20:30, 21:00부터 20분씩 (6 ~ 9월은 21:30 추가), 비나 눈이 오면 쉰다
//   (서울시 미래한강본부 "반포 달빛무지개분수 소개", 2026-12 확인). 바람 7 m/s 이상, 탁도 15 NTU 이상 중지는 반영하지 않았다 (단순화).
//   1 가동, 0 쉼, -1 철 안인데 게임 시각을 모름 (예전처럼 해 질 녘과 밤에 켠다)
export function fountainOn(now, hour, wet) {
  const k = new Date(now + 324e5), m = k.getUTCMonth() + 1, mn = hour * 60;
  if (wet || m < 3 || m > 10 || m === 3 && k.getUTCDate() < 15) return 0;
  if (!Number.isFinite(mn)) return -1;
  for (const t of [720, 1170, 1200, 1230, 1260, m > 5 && m < 10 ? 1290 : -99]) if (mn >= t && mn < t + 20) return 1;
  return 0;
}

export { deckHeightAt } from './han-geo.js';

// [JS-DIET 호환] main.js가 world-static.json의 교량 이름을 넘기지만, Push8 구현은 HAN_BRIDGES 이름을 직접 사용하므로 무시한다.
export function setHanBridgeNames() {}
