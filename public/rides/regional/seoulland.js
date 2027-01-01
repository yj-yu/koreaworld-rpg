// The Top Spin sits between the west gate and the amphitheatre. The other two sites
// use the actual Ride nodes of shared-kr-park-*.glb. No extra copy of either GLB.
import { aside } from '../../lib/aside.js';
import { about, spin, turns } from '../everland/turns.js';
import { createRegional } from './park.js';
import { pieces } from './parts.js';
import { paintCarousel } from './seoul-paint.js';
import { topSpin } from './top-spin.js';

// Align to the four banks and the two rows of saddles in scripts/gen-park-rides.mjs.
const shot = {
  kind: 'shot', name: '서울랜드 샷드롭', at: [37.43583938, 127.0205754], hero: 'seoulland-shot-drop',
  gate: [-4.7, 4.7], T: 36, stay: 34,
  seats: Array.from({ length: 24 }, (_, i) => {
    const q = about(Math.floor(i / 6) * Math.PI / 2);
    return { p: spin(q, [(i % 6 - 2.5) * .693, 1.015, 2.66]), q };
  }),
  drive(node, t, dropHeight) { node.position.y = dropHeight(t); },
};

const carousel = {
  kind: 'carousel', name: '서울랜드 빅회전목마', at: [37.43283087, 127.02002585], hero: 'seoulland-carousel',
  gate: [0, -8.8], T: 51, icon: '🎠',
  seats: [[12, 4.87, 0], [8, 3.04, .21]].flatMap(([n, r, phase]) =>
    Array.from({ length: n }, (_, i) => {
      const a = 2 * Math.PI * i / n + phase;
      return { p: spin(about(a), [-.14, 1.485 + (i % 3) * .126, r]), q: about(a + Math.PI / 2) };
    })),
  drive(node, t) {
    if (node !== this.node || node !== this.entry?.carriage) return;
    if (!this.mount) paintCarousel(this, node);
    node.rotation.y = turns(t, this.T, 2, 7);
  },
};

// https://seoulland.co.kr/tickets. Afternoon rates from 16:00, senior rate from 65.
export const seoulFare = (age, hour) => age < 3 ? 0 : (age < 13 || age >= 65 ? 43000 : age < 19 ? 46000 : 52000) - (hour >= 16 ? 7000 : 0);
export function build() {
  const model = pieces();
  topSpin.build(model);
  return model.pack();
}
const KEY = 'seoulworld-rpg:seoulland-pass';
const storage = { read: () => localStorage.getItem(KEY), write: day => localStorage.setItem(KEY, day) };
export function createSeoulLand(ctx) {
  return createRegional(ctx, [topSpin, shot, carousel], 'seoulland', seoulFare, () => aside(import.meta.url, 'build'), storage);
}
