import assert from 'node:assert/strict';
import { Group, Vector3 } from '../src/three-ns.js';
import { airports, local } from '../public/airports/layout.js';
import { hubOf } from '../public/airports/hub-flights.js';
import { boarding, jetX, elbow } from '../public/airports/boarding.js';
import { seats } from '../public/airports/cabin.js';
import { passengerTrip, period, closes } from '../public/airports/service.js';
import { regionalCheckIn } from '../public/airports/check-in.js';
import { kioskX, kioskZ } from '../public/airports/kiosk.js';

{
  const desk = regionalCheckIn(), messages = [];
  const flight = { slot: 10, number: 'KO123', dest: { code: 'GMP' }, elapsed: 9 };
  const toast = text => messages.push(text);
  const scan = (x, z) => {
    for (let i = 0; i < 8; i++) desk.scan(x, z, .1, () => flight, null, toast);
  };
  scan(7.14, 13.4);
  assert.ok(!desk.tag, 'cannot send an untagged bag before check-in');
  scan(-kioskX, kioskZ + .8);
  assert.match(desk.seat, /A$/);
  // A position correction across the hall must not finish a partial drop.
  for (const side of [1, -1]) {
    for (let i = 0; i < 4; i++) desk.scan(side * 7.14, 13.4, .1, () => flight, null, toast);
  }
  assert.equal(desk.tag, null);
  scan(-7.14, 13.4);
  const first = desk.tag;
  assert.ok(first);
  scan(kioskX, kioskZ + .8);
  assert.match(desk.seat, /C$/);
  assert.equal(desk.tag, first, 'changing seats keeps the same claim ticket');
  const reprint = messages.at(-1);
  for (const value of [first, desk.seat, flight.number, flight.dest.code, '01']) {
    assert.ok(reprint.includes(value), 'reissued pass must show ' + value);
  }
  assert.doesNotMatch(reprint, /부치세요|\{\d+\}/);
  desk.validate({ ...flight, slot: 11 }, toast);
  assert.ok(!desk.tag && !desk.seat, 'reused flight numbers cannot transfer a bag');
  assert.ok(messages.at(-1).includes('가방'));
  scan(0, 17);
  scan(kioskX, kioskZ + .8);
  scan(7.14, 13.4);
  desk.reset();
  assert.ok(!desk.tag && !desk.seat, 'leaving the terminal cancels check-in');
}

const field = code => airports.find(a => a.code === code);
const yeosu = field('RSU'), gimpo = field('GMP'), jeju = field('CJU');
const tag = 'KO000037';

// A departure can close while the traveller walks back from bag drop.
// Resolving the printed tag must use the same cutoff as issuing the pass.
for (const action of ['drop', 'reprint', 'bridge']) {
  const desk = regionalCheckIn(), messages = [];
  const toast = text => messages.push(text);
  const flight = { slot: 7, number: 'KO101', dest: jeju, start: 0, elapsed: closes - 1 };
  const next = { slot: 8, number: 'KO102', dest: gimpo, start: period, elapsed: 0 };
  let reads = 0;
  const current = (_, ms) => {
    reads++;
    return ms === period * 1000 ? next : flight;
  };
  function linger(x, z) {
    for (let i = 0; i < 30; i++) desk.scan(x, z, .1, current, null, toast);
  }
  linger(-kioskX, kioskZ + .8);
  linger(-7.14, 13.4);
  const expired = desk.tag;
  assert.ok(expired);
  linger(0, 17);
  flight.elapsed = closes;
  messages.length = reads = 0;
  if (action === 'drop') linger(7.14, 13.4);
  if (action === 'reprint') linger(kioskX, kioskZ + .8);
  if (action === 'bridge') desk.missed(toast);
  assert.equal(reads, action === 'bridge' ? 0 : 2, 'no per-frame timetable polling');
  assert.equal(messages.filter(text => text.includes('돌려받')).length, 1);
  assert.ok(messages.every(text => !text.includes(expired)));
  assert.ok(!desk.tag);
  if (action === 'reprint') {
    assert.match(messages.at(-1), /KO102/);
    assert.match(desk.seat, /C$/);
  } else assert.ok(!desk.seat);
}

// Use real routes, seat arbitration, stand reservation and arrival logic.
// Only the aircraft body and terminal rendering are unnecessary here.
function depart(from, dest, bagTag, previous) {
  const terminal = from.terminals[0];
  const gate = hubOf(from, terminal)?.gates[0] ?? terminal;
  const st = { pos: new Vector3(), mode: 'walk', tpFrom: 1, airTrip: previous };
  const run = { at: 120, slot: 1, number: 'KO101', dest };
  let now = run.at;
  const clock = { now: () => now * 1000 };
  const messages = [], toast = text => messages.push(text);
  const ride = passengerTrip(st, from, gate, run, toast, clock, undefined, undefined, bagTag);
  st.airRide = ride;
  const t = ride.route.target;
  const stand = { t, d: t.door+jetX, extend() {} };
  const arrival = boarding(dest, [stand], () => true, () => {}, clock);
  const scene = new Group(), velocity = new Vector3();
  function step(dt, airport = arrival) {
    now += dt;
    ride.step(dt, scene, () => new Group(), { airport }, velocity, () => 0);
  }
  return { st, ride, step, arrival, messages };
}

{
  const { st, ride, step, arrival } = depart(yeosu, gimpo, tag);
  assert.ok(ride.route.target.hub);
  assert.equal(st.airTrip.bag, 'sent');
  assert.equal(st.airTrip.seat, ride.seats.mine.label);
  assert.ok(!('tag' in ride.net) && !('bag' in ride.net));
  const pass = st.airTrip;
  step(ride.route.duration + 1);
  assert.ok(arrival.inside && !st.airRide);
  assert.equal(st.airTrip, pass, 'the hub still needs the claim ticket');
  assert.equal(st.airTrip.tag, tag);
}

{
  const pass = { bag: 'sent', tag, stage: 3, seat: '14A' };
  const { st, ride, step, messages } = depart(gimpo, yeosu, null, pass);
  assert.equal(st.airTrip, pass, 'hub departure keeps the counter-issued ticket');
  const finalSeat=seats.find(seat=>seat.label==='22D');
  assert.ok(ride.seats.choose(finalSeat));
  ride.seats.release();
  step(ride.route.duration + 1);
  const [,z]=local(ride.route.target,st.pos.x,st.pos.z);
  assert.ok(Math.abs(z-elbow+finalSeat.z)<.001,'disembark beside the last seat, even after standing up');
  assert.equal(st.airTrip, null);
  assert.match(messages.at(-1), /부친 가방/);
}

for (const checked of [false, true]) {
  const { st, ride, step, messages } = depart(yeosu, jeju, checked ? tag : null, { bag: 'sent', tag: 'old' });
  assert.equal(st.airTrip.bag, checked ? 'sent' : 'hand');
  step(ride.route.duration + 1);
  assert.equal(st.airTrip, null);
  assert.equal(messages.filter(text => text.includes('부친 가방')).length, checked ? 1 : 0);
}

for (const cause of ['timeout', 'cancel', 'new trip', 'pilot lost', 'mode']) {
  const { st, ride, step } = depart(yeosu, gimpo, tag);
  const next = { bag: 'hand' };
  if (cause === 'timeout') {
    step(ride.route.duration + 1, null);
  } else if (cause === 'pilot lost') {
    let captain = { id: 1, name: 'A', attitude: { gear: 3 }, tx: 1, ty: 1, tz: 1, tyaw: 0 };
    st.airCrew = { captain: () => captain };
    step(.1);
    captain = null;
    step(2.1);
  } else {
    if (cause === 'new trip') st.airTrip = next;
    if (cause === 'mode') st.mode = 'drive';
    else st.tpFrom++;
    step(.1);
  }
  assert.equal(st.airRide, null, cause);
  assert.equal(st.airTrip, cause === 'new trip' ? next : null, cause);
}

console.log('[PASS] Regional and hub baggage transfer, return and interrupted journeys');
