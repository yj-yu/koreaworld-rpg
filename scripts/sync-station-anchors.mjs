// Reuse the subway simulation's station centres for the subset of places
// shipped at boot. Entrances and safe teleport pads are separate locations.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

const path = 'public/chunks/manifest.json';
const manifest = JSON.parse(readFileSync(path));
const { origin } = manifest;
const { stations } = JSON.parse(readFileSync('public/data/subway-stations.json'));
const names = new Map(stations.map((s) => [s.id === 'seoul-stn' ? '서울' : s.name, s]));
const changes = [];

for (const place of manifest.places) {
  const station = names.get(place.name);
  if (place.kind !== 'station' || !station) continue;
  const x = (station.lon - origin.lon) * origin.kx;
  const z = (origin.lat - station.lat) * origin.kz;
  const distance = Math.hypot(x - place.x, z - place.z);
  // A matching name alone must not join two stations in different towns.
  assert.ok(distance < 200, place.name);
  // Never change the original spawn point. It also seeds nearby traffic.
  const current = place.center ?? place;
  if (Math.hypot(x - current.x, z - current.z) > 0.008) {
    changes.push([station.name, distance.toFixed(2)]);
    place.center = { x: +x.toFixed(2), z: +z.toFixed(2) };
  }
}
if (process.argv.includes('--write') && changes.length) {
  writeFileSync(path, JSON.stringify(manifest));
  console.table(changes);
} else {
  assert.deepEqual(changes, [], 'Run node scripts/sync-station-anchors.mjs --write');
}
