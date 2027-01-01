import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {airports, point, local} from '../public/airports/layout.js';
import {clock, schedule, period, itinerary, followTimetable, timetable} from '../public/airports/service.js';
import {realFlight, useTimetable, useAbroad} from '../public/airports/timetable.js';
import {create, FINAL} from '../public/jobs/pilot.js';

const data=name=>JSON.parse(readFileSync(new URL('../public/data/airports/'+name+'-flights.json',import.meta.url)));
const domestic=data('domestic');
const byCode=code=>airports.find(f=>f.code===code);
const noon=Date.parse('2026-12-23T12:00:00+09:00');
const previous={now:clock.now,real:timetable(),game:globalThis.__game};
let ms=noon;
function worker(t,inside) {
  const [x,z]=t.entry;
  return create({st:{hallEye:inside}}, {me:()=>({x,z})});
}

function checkBoards() {
  let halls=0,closed=0,open=0;
  for(const f of airports)for(const t of f.terminals) {
    if(t.big)continue;
    const job=worker(t,true);
    halls++;
    for(let i=0;i<period;i++) {
      ms=noon+i*1000;
      const now=schedule(f,t,ms);
      const info=job.rest();
      if(now.open) {
        open++;
        assert.equal(info.name,`${f.name} → ${now.dest.name}`);
        assert.ok(info.line.startsWith(`탑승 중, 출발까지 ${now.left}초.`));
      } else {
        closed++;
        const first=ms+now.next*1000;
        assert.equal(schedule(f,t,first-1).open,false);
        const next=schedule(f,t,first);
        assert.equal(next.open,true);
        assert.equal(info.name,`${f.name} → ${next.dest.name}`);
        assert.ok(info.line.startsWith(`다음 탑승까지 ${now.next}초.`));
      }
    }
  }
  assert.equal(halls,14);
  return {halls,closed,open};
}

function checkHubs() {
  for(const [code,index] of [['GMP',0],['ICN',1]]) {
    const f=byCode(code), terminal=f.terminals[index];
    const international=f.terminals[1-index];
    assert.ok(schedule(f,international,noon).dest.abroad);
    assert.ok(!schedule(f,terminal,noon).dest.abroad);
    const info=worker(international,false).rest();
    assert.deepEqual([info.x,info.z],terminal.entry);
  }
}

async function checkArrivals() {
  globalThis.__game={fleet:{currentId:'airliner'}};
  let routes=0;
  for(const [code,rows] of Object.entries(domestic.dep)) {
    const from=byCode(code);
    for(const index of new Set(rows.filter((_,i)=>i%4===1))) {
      const to=byCode(domestic.airports[index]);
      const {target}=itinerary(from,from.terminals[0],to);
      const runway=target.runway;
      const pos={set(x,y,z){Object.assign(this,{x,y,z});}};
      const st={mode:'drive',flightPlan:{from,to,phase:'fly'},car:{pos,agl:200,speed:90},pos:{copy(){}}};
      const pilot=create({st,ground:()=>to.y},{here(){},show(){},say(){}});
      pilot.step(.016);
      const info=pilot.rest();
      assert.deepEqual([info.x,info.z],point(runway,runway.length/2));
      st.car.agl=500;
      await pilot.cruise();
      const [d,k]=local(runway,pos.x,pos.z);
      assert.ok(Math.abs(d+FINAL)<.01 && Math.abs(k)<.01,code+' to '+to.code);
      routes++;
    }
  }
  return routes;
}

try {
  clock.now=()=>ms;
  const fallback=checkBoards();
  useTimetable(domestic);
  useAbroad(data('international'));
  followTimetable(realFlight);
  assert.deepEqual(checkBoards(),fallback);
  checkHubs();
  const routes=await checkArrivals();
  console.log('[PASS] Pilot duty',fallback,routes,'published route pairs');
} finally {
  clock.now=previous.now;
  followTimetable(previous.real);
  useTimetable(null);
  useAbroad(null);
  if(previous.game===undefined)delete globalThis.__game;
  else globalThis.__game=previous.game;
}
