#!/usr/bin/env node
// Single things of streets, parks and trails outside Seoul: lamps, benches, guideposts and boards, artworks, bins, bicycle racks, charging bays, post boxes and machines
// -> public/data/grounds/points_*.bin, format in public/grounds/points/format.js
//   MEASURED: places, names, some outlines (data/grounds/points.json.gz), the ways beside them (points-ways.json.gz), all OpenStreetMap through Overture, ODbL.
//   ESTIMATED: what the rules in lib/grounds/points/ say.    Baked last of the grounds: it reads what the others have written.
//   node scripts/bake-grounds-points.mjs [--check]     --check: only compare with what is written
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { packThing } from '../public/grounds/points/format.js';
import { hash } from '../public/nature/kit.js';
import { landAt } from './bake-salt-pans.mjs';
import { writeGroup } from './lib/grounds/pack.mjs';
import { artwork } from './lib/grounds/points/art.mjs';
import { information } from './lib/grounds/points/boards.mjs';
import { lamp } from './lib/grounds/points/lamps.mjs';
import { createPlaces } from './lib/grounds/points/place.mjs';
import { regionalRacks } from './lib/grounds/points/regional-racks.mjs';
import { bench } from './lib/grounds/points/seats.mjs';
import { bin, charger, machine, postbox, rack, readStations } from './lib/grounds/points/service.mjs';
import { centroid } from './lib/grounds/shapes.mjs';
import { readGrounds } from './lib/grounds/source.mjs';
import { createSquares } from './lib/grounds/standing/squares.mjs';
import { readWays } from './lib/grounds/standing/ways.mjs';

const SQUARE = 2000;
// what cannot give way comes first
const ORDER = ['artwork', 'charging_station', 'bicycle_parking', 'information', 'street_lamp', 'bench', 'vending_machine', 'post_box', 'waste_basket', 'atm'];
const BY = {
  artwork, charging_station: charger, bicycle_parking: rack, information, street_lamp: lamp, bench, vending_machine: machine, post_box: postbox, waste_basket: bin,
  atm: () => ({ why: 'in the wall of a bank or shop' }),
};

const middle = P => (P.length > 2 ? centroid(P) : [0, 1].map(k => P.reduce((s, p) => s + p[k], 0) / P.length));
/** Metres round a thing that nothing else of this group takes */
const roomOf = ({ wide, deep }) => Math.hypot(wide, deep) / 2;

export function plan() {
  const { items, source, release } = readGrounds('points');
  const more = JSON.parse(gunzipSync(readFileSync(new URL('../data/grounds/points-ways.json.gz', import.meta.url))));
  const [room, ways, stations] = [createPlaces(), readWays('points'), readStations()];
  const kept = { lamp: createSquares(), bin: createSquares() }; // near.lamp(x, z, r): one that is kept already stands within r metres
  const near = Object.fromEntries(Object.entries(kept).map(([kind, of]) => [kind, (x, z, r) => [...of.near(x, z, r)].some(p => Math.hypot(p[0] - x, p[1] - z) < r)]));
  const all = items.map(s => ({ ...s, at: middle(s.points) })).map(s => ({ s, q: s.at.map(v => Math.floor(v / SQUARE)) }));
  all.sort((a, b) => a.q[0] - b.q[0] || a.q[1] - b.q[1] || ORDER.indexOf(a.s.kind) - ORDER.indexOf(b.s.kind) || (a.s.id < b.s.id ? -1 : 1));
  const [things, lost] = [[], {}];
  for (const { s } of all) {
    const [x, z] = s.at;
    const seed = k => hash(Math.round(x * 2), Math.round(z * 2), 90 + k);
    const found = BY[s.kind]({ ...s, x, z, way: ways(s.id), arms: more.arms[s.id] || [], name: more.names[s.id], cover: landAt(x, z)?.cover, seed }, { room, stations, near });
    if (found.why) {
      lost[found.why] ||= {};
      lost[found.why][s.kind] = (lost[found.why][s.kind] || 0) + 1;
      continue;
    }
    for (const thing of found.all || [found]) {
      room.put(thing.x, thing.z, roomOf(thing));
      kept[thing.kind]?.put([thing.x, thing.z], thing.x, thing.z, thing.x, thing.z);
      things.push({ ...thing, mapped: s.kind, id: s.id });
    }
  }
  const extra = regionalRacks(things, room);
  return { things: things.concat(extra.racks), lost: { ...lost, ...extra.lost }, mapped: items.length + extra.mapped, source, release };
}

export function bake({ check = false } = {}) {
  const { things, lost, mapped, source, release } = plan();
  return { ...writeGroup('points', things.map(t => ({ x: t.x, z: t.z, row: packThing(t) })), { source, release }, { check }), things, lost, mapped };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes('--check');
  const { things, lost, mapped, tiles, bytes, differ } = bake({ check });
  const count = (list, of) => list.reduce((t, p) => ({ ...t, [of(p)]: (t[of(p)] || 0) + 1 }), {});
  console.log(`points: ${new Set(things.map(t => t.id)).size} kept of ${mapped}, as ${things.length} things:`, JSON.stringify(count(things, t => t.mapped)));
  console.log('forms:', JSON.stringify(count(things, t => t.kind)));
  for (const [why, of] of Object.entries(lost)) console.log(`  left out, ${why}: ${Object.values(of).reduce((a, b) => a + b)}`, JSON.stringify(of));
  console.log(`${tiles} tiles, ${bytes} bytes`);
  if (check && differ.length) {
    console.error('differ:', differ.join(' '));
    process.exit(1);
  }
}
