import { canInvite, canWave, nextPromise, promiseState } from './citizen-promise.js';
import { reunion, sawGreeting, pendingNewsReply } from './citizen-memory.js';

// Only a scripted exchange can open a second conversation. A later
// answer closes the thread, even while the original note is still saved.
export function previousCheckIn(memories, now) {
  const m = memories.findLast(e => e.tags?.[0] === 'p' && e.tags[1] === 'checkIn');
  if (!m || !(m.timestamp <= now - 60000 && m.timestamp > now - 7 * 86400000) ||
      !['text','here'].includes(m.tags[2]) || !['f','nb'].includes(m.tags[3])) return;
  return m;
}

export function checkInLines(m) {
  if (m.ask) return [m.ask,m.reply,m.role === 'f' ? '어, 여기서 다 보네!' : '오랜만에 뵙네요. 안녕하세요!'];
  const [, ,how,role,activity] = m.tags, friend = role === 'f';
  if (how === 'here') return friend ?
    ['그날은 내 얘기만 했네. 넌 오늘 어땠어?', null, '지난번엔 얘기하다 시간 가는 줄 몰랐어.'] :
    ['저번에 인사만 하고 헤어졌죠. 오늘은 어떠셨어요?', null, '지난번에 먼저 말 걸어 주셔서 참 반가웠어요.'];
  // The only context kept from the text is a broad activity. Never
  // expose a private address, a route or any words the player typed.
  const reply = activity === 'work_focus' ? (friend ?
    '한창 집중하던 참이었어. 화면에 네 이름이 뜨니까 좋더라.' :
    '한창 집중하던 참이었는데 문자 보고 잠깐 웃었어요.') :
    activity === 'commute_transit' ? (friend ?
    '이동 중이었어. 그 문자 덕분에 가는 길이 덜 심심했어.' :
    '이동 중이었어요. 안부 문자 덕분에 가는 길이 덜 심심했어요.') :
    activity === 'home_rest' ? (friend ?
    '집에 있었어. 반가워서 두 번이나 읽었다니까.' :
    '집에서 쉬고 있었어요. 반가워서 두 번이나 읽었어요.') :
    friend ? '뭐 하던 때더라? 네 이름이 떠서 반가웠던 건 기억나.' :
    '뭘 하고 있었는지는 가물가물한데 안부 물어 주셔서 참 고마웠어요.';
  return friend ?
    ['내 문자 받았을 때 뭐 하고 있었어?', reply, '문자로 얘기하다 얼굴 보니까 더 좋네!'] :
    ['그때 제 문자 받으셨을 때 뭐 하고 계셨어요?', reply, '문자 주셨죠? 이렇게 뵈니 더 반가워요.'];
}

// Baked homes include both the floor and the building type. Census and
// regional anchors can still have a plain neighbourhood label.
export function homeWords(n) {
  const hl = n.anchors?.home?.label, split = typeof hl==='string' && hl.match(/^(.+) (\d+층 .+)$/);
  return split ? {hl:split[1],housing_type:split[2]} : {hl,housing_type:n.housing_type};
}
// Presentation only. No raw player utterance becomes a rumour.
export function memoryLine(news) {
  if (!news) return '';
  if (news.hold?.one === 'received')
    return `${news.via} 씨가 “${news.text}” 얘기를 저한테만 귀띔해 주셨어요. 저도 더 옮기지 않을게요.`;
  if (news.hold?.one === 'sent')
    return `“${news.text}” 얘기는 약속대로 딱 한 사람에게만 전했어요. 누구인지는 비밀이에요.`;
  return news.hops
    ? `${news.via} 씨한테 들었어요. “${news.text}”라는 얘기요.`
    : `제가 처음 꺼낸 얘기예요. “${news.text}” 말이에요.`;
}
export function discretionChoice(news) {
  if (news.hold.one === 'allowed') return {news,rumour:'cancelOne',
    label:`“${news.text}” 전달 취소`,line:'아직 전하지 않았어요. 다시 우리끼리만 알고 있어요.'};
  return {news,rumour:'allowOne',label:`“${news.text}” 한 분에게만`,
    line:'이 동네에서 믿는 사람을 만나면 딱 한 분께만 귀띔할게요. 그분도 비밀을 지켜 주실 거예요.'};
}

const ask = '이 소문, 믿으세요?', hold = '아직은 옮기지 말아 주세요';
const discuss = [ask,hold], asked = [ask];
export function rumourReplies(news, near) {
  if (near && news?.hops) return news.hold ? asked : discuss;
}
function opinion(news) {
  if (news.hops > 1) return '저한테 전해 준 분도 건너들은 거래요. 처음 나온 얘기랑 다를 수 있죠.';
  switch (news.tie) {
    case 'fam': return '우리 식구가 한 말이라 귀가 솔깃하긴 해요. 직접 본 건 아니고요.';
    case 'friend': return '제 친구가 한 얘기라 좀 믿음이 가요. 그래도 확인은 해 봐야죠.';
    case 'colleague': return '같이 일하는 분이 직접 해 준 얘기예요. 믿고 싶지만 아직은 모르죠.';
    default: return '그분을 잘 아는 건 아니라서요. 좀 더 알아보고 싶어요.';
  }
}
export function rumourTurn(text, news, near) {
  if (!news?.hops) return;
  const t = text.trim().replace(/[.!?~。！？]+$/u,'').toLowerCase();
  if (/^이 소문,? 믿으세요$|^do you believe (this|the) rumou?r$/.test(t))
    return {line:opinion(news)};
  if (t !== hold && t !== "please don't pass it on yet") return;
  if (!near) return {line:'가까이 오시면 조용히 얘기해요.'};
  if (news.hold?.one === 'allowed') return discretionChoice(news);
  if (news.hold?.one === 'sent' || news.hold?.one === 'received') return {line:memoryLine(news)};
  if (news.hold) return {line:'네, 그 얘기는 아직 저만 알고 있을게요.'};
  return {rumour:'hold',news,line:`그러죠. “${news.text}” 얘기는 더 옮기지 않을게요.`};
}

export function introductionLine(tip) {
  switch (tip.tie) {
    case 'fam': return `${tip.via} 씨가 저희 식구예요. 지난번에 말벗이 돼 주셨다면서요? 고맙습니다.`;
    case 'colleague': return `같이 일하는 ${tip.via} 씨한테 얘기 들었어요. 다음엔 저도 커피 한잔 같이해요.`;
    case 'cow': return `${tip.via} 씨랑 같은 건물에서 일해요. 이야기를 잘 들어 주신다고 들었어요.`;
    case 'sch': return `${tip.via} 씨랑 같은 학교에 다녀요. 제 얘기도 좀 들어 주실래요?`;
    case 'friend': return `제 친구 ${tip.via} 씨가 얘기하던 분이네요! 저도 한번 뵙고 싶었어요.`;
    default: return `${tip.via} 씨가 얘기하던 분이시죠? 남의 이야기를 참 잘 들어 주신다고요.`;
  }
}
export function witnessLine(cheer) {
  switch (cheer.tie) {
    case 'fam': return '우리 식구랑 인사하셨죠? 반가워요!';
    case 'friend': return '제 친구랑 인사하셨죠? 반가워요!';
    case 'colleague': return '제 동료랑 인사하셨죠? 반가워요!';
    default: return '오늘은 제가 먼저! 파이팅!';
  }
}

export function streetIntroduction(tip) {
  return `혹시 ${tip.via} 씨가 말씀하신 분이세요?`;
}

function relationshipLine(tip) {
  switch (tip.tie) {
    case 'fam': return `${tip.via} 씨랑 한집에 사는 가족이에요.`;
    case 'colleague': return `${tip.via} 씨는 제 직장 동료예요.`;
    case 'cow': return `${tip.via} 씨와는 일하는 건물이 같아요.`;
    case 'sch': return `${tip.via} 씨랑 같은 학교에 다녀요.`;
    case 'friend': return `${tip.via} 씨와는 친구 사이예요.`;
    default: return `여기 ${tip.place}에서 ${tip.via} 씨와 얘기를 나눴어요.`;
  }
}

export function recallLine(text, greeting, last, news, now, place) {
  if (greeting && reunion(last,place,now))
    return `또 오셨네요! 지난번 ${place}에서 제 얘기 들어 주셔서 고마웠어요.`;
  const tip = last?.tip;
  if (tip && tip.place === place && tip.at <= now && now < tip.until) {
    if (greeting && !last.visits) return introductionLine(tip);
    if (!greeting && /(?:무슨|어떤)\s*(?:사이|관계)|두 분.*어떻게|how do you know (?:each other|them|him|her)|your relationship/i.test(text))
      return relationshipLine(tip);
    if (!greeting && !/소문|rumou?r/i.test(text) && /누구.*들었|누가.*말해|어떻게.*알|who told|how do you know/i.test(text))
      return `${tip.via} 씨한테 직접 들었어요. 여기 ${place}에서요.`;
  }
  if (!greeting && /소문|누구.*들었|누가.*말해|어디.*들었|rumou?r|who told|where did you hear/i.test(text))
    return memoryLine(news) || '아직 들은 얘기가 없어요.';
  if (!greeting && /기억.*나|기억해|만난 적|remember me|met before/i.test(text))
    return last?.place && (last.previous || now-last.last >= 60000)
      ? `기억나요. ${now-last.last >= 60000 ? last.place : last.previous}에서 얘기했잖아요.` : '오늘 처음 인사하는 것 같아요.';
  if (greeting && last?.place && now-last.last >= 60000)
    return `또 만났네요! 지난번엔 ${last.place}에서 얘기했죠.`;
  return '';
}

const invite = ['우리만의 인사, 내일부터 할까요?'];
const offer = ['좋아요!', '다음에요.'], answer = ['파이팅!'];
const roles = ['오늘도?', '손인사', '파이팅!'], quiet = ['파이팅!', '오늘도?'];
export function promiseReplies(q,now,place) {
  if (!q || q.place !== place) return;
  switch (promiseState(q,now)) {
    case 'declined': return canInvite(q,now) ? invite : undefined;
    case 'offered': return offer;
    case 'due': return answer;
    case 'kept': return q.style === 'quiet' ? quiet : roles;
  }
}

export function promiseHint(q, now) {
  switch (promiseState(q,now)) {
    case 'offered': return '우리만의 인사를 정할까요? “좋아요” 또는 “다음에요”라고 답해 주세요.';
    case 'today': return `내일부터 사흘간 ${q.place}에서 “오늘도?” 하면 “파이팅!”`;
    case 'due': return `${q.place}에서 다시 만나면 “오늘도?”에 “파이팅!” 하고 답해 주세요.`;
    case 'kept':
      if (q.style === 'quiet') return `${q.place}에선 조용히 손만 흔들어요. 다시 응원하려면 “파이팅!”`;
      if (q.style === 'lead') return `${q.place}에서 먼저 “오늘도?” 해 주세요. 조용히 반길 땐 “손인사”`;
      return `${q.place}에서 먼저 “오늘도?” 해 볼까요? 조용히 반길 땐 “손인사”`;
    default: return '';
  }
}

export function streetPromise(q, activity) {
  if (q.style === 'quiet') return '';
  if (q.style === 'lead') return '저 준비됐어요! 오늘도 먼저 해 주실 거죠?';
  if (q.phase === 'agreed') {
    if (activity === 'lunch_local') return '점심 먹으러 나온 참인데 반가워요! 오늘도?';
    if (activity === 'commute_transit') return '오가는 길에 또 만났네요! 오늘도?';
    if (activity === 'errand_shop') return '볼일 보러 나왔다가 딱 만났네요! 오늘도?';
  }
  return q.phase === 'kept' ? '오늘도 파이팅! 우리 인사 잊지 않았죠?' : '오늘도? 우리 인사 기억나세요?';
}

// Candidate only. Losing the street bubble must not spend the day's greeting.
export function promiseWelcome(q, place, at, activity) {
  if (canWave(q,place,at))
    return {line:streetPromise(q,activity), event:{type:'promise',action:'wave',place}};
}

// Recognise only complete replies. Questions about a plan never advance it.
export function promiseTurn(text, greeting, person, at, place, near, activity) {
  if (greeting && near && sawGreeting(person,place,at))
    return {witness:true,line:'두 분이 반갑게 인사하시는 걸 봤어요. 저까지 덩달아 힘이 나더라고요!'};
  if (!person?.visits) {
    const secret = greeting && near && person?.news?.findLast(r => r.hold?.one === 'received' &&
      r.hold.place === place && r.at <= at && at < r.until);
    if (secret) return {line:memoryLine(secret)};
    return;
  }
  const q = person.promise, state = promiseState(q,at);
  const local = near && q?.place === place;
  if (greeting) {
    if (!near || reunion(person,place,at)) return;
    if (local && state === 'due') return {line:streetPromise(q,activity)};
    if (!(local && state === 'kept' && q.style === 'quiet')) {
      const news = pendingNewsReply(person,place,at);
      if (news) return {rumour:'report',news,line:`“${news.text}” 얘기 기억나세요? 그때 부탁하신 뒤로 아무한테도 안 옮겼어요.`};
    }
    if (local && state === 'kept') {
      if (q.style === 'quiet') return {line:'(눈이 마주치자 반갑게 손을 흔든다.)'};
      if (q.style === 'lead') return {line:'오늘도 제가 받을 차례죠?'};
      return {line:'오늘도 파이팅! 이젠 얼굴만 봐도 힘이 나네요.'};
    }
    if (nextPromise(person,'offer',place,at))
      return {action:'offer',line:`또 뵙네요! 내일부터 사흘 안에 ${place}에서 만나면 제가 “오늘도?” 할게요. “파이팅!” 하고 받아 주실래요? (“좋아요” / “다음에요”)`};
    return;
  }
  const reply = text.trim().replace(/[.!?~。！？]+$/u,'').trim().toLowerCase();
  if (/^(?:우리\s*)?약속(?:이?\s*뭐였지|\s*언제야)?$|^(?:our promise|remind me)$/u.test(reply))
    return {line:promiseHint(q,at) || '지금은 정해 둔 인사가 없어요.'};
  if (!local) return;
  if ((text === invite[0] || reply === 'shall we start our greeting tomorrow') && nextPromise(person,'invite',place,at))
    return {action:'invite',line:'먼저 물어봐 주셔서 기뻐요. 내일부터 사흘 안에 여기서 제가 “오늘도?” 하면 “파이팅!” 하고 받아 주세요.'};
  if (state === 'offered' && /^(좋아요|좋아|네|yes|sure)$/.test(reply))
    return {action:'agree',line:'좋아요! 내일부터 사흘 안에 여기서 마주치면 제가 먼저 인사할게요.'};
  if ((state === 'offered' && /^(다음에요|다음에|아니요|아뇨|no|maybe later)$/.test(reply)) ||
      (/^(약속\s*취소|cancel promise)$/.test(reply) && promiseHint(q,at)))
    return {action:'decline',line:'그럼 편하게 인사해요. 만나서 반가웠어요!'};
  const cheer = /^(파이팅|화이팅|fighting|let['’]?s go|you got this)$/.test(reply);
  if (state === 'due' && cheer)
    return {action:'answer',line:'파이팅! 기억하셨네요. 다음엔 먼저 “오늘도?” 해 보실래요? “손인사”라고 하시면 손만 흔들게요.'};
  if (state !== 'kept') return;
  if (/^(오늘도|ready)$/.test(reply))
    return q.style === 'lead' ? {line:'파이팅! 기다리고 있었어요.'} :
      {action:'lead',line:'파이팅! 먼저 해 주시니까 더 좋네요. 다음에도 제가 받을게요.'};
  if (/^(손\s*인사|wave)$/.test(reply))
    return q.style === 'quiet' ? {line:'(웃으며 손을 흔들어 준다.)'} :
      {action:'quiet',line:'그럼 길에선 손만 흔들게요. 다시 소리 내고 싶을 땐 “파이팅!” 해 주세요.'};
  if (cheer)
    return q.style === 'cheer' ? {line:'파이팅! 저도 덩달아 힘이 나요.'} :
      {action:'cheer',line:'파이팅! 다음엔 제가 먼저 응원할게요.'};
}

// A short spoken reply, never the player's chat history.
export function apologyLine(activity, familiar, rain) {
  if (familiar) return '난 괜찮아요. 우리 천천히 가요.';
  if (rain) return '괜찮아요. 빗길 조심하세요.';
  if (activity === 'commute_transit') return '괜찮아요! 저도 좀 급했어요.';
  return '괜찮아요. 물어봐 줘서 고마워요.';
}

export const apologyGreetings = [
  '아, 그때 괜찮냐고 물어보신 분!',
  '지난번에 사과해 줘서 고마웠어요.'
];
