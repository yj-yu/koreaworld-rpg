import { gameNow } from '../../lib/game-day.js';
// SEMAS 전국전통시장표준데이터, reference 2026-11-09.
// https://www.data.go.kr/data/15012894/standard.do
// Coordinates and day pairs are observations. Cargo and itineraries are game fiction.
const jobs = [
  ['boseong','보성 녹차','Boseong green tea',
    ['녹차골보성향토시장','Boseong Folk Market',34.7656,127.0772,2],
    ['벌교전통시장','Beolgyo Market',34.8448,127.3449,4]],
  ['namhae','남해 마늘','Namhae garlic',
    ['이동공설시장','Idong Market',34.8011,127.9538,5],
    ['남해전통시장','Namhae Market',34.8401,127.8945,2]],
  ['cheongsong','청송 사과','Cheongsong apples',
    ['청송시장','Cheongsong Market',36.4351,129.0521,4],
    ['진보시장','Jinbo Market',36.5283,129.0464,3]],
  ['uiseong','의성 마늘','Uiseong garlic',
    ['금성시장','Geumseong Market',36.2562,128.6814,1],
    ['의성공설재래시장','Uiseong Market',36.3451,128.6998,2]],
  ['goesan','괴산 고추','Goesan peppers',
    ['청천전통시장','Cheongcheon Market',36.6591,127.7378,5],
    ['괴산전통시장','Goesan Market',36.8112,127.795,3]],
  ['pyeongchang','평창 메밀','Pyeongchang buckwheat',
    ['봉평전통시장','Bongpyeong Market',37.6156,128.3773,2],
    ['진부전통시장','Jinbu Market',37.6382,128.5579,3]],
  ['gochang','고창 수박','Gochang watermelon',
    ['무장전통시장','Mujang Market',35.4144,126.5606,5],
    ['고창전통시장','Gochang Market',35.4327,126.6988,3]],
  ['haenam','해남 고구마','Haenam sweet potatoes',
    ['화원5일시장','Hwawon Market',34.6694,126.3281,5],
    ['해남읍5일시장','Haenam Market',34.569,126.5971,1]],
  ['jeju','제주 감귤','Jeju mandarins',
    ['표선오일시장','Pyoseon Market',33.3227,126.8304,2],
    ['서귀포향토오일시장','Seogwipo Five-Day Market',33.2678,126.5737,4]],
];

export const routes = jobs.map(([id,name,en,...stops]) => ({
  id: 'cargo-' + id, name, en, stops, source: 'SEMAS 15012894',
}));

export function marketDate(first, now = gameNow()) {
  if (!Number.isInteger(first) || first < 1 || first > 5 || !Number.isFinite(now)) return null;
  const date = new Date(now + 9 * 3600000);
  if (!Number.isFinite(date.getTime())) return null;
  for (let offset = 0; offset <= 8; offset++) {
    if (date.getUTCDate() % 5 === first % 5) return date.toISOString().slice(0,10);
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return null;
}
