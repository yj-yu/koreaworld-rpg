import assert from 'node:assert/strict';
import { profile,installDetail } from './detail.mjs';
import { mindChannel } from './mind-channel.mjs';
import { neighbours,mindBudget } from './street-brain.mjs';
import { sense,showMinds } from './mind-scene.mjs';

const mini=profile('mini'),config=mindBudget(mini);
assert.equal(mindChannel(profile('shared')),undefined);
assert.throws(()=>mindChannel(profile('shared'),null,'local'));
assert.throws(()=>mindBudget(mini,'http://example.com/ model'));
const city=neighbours(config,()=>{throw Error('Unexpected request');});
const sample={time:23,weather:'rain',people:[
  {id:'a',activity:'transit',waiting:false},{id:'b',activity:'work',waiting:true}],
  encounters:[]};
const first=await city.sample(sample);
assert.equal(first[0].cue,'rain');
assert.equal(first[1].cue,'wait');
const repeated=await city.sample(sample);
assert.deepEqual(first,repeated);
assert.equal(city.stats().updates,2);
const whole={...sample,time:23.5,weather:'other',encounters:[{stamp:'first',a:'a',b:'b',kind:'nb'}]};
const found=await city.sample(whole);
assert.equal(found[0].cue,'nb');
assert.equal(city.stats().meetings,2);
assert.deepEqual(await city.sample(whole),found);
const midnight=await city.sample({...whole,time:.25});
assert.equal(midnight[0].cue,'nb');
assert.equal(city.stats().meetings,2);
assert.equal((await city.sample({...whole,time:2}))[0].cue,'transit');
for(let i=0;i<8;i++){
  const rows=await city.sample({...whole,time:2+i/6,encounters:[{stamp:'later'+i,a:'a',b:'b',kind:'cow_walk'}]});
  assert.equal(rows[0].cue,'cow');
  if (i===7) assert.ok(rows[0].reflections>=1);
}
for(let i=0;i<140;i++) {
  const people=Array.from({length:config.count*4},(_,k)=>({id:'visitor-'+(i*80+k),activity:'out'}));
  assert.equal((await city.sample({...sample,people})).length,config.count);
}
const stats=city.stats();
assert.ok(stats.hot<=config.hot && stats.cold<=config.cold && stats.tracked<=config.hot+config.cold);
assert.ok(stats.demotions>0 && stats.maxInflight<=4);
const payloads=[];
const remote=neighbours(mindBudget(mini,'test-local'),async (url,opt)=>{
  assert.equal(url,'http://127.0.0.1:8000/v1/chat/completions');
  assert.equal(opt.redirect,'error');
  payloads.push(opt.body);
  return {ok:true,json:async()=>({choices:[{message:{content:'{"thought":"일과를 다시 짚어 봐야겠어"}'}}]})};
});
const people=Array.from({length:10},(_,n)=>({id:'identity-'+n,activity:'work',name:'Private Person',message:'Private message'}));
const local=await remote.sample({...whole,people});
assert.equal(payloads.length,2);
assert.ok(payloads.every(t=>!t.includes('Private') && !t.includes('identity-')));
assert.equal(local[0].thought,'일과를 다시 짚어 봐야겠어');
const failed=neighbours(mindBudget(mini,'missing'),()=>Promise.reject(new Error('not running')));
assert.ok((await failed.sample({...whole,people}))[0].thought);
assert.equal(failed.stats().failures,2);
console.log('[PASS] First meetings, memory, midnight, reflection, bounds, local budget and offline fallback');

installDetail({budget:mini});
const actor={x:10,y:1,z:22,npc:{uuid:'test',age:32,displayName:'Sensitive',occupation:'Private'},activity:'commute_transit'};
const saved={x:0,y:1,z:0};
const map=new Map([['other',{thought:'retained'}]]);
globalThis.__seoulsim={day:2,minds:map,so:{log:[['now',0,'test','Name','other','Another','fam','Area',0,0]]}};
globalThis.__game={hour:10,st:{pos:saved},npc:{active:[actor],crowd:[actor,{...actor,npc:{uuid:'me'}}],life:{n:{uuid:'me'}}}};
const ch=mindChannel(mini);
try {
  const scene=sense(5);
  assert.deepEqual(scene.people,[{id:'test',activity:'transit',waiting:false}]);
  assert.equal(scene.time,58);
  assert.doesNotMatch(JSON.stringify(scene),/Sensitive|Name|Private|Another/);
  assert.equal(showMinds([]),0);
  assert.equal(map.get('other').thought,'retained');
  ch.advance(0);ch.advance(5);ch.advance(3000);
  await ch.settled();
  assert.equal(ch.stats.thoughts,1);
  assert.equal(ch.failed,false);
  assert.equal(map.get('test').cue,'fam');
  assert.ok(globalThis.__koopDetail.recall('test','무슨 생각 해요?',false)?.includes('가족'));
  assert.ok(globalThis.__koopDetail.recall('test','What is on your mind?',true)?.includes('family'));
  assert.equal(globalThis.__koopDetail.recall('test','내일 언제 만날까',false),undefined);
  assert.equal(globalThis.__koopDetail.recall('test','무슨 생각 해요? 돈 주세요',false),undefined);
  assert.equal(globalThis.__koopDetail.recall('other','무슨 생각 해요?',false),undefined);
  globalThis.__game.npc.life.n.uuid='test';
  assert.equal(showMinds([{id:'test',thought:'stale'}]),0);
  assert.equal(map.has('test'),false);
  globalThis.__game.npc.crowd=[];
  ch.advance(3001);
  await ch.settled();
  assert.equal(map.has('test'),false);
  assert.equal(globalThis.__koopDetail.minds.size,0);
} finally {
  await ch.close();
  delete globalThis.__game;delete globalThis.__koopDetail;delete globalThis.__seoulsim;
}
console.log('[PASS] Active bodies, privacy, off-thread delivery, dialogue and actor switching');
