import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY, clock, routeFingerprint, nextConnections, planTimedConnections, missedAlternatives, recoverTimedConnections } from '../public/journey/rail-connection-core.js';
import { saveTimedPlan, readTimedPlan, clearTimedPlan } from '../public/journey/rail-connection-state.js';
import { planViaTransfer } from '../public/journey/rail-transfer-core.js';
const leg=(from,to,seconds=1200,line='regional')=>({from:{name:from},to:{name:to},seconds,line:{name:line,id:line,st:[{name:from},{name:to}],seconds:[0,seconds]}});
const route={legs:[leg('봉양','제천',1080,'chungbuk')]};
test('봉양 막차를 평일과 주말에 자정 경계로 열거한다',()=>{
  const weekday=nextConnections('봉양',route.legs[0],23*60,DAY.WEEKDAY,3);
  assert.deepEqual(weekday.map(x=>clock(x.at)),['23:18','23:46','00:08']);
  const weekend=nextConnections('봉양',route.legs[0],23*60,DAY.SATURDAY,3);
  assert.deepEqual(weekend.map(x=>clock(x.at)),['23:18','00:08','00:46']);
});
test('환승 여유시간을 보장하고 놓친 열차의 대체 시간을 복구한다',()=>{
  const r={legs:[leg('봉양','제천',18*60),leg('제천','영월',38*60)]};
  const p=planTimedConnections(r,{now:'22:50',day:DAY.WEEKDAY,transferMinutes:8});
  assert.equal(p.ok,true); assert.equal(p.legs[0].depart,23*60+18);
  assert.ok(p.legs[1].depart>=p.legs[0].arrive+8);
  const alts=missedAlternatives(r,1,'23:00',{day:DAY.WEEKDAY});
  assert.ok(alts.length&&alts.every(x=>x.time));
  const recovered=recoverTimedConnections(r,1,p,alts[0],{day:DAY.WEEKDAY,transferMinutes:8});
  assert.equal(recovered.ok,true); assert.equal(recovered.legs[1].service,alts[0].id);
});
test('경유지를 바꾸면 이전 막차 계획은 복원하지 않는다',()=>{
  const m=new Map(), s={getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
  const routeA={legs:[leg('봉양','제천',18*60,'chungbuk'),leg('제천','영월',38*60,'taebaek')]};
  const routeB={legs:[leg('봉양','충주',44*60,'chungbuk'),leg('충주','제천',62*60,'chungbuk')]};
  const plan=planTimedConnections(routeA,{now:'22:50',day:DAY.WEEKDAY,transferMinutes:8});
  assert.equal(routeFingerprint(routeA)!==routeFingerprint(routeB),true);
  assert.equal(saveTimedPlan(plan,s,routeFingerprint(routeA)),true);
  assert.equal(readTimedPlan(s,routeFingerprint(routeB)),null);
  assert.equal(readTimedPlan(s,routeFingerprint(routeA)).routeKey,routeFingerprint(routeA));
});
test('실패한 연결도 저장해 재진입 시 대안을 보존한다',()=>{
  const m=new Map(), s={getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
  const failed=planTimedConnections({legs:[leg('봉양','제천',18*60),leg('제천','영월',38*60)]},{now:'23:45',day:DAY.SUNDAY,departureOverrides:{1:999999}});
  assert.equal(failed.ok,false); assert.equal(failed.failedAt,1);
  assert.equal(saveTimedPlan(failed,s,failed.routeKey),true); assert.deepEqual(readTimedPlan(s,failed.routeKey),{...failed,v:2});
  m.set('koop:rail-timed-plan:1','{}'); assert.equal(readTimedPlan(s),null);
  assert.equal(saveTimedPlan(failed,s,failed.routeKey),true); clearTimedPlan(s); assert.equal(readTimedPlan(s),null);
});
console.log('[PASS] KW08 recovery, midnight alternatives, buffer, persistence');
