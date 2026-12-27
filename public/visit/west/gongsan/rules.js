// Gongsanseong in Gongju: when the guard of the Baekje fortress is changed, and roasting chestnuts in the winter. Pure. Test: tests/visit-west-gongsan.mjs
//   웅진성 수문병 근무교대식 before the west gate Geumseoru: Saturdays, Sundays and holidays from the end of April to the beginning of November, not from June to
//   August and not in the rain, at 11, 13 and 15, an hour each with time for photographs (wikitree.co.kr 1045946, season 2025: from 26 April). The order of
//   the ceremony, forming up 5 minutes, moving into place 5, the show with flags 15 (page of the city's event, season 2024, xn--ok0b236bp0a.com/place/2361).
//   Gongju is the largest chestnut grower of the country; the winter festival with its 2 m braziers is from 20 to 24 January 2027 (visitkorea.or.kr 2531702).
//   Estimates: eight guards and their steps, the cart below the gate in the winter months and its hours, 5,000 won a bag (the price the game asks elsewhere,
//   public/journey/haggle-core.js), and how fast a chestnut roasts.
import { nthWeekday } from '../kit/calendar.js';

export const STARTS = [11, 13, 15], LENGTH = 60, GUARDS = 8, PRICE = 5000;
/** day: { year, month, day }, rest: Saturday, Sunday or holiday */
export function ceremonyDay({ year, month, day }, rest) {
  const n = month * 100 + day; return rest && n >= 400 + nthWeekday(year, 4, 6, -1) && n <= 1100 + nthWeekday(year, 11, 0, 1) && !(month >= 6 && month <= 8);
}
/** what goes on at hour h of a ceremony day: { part, t minutes into it }. parts: form, move, show, photo, or null */
export function program(h, wet = false) {
  const start = STARTS.find(s => h >= s && h < s + LENGTH / 60); if (start == null || wet) return { part: null, t: 0 }; const t = (h - start) * 60;
  return t < 5 ? { part: 'form', t } : t < 10 ? { part: 'move', t: t - 5 } : t < 25 ? { part: 'show', t: t - 10 } : { part: 'photo', t: t - 25 };
}
/** place of guard i before the gate, metres: x to the right as one looks out of the gate, z outward. seconds s into the part; 0, 1 keep the gate */
export function stand(part, s, i) {
  if (i < 2) return { x: i ? 3.4 : -3.4, z: 4.2, yaw: 0 }; const k = i - 2, side = k % 2 ? 1 : -1, row = k >> 1, ease = t => Math.max(0, Math.min(1, t));
  if (part === 'form') { const t = ease((s - 4) / 14); return { x: side * 1.1, z: row * 1.7 - 3.4 + 12.4 * t, yaw: 0, go: t > 0 && t < 1 }; }
  const file = { x: side * 1.1, z: 9 + row * 1.7 };
  if (part === 'move') { const t = ease((s - row * 4) / 30); return { x: file.x + side * 2.1 * t, z: file.z + (1.5 - row * .4) * t, yaw: t < 1 ? 0 : Math.PI * (side > 0 ? 1.5 : .5), go: t > 0 && t < 1 }; }
  const post = { x: side * 3.2, z: file.z + 1.5 - row * .4 };
  if (part !== 'show') return { ...post, yaw: 0 };
  // the two lines pass through each other and back, one row after the other, ten seconds each way, 37 times
  const own = s - row * 2.5, beat = own < 0 || own >= 888 ? 23 : own % 24, t = beat < 10 ? beat / 10 : beat < 12 ? 1 : beat < 22 ? 1 - (beat - 12) / 10 : 0, there = beat < 12 ? -side : side; return { x: post.x * (1 - 2 * t), z: post.z + .35 * side, yaw: Math.atan2(there, 0), go: beat < 10 || beat >= 12 && beat < 22 };
}

// ---- the cart: November to February
export const cartOpen = (month, h) => (month >= 11 || month <= 2) && h >= 10 && h < 18;
export const CUTS = 3, FULL = 16, MANY = 9;
/** A pan of chestnuts over charcoal. The side that lies down takes the heat; shake() turns some of them. Those without a cut in the shell burst */
export function createPan(lot = Math.random) {
  const nuts = Array.from({ length: MANY }, () => ({ heat: [0, 0], side: 0, cut: false, burst: false }));
  return {
    nuts, get seconds() { return Math.max(...nuts.map(n => n.heat[0] + n.heat[1])); },
    cut() { const n = nuts.filter(q => !q.cut).slice(0, MANY / CUTS); for (const q of n) q.cut = true; return nuts.every(q => q.cut); },
    shake() { for (const n of nuts) if (lot() < .8) n.side ^= 1; },
    /** true when one bursts */
    step(dt) { let bang = false; for (const n of nuts) { if (n.burst) continue; n.heat[n.side] += dt; if (!n.cut && n.heat[0] + n.heat[1] > 6) n.burst = bang = true; } return bang; },
    /** how many came out golden, burnt or raw */
    count() { let good = 0, burnt = 0, raw = 0; for (const n of nuts) { const [a, b] = n.heat; if (n.burst) continue; if (a > 12.5 || b > 12.5) burnt++; else if (a < 4 || b < 4) raw++; else good++; } return { good, burnt, raw, burst: nuts.filter(n => n.burst).length }; },
  };
}
