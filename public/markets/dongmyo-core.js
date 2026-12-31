// The flea market at Dongmyo and the Seoul Folk Flea Market as rules without a page: hours, what lies in a heap, prices, asking for less.
// Hours: Dongmyo has shops and a few stalls on weekdays, mostly after lunch, and the whole wall full of clothes at weekends
//   (mediahub.seoul.go.kr 2018145, 2007137, 2000811). Its street is for people only from 12 to 18 at weekends and holidays (paint on the road, 2026-07).
//   Folk Flea Market: 10 to 19, food to 21, closed on Tuesdays (sign at its gate 2026-07, mediahub 2013622).
// Prices: clothes at 1,000, 2,000, 3,000 and 5,000 won, toast at 1,000 won (same articles). Antiques, and the odds of what one finds, are estimates (추정).
const { floor, max } = Math;
export const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ h >>> 13) >>> 0; };

// Holidays with a fixed date; those of the moon calendar are left out (추정)
const FIXED = new Set(['1-1', '3-1', '5-5', '6-6', '8-15', '10-3', '10-9', '12-25']);
/** the day of a Date that carries Korean time in its UTC fields (kit.js kst) */
export const dayOf = d => ({ wd: d.getUTCDay(), rest: d.getUTCDay() % 6 === 0 || FIXED.has(`${d.getUTCMonth() + 1}-${d.getUTCDate()}`), n: floor(d.getTime() / 864e5) });
/** 'shut': tarpaulins, 'few': shops and a few stalls, 'full': heaps of clothes along the wall */
export const streetState = (h, day) => day.rest ? (h >= 10 && h < 18 ? 'full' : 'shut') : h >= 12 && h < 18 ? 'few' : 'shut';
export const walkOnly = (h, day) => day.rest && h >= 12 && h < 18;
export const folkOpen = (h, day) => day.wd !== 2 && h >= 10 && h < 19;
export const foodOpen = (h, day) => day.wd !== 2 && h >= 10 && h < 21;

const COLOURS = [['검정', '#1b1c20'], ['흰색', '#e9e8e2'], ['회색', '#8a8d92'], ['빨강', '#a8362b'], ['남색', '#22304a'], ['연청', '#6f93b8'], ['카멜', '#b08a5b'], ['초록', '#3f6b4c'], ['노랑', '#d6ae3a'], ['자주', '#6b2f45'], ['주황', '#c7652c']];
// name, usual price, chance out of 100, and what it is in the wardrobe (people/wardrobe.js): m and f are the pieces for the two bodies
export const CLOTHES = [
  ['체크 셔츠', 2000, 16, { slot: 'top', m: 'm-adventurer', f: 'f-adventurer' }], ['니트', 2000, 16, { slot: 'top', m: 'm-casual2', f: 'f-casual' }],
  ['청바지', 2000, 16, { slot: 'legs', m: 'm-casual2', f: 'f-casual' }], ['양복 바지', 2000, 10, { slot: 'legs', m: 'm-suit', f: 'f-suit' }],
  ['블레이저', 3000, 10, { slot: 'top', m: 'm-suit', f: 'f-suit' }], ['운동화', 5000, 9, { slot: 'feet', m: 'm-casual2', f: 'f-casual' }],
  ['비니', 1000, 8, { acc: ['hat', 'beanie'] }], ['버킷햇', 1000, 6, { acc: ['hat', 'bucket'] }], ['머플러', 1000, 6, { acc: ['scarf', 'wrap'] }], ['가죽 워커', 5000, 3, { slot: 'feet', m: 'm-adventurer', f: 'f-punk' }],
];
/** the n-th thing pulled out of a heap */
export function rummage(seed, n) {
  const r = hash(`heap|${seed}|${n}`), all = CLOTHES.reduce((s, c) => s + c[2], 0); let k = r % all, c = CLOTHES[0];
  for (const q of CLOTHES) { if (k < q[2]) { c = q; break; } k -= q[2]; }
  const [colour, hex] = COLOURS[(r >>> 9) % COLOURS.length];
  return { key: c[0] + colour, name: c[0], colour, hex, won: c[1], wear: c[3], pick: (r >>> 14) % 12 === 0 };
}
/** asking for less, once per thing. Answers the new price; now and then the same one */
export function haggle(won, seed) {
  const r = hash('deal|' + seed) % 100; if (r < 28 || won <= 1000) return won;
  return won >= 10000 ? floor(won * (r < 80 ? .9 : .8) / 1000) * 1000 : max(1000, won - (r < 85 ? 1000 : 2000));
}
/** the avatar's profile with a piece put on */
export function dressed(profile, q) {
  const p = structuredClone(profile), w = q.wear; p.colors ||= {}; p.acc ||= {};
  if (w.acc) p.acc[w.acc[0]] = [w.acc[1], q.hex];
  else { p[w.slot] = `${p.body === 'f' ? w.f : w.m}-${w.slot}`; p.colors[{ top: 'top', legs: 'bottom', feet: 'shoes' }[w.slot]] = q.hex; if (w.slot === 'top') p.trim = null; }
  return p;
}
// Old things of the Folk Flea Market, by part of the hall. Prices are estimates.
export const CURIOS = {
  orange: [['구제 가죽 재킷 단추', 2000], ['청바지', 5000]], yellow: [['양은 도시락', 7000], ['트랜지스터 라디오', 25000], ['나무 떡살', 10000]], green: [['놋쇠 종', 12000], ['백자 접시', 20000], ['놋수저 한 벌', 15000]],
  blue: [['색동 주머니', 8000], ['옛날 부채', 6000]], navy: [['태엽 회중시계', 40000], ['다이얼 전화기', 35000]], purple: [['중고 가요 LP', 5000], ['필름 카메라', 45000], ['카세트테이프', 2000]],
};
export const curioOf = (zone, day) => { const [name, won] = CURIOS[zone][hash(zone + day) % CURIOS[zone].length]; return { key: name, name, won }; };
