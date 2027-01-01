import assert from 'node:assert/strict';
import { bondStatus, conversationMood, finishFriendWalk, bondGreeting, inviteOnFoot, acknowledgeHello } from '../public/npc/bond-greeting.js';
import { citizenMemory } from '../public/npc/citizen-memory.js';
import { canPauseForChat } from '../public/npc/citizen-ties.js';
import { bondMenu, bondTurn, canWaitHere } from '../public/npc/social-life.js';

const noon = Date.parse('2026-03-10T12:00:00+09:00'), day = 86400000;
const A = {id:'named',age:32,near:true,place:'마포구',at:noon,outgoing:0};
const B = {...A,id:'census:72',outgoing:1,at:noon+1000,hostHere:true};
const C = {...A,id:'census:102',at:noon+2000};
const cooling = {at:noon,status:'cooling',friends:true,trust:4};
assert.equal(bondStatus(cooling,noon+179999),'cooling');
assert.equal(bondStatus(cooling,noon+180000),'close');
assert.equal(bondStatus({...cooling,friends:false},noon+180000),'trusted');
assert.equal(bondStatus(cooling,noon-1),'new');
const reload = book => JSON.parse(JSON.stringify(book));
const actions = (book,c) => bondMenu(book,c)?.choices.map(o => o.action);
function event(book,c,action) {
  const {ref,revision,link,resume} = bondMenu(book,c);
  return {id:c.id,action,ref,revision,resume,from:link?.from,planAt:link?.ref};
}
function choose(book,c,action) {
  const input = reload(book);
  const res = bondTurn(book,c,event(book,c,action));
  assert.deepEqual(book,input,'the event reducer must not mutate the book');
  assert.ok(res,action);
  if (res.bond) book[c.id] = {bond:res.bond};
  if (res.note) book[res.from] = {bond:res.note};
  return res;
}
for (const patch of [{age:18},{near:false},{place:''},{id:''},{self:A.id},{at:NaN}]) {
  assert.equal(bondMenu({}, {...A,...patch}),undefined);
}
for (const patch of [{ab:true},{xg:true},{_crossWalk:true},{hl:true},{cmp:1},{isCrowd:true},
  {_escort:true},{dgT:1},{kdT:1},{wt:2},{st:{}},{talkT:1},{activity:'commute_transit'}])
  assert.ok(!canWaitHere({activity:'park_leisure',...patch}));
assert.ok(canWaitHere({activity:'park_leisure'}));
const adult = {npc:{age:35,uuid:'census:7'},activity:'errand_shop',isCrowd:true};
assert.ok(canPauseForChat(adult));
for (const uuid of ['sim:1045','nsim:130:2','ab3db5a4']) {
  const npc={age:31,uuid,plan:[[0,24,'lunch_local','leisure']],anchors:{home:{label:'집'}}};
  assert.ok(canPauseForChat({...adult,npc}));
  assert.ok(!canPauseForChat({...adult,npc,activity:'commute_transit'}));
  assert.ok(!canPauseForChat({...adult,npc:{...npc,age:17}}));
  assert.ok(!canPauseForChat({...adult,npc,_crossWalk:true}));
  assert.ok(!canPauseForChat({...adult,npc:{...npc,syntheticChildCompanion:true}}));
}
for (const patch of [{_crossWalk:true},{xg:1},{sit:true},{st:{}},{_escort:true},{_rd:true},{cmp:1},
  {activity:'commute_transit'},{activity:'work_focus'},{npc:{...adult.npc,age:18}},{npc:{age:35,uuid:'extra'}}])
  assert.ok(!canPauseForChat({...adult,...patch}));

// A missed reply must not come back as a compliment on the street or card.
// Re-enter the same book through saved turns, including after a KST date change.
{
  const book = {[A.id]:{bond:{friends:true,trust:5,at:noon-day}}};
  choose(book,A,'listen');
  choose(book,A,'quiet');
  const interrupted = reload(book);
  const miss = choose(book,A,'joke');
  assert.equal(miss.bond.trust,4);
  assert.deepEqual(bondGreeting(miss.bond,noon+179999,A.place),{quiet:true});
  for (const [delay,match] of [[180000,/아까/],[3*day,/지난번/]]) {
    const b = reload(book)[A.id].bond;
    const later = {...A,at:noon+delay};
    const hello = bondGreeting(b,later.at,A.place);
    assert.match(hello.line,match);
    assert.equal(hello.event.wave,false);
    acknowledgeHello(b);
    assert.equal(bondGreeting(b,later.at,A.place),undefined);
    assert.equal(bondMenu({[A.id]:{bond:b}},later).greeting,hello.line);
    assert.equal(actions(book,later).includes('listen'),delay >= day);
  }
  const next = {...A,outgoing:1,at:noon+3*day};
  assert.equal(choose(reload(book),next,'listen').bond.need,'joke','a closed exchange is over');
  assert.equal(bondGreeting(interrupted[A.id].bond,noon,A.place),undefined);
  const hello = bondGreeting(interrupted[A.id].bond,next.at,A.place);
  assert.match(hello.line,/마저/);
  assert.equal(hello.event.wave,false);
  assert.equal(bondMenu(interrupted,next).greeting,hello.line);
  // He starts work after offering to finish his story. A delayed tap is
  // not permission to replace the story with a different question.
  const calm = event(interrupted,next,'listen');
  for (const actor of [{activity:'commute_transit'}, {activity:'work_focus'}, {mo:-.1}, {sr:1}]) {
    const held = reload(interrupted);
    const busy = {...next,...conversationMood(actor)};
    const later = bondGreeting(held[A.id].bond,busy.at,busy.place,actor);
    assert.equal(later?.event, undefined, 'do not promise a reply or praise a missed joke');
    assert.match(bondMenu(held,busy).greeting,/다음에/);
    assert.equal(bondTurn(held,busy,calm),undefined);
    assert.equal(bondTurn(held,next,event(held,busy,'listen')),undefined);
    assert.deepEqual(held,interrupted);
    const calmAgain = {...next,...conversationMood({activity:'park_leisure',mo:.1})};
    assert.match(bondGreeting(held[A.id].bond,calmAgain.at,calmAgain.place,{activity:'park_leisure'}).line,/마저/);
    const heard = choose(held,calmAgain,'listen');
    assert.equal(heard.bond.need,'cheer');
    assert.equal(heard.bond.retry,true);
    assert.equal(choose(held,calmAgain,'cheer').bond.trust,6);
  }
  assert.equal(bondTurn(interrupted,{...next,at:noon+7*day},calm),undefined,'an expired offer is not a fresh request');
  const resumed = reload(interrupted);
  const answer = choose(resumed,next,'listen');
  assert.deepEqual([answer.bond.need,answer.bond.retry,answer.affinity],['cheer',true,0]);
  assert.equal(choose(reload(resumed),next,'joke').bond.status,'cooling');
  const repaired = choose(resumed,next,'cheer');
  assert.equal(repaired.bond.trust,6);
  assert.equal(bondGreeting(repaired.bond,next.at,A.place).event.wave,true);
  for (const [patch,want] of [[{busy:true},'quiet'],[{stressed:true},'quiet'],[{at:noon+7*day},'joke']]) {
    const fresh = choose(reload(interrupted),{...next,...patch},'listen');
    assert.equal(fresh.bond.need,want);
    assert.ok(!fresh.bond.retry);
  }
}

{
  // Leave before the first answer, with and without a walk still promised.
  const later = {...A,at:noon+day,outgoing:1};
  for (const walk of [false,true]) {
    const book = {[A.id]:{bond:{friends:true,trust:5,at:noon-day}}};
    if (walk) choose(book,{...A,support:true},'askQuiet');
    const open = choose(book,A,'listen').bond;
    assert.equal(open.need,'cheer');
    const after = reload(book);
    const view = bondMenu(after,later);
    assert.deepEqual(view.choices.slice(0,2).map(o=>o.action),['listen','support']);
    assert.match(view.choices[0].label,/마저/);
    const hello = bondGreeting(open,later.at,A.place);
    if (walk) assert.match(hello.line,/옆에/);
    else assert.equal(hello.line,view.greeting);
    const next = choose(after,later,'listen').bond;
    assert.equal(next.need,'cheer');
    assert.ok(!next.retry,'the first answer is still free');
    assert.equal(choose(after,later,'joke').bond.retry,true);
    const good = choose(after,later,'cheer').bond;
    assert.equal(good.trust,6);
    if (walk) assert.deepEqual(good.walk,open.walk);
    // Being supported in turn doesn't discharge my friend's request.
    const help = reload(book);
    assert.equal(choose(help,later,'support').support,true);
    const comfort = choose(help,{...later,support:true},'askCheer');
    assert.equal(comfort.received,true);
    assert.equal(bondMenu(help,later).resume,true);
    assert.equal(choose(help,later,'listen').bond.need,'cheer');
    const completed = choose(help,later,'cheer').bond;
    assert.equal(completed.helped,true);
    assert.ok(!actions(help,later).includes('support'));
    assert.equal(completed.walk.kind,'askCheer');
    const hurried = {...later,busy:true};
    const choices = bondMenu(reload(book),hurried).choices;
    assert.equal(choices[0].action,'support');
    assert.equal(choose(reload(book),hurried,'listen').bond.need,'quiet');
  }
}

for (const [context,need] of [[A,'cheer'],[B,'joke'],[{...B,busy:true},'quiet'],
  [{...B,raining:true},'cheer'],[{...B,stressed:true},'quiet'],[{...A,outgoing:-1},'quiet']]) {
  let book = {};
  assert.equal(choose(book,context,'listen').bond.need,need);
  // A clarification costs the first try. Closing the card cannot erase the hint
  // but keep the penalty, even on the first meeting after a weekend.
  const retryBook = reload(book);
  const hint = choose(retryBook,context,need === 'joke' ? 'quiet' : 'joke').line;
  assert.notEqual(hint,bondMenu(book,context).greeting);
  for (const days of [0,3]) {
    const saved = reload(retryBook);
    const later = {...context,at:context.at + days * day,busy:false,stressed:false};
    if (days) assert.equal(choose(saved,later,'listen').line,hint);
    assert.equal(bondMenu(reload(saved),later).greeting,hint);
    assert.equal(choose(saved,later,need).bond.status,'friendly');
  }
  // The request still stands even if the weather or the actor's mood changes.
  book = reload(book);
  const response = {...context,busy:!context.busy};
  const turn = event(book,response,need);
  const {bond,affinity} = choose(book,response,need);
  assert.equal(bond.status,'friendly');
  assert.ok(affinity > 0);
  assert.equal(bondTurn(book,response,turn),undefined,'duplicate response at the same timestamp');
  assert.ok(!actions(book,context).includes('listen'));
}

{
  const book = {};
  choose(book,A,'listen');
  const wrong = choose(book,A,'joke');
  assert.equal(wrong.bond.trust,0);
  assert.equal(wrong.bond.need,'cheer');
  assert.equal(choose(book,A,'quiet').bond.status,'cooling');
  assert.deepEqual(actions(book,{...A,at:noon+179999}),[]);
  assert.ok(!actions(book,{...A,at:noon+180000}).includes('listen'));
  assert.ok(!actions(book,{...A,at:noon+11*3600000}).includes('listen'));
  assert.ok(actions(book,{...A,at:noon+12*3600000}).includes('listen'),'KST midnight');
}
{
  const book = {};
  assert.ok(choose(book,A,'tease').affinity < 0);
  assert.deepEqual(actions(reload(book),A),['apology','space']);
  assert.equal(bondMenu(book,{...A,at:noon-1}),undefined);
  const wait = reload(book);
  assert.equal(choose(wait,A,'space').bond.status,'cooling');
  assert.deepEqual(actions(wait,A),[]);
  assert.equal(choose(book,A,'apology').affinity,0);
  assert.deepEqual(actions(book,A),['listen']);
  assert.deepEqual(actions(book,B),['listen','tease']);
}

const plan = {};
choose(plan,A,'listen');
choose(plan,A,'cheer');
choose(plan,A,'invite');
const initial = reload(plan);
assert.ok(!actions(plan,A).includes('pass'));
assert.ok(!actions(plan,A).includes('keep'));
assert.ok(!actions(plan,{...B,place:'종로구'}).includes('pass'));
assert.ok(!actions({},B).includes('pass'),'another body cannot receive this invitation');
assert.ok(!actions(plan,{...B,at:noon+day}).includes('pass'));
assert.deepEqual(actions(plan,{...A,at:noon+day}),['apology','decline']);
const pass = event(plan,B,'pass');
for (const patch of [{id:A.id},{ref:noon},{planAt:1},{from:C.id}])
  assert.equal(bondTurn(plan,B,{...pass,...patch}),undefined);
assert.equal(bondTurn(plan,B,{...pass,text:'discard-me'}).bond.receipt.kind,'joke');
assert.ok(!JSON.stringify(bondTurn(plan,B,{...pass,text:'discard-me'})).includes('discard-me'));
assert.equal(choose(plan,B,'pass').bond.receipt.from,A.id);
assert.equal(bondTurn(plan,B,pass),undefined);
assert.ok(!actions(plan,C).includes('pass'));
assert.ok(!actions(plan,{...A,place:'종로구'}).includes('keep'));
assert.equal(choose(plan,B,'find').pin,A.id);
assert.ok(!actions(plan,B).includes('note'));
const later = {...A,at:noon+3000}, mailed = reload(plan);
// An unrelated greeting must not turn yesterday's wrong answer into
// today's right one just because the weather changed.
for (const missed of [false,true]) {
  const rainy = {...B,at:B.at-3*day,raining:true}, held = reload(initial);
  const first = choose(held,rainy,'listen');
  const reply = missed ? choose(held,rainy,'joke') : first;
  const stale = event(held,B,'listen');
  const relay = choose(held,B,'pass');
  assert.equal(relay.bond.receipt.kind,'joke');
  assert.equal(relay.affinity,0);
  assert.equal(bondMenu(held,{...B,at:B.at-1}),undefined);
  assert.equal(bondTurn(held,B,stale),undefined);
  assert.equal(bondMenu(held,{...B,at:rainy.at+7*day}).resume,false);
  for (const direct of [true,false]) {
    const after = reload(held);
    if (direct) assert.equal(choose(after,later,'keep').bond.trust,4);
    else assert.equal(choose(after,{...B,hostHere:false},'note').note.trust,3);
    const now = {...B,at:later.at+1000};
    assert.equal(bondMenu(after,{...now,busy:true}).resume,false);
    assert.equal(bondMenu(after,now).resume,true);
    assert.equal(choose(after,now,'listen').line,reply.line);
    const answer = choose(after,now,'joke');
    if (missed) {
      assert.equal(answer.bond.status,'cooling');
      assert.equal(answer.affinity,-.03);
    } else {
      assert.equal(answer.bond.retry,true);
      assert.equal(choose(after,now,'cheer').affinity,.05);
    }
    assert.equal(bondMenu(after,{...now,at:now.at+day}).resume,false);
  }
}
// Laughing at a new joke does not answer the question from the rainy day.
{
  const rainy = {...B,raining:true,at:B.at-day};
  const book = {[B.id]:{bond:{at:rainy.at-day,trust:6,friends:true}}};
  choose(book,rainy,'listen');
  const hint = choose(book,rainy,'joke').line;
  choose(book,{...B,support:true},'askCheer');
  const upset = choose(reload(book),{...B,stressed:true},'tease').bond;
  assert.equal(upset.status,'hurt');
  assert.equal(upset.unfinished,undefined);
  assert.equal(choose(book,B,'tease').bond.unfinished?.at,rainy.at);
  const later = reload(book);
  assert.equal(choose(later,B,'listen').line,hint);
  const again = choose(later,B,'joke');
  assert.equal(again.bond.status,'cooling');
  assert.equal(again.affinity,-.03);
  assert.equal(again.bond.trust,5);
}

// Hosting a relay can postpone a friend's question, but must not replace it.
// Even a friendship decision after the delivery is not an answer.
for (const result of ['decline','keep','note','apology','accept','later']) {
  const deciding = result === 'accept' || result === 'later';
  const rainy = {...B,at:B.at-3*day,raining:true};
  const held = {[B.id]:{bond:{at:rainy.at-day,trust:deciding ? 4 : 6,friends:!deciding}}};
  choose(held,rainy,'listen');
  const hint = choose(held,rainy,'joke').line;
  if (!deciding) choose(held,{...B,support:true},'askCheer');
  choose(held,B,'invite');
  assert.equal(bondMenu(held,B).resume,false);
  const now = {...B,at:B.at+(result === 'apology' ? day : 2000)};
  if (result === 'decline' || result === 'apology') choose(held,now,result);
  else {
    choose(held,C,'pass');
    if (result === 'note') choose(held,{...C,hostHere:false},'note');
    else choose(held,now,'keep');
    if (deciding) {
      assert.equal(bondMenu(held,now).resume,false);
      choose(held,now,result);
    }
  }
  assert.equal(bondMenu(held,{...B,at:rainy.at+7*day}).resume,false);
  const saved = reload(held);
  assert.equal(saved[B.id].bond.unfinished?.at,rainy.at);
  assert.equal(saved[B.id].bond.unfinished?.retry,true);
  assert.equal(bondMenu(saved,now).resume,true);
  assert.equal(choose(saved,now,'listen').line,hint);
  const again = choose(saved,now,'joke');
  assert.equal(again.bond.status,'cooling');
  assert.equal(again.bond.trust,5);
  assert.equal(again.affinity,-.03);
}
const note = choose(mailed,{...B,hostHere:false},'note');
assert.ok(!actions(mailed,later).includes('keep'));
assert.equal(note.note.trust,3);
assert.ok(!actions(mailed,{...B,hostHere:false}).includes('note'));
const reunion = reload(plan);
const kept = choose(reunion,later,'keep');
assert.equal(kept.bond.status,'trusted');
assert.equal(kept.bond.trust,4);
assert.ok(!actions(reunion,later).includes('keep'));
assert.ok(!actions(reunion,later).includes('invite'));
assert.ok(!actions(reunion,{...B,hostHere:false}).includes('note'));
choose(initial,A,'decline');
assert.equal(bondTurn(initial,B,pass),undefined,'a cancellation invalidates stale UI');

const tomorrow = {...A,at:noon+day,outgoing:1};
const teased = reload(reunion);
assert.equal(choose(teased,tomorrow,'tease').bond.status,'trusted');
assert.equal(choose(reload(reunion),{...tomorrow,stressed:true},'tease').bond.status,'hurt');
choose(reunion,tomorrow,'listen');
choose(reunion,tomorrow,'joke');
assert.deepEqual(actions(reload(reunion),tomorrow),['accept','later']);
{
  const declined = reload(reunion);
  assert.equal(choose(declined,tomorrow,'later').bond.status,'trusted');
  const again = {...tomorrow,at:tomorrow.at + day};
  const midnight = tomorrow.at + day/2;
  assert.ok(!actions(declined,{...again,at:midnight-1}).includes('befriend'));
  assert.ok(actions(declined,{...again,at:midnight}).includes('befriend'));
  assert.ok(!actions(declined,again).includes('accept'));
  const stale = event(declined,again,'befriend');
  assert.equal(bondTurn(declined,tomorrow,stale),undefined);
  const legacy = reload(declined);
  delete legacy.named.bond.laterAt;
  choose(legacy,again,'listen');
  assert.equal(bondTurn(legacy,again,stale),undefined);
  choose(legacy,again,'joke');
  assert.ok(actions(legacy,again).includes('befriend'),'old saves at the trust cap can still opt in');
  assert.ok(!actions(legacy,again).includes('support'));
  const optIn = choose(legacy,again,'befriend');
  assert.equal(optIn.affinity,0);
  assert.equal(optIn.bond.status,'close');
  assert.equal(optIn.bond.laterAt,undefined);
  assert.ok(actions(legacy,again).includes('support'));
  assert.ok(!actions(legacy,again).includes('befriend'));
  const repair = {...again,stressed:true};
  choose(declined,repair,'tease');
  choose(declined,repair,'apology');
  assert.ok(!actions(declined,repair).includes('befriend'));
  choose(declined,repair,'listen');
  choose(declined,repair,'quiet');
  assert.ok(!actions(declined,repair).includes('accept'),'regaining trust never repeats a declined request');
  assert.ok(actions(reload(declined),repair).includes('befriend'));
}

// A returned greeting or a friend's invitation can win one already vacant
// sidewalk position, only while that resident's own timetable permits it.
{
  const host = {...A,id:'census:3'}, done = {...host,at:C.at};
  const book = {}, journal = citizenMemory(), rows = [{id:1},{id:2},{id:3}];
  const picker = (when=C.at,place=A.place,memory=book) => journal.reunionPicker(place,when,false,memory);
  const select = pick => pick?.(rows,new Set())?.id;
  for (const action of ['listen','cheer','invite']) choose(book,host,action);
  assert.equal(picker(),null);
  choose(book,B,'pass');
  assert.equal(picker(C.at,'종로구'),null);
  assert.equal(picker(noon+day),null);
  assert.equal(picker(noon),null);
  for (const patch of [{kind:'nope'},{ref:1},{from:B.id},{at:'0'},{place:'종로구'}]) {
    const stale = reload(book);
    Object.assign(stale[B.id].bond.receipt,patch);
    assert.equal(picker(C.at,A.place,stale),null);
  }
  assert.equal(picker()(rows.slice(0,2),new Set()),undefined);
  assert.equal(picker()(rows,new Set([3])),undefined);
  const place = host.place, at = noon-day;
  const waiting = promise => citizenMemory({version:1,people:[{id:promise.id,visits:2,last:at,
    place,news:[],promise:{at,place,...promise}}]}).reunionPicker(place,C.at,false,book);
  assert.equal(select(waiting({id:'census:2',phase:'agreed'})),2,'keep a prior commitment first');
  assert.equal(waiting({id:host.id,phase:'kept',style:'quiet',wave:noon}),null);
  assert.equal(select(picker()),3);
  assert.equal(picker(),null,'an offscreen slot cannot monopolize refreshes');
  const sent = reload(book);
  choose(sent,{...B,hostHere:false},'note');
  assert.equal(picker(C.at,A.place,sent),null);
  choose(book,done,'keep');
  assert.equal(picker(C.at+59999),null);
  assert.equal(picker(C.at+7*day),null);
  assert.equal(select(picker(C.at+60000)),3);
  assert.equal(picker(C.at+60001),null);
  const seen = reload(book);
  seen[host.id].bond.greeted = true;
  assert.equal(picker(C.at+60000,A.place,seen),null);
  const next = {...host,at:noon+day};
  for (const action of ['listen','cheer','later']) choose(book,next,action);
  assert.equal(picker(next.at+60000),null);
  const future = {...host,at:noon+2*day};
  choose(book,future,'befriend');
  assert.equal(select(picker(future.at+60000)),3);
  assert.equal(picker(future.at+60000,A.place,{}),null);
  const turn = book[host.id].bond;
  turn.saidHi = true;
  assert.equal(select(picker(future.at+61000)),3,'one more encounter if a pair parted before walking');
  assert.equal(picker(future.at+62000),null);
  finishFriendWalk(turn,{bondRevision:turn.revision,bondRead:true},100);
  assert.equal(select(picker(future.at+71000)),3,'completing the walk earns one more meeting');
  assert.equal(picker(future.at+72000),null);
}
assert.equal(choose(reunion,tomorrow,'accept').bond.status,'close');
assert.ok(!actions(reunion,tomorrow).includes('accept'));
assert.deepEqual(choose(reunion,tomorrow,'support'),{support:true});
const request = {...tomorrow,support:true};
assert.equal(bondTurn(reunion,tomorrow,event(reunion,tomorrow,'askQuiet')),undefined);
for (const k of ['askQuiet','askCheer','askJoke']) {
  const body = reload(reunion);
  const result = choose(body,request,k);
  assert.ok(result.received);
  assert.equal(result.affinity,0);
  assert.ok(!actions(reload(body),request).includes('support'));
  assert.ok(!actions(body,request).includes(k));
  assert.ok(actions(body,{...tomorrow,at:noon+2*day}).includes('support'));
}

// One walk may outlive the rest of this conversation. It still belongs to
// the first district and clock. Sitting down to greet is not agreement to walk.
for (const kind of ['befriend','askQuiet','askJoke','askCheer']) {
  const friend = {...A,id:'census:77',support:kind!=='befriend'};
  const previous = {at:noon-day,revision:9,trust:6,friends:friend.support,last:'later'};
  const book = {[friend.id]:{bond:previous}};
  const first = choose(book,friend,kind).bond;
  const message = inviteOnFoot(bondGreeting(first,noon,A.place));
  assert.ok(message);
  const here = {...friend,at:noon+500,place:'용산구',support:false};
  const journal = citizenMemory();
  const pick = (when,place,body=book) => journal.reunionPicker(place,when,false,body)?.([{id:77}],new Set())?.id;
  choose(book,here,'listen');
  assert.equal(pick(noon+61000,A.place),undefined,'unfinished conversation has precedence');
  choose(book,here,'cheer');
  assert.equal(pick(noon+61000,here.place),undefined);
  assert.equal(pick(noon+61000,A.place),77);
  const waited = book[friend.id].bond;
  assert.ok(acknowledgeHello(waited));
  assert.ok(waited.saidHi && !waited.greeted);
  assert.equal(pick(noon+62000,A.place),77,'a bench greeting leaves a walk');
  assert.equal(pick(noon+63000,A.place),undefined,'no repeated reserved positions');
  const restored = reload(book), turn = restored[friend.id].bond;
  assert.equal(inviteOnFoot(bondGreeting(turn,noon+day,A.place)).line,message.line);
  assert.equal(pick(noon+7*day,A.place,restored),undefined);
  assert.equal(bondGreeting(turn,noon+7*day,A.place),undefined);
  const later = {...here,at:noon+day,support:true};
  const changed = choose(reload(book),later,kind==='askJoke'?'askCheer':'askJoke').bond;
  assert.notEqual(inviteOnFoot(bondGreeting(changed,later.at,here.place)).line,message.line);
  const hurt = choose(reload(book),{...later,support:false},'tease').bond;
  assert.equal(hurt.walk,undefined);
  assert.deepEqual(bondGreeting(hurt,later.at,A.place),{quiet:true});
  turn.saidHi = true;
  const reply = finishFriendWalk(turn,{bondRevision:turn.revision,bondRead:true},9);
  assert.equal(reply === '',kind === 'askQuiet');
  assert.equal(reply.includes('휴대폰'),kind === 'askJoke');
  assert.equal(reply.includes('한 걸음씩'),kind === 'askCheer');
  const after = {...here, at:noon+2*day};
  choose(restored,after,'listen');
  const remember = choose(restored,after,'cheer').bond;
  assert.ok(remember.walked && !remember.greeted);
  assert.equal(inviteOnFoot(bondGreeting(remember,after.at,A.place)),undefined);
  assert.equal(acknowledgeHello(remember),undefined);
  assert.equal(pick(after.at+60000,A.place,restored),undefined);
}
console.log('[PASS] Social life: local support, boundaries, daily limits, relay, return, notes and mutual friendship');
