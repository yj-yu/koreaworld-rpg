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
  // Key by the labels selected by npkTrait, never by array position.
  // A future or translated category is silent until it has local copy.
  const interests={
    '프로야구,스포츠 중계 응원':['스포츠 중계 보면서 응원할 때가 제일 신나요.','I love cheering along when I watch a game.'],
    '서울 근교 산,둘레길 등산':['산길 따라 천천히 걷는 걸 좋아해요.','I enjoy taking my time on a mountain trail.'],
    '한강,하천변 산책':['물 따라 걷다 보면 기분이 좋아져요.','A walk by the water always lifts my mood.'],
    '반려견과 동네 산책':['강아지랑 동네 한 바퀴 도는 게 좋아요.','I love a walk around the neighbourhood with the dog.'],
    '트로트 음악 감상':['트로트 들으면 저절로 흥이 나요.','Listening to trot music gets me in a good mood.'],
    '동네 필라테스,스트레칭':['몸이 뻐근할 때 쭉 기지개 켜는 게 참 좋아요.','I love a good stretch when I feel stiff.'],
    '동네 체육센터,러닝 운동':['달리면서 땀 좀 흘리고 나면 개운해요.','I love that fresh feeling after a run.'],
    '동네 생활체육 모임':['동네 사람들이랑 같이 운동하는 게 재밌어요.','I like playing sports with people from the neighbourhood.'],
    '카메라 들고 동네 출사':['카메라 들고 익숙한 골목을 새로 담아 보는 게 좋아요.','I love finding a new angle on a familiar street with my camera.'],
    '골목 카페,편집숍 나들이':['골목 안 작은 카페나 가게를 구경하는 게 좋아요.','I like exploring little cafés and shops on side streets.'],
    '음악 감상과 코인노래방':['좋아하는 노래를 듣고 따라 부르는 게 좋아요.','I like singing along to my favourite songs.'],
    '단골 사우나 휴식':['사우나에서 몸을 푹 풀 때가 제일 편해요.','Nothing relaxes me like a sauna.'],
    '집에서 게임하며 머리 식히기':['집에서 게임 한 판 하면서 머리 식히는 게 좋아요.','I like unwinding with a game at home.'],
    '전시관,고궁 산책과 독서':['전시도 보고 조용히 책도 읽는 날이 좋아요.','I enjoy a day with an exhibition and a good book.'],
    '동네 단골 분식집 탐방':['동네 분식집을 찾아다니는 재미가 있어요.','I like trying the local snack bars.'],
    '동네 숨은 단골 맛집 탐방':['골목에서 맛있는 집 발견하면 그렇게 반갑더라고요.','I love discovering a good little restaurant down a side street.'],
    '가족과 주말 공원 나들이':['주말에 가족이랑 공원 걷는 게 좋아요.','I enjoy weekend walks in the park with my family.'],
    '오랜 친구,동창 모임':['오랜 친구들 만나서 수다 떨 때가 즐거워요.','I love catching up with old friends.'],
    '집에서 편하게 영상,영화 보기':['집에서 편하게 영화 보는 걸 좋아해요.','I like settling in for a film at home.'],
    '동네 놀이터 뛰놀기, 간식 사 먹기, 강아지 구경':['놀이터에서 뛰어놀고 강아지 구경하는 게 재밌어요.','I like playing outside and watching the dogs go by.'],
    '동네 산책과 휴식':['동네 한 바퀴 걷고 느긋하게 쉬는 게 좋아요.','I like taking a walk around here and relaxing afterwards.']
  };
  const present={
    home:['집에서 쉬고 있어요.','I’m resting at home.'],
    work:['지금은 일하는 중이에요.','I’m working right now.'],
    school:['지금은 공부할 시간이에요.','I’m studying.'],
    transit:['지금 이동 중이에요.','I’m on my way.'],
    out:['잠깐 밖에 나와 있어요.','I’m out for a bit.'],
    wave:['손을 흔들고 있어요.','I’m waving.'],
    walking:['지금 길을 걷고 있어요.','I’m walking down the street.'],
    running:['지금 뛰어가는 중이에요.','I’m running.'],
    hurry:['시간에 맞춰 가려고 좀 서두르고 있어요.','I’m hurrying to get there on time.'],
    wait:['길을 건너려고 기다리고 있어요.','I’m waiting to cross the street.'],
    cross:['길을 건너는 중이에요.','I’m crossing the road.'],
    food:['밥 먹으러 가는 길이에요.','I’m on my way to get something to eat.'],
    errand:['볼일이 있어서 나왔어요.','I’m running an errand.'],
    cafe:['카페에서 잠깐 쉬려고요.','I’m taking a coffee break.'],
    visit:['사람 좀 만나려고 나왔어요.','I’m out to meet someone.'],
    walk:['동네 한 바퀴 걷고 있어요.','I’m taking a walk around the neighbourhood.'],
    seaside:['바닷가를 따라 걷고 있어요.','I’m walking along the seafront.'],
    seaRest:['바닷가에서 잠깐 쉬고 있어요.','I’m taking a little break by the sea.'],
    shelter:['비가 좀 잦아들 때까지 여기 있으려고요.','I’m taking shelter from the rain.'],
    run:['운동하러 나왔어요.','I’m out to exercise.'],
    dog:['강아지랑 산책 나왔어요.','I’m walking the dog.'],
    hike:['등산 가는 길이에요.','I’m heading out for a hike.'],
    toward:['가게 앞에 잠깐 들르려고요.','I’m on my way to stop by a shop.'],
    door:['가게 앞에서 잠깐 쉬고 있어요.','I’ve stopped outside the shop for a bit.'],
    seated:['지금 같이 자리에 앉아 있잖아요.','We’re sitting at the table together.'],
    served:['우리 주문이 나왔어요. 같이 먹어요.','Our order is here. Let’s dig in.'],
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
    wave:['손을 흔들었어요.','I waved.'],
    walking:['아까 길을 걷고 있었어요.','I was walking down the street.'],
    running:['아까 뛰어가고 있었어요.','I was running earlier.'],
    hurry:['아까 시간에 맞춰 가려고 좀 서둘렀어요.','I was hurrying to get there on time.'],
    wait:['아까 길을 건너려고 기다리고 있었어요.','I was waiting to cross the street.'],
    food:['아까는 밥 먹으러 가던 길이었어요.','I was on my way to get something to eat.'],
    toward:['아까는 가게 쪽으로 가고 있었어요.','I was heading towards a shop.'],
    cafe:['아까는 카페에 들를 생각이었어요.','I was planning to stop by a café.'],
    visit:['아까는 사람 만나러 나왔어요.','I was out to meet someone.'],
    hike:['아까는 등산 가는 길이었어요.','I was on my way to go hiking.'],
    errand:['아까는 볼일을 보고 있었어요.','I was out on an errand earlier.'],
    walk:['아까 동네를 좀 걸었어요.','I was out for a walk.'],
    seaside:['아까 바닷가를 따라 걸었어요.','I was walking along the seafront.'],
    seaRest:['아까 바닷가에서 잠깐 쉬었어요.','I stopped for a little break by the sea.'],
    shelter:['아까는 비를 피하고 있었어요.','I was sheltering from the rain.'],
    run:['아까는 운동하러 나왔어요.','I was out to exercise.'],
    dog:['아까 강아지랑 산책하고 있었어요.','I was walking the dog.'],
    door:['아까 가게 앞에 잠깐 멈췄어요.','I stopped outside a shop earlier.'],
    seated:['아까는 같이 앉아서 기다리고 있었어요.','We were sitting together at the table.'],
    served:['아까 같이 앉아 있을 때 주문한 게 나왔어요.','Our order came while we were sitting together.'],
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
    homeward:['이따 집에 가려고요.','I’m planning to head home next.'],
    toWork:['이따 출근하려고요.','I’m heading to work later.'],
    toSchool:['이따 학교에 가려고요.','I’m heading to school later.'],
    rest:['이따 집에 가서 좀 쉬려고요.','I plan to go home and rest.'],
    pause:['이따 좀 쉬려고요.','I plan to take a break next.'],
    hike:['이따 등산하러 가려고요.','I’m going for a hike later.'],
    dog:['이따 강아지랑 산책하려고요.','I’m planning to walk the dog later.'],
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
    hurry:['시간 맞추려면 좀 서둘러야겠네','I’d better pick up the pace.'],
    food:['따뜻한 걸 먹을까, 가볍게 먹을까?','Something warm or a light bite?'],
    toward:['가게에 뭐가 있는지 한번 볼까','I’ll see what they have in the shop.'],
    door:['들어가기 전에 여기서 잠깐 쉬자','A little pause before I go in.'],
    seated:['마주 앉으니 얘기하기 좋네','It’s good to sit down together.'],
    served:['이제 같이 먹을 수 있겠다','Now we can share our meal.'],
    snack:['천천히 먹어야지','I’ll take my time with this snack.'],
    bench:['이렇게 잠깐 앉으니 좀 낫네','It feels good to sit down for a bit.'],
    dog:['오늘은 어디까지 같이 걸을까?','How far shall we walk together today?'],
    run:['숨이 차지 않게 속도를 맞추자','I’ll keep a comfortable pace.'],
    hike:['오르막에서는 천천히 가자','I’ll take my time on the uphill stretches.'],
    walk:['걷다 보면 머리가 좀 맑아지겠지','A walk might clear my head.'],
    seaside:['바닷가를 좀 더 걸어 볼까?','Maybe I’ll walk a little farther along the seafront.'],
    seaRest:['여기서 잠깐 쉬어 가자','A little breather by the sea.'],
    cafe:['잠깐 쉬었다 가면 좋겠네','A quiet coffee break sounds nice.'],
    visit:['만나면 무슨 얘기부터 할까?','What should we talk about first?'],
    errand:['잊은 게 없나 한번 짚어 봐야겠다','Let me check if I’ve forgotten anything.'],
    shelter:['비가 좀 약해지면 움직여야겠다','I’ll wait for the rain to ease up.'],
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
    friend:['아까 만난 친구 생각이 나네','I’m thinking about the friend I saw.'],
    cow:['아까 만난 동료도 바쁜 걸까','I wonder how busy my coworker is.'],
    sch:['아까 마주친 학교 친구 생각이 나네','I’m thinking about the schoolmate I saw.'],
    nb:['이웃을 마주쳐서 반가운 날이네','It was nice to run into a neighbour.']
  };
  const roles={fam:'가족',cow:'동료',sch:'학교 친구',nb:'이웃',friend:'친구'};
  const walksByRole={
    fam:['아까 가족이랑 같이 걸었어요.','I walked with family earlier.'],
    friend:['아까 친구랑 같이 걸었어요.','I walked with a friend earlier.'],
    cow:['아까 직장 동료랑 같이 걸었어요.','I walked with a coworker earlier.'],
    sch:['아까 학교 친구랑 같이 걸었어요.','I walked with a schoolmate earlier.'],
    nb:['아까 이웃이랑 같이 걸었어요.','I walked with a neighbour earlier.']
  };
  const meetingsByRole={
    fam:['아까 가족을 마주쳤어요.','I ran into family earlier.'],
    friend:['아까 친구를 만났어요.','I ran into a friend earlier.'],
    cow:['아까 직장 동료를 만났어요.','I ran into a coworker earlier.'],
    sch:['아까 학교 친구를 만났어요.','I ran into a schoolmate earlier.'],
    nb:['아까 이웃을 만났어요.','I saw a neighbour earlier.']
  };
  // The shared encounter log puts the person asking first. Keep only
  // what each person said. There is no evidence of a later arrival.
  for (const [place,ko,en] of [
    ['exit','지하철 입구','the subway entrance'],
    ['mk','시장','the market'],
    ['cv','편의점','a convenience store']
  ]) {
    const asker='ask_'+place, guide='guide_'+place;
    roles[asker]=roles[guide]='행인';
    notes[asker]=[ko+' 쪽으로 가는 길을 알려 주셔서 다행이네','I’m glad someone gave me directions.'];
    notes[guide]=[ko+' 가는 쪽을 잘 설명했나 모르겠네','I hope my directions were clear.'];
    meetingsByRole[asker]=['아까 지나가던 분한테 '+ko+' 가는 길을 물어봤어요.',
      'I asked a passerby how to get to '+en+'.'];
    meetingsByRole[guide]=['아까 길을 묻는 분께 '+ko+' 쪽을 알려 드렸어요.',
      'I gave someone directions to '+en+'.'];
  }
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
  // A direct question can catch the current reaction before the next
  // worker tick. Enrich the same account in both places without mutating it.
  function witnessFacts(event,prior={}) {
    const role=prior.role==='help' || prior.role==='call'?prior.role:Object.hasOwn(actions,event.role)?event.role:prior.role;
    const to=event.role==='call' && (event.reported===112 || event.reported===119) ? event.reported : prior.to;
    const facts={kind:event.kind,role,to};
    for (const key of ['sawCall','sawHelp','sawPolice','sawAmbulance'])
      if (prior[key] || event[key]===true) facts[key]=true;
    return facts;
  }
  function describe(facts) {
    if (!lookup(present,facts?.activity)) return;
    const incident=account(facts.live?witnessFacts(facts.live,facts.event):facts.event), before=incident && account(facts.before);
    const recent=incident && facts.cue==='witness';
    // Keep immediate physical actions ahead of an outing or conversation.
    const immediate=['door','snack','bench','seaRest','shelter','seated','served','hurry'].includes(facts.doing);
    const cue=recent?'witness':facts.waiting===true?'wait':immediate?facts.doing:lookup(notes,facts.cue)?facts.cue:
      lookup(notes,facts.doing)?facts.doing:facts.activity;
    const [line,en]=recent?incident.report:notes[cue] || notes.out;
    const current=lookup(present,facts.waiting===true?'wait':facts.doing) || present[facts.activity];
    const previous=lookup(past,facts.last),upcoming=lookup(next,facts.next),condition=lookup(needs,facts.need);
    const meeting=facts.strolled===true && lookup(walksByRole,facts.met) || lookup(meetingsByRole,facts.met);
    const hobby=lookup(interests,facts.hobby);
    return {line,en,cue,current,previous,upcoming,condition,...incident,...(before && {before}),
      ...(meeting && {meeting}),...(hobby && {hobby})};
  }
  return {notes,roles,events,actions,present,past,next,needs,interests,describe,account,witnessFacts};
}

export function streetMemory(config,city,engine,voice=residentVoice()) {
  const {notes,roles,events,present,past,next,needs,describe,account,witnessFacts}=voice;
  const isActor=id=>typeof id==='string' && id.length>0 && id.length<=160 && !(id in Object.prototype);
  const activities=new Set(['home','transit','school','work','out']);
  const conditions=new Set(['rain','snow','fog']);
  const routine=new Set(['meal','shift','class','leave','rest','hungry','tired','talk','break']);
  const records=new Map(),seen=new Map();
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
    const facts=witnessFacts(event,prior);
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
      record.hobby=typeof person.hobby==='string' && Object.hasOwn(voice.interests,person.hobby)?person.hobby:undefined;
      record.seen=tick;
      record.next=Object.hasOwn(next,person.next)?person.next:undefined;
      record.nextMinute=record.next && Number.isInteger(person.nextMinute) &&
        person.nextMinute>0 && person.nextMinute<1440 ? person.nextMinute : undefined;
      record.nextIn=record.nextMinute && Number.isInteger(person.nextIn) &&
        person.nextIn>0 && person.nextIn<=record.nextMinute ? person.nextIn : undefined;
      record.dayEnd=!record.next && person.dayEnd===true;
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
    for(let i=Math.max(0,encounters.length-128);i<encounters.length;i++) {
      const {stamp,a,b,kind,age=0,earlier}=encounters[i];
      if (!Number.isFinite(age) || age<0 || age>=2 || a===b || !isActor(a) || !isActor(b) || typeof stamp!=='string' || typeof kind!=='string') continue;
      const directions=kind.startsWith('ask_');
      const tie=directions?kind:kind.replace(/_walk$/,'');
      if (kind.startsWith('guide_') || !Object.hasOwn(roles,tie)) continue;
      // The observer may see just one person, then both in reverse
      // order. Keep one key with an independent bit for each recipient.
      const first=a<b?a:b, second=first===a?b:a;
      const key=JSON.stringify([first,second,stamp.slice(0,32),kind]);
      const previous=seen.get(key)||0;
      if (previous===3) continue;
      let received=previous;
      for(let j=0;j<2;j++) {
        const id=j?b:a, bit=id===first?1:2;
        if (previous&bit) continue;
        const record=active.get(id);
        if (!record) continue;
        received|=bit;
        const role=j && directions?'guide_'+kind.slice(4):tie;
        remember(id,roles[role],role,7);
        meetings++;
        if (tick-age>=record.met) {
          const known=!directions && (earlier==='talk' || earlier==='walk' || earlier==='both');
          Object.assign(record,{role,met:tick-age,meetingSerial:meetings,strolled:kind.endsWith('_walk'),
            earlier:known?earlier:undefined,change:true});
        }
      }
      if (received!==previous) seen.set(key,received);
      if (seen.size>2048) seen.delete(seen.keys().next().value);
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
      const cue=fresh?'witness':met || r.intent || (conditions.has(weather)?weather:undefined);
      const facts={activity:r.activity,doing:r.doing,waiting:r.waiting,cue,
        ...(r.hobby && {hobby:r.hobby}),
        ...(r.last && {last:r.last}),...(r.next && {next:r.next}),...(r.need && {need:r.need}),
        ...(r.nextMinute && {nextMinute:r.nextMinute}),
        ...(r.nextIn && {nextIn:r.nextIn}),
        ...(r.dayEnd && {dayEnd:true}),
        ...(report && {event:report}),...(before && {before:before.facts}),...(met && {met}),
        ...(met && r.strolled && {strolled:true})};
      const row=describe(facts);
      facts.cue=row.cue;
      const thought=row.cue!==r.activity || !m?.thought?row.line:m.thought;
      // Declarative replies are sourced solely from witnessed events.
      // A model can suggest inner thoughts. It never writes dialogue,
      // awards, scheduled actions, identity, or a persisted preference.
      // Keep the local ordering key outside the conversation facts.
      result.push({...m,id,thought,...row,facts,...(report && {eventSerial:r.event.serial}),
        ...(met && {meetingSerial:r.meetingSerial,...(r.earlier && {earlier:r.earlier})})});
    }
    return result;
  }
  return {sample,stats};
}
