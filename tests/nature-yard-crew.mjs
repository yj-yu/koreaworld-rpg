// Teams in the drying yards: in season and at their hours, next to the racks and not in them, a cart only where there is a lane, nobody appears before the player
import assert from 'node:assert/strict';
import { layBlock } from '../public/nature/farmland-plan.js';
import { PITCH, RACK, hung } from '../public/nature/drying-racks.js';
import { GREENS, PERSIMMON, filled } from '../public/nature/drying-sheds.js';
import { CART, CRATES, FIGURES, HOLDER, PUSHER, REACHER, SEEN, atWork, busy, choose, near, teamsOf } from '../public/nature/yard-crew-plan.js';
import { ARM, LEFT, LOAD, PLACE, WALK, figures } from '../public/nature/yard-crew-shapes.js';

const DAY = 364;

// ---- year and hours ----

for (let d = 0; d < 366; d++) {
  for (const load of [GREENS, PERSIMMON]) if (busy(load, d)) assert(filled(load, d) > 0 || filled(load, d + 1) > 0, `load ${load}, day ${d}`);
  if (busy(0, d) === 1) assert(hung(d) || hung(d + 1), `pollack, day ${d}`);
}
assert.equal(busy(0, 200) + busy(1, 200) + busy(GREENS, 200) + busy(PERSIMMON, 200), 0);
assert(atWork(0, 9.5, .5) && !atWork(0, 12, 0) && !atWork(0, 20, 0) && !atWork(0, 3, 0));
assert(atWork(PERSIMMON, 10, .5) && !atWork(PERSIMMON, 12.5, 0) && atWork(PERSIMMON, 14, .5));

// ---- places ----

const blockOf = (i, load, angle) => {
  const farm = load < GREENS ? 'racks' : 'sheds';
  return { farm, i, j: 5, pieces: layBlock(i, 5, farm, { fish: load }, angle, DAY).map(p => ({ ...p, y: 0, rise: 0 })) };
};
let pushers = 0;
const all = [];
for (const load of [0, 1, GREENS, PERSIMMON]) {
  let teams = 0;
  for (let i = 0; i < 10; i++) {
    const block = blockOf(i, load, i * .6);
    const racks = block.pieces.filter(p => p.kind === RACK);
    const list = teamsOf(block);
    teams += list.length;
    all.push(...list);
    assert.deepEqual(list, teamsOf(block), 'the same every time');
    for (const t of list) {
      assert.equal(t.load, load);
      assert.deepEqual(t.figures.slice(0, 3).map(f => f.kind), [REACHER, HOLDER, load === PERSIMMON ? CRATES : CART]);
      for (const f of t.figures) {
        const reach = f.kind === PUSHER ? f.walk + 1.5 : 0;
        for (const e of [-1, 0, 1]) {
          const x = f.x + e * reach * Math.cos(f.yaw);
          const z = f.z - e * reach * Math.sin(f.yaw);
          for (const p of racks) {
            const u = Math.cos(p.yaw) * (x - p.x) - Math.sin(p.yaw) * (z - p.z);
            const v = Math.sin(p.yaw) * (x - p.x) + Math.cos(p.yaw) * (z - p.z);
            if (Math.abs(u) < p.l / 2) assert(Math.abs(v) > (f.kind === PUSHER ? .6 * PITCH : .45), `figure ${f.kind} stands ${v.toFixed(2)} m from a rack of load ${load}`);
          }
        }
        if (f.kind === PUSHER) pushers++;
      }
      // who hangs looks at the rack
      const [r] = t.figures;
      const off = q => (Math.abs(Math.cos(q.yaw) * (t.x - q.x) - Math.sin(q.yaw) * (t.z - q.z)) < q.l / 2 ? Math.abs(Math.sin(q.yaw) * (t.x - q.x) + Math.cos(q.yaw) * (t.z - q.z)) : Infinity);
      const p = racks.reduce((a, b) => (off(b) < off(a) ? b : a));
      const side = Math.sin(p.yaw) * (r.x - p.x) + Math.cos(p.yaw) * (r.z - p.z);
      const ahead = Math.sin(p.yaw) * Math.sin(r.yaw) + Math.cos(p.yaw) * Math.cos(r.yaw);
      assert(side * ahead < 0, 'faces the rack');
    }
  }
  assert(teams > 5, `load ${load}: ${teams} teams`);
}
assert(pushers > 3, `${pushers} carts on their way`);

// ---- choice ----

const [first] = all;
const crowd = all.filter(t => t.load === 0);
const there = choose(crowd, new Map(), first.x, first.z, DAY, 9, true);
assert(there.size && [...there.values()].reduce((n, t) => n + t.figures.length, 0) <= FIGURES);
assert([...there.values()].every(t => Math.hypot(t.x - first.x, t.z - first.z) <= SEEN));
assert.equal(choose(crowd, new Map(), first.x, first.z, DAY, 3, true).size, 0, 'nobody at night');
const kept = choose(crowd, there, first.x, first.z, DAY, 3, false);
assert([...kept.values()].every(t => Math.hypot(t.x - first.x, t.z - first.z) < 60) && kept.size === [...there.values()].filter(t => Math.hypot(t.x - first.x, t.z - first.z) < 60).length, 'who is close stays');
const late = choose(crowd, new Map(), first.x, first.z, DAY, 9, false);
assert([...late.values()].every(t => Math.hypot(t.x - first.x, t.z - first.z) >= 60), 'nobody appears close by');
assert(near({ i: 0, j: 0 }, 120, 120) && !near({ i: 0, j: 0 }, 900, 120));

// ---- shapes ----

const S = figures();
const corners = S.P.length / 3;
assert.equal(S.C.length / 3, corners);
assert.equal(S.K.length / 4, corners);
assert(S.P.every(Number.isFinite) && S.counts.every(n => n > 20) && S.counts.length === 6);
const drawn = corners / 3 * FIGURES;
assert(drawn + 11520 <= 20000, `${drawn} triangles of people`);
for (const act of [ARM, LOAD, LEFT]) assert(S.K.some((v, k) => k % 4 === 1 && v === act));
assert(!/undefined|NaN|Placeholder/.test(PLACE + WALK));
console.log(`[OK] ${all.length} teams looked at, ${drawn} triangles at most`);
