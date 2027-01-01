// PC presentation only. The original city chooses where a resident goes,
// their relationships and their income. This observer can describe an
// event but has no command path back to the simulation.
import { MindService,PooledBrain } from '../../../research/seoulsim/society/mind-service.mjs';
import { LLMBrain,RuleBrain } from '../../../research/seoulsim/society/llm.mjs';

const notes={
  home:['잠깐 쉬면서 다음 일을 생각해야지','A quiet moment would be nice.'],
  transit:['도착하면 잠깐 숨을 돌려야지','I could use a break when I get there.'],
  school:['다음 쉬는 시간엔 뭘 할까','What should I do during the next break?'],
  work:['하던 일부터 하나씩 마무리해야지','One thing at a time.'],
  out:['지나는 길에 동네를 좀 둘러볼까','Maybe I’ll look around on the way.'],
  rain:['비가 오니 미끄러운 길은 조심해야지','I’d better watch my step in this rain.'],
  snow:['눈이 내려서 발밑을 잘 봐야겠다','I need to watch my footing in the snow.'],
  fog:['안개 때문에 멀리 보이지 않네','It’s hard to see through the fog.'],
  wait:['안전하게 건널 수 있을 때까지 기다리자','I’ll wait until it’s safe to cross.'],
  meal:['이따 뭐 먹을지 슬슬 정해 볼까','What sounds good for my next meal?'],
  shift:['곧 일할 시간이네. 빠뜨린 거 없나?','Work starts soon. Did I forget anything?'],
  class:['곧 수업이네. 준비물 다 챙겼나?','Class starts soon. Do I have everything?'],
  leave:['곧 나갈 시간인데 길이 막히려나','I’ll be leaving soon. I wonder how traffic is.'],
  rest:['집에 가면 편한 옷부터 입어야지','I’ll change into something comfortable when I get home.'],
  hungry:['배가 좀 고프네. 간단히 먹을 게 있을까','I’m getting hungry. Maybe I can grab a snack.'],
  tired:['다리에 힘이 풀리네. 잠깐 앉았다 갈까','My legs feel heavy. Maybe I’ll sit for a bit.'],
  talk:['오늘은 누구랑 이야기 좀 나눠 볼까','I could use a little company today.'],
  break:['잠깐이라도 바람을 쐬면 좋겠다','A little change of scenery would be nice.'],
  fam:['가족을 마주쳐서 반가웠지','It was good to see family.'],
  cow:['아까 만난 동료도 바쁜 걸까','I wonder how busy my coworker is.'],
  sch:['아까 마주친 학교 친구 생각이 나네','I’m thinking about the schoolmate I saw.'],
  nb:['이웃을 마주쳐서 반가운 날이네','It was nice to run into a neighbour.']
};
const roles={fam:'가족',cow:'동료',sch:'학교 친구',nb:'이웃'};
const isActor=id=>typeof id==='string' && id.length>0 && id.length<=160 && !(id in Object.prototype);
const activities=new Set(['home','transit','school','work','out']);
const conditions=new Set(['rain','snow','fog']);
const routine=new Set(['meal','shift','class','leave','rest','hungry','tired','talk','break']);
const models=[0,12,32,72];

export function mindBudget(profile,model) {
  if (typeof profile!=='object' || !Number.isInteger(profile.level) || !models[profile.level])
    throw Error('Choose mini, full or ultra for local memory');
  if (model!==undefined && !/^[A-Za-z0-9][A-Za-z0-9_./:-]{0,95}$/.test(model))
    throw Error('Pass a local inference model name');
  const count=models[profile.level];
  return {count,hot:count*4,cold:count*32,local:model?[0,2,5,10][profile.level]:0,model};
}

// A local model is optional and selected explicitly. Do not auto-detect
// processes, read API keys, log conversations or follow redirects.
export function localBrain(config,request=globalThis.fetch) {
  const rule=new RuleBrain();
  if (!config.local) return rule;
  const endpoint='http://127.0.0.1:8000/v1';
  const local=new LLMBrain({model:config.model,endpoint,timeoutMs:2400,maxTokens:90,temperature:.35,
    kinds:['thought'],fetchFn:async (url,params)=>{
      if (url!==endpoint+'/chat/completions') throw Error('Unexpected inference route');
      const r=await request(url,{...params,redirect:'error',credentials:'omit'});
      if (!r.ok) throw Error('Inference failed');
      return r;
    }});
  // Run inference only for the nearest active set. Use an opaque key to
  // split the budget. LLMBrain sends only the short, synthetic messages.
  return {
    name:'local',get failures(){return local.failures;},
    quota:0,
    ask(kind,key,messages,fallback,check) {
      if (kind!=='thought' || !this.quota) return rule.ask(kind,key,messages,fallback,check);
      this.quota--;
      const safe=obj=>check(obj) && /^[가-힣a-zA-Z ,.?!]{1,48}$/.test(obj.thought);
      return local.ask(kind,key,messages,fallback,safe);
    }
  };
}

export function neighbours(config,request) {
  const engine=localBrain(config,request);
  const pool=new PooledBrain(engine,{concurrency:4,cache:0});
  const profiles=()=>({name:'시민',place:'동네',job:'',age:''});
  const city=new MindService({hot:config.hot,cold:config.cold,brain:pool,profileOf:profiles});
  const records=new Map(),seen=new Set();
  let tick=0,updates=0,meetings=0,memories=0,plans=0,turn=0,last=-1,dayOffset=0;
  const stats=()=>({...city.stats(),updates,meetings,memories,plans,tracked:records.size});
  function remember(id,who,key,importance) {
    const [line]=notes[key];
    city.observe(id,tick,line,who?'meet':'obs',who?[who]:[],importance);
    memories++;
  }
  async function sample({people,weather,time,encounters}) {
    if (!Array.isArray(people)||!Array.isArray(encounters)||!Number.isFinite(time)) throw Error('Invalid city sample');
    // Handle midnight, including the day-of-year wrap. Small backward
    // corrections to the clock cannot make a remembered event newer.
    if (time+dayOffset<last-12) dayOffset+=24*Math.ceil((last-time-dayOffset)/24);
    tick=last=Math.max(last,time+dayOffset);
    turn++;
    engine.quota=config.local;
    const active=new Map(),input=Object.create(null),due=[];
    for (const {id,activity,waiting,cue} of people.slice(0,config.count)) {
      if (!isActor(id) || !activities.has(activity) || active.has(id)) continue;
      const m=city.mind(id,{activity});
      if (m.mem.items.length>=64) {
        city.demote(id);
        city.mind(id,{activity});
      }
      const record=records.get(id)??{turn:0,when:-1,met:-24};
      if (record.activity!==activity) remember(id,null,activity,3);
      const intent=routine.has(cue)?cue:undefined;
      if (intent && record.intent!==intent) {
        remember(id,null,intent,4);
        plans++;
      }
      if (conditions.has(weather) && record.weather!==weather) remember(id,null,weather,4);
      if (waiting && !record.waiting && (record.crossed===undefined || tick-record.crossed>.1)) {
        remember(id,null,'wait',2);
        record.crossed=tick;
      }
      record.change=record.activity!==activity || record.weather!==weather || record.waiting!==waiting || record.intent!==intent ||
        record.turn!==turn-1 || tick-record.when>=.5;
      Object.assign(record,{activity,weather,waiting,intent,turn});
      records.delete(id);records.set(id,record);
      active.set(id,record);input[id]={activity};
    }
    while (records.size>config.hot+config.cold) records.delete(records.keys().next().value);
    for(const {stamp,a,b,kind} of encounters.slice(-128)) {
      if (a===b || !isActor(a) || !isActor(b) || typeof stamp!=='string' || typeof kind!=='string') continue;
      const role=kind.replace(/_walk$/,'');
      if (!Object.hasOwn(roles,role)) continue;
      for(const [id,other] of [[a,b],[b,a]]) {
        const record=active.get(id);
        if (!record) continue;
        const key=JSON.stringify([id,other,stamp.slice(0,32),kind]);
        if (seen.has(key)) continue;
        seen.add(key);
        if (seen.size>2048) seen.delete(seen.values().next().value);
        remember(id,roles[role],role,7);
        meetings++;
        Object.assign(record,{role,met:tick,change:true});
      }
    }
    for (const [id,r] of active) if (r.change) {
      r.when=tick;
      due.push(id);
    }
    if (due.length) {
      updates+=due.length;
      await city.tick(tick,due,input);
    }
    const state=city.snapshot([...active.keys()]);
    const result=[];
    for (const [id,r] of active) {
      const m=state[id];
      const met=tick-r.met<2 && r.role;
      const cue=r.waiting?'wait':met || r.intent || (conditions.has(weather)?weather:r.activity);
      const [line,en]=notes[cue];
      const thought=cue!==r.activity || !m.thought?line:m.thought;
      // Declarative replies are sourced solely from witnessed events.
      // A model can suggest inner thoughts. It never writes dialogue,
      // awards, scheduled actions, identity, or a persisted preference.
      result.push({...m,id,thought,en,line,cue});
    }
    return result;
  }
  return {sample,stats};
}
