// Homigot in Pohang, the eastern cape: New Year night, the first sunrise, the great cauldron, the sun on the hand. Pure.
//   Two bronze hands of December 1999 face each other: the left one on the square, 5.5 m, the right one in the sea, 8.5 m high (munhwa.com
//   11014725, telltrip.com). Both are the landmark model pohang-homigot-hands; the one in the sea stands 119.1 m east and 2.2 m south of the other.
//   29th festival, 31 December 2026 to 1 January 2027: opening show in the evening, picture show on the lighthouse and fireworks at midnight,
//   first sunrise 7:33, free tteokguk for 2,000 (segye.com 20261221518050; kbmaeil.com 20261217500472). The year before the evening show began at
//   23:00 (hankyung.com 2025121058181) and the tiger rite of the sunrise at 6:50 (telltrip.com). A cauldron 3.3 m across cooked for ten thousand in
//   earlier years (imaeil.com 2019010109491081585).
//   Estimates: the hours marked with (e), the places on the square, number of people, length of the shows, fireworks one by one.
import { LAT, LON, HAND } from './place.js';
export { LAT, LON, HAND };
const eve = d => d.md === '1231', day = d => d.md === '0101';
export const PROGRAMME = [
  { id: 'show', from: 23, to: 23.9, on: eve },                    // (e) as the year before
  { id: 'midnight', from: 0, to: .35, on: day },
  { id: 'tiger', from: 6 + 50 / 60, to: 7.5, on: day },            // (e) as the year before
];
export const SECONDS = { show: 95, midnight: 85, tiger: 100 };
export const SOUP = { from: 7, to: 10, bowls: 2000 };          // hours (e)
export const soupOn = d => day(d) && d.h >= SOUP.from && d.h < SOUP.to;

const D = 180 / Math.PI;
/** Seen from (dx east, dz south of the left hand) at eye height: does the sun sit on the finger tips of the hand in the sea?
 *  '': no picture today from here, 'far' | 'close', 'right' | 'left': the way to walk, 'low' | 'high': wait or too late, 'ok' */
export function onHand(dx, dz, eye, sun) {
  const ex = HAND.x - dx, ez = HAND.z - dz, d = Math.hypot(ex, ez); if (d < 25) return 'close'; if (d > 260) return 'far';
  const az = (Math.atan2(ex, -ez) * D + 360) % 360, off = ((sun.az - az + 540) % 360) - 180, half = Math.atan(HAND.wide / 2 / d) * D + .3, tip = Math.atan((HAND.top - eye) / d) * D;
  if (Math.abs(off) > 38) return ''; if (off > half) return 'left'; if (off < -half) return 'right';          // the sun is to the right of the hand: step to the left
  return sun.alt < tip - 1.4 ? 'low' : sun.alt > tip + 1.6 ? 'high' : 'ok';
}
/** metres to walk sideways until the sun stands over the hand, + to the right */
export function aside(dx, dz, sun) { const ex = HAND.x - dx, ez = HAND.z - dz, d = Math.hypot(ex, ez), az = Math.atan2(ex, -ez) * D; return -Math.tan((((sun.az - az + 540) % 360) - 180) / D) * d; }

/** the fireworks of midnight: [x, y, z, second, climb, speed, colour, colour], metres from the left hand, over the water in the east */
export function fires(n = 26) {
  const C = [0xffc84a, 0xff5a4a, 0x7fd0ff, 0xffffff, 0xb98cff, 0x8be36a], out = [], r = i => (Math.sin(i * 91.7) * 43758.5) % 1;
  for (let i = 0; i < n; i++) { const a = Math.abs(r(i + 1)), b = Math.abs(r(i + 40)); out.push([150 + a * 60, 62 + b * 46, -50 + (i * 37 % 100), i * .95 + (i > n - 8 ? -(i - n + 8) * .5 : 0), 1.3 + b * .5, 15 + a * 9, C[i % 6], C[(i + 2) % 6]]); }
  return out;
}
