// Entrances of the villages outside Seoul. Each village has up to two sites: the entrance beside the road (name stone, guardian posts, bird poles or a cairn, or nothing) and one
// shared place with the old shade tree, the pavilion and the things of the village hall. What it has is drawn in customs.js, where it stands is in plan.js.
import { customsOf } from './customs.js';
import { GATE_R, ROOMS, SEEK, findPlace, guess, layCommon, layGate } from './plan.js';
import { azaleas, latitude, litter, mats, papers, peppers, phase, winter } from './season.js';
import { sizeOf, tree } from './trees.js';
import { pavilion } from './pavilions.js';
import { platform, ring } from './seats.js';
import { jangseung, sotdae } from './guardians.js';
import { cairn } from './cairns.js';
import { nameStone } from './stones.js';
import { flags } from './flags.js';
import { bins, board, speaker } from './hall.js';
import { bicycle, exercise, bindGyms } from './leisure.js';

export const id = 'village';
export const R = 240;
export const FINE = 45;

const PAST = 62;  // metres an entrance can lie beyond the circle of its village
// Sites refer back to their decoded village. A strong coordinate cache
// would also keep the yard and herd plans for tiles already left behind.
let known;

export function away() {
  known = null;
}

/** The sites of a village, empty while the names of the towns are not here */
function sitesOf(v, env) {
  known ||= new WeakMap();
  let list = known.get(v);
  if (list) return list;
  const town = env.villages.town(v);
  if (!town) return [];
  const customs = customsOf(v, town);
  list = [];
  if (customs.gate) list.push({ k: 'g' + v.key, x: v.gate.x, z: v.gate.z, r: GATE_R, v, town, customs });
  if (customs.tree || customs.pavilion || customs.hall.length) {
    // until the ground is known the site is the whole circle that is searched; build() moves it to the place found
    const from = guess(v, customs);
    list.push({ k: 'c' + v.key, x: from.x, z: from.z, r: SEEK, from, v, town, customs });
  }
  known.set(v, list);
  return list;
}

export function sites(data, x, z, r, env) {
  bindGyms(env.gyms, globalThis.__game?.interact);
  const out = [];
  let day, cold, drying, clock;
  for (const v of env.villages.near(x, z, r + PAST)) {
    for (const s of sitesOf(v, env)) {
      if (Math.hypot(s.x - x, s.z - z) >= r + s.r) continue;
      // Do not read the clock for unbuilt or permanently static sites.
      if (s.phase !== undefined) {
        if (clock === undefined) {
          day = env.day;
          cold = winter(day, env.year);
          drying = peppers(day, env.hour);
          clock = day * 4 + 2 * cold + Number(drying);
        }
        if (s.clock !== clock) {
          s.clock = clock;
          const next = phase(s, day, cold, drying);
          if (next !== s.phase) { s.phase = next; s.version = (s.version || 0) + 1; }
        }
      }
      out.push(s);
    }
  }
  return out;
}

const BUILD = {
  *tree(env, out, p, t) { yield* tree(env, out, p, litter(p.species, t.day, t.lat), papers(t.day)); },
  *ring(env, out, p, t) { yield* ring(env, out, p, t.trunk); },
  platform(env, out, p, t) { platform(env, out, p, { mats: mats(t.day), peppers: peppers(t.day, t.hour) }); },
  pavilion,
  jangseung,
  sotdae,
  cairn: (env, out, p, t) => cairn(env, out, p, papers(t.day) && { paper: t.day < 100 }),
  bangsatap: (env, out, p) => cairn(env, out, p, null),
  stone(env, out, p, t) { nameStone(env, out, p, t.town, azaleas(t.day, t.lat), t.cold); },
  // two poles in a small village, three in a large one
  flags(env, out, p, t) { flags(env, out, p, t.size > 1); },
  board,
  speaker,
  bins,
  exercise,
  bicycle,
};

export function* build(site, env, out) {
  let pieces;
  if (site.from) {
    site.place ||= yield* findPlace(site.v, site.from, env);
    if (!site.place) {
      site.r = 0;
      return;
    }
    site.x = site.place.x;
    site.z = site.place.z;
    site.r = Math.max(ROOMS[2], site.place.room);
    pieces = layCommon(site.place, site.v, site.customs);
  } else pieces = layGate(site.v, site.customs);

  const shade = pieces.find(p => p.kind === 'tree');
  const day = env.day;
  const time = {
    day,
    cold: winter(day, env.year),
    hour: env.hour,
    lat: latitude(env, site.z),
    town: site.town,
    size: site.customs.size,
    trunk: shade ? sizeOf(shade.species, shade.crown, shade.age).r : .4,
  };
  if (shade ? shade.rope || shade.seat === 'platform' || (shade.seat !== 'ring' && shade.species !== 'pine')
    : !site.from && ['stone', 'cairn'].includes(site.customs.gate.kind)) {
    site.lat = time.lat;
    if (shade?.seat === 'platform') {
      site.canDry = pieces.some(p => p.kind === 'platform' && p.drying);
      site.secondPlatform = pieces.some(p => p.kind === 'platform' && !p.drying);
    }
    site.phase = phase(site, day, time.cold, peppers(day, time.hour));
    site.clock = undefined;
  }
  for (const p of pieces) {
    const work = BUILD[p.kind](env, out, p, time);
    if (work) yield* work;
    yield;
  }
}
