// Cell-level hints can miss a rural destination whose nearest stop is across a
// boundary. Search offline using actual boarding and alighting calls.
// Only the interchange coordinates ship. The game still checks both legs.
import { readFileSync } from 'node:fs';
import { joinTiles } from '../../public/traffic-ext/bus-net.js';
import { REGIONS, WALK, transferPlanner, planTiles } from '../../public/app-ext/regional/access/local-cells.js';
import { cell, pageFor } from '../../public/app-ext/regional/access/local-hubs.js';
import { findLocal } from '../../public/app-ext/regional/access/local-search.js';
import { findTransfer } from '../../public/app-ext/regional/access/local-transfer.js';
import { separation } from '../../public/app-ext/regional/access/plan.js';

const root = new URL('../../public/', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name, root)));
const pin = (x, z) => ['Stop', '', 'p', x, z];

// Index calls once by walk-sized squares. Split at a missing call or
// turnaround, allowing the terminus itself on both sides.
function callsBySquare(tile) {
  const squares = new Map();
  for (const region of REGIONS) {
    const files = read('bus/' + region + '/index.json');
    const routes = joinTiles(files.map(key => tile('bus/' + region + '/t_' + key + '.json')));
    for (const { stops, turn } of routes.values()) {
      let leg = [];
      for (let i = 0; i < stops.length; i++) {
        const { x, z, name, i: index } = stops[i];
        if (!name) { leg = []; continue; }
        if (i && index !== stops[i - 1].i + 1) leg = [];
        const point = pin(Math.round(x), Math.round(z));
        const key = Math.floor(point[3] / WALK) + '/' + Math.floor(point[4] / WALK);
        if (!squares.has(key)) squares.set(key, []);
        const square = squares.get(key);
        square.push({ leg, index: leg.length });
        leg.push(point);
        if (turn > 0 && index === turn) {
          leg = [point];
          square.push({ leg, index: 0 });
        }
      }
    }
  }
  return squares;
}

// For each service keep the nearest outer walk that can reach the
// interchange. Match the same platform, with no guessed street crossing.
function reachable(squares, endpoint, step) {
  const x = Math.floor(endpoint[3] / WALK), z = Math.floor(endpoint[4] / WALK);
  const result = new Map();
  for (let u = x - 1; u <= x + 1; u++) for (let v = z - 1; v <= z + 1; v++) {
    const calls = squares.get(u + '/' + v);
    if (!calls) continue;
    for (const { leg, index } of calls) {
      const distance = separation(leg[index], endpoint);
      if (distance > WALK) continue;
      for (let j = index + step; j >= 0 && j < leg.length; j += step) {
        const point = leg[j], key = point[3] + '/' + point[4];
        const prev = result.get(key);
        if (!prev || distance < prev.distance) result.set(key, { point, distance });
      }
    }
  }
  return result;
}

export async function stationHubs(pages) {
  const data = read('app-ext/regional-index.json');
  // Keep existing station links nationwide. For the additional services,
  // use the destination's recorded district, never a substring of its name.
  const services = ['machinery', 'school', 'clinic', 'pharmacy'];
  const regional = /^(강원|충북|충남|전북|전남광주|경북|경남|제주|세종시|대전|부산|대구|울산) /;
  const places = kind => data.nearby[kind].flatMap(box =>
    read('korea/regional-pages/' + box.at(-1) + '.json'))
    .filter(row => !services.includes(kind) || regional.test(data.areas[row[4]]))
    .map(([, x, z, , area]) => ({ point: pin(x, z), area: data.areas[area] }));
  const stations = places('rail').map(row => row.point);
  const grid = read('app-ext/regional/bus-cells.json');
  const tiles = new Map();
  function tile(path) {
    if (!tiles.has(path)) tiles.set(path, read(path));
    return tiles.get(path);
  }
  const squares = callsBySquare(tile);
  // Nearby places often use the same station. Keep only the last
  // station's two directional catchments, never a map per place.
  let hub, arrivals, departures;
  const context = { signal: new AbortController().signal, assetUrl: path => path, readTile: tile };
  // A facility and a rail entrance can share the same coordinates.
  const emitted = new Set();
  async function add(start, end, station) {
    const trip = [start[3], start[4], end[3], end[4]].join('/');
    if (emitted.has(trip)) return;
    const origin = cell(start[3], start[4]), target = cell(end[3], end[4]);
    const page = pages[pageFor(origin)];
    const [points, groups] = page.cells[origin] ?? [[], []];
    const ids = groups.find(([ends]) => ends.includes(target))?.[1] ?? [];
    const plan = transferPlanner(grid, start, end);
    if ((await findLocal(start, end, context, planTiles(grid, start, end))).rides.length) return;
    if (hub !== station) {
      hub = station;
      arrivals = departures = undefined;
    }
    const left = start === station ? (departures ??= reachable(squares, start, 1)) : reachable(squares, start, 1);
    if (!left.size) return;
    const right = end === station ? (arrivals ??= reachable(squares, end, -1)) : reachable(squares, end, -1);
    if (!right.size) return;
    const options = [], direct = separation(start, end);
    for (const [key, { point, distance }] of left) {
      const other = right.get(key);
      if (other && distance + other.distance < direct) {
        options.push({ point, walk: distance + other.distance });
      }
    }
    if (!options.length) return;
    for (const id of ids) {
      const centre = pin(points[2 * id], points[2 * id + 1]);
      if ((await findTransfer(start, centre, end, context, plan)).pairs.length) return;
    }
    for (const { point } of options.sort((a, b) => a.walk - b.walk)) {
      const result = await findTransfer(start, point, end, context, plan);
      if (!result.pairs.some(p => !p.gap && p.first.to[0] === p.second.from[0])) continue;
      const links = page.stationLinks ??= [];
      emitted.add(trip);
      links.push(start[3], start[4], end[3], end[4], point[3], point[4]);
      return;
    }
  }
  const seen = new Set();
  const kinds = ['village', 'hamlet', 'market', 'traditional', 'fishery', 'civic',
    'touristinfo', 'forest', 'heritage', 'temple', 'museum', 'attraction', 'waterfall',
    'homestay', 'library', 'bookstore', 'monument', 'sport', 'lighthouse',
    ...services];
  function nearest(place, skip) {
    let best, distance = Infinity;
    for (const station of stations) {
      if (skip && station[3] === skip[3] && station[4] === skip[4]) continue;
      const gap = separation(station, place);
      if (gap < distance) {
        best = station;
        distance = gap;
      }
    }
    return { station: best, distance };
  }
  async function connect(place, { station, distance }) {
    if (distance <= WALK || distance > 30000) return;
    await add(place, station, station);
    await add(station, place, station);
  }

  const origins = new Set(['village', 'hamlet', 'fishery', 'homestay', 'machinery']);
  const servicesInTown = new Set(['traditional', 'clinic', 'pharmacy', 'library', 'civic']);
  const districts = new Map();
  function remember(kind, point, area) {
    if (!origins.has(kind) && !servicesInTown.has(kind)) return;
    if (!regional.test(area) || !area.endsWith('군')) return;
    if (!districts.has(area)) districts.set(area, { sources: new Map(), targets: new Map() });
    const { sources, targets } = districts.get(area);
    const key = point[3] + '/' + point[4];
    if (origins.has(kind)) sources.set(key, point);
    else {
      if (!targets.has(kind)) targets.set(kind, new Map());
      targets.get(kind).set(key, point);
    }
  }

  const counties = [];
  for (const kind of kinds) for (const { point: place, area } of places(kind)) {
    remember(kind, place, area);
    const key = place[3] + '/' + place[4];
    if (seen.has(key)) continue;
    seen.add(key);
    const first = nearest(place);
    if (area?.endsWith('군')) counties.push([place, first.station]);
    await connect(place, first);
  }

  // The closest station in a rural area can be on a different bus
  // network. Try the second distinct station in both directions too.
  for (const [place, first] of counties) await connect(place, nearest(place, first));

  // County trips need not pass a railway station. Check up to three
  // destinations per service because adjacent villages may be served
  // by different lines. Keep only verified, direction-specific transfers.
  for (const { sources, targets } of districts.values()) {
    for (const place of sources.values()) {
      for (const group of targets.values()) {
        const closest = [...group.values()].map(station => ({ station, distance: separation(station, place) }))
          .filter(({ distance }) => distance > WALK && distance <= 30000)
          .sort((a, b) => a.distance - b.distance).slice(0, 3);
        for (const target of closest) await connect(place, target);
      }
    }
  }
}

// Rebuild just these links against the committed hub pages. An update to
// the underlying stop network still goes through the full hubs.mjs bake.
if (process.argv[1] === import.meta.filename) {
  const { writeFileSync } = await import('node:fs');
  const { PAGES, LIMIT } = await import('../../public/app-ext/regional/access/local-hubs.js');
  const path = id => new URL('korea/bus-hubs/' + id + '.json', root);
  const pages = Array.from({ length: PAGES }, (_, id) => {
    const page = read(path(id));
    delete page.stationLinks;
    return page;
  });
  await stationHubs(pages);
  const output = pages.map((page, id) => {
    const text = JSON.stringify(page) + '\n';
    if (Buffer.byteLength(text) > LIMIT) throw Error('Oversize hub page ' + id);
    return text;
  });
  let links = 0;
  for (const [id, text] of output.entries()) {
    links += (pages[id].stationLinks?.length ?? 0) / 6;
    if (readFileSync(path(id), 'utf8').replaceAll('\r\n', '\n') === text) continue;
    if (process.argv.includes('--check')) throw Error('Stale station hints ' + id);
    writeFileSync(path(id), text);
  }
  console.log('Directed station and county connections', links);
}
