// 사람마다 맞은 예방접종 기록과 다음에 맞을 수 있는 날. 대상, 값, 간격은 vaccine-rules.js.
//   저장: { 사람: { 접종: [맞은 횟수, 첫 날, 마지막 날] } }. 깃들기 전에 맞은 접종은 모르므로 안 맞은 것으로 봄(단순화)
import { VAX, courseOf, seasonStart, vaccineWon } from './vaccine-rules.js';
import { addDays, gameDay } from './game-day.js';
export const VAX_KEY = 'seoulworld-rpg.vaccines.v1';
const table = o => o && typeof o === 'object' && !Array.isArray(o), DAY = /^\d{4}-\d{2}-\d{2}$/;
const read = () => { try { const o = JSON.parse(localStorage.getItem(VAX_KEY)); return table(o) ? o : {}; } catch { return {}; } };
const idOf = name => Object.keys(VAX).find(k => VAX[k] === name);
const logOf = (all, who, id) => { const r = table(all[who]) && all[who][id]; return Array.isArray(r) && r[0] > 0 && DAY.test(r[1]) && DAY.test(r[2]) ? r : null; };
const laterYear = (day, n) => {
  const year = +day.slice(0, 4) + n;
  // Preserve the first eligible day when February 29 does not exist.
  if (day.endsWith('-02-29') && new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 2) return `${year}-03-01`;
  return `${year}${day.slice(4)}`;
};
/** 다음에 맞을 수 있는 첫날. 다 맞았으면 Infinity, 바로 맞을 수 있으면 '' */
export function nextDay(id, log, age, today) {
  if (!log) return '';
  const [n, first, last] = log;
  if (id === 'flu' || id === 'covid') { const s = seasonStart(id, today); return s && last >= s ? laterYear(s, 1) : ''; }
  if (id === 'child') return `${+last.slice(0, 4) + 1}-01-01`;
  if (id === 'tdap') return laterYear(last, 10);
  const { doses, gaps } = courseOf(id, age - (+today.slice(0, 4) - +first.slice(0, 4)));
  return n >= doses ? Infinity : addDays(last, gaps[n - 1]);
}
/** 메뉴에 보일 줄인가: 대상이고 지금 맞을 때인 접종만. 예방접종이 아니면 늘 true. who: { id, age, female, aid } */
export function vaccineShown(name, who, today = gameDay()) {
  const id = idOf(name);
  if (!id) return true;
  const next = nextDay(id, logOf(read(), who.id, id), who.age, today);
  return vaccineWon(id, today, who) != null && next !== Infinity && next <= today;
}
/** 예방접종 메뉴면 내는 돈(원), 아니면 null */
export const vaccinePrice = (name, who, today = gameDay()) => { const id = idOf(name); return id ? vaccineWon(id, today, who) : null; };
/** 접종을 결제했으면 적고 { next: 다음에 맞을 수 있는 날, 다 맞았으면 null }을 돌려준다. 예방접종이 아니거나 못 적었으면 null */
export function vaccinePaid(name, who, today = gameDay()) {
  const id = idOf(name);
  if (!id) return null;
  const all = read(), old = logOf(all, who.id, id), log = old ? [old[0] + 1, old[1], today] : [1, today, today];
  all[who.id] = { ...(table(all[who.id]) ? all[who.id] : {}), [id]: log };
  try { localStorage.setItem(VAX_KEY, JSON.stringify(all)); } catch { return null; }
  const next = nextDay(id, log, who.age, today);
  return { next: next === Infinity ? null : next };
}
