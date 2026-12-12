// [BLDG-A] V44 public/data/traffic-meta.json (one-line JSON): the parked-only construction kind 'crane'. Use: node scripts/patches/site-crane-agents.mjs
//   crane (new kind, count 0 like dump / excav: parked slots only, +1 draw call while one is in view): truck_1t "crane" shape (mobile crane
//   truck, 3 axles, outriggers, raised two-stage yellow boom; scripts/lib/fleet-bake/models.js craneTruck). Its vertex colours are the
//   final colours (palette null = white instance colour). Placed at big construction sites by scripts/bake-site-vehicles.mjs
//   (public/data/site-big, kind 13; parked mixers there are kind 12, the existing mixer kind). Estimated.
// Fails without writing if already applied, if there is no truck_1t dump row, or if the file is not in JSON.stringify form.
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/traffic-meta.json', import.meta.url);
const s = readFileSync(P, 'utf8'), M = JSON.parse(s);
if (JSON.stringify(M) !== s.trimEnd()) { console.error('site-crane-agents: traffic-meta.json is not in JSON.stringify form'); process.exit(1); }
if (M.agentSpec.some(r => r[0] === 'crane')) { console.error('site-crane-agents: already applied'); process.exit(1); }
if (!M.agentSpec.some(r => r[0] === 'dump' && r[1] === 'truck_1t' && r[3] === 0)) { console.error('site-crane-agents: no parked-only truck_1t dump row'); process.exit(1); }
M.agentSpec.push(['crane', 'truck_1t', 'crane', 0, 0, null, null, 5]);
writeFileSync(P, JSON.stringify(M));
console.log('site-crane-agents: traffic-meta.json agentSpec +crane (parked only)');
