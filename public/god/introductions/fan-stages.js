import { players } from './band-walk.js';

// Independent local ensembles. The bit for guitar is always set because
// the existing street arranger gives the guitar the main line.
function stage(venue, start, minutes, title, parts) {
  const mask = parts.reduce((bits, part) => bits | 1 << part, 1);
  return { venue, start, end: start + minutes, title, mask };
}

export const stages = [
  stage('east', 460, 25, ['강변 첫 인사', 'Riverside hello'], [1, 3]),
  stage('east', 1060, 30, ['다리 밑의 메아리', 'Echoes under the bridge'], [2, 4]),
  stage('express', 435, 25, ['새벽 승차권', 'Dawn ticket'], [3, 4]),
  stage('express', 1110, 35, ['도착층의 왈츠', 'Arrivals waltz'], [1, 5]),
  stage('central', 480, 25, ['첫 잔의 향기', 'First cup'], [2, 5]),
  stage('central', 1130, 35, ['유리 천장 아래', 'Under a glass roof'], [1, 3, 4]),
  stage('daejeon', 630, 30, ['환승객의 박수', 'In transit'], [1, 2]),
  stage('daejeon', 1015, 25, ['빵 봉투 소리', 'Paper bakery bags'], [3, 5]),
  stage('sejong', 730, 25, ['호수 위 은빛', 'Silver on the lake'], [4, 5]),
  stage('sejong', 980, 30, ['나무 그늘 쉼표', 'A rest in the shade'], [1, 3]),
  stage('yuseong', 560, 35, ['온천길 산책', 'Spa street stroll'], [1, 4]),
  stage('yuseong', 925, 25, ['별을 세던 오후', 'Counting stars'], [2, 3, 5]),
  stage('gwangju', 505, 30, ['광장의 아침', 'Plaza morning'], [2, 3]),
  stage('gwangju', 1070, 30, ['불 켜진 골목', 'Lamplit alley'], [1, 4, 5]),
  stage('jeonju', 815, 35, ['기와에 맺힌 빗방울', 'Drops on roof tiles'], [1, 5]),
  stage('jeonju', 1100, 25, ['한지 등불', 'Paper lanterns'], [2, 4]),
  stage('gunsan', 680, 35, ['창고 옆 바람', 'The warehouse breeze'], [2, 4]),
  stage('gunsan', 965, 30, ['항구의 느린 시계', 'Harbour clock'], [1, 3, 5]),
  stage('jeongeup', 695, 30, ['단풍 엽서', 'Maple postcard'], [3, 5]),
  stage('jeongeup', 910, 30, ['돌담 아래 노을', 'Sunset at the stone wall'], [1, 2, 4]),
  stage('mokpo', 655, 30, ['부두의 아침 장단', 'Quayside morning'], [1, 4]),
  stage('mokpo', 1010, 30, ['돌아오는 배', 'Homeward ferry'], [2, 3]),
  stage('naju', 630, 25, ['배밭 사이로', 'Through the orchards'], [3, 4]),
  stage('naju', 940, 30, ['물길 따라', 'Along the water'], [1, 5]),
  stage('haenam', 745, 25, ['땅끝의 바람개비', 'Cape pinwheel'], [2, 5]),
  stage('haenam', 1000, 25, ['들판의 낮은 음', 'Low notes in the field'], [1, 3]),
  stage('suncheon', 675, 25, ['갈대가 흔들릴 때', 'Rustling reeds'], [3, 5]),
  stage('suncheon', 955, 30, ['정원의 발걸음', 'Garden footsteps'], [1, 2]),
  stage('wando', 785, 30, ['파도와 방울', 'Waves and bells'], [2, 5]),
  stage('wando', 935, 25, ['낚싯줄 한 가닥', 'One fishing line'], [1, 4]),
  stage('jindo', 750, 25, ['바닷길 합주', 'Seaway ensemble'], [2, 3]),
  stage('jindo', 905, 30, ['섬마을 우체통', 'Island mailbox'], [4, 5]),
  stage('yeosu', 825, 30, ['등대까지 두 걸음', 'Two steps to the light'], [1, 4]),
  stage('yeosu', 1090, 30, ['마지막 유람선', 'Last cruise'], [2, 5]),
  stage('yeonggwang', 710, 30, ['소금꽃 무대', 'Salt blossom stage'], [2, 4]),
  stage('yeonggwang', 930, 25, ['바람 든 깃발', 'Flags in the wind'], [1, 3, 5]),
];

export const instruments = (mask, tr) => players.filter((_, i) => mask & (1 << i))
  .map(p => tr(...p.part)).join(' + ');
export const cities = [...new Set(stages.map(s => s.venue))];
export const entry = 10;
export const exit = 10;
export const allParts = (1 << players.length) - 1;
