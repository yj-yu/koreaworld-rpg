// Bakes public/data/raceways/<site>.json from data/raceways/osm.json (OpenStreetMap, ODbL 1.0) and the published figures in lib/raceways/sites.mjs.
//   MEASURED: course, pit lanes, stands, garages, numbered corners, heights without `guess`. COMPUTED: the racing line. ESTIMATED: everything named in sites.mjs, and the depth of the run-off, which
//   ends before the buildings, roads and water of the game's own map. Usage: node scripts/bake-raceways.mjs [--check]
import fs from 'node:fs';
import { cellOf, xz } from './lib/korea-cells.mjs';
import { lcAt } from './lib/korea-landcover.mjs';
import { outlines, standsFor } from './lib/raceways/blocks.mjs';
import { SITES } from './lib/raceways/sites.mjs';
import { facing, floorAll, layTrack, packed, project, ringOf, roomBeside } from './lib/raceways/layout.mjs';
import { corners, even, nearestOn } from '../public/raceways/loop.js';

const { hypot, max, min, round } = Math;
const OSM = JSON.parse(fs.readFileSync(new URL('../data/raceways/osm.json', import.meta.url), 'utf8')).sites;
const BLOCKS = JSON.parse(fs.readFileSync(new URL('../data/raceways/blocks.json', import.meta.url), 'utf8'));
const WATER = 13;
const d1 = v => +v.toFixed(1);

/** A line with points every step metres, its own ends kept */
function thread(points, step) {
  const out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const n = max(1, Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  return out;
}

/** Outlines of the game's map round some points */
function wallsRound(points) {
  const [xs, zs] = [0, 1].map(k => points.map(p => p[k]));
  const [x0, x1, z0, z1] = [min(...xs), max(...xs), min(...zs), max(...zs)].map((v, i) => Math.floor((v + (i % 2 ? 60 : -60)) / 500));
  const out = [];
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) out.push(...cellOf(i, j).b);
  return out;
}

/** Height of a stand or garage: of the block of the game's map that stood there, else a guess */
function heightOf(ring, id, otherwise) {
  const block = (BLOCKS[id] || []).filter(b => standsFor(b.ring, [ring])).sort((a, b) => b.ring.length - a.ring.length || b.high - a.high)[0];
  return block ? { high: block.high, ...(block.guess && { guess: 1 }) } : { high: otherwise, guess: 1 };
}

export function bake(site) {
  const { ways, turns } = OSM[site.id];
  const points = id => project(ways[id].points);
  const rings = site.tracks.map(t => ringOf(t.course.map(id => ways[id].points)));
  const all = rings.flat();
  const origin = [0, 1].map(k => round((min(...all.map(p => p[k])) + max(...all.map(p => p[k]))) / 2));
  const [stands, garages] = [site.stands, site.garages].map(ids => outlines(ways, ids));
  const walls = [...wallsRound(all), ...[...stands, ...garages].map(r => r.flat())];
  const wet = (x, z) => lcAt(x, z) === WATER;
  const numbered = turns.map(([lat, lon, name]) => [...xz(lon, lat), name]);
  const paths = [...site.paths.map(([id, width]) => ({ id, width })), ...site.tracks.filter(t => t.pit).map(t => ({ id: t.pit, width: t.kind === 'kart' ? 5 : 7, pit: t.id }))]
    .map(p => ({ ...p, points: thread(points(p.id), 8) }));

  const tracks = site.tracks.map((t, q) => {
    const { T, line } = layTrack(t.kind, rings[q], t.width, t.start && points(t.start).slice(0, -1));
    const other = [...paths.map(p => ({ points: p.points, half: p.width / 2 })), ...site.tracks.flatMap((u, k) => (k === q ? [] : [{ points: [...rings[k], rings[k][0]], half: u.width / 2 }]))];
    const [left, right] = roomBeside(t.kind, T, t.width, { other, walls, wet });
    const pit = t.pit && paths.find(p => p.id === t.pit);
    let bridge;
    if (t.bridge) {
      const [a, b] = [points(t.bridge)[0], points(t.bridge).at(-1)].map(p => nearestOn(T, ...p).s);
      bridge = [d1(a), d1(b)];
    }
    return {
      id: t.id, kind: t.kind, name: t.name, km: t.km, corners: t.corners, width: t.width, ...(t.guess && { guess: t.guess }),
      mapped: round(T.L), drawn: corners(T).length,
      line: packed(Array.from(T.X, (x, i) => [x, T.Z[i]]), origin), way: floorAll(line), left: floorAll(left), right: floorAll(right),
      ...(bridge && { bridge }),
      ...(pit && { pit: { from: d1(nearestOn(T, ...pit.points[0]).s), to: d1(nearestOn(T, ...pit.points.at(-1)).s) } }),
      turns: numbered.map(([x, z, name]) => ({ ...nearestOn(T, x, z), name })).filter(p => p.far < 14).map(p => [round(p.s), p.name]),
    };
  });
  const asphalt = [...paths.map(p => p.points), ...rings.map(r => even(r, 10))];
  const place = r => ({ x: d1(r.x - origin[0]), z: d1(r.z - origin[1]), yaw: +r.yaw.toFixed(4), long: d1(r.long), deep: d1(r.deep) });
  return {
    id: site.id, name: site.name, x: origin[0], z: origin[1], tracks,
    paths: paths.map(p => ({ width: p.width, ...(p.pit && { pit: p.pit }), line: packed(p.points, origin) })),
    stands: stands.map((r, i) => ({ ...place(facing(r, asphalt)), ...heightOf(r, site.id, 9), roof: ways[site.stands[i]].tags.building === 'roof' ? 1 : 0 })),
    garages: garages.map((r, i) => ({ ...place(facing(r, asphalt)), ...heightOf(r, site.id, 11) })),
  };
}

if (process.argv[1]?.endsWith('bake-raceways.mjs')) {
  const check = process.argv.includes('--check');
  for (const site of SITES) {
    const data = bake(site);
    const url = new URL(`../public/data/raceways/${site.id}.json`, import.meta.url);
    const text = JSON.stringify(data) + '\n';
    if (check && fs.readFileSync(url, 'utf8') !== text) throw Error(`${site.id}: run node scripts/bake-raceways.mjs`);
    if (!check) fs.writeFileSync(url, text);
    console.log(site.id, data.x, data.z, round(text.length / 1024), 'KB', data.tracks.map(t => `${t.id}: ${t.mapped} m of ${t.km} km, ${t.drawn} corners of ${t.corners}, ${t.line.length / 2} stations, pit ${JSON.stringify(t.pit)}, bridge ${t.bridge}, turns ${t.turns.length}`).join(' | '));
  }
}
