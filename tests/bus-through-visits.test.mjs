import test from 'node:test';
import assert from 'node:assert/strict';
import { createBusService } from '../public/traffic-ext/bus-service.js';

// A village loop can cross the same directed platform road on the way
// to a branch, without calling until the return. Build the linked stops
// separately from the path so road-only occurrences stay visible.
function loop(indices, end = true) {
  const service = createBusService({ get: () => null });
  const bay = {}, other = {};
  const seq = [bay, other, bay, other, bay, other, bay];
  const calls = indices.map((k, i) => ({ i, k, e: bay }));
  for (let j = 1; j < calls.length; j++) calls[j - 1].nextVisit = calls[j];
  service.passes.push({ seq, stop: new Map([[bay, calls[0]]]), calls, end });
  const bus = { krt: 0, edge: bay };
  return { service, bay, other, bus };
}

test('a through pass cannot use the boarding or alighting rights of another lap', () => {
  const { service, bay, bus } = loop([2, 6]);
  for (const k of [0, 4]) {
    bus.kri = k;
    assert.equal(service.calls(bus, bay), false);
    // A null result is reserved for unknown routes. Door code permits
    // boarding unless takes is explicitly false.
    assert.deepEqual(service.at(bus, bay), { takes: false, drops: false });
    assert.equal(service.boardingStop(bus), undefined);
  }
  bus.kri = 2;
  assert.deepEqual(service.at(bus, bay), { takes: true, drops: false });
  bus.kri = 6;
  assert.equal(service.calls(bus, bay), true);
  assert.deepEqual(service.at(bus, bay), { takes: false, drops: true });
});

test('all nonempty patterns of four road visits agree with their own call sequence', () => {
  for (let mask = 1; mask < 16; mask++) {
    const indices = [0, 2, 4, 6].filter(k => mask & (1 << (k / 2)));
    for (const end of [false, true]) {
      const { service, bay, bus, other } = loop(indices, end);
      for (const k of [0, 2, 4, 6]) {
        bus.kri = k;
        const i = indices.indexOf(k);
        assert.equal(service.calls(bus, bay), i >= 0);
        assert.deepEqual(service.at(bus, bay), {
          takes: i >= 0 && (!end || i !== indices.length - 1),
          drops: i > 0
        });
        assert.equal(service.calls(bus, other), false);
        assert.equal(service.at(bus, other), null);
      }
    }
  }
});

test('route previews and buses without a scheduled pass keep their existing fallback', () => {
  const { service, bay, other } = loop([2, 6]);
  const preview = { krt: 0, edge: other, kri: 1 };
  assert.equal(service.calls(preview, bay), true);
  assert.deepEqual(service.at(preview, bay), { takes: true, drops: false });
  assert.equal(service.calls({}, bay), true);
  assert.equal(service.at({}, bay), null);
  assert.deepEqual(service.at({ krt: 0 }, bay), { takes: true, drops: false });
});
