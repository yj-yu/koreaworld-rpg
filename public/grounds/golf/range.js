// Driving ranges: nets on tall poles round the outline and the hall with the bays.
// MEASURED (OpenStreetMap through Overture, ODbL): the outline of a range.
// ESTIMATED: height of the nets, distance of the poles, which end is the tee end, and the hall: two storeys of 3.2 m, bays of 2.6 m.
import { BAYS_DEEP } from './format.js';

const STEEL = [.42, .47, .45];
const NET = [.2, .34, .27];
const CONCRETE = [.66, .65, .62];
const WALL = [.78, .79, .77];
const ROOF = [.3, .38, .42];
const MAT = [.2, .42, .25];
const WARM = [.96, .93, .82];
const POLES = 15;   // metres from pole to pole
const MESH = 3;     // the cables that stand for the net, metres
const STOREY = 3.2;
export const BAY = 2.6;
const UNEVEN = 1.2; // metres the ground under the hall may differ

export function* net(site, f, env, out) {
  const [du, dv] = site.end;
  const long = 2 * Math.hypot(du, dv);
  const n = Math.max(1, Math.round(long / POLES));
  const at = (t, h) => {
    const [u, v] = [du * (2 * t - 1), dv * (2 * t - 1)];
    return [u, f.ground(u, v) + h, v];
  };
  f.zero(out.far);
  f.zero(out.near);
  for (let i = 0; i <= n; i++) {
    const foot = at(i / n, 0);
    out.far.bar([foot[0], foot[1] - .3, foot[2]], at(i / n, site.tall), .16, .1, 5, STEEL, 1);
    f.solid(out, foot[0], foot[2], .2, site.tall);
  }
  yield;
  for (let i = 0; i < n; i++) {
    for (const h of [.3, site.tall / 2, site.tall - .1]) out.far.bar(at(i / n, h), at((i + 1) / n, h), .025, .025, 3, NET);
  }
  yield;
  const across = Math.floor(long / MESH);
  for (let k = 1; k < across; k++) out.near.bar(at(k / across, .3), at(k / across, site.tall - .1), .008, .008, 3, NET);
  yield;
  for (let h = MESH; h < site.tall - 1; h += MESH) for (let i = 0; i < n; i++) out.near.bar(at(i / n, h), at((i + 1) / n, h), .008, .008, 3, NET);
}

/** The hall: v runs out to the range */
export function* bays(site, f, env, out) {
  const { long } = site;
  const heights = [-1, 0, 1].flatMap(a => [-1, 1].map(b => f.ground(a * long / 2, b * BAYS_DEEP / 2)));
  const [low, top] = [Math.min(...heights), Math.max(...heights)];
  if (top - low > UNEVEN) return;
  const { far, near } = out;
  far.at(site.x, top, site.z, site.yaw);
  near.at(site.x, top, site.z, site.yaw);
  far.box(0, low - top - .2, 0, long, top - low + .3, BAYS_DEEP, CONCRETE);
  far.box(0, .1, -BAYS_DEEP / 2 + .1, long, 2 * STOREY, .2, WALL);
  far.box(0, STOREY - .1, 0, long, .25, BAYS_DEEP, CONCRETE, { bottom: true });
  far.box(0, 2 * STOREY + .1, .2, long + .4, .22, BAYS_DEEP + .8, ROOF, { bottom: true });
  for (const s of [-1, 1]) far.box(s * (long / 2 - .1), .1, 0, .2, 2 * STOREY, BAYS_DEEP - .1, WALL);
  yield;
  const n = Math.round(long / BAY);
  for (let i = 0; i <= n; i += 2) far.box((i / n - .5) * (long - .3), .1, BAYS_DEEP / 2 - .3, .18, 2 * STOREY, .18, CONCRETE);
  for (const floor of [.1, STOREY + .15]) {
    // lamps under the ceiling light the bays at night
    far.mark(0, .8).box(0, floor + STOREY - .42, .3, long - 1, .06, .16, WARM, { bottom: true }).mark();
    for (let i = 0; i < n; i++) {
      const u = ((i + .5) / n - .5) * (long - .3);
      near.box(u, floor, 1.2, 1.5, .03, 1.5, MAT);
      if (i) near.box(u - (long - .3) / n / 2, floor, .6, .06, 1.1, 1.6, STEEL);
    }
    yield;
  }
  for (let u = -long / 2 + .4; u <= long / 2 - .3; u += .8) f.solid(out, u, -BAYS_DEEP / 2 + .1, .45, 2 * STOREY + UNEVEN);
}
