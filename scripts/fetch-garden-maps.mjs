#!/usr/bin/env node
// What OpenStreetMap (ODbL, zoom 14 tiles of OpenFreeMap, the map the game itself draws outside Seoul) knows round every garden and zoo of data/gardens:
// names of theme gardens with their places, outlines of zoos, ways and water, car parks. scripts/bake-gardens.mjs sets the pieces by it.
//   Output: data/gardens/osm.json, whole metres of the game. Ways: [half width, x, z, ...]; the tiles give no widths, so these are the usual ones by class.
// Usage: node scripts/fetch-garden-maps.mjs
import fs from 'node:fs';
import path from 'node:path';
import { decodeMVT } from '../src/korea-stream.js';
import { readCsv } from './heritage-kr/csv.mjs';
import { ORIGIN as O, toWorld } from './heritage-kr/ground.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const R = 460;
const N = 2 ** 14;
const HALF = { path: 1.5, service: 2.6, track: 1.8, minor: 3.2, tertiary: 4.5, secondary: 6, primary: 7, trunk: 8, motorway: 9 };
const { asinh, atan, floor, hypot, PI, round, sinh, tan } = Math;
const column = lon => (lon + 180) / 360 * N;
const line = lat => (1 - asinh(tan(lat * PI / 180)) / PI) / 2 * N;
const world = (u, v) => toWorld(atan(sinh(PI * (1 - 2 * v / N))) * 180 / PI, u / N * 360 - 180).map(round);

const template = (await (await fetch('https://tiles.openfreemap.org/planet')).json()).tiles[0];
const tiles = new Map();
async function tile(x, y) {
  const key = `${x}/${y}`;
  if (!tiles.has(key)) {
    const answer = await fetch(template.replace('{z}', 14).replace('{x}/{y}', key));
    if (!answer.ok) throw Error(`${key}: ${answer.status}`);
    const read = decodeMVT(await answer.arrayBuffer());
    const rings = q => q.rings.map(r => r.flatMap((_, i) => (i % 2 ? [] : world(x + r[i] / q.extent, y + r[i + 1] / q.extent))));
    tiles.set(key, Object.fromEntries(['landuse', 'poi', 'water', 'transportation'].map(name => [name, (read(name) || []).map(q => ({ props: q.props, rings: rings(q) }))])));
  }
  return tiles.get(key);
}

const places = {};
for (const row of ['gardens.csv', 'zoos.csv'].flatMap(f => readCsv(path.join(ROOT, 'data/gardens', f)))) {
  const [cx, cz] = toWorld(+row.lat, +row.lon);
  const own = { names: [], zoo: [], lots: [], ways: [], water: [] };
  const inside = P => P.some((_, i) => i % 2 === 0 && hypot(P[i] - cx, P[i + 1] - cz) < R);
  const span = (f, a, k) => [floor(f(a - R / k)), floor(f(a + R / k))].sort((p, q) => p - q);
  const [x0, x1] = span(column, +row.lon, O.kx);
  const [y0, y1] = span(line, +row.lat, O.kz);
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
    const map = await tile(x, y);
    for (const { props, rings: [P] } of map.poi) {
      const name = props['name:ko'] || props.name;
      if (!inside(P)) continue;
      if (props.class === 'parking' || props.subclass === 'parking') own.lots.push(P.slice(0, 2));
      else if (name && ['park', 'garden', 'zoo', 'attraction', 'safari_park'].some(w => w === props.class || w === props.subclass)) own.names.push([name, ...P.slice(0, 2)]);
    }
    for (const { props, rings } of map.landuse) if (props.class === 'zoo') own.zoo.push(...rings.filter(inside));
    for (const { rings } of map.water) own.water.push(...rings.filter(inside));
    for (const { props, rings } of map.transportation) if (HALF[props.class] && !['platform', 'steps'].includes(props.subclass)) own.ways.push(...rings.filter(inside).map(P => [HALF[props.class], ...P]));
  }
  // a thing at the border of two tiles is in both
  for (const key of Object.keys(own)) own[key] = [...new Map(own[key].map(v => [JSON.stringify(v), v])).values()];
  places[row.name] = own;
}
const text = Object.entries(places).map(([name, own]) => `${JSON.stringify(name)}:${JSON.stringify(own)}`).join(',\n');
fs.writeFileSync(path.join(ROOT, 'data/gardens/osm.json'), `{"source":"OpenStreetMap contributors (ODbL), OpenFreeMap vector tiles","release":"${template.match(/planet\/([^/]+)/)?.[1]}","places":{\n${text}\n}}\n`);
for (const [name, own] of Object.entries(places)) console.log(name, Object.entries(own).map(([k, v]) => `${k} ${v.length}`).join(', '), own.names.map(n => n[0]).join('|'));
