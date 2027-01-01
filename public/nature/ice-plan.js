// How thick the ice on lakes, reservoirs and slow rivers is on a day of a normal winter. Pure numbers, no three.js.
//   The mean temperature of a day is read between the monthly normals of eight stations, brought to the height of the water. Water gives off the warmth of autumn first:
//   a shallow bank freezes after START degree days of frost, the middle of a large lake needs several times as many. From then on ice grows with the root of
//   the frost (Stefan) and melts with the warmth.
// Sources: monthly means 1991 to 2020 of the Korea Meteorological Administration, as listed for these places on Wikipedia. The Gongji stream in Chuncheon freezes over
//   about 30 December in a normal year (Gangwon weather office, December 2022).
// ESTIMATED: START, DEEP and GROW, fitted to that date and to the 25 cm wanted for the festival in Hwacheon. A normal year, not the winter outside the window.

/** lat, lon, metres above the sea, means of November, December, January, February and March */
export const STATIONS = [
  [38.15, 127.3, 155, [4.3, -3.2, -5.7, -2.3, 3.7]], // Cheorwon
  [37.9, 127.74, 76, [5.3, -2, -4.1, -1, 5]], // Chuncheon
  [38.06, 128.17, 200, [4.8, -2.1, -4.7, -1.8, 4]], // Inje
  [37.68, 128.72, 773, [2.3, -4.5, -7, -4.6, .4]], // Daegwallyeong
  [38.25, 128.56, 18, [8.8, 2.5, .1, 1.9, 6.3]], // Sokcho
  [36.64, 127.44, 57, [7.5, .6, -1.5, 1, 6.5]], // Cheongju
  [36.57, 128.71, 140, [6.4, -.1, -1.8, .8, 6]], // Andong
  [35.84, 127.12, 61, [8.8, 2.2, 0, 2, 6.8]], // Jeonju
];
export const LAPSE = .006; // degrees a metre
export const START = 34; // degree days of frost until a shallow bank freezes
export const DEEP = .28; // more of them for every metre from the shore
export const FAR = 420; // metres after which the depth no longer grows
export const GROW = 2.4; // cm for the root of a degree day
export const HOLDS = 10; // cm that carry a person
const MELT = .55; // cm a degree day
const MIDDLES = [14, 44, 75, 104, 133]; // days since 1 November

const { hypot, max, min, sqrt, floor } = Math;

/** Days since 1 November for a day of the year 0 to 365, 200 outside the winter */
export const winterDay = day => (day >= 304 ? day - 304 : day < 121 ? day + 61 : 200);

/** Monthly means at a place */
export function means(lat, lon, height = 100) {
  const sum = [0, 0, 0, 0, 0];
  let all = 0;
  for (const [a, b, h, t] of STATIONS) {
    const w = 1 / (hypot((lat - a) * 111, (lon - b) * 88) + 8) ** 2;
    all += w;
    t.forEach((v, k) => { sum[k] += w * (v + (h - height) * LAPSE); });
  }
  return sum.map(v => v / all);
}
/** Mean temperature of a day since 1 November */
export function dayMean(t, d) {
  if (d <= MIDDLES[0]) return t[0] + (MIDDLES[0] - d) * .22;
  for (let k = 1; k < 5; k++) if (d <= MIDDLES[k]) return t[k - 1] + (t[k] - t[k - 1]) * (d - MIDDLES[k - 1]) / (MIDDLES[k] - MIDDLES[k - 1]);
  return t[4] + (d - MIDDLES[4]) * .22;
}

/** Ice in cm so many metres from the shore on a day since 1 November */
export function thickness(t, d, shore) {
  if (d > 150) return 0;
  const need = START + DEEP * min(FAR, max(0, shore));
  let chill = 0;
  let grown = 0; // degree days since it froze over
  let ice = 0;
  for (let k = 0; k <= d; k++) {
    const v = dayMean(t, k);
    if (v < 0) {
      if (chill < need) chill -= v;
      else {
        grown -= v;
        ice = max(ice, GROW * sqrt(grown));
      }
    } else if (ice > 0) {
      ice = max(0, ice - MELT * v);
      grown = (ice / GROW) ** 2;
    } else chill = max(0, chill - v);
  }
  return ice;
}

/** Thickness by distance from the shore in steps of STEP metres, for the whole map of a place */
export const STEP = 20;
export function profile(lat, lon, height, d) {
  const t = means(lat, lon, height);
  return Array.from({ length: FAR / STEP + 1 }, (_, k) => thickness(t, d, k * STEP));
}
export function read(line, shore) {
  const k = min(line.length - 1.001, max(0, shore / STEP));
  const i = floor(k);
  return line[i] + (line[i + 1] - line[i]) * (k - i);
}
