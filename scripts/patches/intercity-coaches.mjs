// [BLDG-B] Two more coach agents (agentSpec 'coach' count 4 -> 6) for the intercity express coach routes on the expressways
//   (public/traffic-ext/intercity.js; src/traffic/index.js gives coach slots 4 and up ag.ic). The terminal loops keep slots 0 to 3.
// Usage: node scripts/patches/intercity-coaches.mjs (fails if the coach row is not 4 or 6; running it again changes nothing)
import fs from 'node:fs';
const P = 'public/data/traffic-meta.json', J = JSON.parse(fs.readFileSync(P, 'utf8'));
const row = J.agentSpec.find(r => r[0] === 'coach');
if (!row || (row[3] !== 4 && row[3] !== 6)) throw new Error(`[intercity-coaches] coach row not as expected: ${JSON.stringify(row)}`);
const was = row[3]; row[3] = 6;
fs.writeFileSync(P, JSON.stringify(J));
console.log(`[intercity-coaches] coach agents ${was} -> 6`);
