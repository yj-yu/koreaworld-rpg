#!/usr/bin/env node
// Amusement parks, water parks, luge tracks and sledge slopes outside Seoul for the game: data/grounds/{parks,courses,coasters,ride-pools}.json.gz to
//   public/data/grounds/rides_*.bin, one row for each ride, pool or piece of track (format in public/grounds/rides/format.js).
//   MEASURED (OpenStreetMap through Overture, ODbL): outlines, the lines of coasters and luge tracks, 36 pools. ESTIMATED: what stands in a park and where, all heights.
//   What each place is: data/grounds/rides-places.json. Heights of the ground: rides-relief.json.gz. How the coasters run: ride-profiles.json.
//   lib/grounds/rides/: tracks.mjs, way.mjs the lines    folds.mjs, physics.mjs, profile.mjs, coasters.mjs, site.mjs the ride    built.mjs, lines.mjs, luge.mjs pieces of track
//   park.mjs, water.mjs, slope.mjs what goes where    taken.mjs what the game has there already
// Baked after all other groups of open grounds: it stays off them.
// Run: node scripts/bake-grounds-rides.mjs [--check]     --check: only compare with what is written
import { hash } from '../public/nature/kit.js';
import { pack } from '../public/grounds/rides/format.js';
import { writeGroup } from './lib/grounds/pack.mjs';
import { createPlot } from './lib/grounds/pits/plot.mjs';
import { area, centroid, placer } from './lib/grounds/shapes.mjs';
import { readGrounds } from './lib/grounds/source.mjs';
import { gridOver } from './lib/grounds/clear.mjs';
import { builtTracks } from './lib/grounds/rides/built.mjs';
import { luges, slidingCentre } from './lib/grounds/rides/luge.mjs';
import { park, thing } from './lib/grounds/rides/park.mjs';
import { placesOf, readPlaces } from './lib/grounds/rides/places.mjs';
import { heightsOf } from './lib/grounds/rides/site.mjs';
import { sledges } from './lib/grounds/rides/slope.mjs';
import { createRideTaken } from './lib/grounds/rides/taken.mjs';
import { countTracks } from './lib/grounds/rides/tracks.mjs';
import { waterPark } from './lib/grounds/rides/water.mjs';

const TURN = 2 * Math.PI;
const dm = v => Math.round(v * 10) / 10;
const seedOf = ring => Math.floor(hash(...centroid(ring).map(Math.round), 47) * 1e6);

/** Whether a place lies within r metres of the ways of the tracks */
function ownWays() {
  const squares = new Map();
  const key = (x, z) => Math.floor(x / 10) + ',' + Math.floor(z / 10);
  return {
    add(way, r) {
      for (const [x, z] of way) {
        for (const i of [-1, 0, 1]) {
          for (const j of [-1, 0, 1]) {
            const k = key(x + 10 * i, z + 10 * j);
            if (!squares.has(k)) squares.set(k, []);
            squares.get(k).push([x, z, r]);
          }
        }
      }
    },
    on: (x, z) => (squares.get(key(x, z)) || []).some(([a, b, r]) => Math.hypot(a - x, b - z) < r),
  };
}

/** Platform and train of a coaster where no building of the game is its station */
function stationOf({ ride, way, relief, type, points }, k, taken) {
  if (type !== 'coaster' && type !== 'small') return [];
  const n = way.length;
  const at = type === 'coaster' ? 13 : Math.round(n / 2);
  const W = ride ? ride.way : way;
  const [a, b, m] = [W[(at - 6 + n) % n], W[(at + 6) % n], W[at % n]];
  const yaw = (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) + TURN) % TURN;
  const floor = type === 'coaster' ? ride.level : points[at].y;
  const long = type === 'coaster' ? 25 : 12;
  const [x, z] = m.map(dm);
  const station = thing('station', x, z, yaw, { long, floor, look: 2 * k + 1 });
  const plot = createPlot({ ring: [[-40, -40], [40, -40], [40, 40], [-40, 40]].map(([u, v]) => [x + u, z + v]), relief, taken });
  const low = Math.min(...[...gridOver({ long, wide: 10.8 }, 4)].map(p => relief.at(...placer({ x, z, yaw })(...p))));
  if (type === 'small' || floor - low > 7 || !plot.fits([station], { level: 6 })) return [];
  return [station, thing('cars', x, z, yaw, { floor, count: 6, look: 2 * k + 1 })];
}

/** Sheds beside the open ends of the luge tracks: beyond the end, or beside it */
function shedsOf(ends, reliefs, taken) {
  const out = [];
  for (const { x, z, dx, dz, end } of ends) {
    const relief = reliefs.find(r => Number.isFinite(r.at(x, z)));
    const yaw = (Math.atan2(-dz, dx) + TURN) % TURN;
    const plot = createPlot({ ring: [[-45, -45], [45, -45], [45, 45], [-45, 45]].map(([u, v]) => [x + u, z + v]), relief, taken });
    plot.take(...out);
    const at = placer({ x, z, yaw });
    const sizes = end ? { long: 9, wide: 5 } : { long: 12, wide: 6 };
    for (const [u, v] of [[9, 0], [8, 7], [8, -7], [0, 8], [0, -8], [-8, 8], [-8, -8], [14, 0]]) {
      const [a, b] = at(u, v);
      const t = thing('shed', dm(a), dm(b), yaw, { ...sizes, end, look: out.length % 16 });
      if (!plot.fits([t], { level: 2.2 })) continue;
      out.push(t);
      break;
    }
  }
  return out;
}

export function plan() {
  const { source, release } = readGrounds('parks');
  const taken = createRideTaken();
  const mine = ownWays();
  const all = [];
  const count = {};
  const add = (group, list) => {
    const c = count[group] ||= {};
    for (const s of list) c[s.kind] = (c[s.kind] || 0) + 1;
    all.push(...list);
  };
  const free = (x, z) => taken(x, z) || (mine.on(x, z) ? 'own track' : null);

  const tracks = builtTracks();
  tracks.forEach((t, k) => {
    add(t.type, t.sites);
    add(t.type, stationOf(t, k, taken));
  });
  const reliefs = [...placesOf('luge'), ...placesOf('amusement')].map(p => heightsOf(p.id));
  const luge = luges(reliefs);
  add('luge', luge.sites);
  const ice = slidingCentre();
  add('ice', ice.sites);
  for (const t of tracks) mine.add(t.way, 4.5);
  for (const w of [...luge.ways, ...ice.ways]) mine.add(w, 3.4);
  add('luge', shedsOf(luge.ends, reliefs, free));

  const pools = readGrounds('ride-pools').items;
  const places = {};
  const own = all.filter(t => t.w); // stations and sheds, in every plot that they lie in
  for (const p of placesOf('amusement', 'water', 'splash', 'slope')) {
    const plot = createPlot({ ring: p.points, relief: heightsOf(p.id), taken: free });
    plot.take(...own);
    const seed = seedOf(p.points);
    let list = [];
    let notes = {};
    if (p.what === 'amusement') list = park({ plot, size: p.size, wheel: p.wheel ?? 1, seed });
    else if (p.what === 'slope') list = sledges({ plot, mat: p.mat, seed });
    else {
      const { things, count: c } = waterPark({ plot, size: p.size ?? 0, seed, mapped: pools.filter(q => q.tags.park === p.id).map(q => ({ points: q.points, name: q.tags.name })), wide: Math.abs(area(p.points)) > 500 });
      list = things;
      notes = c;
    }
    add(p.what, list);
    own.push(...list.filter(t => t.w));
    places[p.id] = { name: p.name, what: p.what, things: list.length, ...notes };
  }
  return { all, count, places, tracks, luge, ice, source, release };
}

export function bake({ check = false } = {}) {
  const { source, release, all, ...rest } = plan();
  const rows = all.map(t => ({ x: t.x, z: t.z, row: pack(t) }));
  return { ...writeGroup('rides', rows, { source, release }, { check }), all, ...rest };
}

if (process.argv[1] === import.meta.filename) {
  const check = process.argv.includes('--check');
  const { all, count, places, tiles, bytes, differ, tracks } = bake({ check });
  const kinds = [...new Set(all.map(t => t.kind))];
  console.table(Object.fromEntries(Object.entries(count).map(([k, c]) => [k, Object.fromEntries(kinds.map(n => [n, c[n] || '']))])));
  const what = readPlaces().reduce((c, p) => ({ ...c, [p.what]: (c[p.what] || 0) + 1 }), {});
  console.log('mapped places:', what, 'tracks:', countTracks());
  for (const [id, p] of Object.entries(places)) if (process.argv.includes('--places') || !p.things) console.log(p.things ? 'kept' : 'nothing fits', id.slice(0, 8), JSON.stringify(p));
  for (const t of tracks) console.log(`${t.type}: ${t.points.length} m`);
  console.log(`${all.length} things in ${tiles} tiles, ${bytes} bytes`);
  if (check && differ.length) {
    console.error('differ:', differ.join(' '));
    process.exit(1);
  }
}
