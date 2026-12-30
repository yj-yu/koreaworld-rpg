// Sports pitches and running tracks outside Seoul: ground, lines, goals, nets, baskets, fences, diamonds, ramps, lanes. A site module of public/countryside.
//   MEASURED: which and where, outline, sport, surface and floodlight as far as the map says so (OpenStreetMap through Overture, ODbL).
//   ESTIMATED: the sport of pitches without one, colours, goals and all else that stands there. scripts/bake-grounds-pitches.mjs has the rules.
//   format.js rows    sizes.js rules of the sports    parts.js sites of a pitch    surface.js, track.js, diamond.js ground    marks/ lines    gear/ what stands there
import { frame } from '../../countryside/hill/frame.js';
import { rectangle } from '../drape.js';
import { courtOf, lineOn } from './colours.js';
import { buildBackstop, buildFoul, buildInfield, buildOutfield } from './diamond.js';
import { SURFACES } from './format.js';
import { buildGates, buildHoop, buildNet } from './gear/courts.js';
import { buildFence } from './gear/fence.js';
import { buildGoal } from './gear/goals.js';
import { buildMast } from './gear/lamps.js';
import { buildRamp, buildTarget } from './gear/play.js';
import { COURT_LINE, COURT_MARKS, isHalf } from './marks/courts.js';
import { FIELD_LINE, FIELD_MARKS, open } from './marks/fields.js';
import { itemOf, store as real } from './real.js';
import { COURT, PAINT, liftOf, paint, spacing, tile } from './surface.js';
import { buildBend, buildEnd, buildSprint, buildStraight } from './track.js';

export const id = 'pitches';
export const R = 220;
export const FINE = 60;

export { itemOf };
export const load = () => real;
export const away = store => (store.clear(), []);

export function sites(store, x, z, r) {
  const out = [];
  for (const item of store.near(x, z, r)) {
    for (const s of item.parts) if (Math.hypot(s.x - x, s.z - z) - s.r < Math.min(r, s.reach)) out.push(s);
  }
  return out;
}

function buildMarks(f, out, p, site) {
  const step = Math.max(4, Math.min(8, spacing(f, site)));
  paint(out.near, f, FIELD_MARKS[p.kind](p.lineLong, p.lineWide), { width: FIELD_LINE[p.kind], colour: lineOn(p.surface), lift: liftOf(p, PAINT), step });
}

function buildCourt(f, out, p, { court: c }) {
  const colour = courtOf(p.surface, p.variant);
  const [long, wide] = c.turned ? [c.wide, c.long] : [c.long, c.wide];
  if (colour) rectangle(out.far, f, { u: c.u, v: c.v, long, wide, lift: liftOf(p, COURT) }, colour);
  const marks = COURT_MARKS[c.kind](c.long, c.wide, isHalf(c.kind, c.long, c.wide));
  paint(out.near, f, marks, { ...c, width: COURT_LINE[c.kind], colour: lineOn(p.surface), lift: liftOf(p, PAINT) });
}

const BUILD = {
  tile: (f, out, p, s, env) => tile(out.far, f, p, s, env),
  infield: (f, out, p, s, env) => tile(out.far, f, { ...p, surface: SURFACES[p.infield] }, s, env),
  marks: buildMarks, court: buildCourt,
  goal: (f, out, p, s) => buildGoal(f, out, s),
  hoop: (f, out, p, s) => buildHoop(f, out, s.court, s.way),
  net: (f, out, p, s) => buildNet(f, out, s.court),
  gates: (f, out, p, s) => buildGates(f, out, s.court),
  fence: (f, out, p, s) => buildFence(f, out, s),
  mast: (f, out, p, s) => buildMast(f, out, s),
  ramp: (f, out, p, s) => buildRamp(f, out, s),
  target: (f, out, p, s) => buildTarget(f, out, s),
  shooting: (f, out, p, s) => paint(out.near, f, [open([s.u, -p.wide / 2 + .5], [s.u, p.wide / 2 - .5])], { width: .08, colour: lineOn(p.surface), lift: liftOf(p, PAINT) }),
  bend: buildBend, straight: buildStraight, end: buildEnd, sprint: buildSprint,
  outfield: buildOutfield, infield9: buildInfield, foul: buildFoul, backstop: buildBackstop,
};

export function* build(site, env, out) {
  yield;
  BUILD[site.part](frame(site.pitch, env), out, site.pitch, site, env);
}
