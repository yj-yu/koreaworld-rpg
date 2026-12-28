// What a player can do in the game and where: the list the help tab of the menu shows first (ui/menu.js fetches this file when help is opened).
// Rows are [what, where and when, places]. places (optional) are what a press on the row jumps to: [label, place id of visit/places.js], [label,
// latitude, longitude], or [label, '?'] for a kind of shop with no single place, which opens the search for the label (the nearest come first). A row with
// one place needs no label. Trailheads are the first points of public/data/nature/mountain-courses.json, ski
// resorts the bases of public/data/ski/, Magic Island its street door (rides/magic-island.js).
// A new activity adds its row here in the same change, and both texts get their English in public/i18n/en.json.
// Places are those of the modules that hold the activity (visit/places.js, visit/east/list.js, visit/west/list.js, skywalks/places.js, rides/index.js, sights/,
// interact/rooms/, jobs/, data/ski/); an activity that is open only in a season or at certain hours says so.
import { REGIONS } from '../visit/reserve/regions/index.js';
export const THINGS = [
  ['할 수 있는 일: 놀이와 운동', [
    ['딩기 요트', '부산 수영만 요트경기장. 낮에 바람이 맞을 때 폰툰 앞 안내판에서 1인승 요트를 빌려 직접 돛과 키를 잡고 그날 바람으로 바다를 달려요.', [['', 'sail']]],
    ['승마', '제주 가시리 조랑말체험공원. 낮에 안내판에서 표를 사고 제주마에 올라 직접 고삐를 잡고 평보, 속보, 구보로 목장을 달려요.', [['', 'horse']]],
    ['집라인', '정선 병방치 아리힐스 짚와이어. 낮에 스카이워크 옆 출발 탑 안내판에서 타고, 절벽에서 동강생태공원까지 줄을 타고 내려가요.', [['', 'zip']]],
    ['서핑', '양양 죽도해변. 낮에 보드와 슈트를 빌려 바다로 저어 나가, 파도가 올 때 물가 쪽으로 저어 잡고 일어서서 타요.', [['', 37.9754, 128.7596]]],
    ['서핑 해변', '고성 송지호, 양양 기사문, 동해 망상, 포항 용한리와 월포, 고흥 남열. 보드와 슈트를 하루 빌려, 파도가 오르내리는 바다에서 줄지어 기다리는 서퍼들과 함께 타요.', [['기사문', 38.0104, 128.72966], ['용한리', 36.11258, 129.42751]]],
    ['스카이다이빙', '충주 앙성 스카이다이브코리아. 낮에 안내판에서 텐덤 강하를 신청하고 비행기로 올라가 뛰어내린 뒤 낙하산으로 내려와요.', [['', 'dive']]],
    ['패러글라이딩', '단양 양방산 활공장, 보령 옥마산 활공장. 낮에 안내판에서 2인승 체험 비행을 신청하고 정상에서 떠서 아래 착륙장에 내려요.', [['단양 양방산', 'para'], ['보령 옥마산', 'para-okmasan']]],
    ['스키, 스노보드', '용평, 휘닉스 평창, 비발디파크, 하이원, 무주 덕유산, 곤지암, 지산, 오크밸리, 엘리시안 강촌, 에덴밸리, 알펜시아, 웰리힐리파크. 겨울에 안내판에서 리프트권을 사고 장비를 빌려요.', [['용평', 37.6442, 128.6805], ['휘닉스 평창', 37.58361, 128.32492], ['비발디파크', 37.64406, 127.68214], ['하이원', 37.20406, 128.83898], ['무주 덕유산', 35.88838, 127.74516], ['곤지암', 37.33742, 127.29163], ['지산', 37.21711, 127.34407], ['오크밸리', 37.40656, 127.80936], ['엘리시안 강촌', 37.82024, 127.5893], ['에덴밸리', 35.42828, 128.98438], ['알펜시아', 37.65618, 128.67315], ['웰리힐리파크', 37.49004, 128.24918]]],
    ['눈썰매, 눈 조각', '태백산 눈축제장, 겨울', [['', 'snowfest']]],
    ['얼음낚시', '화천, 1월', [['', 'icefish']]],
    ['등산', '설악산, 한라산, 지리산, 덕유산, 소백산, 오대산, 태백산, 월출산의 등산로를 따라 정상까지 걸어요.', [['설악산', 38.17205, 128.49043], ['한라산', 33.38479, 126.62006], ['지리산', 35.30395, 127.74926], ['덕유산', 35.89528, 127.77605], ['소백산', 36.9598, 128.42763], ['오대산', 37.78749, 128.56694], ['태백산', 37.12027, 128.90795], ['월출산', 34.77687, 126.72156]]],
    ['수영', '한강, 호수, 바다에 들어가면 헤엄쳐요.', [['여의도 한강공원', 37.5283, 126.9330]]],
    ['놀이기구', '잠실 매직아일랜드, 용인 에버랜드, 과천 서울랜드, 경주월드', [['잠실 매직아일랜드', 37.51029, 127.09833], ['에버랜드', 37.2918, 127.2021], ['서울랜드', 37.4344, 127.0196], ['경주월드', 35.8371, 129.2818]]],
    ['오리배, 돗자리 소풍', '한강공원', [['여의도 한강공원', 37.5283, 126.9330]]],
    ['노래방, 헬스장, PC방', '거리의 해당 가게 앞에서 상호작용으로 들어가요.', [['노래방', '?'], ['헬스장', '?'], ['PC방', '?']]],
    ['볼링', '거리의 볼링장에서 한 게임을 사면 열 프레임을 쳐요.', [['볼링장', '?']]],
    ['자동차 경주', '서울 도로, 메뉴의 이동과 여행'],
    ['주변 활동', '공원이나 광장에서 주변 활동을 열어요.'],
  ]],
  ['할 수 있는 일: 구경과 체험', [
    ['예비군 훈련 체험', '서초와 전국의 과학화예비군훈련장. 접수한 뒤 영상모의사격, 실내사격, 드론, 심폐소생술을 해 보고, 레이저 장비를 쓰는 시가지 전술훈련에 같은 채널 플레이어와 함께 참여해요.', [['서초', 'reserve-seocho'], ...REGIONS.map(p => [p.label, 'reserve-' + p.id])]],
    ['한복 빌려 입기', '경복궁, 북촌, 인사동 둘레의 한복집', [['', 'hanbok']]],
    ['궁궐 입장권과 도장, 수문장 교대', '서울의 궁궐과 종묘, 광화문', [['광화문', 'guards']]],
    ['시장 먹거리', '광장시장, 통인시장', [['광장시장', 'gwangjang'], ['통인시장', 'seochon']]],
    ['오일장 장보기, 흥정', '전국 읍내와 면 소재지. 날짜 끝자리가 맞는 날 아침부터 오후까지 노점에서 물건을 사고 흥정해요.'],
    ['골목 구경', '북촌, 인사동, 익선동, 서촌, 남산골 한옥마을', [['북촌', 'bukchon'], ['인사동', 'insadong'], ['익선동', 'ikseon'], ['서촌', 'seochon'], ['남산골 한옥마을', 'namsangol']]],
    ['성곽 돌기, 이엉 잇기, 그네', '고창읍성, 낙안읍성, 남원 광한루원', [['고창읍성', 'gochang'], ['낙안읍성', 'nagan'], ['남원 광한루원', 'gwanghallu']]],
    ['철길마을, 수문병 교대, 역고드름', '군산 경암동, 공주 공산성, 마이산 탑사', [['군산 경암동', 'gyeongam'], ['공주 공산성', 'gongsan'], ['마이산 탑사', 'tapsa']]],
    ['갯배, 모래시계, 해맞이, 큰 우체통', '속초, 정동진, 포항 호미곶, 울산 간절곶', [['속초', 'gaetbae'], ['정동진', 'hourglass'], ['포항 호미곶', 'homigot'], ['울산 간절곶', 'ganjeolgot']]],
    ['탈놀이, 유등, 단오제, 드론 쇼', '안동 하회마을과 월영교, 진주 남강, 강릉, 부산 광안리(토요일)', [['안동 하회마을', 'hahoe'], ['안동 월영교', 'moonbridge'], ['진주 남강', 'jinju'], ['강릉', 'danoje'], ['부산 광안리', 'drones']]],
    ['출렁다리 건너기', '여주 남한강, 영천 보현산댐, 원주 소금산, 강진 가우도, 진천 초평호 등 전국 34곳. 여는 시간과 쉬는 날이 있고, 바람이 세거나 눈이 오면 막아요.', [['여주 남한강', 37.29709, 127.65383], ['영천 보현산댐', 36.13527, 128.94412], ['원주 소금산', 37.36557, 127.82126], ['강진 가우도', 34.5325, 126.7798], ['진천 초평호', 36.82718, 127.49754]]],
    ['로켓 발사와 우주 비행', '고흥 나로우주센터', [['', 34.4319, 127.5347]]],
    ['사진 찍기', '어디서나, 메뉴의 꾸미기와 함께하기'],
  ]],
  ['할 수 있는 일: 생활과 일', [
    ['가게 이용', '편의점, 빵집, 서점, 옷가게, 꽃집, 미용실, 빨래방, 약국, 병원, 은행, 사진관'],
    ['내 집 계약과 꾸미기', '스마트폰의 생활'],
    ['알바와 직업', '택시, 배달, 버스와 지하철 운전, 경찰, 구조, 의사, 견인, 낚시, 조종사. 스마트폰의 생활에서 골라요.'],
    ['대중교통 타기', '지하철, 버스, 택시, 따릉이, 기차, 여객선, 국내선 비행기'],
    ['운전, 스카이 슈트 비행', '어디서나, 메뉴의 이동과 여행'],
    ['시민과 대화, 음악 듣기', '거리의 시민, 스마트폰'],
    ['퀘스트와 도감', '메뉴의 나의 하루'],
  ]],
];

/** A press on a place of a row, from the help tab, the phone's activity app or the quest book: the same jump as 바로 이동 on the map.
    g: the game; target: one entry of a row's places; leave(): closes the screen that was pressed, called once the jump is sure. */
export async function goThing(g, what, [label, a, b], { toast, leave } = {}) {
  const name = label || what; if (!g) return false;
  if (a === '?') { leave?.(); await g.ensureSearch().then(s => s.openModal(label)); return true; }
  // a bench or a boat would pull the player back: only rides that let go on a jump (visit/east/ride.js) may be left this way
  if (g.st.seat && !g.st.seat.jump) { toast?.('🪑 먼저 자리에서 일어난 뒤 이동하세요'); return false; }
  const { PLACES, xz } = await import('../visit/places.js'); let x, z;
  if (typeof a === 'string') { const p = PLACES.find(p => p.id === a); if (!p) return false; ({ x, z } = p); } else [x, z] = xz(a, b);
  leave?.(); await g.ensureSearch().then(s => s.visit([name, name === what ? '' : what, 'p', x, z])); return true;
}
