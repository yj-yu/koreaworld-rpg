#!/usr/bin/env node
// Looks for heights that a train can ride on the mapped tracks of roller coasters outside Seoul -> data/grounds/ride-profiles.json, read by scripts/bake-grounds-rides.mjs.
//   The map has their way over the ground and no heights: they are ESTIMATED by a search that is always the same (scripts/lib/grounds/rides/profile.mjs), six
//   minutes for all. What a ride has to keep to is in physics.mjs, and tests/grounds-rides-coasters.mjs asks for it again.
// Run: node scripts/find-ride-profiles.mjs [first digits of the id of one of them]
import { writeFileSync } from 'node:fs';
import { PROFILES, coasters, findAll } from './lib/grounds/rides/coasters.mjs';
import { broken } from './lib/grounds/rides/profile.mjs';

const found = findAll(process.argv[2]);
writeFileSync(PROFILES, '{\n' + Object.entries(found).map(([id, p]) => `${JSON.stringify(id)}: ${JSON.stringify(p)}`).join(',\n') + '\n}\n');
for (const c of coasters(found)) {
  const wrong = broken(c);
  const fast = Math.sqrt(Math.max(...c.ride.v2)) * 3.6;
  console.log(`${c.id}: ${c.n} m, ${(Math.max(...c.h) - c.level).toFixed(1)} m over its station, up to ${fast.toFixed(0)} km/h, ${c.loops.length} loops`, wrong.length ? wrong.slice(0, 6) : 'as asked');
}
