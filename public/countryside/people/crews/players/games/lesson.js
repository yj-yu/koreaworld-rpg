// Physical education on the yard of a school: a class in rows that warms up before the teacher, or dodgeball (pigu) in two squares. A class that plays soccer
// is in soccer.js. Classes: 20.7 pupils at primary schools (Korean Educational Statistics Service, 2024, from memory: ESTIMATED), far fewer in the country.
import { hash } from '../../../../../nature/kit.js';
import { pathOf } from '../../../sport/play.js';
import { beats, clamp, meet, relax, toward } from '../script.js';

const { PI, ceil } = Math;

/** Rows of four or five, arm's length apart, the teacher before them */
export function warmUp({ pupils, seed }) {
  const row = pupils > 12 ? 5 : 4;
  const rows = ceil(pupils / row);
  const turning = hash(seed, 61) < .4;
  const people = Array.from({ length: pupils }, (_, i) => ({
    role: 'schoolkid', at: beats(() => [((i % row) - (row - 1) / 2) * 1.9, (Math.floor(i / row) - (rows - 1) / 2) * 1.8]), yaw: beats(() => PI),
    act: beats(() => (turning ? 'trunkTurn' : 'armsUp')), cycle: 3.2, delay: .12 * hash(seed, i, 62),
  }));
  return { beat: 3.2, people, balls: [], still: [{ role: 'teacher', u: 0, v: -(rows - 1) * .9 - 3.4, yaw: 0 }] };
}

/** Two squares of 8 m side by side along u. The one who has the ball throws, one of the others catches it */
export function dodgeball({ pupils, seed }) {
  const half = Math.min(9, ceil(pupils / 2));
  const spots = Array.from({ length: half * 2 }, (_, i) => {
    const side = i < half ? -1 : 1;
    return [side * (1.6 + 5.6 * hash(seed, i, 63)), 7 * (hash(seed, i, 64) - .5)];
  });
  // even beats: thrown, odd beats: caught
  const holder = [];
  for (let k = 0; k < 12; k++) {
    const side = Math.floor((k + 1) / 2) % 2;
    holder.push(k % 2 ? side * half + Math.floor(hash(seed, k, 65) * half) : holder[k - 1] ?? 0);
  }
  holder[0] = holder[11];
  const inside = (i, [u, v]) => [i < half ? clamp(u, -7.5, -.9) : clamp(u, .9, 7.5), clamp(v, -3.7, 3.7)];
  const ways = spots.map((p, i) => beats(k => inside(i, holder[k] === i && !(k % 2) ? [p[0] * .35, p[1]] : [p[0] + 1.6 * (hash(seed, i, k) - .5), p[1] + 1.6 * (hash(seed, k, i) - .5)])));
  relax(ways, 4.4, (i, k) => holder[k] === i, 1.25);
  const body = k => ways[holder[k]][k];
  const looks = beats(k => toward(body(k), k % 2 ? body(k - 1) : body(k + 1)));
  const at = beats(k => meet(body(k), looks[k], k % 2 ? 'clasp' : 'hurl'));
  const people = ways.map((w, i) => ({
    role: i < half ? 'redKid' : 'blueKid', side: +(i >= half), at: w, yaw: beats(k => (holder[k] === i ? looks[k] : toward(w[k], at[k]))), act: beats(k => (holder[k] === i ? (k % 2 ? 'clasp' : 'hurl') : 'keeperReady')), cycle: 1.4,
  }));
  return { beat: 1.7, people, balls: [{ name: 'volleyball', at, path: beats(k => (k % 2 ? pathOf('carry') : pathOf('fly', .5))) }], still: [{ role: 'teacher', u: 0, v: -5.2, yaw: 0 }] };
}
