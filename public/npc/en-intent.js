// 영어로 쓴 말의 뜻 (31차 비평): 영어 화면이 기본인데 대화 칸에 'Do you have family nearby?'를 쓰면 뜻을 못 알아듣고
//   'you mean "Do you have fa"?'처럼 앞 14글자를 잘라 되물었다. 의도 표(templates.json ci.re, stories.json re)가 한국어뿐이라서다.
//   영어 문장을 같은 뜻의 한국어 질문(칩과 같은 문장)으로 바꿔 두 표가 한국어와 똑같이 고르게 한다. 고른 한국어는 화면에 보이지 않는다.
//   순서가 중요하다: 'What do you do for work?'는 '뭐 해요'보다 일, 'Where do you live?'는 '어디예요'보다 집, 'How is the weather?'는 안부보다 날씨.
const EN = [
  ['all', /\b(?:tell me about (?:your ?self|you|your life)|your (?:life )?story|introduce yourself)\b/i, '사는 얘기 좀 들려주세요'],
  ['day', /\b(?:how (?:was|is|has been) your day|your day (?:been|going)|what did you do today)\b/i, '오늘 하루 어떠셨어요?'],
  ['wx', /\b(?:weather|rain(?:ing|y)?|snow(?:ing|y)?|cold|hot|chilly|freezing|windy|umbrella|fine dust)\b/i, '날씨 어때요?'],
  ['job', /\b(?:work|job|occupation|career|profession|office|company|boss|salary|business|shop|store you run|do for a living|what do you do\b(?!\s+(?:on|at|for fun|in your free)))/i, '무슨 일 하세요?'],
  ['school', /\b(?:school|study|studying|student|class(?:es)?|exam|university|college)\b/i, '학교 다니세요?'],
  ['fam', /\b(?:famil(?:y|ies)|wife|husband|kids?|children|child|son|daughter|parents?|mom|mum|dad|mother|father|married|spouse|live (?:alone|with)|siblings?|brother|sister|grand(?:kids|children|son|daughter))\b/i, '가족이랑 같이 사세요?'],
  ['home', /\b(?:where (?:do|did) you live|where(?:'s| is) your (?:home|house|place)|live around here|your (?:home|house|apartment|flat)|neighbou?rhood|this area|move(?:d)? here|commute)\b/i, '어디 사세요?'],
  ['eat', /\b(?:hungry|eat(?:en|ing)?|ate|foods?|lunch|dinner|breakfast|meals?|restaurants?|cafes?|coffee|drinks?|snacks?|delicious|tasty)\b/i, '밥 먹었어요?'],
  ['mind', /\b(?:lonely|stress(?:ed)?|tired|sad|happy|depressed|worried|feel(?:ing)?|mood)\b/i, '요즘 기분 어때요?'],
  ['recent', /\b(?:anything new|what(?:'s| is) new|lately|recently|any news|these days)\b/i, '요즘 별일 없으세요?'],
  ['hobby', /\b(?:hobb(?:y|ies)|free time|weekends?|for fun|day off|exercise|movies?|music|songs?|games?|travel|drama|hiking)\b/i, '취미가 뭐예요?'],
  ['meet', /\b(?:meet up|hang out|together|let'?s go|want to (?:go|come)|grab a)\b/i, '같이 만날래요?'],
  ['who', /\b(?:your name|who are you|how old|your age)\b/i, '이름이 뭐예요?'],
  ['doing', /\b(?:what are you (?:doing|up to)|what(?:'re| are) you doing|busy)\b/i, '지금 뭐 해요?'],
  ['where', /\b(?:where are you|where are you going|where to)\b/i, '지금 어디예요?'],
  ['bye', /\b(?:bye|goodbye|good night|see you|later|take care)\b/i, '안녕히 계세요'],
  ['thx', /\b(?:thanks?|thank you|thx|appreciate)\b/i, '고마워요'],
  ['sorry', /\b(?:sorry|apologi[sz]e|my bad|excuse me)\b/i, '미안해요'],
  ['how', /\b(?:how are you|how(?:'s| is) it going|how have you been|are you (?:ok|okay|alright|well)|how do you do)\b/i, '잘 지내세요?'],
  ['hi', /^(?:hi|hello|hey|good (?:morning|afternoon|evening)|greetings|nice to meet you)\b/i, '안녕하세요'],
  ['love', /\b(?:i like you|love you|you(?:'re| are) (?:cool|pretty|nice|great|awesome|cute))\b/i, '좋아해요'],
  ['laugh', /\b(?:haha+|lol|lmao|funny)\b/i, 'ㅋㅋ'],
  ['yes', /^(?:yes|yeah|yep|sure|ok(?:ay)?|alright|of course)\b/i, '네'],
  ['no', /^(?:no|nope|nah|not really)\b/i, '아니요'],
];
const HAN = /[가-힣]/;
/** 영어 문장이면 같은 뜻의 한국어 질문, 아니면 null */
export function enAsk(text) {
  const u = String(text ?? '').trim();
  if (!u || HAN.test(u) || !/[A-Za-z]/.test(u)) return null;
  return EN.find(([, re]) => re.test(u))?.[2] ?? null;
}
/** 의도 이름 (시험용) */
export const enIntent = text => { const u = String(text ?? '').trim(); return !u || HAN.test(u) ? null : EN.find(([, re]) => re.test(u))?.[0] ?? null; };
/**
 * 되묻기에 넣을 플레이어 말: 길면 낱말 경계에서 자르고 '...'를 붙인다. 낱말 경계가 없으면(긴 한 덩어리) ''를 돌려
 *   되묻지 않는 대답을 고르게 한다 (31차: 'Do you have fa' 같은 잘린 낱말을 되풀이하지 않는다)
 */
export function qEcho(text, max = 24) {
  const u = String(text ?? '').replace(/["'<>]/g, '').replace(/\s+/g, ' ').trim().replace(/[?？!.]+$/, '');
  if (u.length <= max) return u;
  const cut = u.slice(0, max + 1), sp = cut.lastIndexOf(' ');
  return sp >= 6 ? cut.slice(0, sp).replace(/[,;:]+$/, '') + '...' : '';
}
