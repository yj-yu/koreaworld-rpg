import assert from 'node:assert/strict';
import {ACTIONS,STATIONS,freshState,encode,decode,reduce,canReward,evaluation,stationAt,shiftFor} from '../public/railway/crew-duty-core-v3.js';
const run=(id='daejeon',shiftId)=>{let s=freshState(id),st=STATIONS.find(x=>x.id===id);s=reduce(s,ACTIONS.SIGN_ON,{shiftId:shiftId||shiftFor(st).id});return reduce(s,ACTIONS.ACCEPT);};
const expected=['general','transfer','child','transfer','general','child','child','general','transfer'];
let s=run('daejeon','daejeon-evening');assert.equal(s.phase,'on-board');assert.equal(s.shiftId,'daejeon-evening');
for(const ticket of expected){s=reduce(s,ACTIONS.CHECK_TICKET,{ticket});s=reduce(s,ACTIONS.GUIDE,{destination:ticket==='transfer'?'transfer':'board'});}
assert.equal(s.phase,'service-check');assert.equal(s.checked,9);assert.equal(s.correctChecks,9);assert.equal(s.correctGuidance,9);
s=reduce(s,ACTIONS.REPORT_DELAY,{cause:'door',minutes:20});assert.equal(s.phase,'delay-report');assert.equal(s.delayCause,'door');
s=reduce(s,ACTIONS.HANDOVER,{note:'출입문 20분, 승객 상태 양호'});assert.equal(s.handedOver,true);
s=reduce(s,ACTIONS.FINISH);assert.equal(s.phase,'off-duty');assert.equal(s.completed,1);assert.equal(canReward(s),false);assert.equal(decode(encode(s)).completed,1);assert.match(evaluation(s).grade,/우수|통과/);
let wrong=run('busan');wrong=reduce(wrong,ACTIONS.CHECK_TICKET,{ticket:'transfer'});assert.equal(wrong.correctChecks,0);assert.equal(reduce(wrong,ACTIONS.CANCEL).completed,0);
let restore=run('suncheon');restore=reduce(restore,ACTIONS.CHECK_TICKET,{ticket:'general'});assert.equal(decode(encode(restore)).checked,1);
let incomplete=run();for(const ticket of expected)incomplete=reduce(incomplete,ACTIONS.CHECK_TICKET,{ticket});incomplete=reduce(incomplete,ACTIONS.REPORT_DELAY,{cause:'signal',minutes:5});incomplete=reduce(incomplete,ACTIONS.HANDOVER,{note:'짧음'});assert.equal(incomplete.handedOver,false);
const duplicate={...s,rewardedShifts:[s.shiftId]};assert.equal(canReward(duplicate),false);assert.equal(stationAt(36.3327,127.4348).id,'daejeon');assert.equal(shiftFor(STATIONS[0],'missing').id,'daejeon-morning');
console.log('railway crew-duty v3: roster, accept, 9 tickets, guidance, delay, handover, cancel, restore and duplicate reward passed');
