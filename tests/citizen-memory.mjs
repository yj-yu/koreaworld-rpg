import assert from 'node:assert/strict';
import { citizenMemory, playerMeeting, leaveMeeting, endMeetings, greetingGain, greetingWitness, exchangeNews, confideOnce, introduceNeighbour, localPair, MAX_PEOPLE, TTL } from '../public/npc/citizen-memory.js';
import { memoryStorage } from '../public/npc/memory-storage.js';
import { meant } from '../public/npc/greet-back.js';
import { fear } from '../public/npc/dread.js';
import { canApologize, settleBump, introductionTie, streetDeeds } from '../public/npc/citizen-ties.js';
import { homeWords, recallLine, witnessLine, streetIntroduction, promiseTurn, promiseHint, promiseReplies, promiseWelcome, streetPromise, rumourTurn } from '../public/npc/memory-lines.js';
import { SocialEngine, stepNeighborGreeting } from '../public/npc/core.js';

// The biography, address row and first memory share these two fields.
for (const [label,kind,part] of [
  ['마포구 서교동 3층 다세대주택','다세대주택','3층 다세대주택'],
  ['마포구 서교동 6층 오피스텔','주택 이외의 거처','6층 오피스텔'],
  ['마포구 서교동','아파트','아파트']
]) {
  const n = {anchors:{home:{label}},housing_type:kind};
  assert.deepEqual(homeWords(n),{hl:'마포구 서교동',housing_type:part});
  assert.equal(n.anchors.home.label,label);
}
const j = citizenMemory();
const [a,b,c,d,e] = ['Min','Jun','Sun','Yu','Ha'].map((displayName,i) => ({
  uuid:'census:'+i, displayName, age:28, occupation:'student', districtShort:'Mapo', anchors:{home:{lat:37,lon:127}}
}));
const social = new SocialEngine({journal:j});
const text = 'Moonlight market';
social.injectTopic(a,text,{now:100});
const agents = [b,a].map((npc,x) => ({npc,x,z:0,activity:'walk'}));
social.stepSocialTick({agents,now:1,wallNow:101,rng:()=>0});
const news = j.heard(b.uuid,101);
assert.equal(news.via,a.displayName);
assert.ok(recallLine('who told you?',false,null,news,101).includes(a.displayName));
assert.ok(!recallLine('rumor?',false,null,j.heard(e.uuid,101),101).includes(text));
assert.equal(exchangeNews(j,a,b,102),null);
assert.equal(exchangeNews(j,c,b,103).r.hops,2);
const restored = citizenMemory(JSON.parse(JSON.stringify(j.snapshot())));
assert.deepEqual(restored.snapshot(),j.snapshot());
assert.equal(exchangeNews(restored,c,d,104).r.hops,3);
assert.equal(exchangeNews(restored,d,e,105),null);
assert.equal(restored.heard(d.uuid,100+TTL),undefined);
assert.equal(restored.active(100+TTL),null);

// A local second visit is required and the introduction can never cascade.
const place = 'Mapo';
const start = {type:'talk',id:a.uuid,place,at:100,comforted:true,text:'private'};
const intro = {type:'introduce',id:a.uuid,to:b.uuid,place,at:60102,name:a.displayName};
// One face, one visit. Passing a friend, waving and then stopping to talk
// have the same total as going straight to the conversation.
{
  const actor = { npc:a }, book = citizenMemory();
  const first = playerMeeting(actor,100);
  assert.equal(greetingGain(first,.01),.01);
  assert.equal(greetingGain(first,.02),.01);
  assert.equal(greetingGain(first,.02),0);
  assert.equal(greetingGain(first,.04),.02);
  assert.equal(first.gain,.04);
  assert.equal(greetingGain(first,.01),0);
  for (let i=0;i<=13;i++) {
    const at = 100 + i*61000, m = playerMeeting(actor,at);
    assert.equal(m,first);
    assert.equal(book.apply({type:'talk',id:a.uuid,place,at,continuing:m.talked}),i===0);
    m.talked = true;
  }
  assert.equal(book.recall(a.uuid).visits,1);
  assert.equal(book.snapshot().people[0].playerMeeting,undefined);
  const player = { x:0, y:0, z:0, yaw:0 };
  Object.assign(actor,{x:0, y:1, z:8.8});
  assert.ok(meant(player,actor.x,actor.y,actor.z,Math.PI)<90);
  assert.ok(Math.hypot(actor.z,actor.y*2.2)>9);
  leaveMeeting(actor,player);
  assert.equal(greetingGain(playerMeeting(actor,900000),.01),0);
  actor.z = 9;
  leaveMeeting(actor,player);
  assert.equal(playerMeeting(actor,900000),first);
  actor.z = 9.1;
  leaveMeeting(actor,player);
  const second = playerMeeting(actor,900000);
  assert.equal(greetingGain(second,.04),.04);
  assert.equal(book.apply({type:'talk',id:a.uuid,place,at:900000,continuing:second.talked}),true);
  assert.equal(book.recall(a.uuid).visits,2);
  assert.notEqual(playerMeeting(actor,900000+TTL),second);
  actor.npc=b;
  const next = playerMeeting(actor,900000+TTL);
  assert.equal(next.id,b.uuid);
  endMeetings([actor,{}]); // the shop door closes behind you
  assert.notEqual(playerMeeting(actor,900001+TTL),next);
  actor.z = 1;
  actor.y = 3; // upstairs
  leaveMeeting(actor,player);
  assert.equal(actor.playerMeeting,null);
}
const first = citizenMemory();
assert.equal(first.apply(start),true);
assert.equal(first.apply(intro),null);
const greet = (m,n,at,where=place) => recallLine('',true,m.recall(n.uuid),null,at,where);
assert.ok(!greet(first,a,60099).includes('고마웠어요'));
assert.ok(!greet(first,a,60100,'Jongno').includes('고마웠어요'));
assert.ok(greet(first,a,60100).includes('고마웠어요'));
assert.equal(first.apply({type:'talk',id:a.uuid,place,greeting:true,at:60100}),true);
assert.equal(first.apply(start),null,'a late reply does not start another encounter');
const localStory = citizenMemory(JSON.parse(JSON.stringify(first.snapshot())));
assert.equal(localStory.hasLocal(place,60100),true);
assert.equal(localStory.apply({...intro,at:60000}),null);
assert.equal(localStory.apply({...intro,place:'Jongno'}),null);
assert.equal(localStory.apply({...intro,to:a.uuid}),null);
localStory.apply({type:'talk',id:d.uuid,at:50,place});
assert.equal(localStory.apply({...intro,to:d.uuid}),null);
const nearby = [{npc:a,x:0,z:0},{npc:d,x:1,z:0},{npc:c,x:2,z:0,talkT:3},{npc:b,x:3,z:0}];
assert.equal(localPair(localStory,nearby,place,intro.at,2.9),null);
const pair = localPair(localStory,nearby,place,intro.at,4.6);
assert.deepEqual(pair.map(x=>x.npc.uuid),[a.uuid,b.uuid]);
const tick = new SocialEngine({journal:localStory});
const meeting = tick.stepSocialTick({agents:pair,now:1,wallNow:intro.at,rng:()=>0}).encounters[0];
assert.equal(introduceNeighbour(localStory,meeting.li.npc,meeting.sp.npc,place,intro.at).from,a.uuid);
assert.equal(localStory.hasLocal(place,intro.at),false);
assert.equal(localStory.apply({...intro,to:c.uuid}),null);
assert.equal(localStory.apply({...intro,id:b.uuid,to:c.uuid}),null);
const loaded = citizenMemory(JSON.parse(JSON.stringify(localStory.snapshot())));
assert.ok(greet(loaded,b,60103).includes(a.displayName));
assert.equal(greet(loaded,b,60103,'Jongno'),'');
assert.equal(greet(loaded,c,60103),'');
loaded.apply({type:'talk',id:b.uuid,place,greeting:true,at:60104});
assert.ok(recallLine('who told you?',false,loaded.recall(b.uuid),null,60105,place).includes(a.displayName));
assert.ok(!greet(loaded,b,130000).includes(a.displayName));
assert.ok(!recallLine('who told you?',false,loaded.recall(b.uuid),null,100+TTL,place).includes(a.displayName));
assert.ok(!JSON.stringify(loaded.snapshot()).includes('private'));
assert.equal(first.apply({...intro,at:100+TTL}),null);
assert.equal(first.hasLocal(place,100+TTL),false);

// Compare only people within the existing radius. The established encounter,
// not the proposed pair, determines what the listener can recall.
const person = (id,fields) => ({
  uuid:'census:'+id, displayName:'Resident '+id,
  sim:{pop:'census',agent:id,household_id:id, ...fields}
});
const speaker=person(11,{workplace_id:85,home_building_id:91});
const family=person(12,{household_id:11,workplace_id:85});
const worker=person(13,{workplace_id:85});
const neighbour=person(14,{home_building_id:91});
const pupil=person(15,{school_id:'S1'}), schoolmate=person(16,{school_id:'S1'});
const colleague={...b,rel:[[a.uuid,'c',.75]]}, friend={...c,rel:[[a.uuid,'f',.75]]};
{
  const ask = r => rumourTurn('Do you believe this rumor?',r,true).line;
  const seed = (m,n) => m.apply({type:'seed',id:n.uuid,text,at:100});
  for (const [from,to,word] of [[speaker,family,'식구'],[speaker,worker,'더 알아보고'],
    [pupil,schoolmate,'더 알아보고'],[a,colleague,'같이 일'],[a,friend,'친구']]) {
    const m = citizenMemory();
    seed(m,from);
    const r = exchangeNews(m,from,to,101).r;
    assert.ok(ask(r).includes(word));
    assert.equal(ask(citizenMemory(m.snapshot()).heard(to.uuid,101)),ask(r));
    const second = exchangeNews(m,to,d,102).r;
    assert.match(ask(second),/건너들은/);
    assert.equal(second.tie,undefined,'a trusted source does not confer friendship on a stranger');
  }
  function meet(m,from,to,roll) {
    const engine = new SocialEngine({journal:m});
    engine.getEdge(from,to).affinity = 0;
    const agents = [from,to].map((npc,x) => ({npc,x,z:0}));
    engine.stepSocialTick({agents,now:1,wallNow:110,rng:()=>roll});
    return m.heard(to.uuid,110);
  }
  const m = citizenMemory();
  seed(m,a);
  assert.equal(meet(m,a,friend,0).tie,'friend');
  const other = citizenMemory();
  seed(other,a);
  exchangeNews(other,a,c,101);
  assert.equal(meet(other,c,d,.50),undefined);
  assert.equal(meet(m,friend,d,.50).hops,2);
  assert.equal(meet(m,d,e,.40),undefined);
  const id = friend.uuid;
  const hold = {type:'rumour',action:'hold',id,place,at:110,origin:a.uuid,received:110};
  m.apply({type:'talk',id,place,at:110});
  assert.equal(m.apply({...hold,received:109}),null);
  assert.equal(m.apply({...hold,origin:b.uuid}),null);
  assert.equal(m.apply({...hold,action:'report'}),null);
  assert.ok(m.apply({...hold,text:'private'}));
  assert.equal(m.apply(hold),null);
  const saved = JSON.stringify(m.snapshot());
  assert.ok(!saved.includes('private'));
  const restored = citizenMemory(JSON.parse(saved));
  assert.equal(meet(restored,friend,e,0),undefined);
  assert.equal(exchangeNews(restored,friend,e,111),null);
  assert.ok(exchangeNews(restored,d,e,111),'another branch of the story stays live');
  const report = {...hold,action:'report',at:60110};
  const now = report.at;
  assert.equal(restored.apply({...report,place:'Jongno'}),null);
  assert.equal(restored.apply({...report,at:now-1}),null);
  assert.equal(restored.apply({...report,at:100+TTL}),null);
  assert.equal(restored.reunionPicker(place,now)([{id:2}],new Set()).id,2);
  restored.apply({type:'seed',id,text:'Another story',at:130});
  assert.equal(exchangeNews(restored,friend,b,140).r.text,'Another story');
  const greet = near => promiseTurn('',true,restored.recall(id),now,place,near);
  assert.equal(greet(false),undefined);
  assert.ok(greet(true).line.includes(text));
  assert.equal(restored.apply(report).reported,true);
  assert.equal(citizenMemory(restored.snapshot()).apply(report),null);
  assert.equal(restored.reunionPicker(place,now),null);
  assert.equal(greet(true).action,'offer');
  for (let i = 0; i < 4; i++) restored.apply({type:'seed',id,text:'New '+i,at:now+i});
  assert.equal(restored.recall(id).news.length,3);
  assert.ok(restored.heard(id,now+4,text).hold.reported);
  assert.equal(restored.apply({type:'share',id,to:b.uuid,text,at:now+4}),null);
  assert.equal(restored.heard(id,100+TTL,text),undefined);
}
// One local exception to a promise. The player chooses after the reunion,
// then the next qualifying encounter spends the grant atomically.
{
  const id = b.uuid, packet = {id,place,origin:a.uuid,received:120};
  const choice = {type:'rumour',...packet,action:'allowOne',at:62000};
  const msg = {type:'confide',...packet,to:c.uuid,name:b.displayName,tie:'friend',at:63000};
  const m = citizenMemory();
  m.apply({type:'seed',id:a.uuid,text,at:100});
  exchangeNews(m,a,b,120);
  m.apply({type:'talk',id,place,at:121});
  m.apply({type:'rumour',...packet,action:'hold',at:122});
  assert.equal(m.apply(choice),null);
  assert.ok(m.apply({...choice,action:'report',at:61000}));
  assert.equal(m.apply({...choice,at:60999}),null);
  assert.equal(m.apply({...choice,place:'Jongno'}),null);
  assert.equal(m.apply({...choice,received:119}),null);
  assert.equal(m.apply(msg),null);
  assert.ok(m.apply(choice));
  assert.equal(m.apply(choice),null);
  for (const words of ['아직은 옮기지 말아 주세요', "Please don't pass it on yet"]) {
    const story = m.heard(id,choice.at,text);
    assert.equal(rumourTurn(words,story,false).rumour,undefined);
    assert.equal(rumourTurn(words,story,place).rumour,'cancelOne');
  }
  assert.ok(m.apply({...choice,action:'cancelOne',at:62001}));
  assert.equal(m.apply(msg),null);
  assert.equal(m.apply(choice),null,'an older grant cannot undo a cancellation');
  m.apply({type:'seed',id,text:'Another headline',at:62002});
  assert.ok(m.apply({...choice,at:62003}));
  const saved = JSON.stringify(m.snapshot());
  const load = () => citizenMemory(JSON.parse(saved));
  const r = load();
  assert.equal(r.apply({...msg,tie:'cow'}),null);
  assert.equal(r.apply({...msg,place:'Jongno'}),null);
  assert.equal(r.apply({...msg,to:a.uuid}),null);
  assert.equal(r.apply({...msg,at:100+TTL}),null);
  assert.equal(r.apply({...msg,origin:c.uuid}),null);
  assert.equal(r.apply({...msg,type:'share',text}),null);
  const actor = {npc:b,x:0,y:0,z:0};
  const peer = {npc:{...c,rel:[[id,'f',.8]]},x:2,y:0,z:0};
  for (const patch of [{x:5},{y:4},{xg:1},{npc:c},{npc:{...peer.npc,age:17}}])
    assert.equal(confideOnce(r,actor,{...peer,...patch},place,msg.at),undefined);
  assert.equal(r.heard(c.uuid,msg.at),undefined);
  const sent = confideOnce(r,peer,actor,place,msg.at);
  assert.equal(sent.hold.one,'received');
  assert.equal(sent.hops,2);
  assert.equal(sent.until,100+TTL);
  assert.equal(sent.text,text,'the permission is pinned to a single story');
  assert.match(promiseTurn('',true,r.recall(c.uuid),msg.at,place,true).line,/귀띔/);
  assert.equal(promiseTurn('',true,r.recall(c.uuid),msg.at,place,false),undefined);
  assert.equal(r.heard(d.uuid,msg.at),undefined);
  const again = citizenMemory(JSON.parse(JSON.stringify(r.snapshot())));
  assert.equal(again.heard(id,msg.at,text).hold.one,'sent');
  assert.deepEqual(again.heard(c.uuid,msg.at),sent);
  assert.equal(again.apply({...msg,to:d.uuid}),null);
  assert.equal(again.apply({...choice,at:64000}),null);
  assert.equal(again.apply({type:'share',id:c.uuid,to:d.uuid,at:64000}),null);
  assert.equal(again.apply({...choice,id:c.uuid,received:msg.at,at:130000}),null);
  // A full inbox with three promises must leave the grant available.
  const full = load();
  for (let i=0;i<3;i++) {
    const origin = 'other'+i, at = 300+i;
    full.apply({type:'seed',id:origin,text:'other'+i,at});
    full.apply({type:'share',id:origin,to:c.uuid,at});
    full.apply({type:'rumour',id:c.uuid,action:'hold',origin,place,received:at,at});
  }
  assert.equal(full.apply(msg),null);
  assert.ok(full.apply({...msg,to:d.uuid}));
}
const prepare = n => {
  const m=citizenMemory();
  m.apply({...start,id:n.uuid});
  m.apply({type:'talk',id:n.uuid,place,at:60100,greeting:true});
  return m;
};
const positions=[speaker,neighbour,worker,family].map((npc,x)=>({npc,x,z:0}));
const waiting=prepare(speaker);
// The social tick can pick a different pair from the shortlist. Both paths,
// including the lighter passing wave, must leave a pedestrian free to cross.
for (const state of [{y:12},{xg:1},{_crossWalk:true},{ab:1},{kdT:2},{y:.55}]) {
  const actors = [a,colleague,c].map((npc,x) => ({npc,x,y:0,z:0,gu:place}));
  Object.assign(actors[1],state);
  const target = state.y === .55 ? 1 : 2;
  const m = prepare(a);
  assert.equal(localPair(m,actors,place,60101,4.5)[1],actors[target]);
  const e = new SocialEngine({journal:m}).stepSocialTick({
    agents:actors,natural3d:1,now:5,wallNow:60101,rng:()=>0
  }).encounters[0];
  assert.equal(e.li,actors[target]);
  assert.equal(stepNeighborGreeting(actors,6,1/60),1);
  assert.equal(actors[0].grW,actors[target]);
  assert.equal(greetingWitness(m,actors,actors[0],{x:0,y:0,z:0},60101),actors[target].npc.uuid);
}
// An agreed appointment holds the actual actor, not other waiting
// pedestrians. No phantom exchange, cooldown or affinity for either order.
for (const i of [0,1]) {
  const actors = [a,b,c].map((npc,x) => ({npc,x,z:0,wt:20}));
  const held = actors[i], social = new SocialEngine();
  held.meetUntil = 20;
  const tick = {agents:actors,natural3d:1,todHour:19.9,now:10};
  const [talk] = social.stepSocialTick(tick).encounters;
  assert.equal(talk.sp,actors[1-i]);
  assert.equal(talk.li,actors[2]);
  assert.equal(social.edges.size,1);
  assert.equal(social.feed.length,1);
  if (i) delete held.meetUntil;
  else held.wt = 0;
  held.chatGap = 1.2;
  assert.equal(social.stepSocialTick({...tick,now:10.25}).encounters.length,0,'a farewell cannot start a second conversation');
  assert.equal(social.edges.size,1);
  held.chatGap = 0;
  assert.equal(social.stepSocialTick({...tick,now:11}).encounters[0].li,actors[1]);
}
assert.equal(localPair(waiting,positions,place,60102,3)[1].npc,family);
assert.equal(localPair(waiting,positions,place,60102,2)[1].npc,worker);
assert.equal(localPair(waiting,positions,place,60102,1)[1].npc,neighbour);
assert.equal(introductionTie(person(1,{household_id:0}),person(2,{household_id:0})),'nb');
assert.equal(introductionTie(speaker,{...family,sim:{...family.sim,pop:'other'}}),'nb');
assert.equal(introductionTie(speaker,neighbour),'nb');
for (const [source,recipient,tie,word] of [
  [speaker,family,'fam','가족'], [speaker,worker,'cow','건물'],
  [pupil,schoolmate,'sch','학교'], [a,colleague,'colleague','동료'], [a,friend,'friend','친구']
]) {
  const m=prepare(source);
  const tip=introduceNeighbour(m,recipient,source,place,60102);
  assert.equal(tip.tie,tie);
  assert.equal(tip.from,source.uuid);
  const notice={type:'notice',place,id:recipient.uuid,at:60103};
  assert.equal(m.apply({...notice,at:60101}),null);
  assert.equal(m.apply({...notice,place:'Jongno'}),null);
  assert.equal(m.apply({...notice,at:100+TTL}),null);
  assert.ok(streetIntroduction(m.apply(notice)).includes(source.displayName));
  const saved=citizenMemory(JSON.parse(JSON.stringify(m.snapshot())));
  assert.equal(saved.apply(notice),null);
  assert.ok(greet(saved,recipient,60104).includes(source.displayName));
  const record=saved.recall(recipient.uuid);
  assert.equal(record.visits,0);
  for(const q of ['두 분은 무슨 사이예요?', 'How do you know each other?'])
    assert.ok(recallLine(q,false,record,null,60105,place).includes(word));
  assert.equal(recallLine('어떤 관계?',false,record,null,60105,'Jongno'),'');
  assert.ok(recallLine('소문 누구한테 들었어?',false,record,news,60105,place).includes(text));
  assert.ok(!JSON.stringify(record.tip).includes('household_id'));
}
const old=prepare(speaker);
old.apply({...intro,id:speaker.uuid,to:neighbour.uuid,tie:'untrusted'});
assert.equal(old.recall(neighbour.uuid).tip.tie,'nb');
old.apply({type:'talk',id:neighbour.uuid,at:60103,place});
assert.equal(old.apply({type:'notice',id:neighbour.uuid,at:60104,place}),null);

const events = new EventTarget();
let saves=0, queued=0, snapshot;
events.requestIdleCallback=()=>++queued;
events.cancelIdleCallback=()=>{};
const store=memoryStorage('test',()=>snapshot,(_,s)=>{snapshot=s;saves++},events);
const local=store.reload();
for (const at of [100,200,60200]) local.apply({type:'talk',id:a.uuid,at,place:at > 60000 ? 'Jongno' : 'Mapo',text:'private'});
assert.equal(local.recall(a.uuid).visits,2);
assert.ok(recallLine('',true,local.recall(a.uuid),null,122200).includes('Jongno'));
assert.ok(recallLine('remember me?',false,local.recall(a.uuid),null,60201).includes('Mapo'));
assert.equal(queued,1);
assert.equal(saves,0);
events.dispatchEvent(new Event('koop:body-save'));
assert.equal(saves,1);
assert.ok(!JSON.stringify(snapshot).includes('private'));
assert.equal(store.reload().recall(a.uuid).visits,2);
snapshot=null;
assert.equal(store.reload().recall(a.uuid),undefined);
store.dispose();
// A failed idle write remains pending for a body switch or a page flush.
{
  const target = new EventTarget();
  let idle, attempts = 0, committed;
  target.requestIdleCallback = callback => { idle = callback; return 1; };
  target.cancelIdleCallback = () => { idle = null; };
  const book = memoryStorage('try-again', () => committed, (_, value) => {
    if (++attempts === 1) return false;
    if (attempts === 2) throw new DOMException('Storage full', 'QuotaExceededError');
    committed = value;
  }, target);
  const notes = book.reload();
  notes.apply({type:'talk',id:a.uuid,at:100,place:'Mapo'});
  idle();
  assert.equal(idle, null);
  const leave = () => target.dispatchEvent(new Event('koop:body-save', { cancelable:true }));
  assert.equal(leave(), false);
  assert.equal(committed, undefined);
  assert.equal(notes.recall(a.uuid).visits, 1);
  assert.equal(leave(), true);
  assert.equal(book.reload().recall(a.uuid).visits, 1);
  target.dispatchEvent(new Event('pagehide'));
  assert.equal(attempts, 3);
  book.dispose();
}
for(let i=0;i<10000;i++) j.apply({type:'talk',id:'p'+i,at:i+1,place:'Seoul'});
assert.equal(j.snapshot().people.length,MAX_PEOPLE);
assert.equal(j.recall('p0'),undefined);
// A local walk and a community visit can have the same agent number.
// Only the local promise survives a reload or leaving the community.
{
  const at = Date.parse('2026-12-30T13:00:00+09:00'), local = 'sim:56576', guest = 'nsim:884:0';
  const home = citizenMemory(), away = home.forCitizen({uuid:guest,sim:{nsim:true}});
  const keep = (journal,id) => {
    journal.apply({type:'talk',id,place,at:at-TTL-90000});
    for (const [action,t] of [['offer',at-TTL-2],['agree',at-TTL-1],['answer',at-1]])
      journal.apply({type:'promise',action,id,place,at:t});
    return journal.recall(id)?.promise?.phase;
  };
  assert.equal(keep(home,guest),undefined);
  assert.equal(keep(home,local),'kept');
  assert.equal(keep(away,guest),'kept');
  assert.equal(away.recall(local),undefined);
  const saved = citizenMemory(home.snapshot());
  assert.equal(saved.recall(local).promise.phase,'kept');
  assert.equal(saved.recall(guest),undefined);
  home.leaveCommunity();
  assert.equal(home.forCitizen({uuid:guest,sim:{nsim:true}}).recall(guest),undefined);
  assert.equal(home.recall(local).promise.phase,'kept');
}
// Cross midnight in Korea, even across a year boundary. Use the actual event
// and dialogue adapters without waiting for a wall clock or a rendering tick.
{
  const id = a.uuid, at = Date.parse('2026-12-31T23:59:30+09:00');
  const midnight = at + 30000;
  let book = citizenMemory();
  const record = () => book.recall(id);
  const plan = (action,time,district=place) => book.apply({type:'promise',action,id,place:district,at:time,text:'private'});
  const line = (text,time,near=true,district=place) => promiseTurn(text,!text,record(),time,district,near);
  assert.equal(plan('offer',at),null);
  book.apply({type:'talk',id,place,at:at-60000});
  assert.equal(line('',at-1),undefined);
  assert.equal(line('',at,false),undefined);
  assert.equal(line('',at,true,'Jongno'),undefined);
  assert.equal(line('',at).action,'offer');
  assert.equal(plan('offer',at).phase,'offered');
  assert.equal(plan('offer',at),null);
  assert.equal(line('좋아요 말고 다른 답은?',at),undefined);
  assert.equal(line('좋아요!',at,false),undefined);
  assert.equal(line('Maybe later',at).action,'decline');
  const proposal = book.snapshot();
  assert.equal(plan('decline',at+1).phase,'declined');
  assert.equal(plan('agree',at+2),null);
  assert.equal(plan('offer',at+10*TTL),null);
  book = citizenMemory(book.snapshot());
  assert.equal(promiseReplies(record().promise,midnight-1,place),undefined);
  assert.equal(plan('invite',midnight-1),null);
  assert.equal(line('',midnight),undefined);
  const choices = promiseReplies(record().promise,midnight,place);
  assert.equal(choices,promiseReplies(record().promise,midnight+1,place));
  assert.equal(line(choices[0],midnight,false),undefined);
  assert.equal(line(choices[0],midnight,true,'Jongno'),undefined);
  assert.equal(line('Shall we start our greeting tomorrow?',midnight).action,'invite');
  assert.equal(plan(line(choices[0],midnight).action,midnight).phase,'agreed');
  assert.equal(plan('invite',midnight+1),null);
  assert.equal(plan('answer',midnight+1),null);
  assert.equal(plan('answer',midnight+TTL).phase,'kept');
  book = citizenMemory(proposal);
  assert.equal(plan('agree',at+600000),null);
  assert.equal(plan('agree',at-1),null);
  assert.equal(plan('agree',at,'Jongno'),null);
  assert.equal(line('Yes!',at).action,'agree');
  assert.equal(plan(line('좋아요',at+1).action,at+1).phase,'agreed');
  assert.equal(plan('agree',at+2),null);
  assert.equal(plan('wave',midnight-1),null);
  assert.equal(plan('answer',midnight-1),null);
  assert.match(line('우리 약속',at+2).line,/내일부터/);
  const agreed = JSON.parse(JSON.stringify(book.snapshot()));
  assert.ok(!JSON.stringify(agreed).includes('private'));
  assert.equal(plan('wave',midnight,'Jongno'),null);
  assert.equal(line('파이팅!',midnight,false),undefined);
  assert.equal(line('파이팅!',midnight,true,'Jongno'),undefined);
  assert.equal(plan('answer',midnight,'Jongno'),null);
  assert.match(line('',midnight).line,/오늘도/);
  assert.equal(plan('wave',midnight).wave,midnight);
  book = citizenMemory(book.snapshot());
  assert.equal(plan('wave',midnight+1),null);
  assert.equal(plan('answer',midnight-1),null);
  assert.equal(record().visits,1);
  assert.equal(line('Let’s go!',midnight+1).action,'answer');
  assert.equal(plan(line('파이팅!',midnight+1).action,midnight+1).phase,'kept');
  assert.equal(plan('answer',midnight+2),null);
  const kept = book.snapshot();
  assert.equal(plan('lead',midnight),null);
  assert.equal(line('오늘도?',midnight+2,false),undefined);
  assert.equal(line('손인사',midnight+2,true,'Jongno'),undefined);
  assert.equal(line('오늘도 바빠요?',midnight+2),undefined);
  assert.equal(promiseReplies(record().promise,midnight+2,'Jongno'),undefined);
  assert.equal(plan(line('Ready?',midnight+2).action,midnight+2).style,'lead');
  assert.equal(plan('wave',midnight+3),null);
  book = citizenMemory(JSON.parse(JSON.stringify(book.snapshot())));
  assert.match(streetPromise(plan('wave',midnight+TTL)),/먼저/);
  assert.match(line('',midnight+TTL).line,/받을 차례/);
  assert.match(line('오늘도?',midnight+TTL+1).line,/파이팅/);
  assert.equal(plan('lead',midnight+TTL+2),null);
  const wave = line('Wave',midnight+TTL+3);
  assert.equal(wave.action,line('손인사',midnight+TTL+3).action);
  assert.equal(plan(wave.action,midnight+TTL+3).style,'quiet');
  book = citizenMemory(JSON.parse(JSON.stringify(book.snapshot())));
  assert.equal(streetPromise(plan('wave',midnight+2*TTL)),'');
  assert.match(line('',midnight+2*TTL).line,/손을 흔/);
  const [resume] = promiseReplies(record().promise,midnight+2*TTL,place);
  assert.equal(plan(line(resume,midnight+2*TTL+1).action,midnight+2*TTL+1).style,'cheer');
  assert.match(streetPromise(plan('wave',midnight+3*TTL)),/파이팅/);
  assert.equal(book.snapshot().people.length,1);
  book = citizenMemory(kept);
  assert.equal(record().promise.style,undefined);
  assert.match(streetPromise(plan('wave',midnight+4*TTL)),/파이팅/);
  assert.equal(book.active(midnight),null);
  assert.equal(book.hasLocal(place,midnight),false);
  assert.equal(plan(line('약속 취소',midnight+5*TTL).action,midnight+5*TTL).phase,'declined');
  assert.equal(plan('wave',midnight+6*TTL),null);
  book = citizenMemory(agreed);
  assert.ok(plan('wave',midnight+3*TTL-1));
  assert.equal(plan('wave',midnight+3*TTL),null);
  assert.equal(plan('answer',midnight+3*TTL),null);
  assert.equal(promiseHint(record().promise,midnight+3*TTL),'');
  // A single nearby witness remembers a greeting, never its words or source.
  book = citizenMemory(agreed);
  const speaker = {npc:a,x:1,y:0,z:0}, player={x:0,y:0,z:0};
  const neighbour = {npc:b,x:2,y:0,z:0}, other = {npc:c,x:3,y:0,z:0};
  const choose = (...people) => greetingWitness(book,people,speaker,player,midnight);
  assert.equal(choose(speaker,{...other,x:-4},{...neighbour,y:5}),undefined);
  assert.equal(choose({...other,npc:{...c,age:16}},{...neighbour,talkT:1}),undefined);
  const to = choose(other,neighbour);
  assert.equal(to,b.uuid);
  const answered = {type:'promise',action:'answer',id,to,place,at:midnight};
  assert.equal(book.apply(answered).phase,'kept');
  assert.equal(book.apply({...answered,to:c.uuid}),null);
  assert.equal(book.recall(c.uuid),undefined);
  assert.equal(choose(other,neighbour),c.uuid);
  // The actual witness may wave on a later pass. An overlap at work or
  // school does not prove that the two know one another.
  for (const [tie,word] of [['fam','식구'],['colleague','동료'],['friend','친구'],['cow','파이팅'],['sch','파이팅'],['private','파이팅']]) {
    const m = citizenMemory(agreed);
    m.apply({...answered,tie,name:'private',text:'private'});
    const wave = {type:'waveBack',id:to,place,at:midnight+60000};
    assert.equal(m.apply({...wave,at:wave.at-1}),null);
    assert.equal(m.apply({...wave,place:'Jongno'}),null);
    assert.equal(m.apply({...wave,at:midnight+TTL}),null);
    const saved = citizenMemory(JSON.parse(JSON.stringify(m.snapshot())));
    const response = saved.apply(wave);
    assert.ok(witnessLine(response).includes(word));
    assert.ok(!JSON.stringify(response).includes('private'));
    assert.equal(Object.hasOwn(response,'from'),false);
    const resumed = citizenMemory(JSON.parse(JSON.stringify(saved.snapshot())));
    assert.equal(resumed.apply({...wave,at:wave.at+1}),null);
    assert.equal(resumed.recall(to).visits,0);
    assert.equal(promiseTurn('',true,resumed.recall(to),wave.at,place,true).witness,true);
    assert.equal(resumed.active(wave.at),null);
  }
  // An unrelated introduction cannot override the first greeting, even if
  // the player opens this person's chat from the list while still far away.
  book.apply({type:'talk',id:d.uuid,at:midnight-60000,place,comforted:true});
  book.apply({type:'talk',id:d.uuid,at:midnight,place,greeting:true});
  const source = {npc:d,x:1,y:0,z:0};
  assert.equal(localPair(book,[source,neighbour,other],place,midnight+1,4.5)[1],other);
  assert.equal(introduceNeighbour(book,d,b,place,midnight+1),null);
  assert.ok(introduceNeighbour(book,d,c,place,midnight+1));
  book = citizenMemory(JSON.parse(JSON.stringify(book.snapshot())));
  const witness = book.recall(to);
  assert.deepEqual(witness.cheer,{at:midnight,place});
  assert.equal(promiseTurn('',true,witness,midnight,'Jongno',true),undefined);
  assert.equal(promiseTurn('',true,witness,midnight,place,false),undefined);
  assert.equal(promiseTurn('',true,witness,midnight+TTL,place,true),undefined);
  assert.match(promiseTurn('',true,witness,midnight+1,place,true).line,/덩달아/);
  book.apply({type:'talk',id:to,place,at:midnight+1,greeting:true,deferCheer:true});
  book = citizenMemory(JSON.parse(JSON.stringify(book.snapshot())));
  assert.equal(promiseTurn('',true,book.recall(to),midnight+2,place,true).witness,true);
  book.apply({type:'talk',id:to,place,at:midnight+2,greeting:true});
  assert.equal(book.recall(to).cheer,undefined);
  assert.equal(book.active(midnight+3),null);
  agreed.people[0].promise = {phase:'invented',at,place};
  assert.equal(citizenMemory(agreed).recall(id).promise,undefined);
  assert.equal(citizenMemory().recall(id),undefined);
  book = citizenMemory();
  book.apply({type:'talk',id,place,at:at-60000,comforted:true});
  assert.equal(line('',at),undefined); // Preserve the original thanks and local introduction.
}

// A refresh can give one free slot to somebody with unfinished local business.
// Keep the worker's original order intact for everyone else.
{
  const now = Date.parse('2026-12-18T12:00:00+09:00');
  const record = (id,phase,days,wave=0) => ({
    id:'census:'+id, visits:2, place, last:now-days*TTL, news:[],
    promise:{phase,at:now-days*TTL,place,wave}
  });
  const pending = record(52,'agreed',2);
  const people = [
    record(11,'kept',4), record(12,'agreed',1,now-50), record(13,'agreed',0),
    record(14,'declined',1), record(15,'agreed',4), pending,
    {...pending,id:'sim:53'}, {...pending,id:'census:054'}
  ];
  const book=citizenMemory({version:1,people});
  const rows=[12,13,14,15,53,54,11,52,55].map(id=>({id,household:id===52||id===55?7:6}));
  const first=book.reunionPicker(place,now,false), used=new Set();
  assert.equal(first(rows.slice(0,6),used),undefined);
  assert.equal(first(rows,used).id,52);
  used.add(52);
  assert.equal(first(rows,used),undefined);
  assert.equal(first([...rows],used),undefined);
  assert.equal(book.reunionPicker(place,now,false)(rows,used).id,11);
  assert.equal(book.reunionPicker('Jongno',now,false),null);
  assert.equal(book.reunionPicker(place,now-5*TTL,false),null);
  const weekend=book.reunionPicker(place,now,true);
  assert.equal(weekend(rows,new Set()).id,52);
  assert.equal(weekend([{id:55,household:7}],used),undefined);
  assert.equal(weekend(rows,used).id,55);
  assert.deepEqual(rows.map(r=>r.id),[12,13,14,15,53,54,11,52,55]);
  const greeting=activity=>promiseTurn('',true,pending,now,place,true,activity).line;
  assert.match(greeting('lunch_local'),/점심/);
  assert.match(greeting('commute_transit'),/오가는 길/);
  assert.match(greeting('errand_shop'),/볼일/);
  assert.equal(greeting('lunch_local'),streetPromise(pending.promise,'lunch_local'));
  const close=citizenMemory();
  const receiver={id:'census:22',news:[],cheer:{at:now,place}};
  const heard=citizenMemory({version:1,people:[receiver]});
  assert.equal(heard.reunionPicker(place,now,false)([{id:22}],new Set()).id,22);
  assert.equal(heard.reunionPicker(place,now+TTL,false),null);
  assert.ok(heard.apply({type:'waveBack',id:receiver.id,place,at:now+60000}));
  assert.equal(heard.reunionPicker(place,now+60001,false),null);
  close.apply({type:'talk',id:'census:9',place,at:now,comforted:true});
  assert.equal(close.reunionPicker(place,now+59999,false),null);
  assert.equal(close.reunionPicker(place,now+60000,false)([{id:9}],new Set()).id,9);
}
// First pass: an unseen greeting loses the bubble. Second pass: the citizen
// is still scheduled nearby and the player can answer a previously seen wave.
{
  const now = Date.parse('2026-12-18T12:00:00+09:00'), id = 'census:52';
  const rows = [{id:999},{id:52}];
  let book = citizenMemory();
  const person = () => book.recall(id);
  const reload = () => { book = citizenMemory(JSON.parse(JSON.stringify(book.snapshot()))); };
  const meet = (at, gu = place, reserved = new Set()) =>
    book.reunionPicker(gu,at,false)?.(rows,reserved)?.id;
  const approach = at => promiseWelcome(person().promise,place,at,'lunch_local');
  const act = (action,at) => book.apply({type:'promise',action,id,place,at});
  book.apply({type:'talk',at:now-TTL-60000,id,place});
  assert.equal(meet(now-TTL),undefined);
  assert.ok(act('offer',now-TTL));
  assert.ok(act('agree',now-TTL+1));
  assert.equal(meet(now),52);
  const hidden = approach(now);
  assert.match(hidden.line,/점심/);
  reload();
  assert.equal(person().promise.wave,0);
  const visible = approach(now+250);
  assert.deepEqual(visible,hidden);
  assert.ok(book.apply({...visible.event,id,at:now+250}));
  reload();
  const later = now+60250;
  assert.equal(meet(later-1),undefined);
  assert.equal(meet(later,'Jongno'),undefined);
  assert.equal(meet(later,place,new Set([52])),undefined);
  assert.equal(meet(later),52);
  assert.equal(approach(later),undefined);
  assert.equal(meet(now+3*TTL),undefined);
  const [reply] = promiseReplies(person().promise,later,place);
  const answer = promiseTurn(reply,false,person(),later,place,true);
  assert.equal(act(answer.action,later).phase,'kept');
  reload();
  assert.equal(meet(later+60000),undefined);
  assert.equal(act(answer.action,later+60000),null);
  assert.equal(act('quiet',later+60001).style,'quiet');
  const silent = approach(now+TTL);
  assert.equal(silent.line,'');
  assert.ok(book.apply({...silent.event,id,at:now+TTL}));
  assert.equal(approach(now+TTL+1),undefined);
}
// A saved resident and visitors with a reused server ID must never share
// an incident. React within this visit, including after an apology.
{
  const guest = 'nsim:44:0', twin = 'nsim:44:1', me = 'street:44';
  let disk = { [guest]:['x','',Date.now()], [me]:['j','',Date.now()] }, writes = 0;
  const deeds = streetDeeds(() => structuredClone(disk), d => { disk = structuredClone(d); writes++; });
  assert.equal(deeds.get(guest),undefined);
  assert.equal(deeds.get(me)[0],'j');
  deeds.note(twin,'x');
  assert.ok(fear(deeds.get(twin),10,10));
  assert.equal(deeds.note(twin,'b'),undefined);
  const stamp = deeds.note(guest,'b');
  const apology = settleBump({ stamp },deeds.get(guest),0);
  deeds.set(guest,apology.record);
  assert.equal(deeds.get(guest)[1],'sorry');
  assert.equal(writes,0);
  deeds.note(me,'w');
  assert.deepEqual(Object.keys(disk),[me]);
  deeds.leaveCommunity();
  assert.equal(deeds.get(guest),undefined);
  assert.equal(fear(deeds.get(twin),10,10),0);
  assert.equal(deeds.get(me)[0],'w');
  deeds.note(guest,'j');
  disk = {};
  deeds.reload();
  assert.equal(deeds.get(me),undefined);
  assert.equal(deeds.get(guest),undefined);
  for (let i = 0; i < 205; i++) deeds.note('nsim:'+i+':0','h');
  assert.equal(deeds.get('nsim:0:0'),undefined);
  assert.equal(deeds.get('nsim:204:0')[0],'h');
  assert.equal(writes,1);
}
// Only the affected, nearby pedestrian can receive this check-in, and only once.
{
  const hit = {id:a.uuid, hit:50, stamp:8500, before:.1, after:.09};
  const actor = {npc:a, bkT:50, x:1, y:3, z:1}, p = {x:2,y:3,z:1};
  assert.ok(canApologize(hit,actor,p,56.9));
  for (const t of [49,57]) assert.ok(!canApologize(hit,actor,p,t));
  for (const change of [{npc:b},{npc:{...a,age:18}},{bkT:51},{xg:1},{_crossWalk:true},
    {hl:1},{ab:1},{sit:1},{y:6},{x:7}])
    assert.ok(!canApologize(hit,{...actor,...change},p,51));
  assert.ok(!canApologize(null,actor,p,51));
  const old = ['b','',hit.stamp], reply = settleBump(hit,old,.09);
  assert.deepEqual(reply,{affinity:.1,record:['b','sorry',hit.stamp]});
  assert.equal(old[1],'');
  for (const held of [reply.record,['b','',hit.stamp+1],['j','',hit.stamp],['x','',hit.stamp],undefined])
    assert.deepEqual(settleBump(hit,held,.15),{affinity:.15,record:null});
  assert.equal(settleBump({...hit,before:0,after:0},old,0).affinity,0);
}
console.log('Citizen memory, rumour relay, storage and bounds passed');
