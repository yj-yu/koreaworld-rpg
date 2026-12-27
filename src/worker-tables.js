// chunk-worker 상수 표 단일 출처, 메인(streamer.js)이 워커 init 메시지 `tables`(WORKER_TABLES 순서)로 전달해
// 워커 번들에서 제외한다. 값,주석은 원래 src/chunk-worker.js 그대로(색은 sRGB, lin()은 선형 변환 v^2.2, 워커와 같은 식).
// ⚠ GLASS,WALL을 바꾸면 scripts/recolor-hlod.mjs를 다시 실행(원거리 HLOD 외벽색 동기화).
import REAL_SHOPS from '../data/real-shops.json' with { type: 'json' };
import ANNEXES from '../data/annexes.json' with { type: 'json' };
import BUKCHON from './bukchon-mask.js';
import { crossingFronts } from '../scripts/snu-station/upper-fronts.mjs';
import { sharosuFronts } from '../scripts/snu-station/sharosu-fronts.mjs';
import { gwanakRoadFronts } from '../scripts/snu-station/gwanak-ro-fronts.mjs';
import { bongcheonRoadFronts } from '../scripts/snu-station/bongcheon-ro-fronts.mjs';
import { westFronts } from '../scripts/snu-station/west-fronts.mjs';
import { nakwonFronts } from '../scripts/jongno/nakwon-fronts.mjs';
import { avenueFronts } from '../scripts/jongno/avenue-fronts.mjs';
const lin = c => c.map(v => v ** 2.2);
export const GLASS = [[0.62, 0.74, 0.86], [0.55, 0.70, 0.74], [0.50, 0.54, 0.60], [0.78, 0.82, 0.86], [0.42, 0.56, 0.72]];
export const SIGN = [[0.85, 0.18, 0.16], [0.16, 0.38, 0.78], [0.12, 0.58, 0.32], [0.95, 0.72, 0.10], [0.95, 0.93, 0.86], [0.92, 0.92, 0.92], [0.32, 0.33, 0.36]]; // 주황 → 아이보리,보라 → 짙은 회색(상수만, 절차적 추정): 서울 간판,창 시트는 흰,아이보리,짙은 바탕이 많음, 중성색 1/7 → 3/7, 붉은 계열 2/7 → 1/7(띠,창 시트,돌출 간판이 같은 색을 써 건물 하나가 한 원색으로 덮이던 인상 완화)
export const WALL = {
  0: [[0.84, 0.82, 0.78], [0.76, 0.72, 0.66], [0.88, 0.86, 0.82]],
  1: [[0.94, 0.93, 0.89], [0.90, 0.89, 0.86], [0.91, 0.88, 0.82], [0.86, 0.88, 0.90]],
  2: [[0.66, 0.40, 0.31], [0.79, 0.60, 0.48], [0.84, 0.78, 0.69], [0.89, 0.86, 0.80], [0.68, 0.54, 0.47], [0.91, 0.89, 0.83], [0.56, 0.30, 0.24], [0.62, 0.4, 0.33], [0.68, 0.50, 0.38]], // 적갈 벽돌 톤 비중 상향(절차적 추정색), 육안 추정(실측 아님): 0 연적벽돌이 햇빛에서 분홍 스투코로 보여 적갈로, 중복이던 6,8을 짙은 적벽돌,황갈 벽돌로(0.74,0.58,0.38은 햇빛에서 겨자색이라 낮춤), 5 황갈→미색 드라이비트, 적벽돌 33, 갈색 22, 황토 11, 베이지 11, 미색 22%, 5 = 0.91,0.89,0.83: main 외벽 셰이더가 정점색 (R−B)/(R+G+B)(선형)로 입면 아키타입을 고름, 0.91,0.88,0.80(0.092)은 띠창 패널(2)로 빠져 미색 회벽 대신 회청 띠창이 됨 → 회벽,뚫린창(1, 0.048~0.088) 한가운데 0.066으로(절차적 추정색)
  3: [[0.74, 0.78, 0.82], [0.84, 0.84, 0.84], [0.66, 0.72, 0.78], [0.88, 0.84, 0.77]],
  4: [[0.72, 0.52, 0.44], [0.82, 0.80, 0.76], [0.76, 0.72, 0.66]],
  5: [[0.88, 0.86, 0.82], [0.74, 0.53, 0.44]],
  6: [[0.70, 0.74, 0.78], [0.78, 0.76, 0.70]],
  7: [[0.86, 0.84, 0.80], [0.78, 0.80, 0.82]],
};
export const ROOF = [[0.52, 0.52, 0.52], [0.72, 0.725, 0.71], [0.42, 0.58, 0.48], [0.60, 0.58, 0.55]]; // 1 = 밝은 회색 방수 코팅, 2 = 녹색 우레탄 (비율 근거는 chunk-format.js ROOF_PALETTE, 추정)
export const ROAD_COL = [[0.36, 0.37, 0.39], [0.38, 0.39, 0.41], [0.40, 0.41, 0.43], [0.43, 0.44, 0.46], [0.48, 0.48, 0.49], [0.52, 0.51, 0.50], [0.62, 0.58, 0.54], [0.55, 0.45, 0.33], [0.22, 0.38, 0.48]];
export const ROAD_Y = [0.115, 0.110, 0.105, 0.100, 0.095, 0.090, 0.075, 0.065, 0.060];
export const SIDE = lin([0.66, 0.63, 0.60]);
export const CURB = lin([0.74, 0.73, 0.70]);
export const CONC = lin([0.58, 0.58, 0.56]);
export const BARR = lin([0.58, 0.70, 0.78]);
export const TURF = lin([0.23, 0.40, 0.19]);
export const COPING_GLASS = lin([0.62, 0.64, 0.66]); // 커튼월 금속 코핑
// 0.3 → 0.42: gpu-a survey2(마포구-res1,res3)에서 기둥 사이 빈 칸이 무늬 없는 검은 면으로 읽힘, 그늘진 콘크리트 주차층 톤(선형 0.07 → 0.15)으로 올림
export const PILOTI_COL = lin([0.42, 0.42, 0.43]); // 다세대 1층 필로티(빈 주차 공간) 톤, 절차적 표현(추정)
export const GABLE_COL = [lin([0.3, 0.4, 0.52]), lin([0.44, 0.45, 0.46])]; // 공장 강판 지붕(추정)
export const TANK_COL = [[0.78, 0.80, 0.82], [0.25, 0.45, 0.70], [0.45, 0.65, 0.50], [0.25, 0.45, 0.70], [0.88, 0.88, 0.85]].map(lin); // 스테인리스,청색 FRP,연녹,백색
export const AC_COL = lin([0.86, 0.86, 0.82]);

// 기와 용마루, 승강장 캐노피 두 종류와 기둥, 궁궐 벽, 지붕, 기와 아랫면 + 공장,발코니,옥탑,옥상 화분,평상,기와벽 색.
const PALETTE = [
  lin([.86, .85, .8]), lin([.57, .62, .65]), lin([.67, .72, .74]), lin([.72, .73, .73]),
  [.47, .23, .17], [.22, .23, .24], [.43, .36, .31],
  [.2, .21, .22], [.5, .5, .48], [.03, .03, .03], [.78, .85, .92], [.1, .1, .11],
  lin([.55, .1, .08]), lin([.25, .5, .2]), lin([.6, .42, .25]), [.86, .84, .78],
];
// 회전교차로 단면, 교량 높이(등급별, 도로 종류별), 층고, 수목 밀도, 보도 폭, 특수 지점 범위, 단위 사각형/샘플/베이폭 표.
const PROFILE = [
  [[0, 0], [.05, .23], [.55, .25]],
  [6.5, 13, 19.5, .45],
  [7.8, 6.8, 6.8],
  [3.1, 2.9, 3.1, 3.1, 3.6, 3.1, 3.1, 3.6],
  [0, 2.8, .12, 0, 0, .05, 0, 0, 0, 0, 0, 0, 0, 0, 0, .3],
  [4, 4, 3, 3, 1.8],
  [[12, -28, -13765, -13542, -13566], [5988, 6026, 215, 1e9, 4], [6017, 6080, 160, 166, 6]],
  [-1, -3, 98.6, 1160, 21.9, 16.2],
  [-12, 7, -5545, -5503, 3886, 3901],
  [[1, 1], [-1, 1], [-1, -1], [1, -1]],
  [0, .2, .4, .6, .8, 1],
  [.01, .25, .5, .75, .99],
  [3.3, -3, 3.3, 3.6, -3.3, 3.3, 3.3, 3.3],
  [.5, .02, .98],
  [33025, 100003, 1.0001, 6.283185, 3e-5, 3.5e-4],
  [[.7, .3, .7, PALETTE[12]], [.45, .45, .45, PALETTE[13]], [1.8, .45, 1.2, PALETTE[14]]],
  [[2, 3, 0, 1], [0, 1, 1, 0], [0, 2, 4, 6], [.38, .74], [.1, .25], [.99, .01], [-.01, -.15], [-.35, .35], [-.4, .4], [.5, .3], [.15, .85], [[0, -.02], [.04, .13], [.24, .135]],
    // Folded metal strip above a shop: height, fraction of depth, light.
    [[-.12, 0, .36], [-.06, 1, 1], [.09, 0, 1.22]], [2.7, 5.5]],
  // Estimated profiles. Single keys repeat the deck-ends.json
  // 4 m caps for adjoining spans when the optional structures module is absent.
  // Directed start/end keys (1 m) give evenly spaced heights in metres along
  // each strip. Keep the paved overlap together, then clear the underpass.
  {
    '2,1716': 5.42, '4,1713': 5.85, '35,1767': 3.47, '1199,683': 0, '1251,718': 0, '167,1709': 0, '115,1718': 0, '-7,1725': 0, '1375,-944': 1.34, '1381,-943': 1.64, '1377,-936': 0, '1383,-877': 12.13, '1389,-928': 2.77, '1387,-942': 0, '1383,-946': 0.85,
    // Mugyo-dong, Mojeongyo. Both Cheonggyecheon-ro junctions stay
    // level for the full paved width, with a shallow rise between them.
    '113,-274/115,-310': [40.005,40.005,40.005,40.005,40.058,40.152,40.195,40.152,40.058,40.005,40.005,40.005,40.005],
    // Dongho IC
    '4369,2563/4502,2629': [12.75, 13.4, 14.2, 15.2, 16.6, 18.2, 19.7, 21.1, 21.69],
    '4369,2563/4455,2596': [12.75, 13.3, 13.9, 14.6, 15.3, 14.7, 13.77],
    '4502,2629/4943,2868': [21.69, 21.7, 21.71, 21.72, 21.74, 22.01, 22.42, 23.08, 23.82, 24.81, 26, 27.23, 28.04, 28.4, 28.21, 27.37, 26.46, 25.91, 25.77, 25.94, 26.22],
    '4502,2629/4699,2504': [21.69, 21.68, 21.67, 21.66, 21.5, 20.87, 20.07, 19.22, 18.37, 17.52, 16.67, 15.82, 15.15, 15.31, 16.7, 18.71, 18.93, 18.1, 16.8, 15.6, 14.9, 15.7, 16.83],
    '4795,2734/4500,2594': [20.25, 20, 18.4, 16.4, 14.4, 12.6, 11.4, 10.9, 10.9, 11.2, 11.8, 12.6, 13.4, 14.3, 14.72],
    '4455,2596/5004,2871': [13.77, 13.4, 12.5, 11.3, 10.7, 11.2, 11.2, 11.4, 11.6, 12.1, 13.5, 16.0, 18.3, 18.4, 16.6, 15.6, 16.1, 18.0, 20.2, 22.4, 22.22],
    '4699,2504/4724,2488': [16.83, 16.95, 16.82],
    // Dongjak-daero and line 4 cross above Olympic-daero. Preserve the short
    // Banpo Stream spans while fitting the longer road links underneath.
    // Estimated road profiles, see build-han-bridges.mjs.
    '221,6676/174,6814': [17.6, 17.72, 18.05, 18.55, 19.2, 19.97, 20.74, 21.5, 22.38, 23.15, 23.59],
    '174,6814/3,6897': [23.59, 23.53, 23.37, 23, 22.25, 21.22, 20.15, 19.4, 19.2],
    '459,6874/-27,6902': [16.22, 16.24, 16.24, 16.26, 16.3, 16.5, 16.7, 17.1, 17.6, 18.2, 19.3, 19.2, 18.0, 17.1, 16.5, 16.5, 16.49, 17.16, 18.48, 18.48, 17.81, 17.02, 16.56, 16.7, 17.7, 18.6, 19.2, 19.2, 19.09],
    '3,6897/-27,6902': [19.2, 19.23, 19.09],
    '70,6909/627,6847': [20.4, 20.17, 19.65, 18.81, 17.92, 16.59, 16.42, 16.51, 17, 18.08, 19.2, 20.19, 21, 21.55, 21.74, 21.5, 21.18, 21, 21, 21.04, 21.08, 21.19, 21.4, 21.72, 22.13, 22.55, 22.9, 23.12],
    '627,6847/667,6836': [23.12, 23.22, 23.11],
    '237,6837/228,6791': [24.6, 24.03, 23.15, 22.18],
    '200,6772/174,6814': [21.5, 22.12, 22.77, 23.18, 23.59],
    '198,6795/140,7067': [22.69, 23.04, 23.02, 22.98, 23, 23.02, 23.04, 23.08, 23.07, 23.16, 23.13, 23.02, 22.75, 22.2, 21.27],
    '237,6837/245,6710': [24.6, 23.83, 22.85, 21.56, 20.19, 18.86, 17.86],
    '6,6863/490,6852': [18.5, 17.87, 17.59, 17.42, 17.2, 16.92, 16.43, 16.54, 16.94, 18.6, 21.03, 23.52, 26.05, 28.54, 31.05, 33.46],
    '16,6852/524,6834': [17.63, 17.7, 17.58, 17.47, 17.46, 16.65, 16.46, 16.52, 17.1, 18.78, 21.05, 23.4, 25.52, 27.6, 29.65, 31.7, 33.72],
    '459,6874/237,6837': [16.22, 16.24, 16.26, 16.3, 16.7, 17.4, 18.81, 20.43, 22.08, 23.61, 24.6],
    '489,6818/1,6818': [31.78, 29.88, 27.86, 25.79, 23.71, 21.62, 19.56, 17.74, 16.7, 16.45, 16.55, 18.24, 20.65, 23.14, 25.65, 28.13, 30.58],
    // Jungnang
    '5506,-3744/5534,-3507': [28.57, 29.9, 31.6, 33.4, 35.2, 36.9, 38.3, 39.0, 39.3, 39.5, 39.66],
    '5555,-3714/5549,-3768': [31.64, 31.4, 31.0, 30.6, 30.1, 29.32],
    '5555,-3714/5531,-3786': [31.64, 31.3, 30.9, 30.6, 30.4, 30.2, 30.2, 30.17],
  },
  // 18: scattered trees per 10 m cell in Mid chunks, by cover (row 4 is Near). Forest 25%, the rest 40%.
  [0, .7, .048, 0, 0, .02, 0, 0, 0, 0, 0, 0, 0, 0, 0, .12],
];

// 준공연도 연대별 외벽 팔레트(sRGB), src/building-era.js eraPalette가 고른다. [연대 1..5][묶음 0 기타,학교,공공 / 1 아파트 / 2 주택,빌라 / 3 상업,업무], 마지막 [5]는 조적조 벽돌.
//   추정색(실측 아님): 연대별 서울 주거,상가 외장재 경향(1970~80년대 적벽돌 단독,다세대, 1990년대 후반~2000년대 화강석,드라이비트 빌라,
//   2010년대 도시형생활주택 백색,회색 석재와 짙은 회색 금속, 아파트는 시기마다 흰색,크림,회색 도장)을 색으로 옮겼다.
//   벽 셰이더는 바탕색 기울기 rb로 무늬를 고르므로(rb ≥ .125 벽돌, tests/building-era.mjs) 벽돌 연대 색은 벽돌 질감이 된다.
export const ERA_WALL = [
  [ // 1: 1969 이전, 시멘트 미장,오래된 벽돌
    [[0.66, 0.42, 0.34], [0.70, 0.69, 0.66], [0.64, 0.62, 0.58]],
    [[0.72, 0.71, 0.68], [0.66, 0.65, 0.62]],
    [[0.70, 0.68, 0.63], [0.52, 0.32, 0.26], [0.62, 0.60, 0.56], [0.58, 0.36, 0.29]],
    [[0.68, 0.67, 0.64], [0.58, 0.45, 0.38], [0.72, 0.70, 0.66]],
  ],
  [ // 2: 1970~1984, 적벽돌 단독주택, 흰 도장 주공 아파트, 갈색 타일 상가
    [[0.62, 0.38, 0.30], [0.78, 0.76, 0.72], [0.66, 0.44, 0.35]],
    [[0.88, 0.87, 0.83], [0.84, 0.83, 0.80], [0.80, 0.80, 0.78]],
    [[0.62, 0.34, 0.26], [0.56, 0.30, 0.24], [0.66, 0.40, 0.31], [0.84, 0.80, 0.72], [0.60, 0.38, 0.30]],
    [[0.64, 0.50, 0.42], [0.74, 0.73, 0.70], [0.80, 0.76, 0.68]],
  ],
  [ // 3: 1985~1996, 적벽돌,주황 벽돌 다세대,다가구, 베이지 타일 상가
    [[0.68, 0.50, 0.40], [0.82, 0.80, 0.76], [0.64, 0.40, 0.31]],
    [[0.92, 0.91, 0.87], [0.90, 0.88, 0.84], [0.86, 0.88, 0.90]],
    [[0.66, 0.40, 0.31], [0.70, 0.46, 0.34], [0.56, 0.30, 0.24], [0.68, 0.50, 0.38], [0.84, 0.80, 0.74], [0.62, 0.40, 0.33]],
    [[0.82, 0.78, 0.72], [0.70, 0.62, 0.54], [0.66, 0.72, 0.78], [0.84, 0.84, 0.84]],
  ],
  [ // 4: 1997~2009, 화강석,드라이비트 빌라, 크림,파스텔 아파트, 석재,유리 상가
    [[0.82, 0.80, 0.76], [0.76, 0.74, 0.70], [0.86, 0.84, 0.80]],
    [[0.94, 0.93, 0.89], [0.91, 0.88, 0.82], [0.90, 0.89, 0.86]],
    [[0.84, 0.80, 0.74], [0.88, 0.84, 0.78], [0.80, 0.76, 0.70], [0.68, 0.50, 0.38], [0.86, 0.83, 0.78]],
    [[0.76, 0.75, 0.72], [0.70, 0.76, 0.82], [0.84, 0.84, 0.84], [0.80, 0.78, 0.74]],
  ],
  [ // 5: 2010 이후, 백색,회색 석재, 짙은 회색 금속, 회색 고벽돌
    [[0.86, 0.86, 0.84], [0.72, 0.74, 0.76], [0.80, 0.80, 0.79]],
    [[0.92, 0.92, 0.91], [0.84, 0.85, 0.86], [0.88, 0.87, 0.84]],
    [[0.90, 0.90, 0.88], [0.80, 0.80, 0.79], [0.42, 0.42, 0.43], [0.58, 0.55, 0.52], [0.86, 0.85, 0.82]],
    [[0.70, 0.74, 0.78], [0.62, 0.64, 0.66], [0.88, 0.88, 0.87]],
  ],
  // 조적조(건축물구조명 벽돌,블록,석조): 적벽돌 4색
  [[0.62, 0.36, 0.28], [0.66, 0.42, 0.32], [0.56, 0.30, 0.24], [0.70, 0.48, 0.36]],
  // 용도 k → 묶음(0 기타,학교,공공 1 아파트 2 주택,빌라 3 상업), 종교(5),공장(6)은 -1 = 연대 팔레트 안 씀
  [0, 1, 2, 3, 0, -1, -1, 0],
];

// 북촌 한옥 모델이 대신하는 청크 건물 순번. 건물 기록, 연대, 간판은 그대로 남긴다. tests/bukchon-hanok.mjs로 대조한다.

// Only used by scripts/gen-worker-tables.mjs and the offline checks.
// [edge fraction, outward centre m, base relative to building datum m,
//  width, height, depth, linear colour]. Existing reflective glass stays.
// Donhwamun-ro 26, west plaza, top band and film-strip reference
// https://commons.wikimedia.org/?curid=93069238 (2020, Choi Kwang-mo)
// https://blog.naver.com/wow_realestate_agent/224436927982 (capture date unknown)
// The 20.29 m wall and curved return come from c_2_-1. Positions and colours
// are estimates. Align the doors to the existing 17 panes.
const dansungEntry = () => {
  const wall = 20.289, bay = wall / 17, parts = [], edges = { 21: parts };
  const colour = rgb => lin(rgb.map(c => c / 255)).map(c => Math.round(c * 1000) / 1000);
  // The wall shader routes (r-b)/(r+g+b) >= .125 to red brick. Keep the
  // continuous trim below that threshold. Keep the gold inlay and pulls.
  const stone = colour([210,201,187]), steel = colour([143,142,131]);
  const bronze = colour([170,158,145]), champagne = colour([225,211,192]);
  const dark = colour([48,45,43]), gold = colour([214,173,106]);
  // The plaza lies 0.19 m below the building datum. Keep the fascia
  // behind both sign fronts (0.16 m) and the handles within the wall collision margin.
  const at = (t, u, front, y, w, h, depth, c) => t.push([
    +u.toFixed(4), +(front-depth/2).toFixed(4), +(y-.19).toFixed(3), +w.toFixed(3), h, depth, c,
  ]);
  const band = (t, w) => {
    at(t, .5, .085, 3.03, w, 1.3, .11, bronze);
    at(t, .5, .112, 8.92, w, 1.62, .14, stone);
  };
  band(parts, wall);
  // Follow the existing chamfers towards the side street, stopping at
  // the first southern shopfront. No glass, road or tenant is replaced.
  [.943,.86,.583,.361,.86,1.166].forEach((w, j) => band(edges[15 + j] = [], w + .047));
  const trim = (n, ...a) => at(parts, n/17, ...a);
  trim(8.5, .169, 2.98, wall, .08, .2, dark);
  trim(8.5, .178, 4.3, wall, .075, .21, champagne);
  trim(8.5, .15, 8.84, wall, .09, .18, steel);
  // The paired glass leaves share a centre seam with the mullion above.
  for (const n of [10,11,12,13,14]) trim(n, .104, -.14, n === 12 ? .05 : .097, 3.12, .12, champagne);
  for (const n of [10,14]) trim(n, .074, 4.375, .083, 4.465, .09, steel);
  trim(12, .128, 2.41, 4*bay, .135, .153, champagne);
  trim(12, .149, -.13, 4*bay, .29, .175, steel);
  for (const n of [11.84,12.16]) {
    trim(n, .177, .78, .054, .8, .06, gold);
    for (const y of [.84,1.45]) trim(n, .123, y, .046, .05, .125, dark);
  }
  for (const n of [1.5,15.7]) {
    trim(n, .184, -.15, .33, 3.13, .203, bronze);
    trim(n, .203, 4.375, .33, 4.465, .22, champagne);
  }
  // Shallow film perforations sit on the bronze trim. A depth of 0 bakes
  // only a front quad for each inlay. The jambs and pulls remain solid.
  for (const y of [3.06,4.13]) {
    trim(12, .121, y, 7*bay, .166, .045, dark);
    for (let i=-9; i<=9; i++) trim(12+i*.365, .132, y+.035, .136, .096, 0, gold);
  }
  return edges;
};

// Donhwamun-ro 24. The dark-blue 2F framing folds from the southwest
// chamfer into Jongno. Keep the original windows and the existing tenant.
// https://commons.wikimedia.org/?curid=93069252 and ?curid=93069268
// Lengths from the game footprint, colour and depth estimated from photos.
const jewelFront = (width, panes) => {
  const navy = [.013,.023,.095], alloy = [.48,.44,.35], pale = [.83,.81,.78];
  const trim = [
    [.5,.055,16.38,width+.04,.25,.15,pale],
    [.5,.038,16.31,width,.07,0,alloy],
  ];
  if (panes) {
    // The original air-conditioner feet start at 6.668 m. Keep below them.
    trim.push([.5,.06,4.39,width+.04,.16,.16,alloy],
      [.5,.036,4.55,width+.04,.12,.09,navy],
      [.5,.039,6.04,width+.04,.56,.096,navy]);
    for (let i=0; i<=panes; i++) {
      const t = i === 0 ? .11/width : i === panes ? 1-.11/width : i/panes;
      trim.push([+t.toFixed(4),.032,4.67,.215,1.37,0,navy]);
    }
  }
  return trim;
};

// Yonsei Severance, station side. Six pale posts under the existing canopy
// and three glass bays. Photo https://commons.wikimedia.org/?curid=39965492.
// The plaza falls below the centre DEM. Keep this estimated shallow relief
// on the stock glass, behind the 0.10 m building plaque and out of the path.
function severanceEntry() {
  const edges = { 14: [], 15: [] };
  const steel = [.25,.28,.31], silver = [.53,.54,.54], bright = [.82,.83,.81];
  const stone = [.69,.67,.64], reveal = [.06,.07,.08], bronze = [.21,.2,.18];
  // Coordinates along the western wall, measured from the midspan of
  // points 14 and 0 in c_-1_2. Point 15 splits the centre door header.
  function strip(x, width, lo, hi, offset, colour) {
    for (const [edge, start, end] of [[14,25.737,-.93], [15,-.93,-25.737]]) {
      const a = Math.min(start, x+width/2), b = Math.max(end, x-width/2);
      if (a > b) edges[edge].push([+((start-(a+b)/2)/(start-end)).toFixed(5),
        offset, +lo.toFixed(3), +(a-b).toFixed(3), +(hi-lo).toFixed(3), 0, colour]);
    }
  }
  strip(0, 34.4, 3.12, 3.51, .014, reveal);
  strip(0, 34.4, 3.01, 3.12, .014, silver);
  // Vary the recessed faces across each post to round the highlight.
  [-2.25,-2.16,-1.96,-2.24,-2.02,-1.83].forEach((base, i) => {
    const x = (i-2.5)*5.46;
    strip(x, 1.14, base-.11, 3.51, .028, bronze);
    strip(x+.04, .95, base+.12, 3.32, .042, silver);
    strip(x+.09, .70, base+.12, 3.32, .054, stone);
    strip(x+.19, .30, base+.12, 3.32, .066, bright);
    strip(x, 1.14, base-.14, base+.12, .071, steel);
    strip(x, 1.11, 1.81, 1.845, .077, steel);
  });
  // A single level rail put the right sill 36 cm above its sloping ground.
  // Keep 4 to 15 cm of bright stainless trim visible above the sloping walk.
  const sills = [[-2.02,-1.95,-1.86], [-1.964,-2.04,-2.1], [-2.16,-2.1,-2]];
  for (const [i, x] of [-5.46, 0, 5.46].entries()) {
    strip(x, 4.82, .41, .85, .087, steel);
    strip(x, 4.82, .69, .76, .112, bright);
    strip(x, 4.82, .41, .48, .112, reveal);
    sills[i].forEach((top, j) => strip(x+(j-1)*4.82/3, 4.82/3, -2.4, top, .112, bright));
    for (const side of [-1, 1]) {
      strip(x+side*2.32, .125, -2.43, .41, .09, silver);
      strip(x+side*1.39, .067, -2.43, .41, .09, steel);
      strip(x+side*.13, .053, -2.43, .41, .09, silver);
      strip(x+side*.28, .039, -1.33, -.59, .131, bright);
    }
  }
  return edges;
}

// 워커 init 순서와 1:1, src/chunk-worker.js의 `[...] = msg.tables` 목록과 같은 순서 유지
export const WORKER_TABLES = [GLASS, SIGN, WALL, ROOF, ROAD_COL, ROAD_Y, SIDE, CURB, CONC, BARR, TURF, COPING_GLASS, PILOTI_COL, GABLE_COL, TANK_COL, AC_COL, PALETTE, PROFILE, ERA_WALL, BUKCHON, {
  1: dansungEntry(),
  2: { 0: jewelFront(9.02, 4), 1: jewelFront(14.076, 6), 2: jewelFront(8.405, 0) },
  3: severanceEntry(),
  ...crossingFronts,
  ...sharosuFronts,
  ...gwanakRoadFronts,
  ...bongcheonRoadFronts,
  ...westFronts,
  ...nakwonFronts,
  ...avenueFronts,
}, REAL_SHOPS, ANNEXES]; // scripts/bake-real-shops.mjs, scripts/bake-annexes.mjs
