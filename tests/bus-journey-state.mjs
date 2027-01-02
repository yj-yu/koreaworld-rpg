import assert from 'node:assert/strict';
import { createBusJourneyState } from '../public/journey/bus-journey-state.js';

const clock = { t: 1000 };
const state = createBusJourneyState({ now: () => clock.t });
const tripA = { spawn: 11 };
const tripB = { spawn: 12 };
const edge = { sn: '서면역' };
const firstVisit = { edge, raw: '서면역', name: '서면역', at: 100, visit: 3 };
const repeatVisit = { edge, raw: '서면역', name: '서면역', at: 100, visit: 9 };
const market = { edge: { sn: '부전시장' }, raw: '부전시장', name: '부전시장', at: 240, index: 4 };

assert.deepEqual(state.board(tripA), { ok: true, action: 'board' });
assert.deepEqual(state.board(tripA), { ok: true, action: 'noop' });
assert.equal(state.reserve(tripA, firstVisit).index, 3, 'directed visit id survives the UI stop shape');
assert.equal(state.arrive(tripA, repeatVisit).action, 'ignored');
assert.equal(state.phase(), 'riding');
assert.equal(state.current().index, 3);

clock.t = 1025;
const arrived = state.arrive(tripA, firstVisit);
assert.equal(arrived.action, 'alight');
assert.equal(arrived.at, 1025);
assert.equal(state.phase(), 'alighted');
assert.deepEqual(state.reboard(tripA), { ok: true, action: 'reboard', count: 1 });
assert.equal(state.phase(), 'riding');
assert.equal(state.reserve(tripA, repeatVisit).index, 9, 'wrong stop can reboard and choose the second pass');
assert.equal(state.current(), null);
assert.equal(state.arrive(tripA, firstVisit).action, 'ignored', 'arrival is consumed once');
const alightedSaved = state.snapshot();
const alightedResume = createBusJourneyState();
assert.deepEqual(alightedResume.restore(tripA, [firstVisit], alightedSaved), { ok: true, action: 'restore', reserved: false, alighted: true });
assert.equal(alightedResume.phase(), 'alighted', 'save restore keeps a wrong-stop player off the bus');

assert.deepEqual(state.reboard(tripB), { ok: true, action: 'reboard', count: 2 });
assert.equal(state.reserve(tripB, market).name, '부전시장');
const changed = state.change(tripB, firstVisit, [firstVisit, market]);
assert.deepEqual(changed, { ok: true, action: 'change', stop: { name: '서면역', raw: '서면역', at: 100, index: 3, next: false } });
assert.equal(state.current().index, 3, 'reservation change replaces the old directed visit');
assert.equal(state.change(tripB, { name: '서면역', raw: '서면역', at: 100 }, [firstVisit, repeatVisit]).action, 'ambiguous');
assert.equal(state.current().index, 3, 'ambiguous change keeps the previous reservation');
const saved = state.snapshot();
assert.equal(saved.version, 2);
assert.equal(saved.trip, 12);
assert.equal(saved.reservation.index, 4);
assert.equal(saved.reboardCount, 2);

const resumed = createBusJourneyState({ now: () => 2000 });
assert.deepEqual(
  resumed.restore(tripA, [market], saved),
  { ok: true, action: 'restore', reserved: true },
);
assert.equal(resumed.current().name, '부전시장');
assert.equal(resumed.arrive(tripA, market).action, 'alight');
const wrongTrip = createBusJourneyState();
assert.equal(wrongTrip.restore({ spawn: 99 }, [market], saved).action, 'different-trip');

const ambiguous = createBusJourneyState();
assert.equal(
  ambiguous.restore(tripA, [firstVisit, repeatVisit], {
    reservation: { name: '서면역', raw: '서면역', at: 100, index: null },
  }).action,
  'ambiguous',
  'same-label loop visits cannot be restored without a visit index',
);

const replanned = createBusJourneyState();
replanned.board(tripA);
replanned.reserve(tripA, firstVisit);
assert.equal(replanned.replan(tripA, [firstVisit]), true);
assert.equal(replanned.replan(tripA, [market]), false);
assert.equal(replanned.current(), null, 'stale route invalidates the reservation');
assert.equal(replanned.cancel(tripA), false);
console.log('bus journey state ok');


const historyState = createBusJourneyState({ now: () => 3000 });
historyState.board(tripA);
historyState.reserve(tripA, firstVisit);
historyState.arrive(tripA, firstVisit);
historyState.reboard(tripA);
historyState.reserve(tripA, repeatVisit);
historyState.arrive(tripA, repeatVisit);
assert.deepEqual(historyState.arrivals().map(item => item.stop.index), [3, 9], 'directed repeat visits remain in arrival history');
const historyResume = createBusJourneyState();
assert.deepEqual(historyResume.restore(tripA, [repeatVisit], historyState.snapshot()).action, 'restore');
assert.deepEqual(historyResume.arrivals().map(item => item.stop.index), [3, 9], 'arrival history survives save restore');
assert.deepEqual(historyResume.events().map(item => item.action), ['board', 'reserve', 'alight', 'reboard', 'reserve', 'alight', 'restore'], 'transition journal survives restore');
assert.equal(historyResume.events().at(-1).phase, 'alighted');
