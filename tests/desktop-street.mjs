// Run exactly the sources that cross into Electron and the resident worker.
// Deliberately hold messages to exercise travel and a change of body in flight.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import * as T from '../src/three-ns.js';
import { residentDetail } from '../apps/desktop/residents.js';
import { footMarks } from '../apps/desktop/footsteps.js';
import { streetScript } from '../apps/desktop/street.js';
import { profile } from '../tools/pc/world/detail.mjs';
import { installConversations } from '../tools/pc/world/conversations.mjs';
import { sense } from '../tools/pc/world/mind-scene.mjs';
import { mindBudget, neighbours } from '../tools/pc/world/street-brain.mjs';

const tier = profile('ultra');
const board = new Map([['other', { thought:'server' }]]);
let source, thread, message, now = 0, terminated = 0, sent = 0;
class Worker {
  constructor() {
    thread = this;
    this.self = { postMessage:result => this.onmessage({data:result}) };
    vm.runInNewContext(source, { self:this.self });
  }
  postMessage(sample) {
    assert.equal(message, undefined, 'never queue a second task');
    assert.doesNotMatch(JSON.stringify(sample), /Secret|Address|the target|"[xyz]"|conversation|account/);
    message = structuredClone(sample);
    sent++;
  }
  terminate() { terminated++; }
}
const listeners = new Map();
const person = (id,x) => ({ npc:{ uuid:id, displayName:'Secret', plan:[[0,24,'home_rest','Address']] },
  x, y:0, z:2, activity:'commute_transit' });
const bystander = person('a', 6), caller = person('b', 13), helper = person('c', 15);
const event = { id:321, kind:'hit', who:{ name:'the target' }, x:2, y:0, z:1 };
bystander.re = { e:event, ph:'startle', act:'watch' };
caller.re = { e:event, ph:'watch', act:'call' };
helper.re = { e:event, ph:'help', down:.1 };
const active = [bystander, caller, helper, person('self',1), ...Array.from({length:79}, (_,i) => person('extra'+i,i))];
const g = { hour:23.9, worldFrames:120, renderer:{}, workMs:5, st:{mode:'walk',pos:{x:0,y:0,z:0}},
  residentBody:{person:{uuid:'self'}}, npc:{active, crowd:[helper]}, env:{quality:'high'},
  desktopView:{samples:[60,60,60,60]}, account:'Secret' };
const page = {
  __game:g, __seoulsim:{day:4, minds:board, so:{log:[['23:54','23.90','b','Secret','other','Secret','fam'],
    ['19:30','19.50','a','Secret','extra','Secret','nb'], ['22:15','22.25','c','Secret','another','Secret','cow']]}},
  performance:{now:() => now}, document:{hidden:false}, Map, Worker,
  location:{href:'https://example.invalid/game/'},
  URL:class extends URL {
    static createObjectURL(blob) { source = blob.source; return 'blob:local'; }
    static revokeObjectURL() { source = null; }
  },
  Blob:class { constructor(parts) { this.source=parts.join(''); } },
  addEventListener(key,fn) { listeners.set(key,fn); }
};
page.top = page.window = page;
const context = vm.createContext(page);
const early = page.__koopDetail = { desktopPending:true, approach:(_a,n) => n };
const client = vm.runInContext(streetScript(true,tier),context);
// Start the game's own task just once. No reservation when the body,
// network, input or current scene needs the time first.
let warm = 0, imports = 0, arrived = false, idleTime = 22, atIdle;
page.__koopWhen = () => {};
page.requestIdleCallback = done => { atIdle?.(); done({timeRemaining:() => idleTime}); };
page.document.getElementById = () => ({classList:{contains:id => id==='ld-ready'}});
page.navigator = {connection:{saveData:false}};
page.__koopWork = {pending:0};
page.__koopApp = 'desktop';
const originalFrames = g.worldFrames;
g.worldFrames = 0;
g.renderer.isWebGLRenderer = true;
g.ensureTraffic = () => { warm++; };
g.made = () => false;
const first = {when:page.__koopWhen, arrived:key => key==='cars' && arrived};
const read = async address => {
  imports++;
  assert.equal(address,'https://example.invalid/game/app-ext/first-files.js');
  return first;
};
const prepare = () => client.prepare(g, read);
page.navigator.connection.saveData = true; await prepare();
page.navigator.connection.saveData = false;
page.__koopWork.pending = 1; await prepare();
page.__koopWork.pending = 0;
assert.equal(imports,0);
await prepare();
arrived = true;
first.when = () => {}; await prepare(); first.when = page.__koopWhen;
idleTime = 2; await prepare(); idleTime = 22;
atIdle = () => { g.worldFrames = 1; }; await prepare();
assert.equal(warm,0,'a click that starts the city wins');
atIdle = null; g.worldFrames = 0;
await Promise.all([prepare(),prepare()]);
await prepare();
assert.equal(imports,1);
assert.equal(warm,1,'traffic warms once in an idle slot');
g.worldFrames = originalFrames;
const detail = page.__koopDetail, recall = detail.recall;
assert.equal(detail,early,'traffic created before load retains the live layer');
assert.ok(Object.isFrozen(early) && !early.desktopPending && typeof early.frame === 'function');
assert.equal(vm.runInContext(streetScript(true,tier),context),undefined,'only one layer per window');
for (const kind of ['sedan','taxi','blueBus','ambulance']) assert.equal(detail.count(kind,19),19);
assert.equal(detail.budget.people,1);
assert.equal(detail.budget.horizon,4);
const tick = (delta = 1000) => {
  now += delta; g.worldFrames += 60; g.desktopView.sampleAt = now;
  client.update(g);
};
const answer = async () => {
  assert.ok(message);
  const data = message;
  message = undefined;
  await thread.self.onmessage({data});
};
tick();
assert.equal(source,null,'revoke the temporary worker address');
assert.equal(message.people.length,12);
assert.ok(!message.people.some(r=>r.id==='self'));
tick(); tick();
assert.equal(sent,1);
await answer();
assert.equal(recall('a','What happened?',true),undefined,'an unconfirmed reaction is not testimony');
assert.doesNotMatch(recall('b','What happened?',true), /called/);
assert.doesNotMatch(recall('c','무슨 일이 있었어요?',false), /물어봤어요/);
Object.assign(caller.re, {told:1,pose:'call'});
bystander.x=10;
bystander.yaw=Math.PI/2;
const otherSide=active.at(-1), upstairs=active.at(-2), anotherEvent=active.at(-3), occluded=active.at(-4);
let probes=0;
g.streamer={collider:{hits(p,r,props) {
  probes++;
  assert.equal(props,null,'test buildings without street props');
  return Math.abs(p.x-11.5)<r && p.z>2.45;
}}};
for (const a of [otherSide,upstairs,anotherEvent,occluded]) {
  a.x=10; a.yaw=Math.PI/2; a.re={e:event,ph:'watch',act:'watch'};
}
otherSide.yaw=-Math.PI/2;
upstairs.y=6; occluded.z=4;
anotherEvent.re.e={...event,id:322};
Object.assign(helper.re, {down:1.4,told:1,pose:'squat'});
bystander.re.ph = 'watch';
g.npc.talkingTo = 'a';
tick();
const sample = message;
const native = neighbours(mindBudget(tier));
const rows = await native.sample(sample);
await answer();
for (const id of ['a','b','c']) {
  const row = rows.find(r=>r.id===id);
  assert.equal(recall(id,'What happened here?',true),row.report[1]);
  assert.equal(recall(id,'무슨 일이 있었어요?',false),row.report[0]);
}
assert.ok(probes>0 && probes<=36,'bounded building checks');
assert.match(recall('b','What happened?',true), /called/);
assert.match(recall('c','아까 무슨 일 있었어요?',false), /괜찮/);
assert.match(recall('b','Who did you meet?',true),/family/);
assert.equal(recall('a','Who did you meet?',true),undefined,'ignore a stale social log');
assert.match(recall('c','Who did you meet?',true),/coworker/);
assert.match(recall('a','누가 도와줬어요?',false),/살피는 걸 봤어요/);
assert.match(recall('c','Who helped?',true),/I went over/);
assert.match(recall('a','Who called?',true),/don’t know who/);
assert.match(recall('b','누가 신고했어요?',false),/제가 신고/);
for (const p of [otherSide,upstairs,anotherEvent,occluded]) {
  assert.ok(recall(p.npc.uuid,'What happened?',true));
  assert.equal(recall(p.npc.uuid,'Who helped?',true),undefined);
  assert.equal(recall(p.npc.uuid,'Who called?',true),undefined);
  delete p.re;
}
assert.equal(recall('b','What happened? pay me',true),undefined);
assert.equal(recall('other','What happened?',true),undefined);
assert.equal(board.get('other').thought,'server');
assert.equal(g.desktopView.street.memory.incidents,7);
assert.equal(g.desktopView.street.memory.meetings,2);
for (const p of [bystander,caller,helper]) delete p.re;
g.hour=.1; page.__seoulsim.day++;
for(let i=0;i<5;i++) { tick(); if(message) await answer(); }
assert.equal(g.desktopView.street.limit,32,'time waiting for a worker is not headroom');
tick();
await answer();
assert.equal(g.desktopView.street.limit,72);
assert.match(recall('b','방금 무슨 일 있었어요?',false),/신고/);
assert.match(recall('a','Did anyone help?',true),/kneel down/);
assert.match(recall('c','Who did you meet?',true),/coworker/);
g.hour=.3; tick(2000); await answer();
assert.equal(recall('c','Who did you meet?',true),undefined,'use the meeting time, not detection time');
assert.match(recall('b','Who did you meet?',true),/family/);
assert.equal(g.desktopView.street.memory.incidents,7);
assert.equal(g.desktopView.street.memory.meetings,2);
assert.equal(g.desktopView.street.people,72);
assert.match(recall('b','그때 뭐 하셨어요?',false),/제가 신고/);
assert.equal(recall('a','What did you do then?',true),undefined,'seeing a call does not make me the caller');
assert.equal(recall('a','What happened before that?',true),undefined,'one report is not a sequence');
bystander.re={e:{id:323,kind:'crash'},ph:'duck',pose:'duck'};
tick(2000); await answer();
assert.match(recall('a','What happened?',true),/crash/);
assert.match(recall('a','그때 어떻게 하셨어요?',false),/몸을 숙였/);
assert.match(recall('a','그 전에는 무슨 일이 있었어요?',false),/차에 치였/);
assert.match(recall('a','Who helped before that?',true),/kneel down/);
assert.equal(recall('a','Who helped?',true),undefined);
assert.equal(recall('a','Who called?',true),undefined);
bystander.re={e:event,ph:'watch',act:'watch'};
tick(2000); await answer();
assert.equal(g.desktopView.street.memory.incidents,8,'a renewed earlier event cannot become a third incident');
assert.match(recall('a','그전에는 누가 신고했어요?',false),/어디로 걸었는지/);
assert.match(recall('a','What happened?',true),/crash/);
assert.equal(recall('a','그 전에는 누가 신고했어요? 입금해',false),undefined);
delete bystander.re;
listeners.get('koop:recording-on')();
g.npc.talkingTo='extra78';
tick();
assert.equal(message.people.length,12);
assert.equal(message.people[0].id,'extra78','prioritize the conversation over distance');
assert.equal(detail.budget.horizon,4,'recording does not change the brakes');
await answer();
listeners.get('koop:recording-off')();
g.desktopView.stallUntil=now+5000;
tick();
assert.equal(g.desktopView.street.limit,12);
g.env.quality='low'; g.npc.talkingTo='b'; tick();
assert.equal(message.people.length,4);
await answer();
g.hour=2.1; tick(4500);
await answer();
assert.equal(recall('b','What happened?',true),undefined,'expire old incidents');
assert.equal(recall('b','누가 신고했어요?',false),undefined);
assert.equal(recall('b','누구 만났어요?',false),undefined,'expire old meetings');
g.npc.talkingTo='a'; tick(); await answer();
assert.match(recall('a','What happened?',true),/crash/);
assert.equal(recall('a','What happened before that?',true),undefined,'the older account expires independently');
const beforeSwitch = detail.session(g);
g.npc.talkingTo='b'; tick();
g.residentBody.person.uuid='b';
assert.equal(recall('b','What happened?',true),undefined);
await answer();
assert.equal(detail.minds.size,0,'discard a late response after switching bodies');
assert.equal(board.size,1);
assert.equal(terminated,1);
assert.equal(detail.session(g),beforeSwitch+1);
g.residentBody.person.uuid='self';
g.npc.talkingTo='a'; tick(); await answer();
assert.equal(recall('a','What happened?',true),undefined,'a new body owns a new memory');
const sameSpeaker=detail.session(g);
g.npc.social={journal:{}};
assert.equal(detail.session(g),sameSpeaker+1,'F8 sees a new book before the next street tick');
assert.equal(detail.minds.size,0);
assert.equal(terminated,2);
tick(4500); bystander.x=600;
await answer();
assert.equal(detail.minds.has('a'),false,'travel during a sample');
tick(4500);
const delivered = g.desktopView.street.samples;
now += 24000; g.worldFrames += 6;
client.update(g);
await answer();
assert.equal(g.desktopView.street.samples,delivered+1,'a slow renderer cannot disable a responsive worker');
tick(4500);
now += 6000; g.st.pos.z = 50;
await answer();
assert.equal(g.desktopView.street.samples,delivered+1,'travel invalidates a delayed answer');
g.st.pos.z = 0;
tick(4500);
now += 6000; g.worldFrames += 8;
await answer();
assert.equal(g.desktopView.street.samples,delivered+1,'discard a late answer when the game advanced');
tick(); g.st.mode='fly';
await answer();
assert.equal(g.desktopView.street.samples,delivered+1,'discard the street on a change of mode');
g.st.mode='walk';
page.document.hidden=true; tick();
assert.equal(detail.minds.size,0);
assert.equal(board.size,1);
page.document.hidden=false;
tick();
const wedged = thread;
assert.ok(message);
tick(60000);
assert.equal(wedged.onmessage,null);
assert.equal(g.desktopView.street.restarts,1);
assert.equal(g.desktopView.street.status,'idle');
message=undefined;
tick();
assert.notEqual(thread,wedged);
await answer();
assert.ok(g.desktopView.street.people>0);
listeners.get('pagehide')();
assert.equal(terminated,4);
vm.runInContext('delete globalThis.__koopDetail',context);
page.document.hidden=false;
const small=vm.runInContext(streetScript(false,tier),context);
g.worldFrames = 0; await small.prepare(g,read); g.worldFrames = originalFrames;
assert.equal(imports,1,'no warm-up on small devices');
assert.equal(page.__koopDetail.budget.horizon,0);
page.__koopDetail.frame(g.npc,.1);
assert.equal(page.__koopDetail.stats.ticks,0);
small.update(g); assert.equal(message.people.length,4);
thread.onerror();
assert.equal(g.desktopView.street.status,'offline');
assert.equal(terminated,5);
console.log('[PASS] Installed street worker, bilingual witnesses, native parity, capture pressure, travel and body changes');

// Real Three transforms and the serialized bridge. Releasing a character
// must leave the original clip, face values and the game's callback intact.
{
  const script = streetScript(true,tier);
  assert.ok(script.includes(String(residentDetail)) && script.includes(String(footMarks)));
  assert.ok(script.includes(String(installConversations)));
  assert.ok(!streetScript(false,tier).includes(String(installConversations)),'omit advanced poses from the mini profile');
  const scene = new T.Scene(), pos = new T.Vector3(183639.63,41.283,267245.26);
  const actor = { npc:{ uuid:'walker' }, x:pos.x,y:pos.y,z:pos.z,yaw:0,hdY:0 };
  const before = structuredClone(actor);
  const face = { uMood:[0,0,0,0], uMood2:[0,0,0,0] };
  const bones = { Neck:new T.Group(), Head:new T.Group() };
  const pose = () => { bones.Head.quaternion.identity(); bones.Neck.quaternion.identity(); };
  let smile, allowed = true;
  const foot = x => ({down:false,held:false,base:pos.y,x,yaw:.13,z:pos.z,tilt:.04});
  const legs = [foot(pos.x-.1),foot(pos.x+.1)];
  const id = actor.npc.uuid;
  const p = { id, position:pos.clone(), seen:true,visible:true,grounded:true,row:0,distance:2,size:1,
    info:{slots:[face]}, onPose:pose, tell:()=>{smile=face.uMood[0];}, feet:{legs},footing:{on:true} };
  const clock = { value:0 }, people = new Map([[id,p]]);
  const finish = () => p.onPose(bones,p);
  const av = {levels:{clock,people},finish};
  const city = { scene,THREE:T,npc:{nearAv:av},desktopView:{},st:{mode:'walk',pos},weather:{groundWet:0} };
  const actors = new Map([[id,actor]]);
  detail.minds.set(id,{cue:'fam'});
  const extra = residentDetail(detail,()=>allowed,3,footMarks);
  const advance = (dt=.05) => { clock.value += dt; av.finish(); };
  extra.update(city,actors); advance();advance(.45);
  assert.ok(smile>.15 && smile<.3);
  assert.deepEqual(face.uMood,[0,0,0,0]);
  assert.deepEqual(actor,before);
  assert.equal(scene.children.length,0);
  detail.minds.set(id,{cue:'shift'});
  advance();advance(.4);
  assert.ok(Math.abs(bones.Head.quaternion.y)>.01);
  assert.ok(Math.abs(bones.Head.quaternion.length()-1)<1e-9);
  actor.snack=1;advance();
  assert.equal(bones.Head.quaternion.y,0,'keep the hand at the mouth');
  delete actor.snack;
  // After a long shift the same gesture reaches the eyes. Keep one
  // upload per expression and preserve a closed eyelid from the game.
  const tellBefore=p.tell, lids=[];
  p.tell=()=>{lids.push(face.uMood2[2]);tellBefore();};
  detail.minds.set(id,{cue:'tired',facts:{need:'tired'}});
  advance();advance(.25);advance(.3);
  assert.equal(lids.length,2);
  assert.ok(lids[0]>0 && lids[0]<lids[1] && lids[1]<=.22);
  assert.deepEqual(face.uMood2,[0,0,0,0]);
  face.uMood2[2]=.6;advance();
  assert.equal(lids.at(-1),.6);
  assert.equal(face.uMood2[2],.6);
  face.uMood2[2]=0;
  actor.xg=true;advance();
  assert.equal(lids.at(-1),0);
  delete actor.xg;
  detail.minds.set(id,{cue:'tired',facts:{need:'hungry'}});
  advance();assert.equal(lids.at(-1),0);
  detail.minds.set(id,{cue:'tired',facts:{need:'tired'}});
  advance(2.5);assert.ok(lids.at(-1)>0 && lids.at(-1)<lids[0]);
  assert.deepEqual(face.uMood2,[0,0,0,0]);
  p.tell=tellBefore;
  const coast=[0,0,6,0,12,0];
  Object.assign(actor,{wt:4,activity:'park_leisure',ch:{p:coast,seaSide:-1},pts:coast,restYaw:0});
  detail.minds.set(id,{cue:'seaRest'});
  advance();advance(.74);
  assert.ok(Math.abs(bones.Head.quaternion.y)>.015);
  assert.equal(actor.restYaw,0,'the shared walker owns the body turn');
  actor.wt=0;advance();assert.equal(bones.Head.quaternion.y,0,'leave the view on the first moving frame');
  actor.wt=1;actor.ph=1;advance();assert.equal(bones.Head.quaternion.y,0);
  actor.ph=actor.wt=0;
  actor.gaitMode=1;
  for (const sea of [-1,1]) for (const d of [-1,1]) {
    actor.ch.seaSide=sea;
    actor.d=d;actor.yaw=d*Math.PI/2;
    detail.minds.set(id,{cue:'walk'});advance();
    detail.minds.set(id,{cue:'seaside'});
    advance();advance(.8);
    const forward=new T.Vector3(0,0,1).applyQuaternion(bones.Head.quaternion)
      .applyQuaternion(bones.Neck.quaternion).applyAxisAngle(new T.Vector3(0,1,0),actor.yaw);
    assert.ok(forward.z*sea>.14 && forward.x*d>.96,'brief glance towards the water on both legs');
    assert.equal(actor.yaw,d*Math.PI/2);
    assert.deepEqual(face.uMood,[0,0,0,0]);
    actor.d=-d;advance();assert.equal(bones.Head.quaternion.y,0,'no snap to the other side');actor.d=d;
    actor.ph=1;advance();assert.equal(bones.Head.quaternion.y,0);
    actor.ph=0;advance(3);assert.equal(bones.Head.quaternion.y,0);
  }
  actor.yaw=0;delete actor.d;delete actor.gaitMode;
  for (const k of ['wt','activity','ch','pts','restYaw','ph']) delete actor[k];
  assert.deepEqual(actor,before);
  detail.minds.set(id,{cue:'hurry'});
  Object.assign(actor,{_rush:true,gaitMode:2,_clear:1.4});
  advance();advance(.65);
  assert.ok(bones.Head.quaternion.x>.009 && bones.Neck.quaternion.x>.005);
  assert.equal(bones.Head.quaternion.y,0,'keep watching the path');
  assert.ok(Math.abs(bones.Head.quaternion.length()-1)<1e-9);
  actor._rush=false; advance();
  assert.equal(bones.Head.quaternion.x,0,'a delayed sample cannot bend a stopped actor');
  delete actor._rush; delete actor.gaitMode; delete actor._clear;
  detail.minds.set(id,{cue:'shift'});
  assert.deepEqual(actor,before);
  city.weather.lying = .85;advance();
  assert.equal(scene.children.length,0,'no prints on entry');
  const step = (i,dz) => {
    const leg=legs[i]; leg.down=leg.held=false;advance(.12);
    leg.z+=dz; leg.down=leg.held=true;advance(.12);
  };
  step(0,.44);
  const print=scene.getObjectByName('desktop-foot-marks');
  assert.equal(print.count,1);
  assert.equal(print.castShadow,false);
  assert.ok(Math.abs(print.position.z-legs[0].z)<1e-6);
  assert.equal(print.geometry.getAttribute('aStep').array[3],1);
  const version=print.instanceMatrix.version;
  for(let i=0;i<20;i++) advance();
  assert.equal(print.instanceMatrix.version,version,'no uploads while standing');
  step(1,.73);
  assert.equal(extra.info.marks,2);
  assert.equal(print.geometry.getAttribute('aStep').array[5],-1,'alternate soles');
  for(let i=0;i<120;i++) step(i%2,i%4<2?.3:-.3);
  assert.ok(print.count<=96 && extra.info.marks<print.count,'bounded ring with age retirement');
  city.weather.lying=0;city.weather.groundWet=.9;
  advance();
  assert.equal(print.visible,false,'no snow track after a weather change');
  step(1,.45);
  assert.equal(print.geometry.getAttribute('aStep').array[3],0);
  advance(.38);advance(.38);
  assert.equal(print.visible,false,'ripples die away');
  legs[0].tread=.14;step(0,.38);
  assert.equal(print.visible,false,'skip stair risers');
  legs[0].tread=0; step(0,.38);
  assert.ok(print.visible);
  assert.equal(print.count,1);
  assert.ok(Math.abs(print.geometry.getAttribute('aStep').array[0]-clock.value)<1e-5,
    'first new splash starts at the first visible GPU slot');
  let disposed = 0;
  for(const item of [print.geometry,print.material,print]) item.addEventListener('dispose',()=>disposed++);
  allowed=false;advance();
  assert.equal(scene.children.length,0,'release in the next frame, even between ambient samples');
  extra.update(city,actors);
  assert.equal(disposed,3);
  assert.equal(scene.children.length,0);
  assert.equal(p.onPose,pose);
  assert.equal(av.finish,finish);
  allowed=true;extra.update(city,actors);
  const later=()=>{};
  p.onPose=later;extra.release();
  assert.equal(p.onPose,later,'do not replace another owner’s animation');
  assert.deepEqual(actor,before);
  // The previous four are still visible when the fifth becomes the
  // conversation partner. Reuse the three continuing bindings.
  p.onPose=pose;
  const limited=residentDetail(detail,()=>true,1,footMarks);
  const byRange=new Map();
  for (const name of ['first','second','third','fourth','speaker']) {
    people.set(name,{...p,id:name});
    byRange.set(name,{...actor,npc:{uuid:name}});
    detail.minds.set(name,{cue:'walk'});
  }
  limited.update(city,byRange);
  const wrapped=people.get('first').onPose;
  assert.notEqual(wrapped,pose);
  assert.equal(people.get('speaker').onPose,pose);
  limited.update(city,new Map([['speaker',byRange.get('speaker')],...byRange]));
  assert.equal(limited.info.attached,4);
  assert.equal(people.get('first').onPose,wrapped);
  assert.notEqual(people.get('speaker').onPose,pose);
  assert.equal(people.get('fourth').onPose,pose);
  limited.release();
  assert.ok([...people.values()].every(p=>p.onPose===pose));
  // The real walking pair takes turns. Reuse the line envelope and the
  // existing face upload. No copy of the dialogue or second timeline.
  const b={...actor,x:actor.x+.8,npc:{uuid:'peer'}};
  b._cp=actor; actor._cp=b;
  const originalTell=p.tell, eyes=[], mouths=[];
  face.uLife=[0,.03,.4,1];
  face.uMood2=[0,0,.13,.4];
  p.tell=slot=>{
    assert.equal(slot,0);
    eyes.push([face.uLife[0],face.uMood2[1]]);
    mouths.push(face.uMood[1]);
    assert.deepEqual(face.uLife.slice(1),[.03,.4,1]);
    assert.equal(face.uMood2[2],.13);
  };
  const second={...p,id:b.npc.uuid};
  people.set(second.id,second);
  actors.set(second.id,b);
  for (const key of actors.keys()) detail.minds.set(key,{cue:'out'});
  const social={t:0,J:{bubble:1.9},say:[{a:actor,walkWith:b,t0:0,
    get s(){throw Error('private words');}}]};
  globalThis.__seoulsim={so:social};
  const together=residentDetail(detail,()=>true,3,null,installConversations);
  try {
    together.update(city,actors);
    const draw=()=>{social.t+=.05;city.worldFrames=(city.worldFrames||0)+1;advance();};
    for(let i=0;i<8;i++)draw();
    assert.ok(bones.Head.quaternion.y>.015,'the speaker glances at the actual other walker');
    assert.ok(bones.Neck.quaternion.x>0,'brief nod during a turn');
    assert.ok(eyes.some(([x])=>x>0 && x<=.18),'the eyes finish the turn towards a person beside us');
    assert.ok(eyes.some(([,brow])=>brow>.1 && brow<=.31),'a speaker emphasises the start of a line');
    assert.equal(face.uLife[0],0);
    assert.equal(globalThis.__koopConversations,undefined,'no extra native gesture stream');
    assert.ok(mouths.length && mouths.every(x=>x===0),'a held expression blocks the jaw');
    assert.equal(face.uMood2[3],.4);
    face.uMood2[3]=0;
    mouths.length=0;
    for (let i=0;i<7;i++) draw();
    assert.ok(mouths.length===7 && mouths.every(x=>x>0 && x<=.335) && new Set(mouths).size>1);
    assert.equal(face.uMood[1],0,'jaw released after each upload');
    face.uMood[1]=.48;draw();
    assert.equal(mouths.at(-1),.48);
    assert.equal(face.uMood[1],.48);
    face.uMood[1]=0;
    face.uMood[2]=.4;draw();face.uMood[2]=0;
    assert.equal(mouths.at(-1),0);
    actor.murmur='busy';draw();delete actor.murmur;
    assert.equal(mouths.at(-1),0);
    b.y+=4;draw();
    assert.equal(bones.Head.quaternion.y,0,'separate decks cannot share a turn');
    b.y=actor.y;
    for(let i=0;i<5;i++)draw();
    assert.ok(bones.Head.quaternion.y>.015);
    b._cp=null;draw();
    assert.equal(bones.Head.quaternion.y,0,'a broken pair is no longer speaking');
    b._cp=actor;
    actor.gesture='phone';draw();
    assert.equal(bones.Head.quaternion.y,0,'leave authored gestures in control');
    delete actor.gesture;
    social.say=[{a:b,walkWith:actor,t0:social.t}];
    mouths.length=eyes.length=0;
    for(let i=0;i<20;i++)draw();
    assert.ok(eyes.length<=20 && eyes.some(([,brow])=>brow>.07 && brow<=.22),'one face write at most per listening pose');
    assert.ok(mouths.every(x=>x===0),'only the other walker is speaking');
    assert.deepEqual(face.uMood2,[0,0,.13,0]);
    assert.deepEqual(face.uLife,[0,.03,.4,1]);
    face.uLife[0]=-.3; face.uMood2[1]=.55;
    eyes.length=0;draw();
    assert.deepEqual(eyes,[[-.3,.55]],'preserve an authored brow and gaze');
    eyes.length=0;
    social.say=[];social.t+=2;draw();
    assert.equal(bones.Head.quaternion.y,0);
    assert.equal(eyes.length,0,'no stale listener expression after a turn');
    // A witness exchange uses street-reacts' own turns, even when nobody
    // in the ordinary social queue is speaking. No speech synthesis here.
    delete globalThis.__seoulsim;
    delete actor._cp;
    delete b._cp;
    // A quiet exchange has no visible bubble or queued line. Both hands
    // and the neck stay with the street, even while someone points.
    const writes=[],marks=new Map([[actor,.42]]);
    face.uMood2=[0,0,.13,0];
    p.tell=slot=>{
      assert.equal(slot,0);
      writes.push([face.uMood[1],face.uMood2[1],face.uLife[0]]);
    };
    const scene={kind:'ask',cast:[actor,b]};
    const scenes=city.npc.scenes={live:[scene],speechAge:a=>marks.get(a)};
    actor.st={scene:scene.kind,peer:b};
    b.st={scene:scene.kind,peer:actor};
    actor.act={name:'point'};
    const read=()=>{
      writes.length=0;
      draw();
      assert.equal(bones.Head.quaternion.y,0);
      assert.equal(bones.Neck.quaternion.x,0);
      assert.ok(writes.length<=1);
      return writes[0];
    };
    const line=read();
    assert.ok(line?.[0]>0 && line[1]>.1,'a silent bubble still has an actor and a clock');
    assert.deepEqual(read(),line,'reading again does not advance that clock');
    assert.deepEqual(face.uMood,[0,0,0,0]);
    assert.deepEqual(face.uMood2,[0,0,.13,0]);
    assert.deepEqual(face.uLife,[-.3,.03,.4,1]);
    for (const [array,key,v] of [[face.uMood,1,.1],[face.uMood,2,.15],[face.uMood2,3,.4],
        [actor,'chatGaze',true],[actor,'snack',1],[actor,'talkT',1],[actor,'murmur','other'],
        [actor,'_crossWalk',true],[scene,'loud',true]]) {
      array[key]=v;
      assert.equal(read(),undefined,'leave an occupied face or urgent turn alone: '+key);
      if (Array.isArray(array)) array[key]=0;
      else delete array[key];
    }
    scene.cast=[b,actor];
    scene.held=new Map([[actor,actor.st],[b,b.st]]);
    marks.set(actor,2.12);
    assert.equal(read()?.[2],-.3,'keep an authored gaze during a point');
    face.uLife[0]=0;
    const glance=read();
    assert.ok(glance?.[0]===0 && glance[1]>.1 && glance[2]>.12 && glance[2]<=.16);
    assert.deepEqual(face.uLife,[0,.03,.4,1]);
    face.uLife[0]=.01;
    const drift=read();
    assert.ok(drift?.[2]>.08 && drift[2]<glance[2]);
    assert.equal(face.uLife[0],.01,'restore the small residual turn');
    face.uLife[0]=0;
    marks.set(actor,2.495);
    assert.equal(read(),undefined,'release the eyes as the point ends');
    marks.set(actor,2.12);
    b.y+=4;
    assert.equal(read(),undefined,'no glance through the deck');
    b.y=actor.y;
    scene.held.set(b,{...b.st});
    assert.equal(read(),undefined,'a replaced mark cannot receive the glance');
    scene.held.set(b,b.st);
    b.re={hot:true};
    assert.equal(read(),undefined,'an emergency interrupts the exchange');
    delete b.re;
    b.x-=1.6;
    assert.ok(read()?.[2]<-.12,'look the other way for a person on the left');
    b.x+=1.6;
    scene.cast=[actor,b];
    assert.equal(read(),undefined,'the person checking the bearing does not guide');
    delete scene.held;
    delete actor.act;
    actor.yaw=Math.PI/2;
    marks.set(actor,1.2);marks.set(b,.7);
    const answer=read();
    assert.ok(answer?.[0]===0 && answer[1]>0 && answer[1]<=.22,'the previous speaker listens');
    b.y+=4;
    assert.equal(read(),undefined,'no conversation across separate decks');
    b.y=actor.y;actor.yaw=0;
    marks.clear();
    assert.equal(read(),undefined,'an interrupted exchange leaves no expression');
    marks.set(actor,.42);
    scenes.live=[];
    assert.equal(read(),undefined,'the scene has left');
    delete scenes.speechAge;
    scenes.live=[scene];
    assert.equal(read(),undefined,'older packs need no timing bridge');
    delete city.npc.scenes;
    delete actor.st;delete b.st;
    // A stall has its own turn clock. The street already owns the mouth,
    // nod and hands, even when the social chat and scene queues are empty.
    const circle = (kind,peer,speaking)=>({key:'stall',kind,peer,speaking,age:.45,length:2.14});
    const vendor=actor.circle=circle('vendor',b,true);
    const buyer=b.circle=circle('customer',actor,false);
    actor.murmur='.';
    face.uMood[1]=.17;
    together.update(city,actors);
    const spoken=read();
    assert.ok(spoken?.[0]===.17 && spoken[1]>.2,'keep the original speaker jaw');
    assert.equal(face.uMood2[1],0);
    assert.deepEqual(read(),spoken,'a paused stall exchange has no desktop clock');
    face.uMood[1]=0;
    actor.murmur='';
    vendor.speaking=false;buyer.speaking=true;
    vendor.age=buyer.age=.86;
    vendor.nod=actor.nodWeight=.34;
    const heard=read();
    assert.ok(heard?.[0]===0 && heard[1]>.05,'a listener can acknowledge the customer without a second nod');
    for (const [target,key,value] of [[face.uMood2,1,.3],[actor,'nodWeight',.6],[actor,'chatGaze',true],
        [actor,'act',{name:'phone'}],[b,'fell',{}],[second,'seen',false],[buyer,'key','elsewhere'],
        [buyer,'speaking',false],[buyer,'peer',null],[vendor,'age',vendor.length]]) {
      const owned=Object.hasOwn(target,key),prev=target[key];
      target[key]=value;
      assert.equal(read(),undefined,'a standing exchange yields to '+key);
      if (owned) target[key]=prev;
      else delete target[key];
    }
    delete actor.nodWeight;
    delete actor.murmur;
    delete actor.circle;delete b.circle;
    assert.equal(read(),undefined,'the stall released both people');
    face.uMood2=[0,0,.13,.4];
    p.tell=second.tell;
    const e={id:55,kind:'hit',x:pos.x-.6,z:pos.z+2};
    actor.re={e,ph:'talk',mate:b,at:.3,line:'first'};
    b.re={e,ph:'talk',mate:actor,at:2.7,line:'second'};
    const hear=n=>{
      for(let i=0;i<n;i++) {
        for(const a of [actor,b]) {
          const r=a.re;
          r.t=(r.t||0)+.05;
          if (r.t>r.at) {r.told=1;a.gl=r.line;}
        }
        together.update(city,actors);
        draw();
      }
    };
    face.uLife[0]=face.uMood2[1]=0;
    hear(19);
    assert.equal(face.uMood2[3],.4);
    const observed=sense(2,null,{...city,npc:{active:[actor,b]}},null);
    assert.deepEqual(observed.people.map(r=>r.incident),[actor,b].map(()=>({event:e.id,kind:e.kind,role:''})));
    assert.doesNotMatch(JSON.stringify(observed),/first|second/,'keep bubble text out of observation');
    assert.ok(bones.Head.quaternion.y>.04 && bones.Neck.quaternion.x>0);
    assert.ok(eyes.some(([,brow])=>brow>.14),'first speaker');
    eyes.length=0;
    hear(50);
    assert.ok(eyes.some(([,brow])=>brow>.1),'a nod at the second line');
    for (const stop of [{phone:119},{pose:'squat'},{ph:'back'},{e:{...e}}]) {
      const previous=b.re;
      b.re={...previous,...stop};
      eyes.length=0;
      hear(1);
      assert.equal(bones.Head.quaternion.y,0);
      assert.equal(eyes.length,0,'no pose after an incident or partner change');
      b.re=previous;
    }
    b.y+=4;hear(2);
    assert.equal(bones.Head.quaternion.y,0);
    assert.equal(eyes.length,0);
    delete actor.re;
    delete actor.gl;
  } finally {
    p.tell=originalTell;
    together.release();
    delete globalThis.__seoulsim;
    delete actor._cp;
  }
  assert.deepEqual(actor,before);
  assert.equal(p.onPose,pose);
  assert.equal(second.onPose,pose);
  detail.minds.clear();
  console.log('[PASS] PC resident joints, face ownership, actual foot locks, weather, age and GPU release');
}

// A crossfall can cut off half a wet ring. Check the four transformed
// corners in world space at different headings and far from the origin.
{
  const pos=new T.Vector3(185032,34,-277042);
  const plane=(x,z)=>pos.y+.14*(x-pos.x)-.085*(z-pos.z);
  function steps(tier,kind,heading=0,ground=plane,distance=2) {
    let reads=0;
    const city={THREE:T,st:{mode:'walk',pos},camera:{position:pos.clone().add(new T.Vector3(0,distance,0))},
      weather:{[kind]:.9},scene:new T.Scene(),surfaceAt(x,z,y,max) {
        assert.ok(Math.abs(y-pos.y)<.3 && max===.4);
        reads++;return ground(x,z);
      }};
    const legs=[], crowd=[];
    for (let n=0;n<3;n++) {
      const leg={x:pos.x+(n-1)*.65,z:pos.z-.4,yaw:heading,tilt:.01,down:false};
      legs.push(leg);
      crowd.push({p:{visible:true,seen:true,grounded:true,row:n,distance,size:1,
        look:{shoes:{name:['winter-boots','derby','pumps'][n]}},
        footing:{on:true},feet:{legs:[leg,{...leg}]}}});
    }
    const fx=footMarks(city,tier);
    fx.frame(.01,crowd);
    assert.equal(reads,0);
    for (const f of legs) {f.down=f.held=true;f.z=pos.z;f.base=plane(f.x,f.z);}
    const before=structuredClone(legs);
    fx.frame(.25,crowd);
    const mesh=city.scene.getObjectByName('desktop-foot-marks');
    const version=mesh?.instanceMatrix.version, initial=reads;
    fx.frame(.32,crowd);
    assert.equal(mesh?.instanceMatrix.version,version);
    assert.equal(reads,initial);
    assert.deepEqual(legs,before);
    assert.ok(city.scene.children.length<=1);
    const count=mesh?.count;
    fx.release();
    return {mesh,reads,count};
  }
  for (const [kind,tier] of [['groundWet',3],['lying',2]]) for (const yaw of [0,.81,Math.PI/2,-1.4]) {
    const {mesh,reads,count}=steps(tier,kind,yaw);
    assert.equal(reads,(tier-1)*4);
    assert.equal(count,3);
    const style=mesh.geometry.getAttribute('aStep');
    assert.deepEqual([0,1,2].map(n=>style.getW(n)),kind==='lying'?[2,3,4]:[0,0,0]);
    for (let n=0;n<tier-1;n++) {
      const m=new T.Matrix4();
      mesh.getMatrixAt(n,m);
      for (const x of [-1,1]) for (const z of [-1,1]) {
        const p=new T.Vector3(x,z,0).applyMatrix4(m).add(mesh.position);
        assert.ok(Math.abs(p.y-plane(p.x,p.z)-.009)<.00001,'stay on the ramp with 9 mm clearance');
      }
    }
    assert.equal(mesh.instanceMatrix.array[(tier-1)*16+1],0,'further steps keep the original sole');
  }
  assert.equal(steps(1,'lying').reads,0);
  assert.equal(steps(3,'groundWet',0,plane,9).reads,0);
  for (const rise of [.1,.2,-.2]) {
    assert.equal(steps(3,'lying',0,(x,z)=>plane(x,z)+(z>pos.z ? rise : 0)).count,1,'skip a kerb');
  }
  for (const fn of [()=>NaN,(x,z)=>plane(x,z)+5]) {
    const {mesh}=steps(2,'groundWet',.3,fn);
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
    assert.equal(mesh.instanceMatrix.array[1],0,'a missing or different deck cannot move a footprint');
  }
  console.log('[PASS] PC wet and snowy footsteps, both grades, kerbs, floors, distance and read limits');
}
