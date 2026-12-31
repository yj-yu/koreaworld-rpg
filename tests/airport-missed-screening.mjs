import assert from 'node:assert/strict';
import { airports } from '../public/airports/layout.js';
import { UPPER, straight } from '../public/airports/hubs.js';
import { hubs } from '../public/airports/hub-walk.js';
import { hubOf, SHUT } from '../public/airports/hub-flights.js';

// The departure expires after identity control. The barriers are one way:
// a passenger must still finish screening before reaching the return belt.
function miss(field, h, stage, checked, abroad) {
  const P = h.plan, hall = P.clear[0];
  for (const g of P.gates) g.f ||= straight(g.d, g.k, Math.atan2(g.nd, -g.nk));
  const lane = ((hall.lanes >> 1) - (hall.lanes - 1) / 2) * 5.4 + 1.25;
  const view = {
    spots: [], loops: [P.door], S: { open: new Map() }, trail() {},
    checks: Array.from({length: hall.lanes}, (_, i) => ({c: hall, i})),
    G: { move: (d, k, y) => [d, k, y] },
    way: { aim() {}, route() {} }
  };
  const at = 1800000000;
  const walker = hubs(field, {
    gate: {}, show() {}, view: () => view, ui: { line() {} },
    time: { now: () => (at - SHUT + 1) * 1000 },
    board() { assert.fail('an expired ticket cannot board'); }
  });
  const [x, z] = h.world(...P.door.to(0, -1));
  const p = {x, z, y: field.y}, st = {pos: p, onGround: true};
  const messages = [];
  const tick = () => walker.walk(p, p.x, p.z, st, text => messages.push(text), .1);
  tick();
  assert.equal(walker.on, h);
  const ticket = Object.assign(walker.trip, {
    stage, flight: {at, gate: 1, abroad},
    bag: checked ? 'sent' : 'hand', tag: checked ? 'KO123456' : null
  });
  walker.place(...hall.f.to(lane, stage === 1 ? 11.8 : 26.4), UPPER);
  tick();
  assert.equal(ticket.flight, null);
  assert.equal(ticket.leaving, true);
  assert.equal(walker.next.key, 'in' + stage);
  const bag = view.S.bag;
  if (checked) {
    assert.equal(bag.on, 'loop');
    bag.at = P.door.to(3.4, 0);
  }
  for (let i = 0; i < 24; i++) tick();
  if (stage === 1 && abroad) {
    assert.equal(ticket.stage, 2);
    assert.equal(walker.next.key, 'in2');
    walker.place(...hall.f.to(lane, 26.4), UPPER);
    for (let i = 0; i < 20; i++) tick();
  }
  assert.equal(ticket.stage, 3);
  assert.equal(ticket.flight, null);
  assert.equal(view.S.bag, bag);
  assert.equal(walker.next.key, checked ? 'belt' : 'exit');
  assert.ok(!messages.some(text => text.includes('번 탑승구')));
  if (checked) {
    walker.place(...bag.at, .12);
    tick();
    assert.equal(walker.offer.line, 'KO123456');
    walker.offer.run();
    assert.equal(ticket.tag, null);
    assert.equal(walker.next.key, 'exit');
  }
}

let cases = 0;
for (const field of airports) for (const t of field.terminals) {
  const h = hubOf(field, t);
  if (!h) continue;
  for (const stage of h.plan.passports ? [1, 2] : [1]) for (const checked of [true, false]) {
    miss(field, h, stage, checked, !!h.plan.passports);
    cases++;
    if (h.key === 'ICNT2' && stage === 1) {
      miss(field, h, stage, checked, false);
      cases++;
    }
  }
}
assert.ok(cases >= 16);
console.log('[PASS]', cases, 'missed departures at security and passport control');
