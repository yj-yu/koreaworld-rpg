// [B7] 거리 소품 지연 청크 진입점 — 공용부(street-props.js)와 소품 모듈을 지연 청크 하나로 묶음
//   (청크를 따로 두면 청크마다 래퍼·import 비용이 붙음: 셋 따로 gzip 6.05KB → 하나 5.2KB)
// 새 소품(T64 등)은 여기에 export 한 줄 추가하고, main.js는 이 파일 하나만 import
export { createStreetPoles } from './street-poles.js';
export { createProjectingSigns } from './projecting-signs.js';
export { createWallUnits } from './wall-units.js';
export { createRooftopProps } from './rooftop-props.js'; // [BLDG-A5h] 옥상 화분·대야·평상
export { createCivicProps } from './civic-props.js'; // [BLDG-A5i] 교회 첨탑·현관 캐노피·국기 게양대
export { createAlleyPots } from './alley-pots.js';
export { createSidewalkBoards } from './sidewalk-boards.js';
export { createAptNumbers } from './apt-numbers.js';
