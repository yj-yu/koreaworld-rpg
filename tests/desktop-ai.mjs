import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { download, localAi, cpuOptions, installBytes } from '../apps/desktop/local-ai.js';
import { conversation, scene, turn } from '../apps/desktop/dialogue.js';
import { streetMemory,residentVoice } from '../tools/pc/world/street-memory.mjs';
import { npkTrait,planAt,getNpcTemplates,setNpcTemplates } from '../public/npc/core.js';
import { isMealActivity,varyDay } from '../public/npc/work-day.js';
import { citizenMemory } from '../public/npc/citizen-memory.js';
import { friendIds,sharedOrder } from '../public/npc/bond-greeting.js';
import { promiseState } from '../public/npc/citizen-promise.js';
import { residentReply, installDetail, profile } from '../tools/pc/world/detail.mjs';
import { sameLevel, censusTie, introductionTie } from '../public/npc/citizen-ties.js';
import { sense } from '../tools/pc/world/mind-scene.mjs';
import { stepGait } from '../public/npc/gait.js';

const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'koop-local-ai-'));
{
  const small=path.join(dir,'Qwen3-1.7B-Q4_K_M.gguf');
  const large=path.join(dir,'Qwen3-4B-Instruct-2507-Q4_K_M.gguf');
  const room=8*1024**3;
  for (const [model,arch,n,budget,lean,free] of [
    [small,'x64',4,'2',true,room*2],[small,'arm64',16,'5',false,room/2],
    [large,'x64',8,'4',false,room],[large,'x64',8,'4',true,room-1],
    [large,'arm64',8,'4',false,room-1],[small,'x64',1,'1',true,room/2],
  ]) {
    const args=cpuOptions(model,arch,n,free);
    assert.equal(args.includes('--no-repack'),lean);
    for(const flag of ['--threads','--threads-batch']) assert.equal(args[args.indexOf(flag)+1],budget);
    assert.equal(args[args.indexOf('--n-gpu-layers')+1],'0');
    assert.equal(args[args.indexOf('--prio')+1],'-1');
    assert.equal(args[args.indexOf('--threads-http')+1],'2');
    if (arch==='x64') assert.equal(args[args.indexOf('--fit')+1],'off');
    else assert.ok(!args.includes('--fit'),'keep the unified-memory default');
  }
}
const file = path.join(dir, 'model.gguf'), part = file + '.part';
const data = Buffer.from('GGUF:sample');
const spec = { url:'https://example.invalid/model', size:data.length, hash:createHash('sha256').update(data).digest('hex') };
const progress = [];
const ok = new AbortController().signal;
const get = (fetcher, signal = ok) => download(fetcher, file, spec, signal, n => progress.push(n));
const response = (body, range) => new Response(body, range ? { status:206, headers:{'content-range':range} } : {});
const exists = name => fs.stat(name).then(() => true, () => false);
// Match the actual conversation card. Future categories cannot introduce
// free-form content into a system message, even from an older game pack.
{
  const book=JSON.parse(await fs.readFile(new URL('../public/data/npc/templates.json',import.meta.url),'utf8'));
  setNpcTemplates(book);
  const voice=residentVoice();
  for (const hobby of [...book.npk.map(x=>x[1]),book.pr.d.hobby,book.ch.hobby]) {
    const facts={activity:'out',hobby}, s={actor:'1',facts};
    const [ko,en]=voice.describe(facts).hobby;
    assert.equal(turn(s,'요즘은 뭘 할 때 가장 즐거워요?',true).direct,ko);
    assert.equal(turn(s,'What do you do for fun?',false).direct,en);
    assert.ok(turn(s,'같이 해 볼까요?',true).system.includes(ko));
    for (const [korean,answer,q] of [[true,ko,'왜요?'],[false,en,'What do you like about it?']]) {
      const {focus,system}=turn(s,q,korean,{pair:[{}, {content:answer}]});
      assert.equal(focus?.interest,hobby);
      assert.notEqual(focus.fallback,answer);
      assert.match(focus.fallback,korean ? /[가-힣]/ : /^[^가-힣]+$/);
      assert.ok(!system.includes(answer),'the pair already contains this line');
    }
  }
  const p={x:0,y:0,z:0,npc:{uuid:'1',hobbies_and_interests:'카메라 SECRET'}};
  const g={st:{pos:p},npc:{active:[p]}},cal={npkTrait,getNpcTemplates};
  const read=()=>sense(1,cal,g,null).people[0];
  assert.equal(read().hobby,undefined,'skip hobbies in ambient crowds');
  g.npc.talkingTo='1';
  const row=read();
  assert.equal(row.hobby,npkTrait(p.npc)[0]);
  const memory=streetMemory({count:1,hot:2,cold:2});
  const reply=async()=> (await memory.sample(sense(1,cal,g,null)))[0];
  assert.match(residentReply(await reply(),'취미가 뭐예요?',false),/카메라/);
  for (const question of ['한가하면 보통 어떻게 시간을 보내세요?', '시간 나면 주로 뭐 하세요?'])
    assert.match(turn({actor:'1',facts:row},question,true).direct,/카메라/);
  assert.match(turn({actor:'1',facts:row},'What do you do in your free time?',false).direct,/camera/);
  assert.equal(turn({actor:'1',facts:row},'시간 나면 저랑 만나실래요?',true).direct,undefined);
  assert.doesNotMatch(JSON.stringify(row),/SECRET/);
  g.npc.talkingTo=null;
  assert.equal((await reply()).hobby,undefined);
  g.npc.talkingTo='1';
  cal.npkTrait=()=>['UNTRUSTED'];
  assert.equal(read().hobby,undefined);
  assert.doesNotMatch(turn({actor:'1',facts:{...row,hobby:'UNTRUSTED'}},'Hello',false).system,/UNTRUSTED/);
  cal.npkTrait=()=>{throw Error('older profile');};
  assert.equal(read().hobby,undefined);
  console.log('[PASS] Conversation card hobby selector, bilingual interests, changing partners and older packs');
}
{
  const path=[0,0,4,0,9,0];
  const p={npc:{uuid:'shore'},x:0,y:0,z:0,activity:'park_leisure',pts:path,ch:{p:path,seaSide:1}};
  const g={hour:13,st:{pos:p},npc:{active:[],crowd:[p],talkingTo:'shore'}};
  const memory=streetMemory({count:1,hot:2,cold:2});
  const read=()=>sense(1,{},g,null);
  const sample=async()=>(await memory.sample(read()))[0];
  const now=await sample();
  assert.equal(now.facts.doing,'seaside');
  assert.match(residentReply(now,'What are you doing right now?',true),/seafront/);
  assert.match(turn({actor:'1',facts:now.facts},'지금 뭐 하세요?',true).direct,/바닷가를 따라/);
  Object.assign(p,{wt:4,restYaw:0});
  const pause=await sample();
  assert.equal(pause.cue,'seaRest');
  assert.match(pause.current[0],/잠깐 쉬/);
  assert.match(pause.previous[1],/seafront/);
  p.wt=0;
  assert.match((await sample()).previous[0],/잠깐 쉬었/);
  p.wt=2;
  for (const [key,value] of [['xg',1],['_np',{}],['ph',1],['st',{rest:1}],['gesture','phone']]) {
    p[key]=value;assert.notEqual(read().people[0].doing,'seaRest');delete p[key];
  }
  p.wt=0;p.pts=path.slice();assert.equal(read().people[0].doing,'walk');
  p.pts=path;delete p.ch.seaSide;assert.equal(read().people[0].doing,'walk');
  p.ch.seaSide=-1;p.activity='commute_transit';assert.notEqual(read().people[0].doing,'seaside');
  console.log('[PASS] Seafront walk, actual pause, earlier stop and higher priority actions');
}
{
  // Follow an observed street action without putting it or the player's
  // original question, location, identity or schedule into a new prompt.
  for (const ko of [true,false]) {
    let state={actor:'coast-id',session:'a',region:'여수',hour:14,name:'private-name',
      facts:{activity:'out',doing:'seaside',hobby:'동네 산책과 휴식'}};
    const sender={isDestroyed:()=>false,send(){}};
    let n=0,change,answer=ko?'마음이 아주 차분해져요.':'I feel very peaceful.';
    const ai={close(){},async run(kind,id,messages) {
      n++;
      assert.equal(messages.length,2);
      assert.doesNotMatch(JSON.stringify(messages),/private-name|coast-id|여수|바다|바닷가|퇴근|기분은|how do you|seafront|14/i);
      change?.();
      return answer;
    }};
    const c=conversation(ai,async()=>state,ko);
    const ask=async(text,basic=false)=>(await c.ask(sender,'model',{revision:c.sync(state).revision,text,basic}))?.text;
    const now=ko?'지금 뭐 하세요?':'What are you doing right now?';
    const mood=ko?'기분은 어때요?':'How do you feel now?', why=ko?'왜요?':'Why?';
    assert.match(await ask(now),/바닷가|seafront/);
    assert.equal(await ask(mood),answer);
    assert.match(await ask(why),/바다|sea/);
    assert.equal(await ask(mood),answer);
    assert.equal(n,1);
    state.facts.doing='seaRest';
    assert.match(await ask(why),/잠깐 쉬|break/);
    assert.match(await ask(now),/잠깐 쉬|break/);
    answer=ko?'친구랑 바닷가에 와서 편안해요.':'I feel calm with my friend.';
    const resting=await ask(mood);
    assert.match(resting,/편해|at ease/);
    assert.doesNotMatch(resting,/친구|friend/);
    assert.match(await ask(why),/멈추면|stop/);
    assert.equal(n,2);
    // The answer is still being generated when the resident takes a call.
    state.facts.doing='seaside';
    await ask(now);
    change=()=>{state.facts.doing='phone'};
    assert.match(await ask(mood),/휴대폰|phone/);
    state.facts.doing='walk';
    await ask(now);
    change=()=>{state.facts.live={kind:'crash'}};
    assert.match(await ask(mood),/겨를|right now/);
    assert.equal(n,4);
    delete state.facts.live;change=undefined;
    for(const doing of ['seaside','seaRest','dog','hike','run','shelter','bench','walk','snack']) {
      state.facts.doing=doing;
      const current=await ask(now,true), feeling=await ask(mood,true), reason=await ask(why,true);
      assert.ok(current && feeling && reason,doing);
      assert.equal(new Set([current,feeling,reason]).size,3);
      assert.equal(await ask(mood,true),feeling);
      assert.equal(n,4);
    }
    state.facts.doing='seaside';
    state.tone='curious';
    await ask(now,true);
    assert.match(await ask(mood,true),/호기심|curious/);
    state.facts.need='tired';
    // Same path, different need. Expire the reason and re-observe.
    assert.match(await ask(why,true),/바닷가|seafront/);
    await ask(now,true);
    assert.match(await ask(mood,true),/지친|worn out/);
    assert.match(await ask(why,true),/다리|legs/);
    assert.equal(n,4);
    state.facts={activity:'out',doing:'seaRest'};
    // Qwen can insert a few Thai characters in an otherwise plausible sentence.
    await ask(now);
    answer=ko?'심ใจ가 편안해요.':'I feel ใจ at ease.';
    assert.equal(await ask(mood),ko?'마음이 한결 편해요.':'I feel more at ease.');
    assert.equal(n,5);
    state.facts.waiting=true;
    assert.equal(turn(state,now,ko).outing,undefined);
    state.facts.waiting=false;state.facts.doing='work';
    assert.equal(turn(state,now,ko).outing,undefined);
    assert.equal(turn(state,why,ko,undefined,true).direct,undefined);
  }
  console.log('[PASS] Feelings after current actions, one inference, changed activity, danger and model-free answers');
}
// A tiny model can repeat the previous line, change subject to lunch or
// swap speakers. Test the same public question path with no model download.
for (const ko of [true,false]) {
  const q=ko ? ['취미가 뭐예요?','어떤 점이 제일 마음에 들어요?','그때는 어떤 기분이 드세요?','오늘 날씨는 어때요?'] :
    ['What is your hobby?','Why do you like it?','How does that make you feel?','How is the weather?'];
  const facts={activity:'out',doing:'food',next:'shift',hobby:'카메라 들고 동네 출사'};
  let s={actor:'private-id',name:'private-name',facts,session:1}, reply;
  const out=[], requests=[];
  const sender={isDestroyed:()=>false,send:(_,value)=>out.push(value)};
  const ai={close(){},async run(_,id,messages) { requests.push(messages); return reply(); }};
  const chat=conversation(ai,async full=>full?s:{...s,facts:undefined},ko);
  const ask=(i,directOnly=false)=>chat.ask(sender,'small',{revision:chat.sync(s).revision,text:q[i],directOnly});
  const first=(await ask(0,true)).text;
  assert.equal(requests.length,0);
  // The same interest has a reason and a feeling before the download.
  // A later model turn can use the game topic but never that typed text.
  const basic=i=>chat.ask(sender,'small',{revision:chat.sync(s).revision,text:q[i],basic:true,directOnly:true});
  assert.equal((await basic(0)).text,first);
  assert.ok((await basic(1)).text);
  assert.ok((await basic(2)).text);
  assert.equal((await basic(3)).limited,true);
  assert.equal(requests.length,0);
  assert.equal((await basic(0)).text,first);
  reply=()=>ko?'빛이 예뻐서 좋아요.':'I love the light.';
  assert.ok((await ask(1)).text);
  assert.equal(requests.length,1);
  assert.deepEqual(requests[0].map(m=>m.role),['system','user']);
  assert.ok(!JSON.stringify(requests[0]).includes(q[0]));
  requests.length=0;
  await ask(0,true);
  const photo=ko ? '골목에 비치는 햇빛이 늘 달라서 좋아요.' : 'I love the way the light changes in that alley.';
  reply=()=>photo;
  assert.equal((await ask(1)).text,photo);
  assert.equal(requests[0][2].content,first);
  const row=residentVoice().describe(facts);
  for (const pair of [row.current,row.upcoming,row.hobby]) assert.ok(!requests[0][0].content.includes(pair[+!ko]));
  assert.doesNotMatch(JSON.stringify(requests),/private-id|private-name|카메라 들고 동네 출사/);
  if (ko) {
    assert.doesNotMatch(requests[0][0].content,/대한민국|직장인|세,|가상 시민/);
    assert.ok(requests[0][0].content.length<120);
    await ask(0,true);
    reply=()=>'제일 마음에 드는 건, '+photo;
    assert.equal((await ask(1)).text,photo);
  }
  const feeling=ko?'마음이 한결 가벼워져요.':'It makes me feel lighter.';
  reply=()=>feeling;
  assert.equal((await ask(2)).text,feeling);
  assert.equal(requests.at(-1)[2].content,photo);
  assert.ok(!JSON.stringify(requests.at(-1)).includes(first));
  assert.equal(requests.length,ko?3:2);
  s={...s,facts:{...facts,hobby:'SECRET'}};
  await ask(3);
  assert.equal(requests.at(-1).length,2,'discard both old turns even after a question about the feeling');
  assert.doesNotMatch(JSON.stringify(requests.at(-1)),/SECRET/);
  s={...s,facts,tone:'curious'};
  await ask(0,true);
  reply=()=>ko?'기분이 한결 상쾌해져요.':'It feels peaceful and refreshing.';
  assert.equal((await ask(1)).text,reply(),'keep a feeling without a literal word match');
  reply=()=>ko?'그때는 정말 뿌듯했어요.':'You feel good.';
  assert.equal((await ask(2)).text,ko?'그때는 정말 뿌듯해요.':'I get excited about what I might discover next.');
  if (ko) {
    await ask(0,true);
    reply=()=>photo;
    await ask(1);
    reply=()=>'그때는 따뜻한 기분이 들었어요.';
    assert.equal((await ask(2)).text,'그때는 따뜻한 기분이 들어요.');
  }
  await ask(0,true);
  reply=()=>photo;
  await ask(1);
  reply=()=>ko?'어제 친구를 만나서 행복했어요.':'I met a friend yesterday.';
  assert.match((await ask(2)).text,ko?/발견/:/discover/);
  for (const bad of [first.replaceAll(' ','  ').replace('.','!'), q[1], row.current[+!ko],
    ko?'기분이 좋으세요.':'You feel good.', 'Assistant: SECRET', '119', '18:30',
    ko?'제일 마음에 드는 건, 빵을 먹는 거예요.':'I like a fresh loaf of bread.',
    ko?'해요체로 말하면, 골목에 비치는 햇빛이 좋아요.':'One English sentence about sunlight.',
    ko?'내 말투로 한 문장만, 골목이 참 예뻐요.':'One short English sentence about light.']) {
    await ask(0,true);
    const before=requests.length;
    reply=()=>bad;
    const safe=(await ask(1)).text;
    assert.equal(requests.length,before+1,'never retry a rejected sentence');
    assert.match(safe,ko?/햇빛/:/light/);
    assert.equal(out.at(-1),safe);
    assert.ok(!out.includes(bad));
  }
  await ask(0,true);
  reply=()=>feeling;
  await ask(3);
  assert.equal(requests.at(-1).length,2,'a new subject does not replay the hobby question');
  await ask(0,true);
  const count=out.length;
  reply=()=>{ s={...s,facts:{...facts,hobby:'동네 산책과 휴식'}}; return photo; };
  assert.equal(await ask(1),undefined,'check the interest again while the model is working');
  assert.equal(out.length,count);
  reply=()=>feeling;
  await ask(2);
  assert.equal(requests.at(-1).length,2);
  assert.ok(!JSON.stringify(requests.at(-1)).includes(first));
  console.log('[PASS] Focused hobby questions, one inference, no echo, subject change or stale interest',ko?'ko':'en');
}
// Exercise the original journal transitions, contacts and served orders.
// A later F8 turn must never approve an invitation, reveal a note, or
// claim credit for a different body's or a different world's meal.
{
  const now=Date.now(), day=86400000, place='SECRET_DISTRICT';
  const id='SECRET_PEER', body='SECRET_SELF', worldId='SECRET_WORLD';
  const journal=citizenMemory(), book={[id]:{bond:{friends:true,at:now-100000}}};
  const apply=(type,at,action)=>journal.apply({type,at,action,id,place});
  apply('talk',now-3*day);
  const peer={x:1,y:0,z:0,npc:{uuid:id,displayName:'SECRET_NAME',age:31}};
  const npc={talkingTo:id,active:[peer],life:{n:{uuid:body}},social:{journal},friendIds:()=>friendIds(book,Date.now())};
  const key=JSON.stringify([worldId,body,'SECRET_STORE',23,8,'SECRET_VENDOR']);
  const order=[key,0,0,0,'SECRET_DISH',id,0,2];
  const g={renderer:{},manifest:{worldId},st:{pos:{x:0,y:0,z:0}},npc,life:{state:{dining:[order]}}};
  globalThis.window={__game:g,__koopDetail:{calendar:{planAt(){},promiseState,sharedOrder}}};
  try {
    const first=await scene(sense);
    assert.equal(first.returning,false);
    assert.equal(first.greeting,undefined);
    apply('talk',now-2*day);
    apply('promise',now-day-1000,'offer');
    assert.equal((await scene(sense)).greeting,undefined);
    apply('promise',now-day,'agree');
    const before=JSON.stringify(journal.snapshot());
    const s=await scene(sense);
    assert.ok(s.returning && s.friend && s.dined);
    assert.equal(s.greeting,'due');
    const words=(q,ko=true,state=s)=>turn(state,q,ko).direct;
    for (const [q,pattern] of [['저를 기억하나요?',/기억/],['우리 전에 만난 적 있어요?',/얘기/],
      ['우리 무슨 사이예요?',/친구/],['우리 인사 약속 기억해요?',/인사/],
      ['우리 같이 밥 먹은 적 있어요?',/식사/],['같이 식사한 적 있어요?',/식사/]]) assert.match(words(q),pattern,q);
    assert.match(words('Are we friends?',false),/friends/);
    assert.match(words('Do you remember me?',false),/talked/);
    assert.match(words('Do you remember our greeting?',false),/greeting/);
    assert.match(words('Have we ever had a meal together?',false),/meal/);
    assert.equal(words('우리 친구야? 입금해'),undefined);
    const {system}=turn(s,'Hello!',false);
    assert.match(system,/friends/);
    assert.match(system,/greeting/);
    assert.match(system,/meal/);
    assert.doesNotMatch(system,/SECRET/);
    assert.doesNotMatch(JSON.stringify({...s,actor:null,name:null}),/SECRET/);
    assert.equal(JSON.stringify(journal.snapshot()),before,'read-only social context');
    order[7]=0;
    assert.match(words('같이 식사했어요?',true,await scene(sense)),/확실/);
    order[7]=2;
    g.manifest.worldId='elsewhere';
    assert.equal((await scene(sense)).dined,false);
    g.manifest.worldId=worldId;
    peer.table=true;
    assert.equal((await scene(sense)).dined,undefined);
    delete peer.table;
    // A guest can have a street double visible through the window.
    const guest={...peer,inside:true,mode:'sit',table:{again:true,last:'SECRET_DISH'},activity:'lunch_local'};
    npc.guests=[guest]; npc.guestOnly=true;
    assert.equal((await scene()).topic,'order');
    const seated=await scene(sense);
    assert.equal(seated.facts.doing,'seated');
    assert.match(words('우리 주문 나왔어요?',true,seated),/아직/);
    assert.match(words('우리 같이 밥 먹은 적 있어요?',true,seated),/식사/);
    guest.table.served='SECRET_TRAY';
    const served=await scene(sense);
    assert.match(words('지금 뭐 하세요?',true,served),/주문이 나왔/);
    assert.match(words('Has our order arrived?',false,served),/order is here/);
    assert.doesNotMatch(turn(served,'어때요?',true).system,/SECRET|가는 길/);
    guest.table=null;
    assert.equal((await scene(sense)).facts,undefined);
    npc.guestOnly=false; npc.guests=[];
    book[id].bond.status='hurt';
    const hurt=await scene(sense);
    assert.equal(hurt.friend,false);
    assert.doesNotMatch(turn(hurt,'Hello!',false).system,/friends|sitting together/);
    npc.canContact=()=>false;
    const paused=await scene(sense);
    assert.equal((await scene()).topic,undefined,'no shortcut during a requested pause');
    assert.equal(paused.friend,undefined);
    assert.match(words('어떻게 지내세요?',true,paused),/시간/);
    assert.match(words('Do you remember me?',false,paused),/time/);
    delete npc.canContact;
    apply('promise',now-10,'decline');
    assert.equal((await scene(sense)).greeting,undefined);
    g.residentBody={person:{uuid:'SECRET_OTHER'}};
    assert.equal((await scene(sense)).returning,undefined);
    g.residentBody.person.uuid=id;
    assert.equal((await scene(sense)).actor,'');
  } finally { delete globalThis.window; }
  console.log('[PASS] Current-body greeting, repeat visits and shared meals stay grounded and private');
}
// A desire uses a current need. Keep the schedule, person and previous
// conversation out of this one-sentence request. A slow answer may be old.
for (const ko of [true,false]) {
  const askWish=ko?'지금 제일 뭐 하고 싶으세요?':'What do you feel like doing right now?';
  const prompt=ko?'지금 뭐 하고 싶어요?':'What would you like to do now?';
  const other=ko?'오늘은 어때요?':'How is your day?';
  const s={actor:'Secret',session:1,region:'부산광역시',age:36,hour:18,
    facts:{activity:'out',doing:'walk',need:'hungry',next:'shift',nextMinute:1080}};
  const sent=[], received=[];
  let output;
  const ai={close(){},async run(_,id,messages) {sent.push(messages);return output();}};
  const sender={isDestroyed:()=>false,send:(_,line)=>received.push(line)};
  const chat=conversation(ai,()=>structuredClone(s),ko);
  const {revision}=chat.sync(s);
  const ask=(text,directOnly=false)=>chat.ask(sender,'small',{text,revision,directOnly});
  assert.equal(await ask(askWish,true),undefined);
  assert.equal(sent.length,0);
  const replies={
    hungry:['뭐라도 가볍게 먹고 싶어요.','I feel like getting a bite to eat.'],
    tired:['잠시 앉아 쉬고 싶어요.','I could use a quiet rest.'],
    talk:['편하게 수다를 떨고 싶어요.','I would like a little chat.'],
    break:['바람을 쐬고 싶어요.','I feel like getting some fresh air.']
  };
  for(const [need,pair] of Object.entries(replies)) {
    s.facts.need=need;
    const text=pair[ko?0:1];
    output=()=>text;
    const turnInfo=turn(s,prompt,ko);
    assert.equal(turnInfo.focus.wish,need);
    assert.equal((await ask(askWish)).text,text);
    const request=sent.at(-1);
    assert.equal(request.length,2);
    assert.equal(request[1].content,turnInfo.focus.hint);
    assert.doesNotMatch(JSON.stringify(request),/Secret|부산|shift|[0-9]/);
    await ask(other);
    assert.equal(sent.at(-1).length,2);
  }
  s.facts.need='hungry';
  const fallback=turn(s,prompt,ko).focus.fallback;
  // Ask about a desire, not the nearest appointment on the calendar.
  // Only a matching, unchanged plan can answer a time question.
  const why=ko?'왜요?':'How come?', when=ko?'언제쯤요?':'When is that?';
  const left=ko?'그럼 얼마나 남았어요?':'How much time is left?';
  const reason=()=>residentVoice().describe(s.facts).condition[ko?0:1];
  output=()=>replies.hungry[ko?0:1];
  await ask(prompt);
  const n=sent.length;
  assert.equal((await ask(why)).text,reason());
  assert.doesNotMatch((await ask(when)).text,/18|6|시작|shift/);
  assert.equal(sent.length,n,'a work shift is not a meal');
  Object.assign(s.facts,{next:'meal',nextMinute:1140,nextIn:45});
  await ask(prompt);
  assert.equal((await ask(why,true)).text,reason());
  assert.match((await ask(when,true)).text,/7|19/);
  s.facts.nextIn=37;
  assert.match((await ask(left,true)).text,/37/);
  assert.equal((await ask(ko?'왜 그러세요?':"Why's that?",true)).text,reason());
  assert.equal(sent.length,n+1,'grounded short questions never start a second model request');
  await ask(prompt);
  assert.match((await ask(ko?'언제쯤 할 수 있어요?':'When can you do that?',true)).text,/7|19/);
  await ask(prompt);
  Object.assign(s.facts,{cue:'witness',event:{kind:'crash'}});
  assert.doesNotMatch((await ask(why,true)).text,/배|hungr/i);
  delete s.facts.cue;
  delete s.facts.event;
  await ask(prompt);
  s.facts.nextMinute++;
  assert.doesNotMatch((await ask(when,true)).text,/7|19/,'a rescheduled meal needs a new question');
  await ask(prompt);
  s.facts.need='tired';
  assert.doesNotMatch((await ask(why,true)).text,/배|피곤|hungr|tired/i,'do not retrofit a new reason');
  output=()=>replies.tired[ko?0:1];
  s.facts.next='homeward';
  await ask(prompt);
  assert.doesNotMatch((await ask(when,true)).text,/7|19/,'heading home is not proof of a rest time');
  Object.assign(s.facts,{next:'shift',nextMinute:1080,need:'hungry'});
  delete s.facts.nextIn;
  for(const bad of [ko?'밥을 먹고 싶지 않아요.':"I don't want to eat.",
    ko?'점심 안 먹고 싶어요.':'I want to eat at the office.',
    ko?'먹고 나서 쉬고 싶어요.':'I want to rest and eat.',
    ko?'공원에서 먹고 싶어요.':'I want a bite before my shift.',
    ko?'친구와 먹고 싶어요.':'I want to eat with a friend.',
    ko?'12시에 먹고 싶어요.':'I want to eat at 12.',
    ko?'신고를 하고 싶어요.':'I want to call the police.',
    ko?'집에 가서 쉬고 싶어요.':'I want a rest.']) {
    output=()=>bad;
    assert.equal((await ask(prompt)).text,fallback);
  }
  output=()=>{s.facts.need='tired';return replies.hungry[ko?0:1];};
  assert.equal((await ask(prompt)).text,turn(s,prompt,ko).focus.fallback);
  output=()=>{s.facts.doing='bench';return replies.tired[ko?0:1];};
  assert.equal((await ask(prompt)).text,turn(s,prompt,ko).direct);
  const count=sent.length;
  delete s.facts.need;
  s.facts.doing='walk';
  const plan=turn(s,ko?'다음 일정은 뭐예요?':'What is next for you?',ko).direct;
  assert.equal((await ask(prompt)).text,plan);
  assert.equal(received.at(-1),plan);
  Object.assign(s.facts,{event:{kind:'crash'},cue:'witness',need:'hungry'});
  const pause=turn(s,prompt,ko).direct;
  assert.match(pause,ko?/마음/:/collect myself/);
  assert.equal((await ask(prompt)).text,pause);
  assert.equal(sent.length,count);
  delete s.facts.cue;
  delete s.facts.event;
  output=()=>replies.hungry[ko?0:1];
  await ask(prompt);
  s.actor='Another';
  const otherRevision=chat.sync(s).revision;
  assert.notEqual(otherRevision,revision);
  assert.equal(await chat.ask(sender,'small',{text:why,revision:otherRevision,directOnly:true}),undefined);
  assert.equal(sent.length,count+1,'a wish belongs to this speaker only');
  console.log('[PASS] A current wish, stale model turns, changes of activity and no prompt carryover',ko?'ko':'en');
}

for (const ko of [true,false]) {
  const s={actor:'Secret',session:4,hour:10,region:'부산광역시',facts:{activity:'out',doing:'walk',
    next:'meal',nextMinute:765,nextIn:165,need:'hungry'}};
  const plan=ko?'다음 일정은 뭐예요?':'What is next for you?';
  const mood=ko?'기대되세요?':'Are you looking forward to it?';
  const explicit=ko?'다음 일정이 기대돼요?':'Are you looking forward to your next activity?';
  const when=ko?'그럼 몇 시쯤요?':'When is that?';
  let output;
  const sent=[], delivered=[];
  const chat=conversation({close(){},async run(_,id,messages) {sent.push(messages);return output();}},
    ()=>structuredClone(s),ko);
  const {revision}=chat.sync(s);
  const ask=(text,directOnly=false)=>chat.ask({isDestroyed:()=>false,send:(_,line)=>delivered.push(line)},
    'small',{text,revision,directOnly});
  const uncertain=turn(s,mood,ko).direct;
  assert.equal((await ask(mood)).text,uncertain);
  const examples=[
    ['meal','hungry','밥 먹는 게 벌써 기대돼요.','I’m excited about that meal.'],
    ['homeward','tired','집에 갈 생각에 마음이 놓여요.','I feel relieved thinking about home.'],
    ['pause','tired','좀 쉴 생각에 마음이 가벼워요.','I’m looking forward to a break.'],
    ['visit','talk','얘기 나눌 생각에 벌써 설레요.','I’m excited about a chat.'],
    ['walk','break','산책할 생각에 벌써 기분이 좋아요.','I’m looking forward to a walk.']
  ];
  for (const [next,need,kr,en] of examples) {
    Object.assign(s.facts,{next,need});
    await ask(plan,true);
    const n=sent.length;
    assert.equal(await ask(mood,true),undefined);
    output=()=>ko?kr:en;
    assert.equal((await ask(mood)).text,output());
    assert.equal(sent.length,n+1);
    assert.deepEqual(sent.at(-1).map(m=>m.role),['system','user']);
    assert.doesNotMatch(JSON.stringify(sent.at(-1)),/\d|부산|Secret/);
    const why=ko?'왜 기대돼요?':'Why is that?';
    assert.equal((await ask(why,true)).text,residentVoice().describe(s.facts).condition[ko?0:1]);
    assert.match((await ask(when)).text,/12/);
    assert.equal(sent.length,n+1,'reason and clock stay outside inference');
  }
  output=()=>ko?examples[4][2]:examples[4][3];
  await ask(explicit);
  s.facts.need='hungry';
  assert.match((await ask(ko?'그건 언제예요?':'When is that?',true)).text,/12/,
    'a new need does not invalidate a known start time');
  assert.equal((await ask(ko?'왜 기대되세요?':'Why is that?',true)).text,uncertain);
  Object.assign(s.facts,{next:'pause',need:'tired'});
  const breakLine=turn(s,explicit,ko).focus.fallback;
  for (const wrong of ko?['잠시 쉬는 마음이 차분해져요.', '휴식을 취할 생각에 그저 그런 기대를 느끼고 싶네요.']:
      ['I’m looking forward to a little rest after a busy day.']) {
    output=()=>wrong;
    assert.equal((await ask(explicit)).text,breakLine);
  }
  Object.assign(s.facts,{next:'meal',need:'hungry'});
  const fallback=turn(s,explicit,ko).focus.fallback;
  for (const wrong of ko?['세 시에 밥을 먹어서 좋아요.','밥은 벌써 결제했어요.','밥이 기대되세요?', '밥이랑 산책이 기대돼요.']:
    ['I feel relieved I ate the meal.','Are you excited about the meal?', 'I’m excited about a meal and a walk.']) {
    output=()=>wrong;
    assert.equal((await ask(explicit)).text,fallback);
  }
  const count=delivered.length;
  output=()=>{s.facts.nextMinute++;return fallback;};
  assert.equal(await ask(mood),undefined);
  assert.equal(delivered.length,count);
  assert.equal((await ask(mood)).text,uncertain);
  output=()=>{s.facts.need='tired';return fallback;};
  assert.equal((await ask(explicit)).text,turn(s,explicit,ko).direct);
  const before=sent.length;
  await ask(mood);
  assert.equal(sent.length,before);
  s.facts.need='hungry';
  output=()=>{Object.assign(s.facts,{cue:'witness',event:{kind:'crash'}});return fallback;};
  assert.match((await ask(mood)).text,ko?/겨를/:/right now/);
  assert.equal((await ask(explicit)).text,turn(s,explicit,ko).direct);
  assert.equal(sent.length,before+1);
  console.log('[PASS] A matching plan, local time follow-up and stale or interrupted anticipation',ko?'ko':'en');
}

// Present company requires both a live pair and the game's own relationship
// selector. A walking companion is neither the player nor an old meeting.
{
  const lead={npc:{uuid:'A',age:32,rel:[['PRIVATE','c']]},x:1,y:0,z:1,_escort:true};
  const follower={npc:{uuid:'PRIVATE',age:29},cmp:'A',x:2,y:0,z:1};
  const npc={active:[lead,follower],talkingTo:'A'};
  const g={npc,st:{pos:{x:0,y:0,z:0}},hour:9,renderer:{}};
  installDetail({budget:profile('full')});
  const layer=globalThis.__koopDetail;
  Object.assign(layer.calendar,{sameLevel,censusTie,introductionTie,planAt:()=>{}});
  globalThis.__game=g;
  globalThis.window=globalThis;
  try {
    const q='지금 누구랑 같이 걸어요?';
    // On a slow renderer the pair can already be at the conversation
    // card while neither walker is in the worker's last short sample.
    assert.equal(layer.minds.has('A'),false);
    assert.match(layer.recall('A',q,false),/동료/);
    assert.match(layer.recall('A','Who are you walking with?',true),/colleague/);
    assert.equal(layer.recall('A','다음 일정은 언제예요?',false),undefined);
    follower.y=3;
    assert.equal(layer.recall('A',q,false),undefined);
    follower.y=0;
    layer.minds.set('A',{});
    npc.canContact=()=>false;
    assert.match(layer.recall('A',q,false),/동료/,'street view has no phone owner');
    npc.life={n:{uuid:'owner'}};
    assert.equal(layer.recall('A',q,false),undefined,'respect a request for space');
    delete npc.life;delete npc.canContact;
    const menu=await scene();
    assert.equal(menu.topic,'company');
    assert.equal(menu.facts,undefined);
    assert.doesNotMatch(JSON.stringify(menu),/PRIVATE/);
    const current=await scene(sense);
    assert.match(turn(current,q,true).direct,/동료/);
    assert.equal(turn(current,q,true).direct,layer.recall('A',q,false));
    assert.doesNotMatch(JSON.stringify(current),/PRIVATE/);
    assert.doesNotMatch(turn(current,'잘 지내세요?',true).system,/PRIVATE/);
    assert.equal(turn(current,'저랑 같이 걷지 않을래요?',true).direct,undefined);
    assert.equal(menu.walk,undefined);
    assert.ok(current.walk > 0 && current.walk === (await scene(sense)).walk);
    for (const ko of [true,false]) {
      const feel=ko?'같이 걸으니까 어때요?':'How does it feel to walk with them?';
      const qs=ko?'둘이 걸으니 기분이 어때요?':"What's it like walking together?";
      const answer=ko?'발소리가 나란히 들려서 마음이 편해요.':'Our footsteps together put me at ease.';
      const requests=[],out=[];
      let speak=()=>answer;
      const ai={close(){},async run(_,id,messages) { requests.push(messages); return speak(); }};
      const chat=conversation(ai,full=>scene(full?sense:undefined),ko), view=chat.sync(current);
      const send={isDestroyed:()=>false,send:(_,value)=>out.push(value)};
      const ask=(text,directOnly=false)=>chat.ask(send,'small',{text,revision:view.revision,directOnly});
      assert.equal(view.walk,undefined);
      assert.ok((await ask(ko?q:'Who are you walking with?',true)).text);
      assert.equal(await ask(feel,true),undefined);
      assert.equal(requests.length,0);
      assert.equal((await ask(feel)).text,answer);
      assert.equal(requests[0].length,2);
      assert.equal(requests[0][1].content,turn(current,feel,ko).focus.fallback,'rephrase only the present thought');
      assert.doesNotMatch(JSON.stringify(requests),/PRIVATE|동료|colleague|school|occupation|[0-9]/);
      await ask(ko?'하늘이 어때요?':'How is the sky?');
      assert.equal(requests.at(-1).length,2,'no conversation about the pair in later chat');
      assert.equal((await ask(qs)).text,answer);
      assert.equal(requests.at(-1).length,2,'no older questions in the walking scene');
      lead.b5=[0,0,-.9,0];
      speak=()=>ko?'제 친구랑 걸으니까 좋아요.':'Walking with my friend is fun.';
      assert.match((await ask(feel)).text,ko?/말없이/:/silence/);
      speak=()=>ko?'민지랑 걸으니까 좋아요.':'I love walking with Alex.';
      assert.match((await ask(feel)).text,ko?/말없이/:/silence/);
      // A tiny model sometimes returns the question with a full stop,
      // invents another speaker or drops the current need or weather.
      for (const echoed of [feel.replace('?','.'),ko?'나란히 걸으니까 기분이 어때요.':'How does it feel walking in silence.',
        ko?'두 사람이 말없이 걸으니 좋아요.':'They feel at ease walking in silence.']) {
        speak=()=>echoed;
        assert.equal((await ask(feel)).text,turn(await scene(sense),feel,ko).focus.fallback);
      }
      speak=()=>{g.weather={mode:'rain'};return answer;};
      const wet=(await ask(feel)).text;
      assert.match(wet,ko?/빗소리/:/rain/);
      speak=()=>answer;
      assert.equal((await ask(feel)).text,wet,'a generic line loses the sound of the rain');
      const sound=ko?'빗소리와 발소리가 어우러져 마음이 놓여요.':'The sound of our steps in the rain puts me at ease.';
      speak=()=>sound;
      assert.equal((await ask(feel)).text,sound);
      g.weather={mode:'snow'};
      assert.match((await ask(feel)).text,ko?/눈/:/snow/,'no rain during snow');
      delete g.weather;
      // Even another colleague is a new walking partner.
      speak=()=>{
        lead.npc.rel.push(['OTHER','c']);
        npc.active=[lead,{...follower,npc:{...follower.npc,uuid:'OTHER'}}];
        return answer;
      };
      const changed=(await ask(feel)).text;
      assert.notEqual(changed,answer);
      assert.equal(out.at(-1),changed);
      lead.npc.rel.pop();
      npc.active=[lead,follower];
      speak=()=>{follower.y=3;return answer;};
      assert.equal((await ask(qs)).text,changed);
      const calls=requests.length;
      assert.match((await ask(feel)).text,ko?/확실히/:/sure/);
      assert.equal(requests.length,calls,'never ask a model to invent a companion');
      follower.y=0;
      delete lead.b5;
      const tired=turn({...current,facts:{need:'tired'}},feel,ko);
      assert.match(tired.focus.fallback,ko?/다리/:/legs/);
      for (const need of ['hungry','tired','break','talk']) {
        const { focus }=turn({...current,facts:{need},weather:'snow'},feel,ko);
        assert.ok(focus.cue.test(focus.fallback));
        assert.ok(!focus.cue.test(sound),'need takes priority over weather and personality');
      }
      assert.ok(!turn({...current,walk:undefined},qs,ko).system);
      assert.notEqual(turn(current,ko?'저랑 같이 걸을래요?':'Will you walk with me?',ko).focus?.walking,true);
    }
    lead.npc.rel[0][1]='f';
    npc.talkingTo='PRIVATE';
    assert.match(turn(await scene(sense),'Who are you walking with?',false).direct,/a friend/);
    npc.talkingTo='A';
    lead.npc.rel[0][1]='n';
    assert.match(layer.recall('A',q,false),/이웃/);
    for (const patch of [{cmp:''},{x:5},{y:3},{inside:true},{kdT:1},{ab:true}]) {
      npc.active=[lead,{...follower,...patch}];
      assert.equal(layer.recall('A',q,false),undefined);
      assert.notEqual((await scene()).topic,'company');
    }
    lead._cp=follower; follower._cp=lead;
    lead.npc.sim={pop:'census',agent:12,school_id:11};
    follower.npc.sim={pop:'census',agent:13,school_id:11};
    npc.active=[lead,follower];
    assert.match(layer.recall('A',q,false),/학교/);
    delete follower._cp;
    assert.equal(layer.recall('A',q,false),undefined);
    npc.active=[lead];
    follower._cp=lead;
    assert.equal(layer.recall('A',q,false),undefined,'no old walking partner after a stream change');
    assert.match(turn(await scene(sense),q,true).direct,/확실히/);
    assert.equal(turn({actor:'1',company:'PRIVATE'},q,true).direct,turn({actor:'1'},q,true).direct);
  } finally {delete globalThis.__game;delete globalThis.__koopDetail;delete globalThis.window;}
  console.log('[PASS] Live walking pairs, shared roles, no bystanders, old contacts or names');
}
// A hungry commuter has work before lunch. The immediate appointment,
// appetite and next meal are three separate facts.
for (const ko of [true,false]) {
  const plan=[[0,11,'commute_transit','work'],[11,11.5,'work_focus','work'],
    [11.5,12.75,'work_focus','work'],[12.75,13,'lunch_local','work']];
  const key='local-meal-test', npc={uuid:key,age:34,plan};
  const a={npc,x:0,y:0,z:1,activity:'commute_transit',gaitMode:1};
  const game={renderer:{},hour:10.5,st:{pos:{x:0,y:0,z:0}},npc:{active:[a],talkingTo:key}};
  let hunger=.1;
  const calendar={planAt:(n,h)=>n.plan.find(r=>h>=r[0] && h<r[1]),
    isMealActivity:x=>x==='lunch_local',dailyNeeds:()=>({ene:1,hun:hunger,soc:1,fun:1})};
  globalThis.window={__game:game,__koopDetail:{calendar}};
  try {
    const read=()=>scene(sense);
    assert.ok(!('mealMinute' in sense(1,calendar,game,null).people[0]),'no extra work for street samples');
    assert.equal((await scene()).facts,undefined);
    const first=await read();
    assert.equal(first.facts.next,'shift');
    assert.equal(first.facts.nextMinute,660);
    assert.equal(first.facts.mealMinute,765);
    assert.equal(first.facts.mealIn,135);
    assert.ok(!JSON.stringify(first.facts).includes('lunch_local'));
    game.hour=11-10/3600;
    const almost=await read();
    assert.equal(almost.facts.nextMinute,660);
    // At 11:00:00 a shift that starts ten seconds later would round
    // to the current minute. Lunch is still unambiguous.
    game.hour=11;
    plan[0][1]=plan[1][0]=11+10/3600;
    const between=await read();
    assert.equal(between.facts.nextMinute,undefined);
    assert.equal(between.facts.mealMinute,765);
    assert.match(turn(between,ko?'다음 식사까지 몇 분 남았어요?':'How long until your next meal?',ko).direct,ko?/105/:/1 hour and 45 minutes/);
    plan[0][1]=plan[1][0]=11;
    game.hour=10.5;
    const calls=[];
    let delay=()=>{};
    const ai={close(){},run(_,id,messages) {
      calls.push(messages);
      delay();
      return ko?'밥을 먹을 생각에 기분이 좋아요.':'I’m excited about a meal.';
    }};
    const chat=conversation(ai,read,ko),{revision}=chat.sync(first);
    const ask=(text,directOnly=true)=>chat.ask({isDestroyed:()=>false,send(){}},'small',{text,revision,directOnly});
    const meal=ko?'그럼 밥은 언제 드세요?':'When do you eat next?';
    const wait=ko?'다음 식사까지 얼마나 남았어요?':'How long until your next meal?';
    const clock=ko?'몇 시쯤요?':'What time?';
    const remaining=ko?'그럼 얼마나 남았어요?':'How long is left?';
    const feel=ko?'기대되세요?':'Are you looking forward to it?';
    const atLunch=ko?/오후 12시 45분/:/12:45 pm/;
    assert.match((await ask(meal)).text,atLunch);
    assert.match((await ask(remaining)).text,ko?/2시간 15분/:/2 hours and 15 minutes/);
    assert.match((await ask(ko?'다음 일정은 몇 시예요?':'When is your next activity?')).text,/11/);
    assert.match((await ask(clock)).text,/11/);
    assert.match((await ask(wait)).text,ko?/2시간 15분/:/2 hours and 15 minutes/);
    assert.equal(calls.length,0);
    assert.match((await ask(feel,false)).text,ko?/밥/:/meal/);
    assert.equal(calls.length,1);
    assert.doesNotMatch(JSON.stringify(calls),/local-meal-test|commute|lunch_local|work_focus|[0-9]|기대되세요|forward to it/);
    assert.match((await ask(ko?'왜요?':'Why?')).text,ko?/고파/:/hungry/);
    game.hour=11.75;
    assert.match((await ask(remaining)).text,/60/);
    assert.match((await ask(clock)).text,atLunch);
    hunger=1;
    assert.doesNotMatch((await ask(ko?'왜요?':'Why?')).text,/고파|hungry/);
    hunger=.1;
    game.hour=10.5;
    ai.run=()=>ko?'뭔가 먹고 싶어요.':'I want to eat something.';
    await ask(ko?'지금 뭐 하고 싶어요?':'What would you like to do now?',false);
    assert.match((await ask(clock)).text,atLunch);
    plan[2][1]=plan[3][0]=12.5;
    assert.doesNotMatch((await ask(clock)).text,/12/,'do not move a previous meal silently');
    assert.match((await ask(ko?'다음 식사는 언제예요?':'When is your next meal?')).text,/30/);
    delay=()=>{plan[2][1]=plan[3][0]=12.75;};
    ai.run=()=>{delay();return ko?'밥이 기대돼요.':'I look forward to a meal.';};
    assert.equal(await ask(feel,false),undefined,'a changed meal invalidates an in-flight thought');
    for(const [row,col,value] of [[1,0,11.2],[1,1,11.7],[2,2,'unknown'],[2,1,24],[3,1,12.75]]) {
      const was=plan[row][col];plan[row][col]=value;
      assert.doesNotMatch((await ask(meal)).text,/[0-9]/,'no inferred time over bad rows');
      plan[row][col]=was;
    }
    game.hour=12.8;
    assert.doesNotMatch((await ask(meal)).text,/[0-9]/);
  } finally {delete globalThis.window;}
}
// Use the actual night shift and breakfast from work-day. A person
// leaving at six plans to eat before they have time to rest at home.
for (const ko of [true,false]) {
  const npc={uuid:'worker-6',occupation:'생산직',age:37};
  const plan=npc.plan=varyDay([[0,8,'home_rest','home'],[8,9,'commute_transit','work'],
    [9,17,'work_focus','work'],[17,18,'commute_transit','home'],[18,24,'home_rest','home']],npc);
  const actor={npc,x:1,y:0,z:0,activity:'work_focus'};
  const game={renderer:{},hour:5.25,st:{pos:{x:0,y:0,z:0}},npc:{active:[actor],talkingTo:npc.uuid}};
  let energy=.15;
  const calendar={planAt,isMealActivity,dailyNeeds:()=>({ene:energy,hun:.8,soc:.7,fun:.65})};
  const calls=[];
  let change=()=>{};
  const ai={close(){},run(_,id,messages){
    calls.push(messages);
    change();
    return ko?'쉴 생각에 마음이 한결 편해져요.':'I’m looking forward to a rest.';
  }};
  globalThis.window={__game:game,__koopDetail:{calendar}};
  try {
    const read=()=>scene(sense),sample=await read();
    assert.equal(sample.facts.homewardMinute,360);
    assert.equal(sample.facts.mealMinute,405);
    assert.equal(sample.facts.restMinute,435);
    assert.equal(sample.facts.restIn,120);
    const nearby=sense(1,calendar,game,null).people[0];
    assert.ok(!('restMinute' in nearby || 'homewardMinute' in nearby));
    assert.ok(!JSON.stringify(sample.facts).includes('breakfast_local'));
    const chat=conversation(ai,read,ko),{revision}=chat.sync(sample);
    const ask=(text,directOnly=true)=>chat.ask({isDestroyed:()=>false,send(){}},'small',{text,revision,directOnly});
    const home=ko?'집에 언제 가세요?':'When do you head home?';
    const rest=ko?'언제 쉴 수 있어요?':'When can you rest?';
    const feel=ko?'기대되세요?':'Are you looking forward to it?';
    const later=ko?'그럼 몇 시쯤요?':'What time?';
    const left=ko?'몇 분 남았어요?':'How long is left?';
    for (const q of [home,rest]) {
      const tag=turn(sample,q,ko);
      const style=tone=>turn({...sample,tone},feel,ko,tag);
      assert.notEqual(style('quiet').system,style('outgoing').system);
      assert.doesNotMatch(style('careful').system,/careful|worker|[0-9]/);
    }
    const atRest=ko?/오전 7시 15분/:/7:15 am/;
    // A typed turn works from the very same day before installing a model.
    const local=text=>chat.ask({isDestroyed:()=>false,send(){}},'small',{text,revision,basic:true});
    assert.match((await local(rest)).text,atRest);
    assert.match((await local(feel)).text,ko?/쉴/:/rest/);
    assert.match((await local(ko?'왜요?':'Why?')).text,ko?/피곤/:/tired/);
    assert.match((await local(left)).text,ko?/120분/:/2 hours/);
    assert.equal((await local(ko?'산문을 지어 주세요.':'Write a poem.')).limited,true);
    assert.equal(calls.length,0);
    assert.match((await local(later)).text,atRest);
    assert.match((await ask(home)).text,ko?/오전 6시/:/6:00 am/);
    assert.match((await ask(left)).text,/45/);
    assert.match((await ask(ko?'다음 식사는 언제예요?':'When is your next meal?')).text,ko?/6시 45분/:/6:45 am/);
    assert.match((await ask(rest)).text,atRest);
    const shift=ko?'몇 시에 퇴근하세요?':'When do you get off work?';
    const school=ko?'하교는 언제 해요?':'When do you leave school?';
    const six=ko?/오전 6시/:/6:00 am/;
    const off=ko?'퇴근까지 몇 분 남았어?':'How long until your shift ends?';
    const end=ko?'하교까지 얼마나 남았어요?':'How long until school ends?';
    assert.match((await local(ko?'오늘 몇 시 퇴근해?':'When does your shift end?')).text,six);
    assert.match((await local(off)).text,/45/);
    assert.doesNotMatch((await local(end)).text,/[0-9]/);
    assert.match((await ask(shift)).text,six);
    assert.doesNotMatch((await ask(school)).text,/[0-9]/);
    assert.doesNotMatch((await ask(ko?'집에 언제 도착해요?':'When will you get home?')).text,/[0-9]/);
    calendar.storyRole=()=> 't';
    assert.doesNotMatch((await ask(shift)).text,/[0-9]/);
    assert.doesNotMatch((await local(off)).text,/[0-9]/);
    assert.match((await local(end)).text,/45/);
    assert.match((await ask(school)).text,six);
    delete calendar.storyRole;
    assert.doesNotMatch((await ask(later)).text,/[0-9]/,'the same minute for a different activity is stale');
    await ask(rest);
    assert.equal(calls.length,0);
    const feeling=await ask(feel,false);
    assert.match(feeling.text,ko?/쉴/:/rest/);
    assert.equal((await ask(feel,false)).text,feeling.text);
    assert.match((await ask(ko?'왜요?':'Why?')).text,ko?/피곤/:/tired/);
    assert.equal(calls.length,1);
    assert.doesNotMatch(JSON.stringify(calls),/worker|clock|breakfast|출근|퇴근|기대되세요|[0-9]/);
    game.hour=6.25;
    assert.match((await ask(left)).text,/60/);
    assert.match((await ask(later)).text,atRest);
    assert.equal((await ask(feel,false)).text,feeling.text);
    assert.equal(calls.length,1,'keep a reviewed line through a reason and a clock check');
    assert.doesNotMatch((await ask(home)).text,/[0-9]/,'do not report a departure that has passed');
    await ask(rest);
    change=()=>{plan[2][1]=plan[3][0]=7.5;};
    assert.equal(await ask(feel,false),undefined,'changed rest invalidates an outstanding reply');
    change=()=>{};
    assert.match((await ask(rest)).text,ko?/7시 30분/:/7:30 am/);
    energy=.9;
    assert.doesNotMatch((await ask(feel,false)).text,/피곤|쉴|tired|relief/);
    assert.equal(calls.length,2);
    game.hour=5.25;
    for (const [index,key,value] of [[1,1,6.5],[2,2,'unknown'],[3,3,'work'],[3,1,24.1]]) {
      const was=plan[index][key];plan[index][key]=value;
      assert.doesNotMatch((await ask(rest)).text,/[0-9]/);
      plan[index][key]=was;
    }
    plan[1][3]='visit7';
    assert.doesNotMatch((await ask(home)).text,/[0-9]/,'a ride to an unknown place is not a trip home');
    assert.match((await ask(rest)).text,/30/,'an explicit rest remains on the schedule');
  } finally { delete globalThis.window; }
}
// A schedule describes an intention. A person who waves outside can
// still have "home" on their calendar, even after bedtime.
{
  const plan = [[0, 8, 'home_rest'], [8, 16, 'work_focus']];
  const npc = { uuid:'outside', age:28, plan };
  const a = { x:0, y:0, z:1, npc, activity:'home_rest' };
  const g = { st:{pos:{x:0,y:0,z:0}}, npc:{active:[a]}, hour:2 };
  const calendar = { planAt:(_,h) => h<8 ? plan[0] : plan[1], sleepPeriod:(_,row,h) => h<6 };
  const city = streetMemory({count:4,hot:8,cold:12});
  const read = () => sense(1,calendar,g,null);
  const sample = async () => {
    const [row] = await city.sample(read());
    return {actor:npc.uuid,facts:row.facts};
  };
  assert.equal(read().sleeping,1);
  stepGait(a,0,.05,false,-3);
  const wave = await sample();
  assert.equal(wave.facts.activity,'out');
  assert.match(turn(wave,'지금 뭐 하세요?',true).direct,/손을 흔들/);
  assert.match(turn(wave,'What are you doing?',false).direct,/waving/);
  assert.match(turn(wave,'방금 손 흔드신 거예요?',true).direct,/손을 흔들/);
  stepGait(a,.07,.05,true);
  const moving = await sample();
  assert.match(turn(moving,'지금 뭐 하세요?',true).direct,/걷고/);
  assert.match(turn(moving,'방금 뭐 하고 계셨어요?',true).direct,/손을 흔들/);
  assert.equal(turn(moving,'Did you just wave?',false).direct,'I waved.');
  assert.doesNotMatch(turn(moving,'어디 가세요?',true).direct,/집|학교|회사/);
  a.xg=1;
  const waiting = await sample();
  assert.equal(waiting.facts.doing,'wait');
  a.xg=0;
  a._crossWalk=true;
  const crossing = await sample();
  assert.match(turn(crossing,'What are you doing?',false).direct,/crossing/);
  assert.match(turn(crossing,'What were you doing just now?',false).direct,/waiting to cross/);
  assert.equal(turn(crossing,'Did you just wave?',false).direct,'I can’t say for sure.');
  a._crossWalk=false;
  g.hour=7.75;
  assert.equal(read().people[0].nextMinute,480);
  a.activity='work_focus';
  g.hour=9;
  stepGait(a,.2,.05,true);
  const running = await sample();
  assert.match(turn(running,'지금 뭐 하세요?',true).direct,/뛰어/);
  assert.doesNotMatch(turn(running,'Hello!',false).system,/resting at home|I’m working right now/);
  stepGait(a,0,.05,false);
  const idle = await sample();
  assert.match(turn(idle,'지금 뭐 하세요?',true).direct,/밖에/);
  assert.match(turn(idle,'방금 뭐 하고 계셨어요?',true).direct,/뛰어/);
  assert.deepEqual(plan,[[0,8,'home_rest'],[8,16,'work_focus']]);
}
// The F8 prompt reads only the citizen in front of the player. Their actual
// plan and needs stay in the game, as they do in the paired PC observer.
const actor = { x:0, y:0, z:1, npc:{ uuid:'local', displayName:'private', plan:[[0,24,'work_focus']] } };
const local = { st:{pos:{x:0,y:0,z:0}}, npc:{ active:[actor] }, hour:11.9 };
const calendar = { planAt:(_, h) => [0, 24, h < 12 ? 'work_focus' : 'lunch_local'], isMealActivity:a => a === 'lunch_local' };
const sample = sense(1, calendar, local, null);
assert.equal(sample.people[0].cue, 'meal');
assert.deepEqual(sample.encounters, []);
assert.ok(!JSON.stringify(sample).includes('private'));
actor.z = 200;
assert.deepEqual(sense(1, calendar, local, null).people, []);
// The second greeting may involve a different coworker. Replaying the
// street log is not another encounter, but a later greeting ends the topic.
for (const ko of [true,false]) {
  const memory = streetMemory({count:4,hot:8,cold:12});
  const person = {...actor,z:1,activity:'commute_transit',b5:[0,0,0]};
  const npc = {active:[person],talkingTo:'local',encounters:[]};
  const g = {...local,npc,renderer:{},desktopView:{street:{session:3}}};
  const minds = new Map();
  const read = full => scene(full ? sense : undefined);
  const sample = async () => {
    const street = sense(1,calendar,g,null);
    assert.doesNotMatch(JSON.stringify(street),/PRIVATE_GUEST|"PRIVATE"|private/);
    const [row] = await memory.sample(street);
    minds.set('local',row);
    return row;
  };
  const meet = () => npc.encounters.push(['stamp'+npc.encounters.length,g.hour.toFixed(2),
    'PRIVATE_ID'+npc.encounters.length,'PRIVATE_GUEST','local','PRIVATE', 'cow','',348,201]);
  globalThis.window = {__game:g,__koopDetail:{calendar,minds}};
  try {
    const who = ko ? '아까 누구 만났어요?' : 'Who did you meet earlier?';
    const how = ko ? '반가웠어요?' : 'Was it nice to see them?';
    const again = ko ? '만나니까 기분이 어땠어요?' : 'How did that feel?';
    const why = ko ? '왜요?' : 'Why?';
    const met = ko ? '그분하고 전에도 만났어요?' : 'Have you met them before?';
    const walked = ko ? '전에도 같이 걸었어요?' : 'Have you walked together before?';
    const talked = ko ? '예전에도 얘기 나눴어요?' : 'Have you talked with them before?';
    const forgot = ko ? /기억나지/ : /don’t remember/;
    const certain = ko ? /확실히/ : /for sure/;
    const answer = ko ? '낯익은 얼굴에 미소가 번져요.' : 'A familiar face makes me smile.';
    const unsure = ko ? /어느 만남/ : /which encounter/;
    let speak = () => answer;
    const requests = [], sender = {isDestroyed:()=>false,send(){}};
    const ai = {close(){},async run(_,id,messages){requests.push(messages);return speak();}};
    const chat = conversation(ai,read,ko);
    const {revision} = chat.sync(await read(false));
    const ask = async (text,directOnly=false) => (await chat.ask(sender,'small',{text,revision,directOnly}))?.text;
    assert.match(await ask(how),unsure);
    meet();
    const entry = npc.encounters.at(-1);
    entry.pending = true;
    entry.earlier = 'both';
    assert.equal((await sample()).meetingSerial,undefined);
    entry.pending = false;
    entry.earlier = 'PRIVATE_GUEST';
    const first = await sample();
    assert.equal(first.facts.met,'cow');
    assert.equal((await read(false)).topic,'meeting');
    assert.equal(chat.sync(await read(true)).meeting,undefined);
    assert.match(await ask(who,true),ko?/직장 동료/:/coworker/);
    assert.equal(first.earlier,undefined);
    assert.match(await ask(met,true),forgot);
    assert.equal(await ask(how,true),undefined);
    assert.equal(requests.length,0);
    assert.equal((await sample()).meetingSerial,first.meetingSerial);
    if (ko) speak = () => '안녕하세요, ' + answer;
    assert.equal(await ask(how),answer);
    assert.equal(requests[0].length,2);
    assert.doesNotMatch(JSON.stringify(requests),/private|local|cow|동료|직장|stamp|[0-9]/i);
    speak = () => assert.fail('repeated feelings should not run the model again');
    assert.equal(await ask(again,true),undefined);
    assert.equal(await ask(again),answer);
    assert.equal(requests.length,1);
    person.b5[2] = -.9;
    assert.match(await ask(why),ko?/반갑/:/nice/,'explain only the feeling just expressed');
    assert.equal(requests.length,1);
    person.b5[2] = 0;
    for (const invented of ko ? ['민수를 보니 기분이 좋아요.','내일 또 만나기로 해서 웃음이 나요.'] :
      ['I smile when I see Alex.', 'I smile at plans to meet tomorrow.']) {
      await ask(who,true);
      speak = () => invented;
      assert.match(await ask(again),ko?/생각하니/:/thinking about it/);
    }
    await ask(who,true);
    speak = () => { person.b5[2] = .9; return answer; };
    assert.match(await ask(how),ko?/얘기하고 싶은/:/talking a little longer/);
    person.b5[2] = 0;
    assert.match(await ask(why),ko?/이런저런/:/brings/);
    await ask(who,true);
    speak = async () => {
      meet();
      assert.notEqual((await sample()).meetingSerial,first.meetingSerial);
      return answer;
    };
    assert.match(await ask(again),unsure);
    assert.match(await ask(how),unsure);
    await ask(who,true);
    speak = () => {person.re={ph:'talk',mate:{},e:{id:8,kind:'hit'}}; return answer;};
    assert.match(await ask(how),ko?/겨를/:/right now/);
    delete person.re;
    assert.equal(requests.length,6);
    await ask(who,true);
    speak = () => answer;
    assert.equal(await ask(how),answer);
    person.b5[2] = .9;
    speak = () => ko ? '수다를 더 떨고 싶어 해요.' : 'They want to chat longer.';
    const refreshed = await ask(again);
    assert.match(refreshed,ko?/얘기하고 싶은/:/talking a little longer/);
    assert.equal(await ask(how),refreshed);
    assert.equal(requests.length,8);
    meet();
    await sample();
    assert.match(await ask(again),unsure,'new encounter with the same role');
    for (const code of ['talk','walk','both',undefined]) {
      meet();
      npc.encounters.at(-1).earlier = code;
      const r = await sample();
      assert.equal(r.earlier,code);
      assert.equal(r.facts.earlier,undefined);
      assert.equal(chat.sync(await read(true)).earlier,undefined);
      if (code !== 'talk') assert.match(await ask(met,true),certain,'another person with the same occupation');
      await ask(who,true);
      const line = await ask(ko ? '자주 만나세요?' : 'Do you see them often?',true);
      assert.match(line,!code ? forgot : code === 'walk' ? ko ? /같이 걸/ : /walked/ : ko ? /얘기/ : /talked/);
      assert.match(await ask(talked,true),!code || code === 'walk' ? forgot : ko ? /얘기/ : /talked/);
      assert.match(await ask(walked,true),!code || code === 'talk' ? forgot : ko ? /같이 걸/ : /walked/);
      if (code === 'both') assert.match(await ask(met,true),ko ? /얘기.*같이 걸/ : /talked.*walked/);
    }
    assert.equal(requests.length,8);
    // A scheduled walk belongs to the current meeting. The earlier
    // answer can only come from the pair's previous, confirmed activity.
    for (const [kind,label] of [['friend_walk',ko?/친구랑 같이 걸/:/walked with a friend/],
      ['friend',ko?/친구를 만났/:/ran into a friend/],['cow_walk',ko?/직장 동료랑 같이 걸/:/walked with a coworker/],
      ['nb_walk',ko?/이웃이랑 같이 걸/:/walked with a neighbour/]]) {
      meet();
      const row = npc.encounters.at(-1);
      row[6] = kind;
      row.earlier = 'talk';
      const value = await sample();
      assert.equal(value.facts.met,kind.split('_')[0]);
      assert.equal(!!value.facts.strolled,kind.endsWith('_walk'));
      assert.match(await ask(who,true),label);
      assert.match(await ask(walked,true),forgot);
      assert.match(await ask(talked,true),ko?/얘기/:/talked/);
    }
    assert.equal(requests.length,8);
    meet(); await sample();
    if (ko) {
      await ask(who,true);
      person.b5[2] = -.9;
      speak = () => '내 아는 얼굴이 마음이 편해요.';
      assert.equal(await ask(how),'아는 얼굴을 보니 마음이 놓여요.');
    }
    person.b5[2] = 0;
    await ask(who,true);
    g.hour += 2.1;
    assert.equal((await sample()).meetingSerial,undefined);
    assert.match(await ask(met,true),certain);
    assert.notEqual((await read(false)).topic,'meeting');
    assert.match(await ask(how),unsure);
    assert.equal(requests.length,ko ? 9 : 8);
    for (const guide of [false,true]) {
      const guest='PRIVATE_ID'+npc.encounters.length;
      npc.encounters.push(['stamp'+npc.encounters.length,g.hour.toFixed(2),
        guide?guest:'local','PRIVATE',guide?'local':guest,'PRIVATE_GUEST','ask_exit','',350,198]);
      npc.encounters.at(-1).earlier='both';
      const visit=await sample();
      assert.equal(visit.earlier,undefined);
      assert.equal(visit.facts.met,guide?'guide_exit':'ask_exit');
      const last=await ask(who,true);
      assert.match(last,ko?guide?/지하철 입구 쪽을 알려/:/지하철 입구 가는 길을 물어/:
        guide?/gave someone directions to the subway/:/asked a passerby how to get to the subway/);
      const prompt=ko?(guide?'길을 알려 줬어요?':'아까 길 물어봤어요?'):
        (guide?'Did you give someone directions?':'Did you ask for directions?');
      assert.equal(await ask(prompt,true),last);
      assert.match(await ask(met,true),forgot);
      const n=requests.length;
      speak=()=>ko?'지하철역에 도착하니 한결 마음이 놓여요.':'I feel relieved at the station.';
      const feeling=await ask(again);
      assert.match(feeling,ko?guide?/도움이 되면/:/마음이 한결 놓여/:guide?/hope that helps/:/I feel relieved now/);
      assert.doesNotMatch(JSON.stringify(requests.at(-1)),/지하철|입구|시장|행인|길을|역에|subway|passerby|PRIVATE|ask_|guide_|station|market/i);
      assert.equal(await ask(again),feeling);
      assert.match(await ask(why),ko?guide?/설명/:/알려 주셨/:guide?/guidance/:/way to go/);
      assert.equal(requests.length,n+1);
      const arrived=await ask(ko?(guide?'그분은 잘 찾아가셨나요?':'길 찾았어요?'):
        (guide?'Did they get there?':'Did you find the way?'));
      assert.match(arrived,ko?guide?/모르겠어요/:/방향은 안내받았어요/:guide?/don’t know/:/right direction/);
      assert.equal(await ask(how),feeling,'a clarification does not replace the feeling');
      assert.equal(requests.length,n+1);
      await ask(who,true);
      assert.match(await ask(why),ko?guide?/물어보시/:/방향|어느 쪽/:guide?/asked/:/which way/);
    }
  } finally { delete globalThis.window; }
}
// A single read for F8 must match the street observer. The page never
// receives the question and the model never receives the actor's key.
{
  const memory = streetMemory({ count:4,hot:8,cold:12 });
  actor.z = 1;actor.activity = 'commute_transit';
  local.npc.talkingTo = 'local';
  local.renderer = {};
  local.desktopView = { street:{ session:1 } };
  const read = () => sense(1,calendar,local,null);
  actor.activity = 'work_focus';
  await memory.sample(read());
  actor.activity = 'commute_transit';
  const sample = read();
  sample.people[0].incident = { event:5,kind:'hit',role:'call',reported:119,sawPolice:true };
  sample.encounters = [{stamp:'now',a:'local',b:'other',kind:'cow',age:0}];
  const [row] = await memory.sample(sample);
  globalThis.window = { __game:local, __koopDetail:{calendar,minds:new Map([['local',row]])} };
  let s;
  try {
    const menu=await scene();
    assert.equal(menu.topic,'event');
    assert.equal(menu.facts,undefined,'no incident details or memories on a background poll');
    s = await scene(sense);
    // A new exchange can start while the previous worker sample still
    // holds the last collision. Keep each caller with their own event.
    const report=async q=>turn(await scene(sense),q,true).direct;
    const incident={id:6,kind:'hit',who:'secret person'};
    actor.re={e:incident,ph:'talk',mate:{},line:'private bubble',told:true};
    const live=await scene(sense);
    assert.doesNotMatch(JSON.stringify(live.facts),/private bubble|secret person|eventSerial|"event":6/);
    assert.match(turn(live,'지금 뭐 하고 싶어요?',true).direct,/마음/);
    assert.doesNotMatch(await report('누가 신고했어요?'),/119|112/);
    assert.match(await report('그 전에 누가 신고했어요?'),/119/);
    const F={by:{key:'other'},to:112};
    local.traffic={dispatch:{roadside:{sites:new Set([{events:new Set([incident]),job:{F}}])}}};
    assert.doesNotMatch(await report('누가 신고했어요?'),/119|112/);
    F.by.key='local';
    assert.match(await report('누가 신고했어요?'),/112/);
    assert.match(await report('그 전에 누가 신고했어요?'),/119/);
    delete local.traffic;
    actor.re.e={id:5,kind:'hit'};
    assert.match(await report('누가 신고했어요?'),/119/,'same event keeps a confirmed call');
    actor.re.e={id:4,kind:'fire'};
    assert.match(await report('누가 신고했어요?'),/119/,'renewing an older event cannot replace the latest one');
    window.__koopDetail.minds.clear();
    assert.equal((await scene()).topic,'event');
    assert.match(await report('무슨 일이 있었어요?'),/불/);
    assert.equal(row.eventSerial,5);
    assert.equal(row.facts.event.to,119);
    delete actor.re;
    const schedule={next:'meal',nextMinute:735,nextIn:16};
    window.__koopDetail.minds.set('local',{facts:schedule});
    assert.equal((await scene()).topic,'remember');
    schedule.nextIn=15;
    const soon=await scene();
    assert.equal(soon.topic,'left');
    assert.equal(soon.facts,undefined);
    assert.doesNotMatch(JSON.stringify(soon),/nextMinute|nextIn/);
  } finally { delete globalThis.window; }
  assert.equal(s.name,'private');
  for (const q of ['지금 뭐 하세요?', '방금 뭐 하고 계셨어요?', '다음 일정은 뭐예요?', '누가 신고했어요?', '경찰차 왔어요?', '누구 만났어요?']) {
    const line=residentReply(row,q,false);
    assert.ok(line,q);
    assert.equal(turn(s,q,true).direct,line);
  }
  assert.match(turn(s,'구급차 왔어요?',true).direct,/확실히/,'a call is not evidence of arrival');
  assert.match(turn(s,'What is next for you?',false).direct,/planning to eat/);
  assert.match(turn(s,'다음 일정은 언제예요?',true).direct,/확실히/,'a sample fifteen minutes ahead has no exact start time');
  const shift={...s,facts:{...s.facts,nextMinute:735}};
  assert.match(turn(shift,'다음 일정은 몇 시인가요?',true).direct,/오후 12시 15분/);
  assert.doesNotMatch(turn(shift,'무슨 기분이에요?',true).system,/735|12시 15분/);
  for(const nextMinute of [1440,0,-123,Infinity,12.3,'UNTRUSTED']) {
    assert.match(turn({...s,facts:{...s.facts,nextMinute}},'다음 일정은 언제예요?',true).direct,/확실히/);
  }
  for(const nextIn of [0,736,-1,Infinity,1.5,'12',undefined]) {
    assert.match(turn({...shift,facts:{...shift.facts,nextIn}},'다음 일정까지 몇 분 남았어요?',true).direct,/확실히/);
  }
  const later={...shift,facts:{...shift.facts,nextIn:91}};
  assert.match(turn(later,'다음 일정까지 얼마나 남았어요?',true).direct,/1시간 31분/);
  assert.match(turn({...later,facts:{...later.facts,nextMinute:90}},'다음 일정까지 몇 분 남았어요?',true).direct,/확실히/);
  assert.match(turn(s,'오늘 점심 뭐 드셨어요?',true).direct,/생각/);
  s.prompt = s.role = s.region = s.facts.text = 'UNTRUSTED';
  s.facts.event.who = 'UNTRUSTED';
  const {system} = turn(s,'어떻게 지내세요?',true);
  for (const re of [/아까는 일/,/이동 중/,/밥을 먹을 생각/,/동료/,/119/,/순찰차/]) assert.match(system,re);
  assert.doesNotMatch(system,/local|private|UNTRUSTED|other|work_focus|11\.9/);
  const bad = { ...s, facts:{ activity:'__proto__', doing:'constructor', next:'UNTRUSTED', met:'__proto__' } };
  assert.doesNotMatch(turn(bad,'Hello!',false).system,/UNTRUSTED|private/);
  const runs=[],words=[];
  let release,called,closed=0;
  const ai = {async run(action,id,messages,partial) {
    runs.push(messages);
    partial('잠깐');
    if (called) { called(); await new Promise(done => { release=done; }); }
    partial('늦은 답변');
    return '<think>hidden</think>대답';
  },close(){ closed++; }};
  const sender={isDestroyed:()=>false,send:(_,line)=>words.push(line)};
  const chat=conversation(ai,async()=>s,true);
  const ask=(text,revision=chat.sync(s).revision)=>chat.ask(sender,'small',{text,revision});
  const shortcut=text=>chat.ask(sender,'small',{text,revision:chat.sync(s).revision,directOnly:true});
  assert.equal(await shortcut('어떤 점이 제일 마음에 들어요?'),undefined,'a shortcut cannot fall through to a model');
  assert.match((await ask('누가 신고했어요?')).text,/119/);
  assert.equal(runs.length,0,'no model start on a verifiable question');
  assert.equal((await ask('잘 지내세요?')).text,'대답');
  assert.equal(runs.length,1);
  const start=new Promise(done=>{called=done;});
  const pending=ask('기다리던 말');
  await start;
  const prior=chat.sync(s).revision;
  s={...s,session:2};
  const next=chat.sync(s);
  assert.notEqual(next.revision,prior);
  assert.notEqual(next.actor,s.actor);
  assert.equal(closed,1);
  release();called=null;
  assert.equal(await pending,undefined,'discard a response after a body switch');
  assert.equal(words.length,2);
  assert.match(words[0],/119/);
  assert.equal(words[1],'대답','neither an unchecked draft nor a late response reaches the resident window');
  assert.equal(await ask('wrong actor',prior),undefined);
  await ask('반가워요.');
  assert.equal(runs.at(-1).length,2);
  assert.doesNotMatch(JSON.stringify(runs.at(-1)),/기다리던|지내세요|wrong actor|UNTRUSTED/);
  s={ ...s,actor:'other',facts:null };
  await ask('안녕하세요.');
  assert.equal(runs.at(-1).length,2,'different resident, same body');
  assert.doesNotMatch(JSON.stringify(runs.at(-1)),/순찰차|119|반가워요/);
  ai.run=async (_,id,messages,partial,sentence)=>{
    partial('어제는');
    assert.equal(sentence('<think>hidden.</think>생각'),undefined);
    assert.equal(sentence('좋아요. 어제는 아니었어요.'),'좋아요.');
    return '어제는 빵을 먹었어요. 괜찮죠?';
  };
  assert.match((await ask('어떤 음식 좋아하세요?')).text,/모르겠/);
  assert.doesNotMatch(words.join(' '),/어제|빵|늦은 답변|잠깐/);
  ai.run=async()=> '119에 신고했어요.';
  assert.match((await ask('기분은 어때요?')).text,/모르겠/);
  ai.run=async()=> '우리는 친한 친구예요.';
  assert.match((await ask('오늘 만날까요?')).text,/모르겠/);
  ai.run=async()=> '음식이 나왔어요.';
  assert.match((await ask('배고프세요?')).text,/모르겠/);
  for (const mixed of ['오늘도 잘 지过了어요.', 'Assistant: 좋아요.', 'https://example.invalid 에서 봐요.']) {
    ai.run=async()=>mixed;
    assert.match((await ask('한마디 해주세요.')).text,/모르겠/);
  }
  s={...s,service:'seated'};
  ai.run=async()=> '기다리는 동안 잠깐 얘기해요.';
  assert.match((await ask('기다리면서 뭘 할까요?')).text,/기다리는 동안/);
  const waiting=words.length;
  ai.run=async()=>{ s={...s,service:'served'};return '좀 더 기다려야겠어요.'; };
  assert.equal(await ask('이제 어쩔까요?'),undefined);
  assert.equal(words.length,waiting,'a message from before the tray arrived stays private');
  ai.run=async (_,id,messages)=>{
    assert.equal(messages.length,2,'no stale table history after service');
    return '냄새가 참 좋아요.';
  };
  assert.match((await ask('어떤 느낌인가요?')).text,/냄새/);
  s={...s,service:undefined};
  ai.run=async()=> '산책이 좋아요. 어제는 빵을 먹었어요.';
  assert.equal((await ask('뭐가 즐거워요?')).text,'산책이 좋아요.');
  s={...s,facts:{activity:'out',doing:'food',next:'shift',hobby:'골목 카페,편집숍 나들이'}};
  let prompt;
  ai.run=async (_,id,messages)=>{prompt=messages;return '조용한 분위기가 마음에 들어요.';};
  const hobby=(await shortcut('취미가 뭐예요?')).text;
  assert.match(hobby,/카페/);
  assert.equal(prompt,undefined);
  await ask('어떤 점이 제일 마음에 들어요?');
  assert.deepEqual(prompt.slice(1,-1),[{role:'user',content:'취미가 뭐예요?'},{role:'assistant',content:hobby}]);
  await ask('더 이야기해 주세요.');
  assert.equal(prompt.length,4,'only the preceding free turn survives');
  assert.doesNotMatch(JSON.stringify(prompt.slice(1)),/취미|카페/);
  const plan=(await ask('다음 일정은 뭐예요?')).text;
  assert.match(plan,/일을 시작/);
  s={...s,facts:{...s.facts,nextMinute:810,nextIn:17}};
  prompt=undefined;
  await shortcut('다음 일정은 뭐예요?');
  assert.match((await ask('그럼 몇 시쯤요?')).text,/오후 1시 30분/);
  assert.match((await shortcut('다음 일정은 몇 시예요?')).text,/오후 1시 30분/);
  s.facts.nextIn=14;
  assert.match((await ask('이제 몇 분 남았어요?')).text,/14분/);
  assert.equal(prompt,undefined,'recheck the clock without inference');
  await ask('앞두고 어떤 기분이세요?');
  assert.equal(prompt[2].content,plan,'keep only the still-current plan');
  assert.doesNotMatch(JSON.stringify(prompt),/810|1시 30분|14분|17분/);
  await shortcut('다음 일정은 몇 시예요?');
  s.facts.nextMinute=825;
  prompt=undefined;
  assert.match((await ask('몇 시예요?')).text,/확실히/);
  await shortcut('다음 일정은 몇 시예요?');
  s.facts.nextMinute=830;
  assert.match((await ask('얼마나 남았어요?')).text,/확실히/);
  assert.equal(prompt,undefined,'a changed appointment must not be inferred');
  await shortcut('다음 일정은 몇 시예요?');
  s.facts.nextMinute=840;
  await ask('어떤 기분이세요?');
  assert.equal(prompt.length,2,'the same activity at a different time is a new plan');
  await shortcut('다음 일정은 몇 시예요?');
  const free=ai.run;
  ai.run=async()=>{ s={...s,facts:{...s.facts,nextMinute:855}};return '오늘도 기운을 내야죠.'; };
  assert.equal(await ask('일하러 가는 기분은 어때요?'),undefined,'a moved shift invalidates a pending opinion');
  ai.run=async()=> '오후 5시에 만나요.';
  assert.equal((await ask('오늘 뭐 할까요?')).text,plan,'no invented appointment');
  ai.run=free;
  await ask('다음 일정은 뭐예요?');
  s={...s,facts:{activity:'out',doing:'food'}};
  await ask('그건 어때요?');
  assert.equal(prompt.length,2,'no stale plan, earlier hobby or prior preference');
  assert.doesNotMatch(JSON.stringify(prompt),/취미|카페|일을 시작|분위기/);
  s={...s,facts:{hobby:'골목 카페,편집숍 나들이'}};
  await ask('취미가 뭐예요?');
  assert.match((await ask('기억나요?')).text,/확실히/);
  await ask('그 얘기 더 해 주세요.');
  assert.equal(prompt.length,2,'a different topic supersedes the hobby, no uncertain reply in model history');
  s={...s,actor:''};
  words.length=0;
  ai.run=async (_,id,messages,partial,sentence)=>{
    assert.equal(sentence,undefined);
    partial('안녕');
    return '안녕하세요. 반가워요.';
  };
  assert.equal((await ask('안녕하세요!')).text,'안녕하세요. 반가워요.');
  assert.equal(await shortcut('지금 뭐 하세요?'),undefined,'a shortcut never addresses the guide');
  assert.deepEqual(words,['안녕'],'the guide retains streaming');
  console.log('[PASS] F8 and street facts, no model on direct questions, private character sessions and late answers');
}
{
  // Replay the panel script with a slow game renderer. An old state poll
  // can still say "chat" several frames after the reviewed turn returned.
  const elements=new Map(), requests=[];
  function element(id) {
    if (!elements.has(id)) elements.set(id,{dataset:{},classList:{toggle(){}},add(){},setAttribute(){},
      append(){},replaceChildren(){},scrollIntoView(){},focus(){this.focused=true;}});
    return elements.get(id);
  }
  const document={documentElement:{},getElementById:element,createElement:()=>element(Symbol())};
  const data=(task='',revision=2)=>({ko:true,enabled:true,scene:{actor:String(revision),session:1,revision},
    ai:Object.freeze({task,engine:true,free:1e9,supported:true,list:[{id:'small',name:'Qwen',size:1e9,installed:true}]})});
  const pc={onWords(){},call:(action,...args)=>new Promise(resolve=>requests.push({action,resolve,args}))};
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  let poll;
  vm.runInNewContext(await fs.readFile('apps/desktop/pc.js','utf8'),{window:{pc},document,Option:class {},
    addEventListener(){},setInterval:fn=>{poll=fn;}});
  requests.shift().resolve(data()); await flush();
  const input=element('input');
  assert.equal(requests.length,0,'opening F8 never starts a model');
  input.value='   '; input.oninput({isTrusted:true});
  input.value='안녕'; input.oninput({isTrusted:false});
  assert.equal(requests.length,0);
  input.oninput({isTrusted:true});
  input.value+='하세요'; input.oninput({isTrusted:true});
  assert.equal(requests.length,1);
  const draft=requests.shift();
  assert.equal(draft.action,'prepare');
  assert.deepEqual(draft.args,['small'],'the draft stays in the input');
  const submit=()=>{
    input.value='안녕하세요'; input.focused=false;
    const done=element('chat').onsubmit({preventDefault(){}});
    assert.ok(input.disabled);
    return done;
  };
  const first=submit();
  const chat=requests.shift();
  assert.equal(chat.action,'chat');
  draft.resolve();
  poll(); requests.shift().resolve(data('check')); await flush();
  poll(); poll();
  assert.equal(requests.length,1,'keep a single background read in flight');
  const old=requests.shift();
  chat.resolve({text:'반갑습니다.',actor:'2'}); await flush();
  assert.ok(input.focused && !input.disabled,'ready without another game frame');
  assert.equal(requests.length,0);
  old.resolve(data('chat')); await first; await flush();
  assert.ok(!input.disabled,'late state cannot lock the keyboard');
  const interrupted=submit();
  requests.shift().resolve(undefined); await flush();
  assert.ok(input.disabled && !input.focused,'cancelled turns wait for a fresh identity');
  requests.shift().resolve(data('',3)); await interrupted;
  assert.ok(!input.disabled && input.focused);
  // A reset changes the revision in the main process before the panel
  // can see it. Do not send a new question with the discarded revision.
  for (const restart of [element('reset').onclick,element('model').onchange]) {
    poll();
    const stale=requests.shift(), done=restart(), clear=requests.shift();
    assert.equal(clear.action,'reset');
    assert.ok(input.disabled && element('askMore').disabled,'lock during a session change');
    clear.resolve();await flush();
    const next=requests.shift();
    assert.equal(next.action,'state');
    stale.resolve(data('',3));await flush();
    assert.ok(input.disabled,'wait for the fresh revision after clearing');
    await submit();
    assert.equal(requests.length,0);
    next.resolve(data('',4));await done;
    assert.ok(!input.disabled && !element('askMore').disabled);
  }
  console.log('[PASS] F8 unlocks after a validated reply, coalesces polls and waits on interruption');
}
// Run both languages through the actual panel, trusted conversation and
// direct-answer selector. Neither a network nor a model is available.
for (const ko of [true,false]) {
  const elements=new Map(), sent=[];
  let visibleReply;
  function element(id) {
    if (!elements.has(id)) elements.set(id,{dataset:{},classList:{toggle(){}},add(){},setAttribute(){},
      append(){},replaceChildren(){},scrollIntoView(){visibleReply=this.textContent;},focus(){this.focused=true;}});
    return elements.get(id);
  }
  const document={documentElement:{},getElementById:element,createElement:()=>element(Symbol())};
  let s={actor:'resident',name:'시민',revision:1,session:1,topic:'before',company:'friend',returning:true,
    facts:{activity:'out',doing:'food',last:'work',next:'shift',nextMinute:810,nextIn:8,need:'hungry',
      event:{kind:'hit',role:'call',to:119},hobby:'골목 카페,편집숍 나들이'}};
  const sender={isDestroyed:()=>false,send(){}};
  const chat=conversation({run(){assert.fail('unexpected inference');}, close(){}},async()=>s,ko);
  const model={id:'small',name:'Qwen',size:1107409472,installed:false};
  model.required=installBytes(model,false);
  const ai={task:'',engine:false,free:2e9,supported:ko,list:[model]};
  const pc={onWords(){},async call(action,id,input){
    if (action==='state') return {ko,enabled:true,scene:chat.sync(s),ai};
    assert.equal(action,'chat');
    assert.equal(input.directOnly,true);
    const result=await chat.ask(sender,id,input);
    sent.push([input.text,result?.text]);
    return result;
  }};
  let poll;
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  vm.runInNewContext(await fs.readFile('apps/desktop/pc.js','utf8'),{window:{pc},document,Option:class {},
    addEventListener(){},setInterval:fn=>{poll=fn;}});
  await flush();
  assert.ok(!element('talk').hidden && !element('questions').hidden && !element('chat').hidden);
  assert.equal(element('install').hidden,!ko);
  const space = async (free, blocked, label) => {
    ai.free=free;
    poll();await flush();
    assert.equal(element('install').disabled,blocked);
    assert.equal(element('msg').textContent,label);
    assert.ok(!element('askNow').disabled && !element('questions').hidden);
  };
  ai.supported=true;
  const reserve=512*1024*1024;
  assert.equal(model.required,model.size+120000000+reserve);
  await space(1250000000,true,ko?'0.52 GB 더 필요':'Free up 0.52 GB');
  await space(model.required-1,true,ko?'0.01 GB 더 필요':'Free up 0.01 GB');
  await space(model.required,false,ko?'필요 공간 1.77 GB':'Allow 1.77 GB');
  // A quota can interrupt a write even when the next poll sees free space.
  ai.selected=model.id;ai.problem='space';
  await space(2e9,false,ko?'공간 부족으로 설치가 멈췄어요.':'Install stopped. Disk was full.');
  ai.problem='';
  ai.engine=true;model.partial=500000000;
  model.required=installBytes(model,true);
  assert.equal(model.required,model.size-model.partial+reserve);
  await space(model.required,false,ko?'0.50 GB 받음, 1.15 GB 필요':'0.50 GB saved, 1.15 GB needed');
  assert.equal(installBytes({...model,installed:true},false),120000000+reserve);
  assert.equal(installBytes({...model,installed:true},true),0);
  ai.supported=ko;
  poll();await flush();
  async function type(value) {
    const n=sent.length, box=element('input');
    box.value=value;
    box.oninput({isTrusted:true});
    assert.equal(sent.length,n,'no request before submission');
    await element('chat').onsubmit({preventDefault(){}});
    assert.equal(sent.length,n+1);
    assert.equal(sent[n][0],value);
    assert.equal(box.value,'');
    assert.ok(box.focused);
    return visibleReply;
  }
  assert.match(await type(ko?'다음 일정은 몇 시예요?':'What time is your next activity?'),/1시 30분|1:30 pm/);
  assert.match(await type(ko?'몇 분 남았어요?':'How long is left?'),/8분|8 minutes/);
  assert.match(await type(ko?'시 한 편 지어 줄래요?':'Write a haiku about marbles.'),/로컬 AI|local model/);
  assert.ok(!element('questions').hidden && !element('input').disabled);
  const press=async id=>{
    const b=element(id), n=sent.length, text=b.title;
    const install=element('install'), hidden=install.hidden;
    const promise=b.onclick();
    assert.ok(b.disabled);
    assert.equal(install.hidden,hidden,'the model install row must not resize during a quick answer');
    assert.ok(install.disabled);
    await b.onclick();
    await promise;
    assert.ok(!b.disabled && b.focused);
    assert.equal(install.hidden,hidden);
    assert.ok(!install.disabled);
    assert.equal(sent.length,n+1);
    assert.equal(sent[n][0],text);
    assert.ok(sent[n][1],text);
    assert.equal(visibleReply,sent[n][1],'scroll to the full answer, including non-streaming replies');
    assert.doesNotMatch(sent[n][1],/확실히|can’t say/i,text);
    return sent[n][1];
  };
  await press('askNow');await press('askNext');await press('askMore');
  assert.match(await press('askHobby'),/카페|caf/i);
  for (const topic of ['company','meeting','event','mood','remember','left','order']) {
    s={...s,topic,timed:true};
    if (topic==='meeting') s.facts={...s.facts,met:'nb'};
    if (topic==='order') s.facts={...s.facts,doing:'seated'};
    poll();await flush();
    assert.equal(element('askMore').dataset.topic,topic);
    const answer=await press('askMore');
    if (topic==='meeting') assert.match(answer,/이웃|neighbou?r/);
    if (topic==='left') assert.match(answer,/8분|8 minutes/);
  }
  assert.match(await press('askNext'),/1시 30분|1:30 pm/);
  const box=element('input');
  box.value=ko?'임시 입력': 'Private draft';
  box.oninput({isTrusted:true});
  ai.engine=ai.supported=ai.list[0].installed=true;
  poll();await flush();
  assert.ok(!element('chat').hidden);
  await element('chat').onsubmit({preventDefault(){}});
  assert.match(visibleReply,/로컬 AI|local model/,'never pass a model-free draft on to a newly available engine');
  element('input').value='draft';
  await press('askHobby');
  assert.equal(element('input').value,'draft');
  s={...s,actor:'other',paused:true};
  poll();await flush();
  assert.ok(element('questions').hidden);
  assert.equal(element('input').value,'','a private draft never follows a new partner');
  const n=sent.length;
  await element('askHobby').onclick();
  assert.equal(sent.length,n);
  console.log('[PASS] Resident shortcuts, table and witness changes, no model or guide fallback',ko?'ko':'en');
}
try {
  const ai = localAi(dir, () => assert.fail('unexpected network access'));
  const start = await ai.state();
  ai.prepare('../file');
  ai.prepare('small');
  ai.prepare('small');
  ai.unload();
  assert.equal((await ai.state()).task,'');
  assert.ok(start.list.every(m => m.required === installBytes(m,start.engine)));
  await ai.run('install', '../file');
  assert.equal((await ai.state()).task, '');
  assert.deepEqual(await fs.readdir(dir), []);
  ai.prepare('small');
  await ai.run('chat', 'small', [], () => assert.fail('uninstalled model'));
  if ((await ai.state()).supported) assert.equal((await ai.state()).problem, 'missing');
  ai.close();
  await fs.writeFile(part, data.subarray(0, 4));
  await get((url, options) => {
    assert.equal(url, spec.url);
    assert.equal(options.credentials, 'omit');
    assert.equal(options.headers.Range, 'bytes=4-10');
    return response(data.subarray(4), 'bytes 4-10/11');
  });
  assert.deepEqual(await fs.readFile(file), data);
  assert.equal(progress.at(-1), 11);
  assert.ok(!await exists(part));
  await fs.unlink(file);
  await fs.writeFile(part, Buffer.from('bad'));
  await assert.rejects(get(() => response(data, 'bytes 0-10/11')), /network/);
  assert.ok(!await exists(file));
  await get(() => response(data)); // A server can ignore the range.
  assert.deepEqual(await fs.readFile(file), data);
  await fs.unlink(file);
  await assert.rejects(get(() => response(Buffer.alloc(data.length))), /integrity/);
  assert.ok(!await exists(file) && !await exists(part));
  await assert.rejects(get(() => response(data.subarray(0, 6))), /network/);
  assert.equal((await fs.stat(part)).size, 6);
  await assert.rejects(get(() => assert.fail('cancelled request'), AbortSignal.abort()), {name:'AbortError'});
  assert.ok(!await exists(file));
  await fs.writeFile(part, Buffer.alloc(data.length));
  await assert.rejects(get(() => assert.fail('must recheck existing partial')), /integrity/);
  assert.ok(!await exists(file) && !await exists(part));
} finally { await fs.rm(dir, {recursive:true, force:true}); }
console.log('[PASS] Desktop model selection, resume, restart, truncation, cancellation and integrity');
