// The drone show over Gwangalli beach in Busan: days, hours, themes, the timing of a photograph. Pure.
//   Every Saturday, two showings of about 12 minutes: 19:00 and 21:00 from October to February, 20:00 and 22:00 from March to September, free;
//   not in rain or strong wind (busan.go.kr/eng/bsnews01/1766064 of 3 December 2026 and bsevents/1713160). About 1,100 drones, up to 3,000 on
//   feast days (ktriptips.com/kor/festival/2786391, 8 July 2026). 31 December 2026: once at 23:50 with 3,000, the countdown (bsnews01/1766064).
//   The real pictures have themes and characters of others: the ones here are invented (figures.js). A showing is told in STEP.fly + STEP.stay
//   seconds a figure instead of 12 minutes. Place and height over the bay are estimates from the beach.
const winter = m => m >= 10 || m <= 2, eve = d => d.md === '1231', sat = d => d.dow === 6 && !eve(d);
const at = (id, from, on) => ({ id, from, to: from + .2, on });
export const PROGRAMME = [
  at('w19', 19, d => sat(d) && winter(d.m)), at('w21', 21, d => sat(d) && winter(d.m)), at('s20', 20, d => sat(d) && !winter(d.m)), at('s22', 22, d => sat(d) && !winter(d.m)),
  { id: 'count', from: 23 + 50 / 60, to: 24, on: eve }, { id: 'year', from: 0, to: .15, on: d => d.md === '0101' },
];
export const MOST = 3000;
export const drones = id => (id === 'count' || id === 'year' ? MOST : 1100);
export const STEP = { fly: 5, stay: 11 };
export function pictures(id, day) {
  if (id === 'count') return ['bridge', 'whale', `n${day.y}`, 'heart']; if (id === 'year') return [`n${day.y}`, 'sheep', 'sun', 'gull'];
  return day.m === 12 ? ['tree', 'gift', 'snowman', 'heart', 'bridge'] : winter(day.m) ? ['snowman', 'gull', 'bridge', 'sun'] : ['gull', 'whale', 'bridge', 'heart', 'sun'];
}
export const seconds = list => list.length * (STEP.fly + STEP.stay) + 4;
/** which figure flies at second t: { i, t: seconds since it began }, i -1 before and after */
export function turnOf(list, t) { const one = STEP.fly + STEP.stay, i = Math.floor(t / one); return t < 0 || i >= list.length ? { i: -1, t: 0 } : { i, t: t - i * one }; }
/** A picture taken at second t: 'blur' while they still fly, 'ok' while the figure stands, 'none' without one */
export function snap(list, t) { const n = turnOf(list, t); return n.i < 0 ? 'none' : n.t < STEP.fly + .6 ? 'blur' : 'ok'; }

// The beach: landmark beach-busan-gwangalli of this repository. The show stands over the water in front of it, the bridge lies behind
export const LAT = 35.153903, LON = 129.1201187;
export const SHOW = { x: 190, z: 250 }, WATCH = { x: 12, z: 14 }, STAND = { x: 2, z: -9 };          // metres east and south
export const VIEW = Math.atan2(SHOW.x - WATCH.x, SHOW.z - WATCH.z);
