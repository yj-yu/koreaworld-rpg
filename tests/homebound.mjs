import assert from 'node:assert/strict';
import {test} from 'node:test';
import {routes,departures,forecast,clock} from '../public/journey/regional-pass/homebound/routes.js';
import {change,result} from '../public/journey/regional-pass/homebound/family.js';
import {
  begin,choose,options,replay,record,best,remember
} from '../public/journey/regional-pass/homebound/trip.js';

function finish(route,start,slot=0) {
  let state = begin(route,start);
  while (state.phase!=='finish') state = choose(state,slot);
  return state;
}

test('a delay can reverse the road recommendation',()=>{
  for (const route of routes) {
    const early = forecast(route,0,240);
    const rush = forecast(route,0,450);
    assert.ok(early.express.minutes<early.local.minutes);
    assert.ok(rush.express.minutes>rush.local.minutes);
    assert.equal(early.express.delay,0);
    assert.ok(rush.local.bends>0);
  }
  assert.equal(clock(345),'05:45');
});

test('every route produces a replayable account of six legs and five stops',()=>{
  for (const route of routes) {
    for (const time of departures) {
      const state = finish(route,time);
      assert.equal(state.journal.length,11);
      assert.equal(state.rests,5);
      assert.deepEqual(replay(JSON.parse(JSON.stringify(record(state)))),state);
      assert.equal(choose(state,0),null);
      assert.deepEqual(options(state),[]);
      assert.ok(result(state).score<=100);
      assert.ok(result(state).score>result(finish(route,time,1)).score);
    }
  }
});

test('the one lunch can only be used once and does not rewind the fatigue clock',()=>{
  const first = choose(begin(routes[0],345),0);
  const lunch = choose(first,2);
  assert.equal(first.snacks,1);
  assert.equal(lunch.snacks,0);
  assert.equal(lunch.stretch,first.stretch);
  const second = choose(lunch,1);
  assert.equal(options(second).length,2);
  assert.equal(choose(second,2),null);
  assert.equal(choose(second,0).stretch,0);
  assert.equal(choose(second,1).stretch,second.stretch);
});

test('bounded mood and a weakest passenger matter more than speed',()=>{
  const mood = change({driver:99,child:4,gran:72},{driver:12,child:-18});
  assert.deepEqual(mood,{driver:100,child:0,gran:72});
  const route = routes[0];
  const quick = result({route,time:route.meet,mood});
  const late = result({route,time:route.meet+70,mood:{driver:60,child:60,gran:60}});
  assert.equal(quick.minimum,0);
  assert.equal(late.punctuality,0);
  assert.ok(late.score>quick.score);
});

test('history only retains finished trips and ignores bogus results',()=>{
  const route = routes[1];
  const state = finish(route,345);
  const original = remember(state,{});
  assert.equal(remember(state,original),original);
  assert.equal(remember(begin(route,345),original),original);
  assert.equal(remember(finish(route,345,1),original),original);
  const both = remember(finish(routes[0],240),original);
  assert.deepEqual(best(route,both),state);
  assert.equal(best(routes[0],original),null);
  const item = record(state);
  assert.equal(replay({...item,start:400}),null);
  assert.equal(replay({...item,path:[0,2,0,2]}),null);
  assert.equal(replay({...item,path:Array(13).fill(0)}),null);
  assert.equal(best(route,{[route.id]:{...item,path:[],score:100}}),null);
  assert.equal(best(route,{[route.id]:{...item,id:'busan'}}),null);
});
