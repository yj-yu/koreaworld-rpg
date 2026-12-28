// When and where squid boats work at night: pure rules, drawn by squid-boats.js.
//   Boats leave before dusk, light up on the grounds until dawn and stay in port in a storm. Under a bright moon the lamps draw few squid, so most stay home round full moon.
//   East Sea from summer to midwinter, West Sea in high summer, squid and cuttlefish off Jeju from early summer to autumn.
//   Lamps: at most 141 kW on a boat above 70 t, 81 kW below 10 t (Ministry of Oceans and Fisheries, 어업의 허가 및 신고 등에 관한 규칙 별표 1).
//   ESTIMATED: the grounds, how many boats go out, where each one drifts.
const { sin, cos, PI, floor, round, abs, min, max } = Math;

/** [name, latitude, longitude, radius km, boats in the best month, first and last month of the season] */
export const GROUNDS = [
  ['Goseong, Sokcho', 38.28, 128.78, 9, 14, 7, 1], ['Yangyang, Jumunjin', 37.98, 128.98, 9, 14, 7, 1], ['Gangneung, Donghae', 37.68, 129.24, 9, 13, 7, 1],
  ['Samcheok', 37.33, 129.46, 8, 11, 7, 1], ['Uljin', 36.95, 129.60, 9, 12, 8, 1], ['Yeongdeok', 36.45, 129.62, 9, 12, 9, 2], ['Guryongpo', 35.98, 129.76, 9, 15, 9, 2],
  ['Ulsan', 35.45, 129.62, 8, 10, 10, 2], ['Ulleungdo, north', 37.66, 130.88, 7, 14, 7, 1], ['Ulleungdo, south', 37.34, 130.88, 7, 11, 7, 1],
  ['Taean', 36.72, 125.95, 9, 12, 7, 9], ['Jeju, north', 33.63, 126.45, 8, 15, 6, 10], ['Seogwipo', 33.17, 126.45, 8, 13, 6, 10], ['Chagwido', 33.32, 126.05, 7, 10, 6, 10],
];
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const MONTH = 29.530588853 * 864e5;

/** Share of the moon that is lit, 0 to 1 */
export const moonlight = ms => (1 - cos(((ms - NEW_MOON) % MONTH) / MONTH * 2 * PI)) / 2;
/** 0 out of season to 1 in its middle months. month: 1 to 12 */
export function season(from, to, month) {
  const length = (to - from + 12) % 12 + 1;
  const at = (month - from + 12) % 12;
  if (at >= length) return 0;
  return length < 3 ? 1 : at === 0 || at === length - 1 ? .5 : 1;
}
/** How many of the lamps burn at an hour of the day: from half past six to five in the morning */
export function lit(hour) {
  const h = (hour + 12) % 24; // noon is 0
  return max(0, min(1, (h - 6.5) / .7, (17 - h) / .5));
}
const draw = (a, b, c) => { const v = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - floor(v); };

/** Night of the fleet: the evening it left. After midnight it is still the night before */
export const nightOf = ms => floor((ms + 9 * 36e5 - 12 * 36e5) / 864e5);

/**
 * Boats of a ground at a moment: [{ x, z, yaw, tons, k }], k steady through the night. weather: mode of the game.
 * They drift some hundred metres in an hour with the current, nets of light behind a sea anchor.
 */
export function fleet(ground, index, ms, weather, xz) {
  const [, lat, lon, km, most, from, to] = ground;
  if (weather === 'storm') return [];
  const night = nightOf(ms);
  // The season belongs to the evening of departure, even at a month boundary.
  const month = new Date(night * 864e5).getUTCMonth() + 1;
  const moon = moonlight(night * 864e5 + 15 * 36e5); // at midnight in Korea
  const calm = weather === 'rain' || weather === 'snow' ? .6 : 1;
  const n = round(most * season(from, to, month) * calm * (1 - .75 * max(0, moon - .6) / .4) * (.7 + .5 * draw(night, index, 1)));
  const [cx, cz] = xz(lat, lon);
  // the squid move, and the fleet with them
  const a0 = draw(night, index, 2) * 2 * PI;
  const off = km * 350 * draw(night, index, 3);
  const hours = ((ms / 36e5 + 9 + 12) % 24);
  const drift = 260 * (hours - 12);
  const way = a0 + PI / 3;
  return Array.from({ length: n }, (_, k) => {
    const a = 2.399963 * k + draw(night, index, 9);
    const r = km * 620 * ((k + .6) / most) ** .5 * (.85 + .3 * draw(night, index * 31 + k, 4));
    return {
      x: cx + off * cos(a0) + r * cos(a) + drift * cos(way),
      z: cz + off * sin(a0) + r * sin(a) + drift * sin(way),
      yaw: way + (draw(night, k, index + 5) - .5) * .8,
      tons: [9, 29, 45, 79][floor(4 * draw(k, index, 6))],
      k,
    };
  });
}
/** Lamps of a boat in kW, the legal limit for its size */
export const kilowatts = tons => tons < 10 ? 81 : tons < 20 ? 102 : tons < 50 ? 120 : tons < 70 ? 132 : 141;
/** Whether any boat of a ground can come within `seen` metres of a point */
export const within = (ground, xz, px, pz, seen) => {
  const [x, z] = xz(ground[1], ground[2]);
  return abs(x - px) < seen + ground[3] * 1400 && abs(z - pz) < seen + ground[3] * 1400;
};
