// public/data/traffic-meta.json (one-line JSON) agentSpec: the regional school van kind. Use: node scripts/patches/school-van-agents.mjs
//   schoolvan (new kind, +1 draw call while one runs): suv_mid "van" shape, 4 vans, yellow (Korean child school vans), 12 m/s.
//   Zone 'school' in freightSpec (no len/wid: the van shape's own size): src/traffic/index.js runs them only while
//   public/traffic-ext/school-runs.js says a school run window is on near the player (regional weekdays around 08:00 and 16:00).
// Fails without writing if already applied or the file is not in JSON.stringify form.
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/traffic-meta.json', import.meta.url);
const s = readFileSync(P, 'utf8'), M = JSON.parse(s);
if (JSON.stringify(M) !== s.trimEnd()) { console.error('school-van-agents: traffic-meta.json is not in JSON.stringify form'); process.exit(1); }
if (M.agentSpec.some(r => r[0] === 'schoolvan') || M.freightSpec?.schoolvan) { console.error('school-van-agents: already applied'); process.exit(1); }
if (!M.agentSpec.some(r => r[0] === 'ev' && r[1] === 'suv_mid' && r[2] === 'van')) { console.error('school-van-agents: no suv_mid van row to copy the shape from'); process.exit(1); }
M.agentSpec.push(['schoolvan', 'suv_mid', 'van', 4, 0, null, [0xf5c400, 0xf2bd00, 0xf7c800], 12]);
M.freightSpec = { ...M.freightSpec, schoolvan: { z: 'school' } };
writeFileSync(P, JSON.stringify(M));
console.log('school-van-agents: traffic-meta.json agentSpec +schoolvan, freightSpec.schoolvan');
