import assert from 'node:assert/strict';
import { seatPlan } from '../public/airports/seats.js';
import { seats } from '../public/airports/cabin.js';
import { seatByLabel } from '../public/airports/seat-allocation.js';

const run={slot:7,number:'KW607',dest:{code:'RSU'},at:120};
const room='RSU:7';
let now=1000;
const time={now:()=>now};
const peer={id:'other',tx:seats.findIndex(s=>s.label==='12A')+1,stamp:1};
const st={airCrew:null};
const first=seatPlan(st,room,run,time);
assert.ok(first.choose(seatByLabel('12A')));
assert.deepEqual(first.snapshot(),{flightKey:'7/KW607/RSU',seat:'12A'});
first.close();

// A saved seat restores after the cabin object is rebuilt, but only for the
// same flight key. No shared bid or duplicate reservation is created.
const restored=seatPlan(st,room,run,time);
st.airCrew={passengers(_,visit){visit(peer,peer.tx,peer.stamp);}};
assert.equal(restored.restore(null),null,
  'an empty save must leave the passenger standing');
assert.equal(restored.restore({flightKey:'7/KW607/RSU',seat:''}),null,
  'an empty seat label must not create a reservation');
assert.equal(restored.restore({flightKey:'7/KW607/RSU',seat:'12A'}),null,
  'a live peer keeps the saved cushion unavailable');
assert.equal(restored.mine,null);
assert.equal(restored.restore({flightKey:'8/KW608/RSU',seat:'12A'}),null,
  'a different flight cannot inherit a seat');
assert.equal(restored.restore({flightKey:'7/KW607/RSU',seat:'not-a-seat'}),null);
assert.ok(restored.restore({flightKey:'7/KW607/RSU',seat:'12C'}));
assert.equal(restored.mine.label,'12C');
assert.equal(restored.busy(restored.mine),false);
assert.equal(restored.snapshot().seat,'12C');
assert.ok(restored.reassign('14D'));
assert.equal(restored.mine.label,'14D');
assert.equal(restored.snapshot().seat,'14D');
assert.equal(restored.reassign('12A'),null,
  'reassignment cannot take a seat occupied after the restore');
assert.equal(restored.mine.label,'14D',
  'a rejected reassignment keeps the current cabin seat');
assert.ok(restored.reassign('14D'),
  'reassigning to the current seat is idempotent');
const savedReassigned=restored.snapshot();
assert.equal(savedReassigned.flightKey,'7/KW607/RSU');
restored.close();

// A later cabin rebuild must restore the reassigned seat, while a changed
// destination starts with no inherited seat and lets the normal departure
// allocator choose one.
const rebuilt=seatPlan(st,room,run,time);
assert.ok(rebuilt.restore(savedReassigned));
assert.equal(rebuilt.mine.label,'14D');
rebuilt.close();
const otherRun={...run,number:'KW608'};
const other=seatPlan(st,room,otherRun,time);
assert.equal(other.restore(savedReassigned),null);
assert.equal(other.mine,null);
other.depart({x:.4,z:17});
assert.ok(other.mine,'a changed flight gets a fresh departure seat');
assert.equal(other.snapshot().flightKey,'7/KW608/RSU');
assert.ok(other.snapshot().seat);
other.close();

// A plain label is accepted for local save adapters, but never crosses a
// flight boundary because the caller has to use the current plan object.
const local=seatPlan({airCrew:null},room,run,time);
assert.ok(local.restore('18F'));
assert.equal(local.mine.label,'18F');
assert.ok(local.reassign('20A'));
assert.equal(local.snapshot().seat,'20A');
local.close();
console.log('[PASS] airport seat save/restore keeps flight identity, occupancy and fallback choice');
