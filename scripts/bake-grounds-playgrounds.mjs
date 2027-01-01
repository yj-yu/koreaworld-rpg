// The mapped playgrounds outside Seoul -> public/data/grounds/playgrounds_*.bin
//   MEASURED: position and outline (OpenStreetMap leisure=playground through Overture, ODbL), the surface where the map names it.
//   ESTIMATED: the setting (from the buildings of the game round it), sand or rubber elsewhere, fence, entrance, which pieces stand there and where.
//   An outline that a building, road or rail of the game covers in part is cut back. One of which less than half is left is left out, and the count says so.
//   node scripts/bake-grounds-playgrounds.mjs [--check]
import { pathToFileURL } from 'node:url';
import { hash } from '../public/nature/kit.js';
import { ears } from '../public/nature/play-parks.js';
import { encodePlayground } from '../public/grounds/playgrounds/format.js';
import { SMALL_PARKS } from '../public/props/small-parks-data.js';
import { cellOf } from './lib/korea-cells.mjs';
import { writeGroup } from './lib/grounds/pack.mjs';
import { fills, layOut } from './lib/grounds/playgrounds/layout.mjs';
import { around, settingOf, trim } from './lib/grounds/playgrounds/place.mjs';
import { area, centroid, fromSegment, inside, smallestRect } from './lib/grounds/shapes.mjs';
import { readGrounds } from './lib/grounds/source.mjs';

const LEAST = 40;      // square metres
const FENCED = 160;    // metres of outline up to which there may be a fence
const CORNERS = 24;
const SAND = { estate: .15, park: .25, school: .6, village: .45 }; // share without rubber. ESTIMATED
const FENCES = { estate: .55, park: .6, school: .35, village: .3 };
const MACHINES = { estate: 0, school: 0, park: 3, village: 3 };

/** A ring without the corners that make less than tolerance metres of difference, at most CORNERS of them */
export function simple(ring, tolerance = .15) {
  const P = [...ring];
  for (;;) {
    let [least, at] = [Infinity, -1];
    for (let i = 0; i < P.length; i++) {
      const d = fromSegment(...P[i], P[(i + P.length - 1) % P.length], P[(i + 1) % P.length]);
      if (d < least) [least, at] = [d, i];
    }
    if (P.length < 4 || (least > tolerance && P.length <= CORNERS)) return P;
    P.splice(at, 1);
  }
}

/** Items that lie in or on a larger one go */
function withoutDoubles(items) {
  const all = items.map(s => ({ s, size: Math.abs(area(s.points)), at: centroid(s.points) })).sort((a, b) => b.size - a.size || (a.s.id < b.s.id ? -1 : 1));
  const squares = new Map();
  const kept = new Set();
  const key = (x, z) => Math.floor(x / 200) + ',' + Math.floor(z / 200);
  for (const e of all) {
    const [x, z] = e.at;
    const round = [-200, 0, 200].flatMap(a => [-200, 0, 200].flatMap(b => squares.get(key(x + a, z + b)) || []));
    if (round.some(o => Math.hypot(o.at[0] - x, o.at[1] - z) < 4 || inside(x, z, o.s.points) || inside(...o.at, e.s.points))) continue;
    if (!squares.has(key(x, z))) squares.set(key(x, z), []);
    squares.get(key(x, z)).push(e);
    kept.add(e.s);
  }
  return items.filter(s => kept.has(s));
}

/** Small parks of the game that have exercise machines already */
const equipped = SMALL_PARKS.filter(([, , , , F]) => F.some((v, i) => i % 4 === 0 && v === 1)).map(([x, z, size]) => ({ x, z, r: Math.sqrt(size) }));

const named = surface => (surface === undefined ? null : /sand|dirt|ground|earth|gravel|soil|unpaved|grass|wood/.test(surface));

/** The point of a ring nearest to a road or path, else to a building, else the middle of its longest side */
function entranceOf(ring, near) {
  let best = [Infinity, ring[0]];
  for (let i = 0; i < ring.length; i++) {
    const [a, b] = [ring[i], ring[(i + 1) % ring.length]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(l / 2));
    for (let k = 0; k < n; k++) {
      const t = (k + .5) / n;
      const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      let d = 100 - l; // a long side where nothing is near
      for (const q of near.lines) if (!q.rail) d = Math.min(d, fromSegment(...p, q.a, q.b) - q.half);
      if (d < best[0]) best = [d, p];
    }
  }
  return best[1];
}

export function plan() {
  const { items, source, release } = readGrounds('playgrounds');
  const count = { mapped: items.length, double: 0, 'in Seoul': 0, small: 0, covered: 0, crossed: 0, cut: 0 };
  const single = withoutDoubles(items);
  count.double = items.length - single.length;
  const out = [];
  for (const { points, tags } of single) {
    const [mx, mz] = centroid(points);
    if (cellOf(Math.floor(mx / 500), Math.floor(mz / 500)).seoul) { // those of Seoul are in the city's own tiles
      count['in Seoul']++;
      continue;
    }
    const whole = simple(points);
    const size = Math.abs(area(whole));
    if (size < LEAST) {
      count.small++;
      continue;
    }
    const near = around(whole);
    const free = trim(whole, near);
    const ring = free && simple(free, .1).map(p => p.map(v => Math.round(v * 10) / 10));
    if (!ring || Math.abs(area(ring)) < Math.max(LEAST, size / 2)) {
      count.covered++;
      continue;
    }
    if (area(ring) < 0) ring.reverse();
    if (!fills(ring, ears(ring))) {
      count.crossed++;
      continue;
    }
    if (free !== whole) count.cut++;
    const box = smallestRect(ring);
    const [x, z] = [box.x, box.z].map(v => Math.round(v * 10) / 10);
    const yaw = Math.round(box.yaw * 1000) / 1000;
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const local = ([px, pz]) => [c * (px - x) - s * (pz - z), s * (px - x) + c * (pz - z)];
    const seed = Math.floor(hash(Math.round(x), Math.round(z), 91) * 1e6);
    const setting = settingOf(...centroid(ring));
    const told = named(tags.surface);
    const sand = told ?? hash(seed, 1, 12) < SAND[setting];
    const entrance = local(entranceOf(ring, near));
    const perimeter = ring.reduce((sum, p, i) => sum + Math.hypot(p[0] - ring[(i + 1) % ring.length][0], p[1] - ring[(i + 1) % ring.length][1]), 0);
    const { pieces, size: room } = layOut(ring.map(local), {
      setting, sand, seed, entrance,
      machines: equipped.some(p => Math.hypot(p.x - x, p.z - z) < p.r + box.long / 2) ? 0 : Math.min(MACHINES[setting], Math.floor(Math.abs(area(ring)) / 120)),
      blocks: { lines: near.lines.map(l => ({ a: local(l.a), b: local(l.b), reach: l.half + .3 })), buildings: near.buildings.map(P => P.map(local)) },
    });
    out.push({ x, z, yaw, setting, sand, named: told !== null, fence: perimeter < FENCED && hash(seed, 2, 12) < FENCES[setting], ring, entrance, pieces, room });
  }
  return { items: out, count, source, release };
}

export function bake({ check = false } = {}) {
  const { items, count, source, release } = plan();
  const result = writeGroup('playgrounds', items.map(p => ({ x: p.x, z: p.z, row: encodePlayground(p) })), { source, release }, { check });
  return { ...result, items, count };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes('--check');
  const { items, count, tiles, bytes, differ } = bake({ check });
  const tally = of => Object.entries(items.reduce((t, p) => (of(p).forEach(k => { t[k] = (t[k] || 0) + 1; }), t), {})).sort((a, b) => b[1] - a[1]).map(e => e.join(' ')).join(', ');
  console.log(`playgrounds: ${items.length} kept of ${count.mapped}. Left out: ${count.double} double, ${count['in Seoul']} in tiles of Seoul, ${count.small} under ${LEAST} m2, ${count.covered} mostly under buildings or roads, ${count.crossed} with a crossed outline. ${count.cut} cut back`);
  console.log('settings:', tally(p => [p.setting]), '| sand', items.filter(p => p.sand).length, '| fences', items.filter(p => p.fence).length, '| surface of the map', items.filter(p => p.named).length);
  console.log('pieces:', tally(p => p.pieces.map(q => q.name)), '| none', items.filter(p => !p.pieces.some(q => !/seat|notice/.test(q.name))).length);
  console.log(`${tiles} tiles, ${bytes} bytes`);
  if (check && differ.length) {
    console.error('differ:', differ.join(' '));
    process.exit(1);
  }
}
