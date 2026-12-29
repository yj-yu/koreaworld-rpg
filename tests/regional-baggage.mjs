import assert from 'node:assert/strict';
import { BufferGeometry, Group, Mesh, Vector3 } from '../src/three-ns.js';
import { airports, local } from '../public/airports/layout.js';
import { hubOf } from '../public/airports/hub-flights.js';
import { boarding, jetX, elbow } from '../public/airports/boarding.js';
import { claimLine } from '../public/airports/checkpoint.js';
import { seats } from '../public/airports/cabin.js';
import { passengerTrip, period, closes, schedule, opens } from '../public/airports/service.js';
import { regionalCheckIn } from '../public/airports/check-in.js';
import { kioskX, kioskZ, bagDropX } from '../public/airports/kiosk.js';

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

// A traveller may remain at a kiosk through closure or suspend the tab.
{
  const flight = {slot: 10, number: 'KO111', start: 1200, elapsed: closes - 1, dest: jeju};
  let now = (flight.start + closes) * 1000 - 1000, reads = 0;
  const current = () => { reads++; return flight; };
  function issue(id) {
    const desk = regionalCheckIn({now: () => now}), messages = [];
    const linger = (x, z) => {
      for (let i = 0; i < 10; i++) desk.scan(x, z, .1, current, null, text => messages.push(text), id);
    };
    linger(-kioskX, kioskZ + .8);
    linger(7.14, 13.4);
    const tag = desk.tag;
    assert.match(tag, /^KO[0-9]{6}$/);
    const reprint = () => linger(kioskX, kioskZ + .8);
    reprint();
    assert.equal(desk.tag, tag);
    return {desk, tag, messages, reprint};
  }
  const a = issue('alice'), b = issue('bob');
  assert.notEqual(a.tag, b.tag, 'same flight, separate claim tickets');
  assert.equal(a.tag, issue('alice').tag);
  reads = 0;
  now += 999;
  a.reprint();
  assert.equal(a.desk.tag, a.tag);
  now++;
  a.reprint();
  now += period * 1000;
  b.reprint();
  for (const passenger of [a, b]) {
    passenger.reprint();
    assert.equal(passenger.desk.pass, undefined);
    assert.equal(passenger.messages.filter(text => text.includes('돌려받')).length, 1);
  }
  assert.equal(reads, 0, 'no timetable polling or automatic rebooking');
  flight.slot += 2;
  flight.start += period * 2;
  a.desk.scan(0, 17, .1, current, null, () => {});
  a.reprint();
  assert.equal(a.desk.pass.slot, flight.slot);
  assert.equal(a.desk.tag, null);
  now = (flight.start + closes) * 1000;
  a.reprint();
  assert.equal(a.desk.pass, undefined);
  assert.match(a.messages.at(-1), /다시 수속/);
}

// Unlike a suspended scan, walking back to the kiosk after closure is
// already a fresh approach. Do not make the passenger leave a second time.
for (const checked of [false, true]) {
  let now = (closes - 1) * 1000, reads = 0;
  const desk = regionalCheckIn({now: () => now}), messages = [];
  const current = (_, ms = now) => {
    reads++;
    return ms < period * 1000
      ? {slot: 7, number: 'KO101', dest: jeju, start: 0, elapsed: ms / 1000}
      : {slot: 8, number: 'KO102', dest: gimpo, start: period, elapsed: ms / 1000 - period};
  };
  function visit(x, z, frames) {
    for (let i = 0; i < frames; i++) desk.scan(x, z, .1, current, null, text => messages.push(text));
  }
  visit(-kioskX, kioskZ + .8, 8);
  if (checked) visit(bagDropX, 13.4, 8);
  assert.equal(desk.pass.to, 'CJU');
  assert.equal(!!desk.tag, checked);
  visit(0, 17, 1);
  now = (closes + 2) * 1000;
  messages.length = reads = 0;
  visit(kioskX, kioskZ + .8, 7);
  assert.equal(desk.pass, undefined);
  assert.equal(reads, 0, 'wait for the full dwell before looking up the replacement');
  visit(kioskX, kioskZ + .8, 1);
  assert.equal(desk.pass?.to, 'GMP');
  assert.equal(desk.tag, null);
  assert.match(desk.seat, /C$/);
  assert.match(messages.at(-1), /KO102/);
  assert.equal(messages.filter(text => text.includes('돌려받')).length, checked ? 1 : 0);
  assert.equal(reads, 2);
}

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

// The aircraft may arrive after its first frame, then gain fine geometry.
// Only a replaced child needs another lookup during the flight.
{
  const { st, ride, step } = depart(yeosu, jeju, tag);
  step(.1);
  const jet = ride.model, part = name => Object.assign(new Mesh(), { name });
  const gear = part('gear'), left = part('fanL'), right = part('fanR');
  jet.add(gear, left, right);
  const reads = [], lookup = jet.getObjectByName.bind(jet);
  jet.getObjectByName = name => { reads.push(name); return lookup(name); };
  step(.1);
  assert.ok(gear.visible && left.rotation.z > 0 && left.rotation.z === right.rotation.z);
  reads.length = 0;
  left.geometry = new BufferGeometry();
  const spin = left.rotation.z;
  step(ride.route.duration / 2);
  assert.ok(!gear.visible && left.rotation.z > spin);
  assert.deepEqual(reads, []);
  const replacement = part('fanR'), old = right.rotation.z;
  jet.remove(right).add(replacement);
  step(.1);
  assert.deepEqual(reads, ['fanR']);
  assert.ok(replacement.rotation.z > 0 && right.rotation.z === old);
  step(ride.route.duration);
  assert.ok(gear.visible && !jet.parent && !ride.model && !st.airRide);
  step(.1);
  assert.ok(!ride.model, 'a late frame cannot recreate the aircraft');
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
  assert.match(messages.at(-1), /부친 가방.*중앙 벨트/);
  assert.doesNotMatch(messages.at(-1), /받았습니다/);
}

for (const checked of [false, true]) {
  const { st, ride, step, messages } = depart(yeosu, jeju, checked ? tag : null, { bag: 'sent', tag: 'old' });
  assert.equal(st.airTrip.bag, checked ? 'sent' : 'hand');
  step(ride.route.duration + 1);
  assert.equal(st.airTrip, null);
  assert.equal(messages.filter(text => text.includes('부친 가방')).length, checked ? 1 : 0);
}

// Exercise the same physical lane on every regional bearing. No stops,
// detours or additional interactions are needed to collect a checked bag.
function reclaim(field, t, action) {
  const {start} = schedule(field, t, 1800000000000);
  const clock = { now: () => (start + opens + 1) * 1000 };
  const stand = {t, d:t.door + jetX, extend(){}, status(){}};
  const gate = boarding(field, [stand], () => true, () => {}, clock);
  const pass = {bag:action === 'hand' ? 'hand' : 'sent', tag:action === 'legacy' ? null : tag};
  const p = new Vector3(), st = {pos:p, airTrip:pass, mode:'walk', tpFrom:1};
  const messages = [], toast = text => messages.push(text);
  const receipts = () => messages.filter(text => text.includes('부친 가방을 받았습니다'));
  function step(x, z) {
    const ox=p.x, oz=p.z;
    p.x+=t.u*x-t.v*z;
    p.z+=t.v*x+t.u*z;
    const y=gate.walk(p,ox,oz,st,toast,.1);
    if(y!=null)p.y=y;
    gate.update(p);
  }
  assert.ok(gate.reserve(t,0));
  gate.arrive(t,st,toast);
  gate.update(p);
  const panel = stand.indicators;
  assert.equal(panel.reclaim,action!=='hand');
  assert.equal(messages.at(-1).includes('중앙 벨트'),action!=='hand');
  assert.equal(receipts().length,0);
  step(-jetX,0);
  if(action==='stride') {
    step(0,26-elbow);
    assert.ok(!gate.inside);
    assert.ok(messages.at(-1).includes(tag),'pickup survives a single step through both doors');
  } else {
    step(0,-10-elbow);
    assert.ok(!panel.exit && panel.arrival,'arrival continues after the gate releases the aircraft');
    assert.equal(panel.reclaim,action!=='hand');
    if(action==='cancel') {
      st.tpFrom++;
      gate.update(p);
      assert.ok(!gate.inside);
    } else if(action==='turn') {
      step(0,-12);
      assert.ok(gate.booking && !panel.arrival);
      step(0,37);
    } else {
      step(0,claimLine+10-.1);
      assert.equal(receipts().length,0);
      step(0,.2);
      assert.ok(!panel.reclaim && panel.arrival);
      step(0,-1);
      step(0,1);
      step(0,14);
    }
  }
  assert.ok(!panel.reclaim && !panel.arrival);
  if(['hand','cancel','turn'].includes(action))assert.equal(receipts().length,0);
  else {
    assert.equal(receipts().length,1);
    assert.equal(receipts()[0].includes(tag),action!=='legacy');
  }
}
for(const airport of airports)for(const terminal of airport.terminals){
  if(hubOf(airport, terminal))continue;
  reclaim(airport,terminal,'walk');
  reclaim(airport,terminal,'stride');
}
for(const action of ['hand','legacy','cancel','turn'])reclaim(yeosu,yeosu.terminals[0],action);

// A different ticket can take over while the destination is loading.
// A ready stand must not consume its seat or forward its tag to the belt.
for (const dest of [jeju, gimpo]) {
  const { st, ride, step, arrival, messages } = depart(yeosu, dest, tag);
  step(ride.route.duration - 1, null);
  const next = { bag: 'sent', tag: 'KO123456', seat: '14A' };
  st.airTrip = next;
  step(1.1);
  assert.equal(st.airTrip, next);
  assert.ok(!arrival.inside && !st.airRide && st.onGround);
  const { target } = ride.route;
  assert.deepEqual([st.pos.x, st.pos.z], (target.hub || target).entry);
  assert.equal(messages.at(-1), dest.code);
}

// A missing terminal can leave the rider outside without access to its belt.
// Only this flight's checked bag goes to the passenger at the public door.
for (const kind of ['regional', 'hub', 'legacy', 'hand', 'replaced', 'recovered']) {
  const fromHub = kind === 'legacy';
  const { st, ride, step, messages } = depart(fromHub ? gimpo : yeosu,
    kind === 'hub' ? gimpo : jeju, kind === 'hand' ? null : tag, fromHub ? {bag:'sent'} : null);
  const pass = st.airTrip;
  const replacement = {bag:'sent', tag:'KO123456'};
  st.onGround = false;
  step(ride.route.duration - 1, null);
  step(1.1, null);
  step(10, null);
  assert.equal(st.airRide, ride);
  assert.equal(st.airTrip, pass);
  assert.ok(!messages.some(text => text.includes('부친 가방을 받았습니다')));
  if (kind === 'recovered') {
    step(.1);
    assert.match(messages.at(-1), /중앙 벨트/);
    assert.equal(pass.bag, 'sent');
    continue;
  }
  if (kind === 'replaced') st.airTrip = replacement;
  step(1, null);
  assert.equal(st.airRide, null);
  assert.equal(st.airTrip, kind === 'replaced' ? replacement : null);
  const [x,z] = (ride.route.target.hub || ride.route.target).entry;
  assert.deepEqual([st.pos.x,st.pos.z], [x,z]);
  const receipt = messages.at(-1);
  assert.ok(receipt.includes(ride.run.dest.code));
  assert.equal(receipt.includes('부친 가방을 받았습니다'), !['hand','replaced'].includes(kind));
  assert.equal(receipt.includes(tag), ['regional','hub'].includes(kind));
  assert.ok(!receipt.includes(replacement.tag));
  assert.equal(st.onGround, true);
  if (['regional','hub','legacy'].includes(kind)) {
    assert.equal(pass.bag, '');
    assert.equal(pass.tag, null);
  }
}

// A pilot can stop away from a terminal. Only a grounded passenger can
// take a checked bag with them when no belt is reachable.
for (const kind of ['stop', 'pilot lost', 'hand', 'replaced', 'airborne']) {
  const { st, ride, step, messages } = depart(yeosu, jeju, kind === 'hand' ? null : tag);
  const pass = st.airTrip, next = { bag: 'sent', tag: 'KO123456' };
  const flying = kind === 'airborne';
  let captain = { id: 1, name: 'A', attitude: { gear: flying ? 0 : 3 }, tx: 1, ty: flying ? 300 : 1, tz: 1, tyaw: 0 };
  st.airCrew = { captain: () => captain };
  step(.1);
  if (kind === 'replaced') st.airTrip = next;
  if (flying || kind === 'pilot lost') captain = null;
  else ride.leave();
  step(captain ? .1 : 2.1);
  assert.equal(st.airRide, null);
  assert.equal(st.airTrip, kind === 'replaced' ? next : null);
  assert.equal(st.onGround, !flying);
  const received = kind === 'stop' || kind === 'pilot lost';
  assert.equal(messages.at(-1).includes(tag), received);
  assert.equal(messages.at(-1).includes('부친 가방을 받았습니다'), received);
  if (received) assert.equal(pass.tag, null);
}

for (const cause of ['timeout', 'cancel', 'new trip', 'mode']) {
  const { st, ride, step } = depart(yeosu, gimpo, tag);
  const next = { bag: 'hand' };
  if (cause === 'timeout') {
    step(ride.route.duration + 1, null);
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
