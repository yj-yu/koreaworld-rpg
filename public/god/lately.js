// 자리를 비운 사이 (순수 계산, tests/story.mjs): 다시 온 사람에게 보여 줄 짧은 소식 한 줄씩을 고른다.
//   그 사람의 일과(plan, 모형), 오늘 마음 상태(psyche 모형 추정), 플레이어가 남긴 기록에서 정해지고 같은 날에는 늘 같다.
import { earns } from '../lib/kr-occupation.js';
import { daysSincePay } from '../lib/kr-holidays.js';
const hs = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
export const AWAY_H = 3; // 이만큼(시간) 자리를 비웠으면 그사이 소식을 보여 준다

export const T = {
  night: '🌅 어젯밤 {n} 씨', since: '☕ 그사이 {n} 씨', me: '🌅 다시 오셨네요',
  walk: '저녁에 {l} 쪽을 걷고 들어갔대요.', met: '저녁에 {f}를 만나고 들어갔대요.', chat: '저녁에 이웃과 한참 이야기하고 들어갔대요.', cafe: '저녁에 카페에서 쉬다 들어갔대요.', shop: '장을 봐서 들어갔대요.', late: '{t}까지 일하고 들어갔대요.', home: '일찍 들어가 집에서 쉬었대요.',
  pay: '월급이 들어와서 밀린 돈부터 냈대요.',
  nWork: '그동안 일을 하고 있었어요.', nEat: '그동안 밥을 먹고 왔어요.', nCafe: '그동안 카페에서 쉬다 왔어요.', nWalk: '그동안 {l} 쪽을 걷다 왔어요.', nChat: '그동안 이웃과 이야기를 나눴어요.', nShop: '그동안 장을 보고 왔어요.', nHome: '그동안 집에서 쉬고 있었어요.',
  rp: '{v} 씨를 도운 뒤로 {n} 씨도 기분이 나아졌대요.', well: '전에 도운 {n} 씨는 요즘 잘 지내요.', bad: '전에 도운 {n} 씨가 다시 힘들어해요 ({y}).',
  place: '지난번에는 {p}에서 멈췄어요.',
};
// 잠들기 전 마음 (psyche sit)
export const BED = {
  lonely: '혼자 있는 밤이 길었대요.', st_work: '누워서도 일 생각이 났대요.', st_money: '자기 전에 통장을 한 번 더 봤대요.', st_family: '가족 생각에 늦게 잠들었대요.', st_health: '몸이 무거워서 일찍 누웠대요.', st_study: '책을 펴 놓고 잠들었대요.',
  busy: '씻자마자 바로 잠들었대요.', low: '불을 끄고도 한참 뒤척였대요.', good: '웃으면서 잠들었대요.', fine: '푹 잤대요.', relief: '오랜만에 푹 잤대요.', ok: '별일 없이 잘 잤대요.',
};
// 도운 사람이 보내는 고마운 마음 (글, 보낸 돈)
export const THANKS = [
  ['{n} 씨가 지난번에 고마웠다며 커피값 4,500원을 보냈어요.', 4500],
  ['{n} 씨가 문자를 남겼어요. "그날 덕분에 푹 잤어요."', 0],
  ['{n} 씨가 귤이라도 사 먹으라며 3,000원을 보냈어요.', 3000],
  ['{n} 씨가 문자를 남겼어요. "다음엔 제가 커피 살게요."', 0],
];
const hm = h => `${Math.floor(h)}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`;
const WALK = /park_leisure|exercise_run|dog_walk|night_fountain|hike/;
/** 어젯밤 한 줄: [글 열쇠, 채울 값, 잠들기 전 마음] */
export function night(n, { sit = 'ok', f = '', now = Date.now() } = {}) {
  const r = (n.plan || []).filter(r => r[1] > 17 && r[2] !== 'home_rest' && r[2] !== 'commute_transit').at(-1), l = n.anchors?.leisure?.label || '', a = r?.[2] || '';
  const k = earns(n) && daysSincePay(now) <= 1 ? 'pay' : a === 'work_focus' && r[1] >= 19 ? 'late' : WALK.test(a) && l ? 'walk' : a === 'social_chat' ? (f ? 'met' : 'chat') : a === 'cafe_break' ? 'cafe' : a === 'errand_shop' ? 'shop' : 'home';
  return { k, v: { l, f, t: r ? hm(r[1]) : '' }, bed: BED[sit] ? sit : 'ok' };
}
/** 몇 시간 만에 왔을 때: 지금 시각 바로 앞의 일과 */
export function since(n, h) {
  const r = (n.plan || []).filter(r => r[0] <= h && r[2] !== 'commute_transit').at(-1), a = r?.[2] || '', l = n.anchors?.leisure?.label || '';
  return { k: a === 'work_focus' ? 'nWork' : /^(lunch|dinner|breakfast)_local$/.test(a) ? 'nEat' : a === 'cafe_break' ? 'nCafe' : WALK.test(a) && l ? 'nWalk' : a === 'social_chat' ? 'nChat' : a === 'errand_shop' ? 'nShop' : 'nHome', v: { l } };
}
/** 도운 사람 소식 하나. us: 어제까지 도운 uuid(최근 순), sit(u), rp: 마음이 번진 기록, told(u): 이미 고맙다고 한 사람. 고마움은 도운 일 하나에 한 번만 */
export function helped(us, { day, sit, need, rp = {}, told = () => false }) {
  if (!us.length) return null;
  const last = us.slice(0, 3), t = last.find(u => !told(u)), h = hs((t || us[0]) + day);
  if (t && h % 3 < 2) return { k: 'thanks', u: t, g: THANKS[(h >>> 3) % THANKS.length] };
  const bad = last.find(u => need.has(sit(u))); if (bad) return { k: 'bad', u: bad };
  const r = Object.entries(rp).filter(([u, v]) => us.includes(v?.[1]) && v[0] < day && v[6]).at(-1);
  return r ? { k: 'rp', u: r[1][1], n: r[1][6] } : { k: 'well', u: us[0] };
}
