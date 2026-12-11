// [BLDG-A] V31 regional meal-time delivery motorbikes: traffic kind 'meal' (scooter_125 "dlv": generic delivery box, no brand; the same
//   geometry and box colours as the Seoul 'delivery' kind, small lamps by length since V29b) in freight zone 'meal'
//   (public/traffic-ext/freight.js: near regional restaurant streets, public/data/meal-hubs.bin, at lunch and dinner). 10 bikes, 12 m/s. Estimated.
// Use: node scripts/patches/meal-delivery.mjs (idempotent)
import fs from 'node:fs';
const P = 'public/data/traffic-meta.json', raw = fs.readFileSync(P, 'utf8'), J = JSON.parse(raw);
if (raw !== JSON.stringify(J)) throw new Error('traffic-meta.json is not in JSON.stringify form');
if (!J.freightSpec) throw new Error('no freightSpec');
const dl = J.agentSpec.find(r => r[0] === 'delivery');
if (!dl || dl[1] !== 'scooter_125' || dl[2] !== 'dlv') throw new Error('delivery row changed');
if (J.agentSpec.some(r => r[0] === 'meal')) { console.log('meal-delivery: already applied'); process.exit(0); }
J.agentSpec.push(['meal', 'scooter_125', 'dlv', 10, 0, null, dl[6], 12]);
J.freightSpec.meal = { z: 'meal' };
fs.writeFileSync(P, JSON.stringify(J));
console.log('meal-delivery: agentSpec +meal (scooter_125:dlv x 10), freightSpec.meal');
