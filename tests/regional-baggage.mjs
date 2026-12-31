import assert from 'node:assert/strict';
import { Group, Vector3 } from '../src/three-ns.js';
import { airports, local } from '../public/airports/layout.js';
import { hubOf } from '../public/airports/hub-flights.js';
import { boarding, jetX, elbow } from '../public/airports/boarding.js';
import { claimLine } from '../public/airports/checkpoint.js';
import { seatByLabel } from '../public/airports/seat-allocation.js';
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

for (const seat of seats) assert.equal(seatByLabel(seat.label),seat);
for (const bad of [null,0,'01A','1B','3B','9a','25A','22D ','','NaN']) {
  assert.equal(seatByLabel(bad),undefined);
}

// A live timetable can reuse both the slot and flight number. A seat
// change is not consent to travel to another airport.
for (const checked of [false, true]) for (const rerouted of [false, true]) {
  const desk = regionalCheckIn({now: () => 9000}), messages = [];
  let flight = {slot: 10, number: 'KO531', start: 0, elapsed: 9, dest: gimpo};
  let reads = 0;
  const current = () => { reads++; return flight; };
  function visit(x, z, frames) {
    for (let i = 0; i < frames; i++)
      desk.scan(x, z, .1, current, null, message => messages.push(message));
  }
  visit(-kioskX, kioskZ + .8, 8);
  if (checked) visit(bagDropX, 13.4, 8);
  assert.equal(desk.pass.to, 'GMP');
  assert.equal(!!desk.tag, checked);
  messages.length = reads = 0;
  visit(kioskX, kioskZ + .8, 7);
  assert.equal(reads, 0);
  flight = rerouted ? {...flight, dest: jeju} : {...flight, number: 'KO532'};
  visit(kioskX, kioskZ + .8, 16);
  assert.equal(reads, 1, 'no automatic rescan while standing at the kiosk');
  assert.equal(messages.filter(m => m.includes('돌려받')).length, checked ? 1 : 0);
  if (rerouted) {
    assert.equal(desk.pass, undefined, 'a seat change must not rebook another city');
    visit(0, 17, 1);
    visit(kioskX, kioskZ + .8, 8);
  }
  assert.equal(desk.pass.to, flight.dest.code);
  assert.equal(desk.pass.number, flight.number);
  assert.match(desk.seat, /C$/);
  assert.equal(desk.tag, null);
}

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

// A first scan has no printed pass to expire. Its last frame cannot
// silently select a different flight after a suspended tab resumes.
for (const resume of [closes, period + 11, 4 * period + 2]) {
  let now = (closes - 1) * 1000, reads = 0;
  const desk = regionalCheckIn({now: () => now}), messages = [];
  const current = (_, ms = now) => {
    reads++;
    const slot = Math.floor(ms / (period * 1000));
    return {slot, start:slot * period, elapsed:ms / 1000 - slot * period,
      number:'KO' + slot, dest:slot ? gimpo : jeju};
  };
  const scan = (x = kioskX) => desk.scan(x, kioskZ + .8, .1, current, null, m => messages.push(m));
  for (let i=0;i<7;i++) scan();
  assert.equal(reads,0);
  now = resume * 1000;
  for (let i=0;i<12;i++) scan();
  assert.equal(desk.pass,undefined);
  assert.equal(messages.filter(m => m.includes('다시 수속')).length,1);
  scan(0);
  for (let i=0;i<7;i++) scan();
  assert.equal(desk.pass,undefined);
  // A scan begun after closing may cross the slot boundary: the same
  // next departure remains eligible on either side.
  if (resume === closes) now = period * 1000;
  scan();
  assert.equal(desk.pass.to,'GMP');
  assert.equal(desk.pass.slot,Math.max(1,Math.floor(resume / period)));
}

// An HTTP clock sample can correct an initially fast device clock.
// A scan for the next Yeosu departure must not issue the previous
// destination or return a checked bag when the old gate briefly reopens.
for (const checked of [false, true]) {
  const t = yeosu.terminals[0];
  const {start} = schedule(yeosu, t, 1800000000000);
  const cutoff = (start + closes) * 1000;
  const next = schedule(yeosu, t, (start + period) * 1000);
  assert.notEqual(next.dest.code, schedule(yeosu, t, cutoff - 1).dest.code);
  let now = cutoff, reads = 0;
  const desk = regionalCheckIn({now: () => now}), messages = [];
  const current = (terminal, ms = now) => {
    reads++;
    return schedule(yeosu, terminal, ms);
  };
  function visit(x, z, frames) {
    for (let i = 0; i < frames; i++, now += 50)
      desk.scan(x, z, .05, current, t, text => messages.push(text));
  }
  if (checked) {
    visit(-kioskX, kioskZ + .8, 16);
    visit(bagDropX, 13.4, 16);
    assert.ok(desk.tag);
  }
  const printed = desk.pass, tag = desk.tag;
  messages.length = reads = 0;
  visit(kioskX, kioskZ + .8, 15);
  assert.equal(reads, 0);
  now = cutoff - 1;
  visit(kioskX, kioskZ + .8, 1);
  assert.equal(desk.pass, printed, 'do not issue a ticket to the previous destination');
  visit(kioskX, kioskZ + .8, 19);
  assert.equal(reads, 1, 'wait for a fresh approach after the clock correction');
  assert.equal(desk.pass, printed);
  assert.equal(desk.tag, tag);
  assert.equal(messages.filter(text => text.includes('다시 수속')).length, 1);
  assert.ok(!messages.some(text => text.includes('돌려받')));
  visit(0, 17, 1);
  visit(kioskX, kioskZ + .8, 16);
  assert.equal(desk.pass.to, next.dest.code);
  assert.equal(desk.tag, tag ?? null);
  assert.match(desk.seat, /C$/);

  // A fresh kiosk visit can fit entirely inside the reopened window.
  // Yeosu alternates destinations, so two slots back even the city matches.
  const ticket = desk.pass, saved = {...ticket};
  messages.length = 0;
  now = cutoff - 1000;
  visit(-kioskX, kioskZ + .8, 16);
  assert.equal(desk.pass, ticket);
  assert.deepEqual(desk.pass, saved);
  for (const back of [1, 2, 0]) {
    now = back ? cutoff - (back - 1) * period * 1000 - 1 : (next.start + opens) * 1000;
    const departure = current(t);
    assert.ok(departure.open);
    assert.equal(departure.dest.code === ticket.to, back !== 1);
    assert.equal(desk.validate(departure, text => messages.push(text)), back === 0,
      'only board the original departure after the clock recovers');
    assert.deepEqual(desk.pass, saved);
  }
  assert.ok(!messages.some(text => text.includes('돌려받')));

  // Correct the clock on first contact with a tagged bag, or on the
  // final frame of a new drop. Neither belongs to the earlier departure.
  messages.length = reads = 0;
  if (!checked) visit(bagDropX, 13.4, 15);
  now = cutoff - 1;
  visit(bagDropX, 13.4, 1);
  assert.equal(desk.pass, ticket);
  assert.equal(desk.tag, tag ?? null);
  visit(bagDropX, 13.4, 20);
  assert.equal(desk.tag, tag ?? null, 'no automatic bag transfer after a clock correction');
  assert.ok(!messages.some(text => text.includes('돌려받')));
  assert.equal(reads, 0, 'no timetable polling at the bag counter');
  visit(0, 17, 1);
  visit(-bagDropX, 13.4, 16);
  assert.equal(reads, 1, 'read only the printed slot after the clock recovers');
  assert.equal(desk.pass, ticket);
  assert.match(desk.tag, /^KO\d{6}$/);
  if (checked) assert.equal(desk.tag, tag);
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

// A passenger can reach either bag counter on the exact closing frame,
// then step away before a second scan. Do not offer a closed bag drop.
for (const checked of [false, true]) {
  let now = (closes - 1) * 1000, reads = 0;
  const desk = regionalCheckIn({now: () => now}), messages = [];
  const current = () => {
    reads++;
    return {slot: 7, number: 'KO101', dest: jeju, start: 0, elapsed: now / 1000};
  };
  function scan(x, z) {
    desk.scan(x, z, .1, current, null, text => messages.push(text));
  }
  for (let i = 0; i < 8; i++) scan(-kioskX, kioskZ + .8);
  if (checked) for (let i = 0; i < 8; i++) scan(-bagDropX, 13.4);
  assert.equal(!!desk.tag, checked);
  scan(0, 17);
  now = closes * 1000;
  messages.length = reads = 0;
  scan(bagDropX, 13.4);
  assert.equal(desk.pass, undefined, 'clear a closed pass on first contact');
  assert.match(messages[0], checked ? /돌려받/ : /다시 수속/);
  scan(bagDropX, 13.4);
  scan(0, 17);
  assert.equal(messages.length, 1);
  assert.equal(reads, 0, 'an expired claim requires no timetable lookup');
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

// A passenger can take off before the model finishes loading. The gear
// and both fans must follow the current pose from their first visible frame.
{
  const { ride, step } = depart(yeosu, gimpo, tag);
  const cruise = ride.route.duration / 2;
  step(cruise);
  assert.equal(ride.stage, 'cruise');
  const model = ride.model;
  const part = name => Object.assign(new Group(), { name });
  const gear = part('gear'), left = part('fanL'), right = part('fanR');
  model.add(gear, left, right);
  const lookup = model.getObjectByName;
  let reads = 0;
  model.getObjectByName = name => { reads++; return lookup.call(model, name); };
  step(.125);
  assert.equal(gear.visible, false);
  assert.equal(left.rotation.z, 54 / 8);
  assert.equal(right.rotation.z, left.rotation.z);
  const first = reads;
  for (let i = 0; i < 16; i++) step(.0625);
  assert.equal(reads, first, 'the same aircraft parts need no more scene searches');
  assert.equal(left.rotation.z, 54 * 1.125);
  step(ride.route.duration - ride.elapsed - 1);
  assert.equal(gear.visible, true);
  const before = left.rotation.z;
  step(.25);
  assert.equal(left.rotation.z, before + 13 / 4);
  assert.equal(right.rotation.z, left.rotation.z);
  step(1);
  assert.equal(model.parent, null);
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

// A stopped manual flight never goes through the arrival belt. The
// receipt and the exit notice share one toast so neither replaces the other.
for (const kind of ['exit','disconnect','legacy','hand','replaced','airborne']) {
  const { st, ride, step, messages } = depart(yeosu, gimpo, kind === 'hand' ? null : tag);
  const pass = st.airTrip;
  if (kind === 'legacy') pass.tag = null;
  const airborne = kind === 'airborne';
  let captain = { id: 1, name: 'A', attitude: { gear: airborne ? 0 : 3, pitch: 0, roll: 0 },
    tx: 1, ty: airborne ? 50 : 1, tz: 1, tyaw: 0 };
  st.airCrew = { captain: () => captain };
  step(.1);
  messages.length = 0;
  const next = { bag: 'sent', tag: 'OTHER' };
  if (kind === 'replaced') st.airTrip = next;
  if (kind === 'disconnect' || airborne) captain = null;
  else { ride.leave(); ride.leave(); }
  step(2.1);
  const returned = ['exit','disconnect','legacy'].includes(kind);
  assert.equal(st.airRide, null);
  assert.equal(st.airTrip, kind === 'replaced' ? next : null);
  assert.equal(st.onGround, !airborne);
  assert.equal(messages.length, 1, kind);
  assert.match(messages[0], /비행기에서 내렸습니다/);
  assert.equal(messages[0].includes('부친 가방을 받았습니다'), returned, kind);
  assert.equal(messages[0].includes(tag), returned && kind !== 'legacy');
  assert.ok(!messages[0].includes(next.tag));
  assert.equal(pass.bag, returned ? '' : kind === 'hand' ? 'hand' : 'sent');
  if (returned) assert.equal(pass.tag, null);
  assert.equal(next.bag, 'sent');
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
