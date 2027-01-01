// What a zoo animal does at an hour and in a weather. Pure rules, tested by tests/gardens-zoo.mjs.
// The day: they are let out half an hour before the gate opens and go in for the night when it closes (the tigers of Baekdudaegan come out between 9 and 9:40 h
// and are back in at 17 h: seoul.co.kr 20180601500042). In frost the kinds of warm countries stay in, see species.js.
// ESTIMATED: the shares that lie. Big cats and wolves are about in the cool of the morning and late in the afternoon and sleep at noon; in the heat everybody lies in
// the shade, in rain the cats and the ostriches look for a roof and the others go on feeding.
import { hoursToday, shut } from '../calendar.js';

const { abs, max, min } = Math;
const EARLY = .5; // hours before opening
const CALM = {
  tiger: .6, lion: .8, lioness: .7, leopard: .75, wolf: .4, redFox: .55, brownBear: .4, blackBear: .4, elephant: 0, giraffe: .05, zebra: .1, camel: .5, bison: .45,
  llama: .35, pony: .05, sikaDeer: .35, redDeer: .35, goral: .4, barbary: .35, ostrich: .2,
};
const HUNTERS = new Set(['tiger', 'lion', 'lioness', 'leopard', 'wolf', 'redFox']);
const SHY_OF_RAIN = new Set(['tiger', 'lion', 'lioness', 'leopard', 'ostrich', 'llama']);
const HOT = 28;

/** Whether a kind is outdoors. animal: an entry of ANIMALS; on days without visitors they are let out as well */
export function isOut(place, t, animal, celsius) {
  if (celsius < (animal.cold ?? -Infinity)) return false;
  const [from, to] = hoursToday(place, t) || [9, 17];
  return t.hour >= from - EARLY && t.hour < min(to, 18);
}

/** Share of a breed that lies down */
export function resting(breed, hour, { celsius = 15, wet = false } = {}) {
  const calm = CALM[breed] ?? .25;
  const noon = max(0, 1 - abs(hour - 13.5) / 4);
  let share = calm * (HUNTERS.has(breed) ? .3 + .85 * noon : .5 + .5 * noon);
  if (celsius > HOT) share = max(share, calm && min(.9, share + .35));
  if (wet) share = SHY_OF_RAIN.has(breed) ? max(share, .75) : share * .6;
  return min(1, share);
}

/** { lie, down, run } as doing() of countryside/animals/calendar.js. draw: a fixed number of the animal */
export function zooDoing(breed, draw, hour, air) {
  if (draw < resting(breed, hour, air)) return { lie: 1, down: 0, run: 0 };
  const feeds = HUNTERS.has(breed) ? .15 : .7;
  return { lie: 0, down: draw * 7 % 1 < feeds ? 1 : 0, run: 1 };
}

/** What the board of an enclosure adds to the name: nothing while the animals are out */
export function boardNote(place, t, animal, celsius) {
  if (isOut(place, t, animal, celsius)) return '';
  return !shut(place, t) && celsius < (animal.cold ?? -Infinity) && t.hour >= 9 && t.hour < 17 ? '추워서 내실에 있어요' : '내실에서 쉬어요';
}
