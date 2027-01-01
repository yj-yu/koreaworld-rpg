// The load of the national grid at any hour, and what the sun and the wind take off it before a power station has to burn anything.
//   Anchors: 97.1 GW at 17:00 on 20 August 2024, the highest load so far, and 94.5 GW on 23 December 2022, the highest of a winter (Korea Power Exchange, newsis.com NISX20250808_0003284203).
//   Sun: at midday on 8 July 2025 it carried about a fifth of a load near 95 GW (v.daum.net 20250710204032422). Wind: the machines of public/data/nature/wind-farms.json.
//   ESTIMATED: the shape of a day and of a week, and how much a degree of heat or cold adds. A model of the usual pattern, not what the grid carries today.
const { max, min, sin, PI, floor } = Math,
  clamp = (v, a, b) => max(a, min(b, v));
/** Load of each hour of a mild working day as a share of BASE, from midnight */
const DAY = [0.86, 0.83, 0.81, 0.8, 0.81, 0.84, 0.89, 0.95, 1.03, 1.08, 1.09, 1.08, 1.03, 1.06, 1.08, 1.09, 1.1, 1.11, 1.1, 1.07, 1.04, 1.01, 0.97, 0.92];
const BASE = 62, // GW
  COOLING = 2.35, // GW a degree over 22
  HEATING = 1.05, // GW a degree under 14
  NOON_SUN = 19, // GW on a clear midday of early summer
  WIND = 1.9; // GW of all machines on the map, summed in tests/powersites.mjs
const SKY = { rain: 0.2, snow: 0.18, fog: 0.4, cloud: 0.55, clouds: 0.55 };
/** GW asked for at hour h (0 to 24) with tempC outside; dow 0 is Sunday, off a public holiday */
export function demandGw(h, dow, tempC, off = false) {
  const i = floor(((h % 24) + 24) % 24),
    f = (((h % 24) + 24) % 24) - i,
    day = DAY[i] * (1 - f) + DAY[(i + 1) % 24] * f,
    week = off || dow === 0 ? 0.8 : dow === 6 ? 0.88 : 1;
  return BASE * day * week + (max(0, tempC - 22) * COOLING + max(0, 14 - tempC) * HEATING) * (0.55 + 0.45 * day);
}
/** GW of all solar parks and roofs: rise and set in hours, mode the weather of the game */
export function solarGw(h, rise, set, mode) {
  if (h <= rise || h >= set) return 0;
  const long = clamp((set - rise) / 14.6, 0.6, 1); // the sun stands lower on a short day
  return NOON_SUN * long * sin(((h - rise) / (set - rise)) * PI) ** 1.3 * (SKY[mode] ?? 1);
}
/** GW of the wind farms for a wind of v m/s at 10 m: starts near 3 m/s, full near 12 and stops over 25 at the hub */
export function windGw(v) {
  const hub = max(0, v) * 1.35;
  return hub < 3 || hub > 25 ? 0 : WIND * clamp((hub ** 3 - 27) / (1728 - 27), 0, 1);
}
/** What is left for the stations that burn, split or store something, in MW */
export const residualMw = q => max(0, demandGw(q.h, q.dow, q.tempC, q.off) - solarGw(q.h, q.rise, q.set, q.mode) - windGw(q.wind)) * 1000;
