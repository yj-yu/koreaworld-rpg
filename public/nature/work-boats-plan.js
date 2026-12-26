// Boats at work on the sea farms: who works on which farm, in which months and hours, and where the boat lies. Pure numbers, no three.js.
//   Oysters: a raft with a winch, towed out by a small boat of 4.95 tons, lifts the ropes and washes the shells. The season runs from October to June, the rafts are
//   back in Tongyeong in the morning. Laver: a flat boat goes along under the net and cuts what hangs below. Abalone: a boat with a crane brings kelp as feed.
// Sources: boat, raft and time of return: Segye Ilbo 2025-11-25 (coast guard of Tongyeong). Season: Sidae 2026-10-22.
// ESTIMATED: how many farms are worked on a day, hours of the laver and abalone boats, how fast they get on, every single place.
import { LINES, NET, RAFT, chance } from './sea-farms-plan.js';

export const OYSTER = 0;
export const LAVER = 1;
export const ABALONE = 2;

const { sin, cos, min, max, PI } = Math;
/** farm -> work: kind of boat, piece it lies at, days of the year [from, to], hours [from, to], share of the farms, metres beside the middle of the piece */
export const WORK = {
  oyster: { boat: OYSTER, at: LINES, days: [285, 180], hours: [4.6, 9.4], share: .3, side: 25.4 },
  laver: { boat: LAVER, at: NET, days: [310, 105], hours: [6.5, 13.5], share: .24, side: 0 },
  abalone: { boat: ABALONE, at: RAFT, days: [0, 366], hours: [7.5, 14], share: .16, side: 7.4 },
};

/** Whether a day of the year lies in a season that may run over New Year */
export const within = ([from, to], day) => (from <= to ? day >= from && day <= to : day >= from || day <= to);

/** How far the work of the day has got, 0 to 1, or null outside its hours */
export function progress(work, hour) {
  const [a, b] = work.hours;
  return hour >= a && hour <= b ? (hour - a) / (b - a) : null;
}

export const NETS = 7; // metres from net to net, as sea-farms-shapes.js draws them
/** The laver boat: up one net and down the next */
function underNet(p, share, seed) {
  const n = max(1, Math.floor(p.l / NETS));
  const turn = min(n - 1, Math.floor(share * n));
  const way = turn % 2 ? -1 : 1;
  const a = (turn + .5) * NETS - p.l / 2;
  const b = (share * n - turn - .5) * (p.w - 14) * way;
  const [c, s] = [cos(p.yaw), sin(p.yaw)];
  return { kind: LAVER, x: p.x + a * c + b * s, z: p.z - a * s + b * c, yaw: p.yaw - way * PI / 2, seed, turn };
}

/**
 * The boat of a block: { kind, x, z, yaw, seed }, or null. farm: its kind, pieces: what floats there (sea-farms-plan.js), day: number of the day, so that
 * other farms are worked tomorrow. share: how far the day has got
 */
export function boatAt(i, j, farm, pieces, season, day, hour) {
  const work = WORK[farm];
  if (!work || !within(work.days, season)) return null;
  const share = progress(work, hour);
  if (share === null || chance(i, j, day % 997 + 400) > work.share) return null;
  const places = pieces.filter(p => p.kind === work.at);
  if (!places.length) return null;
  const seed = chance(i, j, day % 997 + 401);
  if (work.boat === LAVER) return underNet(places[Math.floor(seed * places.length)], share, seed);
  // two pieces a day, one after the other
  const turn = share < .5 ? 0 : 1;
  const p = places[Math.floor(seed * places.length + turn) % places.length];
  const on = share * 2 - turn;
  const side = chance(i, j, day % 997 + 402) < .5 ? -1 : 1;
  const a = (on - .5) * max(0, p.l - 16) * side;
  const b = work.side * side;
  const [c, s] = [cos(p.yaw), sin(p.yaw)];
  return { kind: work.boat, x: p.x + a * c + b * s, z: p.z - a * s + b * c, yaw: p.yaw + (side < 0 ? PI : 0), seed, turn };
}
/** Points under a boat that must be water: its four corners with a little room */
export function corners({ x, z, yaw }) {
  const [c, s] = [cos(yaw), sin(yaw)];
  return [[-8, -4], [8, -4], [8, 7], [-8, 7]].map(([a, b]) => [x + a * c + b * s, z - a * s + b * c]);
}
/** Light of the deck lamps, 0 to 1, by the darkness of the hour */
export const lamps = glow => max(0, min(1, (glow - .15) / .35));
