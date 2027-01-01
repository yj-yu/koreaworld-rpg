import assert from 'node:assert/strict';
import { airports } from '../public/airports/layout.js';
import { hubs } from '../public/airports/hub-walk.js';
import { SHUT } from '../public/airports/hub-flights.js';

const field = airports.find(a => a.code === 'GMP');
const noop = () => {};
let now = 1800000000, dialog, passes = 0;
const view = {
  G: { move: (d, k, y) => [d, k, y] }, S: { open: new Map() },
  way: { aim: noop, route: noop }, trail: noop
};
const ui = {
  checkIn(options) { dialog = options; },
  pass(ticket) { passes++; assert.equal(ticket, walker.trip); },
  line: noop, hide: noop
};
let timetable;
const walker = hubs(field, {
  time: { now: () => now * 1000 }, gate: {}, show: noop, real: () => timetable,
  view: () => view, ui, aim: noop
});
const h = walker.list.find(h => !h.plan.passports);
// Geometry normally adds gate frames. The test stays at the desk.
for (const gate of h.plan.gates) gate.f ??= { from: () => [100, 100] };
const [x, z] = h.world(...h.plan.door.to(0, 0));
const pos = { x, z, y: field.y }, who = { pos, onGround: true, mode: 'walk' };
const tick = (dt = .016) => walker.walk(pos, pos.x, pos.z, who, noop, dt);
tick();
const kiosk = { kind: 'kiosk', r: 1, ...walker.at };
function choose(index, bag, seat) {
  view.spots = [kiosk];
  tick();
  walker.offer.run();
  dialog.done({ ...dialog.rows[index], bag, seat });
}
function counter() {
  const { letter } = walker.trip.flight;
  view.spots = [{ ...kiosk, kind: 'drop', letter }];
  view.scales = [{ letter, y: kiosk.y, from: [0, 0], to: [1, 0] }];
  tick();
  return walker.offer.run;
}

// A delayed action from a previous pass must not check a case onto the
// replacement ticket, even when both tickets are held by the same player.
choose(0, 'drop', '14A');
const first = walker.trip.flight, formerDrop = counter();
choose(1, 'hand', '15A');
assert.notEqual(walker.trip.flight.slot, first.slot);
formerDrop();
assert.equal(walker.trip.bag, 'hand');
assert.ok(!walker.trip.tag);
choose(0, 'drop', '14A');
const send = counter();
send();
tick(1);
assert.ok(view.S.bag);
send();
tick(1.8);
assert.equal(view.S.bag, null, 'a repeated tap must not restart the belt');
const ticket = walker.trip.flight, tag = walker.trip.tag;
assert.equal(walker.trip.bag, 'sent');
assert.match(tag, /^KO\d{6}$/);

choose(0, 'drop', '14B');
assert.equal(walker.trip.seat, '14B');
assert.equal(walker.trip.bag, 'sent');
assert.equal(walker.trip.tag, tag);
assert.notEqual(walker.next.key, 'drop');
choose(0, 'hand', '14A');
assert.equal(walker.trip.seat, '14A');
assert.equal(walker.trip.bag, 'sent');
choose(1, 'hand', '15B');
assert.notEqual(walker.trip.flight.slot, ticket.slot);
assert.equal(walker.trip.seat, '15B');
assert.equal(walker.trip.bag, 'hand');
assert.equal(walker.trip.tag, null, 'the previous receipt belongs to a different departure');
assert.equal(passes, 7);

// A late dialog confirmation cannot revive a ticket that was retired
// while the user was still choosing a seat.
tick();
walker.offer.run();
now = walker.trip.flight.at;
tick();
dialog.done({ ...dialog.rows[0], bag: 'drop', seat: '14B' });
assert.equal(walker.trip.flight, null);
assert.ok(!walker.trip.tag);
assert.equal(passes, 7);
// Duplicate flights can occupy several successive slots in the timetable.
// Fill from later slots, with the same fourteen-slot horizon as before.
let calls = 0;
const dest = airports.find(a => a.code === 'RSU');
timetable = { hub() { return { dest, no: String(Math.max(1, ++calls - 2)) }; } };
tick();
walker.offer.run();
assert.equal(calls, 10);
assert.deepEqual(dialog.rows.map(r => r.number), ['KO1', 'KO2', 'KO3', 'KO4', 'KO5', 'KO6', 'KO7', 'KO8']);
calls = 0;
timetable = { hub() { calls++; return { dest, no: '101' }; } };
walker.offer.run();
assert.equal(calls, 14);
assert.equal(dialog.rows.length, 1);

// The list can stay open while a tab sleeps. A selected departure has
// its own cutoff even if there is no earlier ticket to expire.
timetable = undefined;
function confirmAfterWait(left) {
  view.spots = [kiosk];
  tick();
  walker.offer.run();
  const row = dialog.rows[0];
  now = row.at - left;
  tick();
  dialog.done({ ...row, bag: 'hand', seat: '15C' });
  return row;
}
const beforeWait = passes;
for (const left of [SHUT, -1]) {
  confirmAfterWait(left);
  assert.equal(walker.trip.flight, null);
  assert.equal(walker.trip.seat, null);
  assert.equal(passes, beforeWait);
}
const lastOpen = confirmAfterWait(SHUT + .001);
assert.equal(walker.trip.flight.slot, lastOpen.slot);
assert.equal(passes, beforeWait + 1);
now = lastOpen.at;
tick();

// Changing to a closed earlier flight must not discard the checked case
// or the seat on the later departure. Check again after the expiry tick.
for (const left of [SHUT, -1]) {
  choose(1, 'drop', '14A');
  counter()();
  tick(3);
  const { flight, tag } = walker.trip, printed = passes;
  assert.match(tag, /^KO\d{6}$/);
  const earlier = confirmAfterWait(left);
  assert.ok(earlier.at < flight.at && flight.at - now > SHUT);
  assert.equal(passes, printed);
  tick();
  assert.equal(walker.trip.flight, flight);
  assert.equal(walker.trip.seat, '14A');
  assert.equal(walker.trip.bag, 'sent');
  assert.equal(walker.trip.tag, tag);
  now = flight.at;
  tick();
}
// A suspended tab can deliver a tap before the next walk tick. Even
// without suspension, the pass survives closure for one more second.
for (const left of [SHUT, SHUT - .5, -1, SHUT + .001]) {
  choose(0, 'drop', '14A');
  const drop = counter(), ticket = walker.trip, printed = passes;
  view.spots.push({ ...kiosk, d: kiosk.d + 5 }); // route back after expiry
  now = ticket.flight.at - left;
  drop();
  if (left > SHUT) {
    assert.equal(ticket.bag, 'sent');
    assert.match(ticket.tag, /^KO\d{6}$/);
  } else {
    assert.equal(ticket.bag, 'with', 'a late tap must not put the case on the belt');
    assert.equal(ticket.tag, null);
    tick();
    assert.ok(!walker.offer?.run, 'a closed flight cannot offer another drop');
  }
  now = ticket.flight.at + 1;
  tick(3);
  assert.equal(walker.trip.flight, null);
  assert.ok(!view.S.bag);
  assert.equal(passes, printed);
}
console.log('[PASS] Domestic kiosk changes preserve checked luggage and reject delayed actions');
