// The numbers that the shader reads: four texels for each part, then the clocks and the poses of the tracks. One texture of floats, filled when other machines are drawn and
// then left alone: from frame to frame only one number changes, the time.
//   part    0 place, yaw    1 seconds of a round, share of it at second 0, first and last second at which a round may begin    2 clock: first texel (-1: none), steps; path: first
//           texel, keys    3 ahead, 1 loop + 2 once, -, -
//   clock   for each step the number a, b, c, d of a + b t + c t2 + d t3
//   path    for each key place and stretch, then the quaternion
const { floor, max, min } = Math;
export const WIDE = 256;
export const HIGH = 128;
export const PARTS = 512;      // parts at most
export const PER_PART = 4;
export const ROOM = WIDE * HIGH - PARTS * PER_PART; // texels for tracks
export const LONG = 1000;      // seconds after which the table is written with a new second 0, so that 32 bits are enough

const fract = v => v - floor(v);
const FAR = 1e8; // seconds from the zero of the table: as good as never, and small enough for 32 bits
const clip = v => max(-FAR, min(FAR, v));

/** What of a part changes with the hour: { begin, until } as seconds of the world */
export function timesOf(plan, part, zero, begin, until) {
  if (plan.once) return [plan.cycle, 0, clip(begin - zero), FAR];
  return [plan.cycle, fract(fract(zero / plan.cycle) + part.shift), clip(begin - zero), clip(until - zero)];
}

/**
 * Writes the machines into data. list: [{ plan, begin, until }], zero: the second of the world from which the shader counts, origin: [x, z] of the mesh.
 * Answers how many texels there are. The caller has seen to it that all of them have room
 */
export function writeTable(data, list, zero, origin) {
  let row = 0;
  let free = PARTS * PER_PART;
  const put = (at, ...v) => data.set(v, at * 4);
  for (const { plan, begin, until } of list) {
    const places = plan.tracks.map(({ path, clock, slope }) => {
      const from = clock ? free : -1;
      if (clock) {
        for (let i = 0; i + 1 < clock.length; i++) {
          const [d, m, k] = [clock[i + 1] - clock[i], slope[i], slope[i + 1]];
          put(free++, clock[i], m, 3 * d - 2 * m - k, m + k - 2 * d);
        }
      }
      const first = free;
      for (const { p, q, s } of path) {
        put(free++, ...p, s);
        put(free++, ...q);
      }
      return [from, clock ? clock.length - 1 : 0, first, path.length];
    });
    const [s, c] = [Math.sin(plan.yaw), Math.cos(plan.yaw)];
    for (const part of plan.parts) {
      const [x, y, z] = part.at;
      const at = PER_PART * row++;
      put(at, plan.x - origin[0] + c * x + s * z, plan.y + y, plan.z - origin[1] - s * x + c * z, plan.yaw + part.turn);
      put(at + 1, ...timesOf(plan, part, zero, begin, until));
      put(at + 2, ...places[part.track]);
      put(at + 3, part.ahead, (plan.tracks[part.track].loop ? 1 : 0) + (plan.once ? 2 : 0), 0, 0);
    }
  }
  return free;
}
