import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {airports} from '../public/airports/layout.js';
import {hubOf,flight,gateSlot,nextDomestic,upcoming,OPEN,SHUT,GONE} from '../public/airports/hub-flights.js';
import {followTimetable,schedule,standSchedule,timetable} from '../public/airports/service.js';
import {useTimetable,useAbroad,realFlight} from '../public/airports/timetable.js';

const read=name=>JSON.parse(readFileSync(new URL('../public/data/airports/'+name+'-flights.json',import.meta.url)));
const hubs=airports.flatMap(a=>a.terminals.map(t=>hubOf(a,t))).filter(Boolean);
assert.equal(hubs.length,4);
const original=timetable();
const epoch=1800000000;
let count=0;
try {
  useTimetable(read('domestic'));
  useAbroad(read('international'));
  for(const source of [null,realFlight]){
    followTimetable(source);
    for(const h of hubs){
      const {field,gates,period}=h;
      const stand={hub:h};
      for(let i=0;i<gates.length;i++){
        const t=stand.t=gates[i];
        const cycle=period*gates.length;
        const at=Math.floor(epoch/cycle)*cycle+h.back[i]*period;
        const ticket=schedule(field,t,(at-1)*1000);
        const copy={...ticket};
        let previous;
        // Clock corrections, fractional boundary frames and a moved bridge.
        for(const before of [OPEN+8.1,OPEN+8,OPEN+.001,OPEN,SHUT+.001,SHUT,0,-.001,-GONE,-GONE-.001,1]){
          const ms=Math.round((at-before)*1000), now=ms/1000;
          const expectedAt=before < -GONE?at+cycle:at;
          assert.equal(gateSlot(h,i,now)*period,expectedAt);
          const row=standSchedule(field,stand,ms);
          assert.deepEqual(row,flight(h,expectedAt/period,now,source));
          assert.equal(row.frame,t);
          assert.equal(row.open,before<=OPEN&&before>SHUT);
          if(previous?.slot===row.slot)assert.equal(row,previous);
          else assert.notEqual(row,previous);
          previous=row;
          count++;
        }
        assert.deepEqual(ticket,copy);
      }
      for(let hour=0;hour<24;hour++){
        const now=epoch+hour*3600+.25;
        const expected=upcoming(h,now,source,60,190).find(r=>!r.dest.abroad);
        assert.deepEqual(nextDomestic(h,now,source),expected);
      }
    }
  }
  const h=hubs[0],stand={t:h.gates[0],hub:h};
  let calls=0,no=801;
  const pick=()=>null;
  pick.hub=()=>{calls++;return {dest:h.home[0],no,time:'10:00'};};
  followTimetable(pick);
  const ms=epoch*1000;
  const start=schedule(h.field,stand.t,ms).at*1000;
  calls=0;
  for(let i=0;i<1800;i++)standSchedule(h.field,stand,start-60000+i*1000/30);
  assert.equal(calls,1);
  const stale=stand.displayRun;
  no=802;
  followTimetable(pick);
  assert.equal(standSchedule(h.field,stand,start).number,'KO802');
  assert.equal(stale.number,'KO801');
  assert.equal(calls,2);
} finally {
  followTimetable(original);
}
console.log('[PASS]',count,'hub gate frames, timetable reload, ticket isolation and domestic crew choices');
