// The shops ask for every spot whether it lies on a car-free street (pedOf in public/props/shop-fronts.js). The answer comes from a
// grid of the streets near the spot. It must be the same as from a plain look at every street of the country.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { make } from '../public/props/shop-fronts.js';
import { pedLines } from '../public/npc/regional-crowd.js';

const { pedOf, PED_D } = make({ THREE: {}, lin: c => c });
const { origin } = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const lines = [...pedLines(JSON.parse(fs.readFileSync('public/traffic-ext/car-free.json', 'utf8')).w, origin),
  { P: [[-310, -20], [420, 260], [420, 260], [420, -700]] }, { P: [[50, 50], [100, 50]] }]; // long, slanted, a point, along a cell edge
const S = lines.flatMap(l => l.P.slice(1).map((b, i) => [...l.P[i], ...b]));
const plain = (x, z) => S.some(([ax, az, bx, bz]) => {
  const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz, t = l2 ? Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / l2)) : 0;
  return Math.hypot(ax + vx * t - x, az + vz * t - z) < PED_D;
});
let seed = 7, yes = 0, asked = 0;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const ped = pedOf(lines);
for (const [ax, az, bx, bz] of S) for (let i = 0; i < 40; i++) {
  const t = rnd() * 1.1 - .05, x = ax + (bx - ax) * t + (rnd() - .5) * 30, z = az + (bz - az) * t + (rnd() - .5) * 30, want = plain(x, z);
  assert.equal(ped(x, z), want, `${x}, ${z}`);
  asked++; yes += want;
}
assert.ok(yes > asked * .2 && yes < asked * .8, 'both answers asked for');
assert.equal(pedOf([]), null);
console.log(`[PASS] ${asked} spots near ${S.length} street pieces, ${yes} on a car-free street, same as the plain look`);
