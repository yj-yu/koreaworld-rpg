import { edge, slab, walls } from '../leveled-kit.mjs';
import { charcoal, panel, pearl, steel } from './windows.mjs';
import { foyer } from './foyer.mjs';

const porcelain = 0xe0ded9, grey = 0xafb7be, slate = 0x6a7a8d;

// Offset service enclosure and a low parapet on the lake side.
// Keep the notch at the northeast end open on every floor.
function roof(L, plan, e, low, top) {
  const { b, d } = L;
  const ring = points => points.map(([u, v]) => [u * e.dx - v * e.dz, v * e.dx + u * e.dz]);
  const cap = ring([[-12.1, -12.4], [12.7, -12.4], [12.7, -8.1],
    [6.3, -8.1], [6.3, 10.6], [-12.1, 10.6]]);
  const room = ring([[-8.8, -9.4], [3.2, -9.4], [3.2, 3.8], [-8.8, 3.8]]);
  slab(b, plan, low, steel);
  walls(plan, ({ len, quad }, i) => {
    const h = i === 5 || i === 4 ? top - 5.2 : low + 1.5;
    quad(b, 0, len, low, h, 0, i < 2 ? grey : porcelain);
    quad(b, 0, len, h - .19, h + .09, .16, steel);
    if (i === 4) {
      for (let j = 0; j < 3; j++) {
        const x = len * (.32 + .14 * j);
        quad(b, x, x + 2.4, low + .85, h - .77, .14, charcoal);
        for (let n = 0; n < 4; n++) {
          const y = low + 1.2 + n * .49;
          quad(d, x, x + 2.4, y, y + .11, .25, grey);
        }
      }
    }
  });
  walls(cap, (f, i) => {
    const { len, quad, bar } = f;
    const h = top - (i === 0 ? 1.15 : 2.11);
    quad(b, 0, len, low, h, 0, i === 3 ? slate : grey);
    quad(b, 0, len, h - .29, h, .1, porcelain);
    if (len > 8) {
      const n = Math.ceil(len / 2.5);
      for (let j = 0; j < n; j++) {
        const x = len / n * j, y = x + len / n;
        quad(b, x + .18, y - .18, low + 2, low + 6.53, .1, slate);
        bar(d, x, x + .17, low + 1.2, h, 0, .27, porcelain);
        for (let k = 0; k < 5; k++) {
          const at = low + 2.22 + k * .94;
          quad(d, x + .07, y - .07, at, at + .21, .18, steel);
        }
      }
    }
    if (i === 0 || i === 4) {
      for (const s of [.04, .96]) L.light(b, panel(f, len * s - .12, len * s + .12, h - .18, h + .14, .17), 'red');
    }
  });
  walls(room, ({ quad, len }) => {
    quad(b, 0, len, low, top, 0, porcelain);
    quad(b, 0, len, top - .27, top, .15, grey);
  });
  slab(b, room, top, grey);
}

export function ochangTower(L, site) {
  const { plan, top } = site, { b, d, room, rows } = L;
  const deck = 10.2, peak = top - 10, step = (peak - deck) / rows;
  walls(plan, (e, index) => {
    const { len, bar, quad } = e;
    const n = [2, 4, 4, 6, 6, 2][index];
    const core = index === 4 || index === 3;
    const outer = index === 0 || index === 5;
    foyer(L, e, index, site, deck);
    const tone = core ? 0xe4ecf8 : 0xffffff;
    for (let j = 0; j < n; j++) {
      const w = len / n, x = j * w, a = x + .21, t = x + w - .21;
      const narrow = (core && j === 3) || (index === 1 && j === 1);
      const k = j === 0 || j === n - 1 ? grey : j % 2 ? porcelain : 0xcbd0d5;
      quad(b, x, x + w, deck, peak, 0, k);
      const off = outer ? .15 : j % 2 ? .11 : .23;
      if (narrow) {
        for (let i = 0; i < 2; i++) {
          const q = a + .63 + i * (w - 2) / 2;
          room(b, e, index * 8 + i + 6, q, q + .73, deck, peak, tone, off);
        }
      } else {
        const m = outer && j ? .76 : .23;
        room(b, e, index * 8 + j, a + m, t - m, deck, peak, tone, off);
        if (j % 2 === 0 && !outer)
          quad(d, x + w / 2 - .14, x + w / 2 + .14, deck, peak, off + .11, pearl);
      }
      if (j % 2 || outer) bar(b, x, x + .37, deck, peak, 0, .56, porcelain);
      else quad(b, x, x + .21, deck, peak, .4, slate);
      if (core && j === 1) {
        bar(b, t - .33, t + .13, deck, peak, .18, .87, porcelain);
        quad(d, a, a + .19, deck, peak, .57, charcoal);
      }
      for (let i = 1; i < rows; i++) {
        if (i % 7 === 0 || (i > 11 && i < rows - 6 && (j % 2 === 0 || narrow || outer))) continue;
        const y = deck + i * step;
        quad(d, a, t, y - .35, y + .17, off + .085, k);
      }
    }
    // Groups of seven apartments read as a continuous white frame at a distance.
    for (let i = 0; i < rows; i += 7) {
      const y = deck + i * step;
      quad(b, 0, len, y, y + .46, .66, porcelain);
      quad(d, 0, len, y - .16, y, .65, grey);
      if (i <= 14) bar(d, 0, len, y, y + .12, 0, .7, grey);
    }
    quad(b, 0, len, peak - .81, peak, .53, porcelain);
  });
  const e = edge(plan[4], plan[5]);
  roof(L, plan, e, peak, top);
  const angle = Math.PI / 4 + Math.atan2(e.dz, e.dx);
  return [
    ['f', 0, -7, 0, 20.4, 21, 20.4, 21, peak + 7, 4, angle, grey],
    ['f', -2, peak, -2, 16, 16, 16, 16, 8, 4, angle, porcelain],
    ['f', -3, top - 2, -3, 9.1, 9.1, 9.1, 9.1, 2, 4, angle, steel],
  ];
}
