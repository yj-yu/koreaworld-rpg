// One letter for the current body. No roster, clock listener or pending work between visits.
import { addDays } from '../lib/game-day.js';

export const needs = { hun:'포만감', ene:'에너지', fun:'재미', soc:'교감', hyg:'청결' };
export const skills = { cook:'요리', fit:'체력', charm:'매력', know:'지식', sing:'노래' };

// An invitation to do something in the world. It never starts or pays for an activity.
export const activities = {
  cook:'부엌에서 요리하기', family:'집에서 요리하고 식구와 식사하기',
  snack:'냉장고에서 간식 꺼내기', water:'냉장고에서 물 마시기',
  nap:'침대에서 눈 붙이기', shower:'샤워나 목욕하기', read:'책 읽기',
  talk:'시민에게 말 걸기', flash:'사진 찍기', fit:'운동하기', song:'한 곡 끝까지 부르기',
};

// The first entry recalls the intervention. Later entries are about the
// person's own experience, shared across stories with the same activity.
const practice = {
  cook:['이번엔 간을 보자마자 뭐가 모자란지 알았다.', '밥이 익는 동안 그릇부터 꺼내 둔다. 이제 손이 먼저 안다.'],
  family:['내 수저를 놓고 옆자리 수저도 한 벌 더 놓았다.', '이제는 밥 먹을 때가 되면 빈자리부터 살핀다. 누가 또 같이 먹으려나.'],
  snack:['간식을 한입 베어 물고 괜히 웃음이 났다. 작은 낙이 생겼다.', '냉장고 문을 열면 좋아하는 간식이 있는 칸에 먼저 눈이 간다.'],
  water:['한 모금 더 마셨다. 목이 말랐다는 걸 이제야 알았다.', '물 한 잔 마시는 동안은 하던 일을 잠깐 내려놓게 된다.'],
  nap:['잠깐 눈을 감으니 머릿속을 맴돌던 일들이 멀어졌다.', '이제 피곤하면 억지로 버티지 않고 잠깐 눕는다.'],
  shower:['물소리에 귀를 기울였다. 이렇게 조용한 시간이 있었네.', '물을 잠그고 나면 늘 같은 생각이 든다. 자, 이제 좀 살겠다.'],
  read:['책장을 한 장 더 넘겼다. 아까 읽은 대목이 자꾸 생각났다.', '이쯤 되면 글자 사이에 앉아 쉬는 기분이 든다.'],
  talk:['오늘은 첫마디를 속으로 몇 번씩 연습하지 않아도 됐다.', '입에 붙은 인사 한마디 덕에 이 동네가 조금 더 편해졌다.'],
  flash:['사진을 찍는 사이에 늘 보던 풍경에서 처음 보는 게 눈에 띄었다.', '그냥 지나쳤을 풍경 앞에서도 문득 멈춰 서서 구도를 잡아 본다.'],
  fit:['숨이 가빠지면 속도를 조금 늦춰도 괜찮다는 걸 알았다.', '어느새 나한테 맞는 박자가 생겼다. 몸을 움직이는 게 기다려진다.'],
  song:['한 곡을 마치고도 마음속으로는 한 소절 더 불렀다.', '목소리가 조금 갈라져도 이제는 웃고 다음 소절로 넘어간다.'],
};

export function reflection({ answer, count }) {
  return count === 1 ? answer.memory : practice[answer.activity][count - 2];
}

function preferred(n, need, hasFamily) {
  if (need === 'soc') {
    // The household seeded for this body can be empty even in a multi-person home.
    if (n.family_type && !/혼자|1인/.test(n.family_type) && (!hasFamily || hasFamily())) return 'family';
    if (n.rel?.some(r => r[1] === 'f')) return 'friend';
  }
  if (need === 'fun') {
    const hobbies = String(n.hobbies_and_interests || '');
    if (/독서|도서|책 읽기/.test(hobbies)) return 'library';
    if (/노래|음악/.test(hobbies)) return 'duet';
  }
}

function valid(entry) {
  return entry?.wish && Object.hasOwn(needs, entry.need) && Array.isArray(entry.answers) && entry.answers.length === 2 &&
    entry.answers.every(a => a?.power && a.reply && a.tomorrow && a.memory && a.mood &&
      Object.hasOwn(activities, a.activity) &&
      Object.hasOwn(skills, a.skill) && a.extra !== entry.need && Object.hasOwn(needs, a.extra));
}

// Reopening the diary can reuse a complete catalog. Never keep a partial
// deploy around for a retry. Each need can exclude yesterday's story even
// when the person lives alone and has no friends in this neighbourhood.
export function reusableCatalog(data) {
  const counts = {};
  for (const [id, entry] of Object.entries(data ?? {})) {
    if (!valid(entry)) return false;
    if (id !== 'family' && id !== 'friend') counts[entry.need] = (counts[entry.need] || 0) + 1;
  }
  return Object.keys(needs).every(k => counts[k] >= 2);
}

function isDay(date) {
  return typeof date === 'string' && /^\d{4}-\d\d-\d\d$/.test(date) &&
    Number.isFinite(Date.parse(date)) && new Date(date).toISOString().startsWith(date);
}

function receiptDay(state) {
  const r = state.miracle;
  return Array.isArray(r) && isDay(r[0]) ? r[0] : '';
}

function newerReceipt(state) {
  return Array.isArray(state.miracle) && state.miracle.length > 4;
}

// A saved code never becomes a URL, selector or arbitrary operation. Only the
// original activity of a published answer can lead back into play.
function answerFor(data, row, day) {
  if (!Array.isArray(row) || !isDay(row[0]) || row[0] > day || typeof row[1] !== 'string' ||
      !Object.hasOwn(data, row[1]) || (row[2] !== 0 && row[2] !== 1)) return;
  const entry = data[row[1]];
  if (valid(entry) && entry.answers[row[2]].activity === row[3]) return entry.answers[row[2]];
}

export function followUp(data, state, day) {
  const r = state.miracle, last = state.afterWish;
  const idea = r?.length === 4 && answerFor(data, r, day);
  const lived = last?.length === 8 && answerFor(data, last, day);
  let memory;
  if (lived && isDay(last[4]) && last[4] >= last[0] && last[4] <= day &&
      typeof last[5] === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(last[5]) &&
      ['', 'rain', 'snow'].includes(last[6]) && [1,2,3].includes(last[7])) {
    memory = { answer:lived, date:last[4], time:last[5], sky:last[6], count:last[7] };
  }
  const done = !!memory && idea === lived && r?.[0] === last[0];
  return { pending:!done && idea || undefined, memory, done };
}

// Only the latest answer is saved, by stable story ID, never by its array position in the catalog.
// Online play can move the calendar back. Do not overwrite an offline answer from a later day.
export function letter(data, n, state, day, hasFamily) {
  if (newerReceipt(state)) return { newer:true };
  const [when, last, pick] = Array.isArray(state.miracle) ? state.miracle : [];
  const reply = typeof last === 'string' && Object.hasOwn(data, last) && valid(data[last]) &&
    (pick === 0 || pick === 1) && data[last].answers[pick];
  if (reply && when === day) return { day, reply };
  if (receiptDay(state) >= day) return { later:when };
  let yesterday = '';
  if (reply && when === addDays(day, -1)) {
    const { done, memory } = followUp(data, state, day);
    yesterday = done ? reflection(memory) : reply.tomorrow;
  }

  // Lowest need first. Rotate ties and story variants deterministically across people and days.
  let seed = Date.parse(day) / 864e5;
  for (const c of n.uuid) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
  const keys = Object.keys(needs);
  const low = Math.min(...keys.map(k => state.n[k]));
  const tied = keys.filter(k => state.n[k] === low);
  const need = tied[seed % tied.length], first = preferred(n, need, hasFamily);
  const pool = Object.keys(data).filter(id => data[id].need === need && (!yesterday || id !== last) &&
    (id === first || id !== 'family' && id !== 'friend'));
  const id = pool.includes(first) ? first : pool[seed % pool.length];
  const entry = data[id];
  if (!valid(entry)) throw Error('Invalid prayer data');
  return { day, id, entry, yesterday };
}

// The receipt, diary and effects are one body save. Never impersonate a shop, contact or job action.
export function grant(life, offer, choice, day) {
  const state = life.state, entry = offer.entry, answer = entry?.answers[choice];
  if (!answer || (choice !== 0 && choice !== 1) || offer.day !== day || newerReceipt(state) || receiptDay(state) >= day) return;
  const before = { ...state.n };
  // The activity code lets life.js recognize the action after a reload without loading the letters.
  state.miracle = [day, offer.id, choice, answer.activity];
  const saved = life.apply([answer.power, { [entry.need]:100, [answer.extra]:20 }, answer.mood, answer.skill, 8], answer.reply);
  const changes = [entry.need, answer.extra].map(k => [k, Math.round(before[k]), Math.round(state.n[k])]);
  return { reply:answer, changes, saved };
}
