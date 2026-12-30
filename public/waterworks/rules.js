// When a dam or weir lets water go, and the notice it gives before. Pure: no page, no three.js.
// Sources
//   flood season 21 June to 20 September (Ministry of Environment, etoday.co.kr/news/view/2437336); limits of the level in that season: public/data/waterworks
//   the opening is announced a day before, neighbours are told 3 hours before it starts, sirens, loudspeakers and voice warn the river side
//     (korea.kr policyBriefingView 156507337; 보 관리규정, articles 9 and 16); a weir opens its gates when the water passes the upper limit
//   run of the river dams open every rainy spell while the large lakes hold the water back for years: Hwacheon once in three years, Andong after seventeen
//     (energy-news.co.kr 71950, ynenews.kr 10079)
//   the weirs of the Geum and Yeongsan stand open for years or from June to October against algae: sources in public/data/waterworks/weirs.json
// ESTIMATED: every share, chance and delay below. The game has no gauge of the rivers: rain over the player stands for rain over the basin. It is a model, not the
//   state of a real dam today, and the three hours of the notice pass in NOTICE seconds.
import { hash } from '../nature/kit.js';

const { max, min, ceil, sqrt, abs } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
export const NOTICE = 45; // seconds from the first notice to the siren
export const SIREN = 18; // seconds of siren and voice before the first gate moves
const RATE = .035; // share of the way a gate moves in a second. ESTIMATED, some twenty times faster than the real hoists

export const inFloodSeason = ({ month, date }) => month * 100 + date >= 621 && month * 100 + date <= 920;

/** Rain over the basin, 0 to 1, from the weather of the game */
export function rainOf(mode) {
  if (mode === 'storm' || mode === 'typhoon') return 1;
  return mode === 'rain' ? .5 : 0;
}

/** Share of the gates' full opening that the operator wants now, 0 to 1. key: number of the day */
export function wanted(work, { rain, month, date, key, seed, ebb = 0 }) {
  if (work.open) return 1;
  if (work.openFrom && month * 100 + date >= work.openFrom[0] && month * 100 + date <= work.openFrom[1]) return 1;
  if (work.type === 'barrage') return ebb > 0 ? clamp(.25 + ebb * .3 + rain * .4, 0, 1) : 0; // out at low tide, shut against the sea
  const flood = inFloodSeason({ month, date });
  if (work.type === 'weir') return rain >= 1 || rain && flood ? .3 + .6 * rain * (flood ? 1 : .6) : 0;
  if (!work.gates && work.spill !== 'free') return 0; // no gates known: it only runs over in a flood that the game does not have
  if (work.use === 'run') return rain ? (flood ? .25 + .65 * rain : rain >= 1 ? .2 : 0) : 0;
  // a large lake: only in the flood season, in a storm, and not every time
  if (!flood || !rain) return 0;
  const draw = hash(seed, key, 5);
  if (rain >= 1) return draw < .7 ? .35 + .4 * draw : 0;
  return draw < .2 ? .2 : 0;
}

/** Order in which the gates of a row are drawn: from the middle outwards, so the river below is loaded evenly */
export function order(n) {
  const mid = (n - 1) / 2;
  return Array.from({ length: n }, (_, i) => i).sort((a, b) => abs(a - mid) - abs(b - mid) || a - b);
}
/** Opening of every gate for a wanted share: a few gates part way rather than all of them a crack */
export function spread(share, n, out = []) {
  const count = share >= .99 ? n : ceil(n * sqrt(share) * .8);
  const each = share >= .99 ? 1 : clamp(share * n / max(1, count), 0, 1);
  order(n).forEach((g, k) => { out[g] = share > 0 && k < count ? each : 0; });
  return out;
}

/** Steps of a release: shut, notice, siren, open. step(dt, share) -> what has just begun: 'notice', 'siren', 'open', 'shut' or '' */
export function createRelease(n, { running = false } = {}) {
  let state = 'shut';
  let left = 0;
  let first = true;
  const target = new Array(n).fill(0);
  let aim = 0; // the share that target stands for
  const at = new Array(n).fill(0);
  return {
    at,
    get state() { return state; },
    get share() { let sum = 0; for (const v of at) sum += v; return sum / max(1, n); },
    step(dt, share) {
      let news = '';
      if (first) { // the player comes in the middle of it
        first = false;
        if (share && running) { state = 'open'; aim = share; spread(share, n, at); spread(share, n, target); }
      }
      if (state === 'shut' && share) { state = 'notice'; left = NOTICE; news = state; }
      else if ((state === 'notice' || state === 'siren') && !share) { state = 'shut'; news = 'shut'; }
      else if (state === 'notice' && (left -= dt) <= 0) { state = 'siren'; left = SIREN; news = state; }
      else if (state === 'siren' && (left -= dt) <= 0) { state = 'open'; news = state; }
      else if (state === 'open' && !share) { state = 'shut'; news = 'shut'; }
      const goal = state === 'open' ? share : 0;
      if (goal !== aim) { aim = goal; spread(goal, n, target); }
      for (let i = 0; i < n; i++) at[i] += clamp(target[i] - at[i], -RATE * dt, RATE * dt);
      return news;
    },
  };
}

/** Water through the gates in m3/s: an opening under a head, never more than the documented capacity of the spillway. ESTIMATED: coefficient 0.6 */
export function discharge(outlets, at, capacity = Infinity) {
  let q = 0;
  outlets.forEach(({ w, full: h }, i) => { const a = h * at[i]; if (a > 0) q += .6 * w * a * sqrt(2 * 9.81 * max(.5, h - a / 2)); });
  return min(capacity, q);
}

/** Share of the turbines at work. Large lakes follow the demand of the day, run of the river plants and weirs run through. ESTIMATED */
export function turbines(work, hour, rain) {
  if (!(work.mw || work.kw)) return 0;
  if (work.use === 'run' || work.kw) return clamp(.45 + rain * .5, 0, 1);
  return hour >= 9 && hour < 12 || hour >= 13 && hour < 21 ? .7 : .12;
}
