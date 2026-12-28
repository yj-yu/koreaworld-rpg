import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { harbours } from '../public/phone/intermodal/ports.js';
import { PORTS, LINES } from '../public/harbours/ports.js';
import { lines } from '../public/harbours/service.js';
import { inside, places, plan, solids, world } from '../public/harbours/quay.js';
import { SHAPES } from '../public/traffic-ext/moving-solids.js';

const directory = JSON.parse(readFileSync(new URL('../public/data/intermodal/directory.json', import.meta.url)));
const ports = await harbours(directory, null);
const passengers = LINES.filter(line => !line.ship);
assert.equal(ports.length, 14);
assert.deepEqual(ports.map(port => port.id).sort(), passengers.flatMap(l => [l.a, l.b]).sort());
const byId = id => ports.find(port => port.id === id);
for (const { a, b, min } of passengers) {
  assert.deepEqual(byId(a).routes, [{ to: b, minutes: min }]);
  assert.deepEqual(byId(b).routes, [{ to: a, minutes: min }]);
}
assert.equal(byId('jeodong').name, byId('jeodong2').name);
assert.notDeepEqual(byId('jeodong').routes, byId('jeodong2').routes);
assert.equal(byId('incheon').name, byId('incheon2').name);
assert.notEqual(byId('incheon').x, byId('incheon2').x);

const rail = directory.modes[1].base;
assert.equal(directory.stops[byId('mokpo').near[0].id][0], '목포');
assert.ok(byId('mokpo').near[0].id >= rail);
assert.deepEqual(byId('baengnyeong').near, []);
for (const { x, z, near } of ports) {
  assert.ok(near.length <= 4);
  let previous = 0;
  for (const { id, meters } of near) {
    const [, sx, sz] = directory.stops[id];
    const distance = Math.hypot(x - sx, z - sz);
    assert.equal(meters, Math.round(distance));
    assert.ok(distance < 6000 && meters >= previous);
    previous = meters;
  }
}
const mokpo = byId('mokpo');
const crowded = {
  stops: [1, 2, 3, 4, 5, 5900, 6001].map(d => ['stop', mokpo.x + d, mokpo.z]),
  modes: [{ base: 0 }, { base: 5 }]
};
const pick = async () => (await harbours(crowded, null)).find(port => port.id === 'mokpo').near;
assert.deepEqual((await pick()).map(stop => stop.id), [0, 1, 2, 5]);
crowded.modes[1].base = 6;
assert.deepEqual((await pick()).map(stop => stop.id), [0, 1, 2, 3]);

// Reconstruct the orientation from the ship's initial movement exactly
// as runtime.js does. The offline fallback must fit the real quay, even
// when the terrain pushes the ticket hall towards the gangway.
let layouts = 0;
for (const line of lines.filter(l => !l.ship)) {
  for (const end of [0, 1]) {
    const id = end ? line.b : line.a, port = byId(id);
    const { at } = PORTS[id], way = line.ways[end], f = way.f;
    const s = way.at(way.T * 0.02 + 6);
    const yaw = [f, f + Math.PI].find(a =>
      (s.x - at[0]) * Math.cos(a) - (s.z - at[1]) * Math.sin(a) < 0);
    const frame = { x: at[0], z: at[1], s: Math.sin(yaw), c: Math.cos(yaw) };
    const door = SHAPES.coastalFerry.doors[0];
    for (const height of [0.6, 3, 5.6]) for (const shore of [8, 23, 43]) {
      const dry = (x, z) => inside(frame, x, z)[0] > shore;
      const pl = plan({ at, f, yaw, door }, (x, z) => dry(x, z) ? height : 0, (x, z) => dry(x, z) ? 0 : 3);
      const local = places(pl);
      const [x, z] = inside(pl, port.x, port.z);
      const [cx, , cz] = local.counter;
      assert.ok(Math.hypot(cx - x, cz - z) < 2.2, id);
      assert.ok(x > pl.hall.x0 && x < pl.hall.x1 && z > pl.hall.z0 && z < pl.hall.z1);
      for (const part of solids(pl).main.filter(p => p.in)) {
        const [[x0, z0], , [x1, z1]] = part.pts;
        assert.ok(x < x0 - .22 || x > x1 + .22 || z < z0 - .22 || z > z1 + .22, id + ' desk clearance');
      }
      const live = { harbours: { ports: [{ id, quay: { pl, at: local } }] } };
      const current = (await harbours(crowded, live)).find(p => p.id === id);
      assert.deepEqual([current.x, current.z], world(pl, cx, cz));
      layouts++;
    }
  }
}
console.log('[PASS] passenger ferry directions, nearby modes and ticket desks across', layouts, 'layouts');
