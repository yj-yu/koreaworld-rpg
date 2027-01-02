import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../src/three-ns.js';
import { SITES } from '../../public/places/sites.js';
import { requestActivity } from '../../public/ui/activity-arrival.js';
import { arrivals } from '../../public/places/forum-entry.js';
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
  // Keep the published front gate and its viewing direction. A second
  // action can take the visitor to the door, but never into a hall.
  {
    assert.equal(pin[3], id, `${gate} must select this building while its entrance loads`);
    const { g } = K;
    Object.assign(g.st, { mode: 'walk', pos: p });
    g.ensureSearch = async () => ({ visit(row) { p.set(row[3], 0, row[4]); return true; } });
    g.places = { live: new Map() };
    let jumps = 0;
    const door = venue.doors.find(d => Math.abs(yaw - d.yaw) < .001 &&
      Math.abs((px - x - d.x) * d.nz - (pz - z - d.z) * d.nx) < d.half);
    assert.ok(door);
    g.teleport = (tx, tz, _, opts) => {
      if (opts.beforeMove() === false) return false;
      jumps++;
      g.st.tpFrom = [];
      opts.onMove();
      p.set(tx, door.y, tz);
      return true;
    };
    assert.ok(await goThing(g, what, pin));
    assert.equal(g.st.activityTrip.id, id);
    const other = { placeId: 'other', kind: 'visit', d: 0, r: 1 };
    assert.equal(g.st.activityTrip.select([other]).icon, '⌛');
    g.places.live.set(id, { part: visit });
    for (let pass = 1; pass <= 2; pass++) {
      if (pass === 2) assert.ok(await goThing(g, what, pin));
      const trip = g.st.activityTrip;
      const step = trip.select([other]);
      assert.ok(step?.label.includes('정문') && trip.waypoint);
      const hop = Math.hypot(p.x - step.x, p.z - step.z);
      if (id === 'ueco') {
        assert.equal(door.bay, 1, 'the UECO plaza faces A2');
        assert.ok(Math.abs(hop - 2.95) < .05, 'from the plaza at 4.95 m to 2 m outside the door');
      } else if (id === 'bexco' || id === 'bexco-2') {
        assert.equal(door.bay, 2, 'the arrival faces the middle bay');
        assert.ok(Math.abs(hop - (id === 'bexco' ? 7 : 6)) < .05, 'stop 2 m outside the selected hall');
      } else assert.ok(hop > 3);
      await Promise.all([step.run(), step.run()]);
      assert.equal(jumps, pass);
      const at = [];
      visit.near(p.x, p.z, at);
      assert.equal(at.length, 1, 'the correct door is now in reach');
      const action = { ...at[0], kind: 'place', d: 1, placeId: id };
      assert.equal(g.st.activityTrip.select([other, action]), action);
      assert.equal(action.label, venue.label);
      assert.equal(g.st.activityTrip.waypoint, null);
      await step.run();
      assert.equal(jumps, pass, 'a stale shortcut cannot teleport again');
    }
    // From a bike the final press is explicit. Losing the save must
    // leave us on the plaza with a retry, never in a hidden entrance.
    const { st } = g;
    let ok = false, writes = 0;
    st.bike = true;
    st.parkBike = () => {
      writes++;
      if (!ok) return false;
      st.bike = false;
      st.parkBike = null;
      return true;
    };
    assert.ok(await goThing(g, what, pin));
    const atPin = p.clone(), ride = st.activityTrip;
    const park = ride.select([other]);
    assert.match(park.label, /자전거.*정문/);
    assert.equal(writes, 0, 'looking at the entrance cannot pause a rental');
    await park.run();
    assert.ok(st.bike && st.activityTrip === ride && p.equals(atPin));
    assert.equal(jumps, 2);
    ok = true;
    const retry = ride.select([other]);
    await Promise.all([retry.run(), retry.run()]);
    assert.equal(writes, 2, 'one rejected write, then one successful pause');
    assert.equal(jumps, 3);
    assert.ok(!st.bike);
    const onFoot = [];
    visit.near(p.x, p.z, onFoot);
    assert.equal(onFoot[0]?.label, venue.label);
    await park.run();
    assert.equal(jumps, 3);
    st.bike = true;
    st.parkBike = () => { writes++; return false; };
    const onBike = [];
    visit.near(p.x, p.z, onBike);
    assert.match(onBike[0]?.label, /자전거.*입장/);
    assert.ok(!onFoot[0].ok(), 'a walking prompt cannot park a different rental');
    st.parkBike = () => { writes++; return false; };
    await onBike[0].run();
    assert.equal(writes, 2, 'an old invitation must not pause the next rental');
    const fresh = [];
    visit.near(p.x, p.z, fresh);
    await fresh[0].run();
    assert.equal(writes, 3, 'the new invitation works');
    st.bike = false;
    assert.ok(!onBike[0].ok() && !onFoot[0].ok(), 'a fall is not a dismount');
    st.parkBike = null;
  }
  // The player walks up without using search and starts to enter. A
  // second destination can be selected before its first terrain arrives.
  {
    const { st } = K.g, d = venue.doors[0], ready = Promise.withResolvers();
    st.activityTrip = null;
    p.set(x + d.x + d.nx, d.y, z + d.z + d.nz);
    const waiting = arrivals(K, venue, () => ready.promise), out = [];
    let touched = 0;
    K.g.hands = { react() { touched++; } };
    K.toast = () => {};
    waiting.near(p.x, p.z, out);
    const entering = out[0].run();
    requestActivity(K.g);
    ready.resolve({ build });
    await entering;
    assert.equal(touched, 0, 'a pending hall must not take over the next trip');
    assert.ok(out[0].ok(), 'the doorway remains usable after cancellation');
    delete K.g.hands;
    delete K.toast;
    waiting.dispose();
  }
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
          const st = h.K.g.st;
          Object.assign(st, { mode: 'walk', pos: c, home: h, seat: null, camDist: 4.15, camPitch: .16, camYaw: Math.PI });
          const sit = near.find((a) => a.label === '자리에 앉기');
          sit.run();
          assert.equal(pose.o.seat, 0.46);
          assert.equal(pose.c, c);
          pose.o.onEnd();
          assert.deepEqual([st.camDist, st.camPitch, st.camYaw], [4.15, .16, Math.PI]);
          assert.deepEqual(moved, [c.x, c.z + .75, c.y]);
          moved = null;
          sit.run();
          Object.assign(st, { seat: () => true, camDist: 8.45, camPitch: .48, camYaw: .75 });
          pose.o.onEnd();
          assert.equal(moved, null, 'an old seat cannot move a new controller');
          assert.deepEqual([st.camDist, st.camPitch, st.camYaw], [8.45, .48, .75]);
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
