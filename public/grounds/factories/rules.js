// When there is work in a factory yard. Pure rules, from the date and hour of the game.
//   Sources: the Labour Standards Act (근로기준법), article 50: 40 hours a week, 8 a day, which most plants work from Monday to Friday. Steel, chemicals, glass and
//   large car plants go on in shifts (the flag `shift` of a row, ESTIMATED by the kind of plant and its size).
// ESTIMATED: the hours themselves, and all shares of lorries.
import { hash } from '../../nature/kit.js';

const SPELL = 3; // hours that a lorry stands before it is looked at again

/** clock: { day, hour, weekday (0 Sunday), holiday } */
export const working = ({ hour, weekday, holiday }) => !holiday && weekday > 0 && weekday < 6 && hour >= 8 && hour < 18;

/** Share of the places at docks and in the yard that hold a lorry */
export function share(clock, shift) {
  const { hour, weekday, holiday } = clock;
  if (holiday || weekday === 0) return shift ? .35 : .15;
  if (weekday === 6) return hour >= 8 && hour < 13 ? .4 : shift ? .35 : .2;
  if (working(clock)) return .75;
  return shift ? .45 : .25;
}

/** What stands on the place of a lorry: 0 nothing, 1 the trailer alone, 2 the whole lorry. Rigid lorries leave nothing behind */
export function lorryAt({ seed, shift, alone }, clock) {
  const spell = Math.floor(clock.day) * 8 + Math.floor(clock.hour / SPELL);
  if (hash(seed, spell, 71) >= share(clock, shift)) return 0;
  if (!alone) return 2;
  return hash(seed, spell, 72) < (working(clock) ? .7 : .25) ? 2 : 1;
}

/** Lamps and docks: all night where there is a night shift, else until the last ones go home */
export function lit({ shift }, clock) {
  if (shift) return true;
  const { hour, weekday, holiday } = clock;
  return !holiday && weekday > 0 && weekday < 6 && hour >= 6 && hour < 20;
}

/** The barrier stands open while people come and go */
export const open = clock => working(clock);
