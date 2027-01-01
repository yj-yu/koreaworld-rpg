// The standard provides a point and overall dimensions, not a survey of
// deck bearings or stairwells. Use a straight deck and two aligned flights,
// with one complete structure per cell. All dimensions are game estimates.
export const RUN = 16;
export const cellKey = (tx, tz) => tx * 65536 + tz;
export const fixed = v => Math.round(v * 10);
export const tile = v => Math.floor(v / 500);

export function shortRow(a, b, u, v, length, width) {
  const tx = tile(a), tz = tile(b);
  // The deck is perpendicular to the road, either direction is equivalent.
  const angle = Math.round(Math.atan2(u, -v) * 1024 / Math.PI) & 1023;
  return [tx, tz, fixed(a - tx * 500), fixed(b - tz * 500), angle, fixed(length), fixed(width)];
}

export function axis([tx, tz, x, z, angle, length, width]) {
  const a = tx * 500 + x / 10, b = tz * 500 + z / 10;
  const c = angle * Math.PI / 1024, ux = Math.cos(c), uz = Math.sin(c);
  const at = (s, d = 0) => [a + ux * s - uz * d, b + uz * s + ux * d];
  return { a, b, ux, uz, half: length / 20, w: width / 10, at };
}
