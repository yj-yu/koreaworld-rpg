// When the rides are open, and what a place looks like when it is not. Hours of 2026 as the places publish them (Korea Tourism Organization, visitkorea.or.kr):
//   amusement parks 10:00 to 18:00 (Gwangju) and to 19:00 or 21:00 (Gwacheon), luge tracks 10:00 to 18:00, sledge slopes 10:00 to 17:00 from late December to the
//   middle of February (Gimpo: 24 December to 14 February, the Han River parks: 31 December to 14 February).
//   ESTIMATED: parks close at 21:00 from April to October and at 18:00 in the other months; outdoor pools are open from June to the middle of September, are
//   empty after that, and lie under a cover from December to February.
const OPENS = 10;
const day = (month, date) => [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][month - 1] + date - 1; // number of a day of the year, 0 is 1 January
const [APRIL, NOVEMBER] = [day(4, 1), day(11, 1)];
const WATER = [day(6, 1), day(9, 15)];
const COVER = [day(12, 1), day(3, 1)];
const ICE = [day(11, 1), day(3, 15)]; // the sliding centre is frozen, ESTIMATED
const SNOW = [day(12, 20), day(2, 20)];

export const parkCloses = d => (d >= APRIL && d < NOVEMBER ? 21 : 18);
export const parkOpen = env => env.hour >= OPENS && env.hour < parkCloses(env.day);

/** 'open', 'empty' or 'covered' */
export const poolState = d => (d >= WATER[0] && d <= WATER[1] ? 'open' : d >= COVER[0] || d < COVER[1] ? 'covered' : 'empty');

/** 'snow', 'mat' or 'off' */
export const slopeState = (d, mat) => (d >= SNOW[0] || d <= SNOW[1] ? 'snow' : mat ? 'mat' : 'off');

const WET = new Set(['pool', 'slide', 'shades', 'tower', 'play']);
const LIT = new Set(['wheel', 'drop', 'ship', 'carousel', 'swing', 'bumper', 'cups', 'train', 'gate', 'stall', 'lights', 'station', 'cars']);

/** What of the season and hour a kind shows: its site is built anew when this changes */
export function stateOf(site, env) {
  if (WET.has(site.kind)) return poolState(env.day);
  if (site.kind === 'slope') return slopeState(env.day, site.mat);
  if (site.kind === 'ice') return env.day >= ICE[0] || env.day <= ICE[1] ? 'ice' : 'dry';
  if (site.kind === 'carpet') return slopeState(env.day, 1);
  return LIT.has(site.kind) ? (parkOpen(env) ? 'lit' : 'dark') : 'same';
}
