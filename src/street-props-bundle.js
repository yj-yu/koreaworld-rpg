// [B7] 거리 소품 지연 청크 진입점 — 공용부(street-props.js)와 소품 모듈을 지연 청크 하나로 묶음
//   (청크를 따로 두면 청크마다 래퍼,import 비용이 붙음: 셋 따로 gzip 6.05KB → 하나 5.2KB)
// [BLDG-A5o] 새 소품은 아래 목록에 [__game 이름, 생성 함수] 한 줄 추가. main.js는 createAllStreetProps 하나만 부르고 반환 배열을 순서대로 update
//   순서 = update 순서 = 공용 프레임 예산 우선순위(전봇대 → 간판 → 실외기 → 옥상 → 첨탑 → 화분 → 입간판 → 동 번호, 이전 main.js와 같음)
import { createStreetPoles } from './street-poles.js'; // [T59]
import { createProjectingSigns } from './projecting-signs.js'; // [T63]
import { createWallUnits } from './wall-units.js'; // [T64,B8]
import { createRooftopProps } from './rooftop-props.js'; // [BLDG-A5h] 옥상 화분,대야,평상
import { createCivicProps } from './civic-props.js'; // [BLDG-A5i] 교회 첨탑,현관 캐노피,국기 게양대
import { createAlleyPots } from './alley-pots.js'; // [B9]
import { createSidewalkBoards } from './sidewalk-boards.js'; // [B11]
import { createAptNumbers } from './apt-numbers.js'; // [B13]

const ALL = [['streetPoles', createStreetPoles], ['projSigns', createProjectingSigns], ['wallUnits', createWallUnits], ['rooftopProps', createRooftopProps],
  ['civicProps', createCivicProps], ['alleyPots', createAlleyPots], ['boards', createSidewalkBoards], ['aptNumbers', createAptNumbers]];
// o = { scene, manifest, heightAt, streamer, coll, isLowSpec } (모듈마다 필요한 것만 씀), game = window.__game(이름별 속성으로 붙임)
export const createAllStreetProps = (o, game) => ALL.map(([k, f]) => game[k] = f(o));
