// 거리 소품 지연 청크 진입점, 공용부(street-props.js)와 소품 모듈을 지연 청크 하나로 묶음
//   (청크를 따로 두면 청크마다 래퍼,import 비용이 붙음: 셋 따로 gzip 6.05KB → 하나 5.2KB)
// 새 소품은 아래 목록에 [__game 이름, 생성 함수] 한 줄 추가. main.js는 createAllStreetProps 하나만 부르고 반환 배열을 순서대로 update
//   순서 = update 순서 = 공용 프레임 예산 우선순위(전봇대 → 간판 → 실외기 → 옥상 → 첨탑 → 화분 → 입간판 → 동 번호, 이전 main.js와 같음)
import { createStreetPoles } from './street-poles.js'; //
import { createProjectingSigns } from './projecting-signs.js'; //
import { createWallUnits } from './wall-units.js'; //
import { createRooftopProps } from './rooftop-props.js'; // 옥상 화분,대야,평상
import { createRoofLife } from './roof-life.js'; // 일반 건물 옥상 살림(물탱크,계단실,난간,실외기 묶음,안테나,텃밭)
// 옥상 층 하나 = 화분 층 + 옥상 살림 층(목록 길이,__game 이름 그대로, update,busy,dispose는 둘 다, items,mesh는 화분 층, 살림 층은 .life)
const roofs = o => { const a = createRooftopProps(o), b = createRoofLife(o); return { mesh: a.mesh, life: b, get items() { return a.items; }, get busy() { return a.busy || b.busy; }, update(t, p) { a.update(t, p); b.update(t, p); }, dispose(e) { a.dispose(e); b.dispose(); } }; };
import { createCivicProps } from './civic-props.js'; // 교회 첨탑,현관 캐노피,국기 게양대
import { createAlleyPots } from './alley-pots.js'; //
import { createSidewalkBoards } from './sidewalk-boards.js'; //
import { createAptNumbers } from './apt-numbers.js'; //

const ALL = [['streetPoles', createStreetPoles], ['projSigns', createProjectingSigns], ['wallUnits', createWallUnits], ['rooftopProps', roofs],
  ['civicProps', createCivicProps], ['alleyPots', createAlleyPots], ['boards', createSidewalkBoards], ['aptNumbers', createAptNumbers]];
// o = { scene, manifest, heightAt, streamer, coll, isLowSpec } (모듈마다 필요한 것만 씀), game = window.__game(이름별 속성으로 붙임)
export const createAllStreetProps = (o, game) => ALL.map(([k, f]) => game[k] = f(o));
