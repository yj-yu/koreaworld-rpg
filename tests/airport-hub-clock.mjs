import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {airports} from '../public/airports/layout.js';
import {hubOf,flight,boardRows,gateSlot,nextDomestic,upcoming,OPEN,SHUT,GONE} from '../public/airports/hub-flights.js';
import {followTimetable,schedule,standSchedule,timetable} from '../public/airports/service.js';
import {useTimetable,useAbroad,realFlight} from '../public/airports/timetable.js';

const read=name=>JSON.parse(readFileSync(new URL('../public/data/airports/'+name+'-flights.json',import.meta.url)));
const hubs=airports.flatMap(a=>a.terminals.map(t=>hubOf(a,t))).filter(Boolean);
assert.equal(hubs.length,4);
const original=timetable();
const epoch=1800000000;
let count=0;
// The crew window includes exactly 190 seconds ahead. Start before the
// epoch so both the gate rotation and the fallback timetable wrap.
for(const h of hubs)for(const offset of [-.001,0,.001]){
  const boundary=-86401, now=boundary*h.period-190+offset, first=offset>0?boundary+1:boundary;
  for(const [skip,row] of [
    [60,null], [59,{dest:h.home[0],no:'007',time:'23:59'}], [2,null], [0,{no:'123'}]
  ]){
    let calls=0;
    const overseas={dest:{abroad:true},get no(){assert.fail('no ticket for a skipped flight');}};
    const source={hub(key,n,at,period){
      assert.deepEqual([key,n,at,period],[h.key,first+calls,(first+calls)*h.period,h.period]);
      return calls++<skip?overseas:row;
    }};
    const run=nextDomestic(h,now,source);
    assert.equal(calls,Math.min(60,skip+1));
    if(skip===60){
      assert.equal(run,undefined);
      continue;
    }
    const n=first+skip, wrap=size=>(n%size+size)%size;
    assert.equal(run.slot,n);
    assert.equal(run.frame,h.gates[h.back.indexOf(wrap(h.gates.length))]);
    assert.equal(run.gate,run.frame.gate);
    assert.equal(run.dest,row?.dest??h.home[wrap(h.home.length)]);
    assert.equal(run.real,!!row);
    assert.equal(run.number,'KO'+(row?.no??100+wrap(180)));
    assert.equal(run.time,row?.time??new Date((n*h.period+9*3600)*1000).toISOString().slice(11,16));
    let reads=0;
    const ticket=flight(h,n,now,{hub:()=>{reads++;return row;}});
    assert.equal(reads,1);
    assert.equal(ticket.frame,run.frame);
    assert.deepEqual(run,ticket);
  }
}
try {
  useTimetable(read('domestic'));
  useAbroad(read('international'));
  // At 07:00 KST the counter drops a Jeju flight before its gate
  // note changes. A key made only of flight, gate and note misses this.
  const seven=Date.parse('2026-12-28T07:00:00+09:00')/1000;
  const gmp=hubs.find(h=>h.key==='GMPGMP'), board={};
  const taking=rows=>rows.find(r=>r.number==='KO1009' && r.dest.code==='CJU')?.left>180;
  assert.ok(taking(boardRows(board,gmp,seven-1,realFlight,1,false)));
  assert.equal(taking(boardRows(board,gmp,seven,realFlight,1,false)),false);
  assert.ok(taking(boardRows(board,gmp,seven-1,realFlight,1,false)));

  // Compare the visible fields at every change, including fractional
  // seconds, a clock rollback, a timetable reload and a language switch.
  for(const h of hubs){
    const state={};
    const read=rows=>rows.map(r=>[r.slot,r.gate,r.number,r.dest.code,r.time,r.letter,r.open,r.left<200,r.left>180]);
    let visible,updates=0;
    for(let i=0;i<=h.period*8;i++){
      const now=seven+i/4;
      const fresh=boardRows(state,h,now,realFlight,1,false);
      if(fresh){visible=read(fresh);updates++;}
      assert.deepEqual(visible,read(upcoming(h,now,realFlight,26,4)),h.key+' '+i);
    }
    assert.ok(updates<=11);
    const at=seven+2*h.period;
    assert.equal(boardRows(state,h,at,realFlight,1,false),undefined);
    assert.ok(boardRows(state,h,at,realFlight,1,true));
    assert.deepEqual(boardRows(state,h,at,null,2,true),upcoming(h,at,null,26,4));
  }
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
