// The round of a wood kiln: pots are thrown and dried, the kiln is loaded, fired by day and night, cooled and opened. Pure rules.
// Sources
//   Celadon at Gangjin: lit at 10 h, 40 hours without a break, more than 1,300 degrees, cooled for more than a week, opened on the 13th day (news.tf.co.kr 1972639)
//   Fire goes from the fire box through holes in the wall into the first chamber and from each chamber into the next (encykorea E0000156)
//   Onggi: drying fire to 200 degrees for two days or more, middle fire to 500 or 600 for four days, great fire of 800 to 1,100, last the fire through the side holes
//     (koreascience JAKO201564750652183); a week in all, 1,200 degrees, kiln 20 m long, 2 m wide, 1.8 m high (m.go.seoul.co.kr 2015-07-13)
//   Colour of the heat: dark red at 700 degrees, bright red at 900, orange at 1,000, yellow at 1,300 (brunch.co.kr/@even404/11)
// ESTIMATED: that a kiln is fired every four weeks (onggi every eight), so that a visitor meets a fire more often than in truth, when; how long each chamber is
//   stoked, the curves of the heat.
import { hash, mix } from '../../nature/kit.js';

const { exp, floor, max, min } = Math;
const HOUR = 36e5;
const DAY = 24 * HOUR;
const AIR = 15; // degrees
const COOLING = 46; // hours in which the heat above the air falls to a third

/** cycle, opened: days; front: hours of fire in the fire box, side: hours at every pair of side holes; steps: [hours, degrees at the fire box] */
export const KILNS = {
  kiln: { cycle: 28, opened: 12, chambers: 4, front: 24, side: 4, top: 1300, steps: [[0, AIR], [8, 350], [16, 900], [24, 1250], [40, 1300]] },
  onggi: { cycle: 56, opened: 15, chambers: 8, front: 148, side: 2.5, top: 1200, steps: [[0, AIR], [48, 200], [144, 600], [156, 1100], [168, 1200]] },
};
export const lasts = kind => KILNS[kind].front + KILNS[kind].side * KILNS[kind].chambers;

function along(steps, h) {
  const k = steps.findIndex(([at]) => at > h);
  if (k < 0) return steps.at(-1)[1];
  const [[h0, t0], [h1, t1]] = [steps[k - 1], steps[k]];
  return t0 + (t1 - t0) * (h - h0) / (h1 - h0);
}

/** seed: fixed for the place. Answers { phase: 'make' | 'load' | 'fire' | 'cool' | 'open', hours since the fire was lit, chamber: that is stoked from the side or 0, heat } */
export function firingAt(kind, seed, now) {
  const k = KILNS[kind];
  const round = k.cycle * DAY;
  const since = now + 9 * HOUR - 10 * HOUR - floor(hash(seed, 1, 611) * k.cycle) * DAY; // lit at ten in Korea
  const hours = (since % round + round) % round / HOUR;
  const end = lasts(kind);
  const phase = hours < end ? 'fire' : hours < k.opened * 24 ? 'cool' : hours < (k.opened + 1) * 24 ? 'open' : hours < (k.cycle - 1) * 24 ? 'make' : 'load';
  const chamber = phase === 'fire' && hours >= k.front ? 1 + floor((hours - k.front) / k.side) : 0;
  const heat = phase === 'fire' ? along(k.steps, hours) : phase === 'cool' ? AIR + (k.top - AIR) * exp((end - hours) / COOLING) : AIR;
  return { phase, hours, chamber, heat };
}

/** Degrees in chamber c, 1 for the lowest: it is heated by those below until its own side holes are stoked */
export function chamberHeat(kind, { phase, hours, heat }, c) {
  if (phase !== 'fire') return heat;
  const { front, side, top } = KILNS[kind];
  const own = front + side * c; // when this chamber is done
  return hours >= own ? top : heat * max(0, min(1, 1 - .13 * (own - hours) / side));
}

const GLOW = [[550, [.12, .05, .04]], [700, [.42, .06, .03]], [900, [.86, .16, .05]], [1000, [1, .42, .08]], [1200, [1, .72, .25]], [1300, [1, .86, .45]]];
/** Colour of whatever is this hot */
export function glow(heat) {
  const k = GLOW.findIndex(([at]) => at > heat);
  if (k === 0) return GLOW[0][1];
  if (k < 0) return GLOW.at(-1)[1];
  const [[a, from], [b, to]] = [GLOW[k - 1], GLOW[k]];
  return mix(from, to, (heat - a) / (b - a));
}
/** Share of light it gives, 0 to 1 */
export const shine = heat => max(0, min(1, (heat - 550) / 600));
