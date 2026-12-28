// Where the two ends of a footbridge stand. The sources give the middle and the length, not the bearing: that is read from the map, which has the lake or
// the gorge that the bridge was built to cross. Used by scripts/bake-footbridges.mjs on the land cover, and in the game on the ground itself for gorges.
const { PI, cos, sin, hypot, abs, max, min } = Math;

/** Point `t` metres along a line { x, z, yaw } from its middle, `side` metres to the left hand. yaw as in three.js: 0 looks along +z */
export const onLine = (l, t, side = 0) => [l.x + sin(l.yaw) * t + cos(l.yaw) * side, l.z + cos(l.yaw) * t - sin(l.yaw) * side];

/** Middles within `reach` of the source's point, nearest first, on a grid of `step` metres */
function* middles(x, z, reach, step) {
  const n = Math.floor(reach / step), all = [];
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (hypot(i, j) * step <= reach) all.push([i * step, j * step]);
  all.sort((a, b) => hypot(...a) - hypot(...b));
  for (const [dx, dz] of all) yield [x + dx, z + dz, hypot(dx, dz)];
}

function best(site, reach, step, turn, judge) {
  let top = null;
  for (const [x, z, off] of middles(site.x, site.z, reach, step)) {
    for (let a = 0; a < 180; a += turn) {
      const line = { x, z, yaw: a * PI / 180 }, score = judge(line) - off / max(60, reach) * .35;
      if (!top || score > top.score) top = { ...line, score, off };
    }
  }
  return top;
}

/** Across water. wet(x, z): is it water. Both ends and the ground behind them have to be land, everything between them water. over: share of the span above water */
export function fitWater(site, wet, { reach = 60, step = 10, turn = 3 } = {}) {
  const half = site.len / 2, at = (l, t) => wet(...onLine(l, t));
  const share = l => { let n = 0, w = 0; for (let t = -half * .9; t <= half * .9; t += min(12, half / 8)) { n++; if (at(l, t)) w++; } return w / n; };
  const found = best(site, reach, step, turn, l => {
    let ends = 0;
    for (const s of [-1, 1]) for (const d of [0, 15, 30]) if (at(l, s * (half + d))) ends++;
    return share(l) - ends * .22;
  });
  return { ...found, over: share(found), dry: [-1, 1].every(s => !at(found, s * (half + 15))) };
}

/** Across a gorge. height(x, z): ground. The deepest drop under the middle, between ends of nearly the same height */
export function fitValley(site, height, { reach = 40, step = 10, turn = 6 } = {}) {
  const half = site.len / 2, h = (l, t) => height(...onLine(l, t));
  const found = best(site, reach, step, turn, l => {
    const a = h(l, -half), b = h(l, half), low = min(a, b);
    let floor = 0, rims = 0;
    for (const t of [-.2, 0, .2]) floor += (low - h(l, t * half)) / 3;
    for (const t of [-.7, .7]) rims += max(0, low - h(l, t * half)) / 2; // a slanting line runs along the gorge and has low ground near its ends too
    return (floor - rims * .7 - abs(a - b) * .6) / max(6, half * .3);
  });
  return { ...found, drop: min(h(found, -half), h(found, half)) - h(found, 0) };
}
