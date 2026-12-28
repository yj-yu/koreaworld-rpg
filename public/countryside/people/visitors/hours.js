// When people are in the playgrounds, gardens, parks and at the water outside Seoul, and when building sites work. Pure rules on the clock of ../calendar.js.
// Each answers a share from 0 (nobody) to 1 (as many as on the best hours of a good free day), which the crews take of their own share.
// Sources
//   Play: helpers of the city of Seoul are at playgrounds from 16 to 18 h, "when day care and kindergartens end", not in the hottest weeks and not in rain
//     (news.seoul.go.kr/env/archives/501809, mediahub.seoul.go.kr/archives/1158177).
//   Work with steel stops at a wind of 10 m/s, 1 mm of rain or 1 cm of snow an hour (산업안전보건기준에 관한 규칙, article 383).
//   Public works rest on Sundays; for private ones it was only proposed (cerik.re.kr/report/issue/2556). Here all sites rest on Sundays and holidays.
// ESTIMATED: all shares, the hours of the gardens, parks, dog parks and anglers, a working day from 7 to 17 h with lunch from 12 to 13 h, as is the habit.
import { hot, kept, on, within, working } from '../calendar.js';

const between = (hour, from, to) => hour > from && hour < to;
/** Too hot to be out for pleasure */
const noon = ({ day, hour }) => hot(day) && between(hour, 11.5, 16.5);

/** Children at play */
export function playing(clock, sun) {
  const { hour, rest, school, temp } = clock;
  if (kept(clock, sun) || temp < 2) return 0;
  const mild = (temp < 8 ? .35 : 1) * (noon(clock) ? .15 : 1);
  if (rest) return mild * (between(hour, 14, 18.5) ? 1 : between(hour, 10, 12.2) ? .6 : between(hour, 9, 14) ? .15 : 0);
  if (!school) return mild * (between(hour, 14, 18.5) ? .75 : between(hour, 10, 12.2) ? .35 : 0);
  return mild * (between(hour, 15.5, 18.5) ? 1 : between(hour, 13.5, 15.6) ? .35 : between(hour, 10, 11.8) ? .1 : 0); // the small ones in the morning
}

/** The long break of a school day, for playgrounds of schools */
export const recess = (clock, sun) => clock.school && !kept(clock, sun) && clock.temp > 2 && between(clock.hour, 12.4, 13.2);

/** People who sit in parks and gardens */
export function sitting(clock, sun) {
  if (kept(clock, sun) || !between(clock.hour, 8.5, 19)) return 0;
  const { temp } = clock;
  return (temp < 5 ? .08 : temp < 11 ? .4 : 1) * (noon(clock) ? .4 : 1) * (clock.rest ? 1 : .55);
}

/** People on a walk who stop at a board, a guidepost or a view */
export function walking(clock, sun) {
  if (kept(clock, sun) || !between(clock.hour, 8, 18)) return 0;
  return (clock.temp < -4 ? .15 : clock.temp < 4 ? .5 : 1) * (noon(clock) ? .3 : 1) * (clock.rest ? 1 : .25);
}

/** Gardeners in allotments: most come at the weekend. draw: 0 to 1, some are earlier than others */
export function gardening(clock, sun, draw) {
  return within(clock.day, on(3, 15), on(12, 8)) && working(clock, sun, draw) ? (clock.rest ? 1 : .3) : 0;
}

/** Owners in a dog park: after work and at the weekend */
export function dogTime(clock, sun) {
  const { hour, temp, rest } = clock;
  if (kept(clock, sun) || temp < -6 || !between(hour, 8, 20.5)) return 0;
  return (temp < 2 ? .4 : 1) * (noon(clock) ? .1 : 1) * (rest || between(hour, 16.5, 20.5) ? 1 : .3);
}

/** Waste is brought out in the evening, by lamplight too */
export function sortingWaste({ hour, wet, festival }) {
  return wet || festival ? 0 : between(hour, 18, 22) ? 1 : between(hour, 7, 9) ? .3 : 0;
}

/** Whether the sea lets anybody stand on a pier: no gale warning wind and no waves that come over */
export const seaCalm = ({ wet, wind, wave }) => !wet && wind < 9 && (wave === null || wave < 1.5);

const anglers = clock => (clock.rest ? 1 : .4) * (clock.temp < 0 ? .25 : clock.temp < 6 ? .55 : 1);

/** Anglers by day, from first light on */
export function angling(clock, sun) {
  if (!seaCalm(clock) || clock.festival || !between(clock.hour, sun.rise - .4, sun.set + .3)) return 0;
  return anglers(clock) * (noon(clock) ? .35 : 1);
}

/** And at night, with a light stick on the rod: until midnight, few until the morning */
export function nightAngling(clock, sun) {
  if (!seaCalm(clock) || clock.festival || between(clock.hour, sun.rise - .4, sun.set + .3)) return 0;
  return anglers(clock) * (clock.hour > 12 ? .6 : clock.hour < 1 ? .4 : .15);
}

const SITE = { from: 7, to: 17, lunch: [12, 13] };
const STEEL = 10; // m/s

/** 'work', 'break' or '' on a building site. steel: work high up, with a crane or with steel, which stops in the wind */
export function building(clock, sun, { steel = false } = {}) {
  const { hour, weekday, rest, wet, wind } = clock;
  if (weekday === 0 || rest && weekday !== 6 || clock.festival || wet || wind >= (steel ? STEEL : STEEL + 4)) return '';
  if (hour < Math.max(SITE.from, sun.rise) || hour > Math.min(SITE.to, sun.set)) return '';
  return between(hour, ...SITE.lunch) ? 'break' : 'work';
}
