// What differs between the farmyards of the provinces. Pure tables and rules, used by layout.js and seasons.js.
// Jars: Gyeonggi slim with a wide mouth, Gyeongsang round with a narrow mouth and dark glaze, Jeju with a wide foot against the wind, Gangwon with a wide mouth
//   and a steep shoulder (Hanhyanglim Onggi Museum in the Kyeonggi Ilbo, kyeonggi.com/article/20251211580157); Jeolla large and bulging, Gyeongsang fullest
//   with narrow mouth and foot (J. Korean Ceramic Society 52-1, 2015).
// Kimjang: suggested days of cities in the provinces, 2019 (bravo.etoday.co.kr/view/atc_view/10026).
// Dried persimmons: Sangju makes about 60 percent of the country's (Maeil Shinmun 2011-11-23); Nonsan (Yangchon) and Haman (Pasu): Gyeongnam Shinmun.
// ESTIMATED: the other counties known for dried persimmons and garlic, and persimmons on the Gangwon coast, are common knowledge, not from a source read here;
//   the exact outlines and colours of the jars, Chungcheong between Gyeonggi and Jeolla, the kimjang days of Sejong, Gyeongnam and Jeju,
//   and every share below (how many yards have a thing).

/** Day of the year, 0 for the first of January */
export const on = (month, date) => [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][month - 1] + date - 1;

/** Outline from foot to mouth as [radius, height], both as a share of the height. tall: metres of the largest */
export const JARS = {
  middle: { line: [[.26, 0], [.35, .34], [.37, .62], [.29, 1]], tall: .95, glaze: [.37, .25, .18] },
  east: { line: [[.25, 0], [.35, .42], [.37, .74], [.31, 1]], tall: .75, glaze: [.4, .28, .2] },
  west: { line: [[.23, 0], [.38, .38], [.43, .7], [.29, 1]], tall: 1.05, glaze: [.34, .22, .15] },
  south: { line: [[.21, 0], [.43, .36], [.46, .62], [.21, 1]], tall: .9, glaze: [.25, .17, .13] },
  jeju: { line: [[.32, 0], [.41, .36], [.4, .64], [.23, 1]], tall: .75, glaze: [.47, .27, .19] },
};

const MIDDLE = { jars: 'middle', persimmon: 0, wood: .4, boiler: .2, kimjang: on(11, 30) };
const CHUNG = { jars: 'middle', persimmon: .3, wood: .45, boiler: .25, kimjang: on(12, 1) };
const WEST = { jars: 'west', persimmon: .45, wood: .35, boiler: .18, kimjang: on(12, 5) };
const SOUTH = { jars: 'south', persimmon: .45, wood: .45, boiler: .25, kimjang: on(11, 29) };

const PROVINCES = {
  경기: MIDDLE,
  서울: MIDDLE,
  인천: { ...MIDDLE, kimjang: on(12, 1) },
  강원: { jars: 'east', persimmon: 0, wood: .7, boiler: .45, corn: true, kimjang: on(11, 21) },
  충북: CHUNG,
  충남: { ...CHUNG, kimjang: on(12, 2) },
  대전: { ...CHUNG, kimjang: on(12, 3) },
  세종: { ...CHUNG, kimjang: on(12, 2) },
  전북: WEST,
  광주: { ...WEST, kimjang: on(12, 8) },
  전남: { ...WEST, kimjang: on(12, 17) },
  경북: SOUTH,
  대구: { ...SOUTH, kimjang: on(12, 8) },
  울산: { ...SOUTH, kimjang: on(12, 15) },
  부산: { ...SOUTH, kimjang: on(12, 31) },
  경남: { ...SOUTH, kimjang: on(12, 15) },
  제주: { jars: 'jeju', persimmon: .1, wood: .08, boiler: 0, basalt: true, kimjang: on(12, 25) },
};

const DRIED_PERSIMMON = ['경북 상주시', '경남 산청군', '전북 완주군', '충북 영동군', '충남 논산시', '경남 함안군'];
const GARLIC = { '경북 의성군': 'late', '충남 서산시': 'late', '경남 남해군': 'early', '전남 무안군': 'early' };
// the mild east coast of Gangwon is the northern limit of the tree there
const COAST = ['강릉시', '동해시', '삼척시'];

/** town: { sido, county } of env.villages.town(), or null while the names are not known */
export function regionOf(town) {
  const own = PROVINCES[town?.sido] || MIDDLE;
  const county = town ? `${town.sido} ${town.county}` : '';
  const gotgam = DRIED_PERSIMMON.includes(county);
  const coast = town?.sido === '강원' && COAST.includes(town.county);
  return {
    ...own,
    gotgam,
    garlic: GARLIC[county] || null,
    persimmon: gotgam ? .7 : coast ? .4 : own.persimmon,
  };
}
