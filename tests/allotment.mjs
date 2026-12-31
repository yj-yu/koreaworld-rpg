import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calendar, routes, crops, weather } from '../public/uses/allotment/seasons.js';
import { start, advance, preview, report, replay, available } from '../public/uses/allotment/harvest.js';
import { movesOf, notebook, readBook, writeBook } from '../public/uses/allotment/book.js';
import { closest, create } from '../public/uses/allotment/index.js';
import { interruptVisitors } from '../public/lib/visitor.js';

// Winning sequences found by looking ahead. These are witnesses, not the
// rules for evaluating a plan. A different sequence may keep more resources.
const plans = {
  first:'wait/wait water/water wait/wait wait/wait',
  roots:'empty/empty empty/empty wait/wait water/water wait/screen',
  breeze:'wait/wait screen/wait water/water wait/wait screen/wait water/wait',
  kimchi:'catch/catch wait/wait catch/catch water/water wrap/wrap',
  cellar:'wait/wait wrap/wrap wrap/wrap wait/wait empty/empty wait/wait',
  shade:'wait/wait catch/catch water/water wait/screen wait/wait wait/screen',
  twoTables:'wait/wait wait/wait empty/empty wait/wait catch/catch wait/wait wait/wait wrap/wrap',
  seed:'wait/wait wrap/wrap wrap/wrap empty/empty water/wait wait/wait wait/screen wait/water catch/catch water/screen',
  market:'mulch/wait screen/wait water/water catch/catch screen/water wait/empty catch/catch wait/water wait/wait wrap/wrap',
  stream:'wait/wait wrap/wrap empty/empty wait/wait wait/wait wait/screen wait/wait wait/wait catch/catch wait/screen',
  festival:'wait/wait water/water screen/wait wait/wait catch/catch catch/catch water/water empty/empty catch/catch wrap/wrap',
  relay:'wait/wait empty/empty wait/wait wait/screen wait/wait catch/catch wait/water screen/wait water/water catch/catch wrap/wrap',
};
const wait = ['wait','wait'];
const en = JSON.parse(readFileSync('public/i18n/en.json'));
assert.equal(Object.keys(plans).length, routes.length);
assert.equal(new Set(routes.map(r => r.id)).size,routes.length);
for (const route of routes) {
  for (const label of [route.title,route.request,route.tip]) assert.ok(en[label],label);
  for (const z of [-100000, 0, 225000, 440000]) {
    const days = calendar(route,z);
    const moves = plans[route.id].split(' ').map(pair => pair.split('/'));
    assert.equal(days.length,moves.length);
    let state = start(route,z);
    for (const [turn,day] of days.entries()) {
      assert.ok(day.day > (days[turn-1]?.day ?? 0));
      assert.ok(en[weather[day.event].name]);
      for (const name of day.crops) assert.ok(en[crops[name].name]);
      assert.equal(state.turn,turn);
      assert.equal(report(state).done,false);
      const old = JSON.stringify(state);
      const forecast = preview(state,moves[turn]);
      const next = advance(state,moves[turn]);
      assert.equal(JSON.stringify(state),old);
      assert.ok(next,route.id);
      assert.equal(next.kit,forecast.kit);
      assert.equal(next.water,forecast.water);
      assert.ok(next.water >= 0 && next.water <= 6);
      for (const bed of next.beds) {
        assert.ok(bed.moisture >= 0 && bed.moisture <= 4);
        assert.equal(new Set(bed.gear).size,bed.gear.length);
      }
      assert.equal(next.produce.length,state.produce.length + (day.harvest ? 2 : 0));
      assert.deepEqual(replay(route,z,movesOf(next).slice(0,-1)),state);
      const save = writeBook({},next,z);
      const restored = readBook(JSON.parse(JSON.stringify(save)));
      if (turn < days.length - 1) assert.deepEqual(restored.current.game,next);
      else assert.equal(restored.current,null);
      state = next;
    }
    const summary = report(state);
    assert.ok(summary.won, route.id);
    assert.equal(summary.total,route.seasons.length * 12);
    assert.equal(advance(state,wait),null);
    assert.equal(replay(route,z,[...moves,wait]),null);
    assert.equal(report(replay(route,z,moves.map(() => wait))).won,false,route.id);
  }
}
assert.notDeepEqual(calendar(routes[0],0),calendar(routes[0],400000));

const first = start(routes[0],0);
assert.equal(advance(first,['drain','mulch']),null);
assert.equal(advance(first,['bogus','water']),null);
assert.equal(advance(first,['wait']),null);
assert.equal(advance(first,['catch','wait']),null);
assert.equal(advance(first,new Array(2)),null);
const low = { ...first,water:1 };
assert.ok(preview(low,['water','water']).error);
assert.equal(advance(low,['water','water']),null);
const drain = advance(first,['drain','wait']);
assert.equal(drain.kit,0);
assert.ok(!available(drain.beds[0],'potato','dry').includes('drain'));
assert.equal(advance(drain,['drain','wait']),null);
const rain = start(routes[1],0);
const channel = advance(advance(rain,['drain','wait']),wait);
assert.equal(channel.beds[0].moisture,3);
assert.equal(channel.beds[0].remaining,6);
assert.equal(channel.beds[1].remaining,5);
const storm = advance(advance(rain,wait),wait);
assert.equal(storm.beds[0].remaining,4);
assert.equal(storm.water,6);
const bug = advance(start(routes[3],0),['cover','wait']);
assert.equal(bug.beds[0].remaining,6);
assert.equal(bug.beds[1].remaining,4);
const double = start(routes[6],0);
const rotation = replay(double.route,0,[['drain','wait'],wait,wait,wait]);
assert.equal(rotation.produce[1].count,4);
assert.equal(rotation.beds[1].remaining,6);
assert.deepEqual(rotation.beds[0].gear,['drain']);

const corrupt = { version:1,run:{ id:'first',moves:[['water','__proto__']],z:1 },best:{ first:9900, roots:11.1 } };
assert.deepEqual(readBook(corrupt),{ best:{}, current:null });
for (const run of [null,{}, { id:'first', moves:[], z:NaN }, { id:'__proto__', moves:[],z:1 }]) {
  assert.equal(readBook({version:1,run}).current,null);
}
let saves = 0;
globalThis.__god = { s:{},sv:() => saves++ };
const a = notebook(), b = notebook();
assert.ok(a.record(first,0));
assert.equal(b.record(drain,0),false);
const kept = globalThis.__god.s;
globalThis.__god.s = {};
assert.equal(a.record(drain,0),false);
assert.deepEqual(globalThis.__god.s,{});
assert.equal(saves,1);
assert.equal(kept.visit.uses.allotment.run.moves.length,0);
delete globalThis.__god;

const site = { x:5,z:2,yaw:Math.PI/2,long:16,wide:4 };
assert.ok(Math.abs(closest(site,5,11).distance - 1) < 1e-8);
assert.ok(Math.abs(closest(site,9,2).distance - 2) < 1e-8);
const game = { st:{pos:{x:5,z:2}} };
const kit = { G:() => game,onFoot:() => true,hud:{open:false} };
let count = 0;
const show = ({signal}) => {
  count++;
  signal.addEventListener('abort',()=>count--);
  return new EventTarget();
};
const ask = area => {
  let offer;
  area.near(game.st.pos.x,game.st.pos.z,[site],(x,z,r,icon,label,run)=>offer=run);
  return offer;
};
const area = create(kit,async()=>({ openGarden:show }));
game.st.pos.x = 20;
assert.equal(ask(area),undefined);
game.st.pos.x = 5;
for (let i=0;i<3;i++) {
  const run = ask(area);
  await Promise.all([run(),run()]);
  assert.equal(count,1);
  assert.equal(ask(area),undefined);
  interruptVisitors(game.st);
  assert.ok(ask(area));
  assert.equal(count,0);
}
await ask(area)();
area.dispose();
assert.equal(count,0);
let resolve;
const late = create(kit,()=>new Promise(r=>resolve=r));
const pending = ask(late)();
late.dispose();
resolve({openGarden:show});
await pending;
assert.equal(count,0);
console.log('Allotment: all twelve requests, both climates, replay, rotation, player changes and late arrival');
