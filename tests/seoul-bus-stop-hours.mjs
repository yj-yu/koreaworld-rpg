// Seoul bus shelter lines by their own stop (public/data/seoul-bus-stop-hours.json, OA-12913 and OA-15067; regional-crowd busStopF)
import assert from 'node:assert/strict';
import fs from 'node:fs';
const M = await import('../public/npc/regional-crowd.js');
const J = JSON.parse(fs.readFileSync(new URL('../public/data/seoul-bus-stop-hours.json', import.meta.url), 'utf8'));
assert.ok(J.n > 9000 && /OA-12913/.test(J.src) && J.mean.length === 24 && J.shapes.every(s => s.length === 24), 'table');
assert.equal(M.busStopF(0, 8), 1, 'no table: the model line');
M.setBusStopHours(J);
const xz = (la, lo) => [(lo - 126.978) * 88237.38064104556, -(la - 37.5665) * 110950];
assert.equal(M.busStopAt(...xz(37.45, 126.6)), -1, 'no stop near: the model line');
const fs8 = [], fs18 = [];
for (let i = 0; i < J.n; i++) { fs8.push(M.busStopF(i, 8)); fs18.push(M.busStopF(i, 18)); }
const avg = a => a.reduce((p, q) => p + q, 0) / a.length;
console.log(`[bus] stops ${J.n}, average factor 08:00 ${avg(fs8).toFixed(2)}, 18:00 ${avg(fs18).toFixed(2)}`);
assert.ok(avg(fs8) > .5 && avg(fs8) < 1.2 && avg(fs18) > .5 && avg(fs18) < 1.2, 'the average stop keeps about the model line');
assert.ok(fs8.every(f => f >= 0 && f <= M.BS_MAX), 'bounded');
// morning and evening stops: stops whose boardings peak in the morning (homes) against those that peak in the evening (work)
let am = 0, pm = 0; for (let i = 0; i < J.n; i++) { if (fs8[i] > 1.5 * fs18[i]) am++; if (fs18[i] > 1.5 * fs8[i]) pm++; }
console.log(`[bus] morning stops ${am}, evening stops ${pm}`);
assert.ok(am > 500 && pm > 500, 'both kinds of stop');
const npc = fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8');
assert.match(npc, /fetch\(new URL\('\.\.\/data\/seoul-bus-stop-hours\.json', import\.meta\.url\)\)[^;]*setBusStopHours/, 'npc.js loads the table');
M.setBusStopHours(null);
console.log('[PASS] Seoul shelter lines by stop and hour');
