import { regions } from '../public/app-ext/regional/district/rural-index.js';
import { provinces } from '../public/app-ext/regional/district/rural-view.js';
import { savedKey,setGameDay } from '../public/lib/game-day.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stopRegister,identifyRoutes } from '../scripts/journey/rural-stops.mjs';
import { validate,localities,journeys,destinations } from '../public/app-ext/regional/district/rural-service.js';
import { ruralGuide } from '../public/app-ext/regional/district/rural-guide.js';
const provinceAction = 'province'+provinces.indexOf('전남광주');
const districtAction = 'area'+regions.findIndex(([name])=>name==='전남광주 함평군');

test('Conflicting IDs, ambiguous platforms and distant homonyms',()=>{
  const register = (...rows)=>stopRegister(()=>'전남|함평군|나산면',()=>true,rows);
  const p = {id:'official',name:'모정마을',city:'전라남도 함평군',lat:35.1,lon:126.5};
  const row = [p.id,p.name,p.lat,p.lon], alias = ['local',...row.slice(1)];
  const find = register(p);
  assert.equal(find(row).id,p.id);
  assert.equal(find(alias).id,p.id);
  assert.equal(find([p.id,'모정마을입구',p.lat,p.lon]),undefined);
  assert.equal(find([p.id,p.name,p.lat+0.001,p.lon]),undefined);
  assert.throws(()=>register(p,p));
  assert.equal(register(p,{...p,id:'local',name:'동축마을'})(alias),undefined);
  const tie = register(p,{...p,id:'second',lat:p.lat+0.00001});
  assert.equal(tie(alias),undefined);
  assert.equal(tie(row).id,p.id);
  assert.equal(register(p,{...p,id:'far',lat:p.lat+0.01})(row),undefined);
  const routes = [{id:'a',stops:[0]}];
  assert.equal(identifyRoutes({stops:[row,row],routes},find).get('a')[0].ref,undefined);
  assert.throws(()=>identifyRoutes({stops:[],routes},find));
});

test('Bare legal labels cannot displace an existing hall or join distant platforms',()=>{
  const town = ()=>'경기|가평군|가평읍';
  const hall = {id:'a',name:'경반리회관',city:'경기도 가평군',lat:37.83,lon:127.49};
  const bare = {...hall,id:'b',name:'경반리',lat:37.84};
  const row = p=>[p.id,p.name,p.lat,p.lon];
  const find = stopRegister(town,()=>true,[bare,hall]);
  assert.equal(find(row(hall)).id,'a');
  assert.equal(find(row(bare)),undefined);
  assert.equal(stopRegister(town,()=>true,[bare])(row(bare)).id,'b');
  const far = {...bare,id:'c',lat:37.86};
  assert.equal(stopRegister(town,()=>true,[far,bare])(row(bare)),undefined);
});

const area = '전남광주 함평군', town = '나산면';
function sample() {
  return {
    v:1,area,towns:[[town,0,1]],names:[['모정마을',0,4]],
    targets:[['월야시장',1,2,2,area],['함평 터미널',3,4,0,area]],
    stops:[['모정마을',11,22],['월야정류장',33,44],['함평터미널',55,66]],
    lines:[['79',7,0],['57',1,2],['44',1,0],['58',2,0]],
    legs:[[0,1,0,0,1,1,7,1],[0,0,1,1,0,0,8,1],[1,0,2,2,0,0,6,1],[0,0,3,1,0,0,9,1]]
  };
}
test('Return requires the same destination, day and estimate policy',()=>{
  const state = {pack:sample(),town,day:1,pairs:true,strict:false,kind:null,index:0};
  assert.equal(localities(state).length,1);
  assert.deepEqual(journeys(state).map(v=>v.leg[2]),[0,1]);
  assert.deepEqual(localities({...state,strict:true}),[]);
  assert.deepEqual(journeys({...state,day:2,strict:true}).map(v=>v.leg[2]),[0,3]);
  assert.deepEqual(journeys({...state,day:4}),[]);
  assert.deepEqual(journeys({...state,kind:0}),[]);
  assert.equal(journeys({...state,kind:0,pairs:false}).length,1);
});

test('Reject invalid references, spans, direction bits and inferred stop order',()=>{
  for (const edit of [
    p=>p.lines[1][2]=1,p=>p.legs[0][3]=-1,p=>p.legs[0][1]=2,p=>p.legs[0][6]=221,
    p=>p.names[0][1]=1,p=>p.towns[0][2]=0,p=>p.targets[0][0]='<img>'
  ]) {
    const p=sample();
    edit(p);
    assert.throws(()=>validate(p,area,town));
  }
});

test('One township load, real Hampyeong return and stale response handling',async()=>{
  let previous,requests=0;
  const control=new AbortController();
  const read=url=>{requests++; return JSON.parse(readFileSync(url));};
  const run=async(action,load=read)=>{
    previous=await ruralGuide(action,{previous,signal:control.signal},load);
    return previous;
  };
  for (const a of ['open',provinceAction,districtAction]) await run(a);
  assert.equal(requests,0);
  await assert.rejects(run('town2000'));
  for (const a of ['town0','day1','pairs','kind2','name2']) await run(a);
  assert.match(previous.head,/모정마을 → 월야시장/);
  assert.equal(previous.rows[0][0],'모정마을');
  assert.match((await run('reverse')).head,/월야시장 → 모정마을/);
  assert.equal(previous.rows.at(-1)[0],'모정마을');
  await run('up');
  await run('strict');
  assert.doesNotMatch(previous.head,/모정마을/);
  await run('up');
  assert.equal(previous.rural.pack,null);
  assert.equal(requests,1);
  await assert.rejects(run('town0',url=>{control.abort();return read(url);}),{name:'AbortError'});
});

test('Game midnight, public holiday, Saturday and an explicit service override',async t=>{
  const saved = savedKey(), game = globalThis.__game;
  const signal = new AbortController().signal;
  const initial = async()=> (await ruralGuide('open',{signal})).rural.day;
  let now = Date.parse('2026-12-24T23:59:59+09:00');
  t.mock.method(Date,'now',()=>now);
  try {
    globalThis.__game = {};
    setGameDay(null,true);
    assert.equal(await initial(),1);
    now += 1000;
    assert.equal(await initial(),4);
    setGameDay('2026-12-26',true);
    assert.equal(await initial(),2);
    globalThis.__game.weekday = 0;
    assert.equal(await initial(),4);
    globalThis.__game = {online:{hour:0}};
    assert.equal(await initial(),4);
  } finally {
    if (game===undefined) delete globalThis.__game;
    else globalThis.__game = game;
    t.mock.restoreAll();
    setGameDay(saved,true);
  }
});

test('Choose a destination directly and preserve a selected route on two reversals',async()=>{
  let previous;
  const signal = new AbortController().signal;
  const run = async action=>{
    previous = await ruralGuide(action,{signal,previous},()=>sample());
    return previous;
  };
  for (const a of ['open',provinceAction,districtAction,'town0','day1','name0']) await run(a);
  const first = previous.head;
  await run('reverse');
  assert.equal((await run('reverse')).head,first);
  assert.match((await run('choose')).head,/함평 터미널/);
  await assert.rejects(run('target90'));
  await run('target1');
  assert.match(previous.head,/함평 터미널 → 모정마을/);
  await assert.rejects(run('reverse'));
  await run('choose');
  await run('any');
  assert.equal(previous.head,first);
});

test('Browsing destination pages and cancelling preserves the exact reverse ride',async()=>{
  const data = sample();
  data.lines[3][1] = 1;
  for (let i=2;i<7;i++) {
    data.targets.push(['Market '+i,i,4,2,area]);
    data.legs.push([i,1,0,0,1,1,7,1]);
  }
  data.names[0][2] = data.legs.length;
  const signal = new AbortController().signal;
  let previous;
  const run = async action=>{
    previous = await ruralGuide(action,{signal,previous},()=>data);
  };
  for (const action of ['open',provinceAction,districtAction,'town0','day1','name0','next','next']) await run(action);
  const selected = previous.head;
  assert.equal(previous.rural.at,2);
  for (const action of ['reverse','choose','next','up','reverse']) await run(action);
  assert.equal(previous.rural.at,2);
  assert.equal(previous.head,selected);
});

test('Rural picker preserves first usable ride order and isolates adjacent villages',()=>{
  // Two shared hubs, a one-way market, and a terminal served only on weekends.
  // An estimated outbound leg precedes the documented return from another hub.
  const pack = {
    towns:[['town',0,3]],
    names:[['A',0,1],['B',1,7],['C',8,1]],
    targets:[['market',0,0,0],['east',0,0,1],['west',0,0,1],['terminal',0,0,2]],
    lines:[['1',7,0],['2',1,2],['3',6,0]],
    legs:[
      [1,1,0],
      [1,0,0],[2,1,1],[0,0,0],[1,1,0],[2,0,0],[3,1,2],[2,1,0],
      [1,0,0],
    ],
  };
  const state = {pack,town:'town',index:1,day:1,strict:false,kind:null,pairs:false};
  assert.deepEqual(localities(state),[{id:1,both:true},{id:0,both:false},{id:2,both:false}]);
  assert.deepEqual(destinations(state),[{id:2,both:true},{id:1,both:true},{id:0,both:false}]);
  assert.deepEqual(destinations({...state,strict:true,pairs:true}),[{id:1,both:true},{id:2,both:true}]);
  for (const day of [1,2,4]) for (const kind of [null,0,1,2]) {
    for (const strict of [false,true]) for (const pairs of [false,true]) {
      const s = {...state,day,kind,strict,pairs};
      const rides = journeys(s);
      const ids = [...new Set(rides.map(r=>r.leg[0]))];
      const choices = destinations({...s,target:0});
      assert.deepEqual(choices.map(d=>d.id),ids);
        // A previously selected target can disappear on a different day
        // or when estimated trips or one-way services are excluded.
        for (let target=0;target<=pack.targets.length;target++) {
          assert.deepEqual(journeys({...s,target}),rides.filter(r=>r.leg[0]===target));
        }
        for (const {id,both} of choices) {
        const selected = rides.filter(r=>r.leg[0]===id);
        assert.equal(both,new Set(selected.map(r=>r.out)).size===2);
      }
    }
  }
});
