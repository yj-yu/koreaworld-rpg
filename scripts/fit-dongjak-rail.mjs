#!/usr/bin/env node
// Line 4 on both sides of Dongjak Bridge. The deck lies 8 to 9 m higher since it follows the survey (src/han-survey.js),
// so the tracks leave Dongjak station uphill and go down north of the bridge, to the ground where they always met it.
// Grades are estimates, 2.4 % in the south and 4 % in the north. Moves public/rail/s_0_1.json only, and only once.
//   node scripts/fit-dongjak-rail.mjs, then scripts/respan-han-rails.mjs for the tracks on the bridge itself.
import fs from 'node:fs';
import path from 'node:path';
import { surveyed } from '../src/han-survey.js';

const FILE = path.resolve(import.meta.dirname, '../public/rail/s_0_1.json'), j = JSON.parse(fs.readFileSync(FILE));
const LIFT = .55, S0 = -189, S1 = -49, N1 = 1285, deck = surveyed[12], [A, yA] = deck[0], [B, yB] = deck.at(-1);
const st = (x, z) => [(x-218.8)*.20937-(z-6760.2)*.97784, (z-6760.2)*.20937+(x-218.8)*.97784];
let moved = 0;
const lift = (x, z, y) => {
  const [s, l] = st(x, z);
  if (Math.abs(l) > 30 || y > yA) return y;
  let h = y;
  if (s >= S0-1 && s <= A) h = y+(yA+LIFT-23.85)*Math.min(1, Math.max(0, (s-S0)/(S1-S0)));
  else if (s >= B && s <= N1) h = Math.max(y, yB+LIFT-(yB+LIFT-18)*(s-B)/(N1-B));
  if (h > y+.05) moved++;
  return h;
};
const end = j.t['0,6'][0][1]; // the first track ends at the south abutment
let top = 0;
for (let i = 0, h = 0; i < end.length; i += 3) { h += end[i+2]; top = Math.max(top, (h>>2)/10); }
if (top > yA) { console.log('[fit-dongjak-rail] already fitted'); process.exit(); }
for (const rows of Object.values(j.t)) for (const [, p] of rows) {
  let x = 0, z = 0, h = 0, out = 0;
  for (let i = 0; i < p.length; i += 3) {
    x += p[i]; z += p[i+1]; h += p[i+2];
    const n = (h&3) === 1 ? Math.round(lift(x/10, z/10, (h>>2)/10)*10)*4+1 : h;
    p[i+2] = n-out; out = n;
  }
}
for (const rows of Object.values(j.m || {})) for (const m of rows) m[2] = Math.round(lift(m[0], m[1], m[2])*10)/10;
fs.writeFileSync(FILE, JSON.stringify(j));
console.log(`[fit-dongjak-rail] ${moved} rows`);
