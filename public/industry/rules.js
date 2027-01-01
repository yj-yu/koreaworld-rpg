// When an industrial plant works, and how much of it shows: shifts and holidays of the yards, cranes in a gale, plumes in cold air, flares, coke pushes.
//   Law: outdoor crane work stops at gusts over 15 m/s for lifting gear and the cranes are tied down over 30 m/s (rules on occupational safety standards, articles 37 and 140);
//   the game's wind is a ten minute mean, so GALE is that divided by a gust factor near 1.4 as in public/traffic-ext/harbour-yards.js.
//   Steel works and refineries run round the clock; shipyards by day shift with overtime and a common summer holiday round the first of August.
//   ESTIMATED: every share below. It is a model of the usual pattern, not the state of a real plant today.
import { hash } from '../nature/kit.js';
const { max, min, floor, sin, PI } = Math,
  clamp = (v, a, b) => max(a, min(b, v));
export const GALE = 11,
  TIED = 21;
/** Share of the shipyard at work: h hour, dow 0 Sunday, md (d.getUTCMonth() + 1) * 100 + day, off a public holiday */
export function yardWork(h, dow, md, off = false) {
  if (off || (md >= 730 && md <= 811)) return 0.03;
  const day = (h >= 8 && h < 12) || (h >= 13 && h < 17) ? 1 : h >= 12 && h < 13 ? 0.15 : h >= 17 && h < 20 ? 0.5 : h >= 7 && h < 8 ? 0.3 : 0.12;
  return day * (dow === 0 ? 0.1 : dow === 6 ? 0.4 : 1);
}
export const cranes = (work, wind) => (wind >= GALE ? 0 : work);
// The [height, volume] model in data/industry/sites.json unique to Pohang No. 1.
// POSCO Newsroom, 29 December 2021: the furnace was shut down. Keep the structure and safety lights.
export const retiredBlast = ([h, volume]) => h === 90 && volume === 1660;
export const blastScale = ([, volume]) => Math.cbrt(volume / 5500);
/** Visible length of a wet plume, 0.15 to 1: water vapour shows longer in cold and damp air */
export const plume = (t, rh = 60) => clamp(0.25 + (18 - t) * 0.032 + (rh - 60) * 0.006, 0.15, 1);
/** Flame on a flare tip, 0.1 to 1: a pilot flame, and now and then an hour of burning off */
export function flame(seed, hours) {
  const at = i => (hash(seed, i, 71) < 0.05 ? 0.55 + 0.45 * hash(seed, i, 5) : 0.1 + 0.1 * hash(seed, i, 9)),
    i = floor(hours),
    f = hours - i,
    k = f * f * (3 - 2 * f);
  return at(i) * (1 - k) + at(i + 1) * k;
}
/** Steam cloud of the quenching tower: about 50 s after every push, one push in some 11 minutes */
export function quenching(seed, s) {
  const t = (s + hash(seed, 3) * 660) % 660;
  return t < 50 ? sin((t / 50) * PI) ** 0.5 : 0;
}
/** How dark it is, 0 by day to 1 at night, half an hour either side of sunrise and sunset. The street lamps say nothing here: many plants have none near */
export const dark = (h, rise, set) => 1 - clamp(min(h - rise, set - h) * 1.2 + 0.45, 0, 1);
/** Everything the drawing needs, once a second. g: the game, now: ms */
export function stateOf(g, now, holiday) {
  const d = new Date(now + 324e5),
    W = g?.weather,
    L = W?.liveData,
    h = g?.clockH?.() ?? d.getUTCHours(),
    dow = d.getUTCDay(),
    work = yardWork(h, dow, (d.getUTCMonth() + 1) * 100 + d.getUTCDate(), holiday);
  return { work, plume: plume(L?.tempC ?? 12, W?.rh ?? 60), hours: (now + 324e5) / 36e5 };
}
