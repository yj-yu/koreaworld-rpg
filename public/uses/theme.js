// What the player can do at the places that public/grounds draws outside Seoul: throw a ball, run a lap, putt, swing, rest, ride down, take the driving test.
// A theme of public/countryside that draws nothing by itself: it wakes life.js outside Seoul and puts it to sleep again.
//   life.js which places are near    kinds.js the table of them    kit.js, hud.js, charge.js, moves.js shared by all    one folder for each sort, rules apart from screens
import { life } from './life.js';

export const id = 'uses';
export const R = 1;

export function sites(_, x, z, r, env) {
  life.tick(env);
  return [];
}
export const away = () => {
  life.stop();
  return [];
};
export function* build() {}
