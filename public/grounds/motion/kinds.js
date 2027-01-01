// Which machines there are near a place. Most belong to one site of a still ground: its moving parts are left out there and drawn here. The others are made of several sites,
// or have nothing still of their own (trains, carts, cars of a school).
import { store as building } from '../construction/real.js';
import { store as farms } from '../farms/real.js';
import { store as pits } from '../pits/real.js';
import { store as rides } from '../rides/real.js';
import { store as shore } from '../shore/real.js';
import { store as standing } from '../standing/real.js';
import { store as training } from '../training/real.js';
import { aerator } from './machines/aerators.js';
import { arm } from './machines/arm.js';
import { coastersNear } from './machines/coaster.js';
import { crane } from './machines/crane.js';
import { dump, excavator, rig } from './machines/diggers.js';
import { lugesNear, sledgesNear, slide } from './machines/downhill.js';
import { lessonsNear } from './machines/lesson.js';
import { belt, cannon, loader } from './machines/quarry.js';
import { carousel, cups, swing } from './machines/rounds.js';
import { signal } from './machines/signals.js';
import { drop, parktrain, ship } from './machines/tall.js';
import { boat, fountain, pontoon } from './machines/water.js';
import { cabins, wheel } from './machines/wheel.js';

// store, the machines of its kinds: [module that builds the still site, how it moves]
const GROUPS = [
  [building, {
    crane: ['construction-skyline', crane], rig: ['construction-skyline', rig], excavator: ['construction', excavator], dump: ['construction', dump],
  }],
  [rides, {
    drop: ['rides-skyline', drop], ship: ['rides-skyline', ship], swing: ['rides-skyline', swing], carousel: ['rides', carousel], cups: ['rides', cups],
    train: ['rides', parktrain], slide: ['rides-skyline', slide],
  }],
  [pits, { belt: ['pits', belt], loader: ['pits', loader], cannon: ['pits', cannon] }],
  [standing, { arm: ['standing', arm], basin: ['standing', fountain], pavement: ['standing', fountain] }],
  [shore, { boat: ['shore', boat], float: ['shore-skyline', pontoon] }],
  [training, { signal: ['training', signal] }],
  [farms, { pond: ['farms-skyline', aerator] }],
];
const FAR = 480;
const WHEEL = { frame: wheel, cabins };

/** A machine as index.js knows it, from how its kind moves */
export function machineOf(site, module, kind, env) {
  const id = `${module}:${site.k}`;
  const { reach, fine, cost, idle, hush = false } = kind;
  return {
    key: id, id: kind.seen ? null : id, site, x: site.x, z: site.z, r: 0, reach, fine, cost, idle, hush,
    mode: (clock, player) => kind.mode(site, clock, player),
    between: kind.between, plan: (mode, place) => kind.plan(site, mode, place, env),
    seen: kind.seen && (drawn => kind.seen(site, drawn)),
  };
}

const made = new WeakMap(); // site -> its machine

function one(site, module, kind, env) {
  let m = made.get(site);
  if (!m) made.set(site, m = machineOf(site, module, kind, env));
  return m;
}

export function machinesNear(x, z, env) {
  const out = [];
  const near = new Map(GROUPS.map(([store]) => [store, store.near(x, z, FAR)]));
  for (const [store, kinds] of GROUPS) {
    for (const s of near.get(store)) {
      // a wheel comes in two sites, made when the still one was listed first
      if (store === rides && s.kind === 'wheel') for (const part of s.sites || []) out.push(one(part, 'rides-skyline', WHEEL[part.part], env));
      else if (kinds[s.kind]) out.push(one(s, ...kinds[s.kind], env));
    }
  }
  // the rides are listed in one place, so that their sites stay the same objects
  const parks = near.get(rides);
  return [...out, ...coastersNear(parks), ...sledgesNear(parks), ...lugesNear(parks, env), ...lessonsNear(near.get(training), env)];
}
