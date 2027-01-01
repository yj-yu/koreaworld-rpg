// Gangneung Danoje on the Namdaecheon: its days by the lunar calendar, the mask play without words, the swing, the wrestling. Pure.
//   Eight days from the 1st to the 8th of the fifth lunar month, 10:00 to 21:00, free, Namdaecheon Dano ground (korean.visitkorea.or.kr 531391;
//   khan.co.kr 202605261045001: 15 to 22 June 2026, Dano itself on the 19th). Dano of the years after that: lunar calendar of the browser (ICU).
//   Gwanno mask play 18:00 and 20:00 at Arimadang on Dano of 2026 (programme of the committee, danojefestival.or.kr); taken for all days here.
//   It has five acts and no words: Jangjamari in sacks hung with sea grass open the ground, the nobleman and the young lady fall in love, the two
//   Sisittakttagi come between them, she feigns death to show that she is true, all make peace and dance (Encyclopedia of Korean Culture E0001076;
//   danojefestival.or.kr/eng/info/yeonhee.html). Swing, wrestling, hair washing in sweet flag water and surichwi rice cake belong to the feast.
//   Estimates: where on the ground each thing stands, hours of swing and wrestling, sizes of the swing, how the masks move, one hour told in 150 s.
import { dateOf } from '../when.js';

export const LAT = 37.74854, LON = 128.89612, DANO = { 2026: '0619', 2027: '0609', 2028: '0528', 2029: '0616', 2030: '0605', 2031: '0624' };
const of = y => { const md = DANO[y]; return md ? Date.UTC(y, +md.slice(0, 2) - 1, +md.slice(2)) / 864e5 : null; };
export const inSeason = d => { const n = of(d.y); return n !== null && d.n >= n - 4 && d.n <= n + 3; };
export const isOpen = d => inSeason(d) && d.h >= 10 && d.h < 21;
export function nextDano(d) { for (let y = d.y; y < 2032; y++) { const n = of(y); if (n !== null && d.n <= n + 3) return dateOf(n); } return null; }
export const PLAYS = [18, 20].map(h => ({ id: 'mask' + h, from: h, to: h + 1, on: inSeason }));

export const BAR = 1.7, ACTS = [
  ['open', 26, '장자마리: 해초를 늘어뜨린 두 장자마리가 배를 내밀며 마당을 넓힙니다'], ['love', 32, '양반광대와 소매각시가 만나 사랑을 나눕니다'], ['spoil', 32, '무서운 탈의 시시딱딱이가 둘 사이를 갈라놓습니다'],
  ['death', 34, '소매각시가 양반광대의 수염에 목을 감고 쓰러집니다. 정말일까요?'], ['peace', 26, '오해가 풀려 모두 함께 춤을 춥니다'],
];
export const PLAY_SECONDS = ACTS.reduce((a, s) => a + s[1], 0);
export function actAt(t) { let i = 0; while (i < ACTS.length - 1 && t >= ACTS[i][1]) t -= ACTS[i++][1]; return { id: ACTS[i][0], t, of: ACTS[i][1], text: ACTS[i][2] }; }

// ---- the swing: a pendulum of 6 m. A push of the knees counts at the turning points only, and at the bottom it brakes
export const ROPE = 6, BELL = 62;                       // metres, degrees of the bell on its pole
export function createSwing() {
  const s = { a: .16, v: 0, best: 0, good: 0, rang: false,
    push() { const slow = Math.abs(s.v) / Math.sqrt(9.81 / ROPE) < Math.max(.05, Math.abs(s.a)) * .75; if (!slow) { s.v *= .93; return 'off'; } if (s.last === Math.sign(s.a)) return ''; s.last = Math.sign(s.a); s.a += s.last * .066; s.good++; return 'good'; },
    step(dt) { s.v += (-9.81 / ROPE * Math.sin(s.a) - .035 * s.v) * dt; s.a += s.v * dt; if (s.a * s.last < 0) s.last = 0; const d = Math.abs(s.a) * 180 / Math.PI; s.best = Math.max(s.best, d); if (!s.rang && s.a * 180 / Math.PI > BELL) { s.rang = true; return 'bell'; } return ''; }, last: 0 };
  return s;
}
// ---- a bout of wrestling: 24 seconds, they circle holding each other's cloth, one lifts, one falls. who wins changes
export const BOUT = 24;
export function bout(t) { const n = Math.floor(t / BOUT), u = t - n * BOUT, win = (n * 7 + 3) % 5 < 3 ? 0 : 1; return { n, win, spin: Math.sin(u * .5) * 1.1 + u * .14, lift: Math.max(0, Math.min(1, (u - 15) / 1.2)), fall: Math.max(0, Math.min(1, (u - 16.2) / .7)), over: u > 17, bow: u < 2.5 || u > 21.5, u }; }
