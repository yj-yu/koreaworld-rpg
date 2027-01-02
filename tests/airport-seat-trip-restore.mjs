import assert from 'node:assert/strict';
import { airports } from '../public/airports/layout.js';
import { passengerTrip } from '../public/airports/service.js';
import { seats } from '../public/airports/cabin.js';

const from=airports.find(a=>a.code==='RSU');
const dest=airports.find(a=>a.code==='CJU');
const terminal=from.terminals[0];
const run={slot:3,number:'KO303',dest,at:1800000000};
const key='3/KO303/CJU';
const time={now:()=>run.at*1000};
const noop=()=>{};

// A saved seat on the same flight is restored at the real passenger entry.
const saved={airTrip:{flightKey:key,seat:'14A'},tpFrom:1};
const restored=passengerTrip(saved,from,terminal,run,noop,time);
assert.equal(restored.seats.mine.label,'14A');
assert.equal(saved.airTrip.flightKey,key);
assert.equal(saved.airTrip.seat,'14A');
restored.seats.close();

// A live peer wins the old seat. passengerTrip must use a fresh available
// seat rather than leaving the passenger with a duplicate reservation.
const peer={id:'peer-14A',tx:seats.findIndex(s=>s.label==='14A')+1,stamp:2};
const blocked={airTrip:{flightKey:key,seat:'14A'},tpFrom:1,airCrew:{
  passengers(_,visit){visit(peer,peer.tx,peer.stamp);}
}};
const fallback=passengerTrip(blocked,from,terminal,run,noop,time);
assert.notEqual(fallback.seats.mine.label,'14A');
assert.equal(blocked.airTrip.seat,fallback.seats.mine.label);
assert.equal(blocked.airTrip.companion,fallback.seats.companion?.label??null);
assert.equal(fallback.seats.busy(fallback.seats.mine),false);
fallback.seats.close();

// A seat from another departure is never inherited, even at the same origin.
const changed={...run,number:'KO304'};
const different={airTrip:{flightKey:key,seat:'14A'},tpFrom:1};
const newRide=passengerTrip(different,from,terminal,changed,noop,time);
assert.equal(different.airTrip.flightKey,'3/KO304/CJU');
assert.notEqual(different.airTrip.seat,'14A');
assert.ok(newRide.seats.mine);
newRide.seats.close();
console.log('[PASS] passengerTrip restores same-flight seats and safely falls back on collision or rebooking');
