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
import { bicycle, exercise } from './leisure.js';

export const id = 'village';
export const R = 240;
export const FINE = 45;

const PAST = 62;  // metres an entrance can lie beyond the circle of its village
// Sites refer back to their decoded village. A strong coordinate cache
// would also keep the yard and herd plans for tiles already left behind.
let known;

// Only a built seat or board in walking range needs the interaction module.
// Store its shape against the collision array owned by this exact build.
// An abandoned generator, replacement or dropped village has no lasting entry.
const restPlaces = new WeakMap();
let reader, opening, notice, loadingNotice;
// The card of an entrance (gate-read.js) is fetched when the first entrance with something to look at is built.
let gateReader;
function offerGate(env) {
  (gateReader ||= import('./gate-read.js')).then(m => m.bindReader(env), () => { gateReader = null; });
}
export function load() {
  return { nearby: [], boards: [], boardVisit:0 };
}

export function away(data) {
  if (data) {
    data.nearby.length = 0;
    if (data.boards) { data.boards.length = 0; data.boardVisit++; }
    reader?.detach(data);
  }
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
  const out = [];
  let day, cold, drying, clock;
  if (data?.nearby?.length) data.nearby.length = 0;
  const hadBoards = data?.boards?.length;
  if (hadBoards) data.boards.length = 0;
  for (const v of env.villages.near(x, z, r + PAST)) {
    for (const s of sitesOf(v, env)) {
      const dx = s.x - x, dz = s.z - z, range = r + s.r;
      const distance2 = dx * dx + dz * dz;
      if (distance2 >= range * range) continue;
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
      if (distance2 < 19 * 19 && data?.nearby && s.place) {
        const key = 'village:' + s.k;
        const drawn = globalThis.__game?.scene?.userData?.nature?.built?.get(key);
        if (drawn?.coll && drawn.version === s.version) {
          const seats = restPlaces.get(drawn.coll);
          if (seats) data.nearby.push(seats);
          if (data.boards && s.customs.hall.includes('board')) {
            if (!notice && !loadingNotice) {
              loadingNotice = import('./notice.js').then(m => { notice = m; }, () => {})
                .finally(() => { loadingNotice = null; });
            }
            const board = notice?.locate(s, drawn.coll, env);
            if (board) data.boards.push(board);
          }
        }
      }
      out.push(s);
    }
  }
  if (hadBoards && !data.boards.length) data.boardVisit++;
  const active = data?.nearby?.length || data?.boards?.length;
  if ((active || loadingNotice) && !reader && !opening) {
    opening = import('./rest.js').then(m => { reader = m; }, () => {}).finally(() => { opening = null; });
  }
  if (reader && data?.nearby) {
    if (active) {
      data.offerBoard = notice?.offer;
      reader.attach(data, env);
    } else if (data.provider) reader.detach(data);
  }
  return out;
}

function keepSeat(coll, seat) {
  const seats = restPlaces.get(coll);
  if (seats) seats.push(seat);
  else restPlaces.set(coll, [seat]);
}

const BUILD = {
  *tree(env, out, p, t) { yield* tree(env, out, p, litter(p.species, t.day, t.lat), papers(t.day)); },
  *ring(env, out, p, t) {
    const y = yield* ring(env, out, p, t.trunk);
    // One deferred seat choice per finished ring. Do not claim an index
    // used by the villagers on the neighbouring pavilion or platform.
    if (out.coll) keepSeat(out.coll, { x:p.x, z:p.z, y, radius:p.r,
      key:'village:' + t.key, coll:out.coll });
  },
  platform(env, out, p, t) {
    const drying = p.drying && peppers(t.day, t.hour);
    const height = platform(env, out, p, { mats: mats(t.day), peppers: drying });
    if (!drying && out.coll) {
      keepSeat(out.coll, { x: p.x, z: p.z, yaw: p.yaw, y: height, drying: p.drying, mat: mats(t.day),
        key: 'village:' + t.key, crew: 'rest:' + t.key + ':' + t.rest, coll: out.coll });
    }
  },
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
    day, key: site.k, rest: 0,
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
    // Keep the same order as people/crews/villages.js, including occupied platforms.
    if (p.kind === 'platform' || p.kind === 'pavilion') time.rest++;
    yield;
  }
  if (!site.from && site.customs.gate && pieces.length) {
    const { x, z } = site.v.gate, { gate } = site.customs;
    out.marker = { entrance: gate.kind, birds: gate.birds || 0, county: site.town.county, town: site.town.town, x, z, y: env.H(x, z) };
    offerGate(env);
  }
}
