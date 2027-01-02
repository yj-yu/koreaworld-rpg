import test from 'node:test';
import assert from 'node:assert/strict';
import { saveTimedOptions, readTimedOptions, clearTimedOptions, TIMED_UI_KEY } from '../public/journey/rail-connection-ui-state.js';
const store=()=>{ const m=new Map(); return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}; };
const base={routeKey:'봉양>제천>chungbuk>1080',day:'weekday',now:'23:45',transferMinutes:8,selectedService:''};
test('막차 패널 입력을 경로별로 저장하고 재진입 시 복원한다',()=>{
  const s=store();
  assert.equal(saveTimedOptions(base,s),true);
  assert.equal(readTimedOptions(s,base.routeKey).now,'23:45');
  assert.equal(readTimedOptions(s,'봉양>충주>chungbuk>2640'),null);
});
test('잘못된 시간·여유시간과 취소 후 상태를 거부한다',()=>{
  const s=store();
  assert.equal(saveTimedOptions({...base,now:'24:61'},s),false);
  assert.equal(saveTimedOptions({...base,transferMinutes:61},s),false);
  assert.equal(saveTimedOptions({...base,selectedService:'alt-00:08'},s),true);
  assert.equal(readTimedOptions(s,base.routeKey).selectedService,'alt-00:08');
  clearTimedOptions(s);
  assert.equal(s.getItem(TIMED_UI_KEY),null);
});
console.log('[PASS] KW08 route-scoped timed controls');
