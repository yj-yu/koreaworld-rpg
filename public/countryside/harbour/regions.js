// Which sea a harbour lies on and what its boats go out for. Pure, no three.js.
// Coasts follow the usual split of the Korean seas; the exact lines between them are ESTIMATED.
// Who catches or farms what, by county (the specialities the fishing villages themselves are known for; which single harbour does it is ESTIMATED):
//   crab pots on the east coast, tube pots for conger round Tongyeong, clay jars for octopus on the south coast, shells on ropes for webfoot octopus
//   on the west coast, oysters from Tongyeong to Yeosu.
const KX = 88237.38064104556;
const KZ = 110950;

/** 'east', 'south', 'west' or 'jeju' for a place in game metres */
export function coastOf(x, z) {
  const lon = 126.978 + x / KX;
  const lat = 37.5665 - z / KZ;
  if (lat < 34.05 && lon > 126) return 'jeju'; // with Chujado
  if ((lat > 35.6 && lon > 128.2) || (lat > 35.12 && lon > 129.13)) return 'east';
  if ((lat > 34.55 && lon < 126.6) || (lat > 35.2 && lon < 127.4) || lon < 125.95) return 'west';
  return 'south';
}

const among = names => new RegExp(names.join('|'));
const POTS = [
  ['crab', among(['강원', '경북'])],
  ['tubes', among(['통영', '거제', '경남 고성', '사천', '여수', '부산'])],
  ['jars', among(['여수', '고흥', '남해', '사천', '통영', '완도', '장흥', '보성'])],
  ['shells', among(['태안', '보령', '서천', '서산', '당진', '홍성', '군산', '부안', '고창', '옹진', '화성', '안산'])],
];
const OYSTERS = among(['통영', '거제', '경남 고성', '여수', '남해', '마산합포']);

/** Kinds of pots that lie about in a county: [] where nets and lines do the work */
export const potsOf = county => POTS.filter(([, where]) => where.test(county)).map(([kind]) => kind);
export const oysters = county => OYSTERS.test(county);
