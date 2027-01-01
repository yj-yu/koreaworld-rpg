// Gyeongju World. Peggy's Carousel uses the existing GLB, including its brass poles.
// The two pendulums are built together in the park worker. No island model download.
import { aside } from '../../lib/aside.js';
import { opened } from '../cycle.js';
import { about, turns } from '../everland/turns.js';
import { createRegional } from './park.js';
import { pieces } from './parts.js';
import { tornado, klake } from './pendulum.js';
import { draken } from './draken.js';

const KEY = 'seoulworld-rpg:gyeongju-pass';
const storage = { read: () => localStorage.getItem(KEY), write: day => localStorage.setItem(KEY, day) };

// Match scripts/lib/r5-parks/carousel.mjs, including the two benches in the inner row.
const peggy = {
  kind: 'peggy', name: '경주월드 페기의 캐로셀', at: [35.836149, 129.28158], hero: 'gyeongju-carousel',
  gate: [0, -7.9], T: 54, icon: '🎠',
  seats: [[4.75, 12, 1], [3.05, 8, .86]].flatMap(([r, n, size]) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i + (r < 4 ? .3 : 0)) * 2 * Math.PI / n;
      const y = r < 4 && !(i % 4) ? .96 : .48 + (1.18 + .17 * Math.sin(i * 2.1)) * size;
      // Sit just behind the pole. The benches have no pole.
      const back = y > 1 ? .14 : 0;
      return { p: [r * Math.cos(a) - back * Math.sin(a), y, r * Math.sin(a) + back * Math.cos(a)], q: about(Math.PI - a) };
    })),
  drive(node, t) { node.rotation.y = turns(t, this.T, 2, 7); },
};

// https://www.gjw.co.kr/Contents/contents.php?cmsNo=DA0300. Dec to Feb: 10:00 to 18:00.
// Use the island hours as an estimate outside winter, and weekends for the holiday tariff.
let day, date;
function kst() {
  const d = Math.floor((Date.now() + 9 * 36e5) / 864e5);
  if (day !== d) { day = d; date = new Date(day * 864e5); }
  return date;
}
const winter = () => {
  const m = globalThis.__game?.month ?? kst().getUTCMonth() + 1;
  return m === 12 || m <= 2;
};
const weekend = () => (globalThis.__game?.weekday ?? kst().getUTCDay()) % 6 === 0;
export const gyeongjuOpen = hour => winter() ? hour >= 10 && hour < 18 : opened(hour);
export const gyeongjuFare = (age, hour) => age < 3 ? 0 : age >= 60 ? 10000 :
  (hour >= (!winter() && weekend() ? 16 : 15) ? [29000, 35000, 39000] : [39000, 47000, 54000])[age < 13 ? 0 : age < 19 ? 1 : 2];

export function build() {
  const model = pieces();
  tornado.build(model);
  klake.build(model);
  draken.build(model);
  return model.pack();
}

export function createGyeongju(ctx) {
  return createRegional(ctx, [tornado, klake, peggy, draken], 'gyeongju', gyeongjuFare, () => aside(import.meta.url, 'build'), storage, gyeongjuOpen);
}
