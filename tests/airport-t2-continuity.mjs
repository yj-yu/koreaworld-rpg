import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {airports} from '../public/airports/layout.js';
import {hubOf, upcoming} from '../public/airports/hub-flights.js';
import {domesticTerminal, followTimetable, schedule, timetable} from '../public/airports/service.js';
import {realFlight, useTimetable, useAbroad} from '../public/airports/timetable.js';

const read=name=>JSON.parse(readFileSync(new URL('../public/data/airports/'+name+'-flights.json',import.meta.url)));
const domestic=read('domestic'), international=read('international');
const field=airports.find(a=>a.code==='ICN'), terminal=domesticTerminal(field);
const hub=hubOf(field,terminal), other=hubOf(field,field.terminals[0]);
const now=Date.parse('2026-12-28T10:00:00+09:00')/1000;
const departures=h=>upcoming(h,now,realFlight,60,190);
const snapshot=h=>departures(h).map(r=>[r.slot,r.gate,r.number,r.time,r.dest.code,r.real]);
const previous=timetable();
try{
  followTimetable(realFlight);
  useTimetable(domestic);
  useAbroad(international);
  const loaded=snapshot(hub), t1=snapshot(other), original=departures(hub);
  assert.ok(original.some(r=>r.dest.abroad) && original.some(r=>!r.dest.abroad));
  assert.ok(original.every(r=>r.real));

  // The two fetches fail and recover independently. Retain the overseas
  // departures in their slots; fallback services must not claim a real time.
  useTimetable(null);
  const partial=departures(hub);
  assert.deepEqual(snapshot(other),t1);
  for(const [i,r] of partial.entries()){
    const before=original[i];
    if(before.dest.abroad)assert.deepEqual(r,before);
    else{
      assert.equal(r.real,false);
      assert.ok(!r.dest.abroad && hub.home.includes(r.dest));
      assert.equal(r.time,new Date((r.at+9*3600)*1000).toISOString().slice(11,16));
    }
  }
  const pilot=schedule(field,terminal,now*1000);
  assert.ok(!pilot.dest.abroad && !pilot.real);

  // The kiosk deduplicates the upcoming services and shows at most eight.
  // Check all weekday and weekend hour boundaries with the shipped table.
  for(let hour=0;hour<168;hour++)for(const offset of [-360,0]){
    const rows=upcoming(hub,now+hour*3600+offset,realFlight,14,280);
    const visible=rows.filter((r,i)=>rows.findIndex(o=>o.number===r.number && o.dest===r.dest)===i).slice(0,8);
    assert.ok(visible.some(r=>!r.dest.abroad && !r.real));
    assert.ok(visible.some(r=>r.dest.abroad && r.real));
  }

  useTimetable(domestic);
  assert.deepEqual(snapshot(hub),loaded);
  useAbroad(null);
  assert.ok(departures(hub).every(r=>r.real && !r.dest.abroad));
  useTimetable(null);
  assert.ok(departures(hub).every(r=>!r.real && !r.dest.abroad));
  useAbroad(international);
  assert.deepEqual(departures(hub),partial);
  useTimetable(domestic);
  assert.deepEqual(snapshot(hub),loaded);
}finally{
  followTimetable(previous);
  useTimetable(null);
  useAbroad(null);
}
console.log('[PASS] Incheon T2 keeps domestic service through individual timetable outages');
