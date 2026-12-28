// Which court is in use when: by sport, hour, weekday, school term, season, weather, floodlights and the size of the place. Pure rules.
// Sources
//   National survey of sport for all (Ministry of Culture, Sports and Tourism, 9,000 people of 10 and older, 2025): 62.9 % take exercise once a week or more; of
//     these 40.5 % walk, 7.7 % run, 7.4 % play soccer or futsal, 6.1 % golf (three answers each; mcst.go.kr, sportstour29.jsp).
//   The same survey of 2022: 16.9 % belong to a club, 18.4 % of them to one for soccer or futsal, 9.7 % badminton, 7.1 % tennis (kbmaeil.com/article/202301120352622).
//   Golf: 4,430 players at each hole in 2025 (Korea Golf Course Business Association, heraldk.com/article/2026031716315834722).
//   School terms and holidays: public/lib/kr-holidays.js.
// The survey tells neither the hour nor the court. ESTIMATED: every share and hour below. They are chosen so that a week of them stays below what the survey
//   allows for the pitches of the map (WEEKLY, checked by the test): much of the sport is done indoors, in Seoul or on grounds nobody has mapped.
import { hot, on, within } from '../../calendar.js';

const { max, min } = Math;
const PEOPLE = 38.6e6;   // of 10 years and older outside Seoul: ESTIMATED from 51.2 million
const REGULAR = .629;
const CLUBS = .169;
/** Games a week that the survey leaves for each pitch or court. count: how many there are in the tiles, team: people in a game */
export const WEEKLY = {
  soccer: PEOPLE * REGULAR * .074 / 7640 / 18,
  tennis: PEOPLE * CLUBS * .071 / 4400 / 4,
};
/** Groups of four that come to a hole in an hour of a day in season: 4,430 people a year, some 300 days of 10.5 hours */
export const GROUPS = 4430 / 4 / 300 / 10.5;

/** Share of the hours of play at places of a size: 0 a township in the country, 1 a town (size.js) */
const bySize = size => .35 + .65 * size;

const WORK = 'work';
const REST = 'rest';
/** [days, from, to, share, who, needs floodlight] */
const EVENING = share => ['all', 19, 21.8, share, 'club', true];
const SLOTS = {
  soccer: [[REST, 7, 9.4, .5, 'club'], [REST, 9.7, 12, .4, 'club'], [REST, 14, 16.4, .35, 'club'], [REST, 16.7, 18.6, .25, 'club'], [WORK, 16.2, 18.2, .3, 'kids'], EVENING(.55)],
  yard: [[REST, 7, 9.4, .3, 'club'], [REST, 10, 12, .15, 'kids'], [REST, 14, 17, .2, 'kids'], ['school', 15, 16.8, .25, 'kids'], EVENING(.3)],
  basketball: [[WORK, 16.4, 18.8, .3, 'any'], [REST, 10, 12.4, .25, 'any'], [REST, 14, 18.6, .45, 'any'], EVENING(.5)],
  tennis: [['all', 6, 8.6, .45, 'club'], [WORK, 9.4, 11.8, .35, 'club'], [WORK, 14, 16.6, .15, 'club'], [REST, 8.8, 11.8, .6, 'club'], [REST, 14, 18, .4, 'club'], EVENING(.65)],
  badminton: [['all', 6, 8.2, .22, 'club'], [WORK, 17, 18.8, .1, 'club'], [REST, 9, 11.5, .2, 'club'], [REST, 15, 18, .15, 'club'], EVENING(.2)],
  volleyball: [[REST, 14, 17.5, .2, 'club'], ['school', 15, 16.8, .1, 'club'], EVENING(.15)],
  jokgu: [[REST, 7, 9.5, .5, 'club'], [REST, 9.8, 12, .4, 'club'], [REST, 14, 17.5, .3, 'club'], [WORK, 12.2, 12.95, .25, 'club'], [WORK, 16.8, 18.8, .25, 'club'], EVENING(.5)],
  gateball: [['all', 8.5, 11.4, .55, 'club'], ['all', 14, 16.5, .35, 'club']],
  baseball: [[REST, 8, 10.6, .55, 'club'], [REST, 10.9, 13.4, .5, 'club'], [REST, 13.7, 16.2, .5, 'club'], [REST, 16.4, 18.4, .2, 'club'], EVENING(.3)],
  archery: [['all', 8, 11, .35, 'club'], ['all', 13.5, 17.4, .4, 'club']],
  skate: [[WORK, 16, 19, .35, 'club'], [REST, 11, 18.6, .5, 'club'], EVENING(.35)],
  sprint: [[WORK, 15, 17, .2, 'club'], [REST, 9, 11, .15, 'club']],
};
SLOTS.futsal = SLOTS.soccer;
SLOTS.beach = [[REST, 13, 18, .3, 'club']];
export const PLAYED = Object.keys(SLOTS);

/** Lessons at school, 40 to 50 minutes: 9 h to the middle of the afternoon with an hour for lunch. On the yard or in the hall: ESTIMATED */
const LESSONS = [[9, 9.7], [9.8, 10.5], [10.8, 11.5], [11.6, 12.25], [13.3, 14], [14.1, 14.8]];
const LESSON = .4;

const winter = day => day < on(3, 1) || day > on(11, 30);
/** Share of the games that are played in this season. Amateur baseball rests from December to the middle of March (public/grounds/calendar.js) */
export function season(kind, day) {
  if (kind === 'baseball') return within(day, on(3, 15), on(11, 30)) ? 1 : 0;
  if (kind === 'beach') return within(day, on(6, 1), on(9, 10)) ? 1 : 0;
  if (kind === 'badminton' || kind === 'volleyball') return winter(day) ? 0 : 1; // too much wind and cold for a shuttle, they go to the hall
  return winter(day) ? .45 : 1;
}

/** Is it light enough? lamps: floodlights */
export const bright = ({ hour }, sun, lamps) => (hour > sun.rise - .2 && hour < sun.set + .2) || lamps && hour > 5 && hour < 22;
/** Hours in which nobody plays in the sun of July and August, and the first hours of a winter day */
const tooHot = ({ day, hour }) => hot(day) && hour > 11 && hour < 16.8;
const tooCold = ({ day, hour }) => winter(day) && (hour < 9 || hour > 20.5);

/** Whether anybody is on a sports ground at all: not in rain, snow or storm, nor on the days of the great festivals */
export const open = (clock, sun, lamps) => !clock.wet && !clock.festival && bright(clock, sun, lamps) && !tooHot(clock) && !tooCold(clock);

const on_ = { all: () => true, work: c => !c.rest, rest: c => c.rest, school: c => c.school };

/** The games of a day at a court: [{ from, to, who }]. lit: it has floodlights, size: of the place, draw(n): 0 to 1, fixed for this court and day */
export function gamesOf(kind, clock, { lit, size, draw }) {
  const share = season(kind, clock.day) * bySize(size);
  const out = [];
  (SLOTS[kind] || []).forEach(([days, from, to, part, who, lamps], i) => {
    if (!on_[days](clock) || lamps && !lit || draw(i) >= part * share) return;
    // they do not all begin on the stroke of the hour
    const late = .3 * draw(i + 20);
    out.push({ from: from + late, to: min(to, to - .25 + late), who, lamps: !!lamps });
  });
  return out;
}

/** The lessons of a school day on its yard */
export function lessonsOf(clock, { size, draw }) {
  if (!clock.school) return [];
  const share = LESSON * bySize(size) * (winter(clock.day) ? .4 : 1);
  return LESSONS.flatMap(([from, to], i) => (draw(40 + i) < share ? [{ from, to, who: ['warmUp', 'dodgeball', 'soccer'][Math.floor(draw(50 + i) * 3)], lamps: false }] : []));
}

const hump = (hour, a, b, c, d) => max(0, min(1, (hour - a) / (b - a), (d - hour) / (d - c)));
/** Hours of the track: each has its own people. Dawn, morning, afternoon, evening */
export const TRACK_HOURS = [[5.2, 8.4], [9, 11.4], [14, 17.4], [18, 21.6]];
/** How many walk and run on a track in one of these: { walkers, runners }. Walkers are five times as many as runners in the survey, but few runners stay away from a track */
export function onTrack(part, clock, { size, draw }) {
  const crowd = [5, 3, 2.5, 8][part] * (clock.rest && part ? 1.2 : 1) * bySize(size) * (winter(clock.day) ? .5 : 1) * (hot(clock.day) && part === 3 ? 1.3 : 1);
  const n = Math.round(crowd * (.5 + draw(60 + part)));
  const runners = Math.round(n * (part === 0 || part === 3 ? .4 : .2));
  return { walkers: n - runners, runners };
}

/** Share of the holes of a course where a group stands at the tee, or is on the green, now. Three to four minutes each: ESTIMATED */
export function onCourse(clock, sun) {
  const { day, hour } = clock;
  if (clock.wet || clock.festival || hour < sun.rise + .1 || hour > sun.set - .1) return 0;
  // many courses close for a time in the hard frost, the others start late (newspapers each December name some sixty that stay open)
  const cold = day < on(2, 20) || day > on(12, 10);
  if (cold && (hour < 8.5 || hour > 16.5)) return 0;
  return GROUPS * 3.6 / 60 * (cold ? .3 : 1.15) * (clock.rest ? 1.2 : .95) * 10.5 / 9.5;
}

/** Share of the bays of a driving range in use: most after work, floodlit until ten */
export function onRange(clock) {
  const { hour, day, rest, festival } = clock;
  if (festival) return 0;
  const busy = rest ? .5 * hump(hour, 6.5, 10, 17, 21.5) : max(.3 * hump(hour, 6, 7.5, 16, 18), .6 * hump(hour, 17, 19.2, 20.6, 22));
  return busy * (winter(day) ? .7 : 1);
}
