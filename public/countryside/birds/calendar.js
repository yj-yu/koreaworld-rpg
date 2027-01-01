// When the birds are here and where they are by the clock. Pure rules, used by index.js and the bake.
//   Seasons: white-naped cranes reach Junam on 25 October and leave from late February (city of Changwon, 24 February 2026); shorebirds pass in spring and autumn (NIBR 2024).
//   Baikal teal rest on the water by day, leave after sunset for the rice fields and are back before dawn (Birds Korea, Key Facts, 28 January 2025).
//   ESTIMATED: the exact minutes of every routine and the dates of the other kinds.

const { floor, max, min } = Math;
const KST = 324e5;

/** First birds, full number, end of the full number, last birds: months with a fraction, 10.5 is the middle of October. More than one stay a year is possible */
export const SEASONS = {
  teal: [[10.4, 12, 2.3, 3.3]],
  whitefront: [[9.8, 11.2, 2.6, 3.7]],
  bean: [[9.8, 11.2, 2.6, 3.6]],
  swan: [[10.8, 12.3, 2.7, 3.7]],
  whitenaped: [[10.7, 12, 2.7, 3.7]],
  redcrowned: [[10.9, 12.2, 2.7, 3.7]],
  spoonbill: [[3.6, 4.6, 9.3, 10.9]],
  dunlin: [[4.05, 4.6, 5.5, 5.95], [8.05, 8.6, 9.6, 9.97]],
  knot: [[4.05, 4.5, 5.4, 5.95], [8.05, 8.4, 9.4, 9.97]],
};

/** Month with its fraction in Korea, 1 to 13 */
export function monthOf(ms) {
  const d = new Date(ms + KST);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth();
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return m + 1 + (d.getUTCDate() - 1 + d.getUTCHours() / 24) / days;
}

/** Share of the winter's or the passage's birds that are here, 0 to 1 */
export function present(seasons, month) {
  let most = 0;
  for (const [first, full, end, last] of seasons) {
    const after = m => (m - first + 12) % 12;
    const at = after(month);
    if (at >= after(last)) continue;
    most = max(most, min(1, at / after(full), (after(last) - at) / (after(last) - after(end))));
  }
  return most;
}

/** Whether hour h lies between two hours of a day, also over midnight */
export const during = (h, from, to) => (h - from + 48) % 24 < (to - from + 48) % 24;

export const ROOST = 0;
export const FIELD = 1;
export const CLOUD = 2;

/**
 * Where a flock wants to be. q: 0 to 1, whether it is among the first or the last to go; sun: { rise, set } in hours; tide: 0 lowest to 1 highest water.
 * In 'dusk' the whole lake rises within a few minutes, about 20 minutes after sunset, turns over the water and is gone 40 minutes after it.
 */
export function placeAt(routine, q, hour, sun, tide = 0) {
  switch (routine) {
    case 'geese': return during(hour, sun.rise - .35 + q, sun.set - .15 + .85 * q) ? FIELD : ROOST;
    case 'cranes': return during(hour, sun.rise + .8 * q, sun.set - .7 + .9 * q) ? FIELD : ROOST;
    case 'swans': return during(hour, 12.5 + 2 * q, sun.set + .1 + .4 * q) ? FIELD : ROOST;
    case 'dusk':
      if (during(hour, sun.set + (20 + 4 * q) / 60, sun.set + (36 + 4 * q) / 60)) return CLOUD;
      return during(hour, sun.set + (36 + 4 * q) / 60, sun.rise - 1.2 + .3 * q) ? FIELD : ROOST;
    case 'tide': return tide < .5 + .12 * q ? FIELD : ROOST;
    default: throw new Error('no routine ' + routine);
  }
}

/** Whether birds that stand feed and walk about: by day. Teal feed at night, waders and spoonbills whenever the mud is bare */
export function awake(routine, hour, sun) {
  if (routine === 'tide' || routine === 'dusk') return true;
  return during(hour, sun.rise - .5, sun.set + .5);
}

/** A steady number 0 to 1 for a pair of whole numbers */
export function draw(a, b) {
  const v = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453;
  return v - floor(v);
}
