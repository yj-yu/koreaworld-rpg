// [BLDG-A] V29 night lights audit: the traffic 'firetruck' kind drew the plain shuttle bus body (no lamps, no beacons, so dark at night
//   and never flashing on emergency runs). It now uses the dedicated fire engine geometry, traffic finish "tr" (scripts/lib/fleet-bake/models.js
//   firetruck(): beacons in the traffic shader's beacon colour, body red that does not read as a tail lamp), length and width from
//   world-static fleetSpecs (8.6 x 2.45 m). Generic model, no marks.
// Use: node scripts/patches/firetruck-model.mjs (idempotent)
import fs from 'node:fs';
const P = 'public/data/traffic-meta.json', raw = fs.readFileSync(P, 'utf8'), J = JSON.parse(raw);
if (raw !== JSON.stringify(J)) throw new Error('traffic-meta.json is not in JSON.stringify form');
const r = J.agentSpec.find(a => a[0] === 'firetruck');
if (!r) throw new Error('no firetruck row in agentSpec');
if (r[1] === 'firetruck' && r[2] === 'tr') { console.log('firetruck-model: already applied'); process.exit(0); }
if (r[1] !== 'shuttle' || r[2] !== null) throw new Error(`firetruck row changed: ${JSON.stringify(r)}`);
r[1] = 'firetruck'; r[2] = 'tr';
fs.writeFileSync(P, JSON.stringify(J));
console.log('firetruck-model: agentSpec firetruck -> firetruck:tr');
