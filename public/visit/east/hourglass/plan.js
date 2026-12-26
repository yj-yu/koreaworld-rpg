// The hourglass of Jeongdongjin in Gangneung: how much sand is left, the turn at midnight. Pure.
//   8.06 m across, 3.20 m wide, 40 t with 8 t of sand that runs for exactly one year; turned by half a round at 0:00 on 1 January. Built 1999.
//   Under it run two rails 32 m long, for the endless course of time; twelve animals of the hours stand round it (Korea Tourism Organization,
//   telltrip.com/domestic-travel/jeongdongjin-hourglass-park-sunrise-travel; rails and animals: the park's own words in the KTO database).
//   The night of 2026 to 2027: 31 December 21:00 to 0:30 and 1 January 7:00 to 8:00, free (segye.com 20261223511928). A wish tree stood there
//   the year before (asiae.co.kr 2025122909474905270).
//   Position: the park lies between the stream and the beach, beside the train of the time museum (building outlines of the map; bus stop
//   Moraesigye Park 37.68599, 129.03720). The exact spot, the way the disc faces, the outline of the two glass bulbs and the 40 seconds of
//   the turn are estimates.
import { dayNumber } from '../when.js';

export const RING = { r: 4.03, wide: 3.2 }, RAIL = 32, SAND = 8;          // metres, metres, tonnes
export const BULB = { r: 3.45, neck: .16, deep: 1.1 };          // of the glass: radius, half width of the neck, half depth
export const TURN = 40, LAT = 37.68664, LON = 129.03782;
export const PROGRAMME = [
  { id: 'eve', from: 21, to: 24, on: d => d.md === '1231' }, { id: 'turn', from: 0, to: .5, on: d => d.md === '0101' }, { id: 'dawn', from: 7, to: 8, on: d => d.md === '0101' },
];
/** share of the sand that is still above on this day, 1 just after the turn */
export function left(day) { const a = dayNumber(day.y, 1, 1), b = dayNumber(day.y + 1, 1, 1); return 1 - (day.n + day.h / 24 - a) / (b - a); }

/** half width of a bulb at height h over (or under) the neck */
export const width = h => { const t = Math.max(0, Math.min(1, h / BULB.r)); return Math.max(BULB.neck, Math.min(BULB.r * .93 * Math.sin(Math.min(1, t * 1.35) * Math.PI / 2), Math.sqrt(Math.max(0, BULB.r ** 2 - h * h)))); };
const STEPS = 60, area = []; { let a = 0; area.push(0); for (let i = 0; i < STEPS; i++) { a += width((i + .5) / STEPS * BULB.r) * BULB.r / STEPS; area.push(a); } }
/** heights of the sand for the share s that is above: { top: surface in the upper bulb over the neck, low: surface in the lower bulb under the neck }.
 *  A full bulb is filled to 80 %, so that there is air over the sand */
export function levels(s) {
  const full = area[STEPS] * .8, up = s * full, down = (1 - s) * full;
  const at = want => { let i = 0; while (i < STEPS && area[i + 1] < want) i++; const u = (want - area[i]) / (area[i + 1] - area[i] || 1); return Math.min(BULB.r, (i + Math.max(0, Math.min(1, u))) / STEPS * BULB.r); };
  return { top: at(up), low: at(area[STEPS] - down) };
}
/** angle of the disc t seconds after midnight: it starts and stops softly */
export const angle = t => { const k = Math.max(0, Math.min(1, t / TURN)); return Math.PI * k * k * (3 - 2 * k); };
export const WISHES = ['가족 모두 건강하게', '좋은 일이 가득한 한 해', '하고 싶은 일에 용기 내기', '오래 못 본 친구 만나기', '새 직장에서 잘 지내기', '아픈 데 없이 웃으며'];
