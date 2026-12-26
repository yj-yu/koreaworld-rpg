// The lantern festival on the Namgang in Jinju: days, hours, prices, where the lanterns float. Pure.
//   3 to 18 October 2026, 13:00 to 23:00, free (mcst.go.kr festivalView pSeq=13308; visitkorea 506926). The lanterns burn from 18:00 to midnight,
//   booths and pontoon bridges are open 13:00 to 23:00; bridge 2,000 won one way, 6,000 won all day; making and floating a lantern of one's own on
//   the bank of Manggyeong-dong 5,000 won, from 18:00 (trvlogue.com/ko/jinju-yudeung-festival-2026-guide and -guide-1). Fireworks over the
//   water on 3, 9 and 17 October at 20:00 (tourvis.com). The custom recalls the siege of 1592, when lanterns on the river stopped the enemy and
//   carried word to families (haniseoul/visitkorea text of the festival).
//   Estimates: other years (16 days from the first Saturday of October), which big lanterns float where, the line of the bridge, all sizes.
import { dayNumber, dateOf } from '../when.js';

export const LAT = 35.18944, LON = 128.08181;          // Chokseongnu (landmark of this repository); below in metres east and south of it
export function first(year) { if (year === 2026) return dayNumber(2026, 10, 3); const a = dateOf(dayNumber(year, 10, 1)); return a.n + (6 - a.dow + 7) % 7; }
export const inSeason = d => d.n >= first(d.y) && d.n < first(d.y) + 16;
export const nextFirst = d => (d.n >= first(d.y) + 16 ? first(d.y + 1) : first(d.y));
export const LIGHTS = d => inSeason(d) && d.h >= 18, OPEN = d => inSeason(d) && d.h >= 13 && d.h < 23;
export const FIRE = { id: 'fire', from: 20, to: 20.3, on: d => d.y === 2026 && ['1003', '1009', '1017'].includes(d.md) };
export const PRICE = { bridge: 2000, float: 5000 }, WISHES = ['가족 건강', '합격 기원', '사랑이 이루어지길', '모두 평화롭게', '하는 일 잘되길'];

// The river runs from west-south-west to east-north-east here. s: metres along it downstream, q: metres across it to the south
export const LINE = { x: 95, z: 62, yaw: -.42 };
export const river = (s, q) => [LINE.x + Math.cos(LINE.yaw) * s - Math.sin(LINE.yaw) * q, LINE.z + Math.sin(LINE.yaw) * s + Math.cos(LINE.yaw) * q];
/** big lanterns on the water: [kind, s, q, size, turn] */
export const FLOATS = [['dragon', -62, -6, 1.25, 0], ['lotus', -30, 14, 1.5, 0], ['carp', -14, -14, 1.2, .5], ['gate', 12, -4, 1.3, 0], ['lotus', 26, 18, 1.1, 0], ['lotus', 38, -20, 1.2, 0], ['drum', 48, 4, 1.2, .4], ['carp', 66, 16, 1, 2.7], ['moon', 84, -6, 1.4, 0], ['lotus', 98, 14, 1.4, 0]];
export const BRIDGE = { s: -44, wide: 3.2, up: .55 };
export const SPEED = .32, KEEP = 6;          // metres a second of a small lantern, how many of one's own stay on the water
/** place of a small lantern t seconds after it was set on the water at (s, q) */
export const drift = (s, q, t, k) => { const out = Math.min(1, t / 9); return river(s + SPEED * t + .5 * Math.sin(t * .21 + k), q - 6 * out + .7 * Math.sin(t * .13 + k * 3)); };
export function fires(n = 24) { const C = [0xffd25a, 0xff6a50, 0x9ad7ff, 0xffffff, 0xff9ad0], out = []; for (let i = 0; i < n; i++) { const [x, z] = river(-20 + (i * 47 % 110), 0); out.push([x, 48 + (i * 29 % 40), z, i * 1.1, 1.2 + (i % 5) * .1, 13 + (i * 7 % 8), C[i % 5], C[(i + 3) % 5]]); } return out; }
