import assert from 'node:assert/strict';
import{observation,observationState,inspectObservation,destinationChoice,observationBadge}from'../public/journey/rail-expedition-observation.js';
const storage=new Map(),db={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v))};
const route={id:'test-route',stops:Array.from({length:6},(_,i)=>({name:'역'+i}))};
for(let i=0;i<route.stops.length;i++){const q=observation(route,i);assert.equal(q.choices.length,3);assert.ok(q.destinations.every(n=>Number.isInteger(n)&&n>=0&&n<route.stops.length));const failed=inspectObservation(db,route,i,(q.answer+1)%3);assert.equal(failed.ok,false);assert.equal(failed.retry,true);assert.equal(inspectObservation(db,route,i,q.answer).ok,true);assert.equal(destinationChoice(db,route,i,q.destinations[0]),true);assert.equal(destinationChoice(db,route,i,route.stops.length+1),false);}
assert.deepEqual(observationState(db,route).found,route.stops.length);assert.ok(observationBadge(db,route)?.en);
const before=storage.get('kw.railExpedition.observe.v1.test-route');inspectObservation(db,route,0,0);assert.notEqual(storage.get('kw.railExpedition.observe.v1.test-route'),before);
console.log('[PASS] rail observation: wrong-answer retry, revisit, destination choices, persistence, badge variant');