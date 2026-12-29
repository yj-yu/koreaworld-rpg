// Only the trusted installed window can request a turn. The page never
// receives the question, history, model ID, credentials or inference API.
const path = require('node:path');
const { existsSync } = require('node:fs');
const { residentVoice, residentReply } = require('./street.js');
const prompts = path.join(__dirname, 'world', 'npc-llm.js');
const { buildCitizenPrompt, sanitizeLlmReply } = require(existsSync(prompts) ? prompts : '../../public/llm/npc-llm.js');
const voice = residentVoice();

// Optional colour for local chat only. The game picks the interest. These
// are possible impressions, never evidence of a visit, purchase or memory.
// Keep this copy out of the street worker, save and shared game download.
const impressions = {
  '프로야구,스포츠 중계 응원':['마지막 한 번에 승부가 뒤집힐 수 있잖아요.','A single play can turn the whole game around.'],
  '서울 근교 산,둘레길 등산':['나뭇가지 사이로 멀리 동네가 내려다보여요.','I like catching glimpses of the neighbourhood through the trees.'],
  '한강,하천변 산책':['물결 따라 반짝이는 빛은 보고 있어도 안 질려요.','I never get tired of watching the light dance on the water.'],
  '반려견과 동네 산책':['강아지가 쫑긋 귀를 세우면 뭐가 있나 궁금해져요.','When those ears perk up, I want to know what’s out there too.'],
  '트로트 음악 감상':['첫 소절만 들어도 어깨가 들썩여요.','My shoulders start moving at the very first line.'],
  '동네 필라테스,스트레칭':['숨을 길게 내쉴 때 어깨가 사르르 풀려요.','I can feel my shoulders loosen as I breathe out.'],
  '동네 체육센터,러닝 운동':['한참 뛰다 보면 호흡이랑 발걸음이 딱 맞아요.','I love when my breathing falls in step with my feet.'],
  '동네 생활체육 모임':['말 안 해도 손발이 척척 맞을 때가 신나요.','I love when we fall into a rhythm without saying a word.'],
  '카메라 들고 동네 출사':['햇빛만 달라져도 같은 골목이 낯설어 보여요.','A change of light can make a familiar alley look new.'],
  '골목 카페,편집숍 나들이':['골목마다 처음 보는 간판을 찾는 재미가 있어요.','I enjoy spotting a new sign around a corner.'],
  '음악 감상과 코인노래방':['후렴을 시원하게 부르면 속이 뻥 뚫려요.','Belting out the chorus clears my head.'],
  '단골 사우나 휴식':['따뜻한 데 가만히 있으면 온몸에 힘이 쭉 빠져요.','I can feel all the tension melt away in the warmth.'],
  '집에서 게임하며 머리 식히기':['한참 막힌 곳을 내 힘으로 넘기면 짜릿해요.','It’s a thrill to finally get past a tricky part on my own.'],
  '전시관,고궁 산책과 독서':['좋은 그림 앞에서는 시간 가는 줄 몰라요.','I lose track of time in front of a good painting.'],
  '동네 단골 분식집 탐방':['떡볶이는 집마다 매운맛이 조금씩 달라요.','Every place puts its own spin on spicy rice cakes.'],
  '동네 숨은 단골 맛집 탐방':['작은 가게마다 반찬 맛이 달라서 재밌어요.','I like seeing how each little place does its side dishes.'],
  '가족과 주말 공원 나들이':['나란히 걷다 보면 평소에 못 하던 얘기도 나와요.','Walking side by side makes it easy to open up.'],
  '오랜 친구,동창 모임':['오래 못 봐도 말 한마디면 금세 편해져요.','Even after a long time apart, it only takes a word to feel at home.'],
  '집에서 편하게 영상,영화 보기':['마음에 드는 장면을 몇 번이고 돌려 볼 수 있잖아요.','I can rewind my favourite scene as often as I like.'],
  '동네 놀이터 뛰놀기, 간식 사 먹기, 강아지 구경':['강아지가 꼬리를 살랑살랑 흔들면 저도 신나요.','Seeing a dog wag its tail makes me happy too.'],
  '동네 산책과 휴식':['산책하다 보면 생각이 차분해져요.','My thoughts settle as I walk.']
};

// Use the same broad trait as the street animation for a second follow-up.
// The character's raw scores and history stay in the game.
const tones = {
  outgoing:['활달한','신나서 누군가한테 얘기하고 싶어져요.','I get excited and want to tell someone about it.'],
  quiet:['과묵한','마음이 차분해져서 좋아요.','I enjoy the quiet it brings me.'],
  careful:['신중한','그럴 때는 잠시 걱정을 내려놓게 돼요.','For a moment I can put my worries aside.'],
  curious:['호기심 많은','다음엔 또 뭘 발견할지 설레요.','I get excited about what I might discover next.'],
  kind:['다정한','좋아하는 사람들과 나누고 싶은 기분이에요.','It makes me want to share the feeling with the people I care about.']
};

// Walking together is a live observation. Use the resident's current
// need, the weather or a trait of their gait, without telling the model
// who is beside them or what their relationship is.
// Last comes a cue the new wording must still contain. If it loses
// the reason for the feeling, use the authored line instead.
const walks = {
  hungry:['배가 고프니 같이 걸으면서 음식 얘기를 하고 싶어요.','I’m hungry, so I feel like talking about food as we walk.',
    /배가?\s*고|음식|먹|허기|\b(?:hungr|food|eat)/i],
  tired:['다리가 무거워도 나란히 걸으면 덜 지쳐요.','My legs feel heavy, but walking together makes it easier.',
    /다리|지치|지쳐|피곤|힘들|\b(?:legs?|heav|tired|weary|worn)/i],
  talk:['옆에 이야기할 사람이 있으니 발걸음이 가벼워요.','I feel lighter with someone to talk to as I walk.',
    /얘기|이야기|대화|말을|\b(?:talk|chat|convers)/i],
  break:['나란히 걸으면서 잠깐 숨을 돌리니 좋아요.','It feels good to take a breather and walk side by side.',
    /숨|쉬|여유|\b(?:breath|break|rest|catch)/i],
  rain:['빗소리 사이로 옆에서 발소리가 들리니 마음이 놓여요.','Hearing footsteps beside me in the rain is comforting.',
    /빗|비[가를에오\s]|\brain/i],
  snow:['눈 오는 길에 둘이 발맞춰 걷는 게 좋아요.','I like walking in step as the snow comes down.',
    /눈(?:이|길|발|송이|을|꽃|보라|\s)|\bsnow/i],
  heat:['더워도 같이 걸으면 길이 조금 짧게 느껴져요.','Even in the heat, walking together makes the way feel shorter.',
    /더워|더위|더운|덥|\b(?:heat|hot)/i],
  outgoing:['나란히 걸으니 자꾸 이야기가 하고 싶어져요.','Walking side by side makes me want to chat.',
    /얘기|이야기|대화|말을|\b(?:talk|chat|convers)/i],
  quiet:['말없이 걸어도 옆에서 발소리가 나면 마음이 편해요.','Even in silence, the sound of footsteps beside me puts me at ease.',
    /조용|고요|말없|발소리|\b(?:quiet|silenc|silent|footsteps?)/i],
  careful:['서로 발을 맞춰 걸을 때 마음이 놓여요.','I feel at ease when we settle into the same pace.',
    /맞|걸음|안심|마음이 놓|\b(?:ease|pace|rhythm|sync)/i],
  curious:['같이 걸으면 눈에 띄는 걸 바로 얘기할 수 있어서 좋아요.','I like being able to point things out as we walk.',
    /눈에|보이|발견|보는|\b(?:point|notic|see|discover)/i],
  kind:['발맞춰 걷다 보면 괜히 웃음이 나요.','Falling into step together makes me smile.',
    /웃|미소|\bsmil/i],
  easy:['나란히 걸으니 저절로 발이 맞아서 좋아요.','I like how our steps start to fall into rhythm.',
    /발소리|맞|나란히|리듬|\b(?:steps?|footsteps?|pace|stride|rhythm|sync)/i]
};
function walkingThought(s) {
  const need = s.facts?.need;
  const mood = ['hungry','tired','talk','break'].includes(need) ? need :
    ['rain','snow','heat'].includes(s.weather) ? s.weather :
    typeof s.tone === 'string' && Object.hasOwn(tones,s.tone) ? s.tone : 'easy';
  return walks[mood];
}

// A passing acquaintance need not be a friend of the player. The model
// can put a feeling into words, never identify anyone or arrange a visit.
const afterMeeting = {
  relief:['마음이 한결 놓여요.', 'I feel relieved now.',
    /놓여|편해|안심|마음이?\s*가벼|든든|안도|\b(?:ease|relie|relax|reassur)/i,
    '어느 쪽으로 가야 할지 알려 주셨거든요.', 'Someone showed me which way to go.'],
  helpful:['도움이 되면 좋겠어요.', 'I hope that helps.',
    /도움|도울|보탬|\b(?:help|useful)/i,
    '길을 찾을 때는 작은 설명도 힘이 되잖아요.', 'A little guidance can make all the difference.'],
  ease:['아는 얼굴을 보니 마음이 놓여요.', 'Seeing a familiar face puts me at ease.',
    /편안|편해|놓여|포근|안심|차분|\b(?:calm|relax|ease|comfort|reliev)/i,
    '낯익은 얼굴만 봐도 긴장이 좀 풀리거든요.', 'It’s easier to relax around a familiar face.'],
  chat:['좀 더 얘기하고 싶은 마음이 들어요.', 'I feel like talking a little longer.',
    /얘기|이야기|수다|대화|\b(?:chat|talk|conversation)/i,
    '아는 사람을 보면 이런저런 얘기가 떠오르거든요.', 'A familiar face brings so many things to mind.'],
  smile:['생각하니 또 웃음이 나요.', 'Just thinking about it makes me smile.',
    /웃|미소|반가|반갑|기분이? 좋|\b(?:smil|grin|glad|happ|brighten)/i,
    '뜻밖에 아는 얼굴을 보면 반갑잖아요.', 'It’s nice to run into someone I know.']
};
const reunionHint = {
  relief:'마음이 조금 놓여서',
  helpful:'조금이나마 도움이 되길 바라는 마음',
  ease:'아는 얼굴이라 마음이 편해요.',
  chat:'조금 더 수다를 떨고 싶어요.',
  smile:'반가워서 웃음이 절로 나요.'
};
function meetingThought(s, ko, tag, reason = false) {
  const at = ko ? 0 : 1, facts = s.facts;
  const row = voice.describe(facts);
  if (!tag || tag.serial !== s.meeting || tag.role !== facts?.met || !row?.meeting)
    return { direct:ko ? '어느 만남 얘기인지 잘 모르겠어요.' : 'I’m not sure which encounter you mean.' };
  if (row.cue === 'witness' || facts.live)
    return { direct:ko ? '지금은 그 얘기를 할 겨를이 없어요.' : 'I can’t talk about that right now.' };
  if (reason && !tag.mood && tag.role.startsWith('ask_'))
    return { meeting:tag, direct:ko ? '어느 쪽으로 가야 할지 확인하려고요.' : 'I wanted to check which way to go.' };
  if (reason && !tag.mood && tag.role.startsWith('guide_'))
    return { meeting:tag, direct:ko ? '길을 물어보시길래 알려 드렸어요.' : 'They asked me for directions.' };
  if (reason) return { meeting:tag, direct:afterMeeting[tag.mood]?.[at + 3] ||
    (ko ? '왜 마주쳤는지는 잘 모르겠어요.' : 'I’m not sure why we crossed paths.') };
  const mood = tag.role.startsWith('ask_') ? 'relief' : tag.role.startsWith('guide_') ? 'helpful' :
    facts.need === 'tired' || s.tone === 'quiet' || s.tone === 'careful' ? 'ease' :
    facts.need === 'talk' || s.tone === 'outgoing' ? 'chat' : 'smile';
  const thought = afterMeeting[mood];
  const hint = ko ? reunionHint[mood] : mood === 'relief' ? 'a feeling of relief' :
    mood === 'helpful' ? 'a hope of being helpful' : undefined;
  const system = !ko ? 'Rephrase how I feel now in one short English sentence. Do not add names or events.' :
    mood === 'relief' ? '내 기분을 한국어로 “~마음이 놓여요.” 한 문장으로 대답하세요.' :
    '지금 내 기분을 한국어 한 문장으로 바꿔 말해요. 이름이나 사건은 더하지 않아요.';
  return { meeting:{ ...tag, mood }, system,
    focus:{ reunion:mood, hint, fallback:thought[at], cue:thought[2] } };
}

// A walker can briefly stop, move on, or pick up the phone while the
// model is speaking. Keep just the entry for the action we answered
// about. Only its feeling can be rephrased. Reasons stay in the game.
const outings = {
  walk:['머리가 좀 맑아져요.', 'My head feels clearer.',
    /맑아|맑고|개운|상쾌|\b(?:clear|refresh|fresh|focused)/i,
    '발걸음에 맞춰 생각도 하나씩 정리되거든요.', 'I can sort through my thoughts one step at a time.'],
  seaside:['마음이 차분해져요.', 'I feel peaceful.',
    /차분|편안|안정|고요|편해|\b(?:peace|calm|ease|relax)/i,
    '바다를 끼고 걸으면 서두를 마음이 사라져요.', 'Walking by the sea takes away that feeling of being in a hurry.'],
  seaRest:['마음이 한결 편해요.', 'I feel more at ease.',
    /편해|편안|차분|놓여|\b(?:ease|calm|peace|relax)/i,
    '걸음을 멈추면 바다를 좀 더 오래 볼 수 있잖아요.', 'When I stop, I get to spend a little longer looking at the sea.'],
  bench:['한결 홀가분해요.', 'I feel a little lighter.',
    /홀가분|가벼|편안|편해|\b(?:light|ease|reliev|relax)/i,
    '이렇게 잠깐 앉아 있는 것만으로도 다리가 좀 편해지거든요.', 'Even a short sit takes the weight off my feet.'],
  dog:['저까지 덩달아 신이 나요.', 'I feel cheerful too.',
    /신이?\s*나|기분이?\s*좋|즐거|웃|미소|\b(?:cheer|smil|happy|joy|light[- ]?hearted)/i,
    '강아지랑 나란히 걷다 보면 저절로 웃음이 나거든요.', 'Walking with the dog always makes me smile.'],
  run:['기분이 상쾌해요.', 'I feel refreshed.',
    /상쾌|개운|활력|맑아|\b(?:refresh|energ|invigor|fresh|rejuvenat)/i,
    '숨을 고르고 제 속도에 맞춰 몸을 움직이는 게 좋아요.', 'I like finding a breathing rhythm and moving at my own pace.'],
  hike:['살짝 설레요.', 'I feel a little excited.',
    /설레|설렘|기대|두근|\b(?:excite|eager|thrill|anticipation)/i,
    '산길을 걷다 보면 어떤 풍경이 나올지 궁금하거든요.', 'I wonder what view I’ll find along the trail.'],
  shelter:['조금 안심이 돼요.', 'I feel a bit of relief.',
    /안심|놓여|편안|안도|\b(?:relief|reliev|ease|reassur|calm)/i,
    '여기서 비가 약해질 때까지 기다릴 수 있잖아요.', 'I can wait here for the rain to ease.'],
  snack:['소소한 즐거움이 있어요.', 'I feel a little happier.',
    /즐거|기쁘|행복|좋아|좋은|\b(?:joy|happy|happier|cheer|pleas)/i,
    '간식을 천천히 먹는 이 시간이 좋거든요.', 'I like taking a few moments to enjoy a snack.']
};
const slowDown = ['조금 지친 기분이에요.', 'I feel a little worn out.',
  /지쳐|지친|피곤|고단|무거|\b(?:worn out|tired|drained|weary|fatigued)\b/i,
  '다리가 좀 무거워서 잠깐 쉬고 싶거든요.', 'My legs feel heavy and I could use a rest.'];
const explore = ['호기심이 생겨요.', 'I feel curious.',
  /궁금|호기심|두근|\b(?:curious|curiosity|wonder|intrigued)/i,
  '걸으면서 어떤 게 눈에 들어올지 궁금하거든요.', 'I wonder what will catch my eye along the way.'];
function outingAt(s,row) {
  const f = s.facts;
  if (!row || row.cue === 'witness' || f.live || f.waiting || !Object.hasOwn(outings,f.doing)) return;
  const moving = ['walk','seaside','hike','dog','run'].includes(f.doing);
  const thought = moving && f.need === 'tired' ? slowDown :
    moving && s.tone === 'curious' && f.doing !== 'run' ? explore : outings[f.doing];
  return { doing:f.doing, thought };
}
const sameOuting = (a,b) => a && b && a.doing === b.doing && a.thought === b.thought;
function outingThought(s,ko,row,outing,why) {
  const i = ko ? 0 : 1;
  if (row?.cue === 'witness' || s.facts?.live)
    return { direct:ko ? '지금은 그 얘기를 할 겨를이 없어요.' : 'I can’t talk about that right now.' };
  if (!sameOuting(outing,outingAt(s,row)))
    return { direct:row?.current?.[i] || (ko ? '지금은 상황이 좀 달라요.' : 'Things have changed now.') };
  const { thought } = outing;
  if (why) return { direct:thought[3+i], outing };
  return { outing, system:ko ? '지금 내 감정만 자연스러운 한국어 해요체 한 문장으로 바꿔 말해요. 이유나 상황은 쓰지 않아요.' :
    'Say how I feel right now in my own words. Use a different expression. One short sentence in English, no setting or explanation.',
    focus:{ outing:true, fallback:thought[i], cue:thought[2] } };
}

// An immediate wish isn't a booked outing. Only the game can start the
// next activity. A quiet shift with no pressing need may have a plan.
const wishes = {
  hungry:['출출해서 뭘 좀 먹고 싶어요.','I’d like to get a bite to eat.',
    /먹|허기|요기|끼니|식사|배를\s*채|\b(?:food|eat|bite|snack|meal)\b/i,
    '배가 고파서 뭔가 먹고','I’m hungry, eat something light.'],
  tired:['잠깐 앉아서 쉬고 싶어요.','I’d like to sit down and rest a little.',
    /쉬|쉴|휴식|눈을\s*붙|\b(?:rest|sit|nap|lie down|relax)\b/i,
    '피곤해서 잠시 앉아 쉬고','I’m tired, sit and rest for a bit.'],
  talk:['누구랑 편하게 얘기 좀 나누고 싶어요.','I’d like to have a chat with someone.',
    /얘기|이야기|수다|대화|\b(?:talk|chat|conversation)\b/i,
    '누군가와 편하게 얘기하고','Have a casual chat with someone.'],
  break:['잠깐 바람 쐬면서 기분 전환을 하고 싶어요.','I’d like a little fresh air for a change.',
    /기분\s*전환|바람|환기|기분을\s*바|\b(?:change|fresh air|clear my head)\b/i,
    '잠깐 바람 쐬며 기분 전환하고','Step outside for some fresh air.']
};
function presentWish(s,ko,row = voice.describe(s.facts)) {
  const i = ko ? 0 : 1;
  const missing = ko ? '지금은 딱히 떠오르는 게 없어요.' : 'Nothing in particular comes to mind.';
  if (row?.cue === 'witness') return { direct:ko ? '우선 마음을 좀 가라앉히고 싶어요.' : 'I’d like a moment to collect myself.' };
  const key = s.facts?.need;
  // A visible meal or stop takes precedence over a routine-based estimate.
  if (['seated','served','snack','bench'].includes(s.facts?.doing)) return { direct:row?.current?.[i] || missing };
  if (!row?.condition || !Object.hasOwn(wishes,key)) return { direct:row?.upcoming?.[i] || missing };
  const wish = wishes[key];
  return { system:ko ? '지금 뭐 하고 싶어요? 한국어로 “~고 싶어요.” 한 문장으로 대답하세요.' :
    'Say what I want in a few words, starting with “I’d like”.',
    focus:{ wish:key, fallback:wish[i], cue:wish[2], hint:wish[3+i] } };
}

// Only anticipate a benefit that follows from this person's current need
// and the next confirmed activity. Never send the time or the plan itself.
const anticipation = {
  meal:['hungry','출출해서 밥 생각만 해도 기대돼요.','I’m hungry, so I’m looking forward to a meal.',/밥|식사|먹|끼니|\b(?:meal|eat|food|bite)\b/i,'밥을 먹을 생각에'],
  homeward:['tired','피곤해서 집에 갈 생각만 해도 마음이 좀 놓여요.','Just thinking of heading home feels like a relief.',/집|귀가|\bhome\b/i,'집에 갈 생각에'],
  rest:['tired','잠깐 쉴 생각에 벌써 마음이 편해져요.','I’m looking forward to a little rest.',/쉴|쉬|휴식|\b(?:rest|break|relax)\b/i,'휴식을 취할 생각에'],
  visit:['talk','만나서 이런저런 얘기 나눌 생각에 설레요.','I’m excited about having a good chat.',/이야기|수다|얘기|대화|\b(?:chat|talk|conversation)\b/i,'얘기를 나눌 생각에'],
  walk:['break','바람 쐴 생각에 벌써 기분이 좋아요.','The thought of some fresh air lifts my spirits.',/바람|산책|바깥|\b(?:fresh air|walk|outside)\b/i,'바람을 쐴 생각에']
};
// Give the model a register for this sentence, never the resident's
// personality scores, the calendar, or the text of an earlier exchange.
const relief = {
  quiet:['마음이 차분해져요','quiet relief'],
  careful:['한결 마음이 놓여요','a little relief'],
  outgoing:['기분이 좋아져요','cheerful anticipation'],
  curious:['설레요','eagerness'],
  kind:['마음이 편안해져요','gentle relief']
};
function lookingAhead(s,ko,row = voice.describe(s.facts),next = s.facts?.next) {
  if (row?.cue === 'witness') return { direct:ko ? '지금은 그 생각을 할 겨를이 없어요.' : 'I can’t think about that right now.' };
  const key = next === 'pause' ? 'rest' : ['hike','dog'].includes(next) ? 'walk' : next;
  const thought = Object.hasOwn(anticipation,key) && anticipation[key];
  if (!thought || !row?.condition || thought[0] !== s.facts.need || ['served','seated','bench','snack'].includes(s.facts.doing))
    return { direct:ko ? '글쎄요, 그때 가 봐야 알 것 같아요.' : 'Hard to say until I get there.' };
  // A complete example tends to be echoed by a small model. Give it the
  // subject and the speaker's register, with no user text or personal data.
  const style = s.facts.need === 'tired' && Object.hasOwn(relief,s.tone) && relief[s.tone];
  const gentle = s.tone === 'quiet' || s.tone === 'careful' || s.facts.need === 'tired';
  const feeling = style?.[0] || (gentle ? '마음이 편해져요' : key === 'meal' ? '기분이 좋아요' : '설레요');
  return { system:ko ? '내 기분을 한국어로 “~' + feeling + '.” 한 문장으로 대답하세요.' :
    'Rephrase what I look forward to in a short first-person sentence.' + (style ? ' Express ' + style[1] + '.' : ''),
    focus:{ looking:key, fallback:thought[ko ? 1 : 2], cue:thought[3], hint:ko ? thought[4] : undefined } };
}

// Focus a short follow-up on the last verified answer. In particular,
// a shift and lunch can both be true but neither explains a love of art.
function hobbyTurn(s, previous, hobby, short, ko, tone) {
  if (!hobby || !previous) return;
  const key = s.facts.hobby;
  const more = !!previous.interest;
  if (more ? previous.interest !== key : previous.pair[1].content !== hobby) return;
  const feeling = /^(?:(?:그때(?:는)?|그걸하면)(?:어떤기분이(?:들어요|드세요|드나요)|기분이?어때요)|howdoes(?:that|it)makeyoufeel|howdoyoufeelthen)$/.test(short);
  const why = /^(?:(?:그게|그취미가|그걸)?왜(?:요|좋아요|좋아하세요|좋아해요|재밌어요)|(?:어떤점이|어떤게|뭐가)(?:제일|가장)?(?:마음에들어요|좋아요|재밌어요)|why(?:doyou(?:like|love)(?:that|it))?|whatdoyou(?:like|love)(?:most)?about(?:that|it)|whatmakesitfun)$/.test(short);
  if (!feeling && (!why || more)) return;
  const idea = impressions[key]?.[ko ? 0 : 1];
  if (!idea) return;
  if (more) {
    const mood = tone?.[ko ? 1 : 2] || (ko ? '그런 순간이 기다려져요.' : 'I look forward to moments like that.');
    return { interest:key, fallback:mood === previous.pair[1].content ? idea : mood,
      hint:ko ? mood : 'Express this feeling in my own words in one short English sentence. ' + mood };
  }
  return { interest:key, reason:true,
    hint:(ko ? '내가 좋아하는 점을 그대로 전달하세요. ' :
      'Express this thought in your own words in one short English sentence. ') + idea,
    fallback:idea };
}

// Runs in the unprivileged game page. No player identifiers, chat logs,
// raw records or coordinates leave it. Replies have no game effects.
async function scene(observe) {
  const g = window.__game, r = g?.renderer, pos = g?.st?.pos;
  if (!g || !r) return {};
  const area = pos && g.areaAt?.(pos.x, pos.z);
  const region = [area?.sido, area?.gu].filter(Boolean).join(' ').slice(0, 68);
  const npc = typeof g.npc === 'function' ? g.npc() : g.npc;
  const id = npc?.talkingTo;
  const atTable = id && npc.guestOnly && npc.guests?.find(a =>
    a.npc?.uuid === id && a.inside && a.mode === 'sit' && a.table);
  const seat = atTable?.table;
  const nearby = id && (npc.guestOnly ? atTable :
    npc.active?.find(a => a.npc?.uuid === id) || npc.crowd?.find(a => a.npc?.uuid === id));
  const person = id && (nearby?.npc || npc.who?.(id));
  const self = g.residentBody?.person?.uuid ?? npc?.life?.n?.uuid;
  const journal = npc?.social?.journal;
  const resident = person && id !== self && typeof id === 'string' && id.length <= 160;
  const name = String(person?.displayName || '').slice(0, 40);
  const h = g.hour != null && +g.hour >= 0 ? +g.hour : npc?.simH ?? g.clockH?.();
  const hour = Number.isFinite(h) ? Math.floor(h % 24) : { dawn:6, morning:9, dusk:18, night:22 }[g.env?.tod] ?? 12;
  const weather = String(g.weather?.mode || 'clear').slice(0, 20);
  const result = { gpu:String(r.gpuName || '').slice(0, 128), quality:String(g.env?.quality || '').slice(0, 24),
    scale:Math.round((r.viewScale || 1) * 100), fps:g.desktopView?.fps, reason:g.desktopView?.reason,
    work:Math.round((g.workMs || 0) * 10) / 10, samples:g.desktopView?.samples?.slice(-30),
    actor:resident ? id : '', name:resident ? name : '',
    session:window.__koopDetail?.session?.(g) ?? g.desktopView?.street?.session, region, hour, weather };
  if (!resident) return result;
  // The conversation card can ask for space after a disagreement.
  // F8 never turns that pause into a new chat or a friendship.
  if (self && person.age >= 19 && npc.canContact?.(id) === false)
    return { ...result, paused:true };
  if (seat) result.service = seat.served ? 'served' : 'seated';
  if (!observe) {
    // A panel refresh only picks question labels. Never run the schedule
    // or send a resident's memories across the bridge to populate a menu.
    const layer = window.__koopDetail, f = layer?.minds?.get(id)?.facts;
    result.timed = !!f?.next && Number.isInteger(f.nextMinute) && f.nextMinute > 0 && f.nextMinute < 1440;
    const pair = (nearby?._cp || nearby?.cmp || nearby?._escort) && layer?.company?.(id,g);
    const witness = f?.event || nearby?.re?.ph === 'talk' && nearby.re.e;
    result.topic = seat ? 'order' : witness ? 'event' : pair ? 'company' :
      f?.met ? 'meeting' :
      f?.last ? 'before' : f?.need ? 'mood' :
      result.timed && Number.isInteger(f.nextIn) && f.nextIn > 0 && f.nextIn <= 15 ? 'left' : 'remember';
    return result;
  }
  result.age = person.age;
  result.familiar = npc.aff?.(id) >= .6 && person.age >= 19;
  const calendar = window.__koopDetail?.calendar || {};
  // Reuse this pack's own selectors on older releases and on the first
  // conversation, even before the street worker has delivered its reply.
  if (!calendar.planAt) try {
    const parts = await Promise.all(['daily-life','core','npc-story','work-day'].map(n =>
      import(new URL('npc/' + n + '.js', location.href).href)));
    Object.assign(calendar, ...parts);
  } catch {}
  if (!calendar.sameLevel && (nearby?.cmp || nearby?._cp || nearby?._escort)) try {
    Object.assign(calendar, await import(new URL('npc/citizen-ties.js',location.href).href));
  } catch {}
  result.role = calendar.storyRole?.(person);
  // Use the current body's own relationship book on demand. Keep the
  // contact list, locations, receipt contents and all journal text here.
  // A visit, a greeting agreement and a shared table have separate proofs.
  if (nearby && journal && self && self === npc.life?.n?.uuid) try {
    const contact = journal.recall(id), now = Date.now();
    const friend = !!npc.friendIds?.().includes(id);
    result.friend = friend;
    if (contact?.visits && contact.last > 0 && now >= contact.last) {
      result.returning = contact.visits > 1;
      if (contact.promise) {
        calendar.promiseState ||= (await import(new URL('npc/citizen-promise.js', location.href).href)).promiseState;
        const phase = calendar.promiseState(contact.promise,now);
        if (['today','due','kept'].includes(phase)) result.greeting = phase;
      }
    }
    // Match the game's close-friend and served-order gates. Never confuse
    // a present bill or a player's last meal with a shared memory.
    if (friend && seat?.again && seat.last) result.dined = true;
    if (friend && !nearby.table && g.life?.state?.dining?.length) {
      calendar.sharedOrder ||= (await import(new URL('npc/bond-greeting.js', location.href).href)).sharedOrder;
      result.dined = !!calendar.sharedOrder(g,self,id);
    }
  } catch { /* The original card stays usable with earlier game packs. */ }
  if (npc.talkingTo !== id || npc !== (typeof g.npc === 'function' ? g.npc() : g.npc) ||
      self !== (g.residentBody?.person?.uuid ?? npc.life?.n?.uuid) ||
      journal !== npc.social?.journal || window.__game !== g ||
      atTable && (!npc.guestOnly || !npc.guests?.includes(atTable) || atTable.table !== seat))
    return { actor:'', name:'', session:result.session };
  if (seat) result.service = seat.served ? 'served' : 'seated';
  if (nearby && pos) {
    result.company = window.__koopDetail?.company?.(id,g, tag => { result.walk = tag; });
    // Use the same expressed traits as gait and idle cues. No personality
    // vector, biography or relationship score crosses into inference.
    const trait = nearby.b5;
    if (trait) result.tone = trait[2] > .7 ? 'outgoing' : trait[2] < -.7 ? 'quiet' :
      trait[1] > .7 ? 'careful' : trait[0] > .7 ? 'curious' : trait[3] > .7 ? 'kind' : '';
    const street = { npc:atTable ? { guests:[atTable], guestOnly:true, talkingTo:id } :
      { active:[nearby], talkingTo:id }, st:{pos}, hour:h ?? hour, weather:g.weather,
      traffic:g.traffic, streamer:g.streamer };
    const sample = observe(1, calendar, street, null, !seat && Number.isFinite(h) && h >= 0), row = sample?.people[0];
    if (row) {
      // Only read the installed observer's panel. The shared simulation
      // board can have different owners and may contain free-form text.
      const memory = window.__koopDetail?.minds?.get(id);
      const f = memory?.facts;
      if (f?.met && Number.isSafeInteger(memory.meetingSerial) && memory.meetingSerial > 0) {
        result.meeting = memory.meetingSerial;
        if (!/^(?:ask|guide)_/.test(f.met) && ['talk','walk','both'].includes(memory.earlier))
          result.earlier = memory.earlier;
      }
      const current = row.doing || row.activity;
      const last = f && current !== f.doing ? f.doing : f?.last;
      // Reuse the close-range observation immediately. Never attach a
      // previous 119 call to another collision, even of the same kind.
      const { event:seen, ...live } = row.incident || {};
      const newer = seen && (!f?.event || seen > memory?.eventSerial);
      const same = seen && seen === memory?.eventSerial && live.kind === f?.event?.kind;
      const fresh = newer || f?.cue === 'witness' && f?.event;
      result.facts = { activity:row.activity, doing:current, waiting:row.waiting, last,
        next:row.next, nextMinute:row.nextMinute, nextIn:row.nextIn, dayEnd:row.dayEnd, need:row.need, hobby:row.hobby,
        mealMinute:row.mealMinute, mealIn:row.mealIn,
        homewardMinute:row.homewardMinute, homewardIn:row.homewardIn, restMinute:row.restMinute, restIn:row.restIn, fromDuty:row.fromDuty,
        met:f?.met, ...(f?.strolled && {strolled:true}),
        event:newer ? undefined : f?.event, before:newer ? f?.event : f?.before,
        ...(newer || same ? { live } : {}),
        cue:fresh ? 'witness' : f?.met || row.cue || sample.weather };
    }
  }
  return result;
}

// Keep later appointments separate from the next activity. Only the game
// reads the clock and calculates how much time is left.
const daySubjects = {
  meal:['다음 식사는','식사까지는','My next meal?'],
  homeward:['집으로 출발하는 건','집으로 출발할 때까지','Heading home?'],
  rest:['집에서 쉬는 건','집에서 쉴 때까지','Time to rest at home?']
};
function laterAt(s,kind,row = voice.describe(s.facts)) {
  if (!row || !Object.hasOwn(daySubjects,kind) || row.cue === 'witness' || s.facts?.live || s.service) return;
  const f = s.facts;
  if (!f || ['seated','served'].includes(f.doing) || kind==='meal' && f.doing==='snack') return;
  const minute = f[kind+'Minute'], left = f[kind+'In'];
  if (Number.isInteger(minute) && minute > 0 && minute < 1440 && minute >= (f.nextMinute ?? 0) &&
      Number.isInteger(left) && left > 0 && left <= minute) return {
    kind, minute, left, from:kind==='homeward' ? f.fromDuty : undefined
  };
}
const sameSlot = (a,b) => !!a && !!b && a.kind===b.kind && a.minute===b.minute && a.from===b.from;
function dayQuestion(short,from) {
  // Only an uninterrupted change from class or work into the trip
  // home identifies the departure as leaving school or finishing work.
  if (/^(?:그럼|오늘)?(?:퇴근(?:은|이)?(?:언제|몇시)(?:쯤)?에?|(?:언제|몇시)(?:쯤)?에?퇴근)(?:하세요|해요|하시나요|이에요|예요|해|야|죠)?$/.test(short) ||
      /^(?:퇴근까지(?:얼마나|몇분)남았(?:어|어요|나요)|howlonguntil(?:yougetoffwork|yourshiftends))$/.test(short) ||
      /^(?:when|whattime)(?:(?:doyou|willyou)(?:getoff|leave|finish)work|doesyourshiftend)$/.test(short))
    return from==='shift' ? 'homeward' : 'unknown';
  if (/^(?:그럼|오늘)?(?:하교(?:는|가)?(?:언제|몇시)(?:쯤)?에?|(?:언제|몇시)(?:쯤)?에?하교)(?:하세요|해요|하시나요|예요|해|야|죠)?$/.test(short) ||
      /^(?:하교까지(?:얼마나|몇분)남았(?:어|어요|나요)|howlonguntilschoolends)$/.test(short) ||
      /^(?:when|whattime)(?:(?:doyou|willyou)(?:leave|finish)school|doesschoolend)$/.test(short))
    return from==='class' ? 'homeward' : 'unknown';
  if (/^(?:오늘)?(?:집에(?:는)?(?:언제|몇시)(?:쯤)?에?|(?:언제|몇시)(?:쯤)?에?집에)도착(?:하세요|해요|하시나요|할거예요)$/.test(short) ||
      /^(?:when|whattime)(?:doyou|willyou)(?:get|arrive)home$/.test(short)) return 'unknown';
  if (/^(?:그럼|오늘)?(?:다음)?(?:식사(?:시간)?|밥|끼니)(?:은|는|을|를)?(?:언제|몇시)(?:쯤)?(?:에)?(?:요|예요|이에요|인가요|드세요|드시나요|먹어요|먹나요|먹을거예요|하세요)?$/.test(short) ||
      /^(?:when|whattime)(?:isyournextmeal|doyoueatnext|doyouplantoeat|willyoueatnext)$/.test(short)) return 'meal';
  if (/^(?:(?:다음)?(?:식사|밥먹기|끼니)까지(?:얼마나|몇분)남았(?:어요|나요|어)|howlong(?:isit)?untilyournextmeal)$/.test(short)) return 'meal';
  if (/^(?:그럼|오늘)?(?:집에(?:는)?(?:언제|몇시)(?:쯤)?에?|(?:언제|몇시)(?:쯤)?에?집에)(?:가세요|가시나요|가요|갈거예요|가실거예요)$/.test(short) ||
      /^(?:when|whattime)(?:doyou|willyou|areyougoingto)(?:head|go)home$/.test(short) ||
      /^(?:집에갈때까지(?:얼마나|몇분)남았(?:어요|나요)|howlonguntilyou(?:head|go)home)$/.test(short)) return 'homeward';
  if (/^(?:그럼|오늘)?(?:집에서(?:는)?)?(?:언제|몇시)(?:쯤)?에?(?:집에서)?(?:쉬(?:세요|시나요|어요)?|쉴수있(?:어|어요|나요))$/.test(short) ||
      /^(?:when|whattime)(?:doyou|willyou|canyou)(?:getto)?rest(?:athome)?$/.test(short) ||
      /^(?:집에서쉴때까지(?:얼마나|몇분)남았(?:어요|나요)|howlonguntilyoucanrestathome)$/.test(short)) return 'rest';
}
function clockQuestion(left,short) {
  if (!left) return '다음 일정은 몇 시예요?';
  return short.includes('몇분') ? '다음 일정까지 몇 분 남았어요?' : '다음 일정까지 얼마나 남았어요?';
}

// Ground a free turn in the same lines as in-game recall. Both text and
// ordering are local. Do not accept a page-supplied prompt or biography.
// These are memories of this pair before the encounter in question.
// Silence in a bounded seven-day history cannot establish a first meeting.
function earlierReply(s, short, ko, tag, row, unknown) {
  const q = short.replace(/^그분(?:하고|과|이랑|도|은|을)?(?:는)?/,'');
  const walk = /^(?:예|이)?전에(?:도)?(?:같이|함께)(?:걸었|걸어봤|걸어보셨|걸은적있|걸어본적있)(?:어요|나요)$/.test(q) ||
    /^(?:haveyou(?:ever)?walked|didyouwalk)(?:together|withthem)before$/.test(q);
  const talk = /^(?:예|이)?전에(?:도)?(?:얘기|이야기|대화)(?:를|도)?(?:했|나눴|해봤|해보셨|나눠봤|해본적있)(?:어요|나요)$/.test(q) ||
    /^(?:haveyou(?:ever)?(?:talked|spoken|chatted)|didyou(?:talk|chat))(?:together|(?:with|to)them)?before$/.test(q);
  if (!walk && !talk && !/^(?:(?:예|이)?전에(?:도)?(?:만났|만나봤|만나보셨|본적있|만난적있)(?:어요|나요)|자주(?:만나|보|뵈)(?:요|세요|시나요|나요)|(?:haveyou(?:ever)?met|didyoumeet)(?:them)?before|doyou(?:meet|seethem)often)$/.test(q)) return;
  if (!tag || !row?.meeting || tag.serial !== s.meeting || tag.role !== s.facts?.met ||
      row.cue === 'witness' || s.facts?.live) return { direct:unknown };
  let direct = ko ? '그 전 일은 잘 기억나지 않아요.' : 'I don’t remember that far back.';
  const chat = s.earlier === 'talk' || s.earlier === 'both';
  const stroll = s.earlier === 'walk' || s.earlier === 'both';
  if (!talk && !walk && chat && stroll)
    direct = ko ? '전에도 얘기를 나눈 적이 있어요. 같이 걸은 적도 있고요.' : 'We’ve talked before. We’ve also walked together.';
  else if (!talk && stroll)
    direct = ko ? '전에도 같이 걸은 적이 있어요.' : 'We’ve walked together before.';
  else if (!walk && chat)
    direct = ko ? '전에도 얘기를 나눈 적이 있어요.' : 'We’ve talked before.';
  return { meeting:tag, direct };
}

function turn(s, question, ko, previous, localOnly = false) {
  const i = ko ? 0 : 1;
  const region = typeof s.region === 'string' && /^[가-힣]{2,9}(?: [가-힣]{2,8})?$/.test(s.region) ? s.region : '대한민국';
  const hour = Number.isInteger(s.hour) && s.hour >= 0 && s.hour < 24 ? s.hour : 12;
  const weather = ['clear','rain','snow','haze','heat','cold'].includes(s.weather) ? s.weather : 'clear';
  const style = ko ? ' 한국어 한두 문장으로 짧게 대답하세요.' : ' Answer only in English in one or two short sentences.';
  if (!s.actor) {
    const guide = ko ? '한국을 여행하는 KO-OP 게임의 안내자입니다. 모르는 장소나 게임 규칙은 추측하지 마세요.' :
      'You are the in-game travel guide for KO-OP in Korea. Do not invent places or game rules.';
    return { system:guide + ' ' + region + ', ' + hour + 'h, ' + weather + style };
  }
  if (s.paused) return { direct:ko ? '아직은 조금 더 시간이 필요해요.' : 'I need a little more time.' };
  const row = voice.describe(s.facts);
  const unknown = ko ? '그건 제가 확실히 말씀드리기 어려워요.' : 'I can’t say for sure.';
  // A short follow-up refers to the same appointment, even while the
  // clock advances. Do not silently attach it to a new or moved shift.
  const plan = row?.upcoming?.[i];
  const samePlan = previous?.plan && previous.plan === plan && previous.minute === s.facts?.nextMinute;
  const short = question.trim().toLowerCase().replace(/[?？!. ]+$/,'').replace(/\s+/g,'');
  // "Them" belongs to the person just asked about, even when the next
  // encounter has the same role. Keep this separate from walking together.
  const askedAbout = previous?.meeting;
  const earlier = earlierReply(s, short, ko, askedAbout, row, unknown);
  if (earlier) return earlier;
  if (askedAbout && /^(?:(?:그분(?:은|이)?)?(?:길(?:은|을)?(?:잘)?찾았|잘찾아(?:갔|가셨)|도착(?:했|하셨))(?:어|어요|나요)|did(?:they|you)(?:find(?:it|theway)|getthere|arrive))$/.test(short)) {
    if (row?.cue === 'witness' || s.facts?.live) return { direct:unknown };
    if (!row?.meeting || askedAbout.serial !== s.meeting || askedAbout.role !== s.facts?.met) return { direct:unknown };
    if (askedAbout.role.startsWith('guide_'))
      return { meeting:askedAbout, direct:ko ? '어느 쪽인지 알려 드렸는데 잘 찾아가셨는지는 모르겠어요.' :
        'I gave directions, but I don’t know if they got there.' };
    if (askedAbout.role.startsWith('ask_'))
      return { meeting:askedAbout, direct:ko ? '가는 방향은 안내받았어요.' : 'Someone pointed me in the right direction.' };
    return { direct:unknown };
  }
  if (askedAbout && /^(?:왜(?:요|죠|그렇게느끼세요)?|why|howcome)$/.test(short))
    return meetingThought(s, ko, askedAbout, true);
  if (/^(?:(?:만나서|다시보니|만나니까|보니까)?반가(?:웠어요|우셨어요|웠나요|우셨나요)|wasitnicetoseethem|wereyougladtoseethem)$/.test(short) ||
      askedAbout && /^(?:(?:그때|만나서|만나(?:보)?니(?:까)?|보고나니)?(?:기분(?:이|은)?)?어(?:때요|땠어요|땠나요|떠세요|떠셨어요)|how(?:did(?:that|it)feel|didyoufeel|does(?:that|it)feel))$/.test(short))
    return meetingThought(s, ko, askedAbout);
  if (previous?.outing) {
    const why = /^(?:왜(?:요|죠|그래요|그러세요|그렇게느끼세요)?|이유가뭐예요|why(?:(?:is|['’]s)that)?|howcome)$/.test(short);
    if (why || /^(?:(?:그럼|지금|그렇게하니(?:까)?)?(?:기분(?:이|은)?)?어(?:때요|떠세요|떤가요)|어떤기분이(?:들어요|드세요)|how(?:doyoufeel|does(?:that|it)feel|does(?:that|it)makeyoufeel)(?:now)?)$/.test(short))
      return outingThought(s,ko,row,previous.outing,why);
  }
  const looking = /^(다음일정(?:이|은)?)?기대(?:가)?(?:돼요|되세요|되나요|돼)$|^areyoulookingforwardto(it|that|yournextactivity)$/.exec(short);
  const explicit = looking && (looking[1] || looking[2] === 'yournextactivity');
  const motive = previous?.motive;
  const when=previous && /^(?:(?:그럼|그건)?(?:몇시|언제)(?:쯤)?(?:요|예요|에요|인가요|이세요|야|할수있어요)|whattime|when(?:isthat|canyoudothat)?)$/.test(short);
  const left=previous && /^(?:(?:이제|그럼)?(?:얼마나?|몇분)남았(?:어요|나요|어)|how(?:long|muchtime)(?:is)?left)$/.test(short);
  const why=(motive || previous?.slot) && /^(?:왜(?:요|죠|그래요|그러세요|기대돼요|기대되세요|그렇게생각하세요)?|이유가뭐예요|why(?:(?:is|['’]s)that)?|howcome)$/.test(short);
  const requested=dayQuestion(short,s.facts?.fromDuty);
  const lastSlot=previous?.slot || (!previous?.plan && motive?.slot);
  if (requested || lastSlot && (when || left) || previous?.slot && (why || looking && !explicit)) {
    const slot=laterAt(s,requested || lastSlot.kind,row);
    if (!slot || !requested && !sameSlot(slot,lastSlot)) return { direct:unknown };
    const { kind, minute }=slot;
    if (looking) return { ...lookingAhead(s,ko,row,kind), slot };
    const cause=sameSlot(slot,motive?.slot) ? motive : undefined;
    const current=cause && cause.need===s.facts.need && row.condition;
    if (why) return current ? { direct:row.condition[i], slot, motive:cause } : { direct:unknown };
    if (!previous?.slot && !requested && !current) return { direct:unknown };
    const until=left || short.startsWith('howlong') || short.includes('남았');
    const labels=daySubjects[kind],upcoming=[labels[until?1:0],labels[2]];
    const facts={ next:kind, nextMinute:minute, nextIn:slot.left };
    return { direct:residentReply({upcoming,facts},clockQuestion(until,short),!ko,unknown), slot, motive:cause };
  }
  if (looking) {
    if (!plan || !explicit && !samePlan) return { direct:unknown };
    return { ...lookingAhead(s,ko,row), plan, minute:s.facts.nextMinute };
  }
  let clockMotive;
  if (previous?.plan || motive) {
    if (previous.plan && (when || left || why) && !samePlan) return { direct:unknown };
    if (motive && (why || !previous.plan && (when || left))) {
      // Explain only the need behind the reviewed line. Recheck the same
      // meal, bench and incident gates before saying it still applies.
      const current = previous.plan ? lookingAhead(s,ko,row) : presentWish(s,ko,row);
      if (!current.focus || motive.need !== s.facts?.need) return { direct:unknown };
      if (why) return { direct:row.condition[i], motive, plan:previous.plan, minute:previous.minute };
      // An appetite does not tell us when a shift starts. Travelling
      // home can be a relief, but isn't a scheduled rest either.
      if (!plan || motive.next !== s.facts.next || motive.minute !== s.facts.nextMinute ||
          motive.next === 'homeward' || !lookingAhead(s,ko,row).focus)
        return { direct:ko ? '언제 할 수 있을지는 아직 모르겠어요.' : 'I’m not sure when I’ll get to do that.' };
    }
    // A confirmed time can outlive the feeling. Carry the reason only
    // across a short clock follow-up and validate it again on "why".
    if (when || left) {
      clockMotive = motive;
      question = clockQuestion(left,short);
    }
  }
  const direct = residentReply(row ? { ...row,facts:s.facts } : {}, question, !ko, unknown, () => s.company);
  if (direct) {
    if (direct === row?.current?.[i]) return { direct, outing:outingAt(s,row) };
    if (direct === row?.meeting?.[i] && Number.isSafeInteger(s.meeting) && s.meeting > 0)
      return { direct, meeting:{ serial:s.meeting, role:s.facts.met } };
    if (plan && (direct === plan || direct.startsWith(plan + ' ')))
      return { direct, plan, minute:s.facts.nextMinute, motive:clockMotive };
    return { direct };
  }
  // Never accept, renew or decline a promise in this window. The game
  // handles that when the two people actually meet.
  const greeting = {
    today:['다음에 만나면 우리만의 인사를 하기로 했잖아요.','We agreed on a special greeting for next time.'],
    due:['이제 만나면 약속한 인사를 나눌 차례예요.','It’s time to try our greeting when we meet.'],
    kept:['우리만의 인사, 기억하죠. 같이 해 봤잖아요.','I remember our special greeting. We’ve done it together.']
  };
  const promise = typeof s.greeting === 'string' && Object.hasOwn(greeting,s.greeting) && greeting[s.greeting][i];
  const friend = s.friend === true && (ko ? '우리 친구잖아요.' : 'We’re friends.');
  const returning = s.returning === true && (ko ? '기억나요. 전에 얘기 나눈 적이 있잖아요.' : 'I remember you. We’ve talked before.');
  const dinner = friend && s.dined === true && (ko ? '같이 앉아서 식사했던 자리, 기억나요.' : 'I remember sitting together for a meal.');
  const table = ['served','seated'].includes(s.facts?.doing) && row?.current?.[i];
  if (/^(?:(?:지금|지금은|당장|그럼)?(?:제일|가장)?(?:뭐|뭘|무엇을)(?:제일|가장)?하고싶(?:어요|으세요|어|나요)|whatdoyou(?:feellikedoing|wanttodo)(?:rightnow|now)?|whatwouldyouliketodo(?:rightnow|now)?)$/.test(short))
    return presentWish(s,ko,row);
  if (/^(?:(?:지금)?(?:둘이(?:서)?(?:같이)?|같이|함께|나란히)(?:걸으니(?:까)?|걸으면|걷는(?:건|기분은|게))(?:기분이?)?어(?:때요|때|떠세요|떤가요)|what(?:'s|’s|is)itlikewalkingtogether|howdoesitfeeltowalk(?:together|withthem)|howdoyoufeelwalkingtogether)$/.test(short)) {
    if (!['fam','friend','sch','cow','colleague','nb'].includes(s.company) || !Number.isSafeInteger(s.walk) || s.walk < 1)
      return { direct:unknown };
    const thought = walkingThought(s);
    // A small model often repeats the question verbatim. Give it just
    // the speaker's present thought, already selected by the question.
    return { system:ko ? '아래 말을 다르게 표현해요. 나란히 걷는 내 기분을 담아 자연스러운 한국어 한 문장만.' :
      'Rephrase my feeling in one short English sentence. Keep the same meaning.',
      focus:{ walking:true, fallback:thought[i], cue:thought[2] } };
  }
  if (/^(?:(?:우리)?(?:친구(?:예요|야|죠|인가요)|무슨사이(?:예요|야|죠))|arewefriends)$/.test(short))
    return { direct:friend || returning || unknown };
  if (/^(?:(?:혹시)?(?:(?:저|나)(?:를)?)?기억(?:나세요|나요|해요|하나요|하세요|나|해)|(?:우리)?(?:전에)?만난적있(?:어요|어|나요)|doyourememberme|havewemetbefore)$/.test(short))
    return { direct:returning || friend || promise || unknown };
  if (/^(?:(?:우리(?:만의)?)?인사(?:약속)?(?:기억(?:나요|하세요|해요|해)|어떻게됐어요)|doyourememberour(?:special)?greeting)$/.test(short))
    return { direct:promise || unknown };
  if (/^(?:(?:우리)?(?:전에)?같이(?:(?:밥먹은|식사한)적있|(?:밥먹|식사하)지않았|밥먹었|식사했)(?:어요|어|나요)|havewe(?:ever)?(?:hadameal|eaten)together)$/.test(short))
    return { direct:dinner || unknown };
  // A lunch slot or a walk past a restaurant is not a receipt.
  if (/^(?:(?:오늘\s*|아까\s*)?(?:(?:아침|저녁|점심|밥|식사)(?:으로|은|는|을|를)?\s*)?(?:뭐\s*)?(?:드셨어요|먹었어(?:요)?|식사하셨어요)|(?:what did you eat|have you eaten|did you eat)(?: (?:for )?(?:breakfast|lunch|dinner))?(?: today)?)[?？!. ]*$/i.test(question))
    return { direct:table || (row?.upcoming && s.facts.next === 'meal' ? row.upcoming[i] : unknown) };
  const trait = typeof s.tone === 'string' && Object.hasOwn(tones,s.tone) ? tones[s.tone] : undefined;
  const focus = !previous?.slot && hobbyTurn(s,previous,row?.hobby?.[i],short,ko,trait);
  // Known hobbies have an authored thought too. Stop before assembling
  // a general prompt when a resident is answering without a model.
  if (localOnly) return focus ? { focus } : {};
  const roles = { c:'학생', t:'학생', r:'은퇴한 주민', h:'가사 담당', j:'구직자', w:'직장인' };
  const occupation = typeof s.role === 'string' && Object.hasOwn(roles,s.role) ? roles[s.role] : '주민';
  const tone = trait ? trait[0] + ' ' : '';
  // A focused Korean answer already has this person's words in the
  // previous pair. Keep the prompt short and leave age and location out.
  const context = focus && ko ? '현재 내 느낌을 한국어 해요체 한 문장으로 짧게 바꿔 말해요. 사실이나 이름을 더하지 말아요.' :
    buildCitizenPrompt({ name:'한 사람', age:s.age, occupation:tone + occupation, region, hour, weather,
      register:s.familiar === true ? 'banmal' : 'haeyo' });
  if (focus) return { system:context + '\n' + focus.hint, follow:true, focus };
  const facts = row ? [row.hobby, row.previous, row.current, row.upcoming, row.condition, row.meeting,
    row.report, row.call !== row.action && row.call, row.help !== row.action && row.help, row.police, row.ambulance]
    .filter(Boolean).map(pair => pair[i]).join(' ') : '';
  const shared = [friend || returning,promise,dinner].filter(Boolean).join(' ');
  const day = [facts,shared].filter(Boolean).join(' ');
  const lines = [context];
  if (day) lines.push(day);
  if (row?.upcoming) lines.push(ko ? '계획은 아직 안 한 일이에요.' : 'A plan has not happened yet.');
  lines.push(ko ? '한국어로 10단어 이내로만 답하세요. 인사말, 질문 반복 없이 한 문장으로.' :
    'In one short English sentence, give your own thoughts without repeating the question.');
  // Outside the hobby thread only quote a still-current observation.
  const follow = !motive && !previous?.slot && (previous?.plan ? samePlan : !!previous && !previous.interest && [row?.current,row?.condition]
    .some(pair => pair?.[i] === previous.pair[1].content));
  return { system:lines.join('\n'), follow };
}

// Only the guide streams unreviewed tokens. On the small model the next
// sentence often contradicts the first or invents a new event. Keep model
// conversation separate from the observer's answers and the game log.
function sentence(text) {
  return sanitizeLlmReply(text).match(/^.*?[^.\d\s][.!?。！？]/u)?.[0];
}
function isImpression(line,focus,prior,row,ko) {
  // Echoes can differ in spacing or punctuation. A tiny model can also
  // reverse the speakers or turn a preference into an invented past event.
  const i = ko ? 0 : 1;
  const compact = value => value.toLowerCase().replace(/[\s\p{P}]/gu,'');
  const answer = compact(line);
  if ([...prior.map(m => m.content),row?.hobby?.[i],row?.current?.[i],row?.upcoming?.[i],row?.condition?.[i]]
      .some(value => value && compact(value) === answer)) return false;
  if (/[?？]|(?:세요|시죠)[.!。！]?$|그날|들어는|들는|기분이?\s*드려요|해요체|말투로|한\s*문장|[1일]인칭|한국어로|\b(?:you|your|was|were|one (?:short )?(?:English )?sentence|in my own words)\b/i.test(line)) return false;
  // Past-tense endings in Korean use a doubled final s (e.g. 봤, 했).
  // Keep present 있다 and the modal 겠.
  if (ko && line.replace(/[있겠]/g,'').normalize('NFD').includes('\u11bb')) return false;
  // These short follow-ups describe a feeling. Reject a new plot or
  // an unexplained switch to fear or distress in place of that feeling.
  if (ko && !focus.reason && /마지막|결말|끝나는|불안|화가 나|무서|두려|괴로|슬퍼/.test(line)) return false;
  if (focus.walking || focus.wish || focus.looking || focus.reunion || focus.outing) {
    // Reject questions with changed punctuation, third-person narration
    // and invented names. Keep ordinary links such as 빗소리와 발소리.
    if (ko) {
      if (!/요[.!。！]?$/.test(line) || /어때|어떠|어떤가|두\s*사람|걸(?:면|고|면서)|걷을|걷는다\s*보면|거예요|[a-z]/i.test(line)) return false;
      for (const [,word] of line.matchAll(/([가-힣]{2,5})(?:랑|하고|과|와|씨|님)(?:\s|이랑|을|를)/g))
        if (!focus.fallback.includes(word) && !/편안|따뜻|차분|포근/.test(word) &&
            !(focus.wish === 'talk' && /^(누군가|누구|이야기|얘기|대화)$/.test(word))) return false;
    } else if (/\s[A-Z][a-z]|^[A-Z][a-z]+ (?:and I|walks|makes|is my)\b/.test(line) ||
        /\b(?:they|their|them|two people|how does|what is it like)\b/i.test(line)) return false;
    if (/\d|내일|다음|우리|너랑|당신|친구|연인|가족|동료|이웃|애인|선생|학생|씨랑|님과|\b(?:tomorrow|plan|date|friend|partner|colleague|family|neighbou?r|school|told|together with)\b/i.test(line)) return false;
    if (focus.wish || focus.looking || focus.reunion || focus.outing) {
      if (/싫|않|없|지\s*마|말고|대신|다른\s*사람이|같이|함께|예약|약속|출발|결제|식당|카페|\b(?:not|never|instead|together|already|book|order|cafe|restaurant)\b|n['’]t\b/i.test(line)) return false;
      if (/["“”]|안\s*(?:먹|쉬|쉴|하)|나중|출근|퇴근|수업|병원|회사|공원|직장|공부|주문|돈|\b(?:company|office|park|college|work|shift|hospital|later|tonight|money|pay|leave)\b/i.test(line)) return false;
    }
    if (focus.outing && /싶어|겠어|약속|만나|다시|비가|파도|주문|기다리|강아지|산책|간식|풍경|바다|거리|[가-힣]+(?:씨|님|에서|한테)|\b(?:hope|wish|because|when|with|after|before|tomorrow|see|view|dog|snack|rain|sea|walk|going|will|would|could)\b/i.test(line)) return false;
    if (focus.reunion) {
      if (focus.reunion === 'relief' && /싶|바라|좋겠|면 좋|\b(?:want|wish|hope|would|if only)\b/i.test(line)) return false;
      if (focus.reunion === 'relief' || focus.reunion === 'helpful') {
        // No claim of friendship, a destination or a completed trip.
        if (/반가|아는|얼굴|어디|입구|편의점|시장|지하철|방향|도착|찾|따라|안내|[가-힣]+역|\b(?:familiar|face|passerby|person|found|arriv\w*|get there|entrance|station|subway|market|store|directions?)\b/i.test(line)) return false;
        if (focus.reunion === 'helpful' && !(ko ? /좋겠|바라|바랍|싶어|되길/ : /\b(?:hope|hopefully|wish|like to)\b/i).test(line)) return false;
      }
      if (ko && /싶어\s*(?:해|하)|그\s*(?:분|사람|녀)(?:은|는|이|가)|얼굴이\s*마음이/.test(line)) return false;
      if (/계획|다시\s*만|만나기로|[가-힣]\s*(?:씨|님)|슬[퍼프]|안\s*(?:반|좋|웃)|\b(?:meet|promise|sad|angry|hate|dislike)\b/i.test(line)) return false;
      if (ko ? /[가-힣]{2,4}(?:이는|은|는|이|가|를|을)\s*(?:만나|만날|보니|보다|보면|보고|볼\s*때)/.test(line.replace(/얼굴|표정|사람|모습|미소/g,'')) :
        /^[A-Z][a-z]+ (?:makes?|gives?|brings?|and|puts?|feels?)\b/.test(line)) return false;
      if (focus.reunion === 'chat' && !(ko ? /싶|좋겠/ : /feel like|love to|like to|wish|want to/i).test(line)) return false;
    }
    if (focus.looking) {
      if (/[*#]|생각에 대한 기분|바람이\s*쐴|시간이 기다려요|가게 기대|쉬게 기대/.test(line)) return false;
      if (/그저\s*그런|기대[를가]?\s*(?:느끼|갖고)|느끼고\s*싶|기대하고\s*싶|쉬는\s*(?:마음|기분)/.test(line)) return false;
      if (/\bafter (?:such )?a (?:long|busy|tough|hectic) day\b/i.test(line)) return false;
      if (/도착|쉬고\s*있|자고\s*있|집에\s*있|침대|\b(?:arriv\w*|asleep|got home|made it home|back at home|resting now)\b/i.test(line)) return false;
      if (Object.values(anticipation).some(t => t[3] !== focus.cue && t[3].test(line))) return false;
      if (!(ko ? /기대|설레|기다려|편해|편안|차분|놓여|좋아|가벼/ :
        /\b(?:forward|excited|eager|relief|relieved|calm|happy|lifts|better|glad)\b/i).test(line)) return false;
    }
    if (focus.wish) {
      if (Object.values(wishes).some(w=>w[2]!==focus.cue && w[2].test(line))) return false;
      if (!(ko ? /싶|좋겠|필요해/ : /\bI(?:['’]d| want| feel| could| would)\b/i).test(line)) return false;
    }
    return focus.cue.test(line);
  }
  if (!focus.reason) return true;
  // A feeling need not share a word with the hobby. For concrete details
  // look for at least a fragment of the topic before accepting a tangent.
  if (/편안|차분|홀가분|개운|상쾌|설레|뿌듯|두근|짜릿|신나|즐거|행복|\b(?:peace|calm|relax|refresh|excit|comfort|feel|happ|joy|reliev|thrill)/i.test(line)) return true;
  const stems = value => (value.toLowerCase().match(ko ? /[가-힣]{2,}/g : /[a-z]{3,}/g) || [])
    .map(word => word.slice(0,ko ? 2 : 4));
  const topic = stems(row.hobby[i] + ' ' + focus.fallback);
  return stems(line).some(word => !/^(?:제일|가장|좋아|마음|기분|있는|하는|보면|같이|내가|and|the|for|can|how|that|like|love|when|with|from|this)$/.test(word) &&
    topic.includes(word));
}
function opinion(text,s,ko,focus,prior,user) {
  let line = sentence(text) || sanitizeLlmReply(text);
  const row = voice.describe(s.facts);
  const i = ko ? 0 : 1;
  const unsure = ko ? '그건 잘 모르겠어요.' : 'I’m not sure about that.';
  const fallback = focus?.fallback || row?.condition?.[i] || row?.current?.[i] || unsure;
  // Start with the answer instead of a verbatim lead-in from the question.
  if (ko && focus?.reason) line = line.replace(/^(?:그런데,\s*)?(?:(?:제일|가장)\s*마음에\s*(?:드는|들(?:어)?는)\s*(?:건|것은)|(?:내가|제가)\s*좋아하는\s*점은)[, ]+/, '');
  // The Korean question uses 그때 ("then"). Put a simple feeling back
  // into the present, never rewrite an action or an earlier appointment.
  if (ko && focus?.reason) line = line.replace(/마음에 드는 게요([.!。！]?)$/, '마음에 들어요$1');
  if (ko && focus?.looking) line = line.replace(/생각에\s*,\s*/, '생각에 ');
  if (ko && focus?.reunion) line = line.replace(/^안녕하세요[,，]\s*/, '');
  if (ko && focus && !focus.reason) line = line
    .replace(/(기분|느낌)이었어요([.!。！]?)$/, '$1이에요$2')
    .replace(/(기분|느낌)이 들었어요([.!。！]?)$/, '$1이 들어요$2')
    .replace(/(행복|편안|뿌듯|흐뭇|가득|상쾌|차분|따뜻)했어요([.!。！]?)$/, '$1해요$2');
  if (focus && !isImpression(line,focus,[...prior,user],row,ko)) return fallback;
  // A tiny model can switch scripts or expose a prompt fragment mid-line.
  // Fall back to this person's own observations, never that fragment.
  if ((ko ? !/[가-힣]/.test(line) : !/[a-z]/i.test(line) || /[가-힣]/.test(line)) ||
      /[^\p{Script=Hangul}\p{Script=Latin}\p{Script=Common}]/u.test(line) ||
    /<\||https?:\/\/|(?:^|\s)(?:system|assistant|user|내 일상|My day)\s*[:：]|(?:언어|인공지능)\s*모델|\bas an ai\b/i.test(line))
    return fallback;
  if (/(?:우리|저희)(?:는|가|랑|하고)?\s*(?:정말|오랜|좋은|가까운|친한)?\s*(?:절친|친구|연인|가족)|\bwe(?:'re|’re| are) (?:close |best |old )?(?:friends|a couple|family)\b/i.test(line))
    return focus?.fallback || (s.friend === true ? (ko ? '우리 친구잖아요.' : 'We’re friends.') : unsure);
  if (/(?:주문|음식|요리)(?:이|가|한\s*게)?\s*(?:다|벌써|방금)?\s*나왔|\b(?:order|food) (?:has arrived|is here)\b/i.test(line))
    return focus?.fallback || (s.facts?.doing === 'served' ? row?.current?.[i] || unsure : unsure);
  if (/112|119|신고|출동|순찰차|구급차|경찰|경관|ambulance|police|called for help/i.test(line))
    return focus?.fallback || row?.report?.[i] || unsure;
  // An opinion never sets a time, countdown or new appointment.
  if (/(?:\d{1,2}|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열[한두]?)\s*시(?:\s*반|쯤|에|부터|까지|\s|[.!?])|\d+\s*분\s*(?:뒤|후|남)|\b\d{1,2}(?::\d\d|\s*[ap]\.?m\b)|\bin \d+ (?:minutes?|hours?)\b/i.test(line))
    return focus?.fallback || row?.upcoming?.[i] || unsure;
  if (/그저께|어제|지난(주|달|번|해|밤)|작년|예전|방금|아까|(?:먹었|마셨|했|샀|다녀왔|갔|받았|보냈|만났|줬)(?:어요|습니다|어[.!?])|\b(?:yesterday|last (?:night|week|year)|earlier|ago|ate|bought|visited|paid|sent|met|went)\b/i.test(line) ||
      /(?:\d|만|천)\s*원|[₩$]|계좌|송금|예약|결제|\b(?:account number|transfer|payment|reservation)\b/i.test(line))
    return fallback;
  return line;
}

// The only history is a bounded pair of turns in this panel. A new
// character, body, document or model starts with an empty conversation.
function conversation(ai, read, ko) {
  let serial = 0, revision = 0, actor, session, model, paused, service, history = [], topic, typing = false;
  function forget() {
    history = [];
    topic = undefined;
  }
  function clear() {
    forget();
    serial++;
    if (typing) ai.close();
  }
  function reset() {
    clear();
    actor = session = model = paused = service = undefined;
    revision++;
  }
  function sync(s) {
    if (actor !== (s.actor || '') || session !== s.session || paused !== s.paused) {
      clear();
      actor = s.actor || '';
      session = s.session;
      paused = s.paused;
      revision++;
    }
    // The partner may remain seated when the tray arrives. Do not put
    // a previous "we are waiting" into the next turn's model history.
    if (service !== s.service) { service = s.service; forget(); }
    // Do not pass actor IDs to either the panel or the model.
    const { walk, meeting, earlier, ...view } = s;
    return { ...view, actor:actor ? String(revision) : '', revision };
  }
  async function ask(sender, id, input) {
    const value = input?.text;
    if (typing || typeof value !== 'string' || !value.trim() || value.length > 240 || input.revision !== revision) return;
    // A question typed without a model stays on the fact path, even
    // if a background installation finishes while the player is typing.
    const basic = input.basic === true;
    if ((basic || input.directOnly === true) && (!actor || paused)) return;
    const ticket = ++serial;
    typing = true;
    const alive = () => ticket === serial && !sender.isDestroyed();
    try {
      const s = await read(true);
      if (!alive() || sync(s).revision !== input.revision) return;
      if (model !== id) { forget(); model = id; }
      if (history.some(h => h.interest && h.interest !== s.facts?.hobby)) forget();
      const user = { role:'user', content:value.trim() };
      const answer = turn(s, user.content, ko, topic, basic || input.directOnly === true);
      const { direct, system, follow, plan, minute, slot, focus } = answer;
      let { motive, meeting, outing } = answer;
      const present = focus?.walking || focus?.wish || focus?.looking || focus?.reunion || focus?.outing;
      // Shortcuts always use exact facts. In a model-free conversation
      // we can also say the game's own grounded reaction. An open question
      // gets a panel hint. It is never stored or sent for later inference.
      if (!direct && input.directOnly === true && !basic) return;
      if (basic && !direct && !focus?.fallback) return { limited:true, actor:String(revision) };
      const repeat = focus?.reunion && topic?.reviewed && focus.reunion === topic.meeting?.mood;
      const repeatOuting = sameOuting(outing,topic?.outing);
      const sameDay = slot && topic?.reviewed &&
        sameSlot(slot,topic.slot) &&
        topic.tone === s.tone && topic.motive?.need === s.facts?.need;
      const repeatPlan = focus?.looking && sameDay;
      if (repeatPlan) motive = topic.motive;
      let text = repeat || repeatPlan || focus?.outing && repeatOuting && topic.reviewed ? topic.reviewed : direct;
      if (!text) {
        const previous = topic;
        const aboutPlan = !slot && (focus?.looking || follow && topic.plan);
        const prior = present || (follow && !topic.pair[0]) ? [] : follow ? topic.pair : history.flatMap(h => h.pair);
        if (basic) text = focus.fallback;
        else {
          const request = present ? { role:'user', content:focus.hint || focus.fallback } : user;
          const messages = [{ role:'system', content:system }, ...prior, request];
          text = await ai.run('chat', id, messages, line => {
            if (!s.actor && alive()) sender.send('koop:words', sanitizeLlmReply(line));
          }, s.actor ? sentence : undefined);
        }
        if (!text || !alive()) return;
        const now = basic ? s : await read(!!(aboutPlan || focus));
        if (!alive() || sync(now).revision !== input.revision || now.service !== s.service || previous !== topic) return;
        if (slot && !sameSlot(slot,laterAt(now,slot.kind)) || focus?.interest && now.facts?.hobby !== focus.interest ||
            aboutPlan && (now.facts?.next !== s.facts.next || now.facts.nextMinute !== s.facts.nextMinute)) {
          forget();
          return;
        }
        if (!basic) text = s.actor ? opinion(text,s,ko,focus,prior,user) : sanitizeLlmReply(text);
        if (focus?.outing) {
          const fresh = outingThought(now,ko,voice.describe(now.facts),outing,false);
          if (!fresh.outing) { text = fresh.direct; outing = undefined; }
        }
        if (focus?.reunion) {
          const fresh = meetingThought(now, ko, meeting);
          if (!fresh.focus) { text = fresh.direct; meeting = undefined; }
          else if (fresh.focus.reunion !== focus.reunion) {
            text = fresh.focus.fallback;
            meeting = fresh.meeting;
          }
        }
        if (focus?.looking || focus?.wish) {
          const fresh = focus.looking ? lookingAhead(now,ko,undefined,slot?.kind) : presentWish(now,ko);
          if (fresh.focus?.looking !== focus.looking || fresh.focus?.wish !== focus.wish)
            text = fresh.direct || fresh.focus.fallback;
          if (fresh.focus) {
            const { need, next, nextMinute } = now.facts;
            const kind = need === 'hungry' ? 'meal' : need === 'tired' ? 'rest' : undefined;
            motive = { need, next, minute:nextMinute, slot:slot || kind && laterAt(now,kind) };
          }
        }
        if (focus?.walking) {
          // A slower PC can finish the sentence after the pair have parted
          // or changed companions. Never attribute it to the next passer-by.
          if (now.walk !== s.walk || now.company !== s.company)
            text = ko ? '지금은 뭐라고 답하기 어렵네요.' : 'It’s hard to say just now.';
          else {
            const current = walkingThought(now)[ko ? 0 : 1];
            if (current !== focus.fallback) text = current;
          }
        }
      }
      if (!text || !alive()) return;
      // Use the existing transcript's scroll-to-latest path for the final
      // reviewed sentence too, including a long answer from the calendar.
      if (s.actor) sender.send('koop:words', text);
      // A fact starts a new subject. Check it again on the next question
      // and never keep it in the model's longer conversation history.
      // A clock answer stays local to the panel. The model can discuss
      // the plan itself, without seeing a clock time or a countdown.
      // A later follow-up can still refer to this game answer. Discard
      // the player's model-free text so it cannot become a future prompt.
      const pair = [basic ? null : user, { role:'assistant', content:plan || text }];
      // A reason, countdown or arrival question can continue the same
      // exchange. Retain one reviewed feeling, separate from the last
      // answer. A new meeting or a changed plan releases it.
      const keep = repeatOuting || sameDay && motive || meeting && meeting === topic?.meeting;
      const reviewed = basic ? undefined : focus?.outing && outing || focus?.reunion || focus?.looking && motive ? text :
        keep ? topic.reviewed : undefined;
      topic = outing ? { pair, outing, reviewed } : slot ? { slot, motive, tone:s.tone, reviewed } :
        direct || plan || motive || meeting ? { pair, plan, minute, motive, meeting, reviewed } :
        focus?.interest && !topic.interest ? { pair, interest:focus.interest } : undefined;
      // Internal tags expire with their pair. Only the text goes to the
      // model, even when the second follow-up is still in the transcript.
      history = basic || direct || present ? [] : [...history, { pair, interest:focus?.interest }].slice(-2);
      return { text, actor:actor ? String(revision) : '', name:s.name };
    } finally { typing = false; }
  }
  return { sync, ask, reset, cancel:() => { serial++; ai.close(); } };
}
module.exports = { scene, turn, conversation };
