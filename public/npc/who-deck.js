// 시작 화면의 시민 후보 (번들 밖). 전국 인구 표본에서 지역, 나이대로 고르게 뽑은 성인과 이름 있는 서울 시민을 12명씩 묶어 둔 카드 묶음이다.
// 묶음 하나(약 4 KB)만 받고, 얼굴은 화면에 보이는 사람만 한 장(약 3 KB)씩 받는다. 만드는 곳: scripts/build-who-deck.mjs
//   사람: { u 시민 id, nm 이름, a 나이, s 1 여자, o 직업, oe 직업(영어), p 동네, pe 동네(영어), f 가구원 수,
//          d 마음 모형 입력(psyche.js), c 인구 타일, k [평일, 쉬는 날] 일과 코드, h 집, w 일터 [위도, 경도],
//          b 이름 있는 시민의 낮 일과 [시작 h, 끝 h, 위도, 경도, 방향, 역, 활동] }
import { schedule, dayRows } from './population-clock.js';
import { isRestDay, isSchoolBreak, kstDate } from '../lib/kr-holidays.js';

const BASE = new URL('../who/', import.meta.url), PAST = 'seoulworld-rpg.past.v1', CONT = 'seoulworld-rpg.cont.v1', MOST = 12;
export const faceUrl = u => new URL('f/' + String(u).replace(/^census:/, '') + '.webp', BASE).href;

const json = f => fetch(new URL(f, BASE)).then(r => { if (!r.ok) throw Error('Citizen deck ' + r.status); return r.json(); });
let order, count;
// 다음 묶음. 한 번 본 묶음은 모두 볼 때까지 다시 나오지 않는다
export async function nextPack() {
  if (!order?.length) {
    count ||= (await json('list.json')).packs;
    order = Array.from({ length: count }, (_, i) => i);
    for (let i = count - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  }
  return json(order.pop() + '.json');
}

const kstDay = t => { const d = new Date(t + 324e5); return Math.round((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5); };
// 오늘 낮에 집 밖에 있는 시간. 하루 종일 집에 있는 날이면 집에서 쉬는 낮 시간
export function outings(p, t = Date.now()) {
  if (p.b) return p.b.map(([from, to, lat, lon, hd, stn, act]) => ({ from, to, lat, lon, hd, stn, act }));
  const rest = isRestDay(t), rows = dayRows(schedule(p.k[+rest], kstDay(t), rest, isSchoolBreak(t, false), kstDate(t).wd));
  const day = rows.map(([a, b, act, at, , indoors]) => ({ from: Math.max(a, 7.5), to: Math.min(b, 20.25), act, indoors, at: at === 'work' && p.w ? p.w : p.h })).filter(r => r.to - r.from >= .25);
  const out = day.filter(r => !r.indoors);
  return (out.length ? out : day).map(({ from, to, act, at }) => ({ from, to, act, lat: at[0], lon: at[1], hd: 0, stn: '' }));
}
// 그 사람의 하루 중 한 순간. index.html과 npc-spawn.js가 쓰는 시작 자리와 같은 모양
export function moment(p, t) {
  const all = outings(p, t), bi = Math.floor(Math.random() * all.length), r = all[bi];
  return { u: p.u, nm: p.nm, lat: r.lat, lon: r.lon, hd: r.hd, stn: r.stn || p.p, h: r.from + Math.random() * (r.to - r.from) * .98, d: 0, bi, act: r.act, cell: p.c, cont: 0, pl: '' };
}

// ===== 이전에 플레이한 인물 =====
// 깃든 사람마다 마지막 자리와 시각을 적어 두고, 그 사람의 욕구, 지갑, 관계는 god/body.js가 따로 간직한다.
//   { u, nm, a, s, o, oe, p, pe, f, 시민 묶음의 사람이면 deck 1, 아니면 img 작은 사진, cell 인구 타일, pl 떠난 곳, h 그때 시각, t 떠난 때, lat, lon }
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const fits = p => typeof p?.u === 'string' && p.nm && [p.lat, p.lon, p.h, p.t].every(Number.isFinite) && p.h >= 0 && p.h < 24;
export function past() {
  const saved = read(PAST), list = (Array.isArray(saved) ? saved : []).filter(fits), last = read(CONT);
  // 이어하기 칸은 5초마다 적힌다. 탭이 갑자기 닫힌 마지막 사람은 그 자리가 더 새롭다
  if (fits(last)) { const p = list.find(x => x.u === last.u); if (!p) list.push({ ...last }); else if (last.t > p.t) Object.assign(p, last); }
  return list.map(p => ({ ...p, deck: p.deck ? 1 : 0 })).sort((a, b) => b.t - a.t).slice(0, MOST);
}
export function remember(row) {
  const saved = read(PAST), list = Array.isArray(saved) ? saved.filter(fits) : [], old = list.find(p => p.u === row.u), next = { ...old, ...row };
  if (!fits(next)) return;
  try { localStorage.setItem(PAST, JSON.stringify([next, ...list.filter(p => p !== old).sort((a, b) => b.t - a.t)].slice(0, MOST))); } catch { /* 저장 공간이 가득 차도 놀이는 이어진다 */ }
}
export const resume = p => ({ u: p.u, nm: p.nm, lat: p.lat, lon: p.lon, hd: 0, stn: '', h: p.h, d: 0, bi: 0, cell: p.cell, cont: 1, pl: p.pl || '',
  ...(typeof p.nsCard === 'boolean' && { nsCard:p.nsCard }) });
