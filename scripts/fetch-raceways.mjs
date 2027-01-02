// Writes data/raceways/osm.json: the asphalt, stands, garages and numbered corners of the circuits in lib/raceways/sites.mjs as OpenStreetMap has them (ODbL 1.0).
// One small box for each circuit from the map call of the public API. Usage: node scripts/fetch-raceways.mjs
import fs from 'node:fs';
import { SITES } from './lib/raceways/sites.mjs';

const out = { source: 'OpenStreetMap contributors, ODbL 1.0', read: new Date().toISOString().slice(0, 10), sites: {} };
for (const s of SITES) {
  const r = await fetch(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${s.box}`, { headers: { 'user-agent': 'map-bake/1.0' } });
  if (!r.ok) throw Error(`${s.id} ${r.status}`);
  const { elements } = await r.json();
  const nodes = new Map(elements.filter(e => e.type === 'node').map(n => [n.id, [n.lat, n.lon]]));
  const want = new Set([...s.tracks.flatMap(t => [...t.course, t.pit, t.start]), ...s.paths.map(p => p[0]), ...s.stands, ...s.garages].filter(Boolean));
  const ways = {};
  for (const e of elements) {
    if (e.type !== 'way' || !want.has(e.id)) continue;
    const { name, building, layer, bridge, width, height } = e.tags;
    ways[e.id] = { v: e.version, tags: JSON.parse(JSON.stringify({ name, building, layer, bridge, width, height })), points: e.nodes.map(n => nodes.get(n)) };
  }
  for (const id of want) if (!ways[id]) throw Error(`${s.id}: way ${id} is not on the map any more`);
  const turns = elements.filter(e => e.tags?.place === 'raceway_turn').map(e => [e.lat, e.lon, e.tags.name]);
  out.sites[s.id] = { ways, turns };
  console.log(s.id, Object.keys(ways).length, 'ways', turns.length, 'corners');
}
const text = JSON.stringify(out, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)(,\s+"[^"]*")?\s+\]/g, (_, a, b, c) => `[${a}, ${b}${c ? ', ' + c.replace(/^,\s+/, '') : ''}]`).replace(/\],\s+\[/g, '], [');
fs.writeFileSync(new URL('../data/raceways/osm.json', import.meta.url), text + '\n');
