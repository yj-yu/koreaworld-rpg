// Streamers of the whirling hats and the ropes of the tightrope: narrow bands whose cross lines are bones of the mesh of the yard.
//   A streamer trails behind the bead on the hat: a point s metres along it is where the bead pointed s / SPEED seconds ago.
//   ESTIMATED: lengths (1.6 m on a common hat, 9 m for the "twelve spans"), widths, SPEED and how the band waves.
const { PI, sin, cos, max, min, hypot } = Math, TAU = 2 * PI;
export const LONG = 9, SHORT = 1.6;
const SEGMENTS = 14, LONG_SEGMENTS = 48;

/** Angle of the bead round the hat after k main beats. round: always one way, once a beat; both: to one side, then to the other; long: once in two beats */
export function spin(kind, k) {
  if (kind === 'both') return PI * 1.15 * sin(k * PI / 2 + .6) * 1.25;
  return kind === 'long' ? k * PI : k * TAU;
}
/** A point of the band s metres from the hat, relative to the bead; b: main beats in a second. Writes x, y, z into out */
export function trail(kind, k, s, length, b, out) {
  const long = kind === 'long', u = s / length;
  const lag = long ? u * 1.45 : u * .78, a = spin(kind, k - lag), r = long ? .25 + 2.5 * min(1, u * 2.2) * (1 - .25 * u) : .06 + s * .52 * (1 - .22 * u);
  // the plane in which it goes round tips to and fro, so that the long one sweeps from the ground up over the head
  const tip = long ? .5 * sin(k * PI / 4) : .1;
  out[0] = sin(a) * r;
  out[2] = cos(a) * r;
  out[1] = (long ? .25 - .55 * u : .1 * sin(u * 5 - k * TAU * .5)) * min(1, u * 5) + sin(a + k * .4) * r * tip + .03 * b * sin(u * 14 - k * 9) * u;
  return out;
}

/** Streamers and ropes as bones of the mesh of the yard, from bone `first` on. A streamer has a bone for each of its cross lines, a rope span one that is as long as the span */
export function createBands(first, bands, long, rope) {
  const at = [0, 0, 0], next = [0, 0, 0], lines = [];
  let n = first;
  for (let i = 0; i < bands; i++) { const segments = long && !i ? LONG_SEGMENTS : SEGMENTS; lines.push({ first: n, segments, width: long && !i ? .05 : .035 }); n += segments + 1; }
  const spans = n;
  if (rope) n += 4;
  return {
    bones: n - first, streamers: lines.length, spans,
    shapes(W) { for (const l of lines) W.band(l.first, l.segments, 0xf6f3ea); if (rope) for (let i = 0; i < 4; i++) W.span(spans + i, i < 2 ? 0xcdb27a : 0xbfa56e, .017); },
    /** span i of the rope from a to b */
    straight(R, i, ax, ay, az, bx, by, bz) {
      const B = R.bones, o = (spans + i) * 16, dx = bx - ax, dz = bz - az, l = max(.001, hypot(dx, dz));
      B[o] = -dz / l; B[o + 1] = 0; B[o + 2] = dx / l; B[o + 3] = 0;
      B[o + 4] = 0; B[o + 5] = 1; B[o + 6] = 0; B[o + 7] = 0;
      B[o + 8] = dx; B[o + 9] = by - ay; B[o + 10] = dz; B[o + 11] = 0;
      B[o + 12] = ax; B[o + 13] = ay; B[o + 14] = az; B[o + 15] = 1;
      R.touch(spans + i);
    },
    /** streamer i from the bead at (x, y, z), b: main beats in a second. floor: height of the ground */
    streamer(R, i, x, y, z, kind, k, b, floor) {
      const p = lines[i], B = R.bones, length = kind === 'long' ? LONG : SHORT, w = p.width / 2;
      trail(kind, k, 0, length, b, at);
      for (let q = 0; q <= p.segments; q++) {
        const o = (p.first + q) * 16;
        trail(kind, k, (q + 1) / p.segments * length, length, b, next);
        // the band lies across the way it runs, half upright
        const dx = next[0] - at[0], dz = next[2] - at[2], l = max(.001, hypot(dx, dz));
        B[o] = -dz / l * w * .6; B[o + 1] = w * .8; B[o + 2] = dx / l * w * .6;
        B[o + 5] = 1;
        B[o + 12] = x + at[0]; B[o + 13] = max(floor + .03, y + at[1]); B[o + 14] = z + at[2]; B[o + 15] = 1;
        at[0] = next[0]; at[1] = next[1]; at[2] = next[2];
      }
      R.touch(p.first, p.segments + 1);
    },
    hide(R, i) { const p = lines[i]; if (R.bones[p.first * 16 + 15]) { R.hide(p.first, p.segments + 1); R.touch(p.first, p.segments + 1); } },
  };
}
