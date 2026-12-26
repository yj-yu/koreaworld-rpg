// What hangs at the houses of a village and when, and which houses burn wood. Pure rules, day of the year 1 to 366.
// Sources: persimmons are peeled from the middle of October to the middle of November and dry 50 to 80 days, Sangju makes 60 % of them (Maeil Shinmun
//   2013-10-17, 2020-11-15). Radish greens of Yanggu are cut from the end of October and dry about 60 days (Kukinews 2025-10-16). Soybean blocks are made
//   in November (Ministry of Food and Drug Safety), the sauce is set after the first full moon. 4.3 % of the households of rural townships heat with a
//   wood boiler (census of 2020 in KREI, heating of rural people); Gwangyang, Cheongyang, Gokseong, Gimcheon and Gumi have the most to the
//   square kilometre (National Institute of Forest Science, 2026-04).
// ESTIMATED: the share of houses that hang something, the counties next to Sangju, twice the wood boilers in those five, the hours of the fire.
const PERSIMMON = new Set(['상주시', '영동군', '산청군', '함양군', '완주군', '청도군']);
const GREENS = new Set(['양구군', '인제군', '화천군']);
const SAUCE = new Set(['순창군', '정선군', '파주시']);
const WOOD = new Set(['광양시', '청양군', '곡성군', '김천시', '구미시']);
const SOUTH = 37.2; // latitude up to which persimmons ripen in every yard

const within = (day, from, to) => (from <= to ? day >= from && day <= to : day >= from || day <= to);

/** Shares of the houses that hang persimmons, soybean blocks and radish greens on this day */
export function hanging(day, county, lat) {
  return {
    persimmon: within(day, 291, 20) ? (PERSIMMON.has(county) ? .4 : lat < SOUTH ? .06 : 0) : 0,
    meju: within(day, 324, 50) ? (SAUCE.has(county) ? .25 : .1) : 0,
    greens: within(day, 303, 31) ? (GREENS.has(county) ? .5 : .13) : 0,
  };
}

/** What a house with the draw 0 to 1 hangs: 'persimmon', 'meju', 'greens' or '' */
export function hung(draw, shares) {
  let left = draw;
  for (const kind in shares) {
    if (left < shares[kind]) return kind;
    left -= shares[kind];
  }
  return '';
}

/** How far persimmons have dried: 0 bright orange on the day they are hung, 1 dark after two months */
export const dried = day => Math.min(1, ((day - 291 + 366) % 366) / 65);

export const woodShare = county => .043 * (WOOD.has(county) ? 2 : 1);

/** How strongly the wood boilers smoke, 0 to 1: cold evenings and early mornings. tempC: null where the game has no weather */
export function fire(hour, tempC, day) {
  const cold = Number.isFinite(tempC) ? Math.max(0, Math.min(1, (8 - tempC) / 8)) : within(day, 320, 75) ? .8 : 0;
  const lit = within(hour, 17, 22.5) ? 1 : within(hour, 5, 8.5) ? .75 : .12;
  return cold * lit;
}
