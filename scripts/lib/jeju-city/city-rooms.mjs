// Guest rooms in eight two-floor frames. The upper dining room has
// a continuous blue band of glass below the sloping screen.
import { addBox, edge, slab } from '../leveled-kit.mjs';
import { pane, swatch, dark, silver, porcelain } from './hotel-glass.mjs';

export const deck = 26.35;
const roof = 83.54;
const step = (roof - deck) / 17;
const bend = i => 4.23 * (1 - ((i - 4) / 4) ** 2);
const arc = (i, rear) => [-29.6 + 4.97 * i, (rear ? -15.3 : 11.78) + bend(i)];
const stations = Array.from({ length: 9 }, (_, i) => i);
export const shaft = [...stations.map(i => arc(i, true)), ...stations.map(i => arc(i, false)).reverse()];
const crest = (i, rear) => 89 - .304 * i - (rear ? .51 : 0);

function blades(L, e, i, rear) {
  const { b, d } = L, { quad, len, p } = e;
  const left = rear ? crest(i, true) : crest(i + 1, false);
  const right = rear ? crest(i + 1, true) : crest(i, false);
  const beam = (a, c, y, z, thick, off, colour) =>
    b.pushQuad(0, p(a, y - thick, off), p(a, y, off), p(c, z, off), p(c, z - thick, off), colour);
  beam(0, len, left, right, .29, .11, silver);
  beam(len, 0, right, left, .29, -.19, dark);
  quad(b, 0, len, roof, roof + .44, .11, silver);
  for (let j = 0; j < 4; j++) {
    const a = len * j / 4, hi = left + (right - left) * (j + .5) / 4;
    quad(b, a, a + .156, roof, hi - .21, 0, silver);
    quad(d, a + .156, a, roof, hi - .21, -.18, dark);
    if (j % 2) continue;
    e.bar(d, a + .16, a + .32, roof + .24, hi - .23, -.31, .19, silver);
  }
  L.light(b, [p(.04, left - .44, .18), p(.04, left - .24, .18),
    p(len - .04, right - .24, .18), p(len - .04, right - .44, .18)], 'white');
  L.light(b, pane(e, .11, len - .12, roof + .42, roof + .63, .27), 'amber');
  if (!rear) {
    for (const t of [.09, .58]) {
      const a = len * t;
      L.light(b, pane(e, a, a + .13, roof + .57, Math.min(left, right) - .59, .34), 'white');
    }
  }
  if (i === 0 || i === 7) {
    const a = i ? len - .46 : .11;
    L.light(b, pane(e, a, a + .35, roof - .7, roof - .36, .22), 'red');
  }
}

export function guestTower(L) {
  const { b, d } = L;
  slab(b, shaft, roof, 0x7c8384);
  for (const rear of [true, false]) {
    for (let i = 0; i < 8; i++) {
      const a = arc(i, rear), c = arc(i + 1, rear);
      const e = rear ? edge(a, c) : edge(c, a);
      const { len, bar, quad } = e;
      const u = i * 4 + (rear ? 32 : 0);
      L.pane(b, pane(e, 0, len, deck, roof), u, u + 4, 0, 17);
      swatch(L, pane(e, .01, len - .01, deck, deck + 1.63, .142), 3);
      bar(b, 0, .31, deck, roof, .05, .32, porcelain);
      for (let j = 1; j < 4; j++) {
        const x = len * j / 4;
        quad(b, x, x + (j === 2 ? .2 : .115), deck, roof - step, .17, j === 2 ? silver : 0x60717d);
        quad(d, x, x + .095, roof - step, roof, .096, silver);
      }
      for (let j = 0; j <= 16; j++) {
        const y = deck + step * j;
        if (j % 2 === 0) {
          quad(b, 0, len, y, y + .39, .19, porcelain);
          quad(d, 0, len, y - .087, y, .22, 0x8e9091);
        } else quad(d, 0, len, y, y + .11, .1, dark);
      }
      blades(L, e, i, rear);
    }
  }
  for (const i of [0, 8]) {
    const a = arc(i, false), c = arc(i, true);
    const e = i ? edge(c, a) : edge(a, c);
    const { bar, quad, len } = e;
    quad(b, 0, len, deck, roof, 0, dark);
    for (const start of [.24, len - 5.67]) {
      L.pane(b, pane(e, start, start + 5.39, deck, roof, .11), i + 16, i + 20, 0, 17);
      for (let j = 0; j < 5; j++) {
        const x = start + j * 1.29;
        quad(d, x, x + .18, deck, roof, .22, silver);
      }
    }
    for (let j = 0; j <= 16; j += 2) {
      const y = deck + j * step;
      quad(b, 0, len, y, y + .35, .25, silver);
      if (j === 8 || j === 16) L.light(b, pane(e, .38, .69, y, y + .32, .28), 'red');
    }
    bar(b, 5.41, len - 5.42, deck, roof, -.18, .69, 0xcfcac3);
    for (let x = 5.77; x < len - 5.5; x += .53)
      quad(d, x, x + .22, deck, roof, .78, 0x929196);
    for (let j = 0; j < 17; j++) {
      const y = deck + step * j;
      quad(d, 5.45, len - 5.47, y, y + .089, .81, 0x655d5b);
    }
    bar(b, .02, .46, deck, roof + .18, .12, .63, porcelain);
    bar(b, len - .55, len, deck, roof + .18, .12, .63, porcelain);
  }
  addBox(b, -24, 4, roof - .15, roof + 1.16, -5.4, 6.72, silver);
  for (let j = 0; j < 4; j++) {
    const x = -22 + 6.4 * j;
    addBox(d, x, x + 5.72, roof + 1.16, roof + 1.79, -4, 4.82, dark);
    for (let z = -3.98; z < 4.74; z += .75)
      addBox(d, x + .04, x + 5.68, roof + 1.74, roof + 1.89, z, z + .2, silver);
  }
}
