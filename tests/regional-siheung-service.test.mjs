import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {calendar,withCalendar} from '../public/phone/transit/calendar.js';
import {createPlanner} from '../public/app-ext/regional-transit/planner.js';

const read=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const pack=read('public/data/regional-transit/kr-gyeonggi-south-siheung.json');
const source=read('data/bus/routes/gyeonggi-south/siheung.json');
const route=id=>pack.routes.findIndex(r=>r.id==='siheung-'+id);
const A=route('224000036'),B=route('224000037'),C=route('224000038');

test('Only published operating days provide an origin on the Siheung 11 corridor',()=>{
  for(const i of [A,B,C]){
    const r=pack.routes[i];
    const raw=source.routes.find(s=>'siheung-'+s.id===r.id);
    assert.deepEqual(r.service,{wd:raw.wd,sat:raw.sat,sun:raw.sun});
    assert.equal(pack.stops[r.stops[0]].name,raw.from);
  }
  for(const [date,weekend] of [['2026-12-18',false],['2026-12-19',true],['2026-12-20',true],
    ['2026-12-21',false],['2026-12-24',false],['2026-12-25',true]]){
    const planner=createPlanner(withCalendar(pack,calendar(date)));
    for(const [i,first,last] of [[A,330,1340],[B,630,970],[C,390,1320]]){
      const from=pack.routes[i].stops[0];
      const at=minute=>planner.board(from,minute).find(e=>e.route===i&&e.index===0);
      if((i===C)===weekend){
        assert.equal(at(0).depart,first);
        assert.equal(at(first).estimated,false);
        assert.equal(at(first+1).estimated,true);
        assert.equal(at(last).depart,last);
        assert.equal(at(last).estimated,false);
        assert.equal(at(last+1).ended,true);
      }else assert.equal(at(0).ended,true);
      assert.equal(at(1439).ended,true);
    }
  }
});

test('A Friday or pre-holiday transfer cannot board a zero-filled weekend row',()=>{
  const [from,to]=pack.routes[B].stops;
  for(const date of ['2026-12-18','2026-12-19','2026-12-24']){
    const planner=createPlanner(withCalendar(pack,calendar(date)));
    const trip=planner.plan(from,to,1438,{maxTransfers:0,transferArrival:1438});
    assert.equal(trip.status,'ok');
    const leg=trip.legs.find(l=>l.type==='bus');
    assert.equal(pack.routes[leg.route].id,'siheung-224000058');
    assert.ok(leg.depart>1440);
    assert.equal(leg.estimated,true);
  }
});
