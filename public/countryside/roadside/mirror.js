// Convex traffic mirrors (도로반사경) opposite the mouth of a lane whose drivers cannot see along the main road.
// ESTIMATED: which junctions have one (a third, more often inside a bend), 0.8 m glass with an orange rim on an orange post, middle 2.4 m up.
import { bendAt, beside } from './lines.js';
import { junctions } from './survey.js';
import { face, polygon, post } from './signs.js';

const ORANGE = [.95, .42, .06];
const RADIUS = .4;
const MIDDLE = 2.4;
const SIDES = 10;
const DEPTH = .09;
const BULGE = .07;
const OFF = 1.2;

export function find(env, s, region, draw) {
  for (const [n, { road, i, side }] of junctions(s).entries()) {
    const bend = bendAt(road.S, i);
    if (draw(50 + n) > (bend && bend.radius < 400 ? .8 : .33)) continue;
    const q = beside(road.S[i], road.half + OFF, -side);
    if (env.free(q.x, q.z, .5)) return { x: q.x, z: q.z, yaw: q.yaw, r: 1, twin: draw(58) < .4 };
  }
  return null;
}

/** What the glass shows from above to below: sky, hills, road */
const shown = y => (y > .1 ? [.7, .8, .88] : y > -.08 ? [.36, .44, .36] : [.45, .46, .46]);

function glass(S) {
  const out = polygon(SIDES, RADIUS, 0, 0, MIDDLE);
  const rim = polygon(SIDES, RADIUS * .88, 0, 0, MIDDLE);
  S.bar([0, MIDDLE, 0], [0, MIDDLE, DEPTH], RADIUS, RADIUS, SIDES, ORANGE);
  face(S, polygon(SIDES, RADIUS, 0, 0, MIDDLE), 0, ORANGE, false);
  out.forEach((p, i) => {
    const j = (i + 1) % SIDES;
    S.quad([...p, DEPTH], [...out[j], DEPTH], [...rim[j], DEPTH], [...rim[i], DEPTH], ORANGE);
    S.tri([...rim[i], DEPTH], [...rim[j], DEPTH], [0, MIDDLE, DEPTH + BULGE], shown((rim[i][1] + rim[j][1]) / 2 - MIDDLE));
  });
}

export function* build(site, env, out) {
  if (!env.free(site.x, site.z, .4)) return;
  const { far, near } = out;
  const y = env.H(site.x, site.z);
  far.at(site.x, y, site.z, site.yaw);
  post(far, MIDDLE + .3, { r: .05, col: ORANGE });
  // one glass looks into the lane; two turn towards both ends of the road
  for (const turn of site.twin ? [-.6, .6] : [0]) {
    const yaw = site.yaw + turn;
    const away = site.twin ? .5 * Math.sign(turn) : 0;
    const x = site.x + Math.cos(site.yaw) * away + Math.sin(site.yaw) * .13;
    const z = site.z - Math.sin(site.yaw) * away + Math.cos(site.yaw) * .13;
    far.at(x, y, z, yaw);
    glass(far);
  }
  near.at(site.x, y, site.z, site.yaw);
  if (site.twin) near.box(0, MIDDLE - .04, .06, 1, .08, .08, ORANGE, { bottom: true });
  else near.box(0, MIDDLE - .04, .06, .3, .08, .1, ORANGE, { bottom: true });
  out.solid(site.x, site.z, .1, y + MIDDLE + .4);
}
