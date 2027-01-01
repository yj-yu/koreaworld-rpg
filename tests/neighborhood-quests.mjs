import assert from 'node:assert/strict';
import {streetStories} from '../public/npc/street-stories.js';
import {neighborhoodQuests} from '../public/npc/neighborhood-quests.js';
import {createSharedMeals} from '../public/npc/shared-meal.js';

const notices = [], saves = new Map();
globalThis.localStorage = {
  getItem:key=>saves.get(key) ?? null,
  setItem:(key,value)=>saves.set(key,value)
};
const options = {cam:{position:{x:0,z:0}},toLL:()=>[35.102,129.032],ts:s=>notices.push(s)};
const people = [1,2,3,4].map(i=>({
  hs0:i, x:i%2, y:0,z:0,activity:'social_chat',
  npc:{uuid:'sim:test:'+i,age:28,marital_status:'미혼',sim:{agent:i,pop:'test'}}
}));
const [a,b,c,d] = people;
let stories = streetStories(options);
const talk = (day,left=a,right=b) => {
  const scene = stories.prepare(left,right,day,'nb',true);
  assert.ok(scene);
  scene.complete();
  return scene;
};
const meals = createSharedMeals();
function eat(day) {
  const scene = talk(day);
  assert.equal(scene.action,'meal');
  assert.ok(meals.start(a,b,scene.mealDone));
  for (let i=0;i<56;i++) {
    for (const actor of [a,b]) actor.snack = actor.st.sharedMeal.bite(true);
    meals.tick(people,.25,()=>true);
  }
  assert.equal(meals.active,false);
}
talk(1);
assert.equal(notices.length,1);
talk(1,c,d);
assert.match(notices[1],/완료/);
talk(2).walked();
assert.equal(notices.length,2,'a walk cannot replace a meal');
eat(3);
assert.match(notices[2],/한 끼/);
stories.flush();
stories = streetStories(options);
talk(4).walked();
assert.match(notices[3],/도장/);
eat(5);
assert.match(talk(6).lines[0],/사귀어/);
eat(7);
talk(8);
eat(9);
stories.flush();
stories = streetStories(options);
assert.match(talk(13).lines[0],/결혼/);
assert.equal(notices.length,4,'a district awards a stamp only once');
stories.flush();
const saved = JSON.parse([...saves.values()][0]);
assert.equal(saved.quests[0][1].stage,4);
const q = neighborhoodQuests(), town={id:'town',name:'Town'};
q.load([[town.id,{stage:42,day:1}]]);
assert.equal(q.stage(town.id),0);
q.advance(town,1,'a','b','lead');
q.advance(town,1,'a','d','lead');
assert.equal(q.stage(town.id),1);
q.advance(town,2,'c','d','lead');
assert.equal(q.stage(town.id),1);
q.advance(town,2,'a','b','talk');
assert.equal(q.stage(town.id),2);
assert.equal(q.advance(town,1,'a','b','meal'),undefined);
console.log('Shared meals, courtship, marriage and district stamps survive reloads');