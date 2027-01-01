// Low main line platforms: furniture (props-ext/rail-platforms.js) and stairs (props-ext/platform-stairs.js) stay on the platform,
// clear of the studded tiles, the stairs and the pillars of the hall
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MAIN_LINE, PLATFORM_ROOFS } from '../public/props-ext/platform-roofs.js';
import { SEOUL_STAIRS, onStair, platformStairs } from '../public/props-ext/platform-stairs.js';
import { fittingBoxes, platformPlan } from '../public/props-ext/rail-platforms.js';
import { lobbyApproach, lobbyLength } from '../public/metro/rail-hubs.js';

const tile = JSON.parse(fs.readFileSync('public/rail/s_-1_0.json')), low = Object.values(tile.p).flat().filter(p => MAIN_LINE.has(p[0][0] + ',' + p[0][1]) && p[0][0] > -7200);
const pillars = Object.values(tile.h).flat().find(h => h[0][0] === -6965 && h[0][1] === 15702)[4];
assert.equal(low.length, 8);
let spots = 0, stairs = 0;
for (const [pp, , y10] of low) {
  const f = pp.map(v => v / 10), n = f.length / 2, y = y10 / 10 - .6;
  const across = z => { const c = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; if ((f[i * 2 + 1] > z) !== (f[j * 2 + 1] > z)) c.push(f[i * 2] + (f[j * 2] - f[i * 2]) * (z - f[i * 2 + 1]) / (f[j * 2 + 1] - f[i * 2 + 1])); } return c.length > 1 ? [Math.min(...c), Math.max(...c)] : null; };
  const plan = platformPlan({ f, y, bands: PLATFORM_ROOFS.get(pp[0] + ',' + pp[1]) });
  plan.spots.forEach((s, i) => {
    spots++;
    assert.ok(!onStair(s.x, s.z), 'nothing stands in a stair');
    for (const full of [true, false]) for (const [x, , z, sx, , sz] of fittingBoxes(i, s, full)) {
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        const u = x + a * sx / 2, v = z + b * sz / 2, wx = s.x + Math.cos(plan.yaw) * u + Math.sin(plan.yaw) * v, wz = s.z - Math.sin(plan.yaw) * u + Math.cos(plan.yaw) * v, e = across(wz);
        assert.ok(e && wx > e[0] + 1.4 && wx < e[1] - 1.4, `thing ${i} keeps off the studded tiles`);
        for (let k = 0; k < pillars.length; k += 2) assert.ok(Math.abs(wx - pillars[k] / 10) > .45 || Math.abs(wz - pillars[k + 1] / 10) > .45, 'and off the pillars');
      }
    }
  });
  const quads = [];
  platformStairs((a, b, c, d) => quads.push(a, b, c, d), across, y, () => true);
  if (quads.length) stairs++;
  for (const [x, h, z] of quads) { const e = across(z); assert.ok(Number.isFinite(h) && x > e[0] + 1.4 && x < e[1] - 1.4, 'stairs keep off the studded tiles'); assert.ok(h > y - .01 && h < 39.2); }
}
assert.ok(spots > 90 && stairs === 6, `${spots} things, stairs on ${stairs} platforms`);
assert.ok(SEOUL_STAIRS.every(([a, b, top]) => Math.abs(a - b) > (top - 30) * 1.6), 'no steeper than 32 degrees');
// trains pass below the entrance stairs: the easternmost track lies 16.7 m behind the doors
const rise = 11.86, route = lobbyApproach({ x: 0, y: 0, z: 0, yaw: 0 }, { x: 0, y: rise, z: lobbyLength(rise), yaw: 0 }).points, over = route.find(p => p.z > 15);
assert.ok(over.y - .62 > 4.6, `clear height ${over.y - .62}`);
console.log('[rail-platforms] PASS', spots, 'things,', stairs, 'platforms with stairs');
