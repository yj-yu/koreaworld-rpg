import assert from 'node:assert/strict';
import { piers } from '../public/journey/islands/piers.js';
import { nearest, meetingDistance } from '../public/journey/islands/network.js';
import { nearby } from '../public/journey/islands/connections.js';

let samples = 0;
for (const pier of Object.values(piers)) {
  for (const anchor of [pier, pier.hall].filter(Boolean)) {
    for (const limit of new Set([180, pier.radius])) {
      for (const offset of [-0.001, 0, 0.001]) {
        for (const angle of [0, Math.PI / 4, Math.PI / 2, Math.PI]) {
          const pos = {
            lat: anchor.lat + Math.sin(angle) * (limit + offset) / 110950,
            lon: anchor.lon + Math.cos(angle) * (limit + offset) / 88237.38,
          };
          const metres = meetingDistance(pos, pier);
          assert.equal(meetingDistance(pos, pier, limit), metres <= limit ? metres : Infinity);
          const first = nearby(pos)[0];
          assert.deepEqual(nearest(pos), first.metres <= 180 ? first : null);
          samples++;
        }
      }
    }
  }
}
for (const bad of [null, {}, { lat: NaN, lon: 0 }]) assert.equal(nearest(bad), null);
console.log('Pier boundary checks passed', samples);
