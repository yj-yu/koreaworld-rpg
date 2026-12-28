#!/usr/bin/env node
// The small things of the map that stand in the open outside Seoul: gates, arms of car parks, bollards, public toilets, recycling points, viewpoints, fountains, drinking
// water, hydrants -> public/data/grounds/standing_*.bin, format in public/grounds/standing/format.js
//   MEASURED: places, some outlines and heights (data/grounds/standing.json.gz), the road or path each one belongs to (standing-ways.json.gz), all OpenStreetMap through
//   Overture, ODbL. ESTIMATED: what the rules in lib/grounds/standing/ say.    Baked after pitches, playgrounds, barriers and masts, whose places it reads.
//   node scripts/bake-grounds-standing.mjs [--check]     --check: only compare with what is written
import { pathToFileURL } from 'node:url';
import { hash } from '../public/nature/kit.js';
import { packThing } from '../public/grounds/standing/format.js';
import { landAt } from './bake-salt-pans.mjs';
import { writeGroup } from './lib/grounds/pack.mjs';
import { centroid } from './lib/grounds/shapes.mjs';
import { readGrounds } from './lib/grounds/source.mjs';
import { createArms } from './lib/grounds/standing/arms.mjs';
import { bollards, nearest } from './lib/grounds/standing/bollards.mjs';
import { gate } from './lib/grounds/standing/gates.mjs';
import { toilet, waste } from './lib/grounds/standing/huts.mjs';
import { createRoom } from './lib/grounds/standing/room.mjs';
import { createSquares } from './lib/grounds/standing/squares.mjs';
import { viewpoint } from './lib/grounds/standing/views.mjs';
import { fountain, hydrant, tap } from './lib/grounds/standing/water.mjs';
import { readTrails, readWays } from './lib/grounds/standing/ways.mjs';

const SQUARE = 2000;
// what cannot give way comes first
const ORDER = ['gate', 'swing_gate', 'lift_gate', 'height_restrictor', 'bollard', 'fountain', 'toilets', 'waste_disposal', 'recycling', 'viewpoint', 'drinking_water', 'fire_hydrant'];

/** Metres round a thing that nothing else of this group takes */
const roomOf = ({ kind, wide, deep }) => (['leaves', 'slide', 'chain', 'bar', 'wicket', 'arm', 'limit'].includes(kind) ? wide / 2 : Math.hypot(wide, deep) / 2);

const middle = P => (P.length > 2 ? centroid(P) : [0, 1].map(k => P.reduce((s, p) => s + p[k], 0) / P.length));

export function plan() {
  const { items, source, release } = readGrounds('standing');
  const [room, ways, trails, { arm, limit }] = [createRoom(), readWays(), readTrails(), createArms()];
  const others = nearest(items.filter(s => s.kind === 'bollard').map(s => middle(s.points)), createSquares(), 10);
  const by = {
    gate, swing_gate: gate, lift_gate: arm, height_restrictor: limit, bollard: bollards, fountain, toilets: toilet, waste_disposal: waste, recycling: waste, viewpoint, drinking_water: tap, fire_hydrant: hydrant,
  };
  const all = items.map(s => ({ ...s, at: middle(s.points) })).map(s => ({ s, q: s.at.map(v => Math.floor(v / SQUARE)) }));
  all.sort((a, b) => a.q[0] - b.q[0] || a.q[1] - b.q[1] || ORDER.indexOf(a.s.kind) - ORDER.indexOf(b.s.kind) || (a.s.id < b.s.id ? -1 : 1));
  const [things, lost] = [[], {}];
  for (const { s } of all) {
    const [x, z] = s.at;
    const seed = k => hash(Math.round(x * 2), Math.round(z * 2), 70 + k);
    const thing = by[s.kind]({ ...s, x, z, way: ways(s.id), cover: landAt(x, z)?.cover, seed }, { room, trails, others });
    if (thing.why) {
      lost[thing.why] ||= {};
      lost[thing.why][s.kind] = (lost[thing.why][s.kind] || 0) + 1;
      continue;
    }
    room.put(thing.x, thing.z, roomOf(thing));
    things.push({ ...thing, mapped: s.kind });
  }
  return { things, lost, mapped: items.length, source, release };
}

export function bake({ check = false } = {}) {
  const { things, lost, mapped, source, release } = plan();
  return { ...writeGroup('standing', things.map(t => ({ x: t.x, z: t.z, row: packThing(t) })), { source, release }, { check }), things, lost, mapped };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes('--check');
  const { things, lost, mapped, tiles, bytes, differ } = bake({ check });
  const count = (list, of) => list.reduce((t, p) => ({ ...t, [of(p)]: (t[of(p)] || 0) + 1 }), {});
  console.log(`standing: ${things.length} kept of ${mapped}:`, JSON.stringify(count(things, t => t.mapped)));
  console.log('forms:', JSON.stringify(count(things, t => t.kind)));
  for (const [why, of] of Object.entries(lost)) console.log(`  left out, ${why}: ${Object.values(of).reduce((a, b) => a + b)}`, JSON.stringify(of));
  console.log(`${tiles} tiles, ${bytes} bytes`);
  if (check && differ.length) {
    console.error('differ:', differ.join(' '));
    process.exit(1);
  }
}
