// Ganjeolgot in Ulsan: the great letter box all year, the first morning of the year. Pure.
//   Wish letter box: 5 m high, 2.4 m wide, a working post box; cards are handed out free at the shop of local goods beside it and delivered all
//   over the country (ktriptips.com/kor/tourspot/2871546; Korea Tourism Organization, visitkorea 128022).
//   Event of 31 December 2026 18:00 to 1 January 8:00, free, with a year-end concert, drones, fireworks, sunrise stage and tteokguk
//   (segye.com 20261203512090); 1,800 drones (sidae.com 2026122113061726371). First sunrise of Ulsan 7:32, of the cape 7:31 a year earlier.
//   (e) The year before the concert ran from 21:30 to 0:15 and drones and fireworks followed from 5:00 (heraldk.com, 29 December 2025): these hours are
//   taken over. Estimates also: the place of the box (on the lawn between the lighthouse and the shore road), three days for a card.
export const LAT = 35.359037, LON = 129.360391;          // the lighthouse (landmark of this repository); below in metres east and south of it
export const BOX = { x: 41, z: 16, high: 5, wide: 2.4, yaw: Math.PI / 2 }, DESK = { x: 36.5, z: 20.5 }, STAGE = { x: 34, z: 34 }, WATCH = { x: 46, z: 28 }, SHOW = { x: 250, z: 120 };
const day = d => d.md === '0101', eve = d => d.md === '1231';
export const PROGRAMME = [{ id: 'concert', from: 21.5, to: 24, on: eve }, { id: 'drones', from: 5, to: 5.3, on: day }, { id: 'fire', from: 5.3, to: 5.6, on: day }];
export const PICTURES = y => ['sun', `n${y}`, 'sheep', 'heart'], DRONES = 1800;
export const VIEW = Math.atan2(SHOW.x - WATCH.x, SHOW.z - WATCH.z);
export const CARDS = ['엄마 아빠, 늘 건강하세요', '내년에도 우리 같이 해돋이 봐요', '고마워, 잘 지내고 있지?', '시험 준비하는 너를 응원해', '일 년 뒤의 나에게, 수고했어', '바다 보니까 네 생각이 났어'];
/** a card posted on day number `sent` lies in the letter box of its reader three days later */
export const arrived = (sent, today) => today - sent >= 3;
export function fires(n = 22) { const C = [0xffd25a, 0xff6a50, 0x9ad7ff, 0xffffff, 0xff9ad0], out = []; for (let i = 0; i < n; i++) out.push([170 + (i * 53 % 70), 58 + (i * 29 % 44), -20 + (i * 47 % 110), i * 1.05, 1.4 + (i % 5) * .1, 15 + (i * 7 % 9), C[i % 5], C[(i + 3) % 5]]); return out; }
