// [BLDG-A] V42 public/data/traffic-meta.json (one-line JSON): regional downtown tow trucks and parking enforcement cars. Use:
//   node scripts/patches/parking-enforcement-agents.mjs
//   tow (new kind, +1 draw call while one runs): truck_1t "tow" shape (cab-over, flatbed, rear boom and hook, amber roof beacon; about 7.6 m; baked by
//     scripts/bake-fleet-models.mjs), 2 trucks, 10 m/s, generic tow colours (yellow, white, orange), no marks, length 7.6 m.
//   enforce (new kind, +1 draw call while one runs): sedan_c, 2 cars, 8 m/s (slow patrol), white with a blue side stripe (kindLivery,
//     the packed livery path, pattern 6 = the side band at 0.72 to 0.84 m on side faces), no text or agency mark.
//   Zone 'down' (public/traffic-ext/freight.js): regional downtown by day. All estimated (no enforcement or towing records).
// Fails without writing if already applied, if there is no truck_1t / sedan_c row, or if the file is not in JSON.stringify form.
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/traffic-meta.json', import.meta.url);
const s = readFileSync(P, 'utf8'), M = JSON.parse(s);
if (JSON.stringify(M) !== s.trimEnd()) { console.error('parking-enforcement-agents: traffic-meta.json is not in JSON.stringify form'); process.exit(1); }
if (M.agentSpec.some(r => r[0] === 'tow' || r[0] === 'enforce') || M.freightSpec?.tow || M.kindLivery?.enforce) { console.error('parking-enforcement-agents: already applied'); process.exit(1); }
if (!M.agentSpec.some(r => r[1] === 'truck_1t') || !M.agentSpec.some(r => r[1] === 'sedan_c')) { console.error('parking-enforcement-agents: no truck_1t or sedan_c row'); process.exit(1); }
M.agentSpec.push(['tow', 'truck_1t', 'tow', 2, 0, null, [0xf2c230, 0xf4f6f8, 0xe8892a], 10]);
// the baked sedan_c key (finish 0xf2f4f7, as the sedan row): the traffic pack holds one sedan_c shape
M.agentSpec.push(['enforce', 'sedan_c', 0xf2f4f7, 2, 0, null, [0xf4f6f8], 8]);
M.freightSpec = { ...M.freightSpec, tow: { z: 'down', len: 7.6, wid: 2.4 }, enforce: { z: 'down' } };
// [body, stripe, pattern] per slot
M.kindLivery = { ...M.kindLivery, enforce: [[0xf4f6f8, 0x1d4fa8, 6], [0xf4f6f8, 0x2a6fc4, 6]] };
writeFileSync(P, JSON.stringify(M));
console.log('parking-enforcement-agents: traffic-meta.json agentSpec +tow +enforce, freightSpec tow / enforce (zone down), kindLivery.enforce');
