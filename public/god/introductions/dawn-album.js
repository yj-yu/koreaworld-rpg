import { take, summit, trail, friends, rise } from './dawn-trail.js';

// Keepsake goals are optional. The wish belongs to anyone who reached
// sunrise, even if the companion's preferred detour did not fit.
export const goals = [
  ['이웃 이야기 4개와 사진 2장, 일출 전 20분 이상 여유',
    'Four neighbour stories, two photos and at least 20 minutes before sunrise'],
  ['조용한 선택 4번, 이야기 1개와 사진 1장, 전망대에서 차 한 잔 남기기',
    'Four quiet choices, one story, one photo and a spare cup after the wait'],
  ['사진 5장과 이야기 2개, 해 뜨기 전 30분 안에 도착',
    'Five photos and two stories, arriving within 30 minutes of sunrise'],
];

export function memento(s) {
  const a = summit(s);
  if (!a || a.ending !== 'sunrise') return false;
  if (s.friend === 0) return s.stories >= 4 && s.photos >= 2 && a.wait >= 20;
  if (s.friend === 1) return s.common >= 4 && s.stories >= 1 && s.photos >= 1 && s.tea > a.cups;
  return s.photos >= 5 && s.stories >= 2 && a.wait <= 30;
}

// Prefer outcomes that preserve warmth after waiting, then time spent
// together on favourite stops. Ties retain the earlier menu order.
export function albumGuide(state) {
  if (!state || !friends[state.friend] || state.step >= trail.length) return null;
  const memo = new Map();
  function best(s) {
    if (!s || s.minutes > rise) return null;
    if (s.step === trail.length) {
      if (!memento(s)) return null;
      const a = summit(s);
      return {
        reserve: s.warmth + 3 * s.tea - a.warming,
        common: s.common, cups: s.tea - a.cups, path: [],
      };
    }
    const key = [s.step, s.minutes, s.warmth, s.tea, s.stories, s.photos].join('/');
    if (memo.has(key)) return memo.get(key);
    let choice = null;
    for (let i = 0; i < 6; i++) {
      const p = best(take(s, i));
      if (!p) continue;
      if (!choice || p.reserve > choice.reserve ||
          (p.reserve === choice.reserve && (p.common > choice.common ||
          (p.common === choice.common && p.cups > choice.cups)))) {
        choice = { ...p, path: [i, ...p.path] };
      }
    }
    memo.set(key, choice);
    return choice;
  }
  return best(state);
}

export const captions = [
  ['오래된 가게의 새 달력', 'A new calendar for the old shop'],
  ['밤샘 뒤의 고요', 'Quiet after the night shift'],
  ['사진 다섯 장 사이의 아침', 'Morning between five prints'],
];

export const replies = [
  ['가게 문에 오늘 첫 손님 대신 같이 걸은 사람의 이름을 적어 둘게요.',
    'Today I’ll put the name of my walking companion on the door instead of the first customer’s.'],
  ['이만큼 조용한 시간은 오랜만이었어요. 남은 차는 제가 따를게요.',
    'I have not had a quiet stretch like that in ages. Let me pour the last cup.'],
  ['사진을 시간 순서로 펴 놓으니 마지막 한 장에서만 우리 그림자가 보여요.',
    'I laid out the prints in order. Only the last one shows our shadows.'],
];
