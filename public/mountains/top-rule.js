// Where a summit stands on the ground of the game. The heights drawn here come from a 30 m radar survey on a 10 m grid (public/app-ext/korea-stream.js),
//   so the top lies some way off the mapped point and a little lower. The rule: climb from the mapped point and from eight points round it, never farther
//   from the mapped point than its position is uncertain, and take the highest end. Ends as high as that one (within LEVEL) count as the same top, and
//   the one closest to the map wins, so a flat top keeps its mapped place and a higher neighbour outside the circle is never taken.
const { hypot, sin, cos, PI, min, max, abs } = Math;
export const REACH = { o: 90, w: 260 }, LEVEL = .6; // metres: position of a mapped node, of an encyclopedia
const DIRS = Array.from({ length: 16 }, (_, i) => [sin(i * PI / 8), cos(i * PI / 8)]);

/** Steepest way up from x, z in steps of 20, 10 and 5 m that stays within r of (cx, cz). Returns [x, z, height] */
export function climb(H, x, z, cx, cz, r) {
  let h = H(x, z);
  for (const step of [20, 10, 5]) for (let n = 0; n < 60; n++) {
    let best = h + .02, to = null;
    for (const [u, v] of DIRS) { const a = x + u * step, b = z + v * step, q = hypot(a - cx, b - cz) <= r ? H(a, b) : -1e9; if (q > best) { best = q; to = [a, b]; } }
    if (!to) break;
    [x, z] = to; h = best;
  }
  return [x, z, h];
}
/** The top of a mapped peak p { x, z, near } on the ground H: { x, z, y, off } off: metres from the mapped point */
export function topOf(H, p) {
  const r = REACH[p.near] || REACH.o, ends = [[p.x, p.z]];
  for (let i = 0; i < 16; i += 2) ends.push([p.x + DIRS[i][0] * r * .6, p.z + DIRS[i][1] * r * .6]);
  const all = ends.map(([x, z]) => climb(H, x, z, p.x, p.z, r)), high = max(...all.map(e => e[2]));
  const off = e => hypot(e[0] - p.x, e[1] - p.z), [x, z, y] = all.filter(e => e[2] >= high - LEVEL).sort((a, b) => off(a) - off(b))[0];
  return { x, z, y, off: off([x, z]) };
}
/** Direction of the next stretch of a ridge way: among the headings within `turn` of a, the one that loses the least height over `step`, a little in favour of going straight on */
export function ridge(H, x, z, a, step, turn, ok = () => true) {
  let best = null, cost = 1e9; const h = H(x, z);
  for (let k = -4; k <= 4; k++) {
    const b = a + k / 4 * turn, u = x + sin(b) * step, v = z + cos(b) * step; if (!ok(u, v)) continue;
    const q = abs(H(u, v) - h) / step + abs(k) * .022 + max(0, H(u, v) - h) / step * .5; // an easy grade, no needless climb
    if (q < cost) { cost = q; best = b; }
  }
  return best;
}
/** The last stretch of the way up, from the top outwards: [[x, z], ...] every `step` m. It follows the crest that falls off most gently, starts `from` m
 *  below the top in the direction a and ends where ok(x, z) says no (water, a building, a street) or after `length` m.
 *  No footpath outside Seoul is in the map data of the game, so the line is an ESTIMATE from the terrain, not the surveyed trail. */
export function wayDown(H, x, z, a, { from = 5, length = 170, step = 8, ok = () => true } = {}) {
  const P = [[x + sin(a) * from, z + cos(a) * from]];
  for (let n = 0; n * step < length; n++) {
    const [u, v] = P.at(-1), b = ridge(H, u, v, a, step, .62, ok); if (b === null) break;
    a = min(max(b, a - .62), a + .62); P.push([u + sin(a) * step, v + cos(a) * step]);
    if (n > 2 && P.slice(0, -3).some(q => hypot(q[0] - P.at(-1)[0], q[1] - P.at(-1)[1]) < step * 1.5)) { P.pop(); break; }
  }
  return P;
}
