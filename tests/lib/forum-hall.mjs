import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../src/three-ns.js';
import { SITES } from '../../public/places/sites.js';
import { goThing, THINGS } from '../../public/ui/things-to-do.js';

const noop = () => ({ addColorStop() {} });
const ctx = new Proxy({}, { get: (o, k) => o[k] ?? noop });
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
const world = JSON.parse(readFileSync('public/data/world-static.json'));

export async function inspect(id, create, venue, build, counts, seats, dimensions) {
  const site = SITES.find((s) => s.id === id);
  const hero = world.heroLandmarks.find((m) => m.id === venue.id);
  assert.equal(site.lat, hero.lat);
  assert.equal(site.lon, hero.lon);
  const x = (hero.lon - 126.978) * 88237.38,
    z = (37.5665 - hero.lat) * 110950;
  const group = new T.Group();
  const p = new T.Vector3();
  const K = {
    g: { st: {}, landmarks: { get: () => ({ x, y: 0, z, nearLoaded: true }) } },
    x,
    z,
    p,
    THREE: T,
    onFoot: () => true,
    add: (m) => {
      group.add(m);
      return m;
    },
    prompt(out, q) {
      if (q.ok()) out.push(q);
    },
  };
  const visit = create(K);
  visit.tick();
  assert.equal(group.children.length, 1, 'one exterior batch per site');
  const triangles = group.children.reduce((n, m) => n + m.geometry.index.count / 3, 0);
  const [gate, , lon, lat, yaw] = world.jumpSpots.find(([name]) => name === venue.name + ' 정문');
  // Search applies a walking direction only when the name and coordinates
  // handed over by Help match the same world pin.
  const [what, , pins] = THINGS.flatMap(([, items]) => items).find(([, , to]) =>
    to?.some(([, a, b]) => lat === a && lon === b),
  );
  const pin = pins.find(([, a, b]) => lat === a && lon === b);
  const visits = [];
  const g = { st: { mode: 'walk' }, ensureSearch: async () => ({ visit: (row) => visits.push(row) }) };
  assert.equal(await goThing(g, what, pin), true);
  assert.equal(visits.length, 1);
  const [[name, , type, px, pz]] = visits;
  assert.equal(name, gate);
  assert.equal(type, 'p');
  assert.ok(Math.hypot(px - (lon - 126.978) * 88237.38, pz - (37.5665 - lat) * 110950) < 1);
  let landing = false;
  for (const d of venue.doors) {
    p.set(x + d.x + d.nx, d.y, z + d.z + d.nz);
    const targets = [];
    visit.near(p.x, p.z, targets);
    assert.equal(targets.length, 1, d.sign);
    assert.equal(targets[0].label, venue.label);
    p.y += 4;
    visit.near(p.x, p.z, targets);
    assert.equal(targets.length, 1, 'not through the ceiling');
    const dx = (lon - site.lon) * 88237.38 - d.x,
      dz = (site.lat - lat) * 110950 - d.z;
    if (Math.abs(dx * d.nz - dz * d.nx) < d.half - 0.3 && Math.abs(yaw - d.yaw) < 0.001 && dx * d.nx + dz * d.nz > 3.3)
      landing = true;
  }
  assert.ok(landing, 'arrival faces a door');
  visit.dispose();
  for (const low of [true, false]) {
    let pose = null,
      moved;
    const h = {
      offer(list, q) {
        list.push(q);
      },
      move(...args) {
        moved = args;
      },
      pose(c, o) {
        pose = { c, o };
      },
      K: { g: { st: {} } },
      origin: { x: 0, z: 0 },
    };
    const plan = build(T, { low, hour: low ? 3 : 14 }, venue, venue.doors.at(-1).bay, () => h);
    const { floors, lifts, actions, seats: all } = plan.layout;
    assert.deepEqual(
      floors.map((f) => f.rooms.length),
      counts,
    );
    assert.deepEqual(
      floors[0].rooms.map((r) => [r.w, r.d, r.h]),
      dimensions,
    );
    assert.equal(plan.hit(plan.start.x, plan.start.z), false);
    for (const d of venue.doors) assert.ok(floors[0].rooms[d.bay]);
    for (const f of floors) {
      const y = f.level;
      for (let x = -f.w / 2 + 1; x < f.w / 2 - 1; x += 0.25) assert.ok(!plan.hit(x, 8, y), 'concourse ' + x);
      for (const r of f.rooms) {
        for (let z = 11.3; z > (r.stage ? -2 : r.back + 1.4); z -= 0.18)
          assert.equal(plan.hit(r.x, z, y), false, r.title + ' blocked at ' + z);
        assert.ok(plan.hit(r.x + r.w / 2 - 0.1, -1, y));
        assert.ok(plan.hit(r.x, r.back, y));
        plan.tick(0.1, { x: r.x, z: -1, y });
        for (const q of floors.flatMap((v) => v.rooms)) assert.equal(q.group.visible, r === q);
        if (r.stage) {
          const rows = all.filter((c) => c.level === y && c.z < 0);
          assert.equal(rows.length, seats);
          for (const c of rows) assert.ok(Math.abs(plan.floor(c.x, c.z, c.y) - c.y) < 0.001);
          const c = rows[0],
            near = [];
          plan.near({ x: c.x, z: c.z + 0.75, y: c.y }, near);
          near.find((a) => a.label === '자리에 앉기').run();
          assert.equal(pose.o.seat, 0.46);
          assert.equal(pose.c, c);
        }
      }
    }
    for (const q of [...lifts, ...actions, ...plan.exits]) {
      assert.equal(plan.hit(q.x, q.z, q.y), false, 'inaccessible ' + JSON.stringify([q.x, q.z, q.y]));
    }
    for (const b of lifts) {
      const out = [];
      plan.near(b, out);
      out.find((q) => q.label === b.target.label).run();
      assert.equal(moved[2], floors.find((f) => f.deck === b.target).level);
      assert.equal(plan.hit(...moved), false);
    }
    assert.ok(actions.length > 0);
    const b = actions[0],
      out = [];
    plan.near(b, out);
    out.find((q) => q.label === b.label).run();
    assert.ok(b.time > 0);
    plan.tick(1, b);
    plan.tick(b.seconds, b);
    assert.equal(b.time, 0);
    let count = 0;
    plan.group.traverse((m) => {
      if (!m.isMesh) return;
      if (m.name === 'audience') count += m.count;
      assert.ok(Number.isFinite(m.position.x));
      m.geometry.dispose();
      m.material.map?.dispose();
      m.material.dispose();
      m.dispose?.();
    });
    assert.equal(count, seats);
  }
  console.log(
    '[PASS]',
    id,
    venue.doors.length,
    'entries, halls',
    counts,
    'seats',
    seats,
    'exterior triangles',
    triangles,
  );
}
