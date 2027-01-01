// 조회할 수 있는 우편(등기, 익일특급, 등기소포)의 기록: { 시민 id: [[종류 id, 배달되는 날, 배달 알림을 봤으면 1]] }
//   한 사람이 MAX건까지, 배달되고 KEEP일이 지나면 지운다. 보통우편과 일반소포는 실제로도 조회할 수 없어 적지 않는다
import { POST } from './post-rates.js';
import { addDays, gameDay } from './game-day.js';
export const MAIL_KEY = 'seoulworld-rpg.mail.v1', MAX = 6, KEEP = 14;
export const DELIVER_H = 14; // 집배원이 다녀가는 시각(추정)
const fine = r => Array.isArray(r) && r.length === 3 && POST.some(p => p.track && p.id === r[0]) && /^\d{4}-\d\d-\d\d$/.test(r[1]) && (r[2] === 0 || r[2] === 1);
function read() {
  try {
    const o = JSON.parse(localStorage.getItem(MAIL_KEY));
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  } catch { return {}; }
}
/** 이 사람(id)이 부친 우편, 새것부터 */
export const mailOf = (id, today = gameDay()) => { const a = read()[id]; return Array.isArray(a) ? a.filter(r => fine(r) && today <= addDays(r[1], KEEP)).slice(0, MAX) : []; };
function write(id, list, today) {
  const o = read(), out = {};
  for (const k of Object.keys(o)) if (k !== id) { const a = mailOf(k, today); if (a.length) out[k] = a; }
  if (list.length) out[id] = list;
  try { localStorage.setItem(MAIL_KEY, JSON.stringify(out)); return true; } catch { return false; }
}
export const logMail = (id, kind, due, today = gameDay()) => write(id, [[kind, due, 0], ...mailOf(id, today)].slice(0, MAX), today);
export const delivered = ([, due], today = gameDay(), h = 12) => today > due || today === due && h >= DELIVER_H;
/** 배달됐는데 아직 알리지 않은 우편을 돌려주고 알린 것으로 적는다 */
export function newlyDelivered(id, h, today = gameDay()) {
  const all = mailOf(id, today), hit = all.filter(r => !r[2] && delivered(r, today, h));
  if (!hit.length) return [];
  return write(id, all.map(r => hit.includes(r) ? [r[0], r[1], 1] : r), today) ? hit : [];
}
