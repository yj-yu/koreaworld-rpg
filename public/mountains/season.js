// Rules of the mountains by date, hour, weather and height. Pure, no browser. Dates are { m, d } in Korean time, hours 0..24.
// Facts:
//   Forest fire season: 1 February to 15 May and 1 November to 15 December (산불조심기간, 산림보호법 시행령 before 2026, 산림재난방지법 시행령 since).
//   National parks close many trails from 15 February to 15 May and from 15 November to 15 December (Ministry of Environment, korea.kr news 148898839, 148955123).
//   National parks let nobody start before 4:00 from March to November and before 5:00 from December to February (입산시간 지정제, korea.kr briefing 148753042).
//     The hour after which nobody may start lies between 12:00 and 17:00 and differs from section to section.
//   Air cools by about 6.5 C a kilometre (standard atmosphere). Rime (상고대) grows below freezing in moist, moving air, on the windward side.
// ESTIMATES: the closing hours used here (14:00 in winter, 15:00 in the other months, inside the published span), the thresholds for rime, lying snow and the
//   sea of clouds, how many people rest on a top.
const { min, max, abs, sin, PI } = Math;
const day = (m, d) => m * 100 + d, within = (t, a, b) => { const q = day(t.m, t.d); return q >= a && q <= b; };
/** Fire season of the law, or null: which half of the year and its first and last day */
export const fireSeason = t => within(t, 201, 515) ? { half: 'spring', from: '2.1', to: '5.15' } : within(t, 1101, 1215) ? { half: 'autumn', from: '11.1', to: '12.15' } : null;
/** Trails of a national park that are shut because of the fire season */
export const parkClosed = t => within(t, 215, 515) ? { from: '2.15', to: '5.15' } : within(t, 1115, 1215) ? { from: '11.15', to: '12.15' } : null;
/** Hours in which one may set out in a national park. last: estimate */
export const entry = t => t.m === 12 || t.m < 3 ? { winter: true, open: 5, last: 14 } : { winter: false, open: 4, last: 15 };
export const mayStart = (t, h) => { const e = entry(t); return h >= e.open && h < e.last; };

export const LAPSE = 6.5 / 1000;
/** Temperature on a top of height y when it is `temp` at height y0 */
export const topTemp = (temp, y0, y) => temp - LAPSE * (y - y0);
/** Rime on twigs and grass, 0..1: temp in C on the top, wind in m/s, moist: cloud, fog or snow about; it falls off when the sun has warmed the late morning */
export function rime({ temp, wind = 3, moist = false, clear = false, hour = 8 }) {
  if (!(temp < -2)) return 0;
  const cold = min(1, (-2 - temp) / 6), air = moist ? 1 : .45, blow = min(1, .45 + wind / 9), sun = clear && hour > 11 && hour < 17 ? max(.25, 1 - (hour - 11) * .3) : 1;
  return min(1, cold * air * blow * sun * 1.25);
}
/** Lying snow on a top, 0..1. lying: what the weather has put on the ground where the player is; below -3 C old snow of the cold months stays in the hollows */
export const snowOn = ({ temp, lying = 0, month }) => max(temp < 2 ? lying : 0, (month === 12 || month < 4) && temp < -3 ? min(.7, (-3 - temp) / 12) : 0);
/** Three steps are enough for what is built: 0 none, 1 thin, 2 thick. Hysteresis keeps a value at a border from switching back and forth */
export const step3 = (v, was = 0) => { const at = [.12, .55]; let s = v > at[1] ? 2 : v > at[0] ? 1 : 0; if (s !== was && abs(v - at[max(s, was) - 1]) < .05) s = was; return s; };

/** Sea of clouds under a summit, 0..1: fog that filled the valleys in a clear, calm night and is gone when the sun has warmed them. Best in autumn and spring
 *  (big difference between day and night), after rain. top: height of the summit, wet: ground moisture 0..1, rise: hour of sunrise */
export function cloudSea({ hour, month, clear, wind = 2, wet = 0, top, rise = 6.5 }) {
  if (!clear || top < 600 || wind > 6) return 0;
  const t = hour - rise, when = t < -2.5 || t > 2.5 ? 0 : t < -1.5 ? t + 2.5 : t > .8 ? max(0, 1 - (t - .8) / 1.7) : 1;
  const year = [.35, .35, .55, .7, .65, .6, .55, .6, .9, 1, .85, .5][month - 1];
  return max(0, min(1, when * (year + .4 * wet) * (1 - wind / 8)));
}
/** Does the sea form on this mountain this morning? About every third clear morning in October, less in winter: the same answer all day long */
export const cloudMorning = (dayNo, i, month) => { const h = abs(sin(dayNo * 12.9898 + i * 78.233) * 43758.5453) % 1; return h < [.1, .1, .16, .22, .2, .2, .18, .2, .32, .38, .28, .14][month - 1]; };
/** Height of the top of the fog: below the summit by a third of its rise over the valley, at least 120 m */
export const cloudTop = (top, valley) => top - max(120, (top - valley) * .36);

/** Does somebody rest on the top now? Mostly on weekends and holidays around noon, in May and October also on weekdays; never in the dark, in rain or in deep
 *  cold. One person at most: each one costs about 0.1 ms a frame */
export function resting({ hour, month, weekend, mode = 'clear', temp = 10, fame = 1 }) {
  if (hour < 6 || hour > 17 || mode === 'rain' || temp < -15) return false;
  const h = max(0, sin(PI * (hour - 6) / 11)) ** 1.6, m = [.55, .5, .5, .7, 1, .8, .5, .55, .8, 1, .7, .55][month - 1], w = mode === 'snow' ? .4 : mode === 'wind' ? .6 : 1;
  return h * m * w * fame * (weekend ? 1.7 : .7) > .5;
}
