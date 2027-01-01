// Rules of the top of Namsan (public/sites/namsan-summit-rules.js) and the bare ground of Seoul's landmarks (public/props/hill-cover.js)
import assert from 'node:assert/strict';
import { stage, burn, canLight, token, lunar, VIEWS, COLORS, WISHES, KEEP, days, hang, patina, FIRES } from '../public/sites/namsan-summit-rules.js';
import { make } from '../public/props/hill-cover.js';
import { hash, pip, run, isBldg } from '../src/street-props.js';

assert.equal(stage(10.9, 3), null); assert.equal(stage(11, 3), 'watch'); assert.equal(stage(11.4, 0), 'patrol'); assert.equal(stage(11.7, 6), 'token'); assert.equal(stage(11.9, 2), 'ready'); assert.equal(stage(12.1, 2), 'fire'); assert.equal(stage(12.2, 2), null);
assert.equal(stage(12, 1), null, 'closed on Mondays'); assert.equal(stage(12, 3, true), null, 'not in rain');
const set = 17.3; assert.equal(burn(9, 3, false, set), 0); assert.equal(burn(12.3, 3, false, set), 1); assert.equal(burn(12.3, 1, false, set), 0); assert.equal(burn(18, 1, false, set), 1, 'the evening fire of peace'); assert.equal(burn(18, 1, true, set), 0); assert.equal(burn(21, 3, false, set), 0); assert.equal(burn(9, 3, false, set, true), 1);
assert.ok(canLight(12, 3, false, set) && canLight(17.2, 1, false, set) && !canLight(12, 1, false, set) && !canLight(15, 3, false, set) && !canLight(17.4, 3, true, set)); assert.equal(FIRES.length, 5);
for (let s = 0; s < 500; s++) { const k = token(s), h = t => [...t].map(c => ' ▁▂▃▄▅▆▇'.indexOf(c)), a = h(k.show), fits = k.options.map(o => h(o).every((v, i) => v + a[i] === 8)); assert.equal(k.options.length, 3); assert.deepEqual(fits, [0, 1, 2].map(i => i === k.right), 'seed ' + s); assert.ok(k.options.every(o => h(o).every(v => v > 0))); }
assert.deepEqual(lunar(Date.UTC(2026, 1, 17, 3)), [1, 1]); // Seollal 2026
const seen = new Set(); for (let m = 1; m <= 12; m++) for (const hour of [7, 14, 21]) { const q = { hour, month: m, lunar: [m === 1 ? 12 : m - 1, 10], night: hour > 19, mode: 'clear' }, now = VIEWS.filter(v => v.when(q)); now.forEach(v => seen.add(v.id)); if (hour === 7) assert.ok(now.length); assert.ok(now.length < 6); }
assert.equal(seen.size, 8);
let L = []; for (let i = 0; i < KEEP + 3; i++) L = hang(L, { t: i }); assert.equal(L.length, KEEP); assert.equal(L.at(-1).t, KEEP + 2);
const D = 864e5; assert.equal(days(D * 10, D * 10 + 5), 0); assert.equal(days(D * 10, D * 11), 1); assert.deepEqual([0, 1, 99, 100, 365].map(patina), [0, 1, 1, 2, 3]); assert.equal(COLORS.length, WISHES.length);

// no bush, sapling, rock or grass on the cleared ground of a landmark in Seoul; the slope round it keeps its cover
const HC = make({ hash, pip, run, isBldg }), hill = clear => HC.placeSteps({ tx: 1, tz: 3, H: (x, z) => 100 + z * .3, cover: () => 1, seoul: true, clear }), spot = [750, 1750, 58], inside = a => a.filter(i => Math.hypot(i.x - spot[0], i.z - spot[1]) < spot[2]).length;
const all = hill([]), cut = hill([spot]); assert.ok(inside(all) > 100); assert.equal(inside(cut), 0); assert.equal(cut.length, all.length - inside(all));
console.log('site-namsan-summit ok');
