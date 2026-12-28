// How loud a sound arrives, in decibels, and what the game makes of it. Pure numbers.
// Level falls by 6 dB for twice the distance, and the air takes more from high pitches: about 5 dB a kilometre at 1 kHz and 40 at 4 kHz on a summer day.
// ESTIMATED: what rain, wind and a car hide, and SQUEEZE: a loudspeaker cannot show 60 dB between a bell and a combine, so differences are made smaller.
const { hypot, log10, max, min, sqrt } = Math;

export const FAINT = 33; // dB: nothing below is played
const FULL = 70;         // dB that are played at an rms of LOUD
const LOUD = .1;
const SQUEEZE = .6;
export const MOST = .3;  // the largest gain. Buffers peak at .8, so that six voices at once stay below 1.5 before the master volume of .55

const mid = v => sqrt(v.band[0] * v.band[1]);
const air = hz => .005 * (hz / 1000) ** 1.5;

/** Level of a voice d metres away. strength 0 to 1: how keen it is */
export const levelAt = (v, d, strength = 1) => v.db + 10 * log10(max(1e-6, strength)) - 20 * log10(max(1, v.wide, d)) - air(mid(v)) * d;

/** What has to be exceeded in rain (0 to 1), wind (m/s) */
export const floorOf = m => FAINT + 12 * m.rain + 1.1 * max(0, m.wind - 4);

/** Gain for a buffer whose loud parts have the rms `loud` */
export const gainOf = (level, loud) => min(MOST, LOUD * 10 ** ((level - FULL) * SQUEEZE / 20) / loud);

/** Where a low pass has to stand for the air between */
export const airCut = d => min(18000, max(1500, 1600 * (6 / (.005 * max(1, d))) ** (2 / 3)));

/** -1 left to 1 right. right: [x, z] of the direction to the right of the listener. Wide sources come from all sides when near */
export function panOf(dx, dz, [rx, rz], wide = 1) {
  const d = hypot(dx, dz);
  const l = hypot(rx, rz) || 1;
  return d < .01 ? 0 : (dx * rx + dz * rz) / (d * l) * .85 * d / (d + 2 + wide);
}
