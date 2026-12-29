import assert from 'node:assert/strict';
import { profile,installDetail,residentReply } from './detail.mjs';
import { mindChannel } from './mind-channel.mjs';
import { neighbours,mindBudget } from './street-brain.mjs';
import { sense,showMinds } from './mind-scene.mjs';
import { createNeedsReader,dailyNeeds,sleepPeriod } from '../../../public/npc/daily-life.js';
import { planAt } from '../../../public/npc/core.js';
import { storyRole } from '../../../public/npc/npc-story.js';
import { isMealActivity } from '../../../public/npc/work-day.js';
import { schedulePace,streetPace } from '../../../public/npc/pace.js';
import { stepGait } from '../../../public/npc/gait.js';
import { worldFrame } from './frame.mjs';
import { faceBlock } from './faces.mjs';

const mini=profile('mini'),config=mindBudget(mini);
// A scheduled lunch, a walk to the shop, a pause at the entrance and
// the first actual bite must not become four meals. Use the live selectors.
{
  const plan=[[0,7,'home_rest','home',0,0,'sleep'],[7,12,'work_focus','office'],
    [12,12.08,'lunch_local','restaurant'],[12.08,13,'commute_transit'],[13,24,'work_focus']];
  const person={uuid:'shift',age:37,plan};
  const a={x:0,y:0,z:0,npc:person,activity:'work_focus'};
  const game={hour:-1,clockH:()=>1,npc:{active:[a],simH:11.95},st:{pos:{x:0,y:0,z:0}}};
  let calls=0;
  const cal={planAt,sleepPeriod,storyRole,isMealActivity,cache:new WeakMap(),
    dailyNeeds(n,h) { calls++;return dailyNeeds(n,h); }};
  const read=()=>sense(1,cal,game,null);
  const worker=neighbours(config);
  const sample=async()=> (await worker.sample(read()))[0];
  const before=structuredClone(person);
  assert.equal(read().time,11.95);
  assert.equal(read().people[0].next,'meal','do not skip a short break to see the next journey');
  assert.equal(calls,1);
  const working=await sample();
  assert.match(residentReply(working,'다음 일정은 뭐예요?',false),/밥을 먹을 생각/);
  assert.match(residentReply(working,'다음 일정은 몇 시예요?',false),/오후 12시쯤/);
  assert.match(residentReply(working,'When is your next activity?',true),/12:00 pm/);
  assert.equal(residentReply(working,'When is your next shift?',true),undefined);
  assert.equal(residentReply(working,'몇 시에 우리 만나요?',false),undefined);
  assert.equal(residentReply(working,'방금 뭐하고 계셨어요?',false),undefined);
  game.npc.simH+=.001;
  assert.equal(read().people[0].activity,'work');
  assert.equal(calls,1,'ambient needs stay cached in the same game minute');
  game.npc.talkingTo=person.uuid;
  read();read();
  assert.equal(calls,3,'fresh needs for every request from a conversation');
  game.npc.talkingTo=null;
  const live={planAt,sleepPeriod,storyRole,isMealActivity,dailyNeeds:createNeedsReader()};
  const exact={...live,dailyNeeds};
  for (const hour of [11.96,11.961,11.999,12,12.003,12.01,13.01,23.998,.01,10.02]) {
    const g={...game,hour};
    assert.deepEqual(sense(1,live,g,null),sense(1,exact,g,null));
  }
  game.npc.simH=12.01;
  a.activity='lunch_local';
  let row=await sample();
  assert.match(residentReply(row,'지금 뭐 하세요?',false),/먹으러/);
  for (const q of ['어디 가시는 거예요?','어디 가세요?','어디 가는 길인지 궁금해요.','혹시 지금 어디로 가시는지 궁금해요'])
    assert.match(residentReply(row,q,false),/먹으러/);
  assert.match(residentReply(row,'이따 뭐 하실 생각인지 궁금한데요.',false),/이동/);
  assert.match(residentReply(row,'지금 뭐 하고 계신지 궁금해요.',false),/먹으러/);
  assert.match(residentReply(row,'다음 일정은 언제인가요?',false),/오후 12시 5분/);
  assert.equal(residentReply(row,'지금 뭐 하고 계신지 궁금해요. 저랑 같이 갈래요?',false),undefined);
  assert.match(residentReply(row,'Where are you headed?',true),/something to eat/);
  assert.equal(residentReply(row,'저랑 같이 어디 가요?',false),undefined);
  assert.match(residentReply(row,'뭐 하다 오셨어요?',false),/일하고/);
  assert.match(residentReply(row,'What were you doing earlier?',true),/working/);
  assert.match(residentReply(row,'What is next for you?',true),/head out/);
  assert.equal(residentReply(row,'지금 뭐 하세요? 돈 주세요.',false),undefined);
  a._np={meal:{turn:3,shop:{name:'private',receipt:42893}}};
  assert.match((await sample()).current[1],/way to stop/);
  a._np.meal.arrived=true;a.vi=4;a.wt=5;
  row=await sample();
  assert.match(row.current[0],/가게 앞/);
  assert.equal(row.cue,'door');
  assert.match(row.previous[1],/towards a shop/);
  assert.equal(residentReply(row,'어디 가세요?',false),undefined);
  a.wt=0;delete a._np;
  a.snackAt=12;
  assert.match((await sample()).previous[0],/멈췄/);
  a.snack=.3;
  assert.match((await sample()).current[1],/having a snack/);
  a.snack=0;a.st={rest:true};a.sit=true;
  row=await sample();
  assert.match(row.previous[0],/간식/);
  assert.match(row.current[0],/앉아서/);
  assert.equal(row.cue,'bench');
  assert.match(row.en,/sit down/);
  assert.doesNotMatch(JSON.stringify(row.facts),/private|42893|restaurant|office|12\.08/);
  assert.deepEqual(person,before);
  game.npc.simH=13.7;
  delete a.st;a.sit=false;a.activity='work_focus';
  assert.equal((await sample()).previous,undefined,'a long unobserved gap cannot confirm a transition');
  game.npc.simH=23.92;
  assert.equal(read().people[0].next,undefined,'do not read tomorrow from today');
  assert.equal(residentReply(await sample(),'다음 일정은 몇 시예요?',false),undefined);
  game.npc.simH=.03;
  a.activity='home_rest';
  assert.equal(read().sleeping,1);
  console.log('[PASS] Observed stops, no invented meal, short shifts, clock precedence and need cache');
}
// Running is visible. Only the actual schedule controller knows whether
// the runner is trying to get somewhere on time.
for (const hz of [30,60,120]) {
  const commute=[8,9,'commute_transit','work'], plan=[commute,[9,15,'work_focus','work']];
  const a={npc:{uuid:'late',age:28,plan},activity:commute[2],_gk:commute[0]+commute[2],
    spd:1.32,hs0:10,p:.1,hs:1,arch:'kr-casual-m',x:0,y:0,z:0};
  const g={hour:8.95,npc:{active:[a]},st:{pos:{x:12,y:0,z:12}}};
  const view=()=>sense(1,{planAt},g,null), worker=neighbours(config);
  schedulePace(a,commute,g.hour,98);
  const move=()=>{for(let i=0;i<3*hz;i++) {
    const v=streetPace(a,1/hz,false,false,1,0);
    stepGait(a,v/hz,1/hz,true);
  }};
  assert.notEqual(view().people[0].doing,'hurry');
  move();
  const frozen=structuredClone(a);
  const [rush]=await worker.sample(view());
  assert.equal(rush.cue,'hurry');
  assert.match(residentReply(rush,'왜 그렇게 서두르세요?',false),/시간에 맞춰/);
  assert.match(residentReply(rush,'Why are you in a hurry?',true),/on time/);
  assert.deepEqual(a,frozen);
  for (const change of [{_rush:false},{re:{}},{_gk:'9work_focus'},{_jog:true},{xg:{}},
    {_at:1},{_clear:0},{_crossWalk:true},{_rd:5},{cmp:{}},{_cp:{}},{gaitMode:0}]) {
    g.npc.active[0]={...a,...change};
    assert.notEqual(view().people[0].doing,'hurry',JSON.stringify(change));
  }
  g.npc.active[0]=a;
  g.hour=8.98;
  schedulePace(a,commute,g.hour,50);
  move();
  const [walk]=await worker.sample(view());
  assert.equal(walk.facts.doing,'walking');
  assert.equal(residentReply(walk,'왜 서둘러요?',false),undefined);
  assert.match(residentReply(walk,'아까 왜 서두르셨어요?',false),/서둘렀어요/);
}
// A long shift is still one plan. Only the person being asked can look
// beyond the ambient window. No extra destinations go to the worker.
{
  const plan=[[0,12,'home_rest','home'],[12,15,'work_focus','office'],
    [15,18.25,'work_focus','office'],[18.25,18.75,'commute_transit','home'],
    [18.75,24,'home_rest','home']];
  const a={npc:{uuid:'a',age:31,plan},activity:'work_focus',x:0,y:0,z:1};
  const peer={...a,npc:{...a.npc,uuid:'b'}};
  const g={hour:14.5,npc:{active:[peer,a],talkingTo:'a'},st:{pos:{x:0,y:0,z:0}}};
  const read=()=>sense(2,{planAt,storyRole,isMealActivity},g,null);
  const city=neighbours(config), ask=async()=> (await city.sample(read()))[0];
  const snapshot=structuredClone(plan);
  let row=await ask();
  assert.equal(row.id,'a');
  assert.equal(row.facts.next,'homeward');
  assert.equal(row.facts.nextMinute,1095);
  assert.equal(row.facts.nextIn,225);
  assert.equal(read().people[1].next,undefined);
  assert.doesNotMatch(JSON.stringify(read()),/office|work_focus|commute_transit/);
  assert.match(residentReply(row,'다음 일정은 몇 시예요?',false),/집에 가려고요.*오후 6시 15분/);
  assert.match(residentReply(row,'다음 일정까지 얼마나 남았어요?',false),/3시간 45분/);
  assert.match(residentReply(row,'다음 일정까지 몇 분 남았어요?',false),/225분/);
  assert.match(residentReply(row,'How long until your next activity?',true),/3 hours and 45 minutes/);
  assert.deepEqual(plan,snapshot);
  g.hour=15.25;
  assert.equal(read().people[1].next,undefined,'no distant plan on a bystander');
  assert.match(residentReply(await ask(),'다음 일정까지 얼마나 남았어요?',false),/3시간 정도/);
  g.hour=17;
  assert.equal(read().people[1].next,'leave');
  g.hour=18.1;
  assert.equal(read().people[0].cue,'leave');
  g.hour=19;
  row=await ask();
  assert.equal(row.facts.next,undefined);
  assert.match(residentReply(row,'다음 일정은 뭐예요?',false),/오늘.*없어요/);
  assert.match(residentReply(row,'When is your next activity?',true),/scheduled today/);
  assert.equal(residentReply(row,'When is your next shift?',true),undefined);
  g.npc.talkingTo='b';
  assert.equal((await city.sample(read()))[1].facts.dayEnd,undefined);
  g.npc.talkingTo='a';
  g.hour=15.25;
  // A night shift, an actual change of direction, and a short errand.
  const set=r=>{a.npc.plan=r;return read().people[0];};
  const home=[0,19,'home_rest','home'];
  assert.equal(set([home,[19,21,'home_rest','home'],[21,24,'home_rest','home']]).dayEnd,true);
  assert.match(residentReply(await ask(),'다음 일정은 뭐예요?',false),/오늘.*없어요/);
  assert.equal(set([home,[19,24,'home_rest','home',0,0,'different']]).dayEnd,undefined);
  assert.equal(set([home,[19,21,'home_rest','home'],[21.1,24,'home_rest','home']]).dayEnd,undefined);
  assert.equal(set([home,[19,20,'commute_transit','work']]).next,'toWork');
  assert.equal(set([[0,19,'commute_transit','visit7'],[19,20,'commute_transit','home']]).next,'homeward');
  assert.equal(set([home,[19,19.05,'errand_shop','shop'],[19.05,20,'commute_transit','work']]).next,'errand');
  for (const next of [[19,20,'unknown'],[18,20,'work_focus'],[19.1,20,'work_focus'],[19,25,'work_focus']]) {
    assert.equal(set([home,next]).next,undefined);
    assert.equal((await ask()).facts.dayEnd,undefined);
  }
  assert.equal(set([home]).dayEnd,undefined,'a partial plan cannot rule out later plans');
  console.log('[PASS] Direct same-day questions, short stops, sparse plans and unchanged ambient horizon');
}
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
{
  const street=neighbours(config,()=>{throw Error('Unexpected request');});
  const [solo]=await street.sample({...whole,people:whole.people.slice(1,2)});
  assert.equal(street.stats().meetings,1);
  const pair=await street.sample({...whole,encounters:[{stamp:'first',a:'b',b:'a',kind:'nb'}]});
  assert.equal(street.stats().meetings,2,'the second person enters the sample later');
  assert.equal(pair[1].meetingSerial,solo.meetingSerial);
  assert.ok(pair[0].meetingSerial>solo.meetingSerial);
  assert.deepEqual(await street.sample(whole),pair);
  assert.equal(street.stats().meetings,2,'no duplicate contact after swapping the order again');
}
const found=await city.sample(whole);
for (const place of ['exit','cv','mk']) {
  const street=neighbours(config,()=>{throw Error('Unexpected request');});
  const view={...whole,encounters:[{stamp:'guided',a:'a',b:'b',kind:'ask_'+place}]};
  const [second]=await street.sample({...view,people:whole.people.slice(1,2)});
  assert.equal(second.facts.met,'guide_'+place);
  const pair=await street.sample(view);
  assert.equal(pair[0].facts.met,'ask_'+place);
  assert.notEqual(second.meeting[0],pair[0].meeting[0]);
  assert.notEqual(second.meeting[1],pair[0].meeting[1]);
  assert.equal(second.meetingSerial,pair[1].meetingSerial);
  for (const kind of ['guide_'+place,'ask_'+place+'_walk','ask_unknown'])
    await street.sample({...view,encounters:[{stamp:'ignored',a:'a',b:'b',kind}]});
  assert.equal(street.stats().meetings,2,'one direction exchange, once for each party');
  const ended=await street.sample({...view,time:1.5});
  assert.ok(ended.every(a=>!a.meetingSerial && !a.meeting));
}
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
  {
    const npc=globalThis.__game.npc, guest={...actor,mode:'sit',inside:true,table:{again:false},activity:'lunch_local'};
    Object.assign(npc,{guestOnly:true,guests:[guest],talkingTo:'test'});
    const seated=sense(4);
    assert.equal(seated.people[0].doing,'seated');
    assert.deepEqual(seated.encounters,[]);
    const menu=neighbours(mindBudget(mini));
    const before=await menu.sample(seated);
    const {recall}=globalThis.__koopDetail;
    assert.equal(showMinds(before),1);
    assert.match(recall('test','우리 음식 나왔나요?',false),/아직/);
    guest.table.served='Private order';
    assert.equal(recall('test','우리 음식 나왔나요?',false),undefined);
    assert.equal(showMinds(before),0,'discard a late reply from before service');
    const served=await menu.sample(sense(4));
    assert.doesNotMatch(JSON.stringify(served),/Private/);
    assert.equal(showMinds(served),1);
    assert.match(recall('test','Is our order here?',true),/order is here/);
    assert.match(recall('test','아까 뭐 하고 있었어요?',false),/앉아서/);
    guest.table=null;
    assert.equal(recall('test','Is our order here?',true),undefined);
    assert.equal(showMinds(served),0);
    delete npc.guestOnly;delete npc.guests;delete npc.talkingTo;
    assert.equal(showMinds(served),0,'the street double is not at the table');
  }
  const plan=[[0,7,'home_rest','private',0,0,'sleep'],[7,10.2,'commute_transit'],[10.2,16,'work_focus']];
  const person=actor.npc;
  person.plan=plan;
  const cal={planAt,dailyNeeds,sleepPeriod,storyRole,isMealActivity};
  const view=sense(5,cal);
  // Older local packs expose the day and needs without meal or role helpers.
  assert.equal(sense(5,{dailyNeeds,sleepPeriod,planAt}).people[0].cue,'shift');
  assert.deepEqual(view.people,[{...scene.people[0],cue:'shift',next:'shift',nextMinute:612,nextIn:12,need:'hungry'}]);
  const brain=neighbours(config);
  const alone={...view,encounters:[]};
  const commuter=(await brain.sample(alone))[0];
  assert.equal(commuter.cue,'shift');
  assert.match(residentReply(commuter,'What time is your next shift?',true),/10:12 am/);
  assert.match(residentReply(commuter,'다음 일정까지 얼마나 남았어요?',false),/12분/);
  assert.match(residentReply(commuter,'How long until your next shift?',true),/12 minutes/);
  assert.equal(residentReply(commuter,'How long until your next class?',true),undefined);
  {
    const trip=neighbours(config);
    const at=async hour=>{
      const g={...globalThis.__game,hour};
      const [row]=await trip.sample(sense(5,cal,g));
      return residentReply(row,'How long until your next activity?',true);
    };
    assert.match(await at(10+5/60),/7 minutes/);
    assert.match(await at(10+11.9/60),/1 minute to go/);
    assert.equal(await at(10.2),undefined,'do not continue a countdown past the transition');
    assert.equal(await at(23.98),undefined,'do not project tomorrow’s schedule');
  }
  assert.match(residentReply(commuter,'배고프세요?',false),/배가 고파/);
  assert.equal(residentReply(commuter,'피곤하세요?',false),undefined);
  assert.equal((await brain.sample(alone))[0].cue,'shift');
  assert.equal(brain.stats().plans,1);
  assert.doesNotMatch(JSON.stringify(view),/private|Sensitive|work_focus|10\.2/);
  assert.equal(Object.hasOwn(person,'_bed'),false);
  person.age=16;
  assert.equal(sense(5,cal).people[0].cue,'class');
  person.age=24;
  person.occupation='대학원생';
  assert.equal(sense(5,cal).people[0].cue,'class');
  // A simulated resident's assigned role takes precedence.
  person.sim={role:0};
  assert.equal(sense(5,cal).people[0].cue,'shift');
  person.sim={role:1};
  person.occupation='Private';
  actor.activity='work_focus';
  assert.equal(sense(5,cal).people[0].activity,'school');
  actor.activity='commute_transit';
  delete person.sim;
  person.age=32;
  for (const meal of ['breakfast_local','dinner_local','lunch_local']) {
    plan[2][2]=meal;
    assert.equal(sense(5,cal).people[0].cue,'meal');
    globalThis.__game.hour=11;
    const empty={...cal,dailyNeeds:()=>({ene:.8,soc:.9,fun:1,hun:.01})};
    assert.equal(sense(5,empty).people[0].cue,undefined);
    assert.equal(sense(5,{...empty,isMealActivity:undefined}).people[0].cue,undefined);
    globalThis.__game.hour=10;
  }
  // After eating at home, the citizen is already there.
  const mealEnd=plan[1],afterMeal=plan[2],savedActivity=actor.activity;
  plan[1]=[7,10.2,'breakfast_local','home',1,1,'meal_home'];
  plan[2]=[10.2,16,'home_rest','home',1,1,'home_rest'];
  actor.activity='breakfast_local';
  assert.notEqual(sense(5,cal).people[0].cue,'rest');
  plan[1][3]='work';
  assert.equal(sense(5,cal).people[0].cue,'rest');
  plan[1]=mealEnd;plan[2]=afterMeal;actor.activity=savedActivity;
  assert.equal((await brain.sample({...alone,people:[{...alone.people[0],waiting:true}]}))[0].cue,'wait');
  const restored=await brain.sample({...view,time:59});
  assert.equal(restored[0].cue,'fam');
  for (const [low,cue] of [['ene','tired'],['hun','hungry'],['soc','talk'],['fun','break']]) {
    globalThis.__game.hour=8;
    const result=sense(5,{...cal,dailyNeeds:()=>({ene:.84,hun:.75,soc:.87,fun:.98,[low]:.09})});
    assert.equal(result.people[0].cue,cue);
  }
  globalThis.__game.hour=2;
  actor.activity='home_rest';
  assert.equal(sense(5,cal).people.length,0);
  globalThis.__game.hour=10;
  actor.activity='commute_transit';
  delete person.plan;

  // The actor, camera, gait and root positions must be byte-for-byte
  // independent of the optional face cues. Preserve an authored gesture.
  const game={worldFrames:5,st:{mode:'walk',pos:saved,yaw:0},manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},
    camera:{position:saved,quaternion:{x:0,y:0,z:0,w:1},aspect:16/9,fov:60},npc:{active:[actor]}};
  Object.assign(actor,{arch:'kr-office-m',yaw:.5,hs:1,spd:1.5,gaitMode:1,p:.26});
  let seconds=2;
  game.npc.visualPose=()=>[.038,0,seconds,0];
  const initial=worldFrame(game),body=structuredClone(actor);
  showMinds([{id:'test',cue:'tired'}]);
  assert.deepEqual(worldFrame(game).faces,initial.faces);
  seconds+=1;
  const next=worldFrame(game);
  assert.ok(next.faces[0][2]>initial.faces[0][2] && next.faces[0][3]<initial.faces[0][3]);
  assert.equal(faceBlock(next).length,44);
  assert.deepEqual(next.actors,initial.actors);
  assert.deepEqual(next.gait,initial.gait);
  assert.deepEqual(actor,body);
  seconds+=3;
  assert.equal(worldFrame(game).faces[0][3],0);
  showMinds(restored);
  worldFrame(game);seconds+=1;
  assert.ok(worldFrame(game).faces[0][3]>0);
  actor.wv=1;
  assert.equal(worldFrame(game).faces[0][3],0);
  delete actor.wv;
  // A street performance lifts the rendered audience without moving its collision feet.
  const fan={...actor,wv:.5,buskLift:.2,_gy:actor.y+.2};
  const audience=()=>worldFrame({...game,npc:{crowd:[fan]}}).actors[0][4];
  assert.equal(audience(),fan._gy);
  assert.equal(fan.y,actor.y);
  fan.buskLift=0;
  assert.equal(audience(),fan.y);
  showMinds([]);
  console.log('[PASS] Shared calendar, sleep, gesture priority and unchanged actor state');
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
