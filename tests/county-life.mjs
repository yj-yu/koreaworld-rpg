import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import { createCountyLife } from '../public/npc/county-life.js';
import { createCountyLog, MAX_DISTRICTS } from '../public/npc/county-life-log.js';
import { neighborhoodQuests } from '../public/npc/neighborhood-quests.js';
import { streetStories } from '../public/npc/street-stories.js';
import { createSharedMeals } from '../public/npc/shared-meal.js';

const KEY = 'koreaworld.county-life.v1';
const town = {id:'district:전남 여수시', name:'전남 여수시'};
const other = {id:'district:강원 평창군', name:'강원 평창군'};
function storage() {
  const m = new Map();
  return { getItem:k=>m.get(k) ?? null, setItem:(k,v)=>m.set(k,String(v)), removeItem:k=>m.delete(k) };
}
function stamps(...towns) {
  const q = neighborhoodQuests();
  q.load(towns.map(t=>[t.id,{stage:4,day:1}]));
  return q;
}
const itinerary = [
  ['lead','a','b'], ['talk','c','d'], ['meal','a','b'], ['meal','c','d'],
  ['walk','a','b'], ['walk','c','d'], ['talk','a','b'],
];
function advance(q, t, index, day = index + 2) {
  const [event,a,b] = itinerary[index];
  q.advance(t,day,a,b,event);
}

test('real journal requires the original stamp, actual event types, different days and distinct pairs', () => {
  const store = storage(), labels=[], notices=[];
  const life=createCountyLife({storage:store, toast:s=>notices.push(s), onLabel:s=>labels.push(s)});
  const q=neighborhoodQuests();
  life.start();
  assert.equal(store.getItem(KEY),null,'starting does not invent a county or write any result');
  for (let i=0;i<7;i++) advance(q,town,i);
  assert.equal(life.stage(town.id),0,'unstamped district cannot earn a revisit');
  const ready=stamps(town,other);
  ready.advance({id:'busan',name:'부산'},2,'a','b','lead');
  assert.equal(store.getItem(KEY),null,'a core-centre fallback is not a district');
  advance(ready,town,0);
  assert.equal(life.stage(town.id),1);
  const first=store.getItem(KEY);
  ready.advance(town,2,'c','d','talk');
  ready.advance(town,3,'b','a','talk');
  ready.advance(town,3,'c','d','meal');
  ready.advance(town,1,'c','d','talk');
  assert.equal(store.getItem(KEY),first,'same day, reversed pair, wrong action and old day do not advance');
  advance(ready,town,1);
  advance(ready,other,0,3);
  assert.equal(life.stage(other.id),1);
  for (let i=2;i<7;i++) {
    advance(ready,town,i);
    assert.equal(life.stage(town.id),i+1);
  }
  assert.equal(life.current().completed,1);
  const done=store.getItem(KEY);
  assert.equal(JSON.parse(done).districts.find(([id])=>id===town.id)[1].pair,undefined);
  for (let i=0;i<7;i++) advance(ready,town,i,15+i);
  assert.equal(store.getItem(KEY),done,'no second stamp or save');
  assert.equal(notices.filter(s=>s.includes('도장을 받았어요')).length,1);
  life.stop();
  advance(ready,other,1,20);
  assert.equal(store.getItem(KEY),done,'paused journal cannot receive a delayed observation');
  assert.deepEqual(labels,['시군 생활 시작','시군 생활 기록 중지','시군 생활 시작']);
  life.end();
});

test('resume across controller/body replacement without accepting an old callback', () => {
  const store=storage(), q=stamps(town);
  const old=createCountyLife({storage:store});
  old.start();
  advance(q,town,0);
  const next=createCountyLife({storage:store});
  assert.equal(next.restore(),true);
  assert.equal(next.current(),null,'reload does not silently start observing');
  assert.equal(next.stage(town.id),1);
  next.start();
  assert.equal(old.current(),null,'the newly opened controller revokes the old one');
  old.end(); // an old end must not remove the new listener
  advance(q,town,1);
  assert.equal(next.stage(town.id),2);
  next.end();
  advance(q,town,2);
  assert.equal(next.stage(town.id),2);
  const restored=createCountyLife({storage:store});
  restored.start();
  advance(q,town,2);
  assert.equal(restored.stage(town.id),3);
  restored.end();
});

test('a competing tab, failed write, unsupported version or invalid record never loses progress', () => {
  const store=storage(), q=stamps(town);
  const life=createCountyLife({storage:store});
  life.start();
  advance(q,town,0);
  const old=store.getItem(KEY);
  const concurrent=JSON.stringify({...JSON.parse(old), futureField:'retained'});
  store.setItem(KEY,concurrent);
  advance(q,town,1);
  assert.equal(life.current(),null);
  assert.equal(life.stage(town.id),1);
  assert.equal(store.getItem(KEY),concurrent);
  life.start();
  advance(q,town,1);
  assert.equal(JSON.parse(store.getItem(KEY)).futureField,'retained');
  const durable=store.getItem(KEY);
  const realWrite=store.setItem;
  store.setItem=()=>{throw Error('quota')};
  advance(q,town,2);
  assert.equal(life.stage(town.id),2);
  assert.equal(store.getItem(KEY),durable);
  store.setItem=realWrite;
  for (const invalid of ['{', '{"version":100}', '{"version":2,"districts":[["district:전남 여수시",{"stage":6,"day":"oops"}]]}']) {
    store.setItem(KEY,invalid);
    assert.equal(life.start(),false);
    advance(q,town,2);
    assert.equal(store.getItem(KEY),invalid);
  }
  life.end();
});

test('legacy pseudo-quest values are retained but not converted into observed stamps', () => {
  const store=storage(), q=stamps(town);
  const v1={version:1,county:'여수시',stage:'idle',reward:25,chain:1,adult:false,extra:'old field'};
  store.setItem(KEY,JSON.stringify(v1));
  const life=createCountyLife({storage:store});
  assert.equal(life.restore(),true);
  assert.equal(life.stage(town.id),0);
  life.start();
  advance(q,town,0);
  const v2=JSON.parse(store.getItem(KEY));
  assert.equal(v2.version,2);
  assert.deepEqual(v2.legacy,v1);
  assert.equal(v2.districts[0][1].stage,1);
  life.end();
});

test('independent records for all official administrative units and bounded loaded data', () => {
  const {units}=JSON.parse(fs.readFileSync('public/data/gov/korea-gov.json','utf8'));
  const regions=units.map(u=>{
    const prov=u.short==='전남광주' ? (u.type==='구'?'광주':'전남') : u.short;
    return {id:'district:'+prov+' '+u.name,name:prov+' '+u.name};
  });
  const log=createCountyLog();
  for(const t of regions) {
    for(let i=0;i<7;i++) {
      const [event,a,b]=itinerary[i];
      assert.ok(log.apply(log.plan(t,i+2,a,b,event)),t.name);
    }
  }
  assert.equal(regions.length,228);
  assert.equal(log.completed(),228);
  const data=log.snapshot();
  assert.equal(new Set(data.districts.map(([id])=>id)).size,228);
  assert.ok(JSON.stringify(data).length<30000);
  assert.equal(createCountyLog(data).completed(),228);
  for(let i=228;i<MAX_DISTRICTS;i++) {
    const t={id:'district:fixture '+i,name:'fixture '+i};
    assert.ok(log.apply(log.plan(t,1,'a','b','talk')));
  }
  assert.equal(log.plan({id:'district:fixture full',name:'full'},1,'a','b','talk'),null);
  assert.throws(()=>createCountyLog({...data,districts:[...data.districts,data.districts[0]]}));
});

test('existing street story and shared meal callbacks deliver evidence only after actual completion', () => {
  const store=storage();
  globalThis.localStorage=store;
  const life=createCountyLife({storage:store});
  const notices=[];
  const o={cam:{position:{x:0,z:0}},toLL:()=>[34.76,127.66],ts:s=>notices.push(s)};
  const P={idx:new Map([['0,0',0]]),region:{places:[{prov:'전남',name:'여수시'}],unitOf:[0]}};
  const people=[1,2,3,4,5,6].map(i=>({hs0:i,x:i%2,y:0,z:0,activity:'social_chat',
    npc:{uuid:'sim:fixture:'+i,age:28,marital_status:'미혼',sim:{agent:i,pop:'fixture'}}}));
  const [a,b,c,d,e,f]=people;
  let stories=streetStories(o,()=>P);
  const talk=(day,x=a,y=b)=>{
    const scene=stories.prepare(x,y,day,'nb',true);
    assert.ok(scene);
    scene.complete();
    return scene;
  };
  const meals=createSharedMeals();
  function eat(day,x=a,y=b,interrupt=false) {
    const scene=talk(day,x,y);
    assert.equal(scene.action,'meal');
    assert.ok(meals.start(x,y,scene.mealDone));
    for(let i=0;i<(interrupt?8:56);i++) {
      for(const actor of [x,y]) actor.snack=actor.st.sharedMeal.bite(true);
      meals.tick(people,.25,()=>true);
    }
    if(interrupt) meals.clear();
    assert.equal(meals.active,false);
  }
  // Establish the actual base stamp with the original story operations.
  talk(1); talk(1,c,d); talk(2).walked(); eat(3); talk(4).walked();
  assert.ok(notices.some(s=>s.includes('도장')));
  stories.flush();
  life.start();
  // An unfinished conversation and an out-of-range completion do not count.
  const first=stories.prepare(c,d,5,'nb',true);
  assert.ok(first);
  assert.equal(life.stage(town.id),0);
  o.cam.position.x=20;
  first.complete();
  assert.equal(life.stage(town.id),0);
  o.cam.position.x=0;
  talk(6,e,f);
  assert.equal(life.stage(town.id),1);
  talk(7,a,b);
  assert.equal(life.stage(town.id),2);
  talk(8,c,d); // establish or resume a friendship
  // C,D's action can be a meal on this day; only completion of a real meal
  // matters. Use A,B, which last met on day 7, on the following days.
  let attempt=9;
  let found=false;
  for(;attempt<18;attempt++){
    const scene=talk(attempt,a,b);
    if(scene.action!=='meal') continue;
    assert.ok(meals.start(a,b,scene.mealDone));
    for(let i=0;i<8;i++){for(const actor of [a,b]) actor.snack=actor.st.sharedMeal.bite(true);meals.tick(people,.25,()=>true);}
    meals.clear();
    assert.equal(life.stage(town.id),2,'interrupted meal must not advance');
    found=true; break;
  }
  assert.ok(found,'fixture finds an offered meal');
  found=false;
  for(attempt++;attempt<30;attempt++){
    const scene=talk(attempt,a,b);
    if(scene.action!=='meal') continue;
    assert.ok(meals.start(a,b,scene.mealDone));
    for(let i=0;i<56;i++){for(const actor of [a,b]) actor.snack=actor.st.sharedMeal.bite(true);meals.tick(people,.25,()=>true);}
    assert.equal(meals.active,false);
    assert.equal(life.stage(town.id),3,'the last completed bite feeds the journal');
    found=true; break;
  }
  assert.ok(found);
  stories.flush();
  life.end();
  const resumed=createCountyLife({storage:store});
  assert.equal(resumed.restore(),true);
  assert.equal(resumed.stage(town.id),3);
  resumed.end();
  delete globalThis.localStorage;
});
