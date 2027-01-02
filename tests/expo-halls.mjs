// Exercise the buildings in the trimmed client, with only the canvas mocked.
import assert from 'node:assert/strict';
import * as T from '../src/three-ns.js';
import { readFileSync } from 'node:fs';
import { center, gates } from '../public/places/kintex.js';
import { create as coex, DOORS, GATES } from '../public/places/coex-hall.js';
import { goThing, THINGS } from '../public/ui/things-to-do.js';
import { nearbyActions } from '../public/ui/nearby.js';
import { layout, UPPER, lift, escalators } from '../public/places/expo-plan.js';
import { SITES } from '../public/places/sites.js';
const read = (f) => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url)));
const { origin } = read('chunks/manifest.json'),
  { jumpSpots } = read('data/world-static.json');
const catalog = read('data/landmarks-meta.json');
const context = new Proxy({}, { get: (o, k) => o[k] ?? (() => ({ width: 100, addColorStop() {} })) });
globalThis.document = { createElement: () => ({ getContext: () => context }), getElementById: () => ({ style: {} }) };
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { buildExpo, enterExpo } = await import('../public/places/expo-hall.js');
const { plan: makers } = await import('../public/places/coex-hall-fair.js');

// The landmark and the detailed pavement can finish in either order.
// Retiring a visit during its dynamic import must leave the player outside.
for (const n of [0, 1, 2]) {
  const marks = new T.Group();
  const building = { x: 0, y: 9, z: 0, nearLoaded: false };
  const pos = new T.Vector3();
  const g = { st: { pos }, landmarks: new Map([[n ? 'goyang-kintex-' + n : 'coex', building]]) };
  let height = 9;
  const K = {
    THREE: T,
    g,
    p: pos,
    ground: (x) => height + (n ? (x + 20600) / 200 : 0),
    onFoot: () => true,
    add(m) {
      marks.add(m);
      return m;
    },
    prompt(out, q) {
      if (Math.hypot(pos.x - q.x, pos.z - q.z) < q.r && q.ok()) out.push(q);
    },
  };
  const visit = n ? center(K, n === 2) : coex(K);
  visit.tick(0.1);
  assert.equal(marks.children.length, 0);
  building.nearLoaded = true;
  visit.tick(0.1);
  assert.equal(marks.children.length, 1);
  const front = marks.children[0];
  assert.equal(front.geometry.index.count / 3, [340, 3640, 3416][n]);
  height = 6.4;
  visit.tick(0.6);
  const doors = n ? gates(n === 2) : [...DOORS, ...GATES].map(([x, z]) => ({ x, z }));
  for (const d of doors) {
    if (n) {
      const p = front.geometry.attributes.position;
      let foot = Infinity;
      for (let k = 0; k < p.count; k++) {
        if (Math.abs(p.getX(k) - d.u) < 8 && Math.abs(p.getZ(k) - d.v - 1.2) < 0.3)
          foot = Math.min(foot, front.position.y + p.getY(k));
      }
      assert.ok(Math.abs(foot + 0.5 - K.ground(d.x, d.z)) < 1e-5, 'door ' + d.entry);
    }
    pos.set(d.x, K.ground(d.x, d.z), d.z);
    const out = [];
    visit.near(pos.x, pos.z, out);
    assert.equal(out.length, 1);
    g.st.bike = true;
    assert.equal(out[0].ok(), false);
    g.st.bike = false;
    const opening = out[0].run();
    g.st.tpFrom = {};
    await opening;
    assert.equal(g.st.home, undefined);
    assert.ok(out[0].ok());
  }
  const p = front.geometry.attributes.position;
  const version = p.version;
  visit.tick(0.6);
  assert.equal(p.version, version, 'unchanged ground should not upload the facade again');
  building.nearLoaded = false;
  visit.tick(0.1);
  assert.equal(front.visible, false);
  visit.dispose();
}

for (const [name, doors] of [
  ['코엑스', [{ x: GATES[0][0], z: GATES[0][1], yaw: 0.382 }]],
  ['킨텍스', [gates(false)[2], gates(true)[2]]],
]) {
  const [title, , places] = THINGS.flatMap((g) => g[1]).find(([t]) => t.startsWith(name + ' 전시장'));
  assert.equal(places.length, doors.length);
  for (const [i, d] of doors.entries()) {
    let saved = false, pauses = 0, opened = 0;
    const park = () => {
      if (!saved) return false;
      pauses++; st.bike = false; st.parkBike = null;
      return true;
    };
    const st = { mode: 'walk', pos: new T.Vector3(), bike: true, parkBike: park };
    const g = {
      st,
      npc: { life: { n: { uuid: 'A' } } },
      ensureSearch: async () => ({
        visit([, , , x, z]) {
          st.pos.set(x, 0, z);
        },
      }),
    };
    assert.ok(await goThing(g, title, places[i]));
    const dx = st.pos.x - d.x,
      dz = st.pos.z - d.z;
    assert.ok(Math.hypot(dx, dz) < 8 && dx * Math.sin(d.yaw) + dz * Math.cos(d.yaw) > 2);
    assert.ok(Math.abs(st.camYaw - d.yaw) < 1e-5);
    const id = name === '코엑스' ? 'coex-hall' : i ? 'kintex-2' : 'kintex';
    const K = {
      g, p: st.pos, ground: () => 0, onFoot: () => true, hour: () => 9,
      prompt(out, q) {
        const d = Math.hypot(st.pos.x - q.x, st.pos.z - q.z);
        if (d < q.r && (!q.ok || q.ok())) out.push({ ...q, d, kind: 'place', placeId: id });
      },
    };
    const visit = id === 'coex-hall' ? coex(K) : center(K, i === 1);
    g.places = { live: new Map([[id, { part: visit }]]) };
    g.fleet = { currentSpec: {} };
    st.car = { pos: st.pos.clone() };
    const actions = () => nearbyActions(g, { querySelector: () => null, getElementById: () => null }).map(a => a.id);
    const scan = () => {
      const out = ['shop', 'subway', 'visit', 'place'].map(kind =>
        ({ kind, d: 0, r: 3, label: name, placeId: 'other' }));
      visit.near(st.pos.x, st.pos.z, out);
      const offer = st.activityTrip.select(out);
      assert.equal(offer?.placeId, id);
      return offer;
    };
    const old = scan();
    assert.equal(old.label, '자전거 세우고 입장');
    st.parkBike = null;
    const missing = [];
    visit.near(st.pos.x, st.pos.z, missing);
    assert.equal(missing.length, 0, 'a missing park action must not bypass the rental');
    st.parkBike = park;
    await old.run();
    assert.ok(st.bike, 'failed save kept the rider outside');
    saved = true;
    st.parkBike = () => park();
    await old.run();
    assert.equal(pauses, 0, 'a stale button parked a later ride');
    Object.assign(st.pos, { x: d.x, z: d.z });
    g.velVec = { x: -Math.sin(d.yaw), z: -Math.cos(d.yaw) };
    visit.tick(.1);
    assert.equal(pauses, 0, 'cycling past a door must not pause the rental');
    Object.assign(st.pos, { x: d.x + dx, z: d.z + dz });
    // Interrupt just after the real door responds, before creating a room.
    let released;
    g.hands = { react() { opened++; st.tpFrom = {}; released = !visit.busy; } };
    const rider = scan();
    const opening = Promise.all([rider.run(), rider.run()]);
    st.activityTrip.select([]); // The next city scan no longer offers the door.
    assert.ok(st.activityTrip.preparing(), id + ': a repeated F must not call a car');
    assert.deepEqual(actions(), []);
    await opening;
    assert.deepEqual([pauses, opened], [1, 1]);
    assert.ok(released);
    assert.deepEqual(actions(), ['own']);
    const out = [];
    visit.near(st.pos.x, st.pos.z, out);
    assert.match(out[0]?.label, /들어가기/);

    // Return on foot. Keep the key through the actual fade, but release it
    // immediately if another citizen takes over without moving the player.
    assert.ok(await goThing(g, title, places[i]));
    g.hands = null;
    let fade;
    K.cue = () => {
      st.activityTrip.select([]);
      fade = [st.activityTrip.preparing(), actions()];
      g.npc.life.n = { uuid: 'B' };
      fade.push(visit.busy, actions());
    };
    await scan().run();
    assert.deepEqual(fade, [true, [], false, ['own']]);
    assert.ok(!st.home && !visit.busy);
    visit.dispose();
  }
}

// Recheck the same entrance after the curtain, before building the room.
{
  const st = { mode: 'walk', pos: { x: 0, y: 0, z: 0 } };
  const K = {
    g: { st },
    cue() { st.bike = true; },
    hour() {
      assert.ok(!st.bike, 'resumed a ride while the entrance was fading');
      return 9;
    },
  };
  assert.equal(await enterExpo(K, 'k1', '3', () => {}, () => !st.bike), null);
  assert.ok(st.bike);
}

for (const n of [1, 2]) {
  const outside = gates(n === 2),
    mesh = catalog.meta.find((m) => m.id === 'goyang-kintex-' + n);
  assert.equal(new Set(outside.map((d) => d.entry)).size, 5);
  for (const door of outside) {
    assert.ok(mesh.coll.some(([l, r, , b]) => Math.abs((l + r) / 2 - door.u) < 0.01 && b === door.v));
    assert.equal(door.yaw, mesh.ry);
  }
  const [, , lon, lat, yaw] = jumpSpots.find((s) => s[0] === '킨텍스 제' + n + '전시장 정문');
  const x = (lon - origin.lon) * origin.kx,
    z = (origin.lat - lat) * origin.kz;
  const d = outside.find((q) => Math.hypot(q.x - x, q.z - z) < 8);
  assert.ok(d && Math.abs(yaw - d.yaw) < 1e-5);
  const site = SITES.find((s) => s.id === (n === 1 ? 'kintex' : 'kintex-2'));
  const coexSite = SITES.find((s) => s.id === 'coex-hall');
  const separation = Math.hypot((coexSite.lon - site.lon) * origin.kx, (coexSite.lat - site.lat) * origin.kz);
  assert.ok(separation > coexSite.r + site.r, 'COEX and KINTEX cannot draw at the same time');
  assert.ok(Math.hypot((lon - site.lon) * origin.kx, (lat - site.lat) * origin.kz) < site.r);
}
let idCount = 0;
for (const site of ['coex', 'k1', 'k2']) {
  const K = { tr: (s) => s, g: { st: { mode: 'walk', pos: new T.Vector3() } }, toast() {}, cue() {}, say() {} };
  let move, pose;
  const H = (K.g.st.home = {
    origin: new T.Vector3(),
    K,
    move(...values) {
      move = values;
    },
    pose(at, o) {
      K.g.st.pos.set(at.x, at.y, at.z);
      pose = o;
    },
    offer(out, q) {
      out.push(q);
    },
  });
  const opt = { hour: 14, low: site === 'k1' },
    A = { hall: H, close() {}, tick() {} };
  const fair = site === 'coex' ? makers(T, K, A, { ...opt, pavilion: true }) : null;
  const P = buildExpo(T, opt, site, fair, () => H);
  const rooms = layout(site);
  const clear = (x, z, y = 0) => assert.ok(!P.hit(x, z, y), site + ' blocked at ' + [x, z, y]);
  const nearby = (p) => {
    const out = [];
    P.near(p, out);
    return out.filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r && Math.abs((q.y ?? p.y) - p.y) < 1.6);
  };
  clear(P.start.x, P.start.z);
  assert.ok(P.exits.length >= 2);
  for (const q of P.exits) clear(q.x, q.z, q.y);
  if (site === 'k2') for (let z = -9; z < 204; z += 0.25) clear(0, z);
  else
    for (let x = -128; x <= 128; x += 0.25) {
      if (site === 'k1') clear(x, -8);
      else if (x >= 0) {
        clear(x, -8);
        clear(x, -8, UPPER);
      }
    }
  for (const r of rooms) {
    idCount++;
    assert.ok(r.world(0, 1).y === r.y);
    const start = r.world(0, -14);
    clear(start.x, start.z);
    for (let v = -8; v < r.d - 2; v += 0.2) {
      const { x, y, z } = r.world(0, v);
      if ((r.id === 'A' && v > 40) || (r.id === 'D' && v > 57)) break;
      clear(x, z, y);
    }
    const outside = r.world(9, 0);
    assert.ok(P.hit(outside.x, outside.z, r.y), 'partition at ' + r.id);
    if (r.id !== 'D' && r.id !== 'A') {
      const edge = r.world(-6.35, r.d > 120 ? 10 : 9);
      clear(edge.x, edge.z, edge.y);
      assert.equal(P.floor(edge.x, edge.z, edge.y), r.y + 0.146);
      const item = r.world(-8, r.d > 120 ? 10 : 9);
      assert.ok(P.hit(item.x, item.z, r.y));
      const u = r.world(4.7, r.d > 120 ? 10 : 9);
      clear(u.x, u.z, u.y);
      const turn = nearby(u).find((q) => q.label.includes('전시대'));
      assert.ok(turn, r.id + ' turntable');
      const pod = P.group.getObjectByName('exhibit-' + r.id).parent;
      turn.run();
      P.tick(2, u);
      assert.ok(Math.abs(pod.rotation.y - Math.PI / 2) < 1e-5);
      P.tick(7, u);
      assert.ok(Math.abs(pod.rotation.y - 2 * Math.PI) < 1e-5);
    }
  }
  if (fair) {
    assert.equal(P.group.getObjectByName('forum-seating').count, 2944);
    for (const q of fair.test.near) if (q.label !== '앉아 보기') clear(q.x, q.z);
    for (const z of escalators) {
      const up = z === escalators[0];
      let y = up ? 0 : UPPER;
      for (let j = 0; j <= 220; j++) {
        const x = up ? -6 - j * 0.1 : -28 + j * 0.1;
        clear(x, z, y);
        const next = P.floor(x, z, y);
        assert.ok(Math.abs(next - y) < 0.065);
        y = next;
      }
      assert.equal(y, up ? UPPER : 0);
    }
    assert.ok(P.hit(-15, -11, UPPER));
    clear(lift.x, lift.z);
    nearby({ ...lift, y: 0 })
      .find((q) => q.label.startsWith('3층'))
      .run();
    assert.equal(move[2], UPPER);
    clear(...move);
    nearby({ ...lift, y: UPPER })
      .find((q) => q.label.startsWith('1층'))
      .run();
    assert.equal(move[2], 0);
    const at = { x: 113, y: UPPER, z: 10.59 };
    clear(at.x, at.z, at.y);
    nearby(at)
      .find((q) => q.label.includes('의자'))
      .run();
    assert.ok(pose.seat > 0);
    pose.onEnd();
    assert.deepEqual(move, [at.x, at.z, at.y]);
  }
  P.group.traverse((m) => {
    if (!m.isMesh) return;
    const pos = m.geometry.attributes.position;
    assert.ok(pos.count > 0 && !pos.array.some((v) => !Number.isFinite(v)));
    assert.ok(m.geometry.index.array.every((i) => i < pos.count));
  });
  P.dispose();
}
assert.equal(idCount, 14);
console.log('[PASS] COEX A-D and KINTEX 1-10, doors, aisles, lifts, escalators, stage seating and rotating displays');
