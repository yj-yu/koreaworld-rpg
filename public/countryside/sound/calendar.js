// How keen each voice is on a day of the year, at an hour and in a weather: 0 not to be heard, 1 at its best. Pure rules, used by schedule.js.
// Frogs: tree frogs called from 4 May to 4 August and black-spotted pond frogs from early May, both from 7 or 8 in the evening through the night, the pond frog also in the
//   morning; tree frogs call more in rain and after it (JAKO201223052003872). Half of all calls of the pond frog are over by early June, its last tenth
//   comes in July (Animals 15: 3141). By day tree frogs give rain calls (Journal of Ecology and Environment 48: 49). Narrow-mouthed toads spawn after heavy
//   rain from 28 May to 14 August (Ko et al. 2012, JAKO201207339092522).
// Cicadas by first and last day of 2019 in 19 protected areas (JAKO202107547765343): Hyalessa fuscata 25 July to 9 October, Meimuna opalifera 27 July to 20 October,
//   Meimuna mongolica 8 August to 11 September, Platypleura kaempferi 3 July to 29 September. Hyalessa sings from 5:21 to 18:31 on average (JAKO201835372299286)
//   and less in rain (JAKO201627242849292).
// Scops owl: 7 April to 24 September, most from the middle of April to the middle of May, from 20:00 to 04:00 (JAKO201909255112147).
// ESTIMATED: the seasons of all other birds and insects, the hours without a source, temperatures, and the hours of work.
import { during } from '../birds/calendar.js';

const { abs, max, min } = Math;

/** Day of the year, 0 for the first of January */
export const on = (month, date) => [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][month - 1] + date - 1;

const clamp = v => max(0, min(1, v));
/** 1 within a season, less in its first and last `edge` days, 0 outside */
const season = (day, first, last, edge = 8) => clamp(min(day - first + 1, last - day + 1) / edge);
/** 1 between two hours, also over midnight, going up and down within half an hour */
const hours = (h, from, to) => {
  if (!during(h, from, to)) return 0;
  return clamp(min((h - from + 48) % 24, (to - h + 48) % 24) / .5 + .05);
};
const night = m => hours(m.hour, m.sun.set + .3, m.sun.rise - .4);
const daytime = (m, after = 0, before = 0) => hours(m.hour, m.sun.rise + after, m.sun.set - before);
const morning = (m, long) => clamp(1 - abs(m.hour - m.sun.rise - long / 2) / long);
const dry = m => 1 - clamp(m.rain * 3);
const warm = (m, least) => (m.tempC === null ? 1 : clamp((m.tempC - least) / 4 + .5));

/** Damp still air before a shower: what sets the tree frogs off by day */
const sultry = m => m.rain === 0 && m.humid !== null && m.humid > .88;

export const KEEN = {
  treefrog(m) {
    const time = season(m.day, on(5, 4), on(8, 4), 14) * warm(m, 12);
    const rain = m.rain > 0 || m.wet > .4;
    return time * max(hours(m.hour, 19.5, m.sun.rise) * (rain ? 1 : .75), rain ? .3 : sultry(m) ? .2 : 0);
  },
  pondfrog(m) {
    return season(m.day, on(5, 1), on(7, 12), 12) * warm(m, 11) * max(.8 * hours(m.hour, 19.5, m.sun.rise), .35 * hours(m.hour, m.sun.rise, 10));
  },
  narrowmouth(m) {
    const soaked = clamp(max(m.wet, m.rain) * 1.6 - .3);
    return season(m.day, on(5, 28), on(8, 14), 6) * soaked * max(night(m), .35 * clamp(m.rain * 1.5)) * warm(m, 17);
  },

  minmin: m => season(m.day, on(7, 25), on(10, 9)) * hours(m.hour, m.sun.rise - .3, 18.8) * dry(m) * warm(m, 19),
  opalifera: m => season(m.day, on(7, 27), on(10, 20)) * daytime(m, 1.5, .3) * dry(m) * warm(m, 18),
  mongolica: m => season(m.day, on(8, 8), on(9, 11), 6) * daytime(m, 3, 1) * dry(m) * warm(m, 23),
  platypleura(m) {
    const dusk = hours(m.hour, m.sun.set - 1.5, m.sun.set + .6);
    return season(m.day, on(7, 3), on(9, 29)) * max(dusk, .45 * daytime(m, .5, 1)) * dry(m) * warm(m, 19);
  },
  bellcricket: m => season(m.day, on(8, 15), on(10, 12)) * night(m) * dry(m) * warm(m, 13),
  treecricket: m => season(m.day, on(8, 10), on(10, 22)) * hours(m.hour, m.sun.set - .5, 2) * dry(m) * warm(m, 11),
  bushcricket: m => season(m.day, on(6, 20), on(9, 8)) * hours(m.hour, 9.5, 17.5) * dry(m) * (m.wet > .4 ? 0 : 1) * warm(m, 22),

  cuckoo: m => season(m.day, on(5, 3), on(6, 30)) * daytime(m, -.8, 0) * (.35 + .65 * morning(m, 3)) * dry(m),
  lessercuckoo: m => season(m.day, on(5, 10), on(7, 8)) * max(.7 * night(m), .3 + .7 * morning(m, 2.5)) * dry(m),
  scopsowl: m => season(m.day, on(4, 7), on(9, 24), 10) * (.3 + .7 * season(m.day, on(4, 7), on(7, 5), 10)) * hours(m.hour, max(20, m.sun.set + .3), 4.3) * dry(m),
  hawkowl: m => season(m.day, on(4, 25), on(7, 31), 10) * hours(m.hour, m.sun.set + .4, m.sun.rise - .6) * .8 * dry(m),
  dove: m => season(m.day, on(2, 20), on(9, 30), 15) * daytime(m, -.3, .5) * (.35 + .65 * morning(m, 3)) * dry(m),
  pheasant: m => season(m.day, on(3, 12), on(6, 20), 12) * daytime(m, -.3, 0) * max(.35, morning(m, 2.5), hours(m.hour, m.sun.set - 2, m.sun.set)) * dry(m),
  skylark: m => season(m.day, on(3, 8), on(6, 30), 12) * daytime(m, 0, 1) * dry(m) * clamp(1.6 - m.wind / 8),
  // they talk most when they come and go
  geese: m => max(clamp(1.2 - abs(m.hour - m.sun.rise)), clamp(1.3 - abs(m.hour - m.sun.set - .2)), daytime(m) ? .45 : .2),

  rooster: m => max(hours(m.hour, m.sun.rise - 1.8, m.sun.rise + 1.2), .2 * daytime(m)),
  cow: m => max(hours(m.hour, 6, 8.4), hours(m.hour, 16, 18.4), daytime(m) ? .3 : .06),
  dog: m => max(.8 * night(m), .2),

  tiller: m => max(hours(m.hour, 7, 12), hours(m.hour, 13.2, 18.5)) * dry(m),
  // ears have to be dry
  combine: m => max(hours(m.hour, 9.8, 12.2), hours(m.hour, 13.2, 18)) * dry(m) * (m.wet > .25 ? 0 : 1),
  // before the heat and after it
  grasscutter: m => max(hours(m.hour, 6.3, 11.3), hours(m.hour, 15.3, 18)) * dry(m),
  chime: () => 1,
  windbell: m => clamp((m.wind - 1) / 5),
  bamboo: m => clamp((m.wind - .8) / 7),
};

/** The hour at which the loudspeaker of a village chimes on a day, or null. draw(n): fixed numbers 0 to 1 of the village and the day */
export function chimeHour(day, draw) {
  // more often while there is work in the fields
  const busy = day > on(3, 20) && day < on(11, 10);
  return draw(1) < (busy ? .4 : .22) ? 6.6 + 1.2 * draw(2) : null;
}
