import assert from 'node:assert/strict';
import { seatPlan } from '../public/airports/seats.js';
import { seats } from '../public/airports/cabin.js';
import { seatByLabel } from '../public/airports/seat-allocation.js';

const run={slot:9,number:'KW609',dest:{code:'RSU'},at:120};
const time={now:()=>1000};
const st={airCrew:null};
const plan=seatPlan(st,'RSU:9',run,time);
assert.ok(plan.choose(seatByLabel('14A')));
const together=plan.chooseCompanion('14B','together');
assert.equal(together.label,'14B');
assert.deepEqual(plan.snapshot(),{flightKey:'9/KW609/RSU',seat:'14A',companion:'14B',companionPolicy:'together'});
assert.deepEqual(plan.cancelCompanion(),{cancelled:true});
assert.equal(plan.mine.label,'14A');
assert.equal(plan.companion,null);
assert.ok(plan.chooseCompanion('14B','together'));
assert.equal(plan.companion.label,'14B');

const peer={id:'peer-14B',tx:seats.findIndex(s=>s.label==='14B')+1,stamp:1};
const blocked=seatPlan({airCrew:{passengers(_,visit){visit(peer,peer.tx,peer.stamp);}}},'RSU:9',run,time);
assert.ok(blocked.choose(seatByLabel('14A')));
assert.equal(blocked.chooseCompanion('14B','together'),null);
const split=blocked.chooseCompanion(undefined,'separate');
assert.ok(split && split!==blocked.mine);
assert.equal(blocked.snapshot().companion,split.label);

const saved=plan.snapshot();
plan.close();
const rebuilt=seatPlan({airCrew:null},'RSU:9',run,time);
assert.ok(rebuilt.restore(saved));
assert.equal(rebuilt.mine.label,'14A');
assert.equal(rebuilt.companion.label,'14B');
rebuilt.close();blocked.close();
console.log('[PASS] companion-seat selection supports together, cancel, separate fallback and restore');
