// Puts one thing of a yard on its place, in the state of the hour. The things themselves are drawn by the other files.
import { frame } from '../../countryside/hill/frame.js';
import { dateOf } from '../../countryside/town/calendar.js';
import { forklift } from '../../countryside/town/goods.js';
import { bales, cyclone, turnings } from '../../countryside/workshops/metal.js';
import { stand } from '../../countryside/works/ground.js';
import { FENCES } from '../barriers/fences.js';
import { solid } from '../barriers/lay.js';
import { WALLS } from '../barriers/walls.js';
import { hoarding } from '../pits/wild.js';
import { boxes } from './boxes.js';
import { dock } from './dock.js';
import { arm, bikes, green, hut, portal, shelter, stone } from './entrance.js';
import { FORMS, LORRIES, boxOf, finish } from './format.js';
import { coils, goods, part, steel } from './goods.js';
import { lorry } from './lorry.js';
import { cooler, filter, flue, hose, lamp, pen } from './plant.js';
import { lit, lorryAt, open } from './rules.js';
import { bunker, cars, grab, logs, scrap } from './stores.js';
import { columns, gantry, rack, silos } from './tall.js';

const HUSH = 45; // metres: no lorry comes or goes before the eyes of a player as near as this
const LIT = new Set(['hut', 'dock', 'lamp', 'shelter']);
const STATE = {
  lorry: (s, clock) => lorryAt({ seed: s.seed, shift: s.shift, alone: LORRIES[s.type].alone }, clock),
  arm: (s, clock) => Number(open(clock)),
};
for (const kind of LIT) STATE[kind] = (s, clock) => Number(lit(s, clock));

const clocks = new WeakMap();
/** The clock of an env, asked once an hour */
function clockOf(env) {
  const stamp = env.day * 24 + Math.floor(env.hour);
  let c = clocks.get(env);
  if (c?.stamp !== stamp) clocks.set(env, c = { stamp, day: env.day, hour: Math.floor(env.hour), ...dateOf(env) });
  return c;
}

/** The sites ready to be built, with the state that they are built in as their version */
export function versioned(sites, x, z, env) {
  for (const s of sites) {
    finish(s);
    const state = STATE[s.kind];
    if (!state) continue;
    if (s.version !== undefined && !LIT.has(s.kind) && Math.hypot(s.x - x, s.z - z) < HUSH + s.r) continue;
    s.version = state(s, clockOf(env));
  }
  return sites;
}

const once = shape => function* one(h, site) { shape(h, site); };
const DRAW = {
  hut, arm, portal, stone, bikes, shelter, dock, lorry, hose, pen, lamp, filter, cooler, flue, boxes, goods, coils, steel, scrap, grab, logs, bunker, cars, part,
  gantry, silos, columns, rack, forklift: once(forklift), cyclone: once(cyclone), turnings: once(turnings), bales: once(bales),
};
/** These find something of their own yard within reach, a hall behind them or goods below, so the hand only looks at their middle or not at all */
const CLOSE = { dock: h => [0, .9], arm: () => null, portal: () => null, gantry: () => null, rack: () => null, hose: () => [0, 0], lamp: () => [0, 0] };
const LEVEL = { gantry: 1.6, cars: 1.2, logs: 1.4, boxes: 1.4, lorry: 1.4, goods: 1.2 }; // metres the ground may fall under them

function* fence(site, env, out) {
  const { long, form } = site;
  const f = frame(site, env);
  const line = { ...site, name: FORMS[form], wide: FORMS[form] === 'block' ? .19 : .1, points: [f.world(-long / 2, 0), f.world(long / 2, 0)] };
  if (line.name === 'sheets') {
    yield* hoarding(line, env, out);
    return;
  }
  yield* (FENCES[line.name] || WALLS[line.name])(line, env, out);
  solid(line, env, out);
}

export function* draw(site, env, out) {
  const { kind } = site;
  if (kind === 'fence') return yield* fence(site, env, out);
  if (kind === 'lorry' && !site.version) return;
  const f = frame(site, env);
  if (kind === 'green') {
    if (f.free(0, 0, .8)) yield* green(site, f, env, out);
    return;
  }
  const close = CLOSE[kind];
  const spot = close?.();
  if (spot && !f.free(...spot, .3)) return;
  // the hand of the works looks at the whole box, unless the shape is one of those that look for themselves
  const [w, d] = boxOf(site);
  const h = yield* stand(close ? { ...site, piece: { shape: 'fence', w, d } } : site, env, out);
  if (!h || h.drop - .25 > (LEVEL[kind] || 2)) return;
  h.look = site.look;
  yield* DRAW[kind](h, { ...site, on: site.version, up: site.version, stands: site.version }, env);
}
