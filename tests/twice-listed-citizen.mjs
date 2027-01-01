// A citizen listed twice froze the page. Two copies of one place in places.json stood the same people under the same ids
// (npc-places.js), the roster listed that citizen twice (npc.js refreshActive), and the flow grid linked its record twice,
// so the list of its cell ran back into itself and steer never left it (walking.js). Each of the three is checked alone.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// 1. The flow grid, in a child with a time limit: the fault is a loop without an end, which would hang this test, not fail it.
if (process.argv[2] === 'steer') {
  const { pedestrianFlow } = await import('../public/npc/walking.js');
  const flow = pedestrianFlow(() => true), twice = process.argv[3] === 'twice', dt = 1 / 30;
  const man = (x, z, id) => ({ x, y: 30, z, npc: { uuid: id } });
  // two people standing in one 4 m cell, one alone in the next cell, a walker coming at them, a mover far from all of them
  const a = man(-95.4, -263.3, 'a'), b = man(-94.6, -263.9, 'b'), c = man(-91.5, -262.5, 'c'), walker = man(-93, -263.5, 'w'), mover = man(40, 40, 'm');
  const people = twice ? [a, b, c, walker, mover, a, b, c, mover] : [a, b, c, walker, mover];
  flow.frame(people, dt);
  mover.x += 1.2 * dt;
  flow.frame(people, dt);
  const r = flow.steer(walker, -1, 0, 1.3, dt), round = v => +(+v).toFixed(6);
  console.log(JSON.stringify({ scale: round(r.scale), fx: round(r.fx), fz: round(r.fz), blocked: r.blocked, moverVx: round(mover._walk.vx) }));
  process.exit(0);
}
const steer = mode => {
  const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), 'steer', mode], { timeout: 20000, encoding: 'utf8' });
  assert.ok(!r.error && !r.signal, `steer never came back with every citizen listed ${mode} (stopped after 20 s)`);
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
};
const once = steer('once'), twice = steer('twice');
assert.ok(once.scale < 1 || Math.abs(once.fz) > .05, 'the walker slows or steps aside for the people ahead, so they are in the grid: ' + JSON.stringify(once));
assert.ok(Math.abs(once.moverVx - 1.2) < 1e-3, 'a walker keeps the speed it moved at: ' + once.moverVx);
assert.deepEqual(twice, once, 'a citizen listed twice is linked once: same sidestep, same speed (linked twice, the second link wiped the speed)');

// 2. The places: no scene names two people alike, at every spot the data holds more than once and at the hours of each scene.
const THREE = await import('three');
const { create } = await import('../public/npc/npc-places.js');
const PL = JSON.parse(fs.readFileSync('public/data/npc/places.json', 'utf8'));
const toX = lo => (lo - 126.978) * 88200, toZ = la => -(la - 37.5665) * 111000;
let clock = new Date('2026-12-25T11:00:00+09:00'); // a holy day: a group stands before every church
const pl = await create({ getJ: async p => JSON.parse(fs.readFileSync('public/' + p, 'utf8')), toX, toZ, scene: new THREE.Scene(), ar: {}, THREE, ok: () => true, now: () => clock });
const repeated = [];
for (const [list, st] of [['cv', 2], ['lu', 2], ['mk', 2], ['ch', 3]]) {
  const a = PL[list], n = new Map();
  for (let i = 0; i < a.length; i += st) { const k = (toX((a[i + 1] + 12676000) / 1e5) | 0) + ',' + (toZ((a[i] + 3742000) / 1e5) | 0); n.set(k, (n.get(k) || 0) + 1); }
  for (const [k, v] of n) if (v > 1) repeated.push([list, ...k.split(',').map(Number), v]);
}
assert.ok(repeated.some(r => r[0] === 'ch' && r[3] >= 4), 'the data still holds a church more than once (else this part checks nothing): ' + repeated.length);
let scenes = 0, church = 0;
for (const day of ['2026-12-25T11:00:00+09:00', '2026-12-20T11:00:00+09:00', '2026-12-16T11:00:00+09:00']) { // Christmas, a Sunday, a Wednesday
  clock = new Date(day);
  const we = clock.getUTCDay() === 0 || clock.getUTCDay() === 6;
  for (const [list, x, z] of repeated) for (const h of [8, 11, 12.5, 15, 19, 23.5]) {
    const out = pl.ex(x + .5, z + .5, h, false, we), ids = out.map(e => e.i), twiceNamed = ids.filter((id, i) => ids.indexOf(id) !== i);
    assert.deepEqual([...new Set(twiceNamed)], [], `${list} at ${x}, ${z}, ${h} h on ${day.slice(0, 10)}: ids given to two people`);
    scenes += out.length; church += ids.filter(id => id.startsWith('ch:' + x + ',' + z + ':')).length;
  }
}
assert.ok(church > 0, 'the church the data holds four times had its group in front: ' + church);

// 3. The roster: an entry whose id is already in the list is passed over before the citizen of that id is looked up.
const npc = fs.readFileSync('public/npc/npc.js', 'utf8'), from = npc.indexOf('for (const e of extras) {'), to = npc.indexOf('const old = liveCr.get(e.i)', from);
assert.ok(from > 0 && to > from, 'the roster loop over the places\' people');
const head = npc.slice(from, to), stall = head.indexOf('if (e.stall) {'), other = head.indexOf('} else {', stall);
assert.ok(stall > 0 && other > stall && /if \(keptCr\.has\(e\.i\)\) continue;/.test(head.slice(other)), 'an id already listed is passed over, for people who are not at a stall too');

console.log(`[PASS] twice listed citizen: steer comes back, ${repeated.length} repeated spots give ${scenes} people with no id twice, the roster passes over a listed id`);
