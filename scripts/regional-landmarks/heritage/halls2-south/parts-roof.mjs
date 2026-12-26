// Finish of the tiled roofs: the round ends of the cover tiles along the eaves and the tall end tiles of the ridges.
const { abs, max, round, PI, sin, cos } = Math;

/** h is what timberHall() returns. sides: eaves to draw, 's' front, 'n' rear, 'e' and 'w' for hipped ends. */
export function eaveTiles(k, h, { sides = 's', pitch = .42, r = .085, hex = '#8b8d8a' } = {}) {
  const hip = !!h.split && sides.length > 2;
  for (const [s, turn, half, d] of [['s', 0, h.EX, h.EZ], ['e', PI / 2, h.EZ, h.EX], ['n', PI, h.EX, h.EZ], ['w', -PI / 2, h.EZ, h.EX]]) {
    if (!sides.includes(s)) continue;
    const f = k.at(0, 0, turn), n = round(2 * half / pitch);
    for (let i = 0; i < n; i++) {
      const x = half * (2 * (i + .5) / n - 1), y = h.eave + h.lift * abs(x / half) ** 5 - .02;
      if (hip && abs(x) > half - .1) continue;
      f.poly(Array.from({ length: 6 }, (_, j) => [x + r * cos(j * PI / 3), y + r * sin(j * PI / 3), d + .02]), f.v(hex, .1));
    }
  }
}
/** Upright tiles that close both ends of the main ridge, curled outwards. */
export function ridgeEnds(k, h, { size = .7, hex = '#34393e' } = {}) {
  const y = h.eave + h.rise + h.lift * .55 + .05;
  for (const s of [-1, 1]) {
    const f = k.at(s * (h.GX - .1), 0, s > 0 ? PI / 2 : -PI / 2, y), P = [[-.14, 0], [.02, 0], [.12, size * .6], [.24, size], [.06, size * .92], [-.1, size * .55]];
    for (const q of [-1, 1]) { const a = P.map(([z, v]) => [q * .13, v, z]); f.poly(q > 0 ? a.reverse() : a, hex); }
    for (const [i, j] of [[1, 2], [2, 3], [3, 4], [4, 5], [5, 0]]) f.poly([[-.13, P[i][1], P[i][0]], [.13, P[i][1], P[i][0]], [.13, P[j][1], P[j][0]], [-.13, P[j][1], P[j][0]]], f.v(hex, .1));
  }
}
/** Boards over the ends of the eaves of a gable roof, where rafters and soffit would pass through the wind boards of timberHall(). */
export function eaveBoards(k, h, hex) {
  const wall = h.plate + .22 + .28 * h.reach, soffit = z => wall + (h.eave + h.lift - .13 - wall) * max(0, (z - h.Z) / (h.EZ - h.Z)), tiles = z => { const s = 1 - z / h.EZ; return h.eave + h.rise * (.62 * s + .38 * s * s) + h.lift * max(0, 1 - s / 1.6); }; // both rise towards the corner
  const z0 = h.Z - .25, n = 6, d = (h.EZ - .12 - z0) / n;
  for (const s of [-1, 1]) for (const f of [-1, 1]) for (let i = 0; i < n; i++) {
    const a = z0 + d * i, b = a + d, x = s * (h.EX + .004), at = (z, up) => [x, up ? max(soffit(z) + .02, tiles(z) - .16) : soffit(z) - .16, f * z], P = [at(a, 0), at(b, 0), at(b, 1), at(a, 1)];
    k.poly(s * f < 0 ? P : P.reverse(), k.v(hex, .12));
  }
}
