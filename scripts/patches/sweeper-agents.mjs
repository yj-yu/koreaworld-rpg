// public/data/traffic-meta.json (one-line JSON) agentSpec: the regional road sweeper kind. Use: node scripts/patches/sweeper-agents.mjs
//   sweeper (new kind, +1 draw call while one runs): truck_1t "pack" body (the compactor's: no sweeper shape is baked) in municipal
//   orange, 2 sweepers, 9 m/s. Zone 'sweep' in freightSpec (no len/wid: the body's own size): src/traffic/index.js runs them only in
//   the sweeping hours of public/traffic-ext/night-services.js (regional 04:30 to 07:00), which adds their gutter brushes.
// Fails without writing if already applied, if there is no compactor row to copy the body from, or if the file is not in
// JSON.stringify form.
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/traffic-meta.json', import.meta.url);
const s = readFileSync(P, 'utf8'), M = JSON.parse(s);
if (JSON.stringify(M) !== s.trimEnd()) { console.error('sweeper-agents: traffic-meta.json is not in JSON.stringify form'); process.exit(1); }
if (M.agentSpec.some(r => r[0] === 'sweeper') || M.freightSpec?.sweeper) { console.error('sweeper-agents: already applied'); process.exit(1); }
if (!M.agentSpec.some(r => r[0] === 'garbage' && r[1] === 'truck_1t' && r[2] === 'pack')) { console.error('sweeper-agents: no truck_1t pack row'); process.exit(1); }
M.agentSpec.push(['sweeper', 'truck_1t', 'pack', 2, 0, null, [0xf08a24, 0xe8801c], 9]);
M.freightSpec = { ...M.freightSpec, sweeper: { z: 'sweep' } };
writeFileSync(P, JSON.stringify(M));
console.log('sweeper-agents: traffic-meta.json agentSpec +sweeper, freightSpec.sweeper');
