// Rules of the DDP visit without a browser: when the wall is lit, what a chair is worth, which way the roof goes.
// Facts: winter 2026 runs 12.17 to 12.31, 18 to 22 h, to 23 h on Fridays, Saturdays and 12.24, 12.25, the night of 12.31 23 h to 1 h;
//   a round repeats every 30 minutes (mediahub.seoul.go.kr/archives/2020369 and 2020441). Autumn 2026: 9.3 to 9.13, 19:30 to 22:30
//   (koreatimes.co.kr 2026-08-20). Summer 2025: 7.31 to 8.10, 20 to 22 h (news.seoul.go.kr/culture/archives/529383), taken for every year (estimate).
//   Between them the small laser show at the excavation yard runs all year: 5 minutes every half hour, first at 18 h (Nov to Feb),
//   19 h (Mar, Apr, Sep, Oct) or 20 h (May to Aug), last at 22 h (mediahub.seoul.go.kr/archives/2019492).
const kst = t => { const d = new Date(t + 9 * 36e5); return { m: d.getUTCMonth() + 1, d: d.getUTCDate(), w: d.getUTCDay(), day: Math.floor((t + 9 * 36e5) / 864e5) }; };
/** the big show on the wall: { id, from, to } of today (hours, to may pass 24) or null */
export function edition(t = Date.now()) {
  const { m, d, w } = kst(t);
  if (m === 12 && d >= 17) return { id: 'winter', from: 18, to: d === 31 ? 25 : w === 5 || w === 6 || d === 24 || d === 25 ? 23 : 22 };
  if (m === 9 && d >= 3 && d <= 13) return { id: 'autumn', from: 19.5, to: 22.5 };
  if (m === 7 && d === 31 || m === 8 && d <= 10) return { id: 'summer', from: 20, to: 22 };
  return null;
}
export function wallOn(t, h) {
  const e = edition(t); if (e && h >= e.from && h < e.to) return e.id;
  if (h < 1 && edition(t - 864e5)?.to > 24) return 'winter'; // the first hour of the new year
  return null;
}
export const laserFrom = t => { const { m } = kst(t); return m >= 11 || m <= 2 ? 18 : m >= 5 && m <= 8 ? 20 : 19; };
export const laserOn = (t, h) => h >= laserFrom(t) && h < 22 + 1 / 12 && h * 60 % 30 < 5;
/** pieces of an edition in order, each PIECE seconds. Everyone sees the same one, because it follows the clock */
export const PIECE = 40;
export const PROGRAM = { winter: ['box', 'stars', 'seasons', 'line', 'chairs'], autumn: ['hills', 'line', 'seasons', 'stars', 'chairs'], summer: ['water', 'seasons', 'line', 'hills', 'chairs'], test: ['water', 'hills', 'line', 'seasons', 'chairs'] };
export function pieceAt(id, sec) { const P = PROGRAM[id] || PROGRAM.test, k = Math.floor(sec / PIECE), s = sec - k * PIECE; return { name: P[k % P.length], t: s, fade: Math.min(1, s / 1.5, (PIECE - s) / 1.5) }; }
/** colour of the quiet light and of the lasers: the colder the bluer, the warmer the more yellow (17 steps, the real installation has 17; which degree has which colour is an estimate) */
export function heatColor(c) {
  const k = Math.round(Math.min(1, Math.max(0, ((Number.isFinite(c) ? c : 12) + 10) / 42)) * 16) / 16, S = [[70, 130, 255], [90, 215, 235], [255, 236, 190], [255, 176, 66]], x = k * 3, i = Math.min(2, Math.floor(x));
  return S[i].map((v, j) => Math.round(v + (S[i + 1][j] - v) * (x - i)));
}

export const SHAPES = ['ribbon', 'ladder', 'shell', 'stool', 'fold'], MATS = ['metal', 'ply', 'gloss', 'felt'];
export const COLORS = [['은색', 0xd6dade], ['눈빛 흰색', 0xf6f4ee], ['먹색', 0x34363a], ['단청 붉은색', 0xb5392c], ['솔잎 초록', 0x3f6b4a], ['저녁 노랑', 0xe2a838], ['겨울 하늘색', 0x7fb0cf]];
// the theme of the day: what the visitors in front of the plinth are in the mood for
export const THEMES = [
  { name: '겨울밤에 앉고 싶은 의자', s: ['shell', 'stool'], m: ['felt', 'ply'], c: [3, 5, 1] },
  { name: '운동장 관중석의 기억', s: ['fold', 'stool'], m: ['gloss', 'ply'], c: [3, 4, 6] },
  { name: '성곽 옆에 어울리는 의자', s: ['ladder', 'fold'], m: ['ply', 'felt'], c: [2, 1, 4] },
  { name: '이음매 없이 흐르는 의자', s: ['ribbon', 'shell'], m: ['metal', 'gloss'], c: [0, 1, 6] },
  { name: '새벽 시장에서 잠깐 쉬는 의자', s: ['stool', 'fold'], m: ['metal', 'gloss'], c: [5, 2, 0] },
];
export const themeOf = t => kst(t).day % THEMES.length;
export function score(chair, theme) { const T = THEMES[theme]; return !chair ? 0 : +T.s.includes(SHAPES[chair[0]]) + +T.m.includes(MATS[chair[1]]) + +T.c.includes(chair[2]); }

/** walk along a line of points [x, y, z]: where one is after s metres */
export function along(P, s) {
  let i = 0; const n = P.length; while (i < n - 2 && s > P[i + 1][3]) i++;
  const a = P[i], b = P[i + 1], k = Math.min(1, Math.max(0, (s - a[3]) / (b[3] - a[3])));
  return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, z: a[2] + (b[2] - a[2]) * k, yaw: Math.atan2(b[0] - a[0], b[2] - a[2]) };
}
/** the roof tour goes up by day, not in rain, snow or thunder. Real runs so far were spring and autumn only; here all year for the fun of it */
export const roofOpen = (h, wx) => h < 10 || h >= 18.5 ? 'hours' : /rain|snow|storm|thunder/.test(wx || '') ? 'weather' : '';
