// What hangs and lies out to dry at a harbour, by county and day of the year. Pure, no three.js.
// Sources
//   squid: season off Ulleungdo from September to January (wikitree.co.kr/articles/1180436); dried in the sun all over the island (Encyclopedia of Korean Culture,
//     encykorea.aks.ac.kr/Article/E0040449)
//   laver: cut from December to March where it grows between poles (pressian.com/pages/articles/108880)
//   sea mustard of Gijang: cut about the end of the second lunar month and dried in the wind and sun (news.knn.co.kr/news/article_sns/1263)
//   snow crab: no fishing from 1 June to 30 November (Enforcement Decree of the Fishery Resources Management Act, table 1)
// ESTIMATED: the days on which work starts and ends, all of anchovy, kelp, croaker and fish on nets, the counties where frames for laver still stand, shares.
const DAY = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
const on = (month, day) => DAY[month - 1] + day - 1;
const during = (day, from, to) => (from <= to ? day >= from && day <= to : day >= from || day <= to);

/** One line per work: its shape, where, from, to, share of the shore places that do it, whether it is taken in for the night */
const WORKS = [
  { id: 'squid', where: /울릉/, from: on(9, 1), to: on(1, 20), share: .6, night: true },
  { id: 'squid', where: /강원|경북/, from: on(9, 10), to: on(1, 10), share: .28, night: true },
  { id: 'laver', where: /완도|진도|서천|장흥|해남|고흥|신안/, from: on(12, 5), to: on(3, 20), share: .3 },
  { id: 'anchovy', where: /남해군|통영|거제|사천|여수|경남 고성|완도/, from: on(7, 1), to: on(10, 31), share: .3 },
  { id: 'anchovy', where: /기장/, from: on(6, 10), to: on(8, 31), share: .3 },
  { id: 'mustard', where: /기장|울산|완도|고흥|진도/, from: on(3, 1), to: on(5, 5), share: .38 },
  { id: 'mustard', where: /강원|경북/, from: on(4, 10), to: on(6, 5), share: .22 },
  { id: 'kelp', where: /완도|기장/, from: on(5, 15), to: on(7, 10), share: .4 },
  { id: 'croaker', where: /영광/, from: on(11, 1), to: on(2, 25), share: .4, night: true },
  { id: 'fish', where: /./, from: on(10, 15), to: on(4, 10), share: .1, night: true },
];

/** The work a place does today, or null. draw: a fixed number from 0 to 1 for the place */
export function workAt(county, day, draw) {
  let left = draw;
  for (const w of WORKS) {
    if (!w.where.test(county) || !during(day, w.from, w.to)) continue;
    if (left < w.share) return w;
    left -= w.share;
  }
  return null;
}

/** Things that must not get wet by dew are out from eight to six */
export const outNow = (work, hour) => !!work.night || (hour >= 8 && hour < 18);

/** Share of the pots of a harbour that lie on land instead of on the sea bed, 0 to 1 */
export function ashore(pots, day) {
  if (pots === 'crab') return during(day, on(6, 1), on(11, 30)) ? 1 : .4;
  if (pots === 'shells') return during(day, on(2, 20), on(5, 10)) ? .35 : 1;
  return .7;
}

/** Oysters are opened from October to May; the heap of shells is largest at the end of it and carted off over the summer */
export function shellHeap(day) {
  const since = (day - on(10, 1) + 365) % 365;
  return since < 240 ? .45 + .55 * since / 240 : 1 - .55 * (since - 240) / 125;
}
/** Shells on strings wait on their racks until they are hung into the sea for the young oysters in early summer */
export const strung = day => during(day, on(1, 10), on(7, 10));
