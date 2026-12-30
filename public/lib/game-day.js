// 게임 날짜 하나 (31차 비평): 시계를 밤에서 아침으로 넘겨도 날짜 열쇠가 모두 실제 서울 날짜라 같은 하루가 되풀이됐다
//   (일과, 요일, 주거비, '내일부터' 이야기, 연속 기록, 일기, 요약). 깃든 몸의 시계가 자정을 넘을 때마다 하루가 지나는 게임 날짜를 둔다.
//   - 몸마다 저장한다 (생활 저장 칸 life.v1의 gd, public/life/life.js). 저장에 없으면(예전 저장) 실제 날짜.
//   - 게임 날짜는 실제 달력보다 늦지 않다 (탭을 오래 닫았다 오면 실제 날짜로 따라간다).
//   - 함께하기(실제 시각을 쓰는 동안)와 게임 시계가 없는 곳은 실제 날짜 그대로.
//   날짜만 바뀌고 시각은 그대로인 순간(gameNow)을 주므로 'Date.now() + 9시간'으로 날짜를 읽던 자리는 gameNow()로 바꾸면 된다.
const KST = 9 * 36e5, DAY = 864e5;
// Many nearby sites ask for the same date. Cache only the real KST date,
// never the saved day or online mode: both can change during that date.
let lastDay, lastKey;
export function realKey(t = Date.now()) {
  const local = t + KST;
  const day = Number.isFinite(local) && Math.abs(local) <= 8.64e15 ? Math.floor(Math.trunc(local) / DAY) : NaN;
  if (day !== lastDay) {
    lastKey = new Date(local).toISOString().slice(0, 10);
    lastDay = day;
  }
  return lastKey;
}
/** 'YYYY-MM-DD'에 n일을 더한 날 */
export const addDays = (key, n) => new Date(Date.parse(key + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
const valid = k => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k) && !Number.isNaN(Date.parse(k + 'T00:00:00Z'));
let cur = null;
const live = () => globalThis.__game?.online?.hour != null; // 함께하기: 실제 시각
/** 저장된 게임 날짜를 쓸 수 있는 값으로: 형식이 맞고 실제 날짜보다 앞서지 않을 때만 (아니면 null = 실제 날짜) */
export const loadKey = (k, t = Date.now()) => valid(k) && k > realKey(t) ? k : null;
/** 오늘의 게임 날짜 'YYYY-MM-DD' */
export function gameDay(t = Date.now()) {
  if (live() || !cur) return realKey(t);
  const r = realKey(t);
  return cur > r ? cur : r;
}
/** 지금 시각 그대로, 날짜만 게임 날짜인 순간(ms). 날짜를 읽는 자리(요일, 공휴일, 월급날)가 Date.now() 대신 쓴다 */
export function gameNow(t = Date.now()) {
  const g = gameDay(t), r = realKey(t);
  return g === r ? t : t + Math.round((Date.parse(g) - Date.parse(r)) / DAY) * DAY;
}
/** 0(일) ~ 6(토) */
export const gameWeekday = (t = Date.now()) => new Date(Date.parse(gameDay(t) + 'T00:00:00Z')).getUTCDay();
const emit = () => { try { globalThis.dispatchEvent?.(new CustomEvent('koop:gameday', { detail: { day: gameDay() } })); } catch { /* node */ } };
/** 몸을 바꾸거나 저장을 읽을 때: 그 몸의 게임 날짜 (없으면 실제 날짜) */
export function setGameDay(k, quiet) {
  const v = loadKey(k);
  if (v === cur) return gameDay();
  cur = v; if (!quiet) emit();
  return gameDay();
}
/** 33차 비평: 몸을 바꾸면 새 몸의 저장 날짜(없으면 실제 날짜)로 돌아가 일요일을 두 번 살았다. 세상은 하나라 날짜는 뒤로 가지 않는다:
 *  바꾸기 전 날짜(prev)가 더 늦으면 그 날짜를 이어 쓴다 (life.js가 koop:gameday를 받아 새 몸 칸에 적는다) */
export function carryDay(prev) {
  const v = loadKey(prev);
  if (live() || !v || v <= gameDay()) return gameDay();
  cur = v; emit();
  return cur;
}
/** 깃든 몸의 시계가 자정을 넘었다: 하루를 더하고 새 날짜를 돌려준다 */
export function nextGameDay() {
  if (live()) return realKey();
  cur = addDays(gameDay(), 1); emit();
  return cur;
}
/** 저장할 값 (실제 날짜와 같으면 null: 예전 저장과 같은 모양) */
export const savedKey = () => cur && cur > realKey() ? cur : null;
const WD_KO = ['일', '월', '화', '수', '목', '금', '토'], WD_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MO_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** 짧은 날짜 글: '12월 26일 (토)' 또는 'Sat, Dec 26' */
export function dayLabel(key = gameDay(), en = !!globalThis.__i18n?.on) {
  const d = new Date(key + 'T00:00:00Z'), m = d.getUTCMonth(), day = d.getUTCDate(), w = d.getUTCDay();
  return en ? `${WD_EN[w]}, ${MO_EN[m]} ${day}` : `${m + 1}월 ${day}일 (${WD_KO[w]})`;
}
