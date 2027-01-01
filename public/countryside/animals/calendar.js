// Where the animals are by the season and the hour, and what they do there. Pure rules.
//   Sheep of Daegwallyeong graze from the middle of May to the end of October and live in the barn in winter (ktriptips.com/kor/tourspot/129263).
//   Horses of the Jeju horse pasture are there from April to the middle of November (travel page of the pasture, place/11764 of the guide 여기유); the herd is put out in the middle
//     of April (festival of 18 April 2026). The stud farm at Gyorae shows its horses from 10 April to 29 November (Sports Kyunghyang, 10 April 2026).
//   Hanwoo of the research centre in Daegwallyeong go out at the end of May and are back in the barns at the end of October (Kukinews, 29 May 2025).
//   ESTIMATED: goats and Jeju black cattle, which stay out longer in the mild south, all hours of the day, and how many lie at a time.
import { safariDoing } from './safari/hours.js';
import { zooDoing } from '../../gardens/zoo/behaviour.js';
import { airNow } from '../../gardens/weather.js';
import { sunTimes } from '../../lib/sun-times.js';

const { max, min } = Math;

/** Day of the year, 0 for the first of January */
const on = (month, date) => [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][month - 1] + date - 1;

/** First and last day on the pasture */
export const SEASON = {
  sheep: [on(5, 15), on(10, 31)],
  horse: [on(4, 15), on(11, 15)],
  racer: [on(4, 10), on(11, 29)],
  hanwoo: [on(5, 29), on(10, 31)],
  dairy: [on(5, 10), on(10, 31)],
  heugu: [on(4, 20), on(11, 20)],
  goat: [on(3, 25), on(11, 30)],
};
/** They sleep on the pasture as well */
const NIGHTS_OUT = ['horse', 'heugu'];

export const grazing = (breed, day) => !!SEASON[breed] && day >= SEASON[breed][0] && day <= SEASON[breed][1];

/** Whether a herd is out on the pasture now, or home in its yard. sun: { rise, set } in hours */
export function outside(breed, day, hour, sun) {
  if (!grazing(breed, day)) return false;
  return NIGHTS_OUT.includes(breed) || (hour > sun.rise + .6 && hour < sun.set - .4);
}

/** Share of a herd that lies and chews, 0 to 1: most at night, many after noon, few when the grass is wet with dew in the morning */
export function lying(breed, hour, sun) {
  if (hour < sun.rise - .4 || hour > sun.set + .8) return breed === 'horse' || breed === 'racer' ? .25 : .85; // horses sleep on their feet
  const noon = max(0, 1 - Math.abs(hour - 13.5) / 2.5);
  const most = { horse: .08, racer: .05, sheep: .5, goat: .4, dog: .55, calf: .6 }[breed] ?? .45;
  return min(1, .06 + most * noon);
}

/** Light enough to see grain: hens go to roost at sunset and come down at dawn */
export const henTime = (hour, sun) => hour > sun.rise - .1 && hour < sun.set + .1;
/** Cats sit on the doorstep in the sun of the morning and wait there in the evening */
export const catTime = (hour, sun) => (hour > sun.rise + 1 && hour < 11.5) || (hour > 15.5 && hour < sun.set + 1.5);
/** Cattle at the rails are fed in the morning and in the evening */
export const feeding = hour => (hour > 6.3 && hour < 8.6) || (hour > 16.3 && hour < 18.6);

/**
 * What an animal does: { lie, down, run }. lie and down 0 to 1, run: whether it walks about. draw: a fixed number of the animal
 * place: 'pasture', 'pen', 'rail' (behind the rails of a shed), 'yard' (hens), 'chain' (a dog), 'step' (a cat), 'park' (a dog in a dog park), 'safari' and 'zoo'
 */
export function doing({ breed, place, draw }, hour, sun) {
  const night = hour < sun.rise - .4 || hour > sun.set + .8;
  if (place === 'safari') return safariDoing(breed, draw, hour);
  if (place === 'zoo') return zooDoing(breed, draw, hour, airNow(globalThis.__game));
  if (place === 'park') return draw < .3 ? { lie: 1, down: 0, run: 0 } : { lie: 0, down: 0, run: 1 };
  if (place === 'step') return { lie: 0, down: 0, run: 0 };
  if (place === 'yard') return { lie: 0, down: 1, run: 1 };
  if (place === 'rail') return { lie: 0, down: feeding(hour) || draw < .3 ? 1 : 0, run: 0 };
  const rests = draw < lying(breed, hour, sun);
  if (rests) return { lie: 1, down: night ? .5 : 0, run: 0 };
  if (night) return { lie: 0, down: place === 'chain' ? 0 : .35, run: 0 }; // dozing on its feet
  if (place === 'chain') return { lie: 0, down: draw > .8 ? 1 : 0, run: 0 };
  // in a pen there is no grass: some pick at the hay, the others stand and chew
  if (place === 'pen') return { lie: 0, down: draw * 7 % 1 < .4 ? 1 : 0, run: 1 };
  return { lie: 0, down: 1, run: 1 };
}

/** Hours of the sun at a place of the game */
export function sunAt(x, z, day, now = Date.now()) {
  const year = new Date(now + 324e5).getUTCFullYear();
  return sunTimes(37.5665 - z / 110950, 126.978 + x / 88237.38, Date.UTC(year, 0, 1) + day * 864e5);
}
