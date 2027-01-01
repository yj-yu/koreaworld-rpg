// When things move. The hour, the day and the weather are those of the game.
//   Building sites: work from 7 to 17 h with an hour at noon, not on Sundays and holidays (건설기술 진흥법, article 65-2: public works rest on Sundays).
//     ESTIMATED: the hours, that private sites keep to the same days, that they stop in rain and snow.
//   Tower cranes stop at gusts over 15 m/s and are left free to turn with the wind: 산업안전보건기준에 관한 규칙, article 37. ESTIMATED: gusts are 1.4 times the mean wind.
//   Rides: public/grounds/rides/season.js. Outdoor rides stand in rain, snow and strong wind, ESTIMATED.
//   Driving schools: 9 to 18 h, on weekdays also in the evening to 21 h, not on Sundays and holidays, ESTIMATED from what schools announce.
//   Quarries: 8 to 17 h on working days, ESTIMATED.
import { clockOf } from '../../countryside/people/calendar.js';
import { holidayOf, kstDate } from '../../lib/kr-holidays.js';
import { moment } from '../../lib/game-moment.js';
import { windMs } from '../../nature/wind-farms.js';

const GUST = 1.4;
const STOP = 15;     // m/s, gusts at which a crane stops
const BREEZE = 10;   // and at which the higher rides do. ESTIMATED
const DEG = Math.PI / 180;
// ESTIMATED from the usual winds of Korea: from the north west in winter, from the south in summer, degrees clockwise from north
const WIND = { winter: 310, summer: 180, between: 260 };
const POINTS = 16;   // of the compass

const within = (hour, ...spans) => spans.some(([a, b]) => hour >= a && hour < b);

/** Everything the rules below ask for */
export function clockNow(game) {
  const clock = clockOf(game);
  const t = moment(game);
  const { m, wd } = kstDate(t);
  const from = Number(game?.weather?.liveData?.windDirDeg);
  const usual = m === 12 || m < 3 ? WIND.winter : m > 5 && m < 9 ? WIND.summer : WIND.between;
  return {
    ...clock,
    off: wd === 0 || !!holidayOf(t),
    weekend: wd === 0 || wd === 6,
    gust: windMs(game?.weather) * GUST,
    storm: game?.weather?.mode === 'storm',
    snow: game?.weather?.mode === 'snow',
    from: Math.round((Number.isFinite(from) && game?.weather?.liveOn ? from : usual) / (360 / POINTS)) % POINTS,
  };
}

/** Yaw of what the wind has turned: a crane points away from where it comes from. from: point of the compass */
export const downwind = from => -from * 360 / POINTS * DEG;

export const building = c => !c.off && !c.wet && within(c.hour, [7, 12], [13, 17]);
export const lifting = c => building(c) && c.gust <= STOP;
export const quarrying = c => !c.weekend && !c.off && !c.wet && within(c.hour, [8, 12], [13, 17]);
export const teaching = c => !c.off && !c.snow && !c.storm && within(c.hour, [9, c.weekend ? 18 : 21]);
export const riding = c => !c.wet && !c.storm;
export const flying = c => riding(c) && c.gust <= BREEZE;
