// What a coaster can do: speed from height and losses, and what its riders feel. Everything here is computed, nothing measured.
//   The limits are ESTIMATED: they are those of a family coaster and stay well inside what EN 13814 and ASTM F2291 allow for a short time. A train that
//   comes to rest on a hill, or a speed whose square is below zero, is what the search in profile.mjs has to avoid.
import { BRAKED, G, LIFT, ROLL, after } from '../../../../public/grounds/rides/coaster/physics.js';

export { BRAKED, G, LIFT, after };
export const LIMITS = {
  up: 4.6,    // g pressed into the seat
  down: -.3,  // g out of it
  side: 1.35, // g across, with the bank of the track
  slow: 3.2,  // m/s on the top of a hill
  bank: 72 * Math.PI / 180,
  roll: .15,  // radians of bank for each metre of track
};

/** Bank and what is felt: rise: slope of the track, over: its bend upwards for each metre of way, turn: its bend across in the plan */
export function felt(v2, rise, over, turn) {
  const cos = 1 / Math.sqrt(1 + rise * rise);
  const up = cos + v2 * over * cos ** 3 / G;
  const side = v2 * turn * cos * cos / G;
  const bank = Math.max(-LIMITS.bank, Math.min(LIMITS.bank, Math.atan2(side, Math.max(.4, up))));
  return { bank, up, side };
}
/** The same two in the frame of a banked seat */
export const banked = ({ up, side }, bank) => ({ up: up * Math.cos(bank) + side * Math.sin(bank), side: side * Math.cos(bank) - up * Math.sin(bank) });

/**
 * A vertical loop whose middle is `wide` metres across, as the map shows it from above: tight on top, wide at its foot, so that the push at its foot stays bearable.
 * { points: [[along, up, turned]], long, high, foot and top radius, on: metres from its start to its end }
 */
export function loopOf(wide) {
  const [n, ratio] = [96, 2.4];
  const radius = t => 1 + (ratio - 1) * ((1 + Math.cos(t)) / 2) ** 2;
  const P = [[0, 0, 0]];
  let long = 0;
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n * 2 * Math.PI;
    const d = radius(t) * 2 * Math.PI / n;
    long += d;
    P.push([P[i][0] + Math.cos(t) * d, P[i][1] + Math.sin(t) * d, (i + 1) / n * 2 * Math.PI]);
  }
  const k = wide / (Math.max(...P.slice(0, n / 2).map(p => p[0])) - Math.min(...P.slice(n / 2).map(p => p[0])));
  return { points: P.map(([a, b, t]) => [a * k, b * k, t]), long: long * k, high: P[n / 2][1] * k, foot: ratio * k, top: k, on: P[n][0] * k };
}

/** Speed squared at the foot of a loop between which it is ridden within the limits: { least, most } */
export const rides = loop => ({
  least: 2 * G * loop.high + 2 * ROLL * G * loop.long + .9 * G * loop.top,
  most: (LIMITS.up + .2 - 1) * G * loop.foot,
});
