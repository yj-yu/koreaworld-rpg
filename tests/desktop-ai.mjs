import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { download, localAi } from '../apps/desktop/local-ai.js';
import { conversation, scene, turn } from '../apps/desktop/dialogue.js';
import { streetMemory,residentVoice } from '../tools/pc/world/street-memory.mjs';
import { npkTrait,getNpcTemplates,setNpcTemplates } from '../public/npc/core.js';
import { residentReply } from '../tools/pc/world/detail.mjs';
import { sense } from '../tools/pc/world/mind-scene.mjs';

const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'koop-local-ai-'));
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
  try { s = await scene(sense); } finally { delete globalThis.window; }
  assert.equal(s.name,'private');
  for (const q of ['지금 뭐 하세요?', '방금 뭐 하고 계셨어요?', '다음 일정은 뭐예요?', '누가 신고했어요?', '경찰차 왔어요?', '누구 만났어요?']) {
    const line=residentReply(row,q,false);
    assert.ok(line,q);
    assert.equal(turn(s,q,true).direct,line);
  }
  assert.match(turn(s,'구급차 왔어요?',true).direct,/확실히/,'a call is not evidence of arrival');
  assert.match(turn(s,'What is next for you?',false).direct,/planning to eat/);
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
  ai.run=async()=> '산책이 좋아요. 어제는 빵을 먹었어요.';
  assert.equal((await ask('뭐가 즐거워요?')).text,'산책이 좋아요.');
  s={...s,actor:''};
  words.length=0;
  ai.run=async (_,id,messages,partial,sentence)=>{
    assert.equal(sentence,undefined);
    partial('안녕');
    return '안녕하세요. 반가워요.';
  };
  assert.equal((await ask('안녕하세요!')).text,'안녕하세요. 반가워요.');
  assert.deepEqual(words,['안녕'],'the guide retains streaming');
  console.log('[PASS] F8 and street facts, no model on direct questions, private character sessions and late answers');
}
try {
  const ai = localAi(dir, () => assert.fail('unexpected network access'));
  await ai.run('install', '../file');
  assert.equal((await ai.state()).task, '');
  assert.deepEqual(await fs.readdir(dir), []);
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
