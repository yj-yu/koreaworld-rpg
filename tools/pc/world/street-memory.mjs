// The same observations and replies for the native PC bridge and installed game.
// Self-contained so the latter can run in an unprivileged, offline Web Worker.
// The native research adapter additionally supplies reflection and inference.
const models=[0,12,32,72];

export function mindBudget(profile,model) {
  if (typeof profile!=='object' || !Number.isInteger(profile.level) || !models[profile.level])
    throw Error('Choose mini, full or ultra for local memory');
  if (model!==undefined && !/^[A-Za-z0-9][A-Za-z0-9_./:-]{0,95}$/.test(model))
    throw Error('Pass a local inference model name');
  const count=models[profile.level];
  return {count,hot:count*4,cold:count*32,local:model?[0,2,5,10][profile.level]:0,model};
}

// Installed code rebuilds every factual line from small, known codes.
// In particular no page-supplied sentence becomes a model instruction.
export function residentVoice() {
  const present={
    home:['집에서 쉬고 있어요.','I’m resting at home.'],
    work:['지금은 일하는 중이에요.','I’m working right now.'],
    school:['지금은 공부할 시간이에요.','I’m studying.'],
    transit:['지금 이동 중이에요.','I’m on my way.'],
    out:['잠깐 밖에 나와 있어요.','I’m out for a bit.'],
    wait:['길을 건너려고 기다리고 있어요.','I’m waiting to cross the street.'],
    cross:['길을 건너는 중이에요.','I’m crossing the road.'],
    food:['밥 먹으러 가는 길이에요.','I’m on my way to get something to eat.'],
    errand:['볼일이 있어서 나왔어요.','I’m running an errand.'],
    cafe:['카페에서 잠깐 쉬려고요.','I’m taking a coffee break.'],
    visit:['사람 좀 만나려고 나왔어요.','I’m out to meet someone.'],
    walk:['동네 한 바퀴 걷고 있어요.','I’m taking a walk around the neighbourhood.'],
    shelter:['비가 좀 잦아들 때까지 여기 있으려고요.','I’m taking shelter from the rain.'],
    run:['운동하러 나왔어요.','I’m out to exercise.'],
    dog:['강아지랑 산책 나왔어요.','I’m walking the dog.'],
    hike:['등산 가는 길이에요.','I’m heading out for a hike.'],
    toward:['가게 앞에 잠깐 들르려고요.','I’m on my way to stop by a shop.'],
    door:['가게 앞에서 잠깐 쉬고 있어요.','I’ve stopped outside the shop for a bit.'],
    snack:['간식 좀 먹고 있어요.','I’m having a snack.'],
    bench:['잠깐 앉아서 다리 좀 쉬고 있어요.','I’m sitting down to rest my legs.'],
    phone:['휴대폰 좀 보고 있었어요.','I’m checking my phone.']
  };
  // No purchase, completed meal, destination or identity follows from
  // an activity label. Past answers describe what was actually seen.
  const past={
    home:['아까는 집에서 쉬고 있었어요.','I was resting at home earlier.'],
    work:['아까는 일하고 있었어요.','I was working earlier.'],
    school:['아까는 공부하고 있었어요.','I was studying earlier.'],
    transit:['아까는 이동 중이었어요.','I was in transit earlier.'],
    errand:['아까는 볼일을 보고 있었어요.','I was out on an errand earlier.'],
    walk:['아까 동네를 좀 걸었어요.','I was out for a walk.'],
    shelter:['아까는 비를 피하고 있었어요.','I was sheltering from the rain.'],
    run:['아까는 운동하러 나왔어요.','I was out to exercise.'],
    dog:['아까 강아지랑 산책하고 있었어요.','I was walking the dog.'],
    door:['아까 가게 앞에 잠깐 멈췄어요.','I stopped outside a shop earlier.'],
    snack:['아까 간식 좀 먹었어요.','I had a snack earlier.'],
    bench:['아까 잠깐 앉아서 쉬었어요.','I sat down for a short rest earlier.'],
    cross:['아까 길을 건너고 있었어요.','I was crossing the street earlier.'],
    phone:['아까 휴대폰 좀 봤어요.','I was checking my phone earlier.']
  };
  const next={
    meal:['다음엔 밥을 먹을 생각이에요.','I’m planning to eat next.'],
    shift:['이따 일을 시작할 예정이에요.','My shift is coming up.'],
    class:['다음엔 수업이 있어요.','I have class next.'],
    leave:['이따 이동할 예정이에요.','I’m planning to head out next.'],
    rest:['이따 집에 가서 좀 쉬려고요.','I plan to go home and rest.'],
    cafe:['이따 카페에 들를까 해요.','I may stop by a café next.'],
    errand:['이따 볼일을 좀 보려고요.','I’m planning to run an errand.'],
    visit:['이따 사람 좀 만나려고요.','I’m planning to meet up with someone.'],
    walk:['이따 산책 좀 할까 해요.','I may go for a walk next.'],
    run:['이따 운동하러 갈 생각이에요.','I’m planning to go exercise.']
  };
  const needs={
    hungry:['슬슬 배가 고파요.','I’m getting hungry.'],
    tired:['좀 피곤해서 쉬고 싶어요.','I’m tired and could use a rest.'],
    talk:['오늘은 누군가랑 얘기 좀 나누고 싶네요.','I could use some company today.'],
    break:['잠깐 기분 전환을 하고 싶어요.','I could use a change of scenery.']
  };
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
  const meetingsByRole={
    fam:['아까 가족을 마주쳤어요.','I ran into family earlier.'],
    cow:['아까 직장 동료를 만났어요.','I ran into a coworker earlier.'],
    sch:['아까 학교 친구를 만났어요.','I ran into a schoolmate earlier.'],
    nb:['아까 이웃을 만났어요.','I saw a neighbour earlier.']
  };
  const events={
    blast:['폭발음이 들렸어요.','I heard an explosion.'],
    fire:['차에 불이 났어요.','A vehicle caught fire.'],
    danger:['차가 사람들 쪽으로 다가왔어요.','A vehicle came close to people.'],
    hit:['사람이 차에 치였어요.','Someone was hit by a vehicle.'],
    crash:['차가 부딪히는 소리가 났어요.','I heard a crash on the road.'],
    chase:['경찰이 누군가를 쫓아갔어요.','The police were chasing someone.'],
    pursuit:['경찰차가 무언가를 쫓아 지나갔어요.','A police car went past in pursuit.'],
    theft:['누가 운전자를 차에서 끌어냈어요.','Someone pulled a driver out of a car.'],
    land:['바로 근처에서 쿵 소리가 났어요.','I heard a heavy thud nearby.'],
    pass:['머리 위로 뭔가 빠르게 지나갔어요.','Something flew past overhead.'],
    boom:['하늘에서 큰 소리가 났어요.','I heard a loud bang overhead.'],
    shock:['근처에서 소동이 있었어요.','There was a commotion nearby.']
  };
  const actions={
    help:['옆에 가서 괜찮으시냐고 물어봤어요.','I went over and asked if they were okay.'],
    call:['제가 신고하려고 전화했어요.','I called to report it.'],
    duck:['저도 모르게 몸을 숙였어요.','I ducked without thinking.'],
    away:['놀라서 자리를 피했어요.','I got a fright and moved away.']
  };
  const reported={
    112:['제가 112에 신고했어요.','I called 112 to report it.'],
    119:['제가 119에 신고했어요.','I called 119 to report it.']
  };
  const patrol=['현장에 순찰차가 서 있는 걸 봤어요.','I saw a patrol car stopped at the scene.'];
  const medical=['사고 현장에 구급차가 와 있는 걸 봤어요.','I saw an ambulance at the scene.'];
  const otherHelp=['옆에 있던 분이 몸을 낮추고 다친 사람을 살피는 걸 봤어요.','I saw someone kneel down to check on the injured person.'];
  const otherCall=['근처에서 한 분이 전화하는 걸 봤어요. 어디로 걸었는지는 모르겠어요.','I saw someone on the phone nearby. I don’t know who they called.'];
  const lookup=(map,key)=>typeof key==='string' && Object.hasOwn(map,key)?map[key]:undefined;
  function account(e) {
    const seen=lookup(events,e?.kind);
    if (!seen) return;
    const own=e.role==='call' && (e.to===112 || e.to===119) && reported[e.to];
    const action=own || lookup(actions,e.role);
    const report=action?seen.map((line,i)=>line+' '+action[i]):seen;
    return {report,action,
      call:e.role==='call'?action:e.sawCall===true?otherCall:undefined,
      help:e.role==='help'?action:e.sawHelp===true?otherHelp:undefined,
      police:e.sawPolice===true?patrol:undefined,ambulance:e.sawAmbulance===true?medical:undefined};
  }
  function describe(facts) {
    if (!lookup(present,facts?.activity)) return;
    const incident=account(facts.event), before=incident && account(facts.before);
    const recent=incident && facts.cue==='witness';
    const cue=recent?'witness':lookup(notes,facts.cue)?facts.cue:facts.activity;
    const [line,en]=recent?incident.report:notes[cue] || notes.out;
    const current=lookup(present,facts.waiting===true?'wait':facts.doing) || present[facts.activity];
    const previous=lookup(past,facts.last),upcoming=lookup(next,facts.next),condition=lookup(needs,facts.need);
    const meeting=lookup(meetingsByRole,facts.met);
    return {line,en,cue,current,previous,upcoming,condition,...incident,...(before && {before}),...(meeting && {meeting})};
  }
  return {notes,roles,events,actions,present,past,next,needs,describe,account};
}

export function streetMemory(config,city,engine,voice=residentVoice()) {
  const {notes,roles,events,actions,present,past,next,needs,describe,account}=voice;
  const isActor=id=>typeof id==='string' && id.length>0 && id.length<=160 && !(id in Object.prototype);
  const activities=new Set(['home','transit','school','work','out']);
  const conditions=new Set(['rain','snow','fog']);
  const routine=new Set(['meal','shift','class','leave','rest','hungry','tired','talk','break']);
  const records=new Map(),seen=new Set();
  let tick=0,updates=0,meetings=0,memories=0,plans=0,incidents=0,turn=0,last=-1,dayOffset=0;
  const stats=()=>({...city?.stats(),updates,meetings,memories,plans,incidents,tracked:records.size});
  function incidentFor(record,id,event) {
    if (!Number.isSafeInteger(event?.event) || event.event<=0 || !Object.hasOwn(events,event.kind)) return false;
    // The game's street-events.js renews a live incident with its original
    // serial. Seeing an older response again must never reverse the order
    // or attribute a call at one scene to another. Keep two accounts only.
    const earlier=event.event<record.event?.serial;
    const old=earlier?record.before:record.event;
    const same=old?.serial===event.event && old.kind===event.kind;
    if (earlier && !same) return false;
    // One memory per incident. A later call or helping hand enriches the
    // same account. Repeated samples cannot make an old event fresh again.
    const prior=same?old.facts:{};
    const role=prior.role==='help' || prior.role==='call'?prior.role:Object.hasOwn(actions,event.role)?event.role:prior.role;
    const to=event.role==='call' && (event.reported===112 || event.reported===119) ? event.reported : prior.to;
    const facts={kind:event.kind,role,to};
    for (const key of ['sawCall','sawHelp','sawPolice','sawAmbulance'])
      if (prior[key] || event[key]===true) facts[key]=true;
    if (same && Object.keys(facts).every(k=>prior[k]===facts[k])) return false;
    if (!same) record.before=old;
    record[earlier?'before':'event']={serial:event.event,kind:event.kind,at:same?old.at:tick,facts};
    if (!same) {
      city?.observe(id,tick,account(facts).report[0],'obs',[],7);
      memories++;
      incidents++;
    }
    return true;
  }
  function remember(id,who,key,importance) {
    const [line]=notes[key];
    city?.observe(id,tick,line,who?'meet':'obs',who?[who]:[],importance);
    memories++;
  }
  async function sample({people,weather,time,encounters}) {
    if (!Array.isArray(people)||!Array.isArray(encounters)||!Number.isFinite(time)) throw Error('Invalid city sample');
    // Handle midnight, including the day-of-year wrap. Small backward
    // corrections to the clock cannot make a remembered event newer.
    if (time+dayOffset<last-12) dayOffset+=24*Math.ceil((last-time-dayOffset)/24);
    tick=last=Math.max(last,time+dayOffset);
    turn++;
    if (engine) engine.quota=config.local;
    const active=new Map(),input=Object.create(null),due=[];
    for (const person of people.slice(0,config.count)) {
      const {id,activity,waiting,cue,incident}=person;
      if (!isActor(id) || !activities.has(activity) || active.has(id)) continue;
      const m=city?.mind(id,{activity});
      if (m?.mem.items.length>=64) {
        city.demote(id);
        city.mind(id,{activity});
      }
      const record=records.get(id)??{turn:0,when:-1,met:-24};
      // Keep a single observed transition. An unobserved interval, an old
      // activity label or a future plan cannot become a completed stop.
      const doing=Object.hasOwn(present,person.doing)?person.doing:activity;
      if (tick-record.seen>.5 || record.turn!==turn-1) record.last=undefined;
      else if (doing!==record.doing && Object.hasOwn(past,record.doing)) {
        record.last=record.doing;
        record.left=record.seen;
      }
      if (record.last===doing || tick-record.left>=1) record.last=undefined;
      record.doing=doing;
      record.seen=tick;
      record.next=Object.hasOwn(next,person.next)?person.next:undefined;
      record.need=Object.hasOwn(needs,person.need)?person.need:undefined;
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
      record.change=incidentFor(record,id,incident) || record.activity!==activity || record.weather!==weather || record.waiting!==waiting || record.intent!==intent ||
        record.turn!==turn-1 || tick-record.when>=.5;
      Object.assign(record,{activity,weather,waiting,intent,turn});
      records.delete(id);records.set(id,record);
      active.set(id,record);input[id]={activity};
    }
    while (records.size>config.hot+config.cold) records.delete(records.keys().next().value);
    for(const {stamp,a,b,kind,age=0} of encounters.slice(-128)) {
      if (!Number.isFinite(age) || age<0 || age>=2 || a===b || !isActor(a) || !isActor(b) || typeof stamp!=='string' || typeof kind!=='string') continue;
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
        if (tick-age>=record.met) Object.assign(record,{role,met:tick-age,change:true});
      }
    }
    for (const [id,r] of active) if (r.change) {
      r.when=tick;
      due.push(id);
    }
    if (due.length) {
      updates+=due.length;
      await city?.tick(tick,due,input);
    }
    const state=city?.snapshot([...active.keys()]);
    const result=[];
    for (const [id,r] of active) {
      const m=state?.[id];
      const met=tick-r.met<2 && r.role;
      // Let the immediate reaction settle. A direct question can still
      // bring the event back for two game hours, including across midnight.
      const report=r.event && tick-r.event.at<2 && r.event.facts;
      const before=report && r.before && tick-r.before.at<2 && r.before;
      const fresh=report && tick-r.event.at<.25;
      const cue=fresh?'witness':r.waiting?'wait':met || r.intent || (conditions.has(weather)?weather:r.activity);
      const facts={activity:r.activity,doing:r.doing,waiting:r.waiting,cue,
        ...(r.last && {last:r.last}),...(r.next && {next:r.next}),...(r.need && {need:r.need}),
        ...(report && {event:report}),...(before && {before:before.facts}),...(met && {met})};
      const row=describe(facts);
      const thought=cue!==r.activity || !m?.thought?row.line:m.thought;
      // Declarative replies are sourced solely from witnessed events.
      // A model can suggest inner thoughts. It never writes dialogue,
      // awards, scheduled actions, identity, or a persisted preference.
      result.push({...m,id,thought,...row,facts});
    }
    return result;
  }
  return {sample,stats};
}
