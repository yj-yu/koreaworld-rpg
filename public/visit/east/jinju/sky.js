// Start times only, Jinju Culture and Arts Foundation, https://www.yudeung.com/events/special
// Durations, number of points and choreography are a game interpretation. No show art reused.
import { createGlow, rgb, shells } from '../glow.js';
import { program } from '../when.js';
import { sound } from '../sound.js';
import { FIRE, fires, river } from './plan.js';

export const programme = [
  { id: 'lights', from: 19 + 50 / 60, to: 20, on: d => d.y === 2026 && (d.md === '1003' || d.md === '1017') },
  { id: 'pearl', from: 20, to: 20 + 10 / 60, on: d => d.y === 2026 && d.md === '1010' },
  FIRE,
];

const N = 240;
const gold = rgb(0xffbf54, 1.7), pink = rgb(0xff5588, 1.6), jade = rgb(0x56ffe1, 1.5), white = rgb(0xfff6dc, 2);

// Five concentric strings, each with 48 equal angular steps. Keep the same order
// around the centre in both figures. The screen faces the two riverbanks.
export function formations(field, pearl) {
  for (let i = 0; i < N; i++) {
    const band = Math.floor(i / 48), a = (i % 48) * Math.PI / 24;
    const x = Math.cos(a), y = Math.sin(a), depth = (band - 2) * 2.5;
    const point = (array, along, up) => {
      const [east, south] = river(along, depth);
      array.set([east, 89 + up, south], i * 3);
    };
    // A pearl rising out of ripples, then a heart for the message night
    // or an open lotus, echoing the lanterns on the water.
    const radius = 8 + 5 * band;
    point(field.from, x * radius, y * radius);
    field.col.set(band === 4 ? gold : white, i * 3);
    if (pearl) {
      const k = 1.2 + .32 * band;
      point(field.to, k * 16 * x ** 3, k * (13 * y + 5 * Math.cos(2 * a) + 2 * Math.sin(3 * a) - Math.cos(4 * a)));
      field.col2.set(band & 1 ? white : pink, i * 3);
    } else {
      const r = radius * (1 + .32 * Math.cos(8 * a));
      point(field.to, x * r, y * r);
      field.col2.set(band < 2 ? gold : band === 4 ? jade : pink, i * 3);
    }
    field.seed.set([band / 5, .5, .5, .5], i * 4);
  }
  field.touch();
}

// Keep only the active effect. In particular, arriving on a non-show night
// and staying until tomorrow must work without rebuilding the bridge.
export function sky(K, at) {
  let field, list, popped;
  const show = { row: null, t: 0, day: null };
  function clear() {
    if (field) K.drop(field.points);
    field = list = show.row = null;
    show.t = popped = 0;
  }
  function step(S, dt, water, near) {
    const row = S.wet ? null : program(programme, S.day);
    if (row !== show.row || show.day !== S.day.n) {
      clear();
      show.day = S.day.n;
      show.row = row;
      if (!row) return;
      const origin = [at[0], water, at[1]];
      if (row === FIRE) {
        field = createGlow(K.THREE, 1440, 'burst', origin, { size: .8, reach: 320, name: 'visit-fireworks' });
        shells(field, list = fires());
        K.say('🎆 남강 위로 불꽃이 오릅니다');
      } else {
        field = createGlow(K.THREE, N, 'morph', origin, { size: 1.3, reach: 250, name: 'jinju-lights' });
        formations(field, row.id === 'pearl');
      }
      field.points.visible = true;
      K.show(field.points);
      field.points.updateMatrixWorld();
    }
    if (!field) return;
    show.t += dt;
    if (row === FIRE) {
      if (show.t >= 30) { show.t %= 30; popped = 0; }
      while (popped < list.length && list[popped][3] + list[popped][4] < show.t) {
        sound('shell', near * .8, .2);
        popped++;
      }
    } else {
      // Hold both outlines between the two flights. No per-frame buffer upload.
      const cycle = show.t % 15;
      field.U.uK.value = Math.max(0, Math.min(1, (Math.min(cycle, 15 - cycle) - 1.5) / 4));
    }
    field.U.uT.value = show.t;
  }
  return { show, step, clear };
}
