import { addStrut, edge, slab, walls } from '../leveled-kit.mjs';
import { bronze, charcoal, pale, panel, pearl, steel } from './windows.mjs';
import { foyer } from './foyer.mjs';

const mint = 0x72b09f, verdigris = 0x437e7a, cap = 0x33404b;

// The cap sits above the green central core. At eye level the gap between
// the soffit and the four service walls is visible through the corner bays.
function canopy(L, { plan, top }, e, peak) {
  const { b, d } = L;
  const ring = plan.filter((_, i) => i % 4 <= 1);
  const roof = [[-14.5, -14.1], [14.5, -14.1], [14.5, 14.1], [-14.5, 14.1]]
    .map(([x, z]) => [e.dx * x - e.dz * z, e.dz * x + e.dx * z]);
  const crown = top - 7.8;
  walls(ring, ({ quad, len, p }, i) => {
    if (i % 2) quad(b, 0, len, peak, crown, 0, verdigris);
    else L.screen(b, [p(0, peak), p(0, crown), p(len, crown), p(len, peak)],
      .5, 31.5, 27, 27, 0xffffff);
    for (let j = 1; j < 6; j++) quad(d, 0, len, crown - j * .88, crown - j * .88 + .08, .11, verdigris);
    quad(b, 0, len, crown - .22, crown, .09, steel);
    if (i % 2) return;
    const n = Math.ceil(len / 2.8);
    for (let j = 0; j < n; j++) {
      const a = .32 + j * len / n, c = (j + 1) * len / n - .32;
      quad(b, a, c, peak + 1.5, peak + 2.63, .1, charcoal);
      for (let k = 0; k < 3; k++)
        quad(d, a, c, peak + 1.55 + k * .36, peak + 1.62 + k * .36, .18, steel);
    }
    // Recessed strips follow the service guard. No continuous light box.
    for (const s of [.13, .81]) L.light(d, [p(len * s, crown - .58, .18), p(len * s, crown - .32, .18),
      p(len * (s + .06), crown - .32, .18), p(len * (s + .06), crown - .58, .18)], 'pearl');
  });
  slab(b, ring, crown, charcoal);
  const underside = top - .83;
  walls(roof, (f, i) => {
    const { len, p, quad } = f;
    quad(b, 0, len, underside, top, 0, cap);
    quad(d, 0, len, top - .12, top, .074, steel);
    for (const s of [0, len * .21, len * .79]) {
      addStrut(b, p(s, peak - .24, -.34), p(s, underside, -.34), .39, cap);
    }
    const width = i % 2 ? .37 : .18;
    for (const a of [0, len * (1 - width)]) {
      quad(b, a, a + len * width, crown - .54, underside, -.11, cap);
      if (i % 2) {
        for (let j = 1; j < 8; j++) {
          const y = crown + j * .75;
          quad(d, a + .28, a + len * width - .28, y, y + .16, -.03, steel);
        }
      }
    }
    for (const s of [.04, .96]) L.light(d, panel(f, s * len - .14, s * len + .14,
      top - .63, top - .32, .09), 'red');
  });
  slab(b, roof, top, cap);
  const under = roof.map(([x, z]) => [x, underside, z]);
  L.screen(b, under, 32.5, 63.5, 27, 27, 0xffffff);
}

export function ilsanTower(L, site) {
  const { plan, top, number } = site, { b, d, room, rows } = L;
  const deck = 12.7, peak = top - 13.6, rise = (peak - deck) / rows;
  const dark = number === 102 || number === 104 || number === 106;
  const face = dark ? 0xa7836f : pale, trim = dark ? 0xbc9674 : pearl;
  walls(plan, (e, index) => {
    const { len, p, quad } = e;
    const core = index % 4 === 0, end = index % 4 === 2;
    const tone = core ? mint : face;
    foyer(L, e, index, site, deck);
    const inset = core ? .22 : end ? 1.15 : .65;
    const a = inset, c = len - inset;
    room(b, e, index, a, c, deck, peak, core ? 0xb2e1d8 : dark ? 0xfad8c1 : 0xfff5e9);
    for (const x of [0, len - inset]) quad(b, x, x + inset, deck, peak, 0, tone);
    // Stone piers end below the thin parapets on the outer wings.
    for (const x of [a, c]) {
      quad(b, x - .08, x + .08, deck, peak, .113, core ? verdigris : trim);
      addStrut(d, p(x, deck, .17), p(x, peak, .17), .105, core ? verdigris : trim);
    }
    const bayCount = core ? 3 : end ? 3 : 2;
    for (let i = 1; i < bayCount; i++) {
      const x = a + i * (c - a) / bayCount;
      const w = core ? .095 : end ? .31 : .42;
      quad(b, x - w, x + w, deck, peak, .086, tone);
      if (!core) quad(d, x - .072, x + .072, deck, peak, .18, trim);
    }
    const middle = deck + L.mid * rise;
    quad(b, 0, len, middle - .06, middle + rise + .31, .21, tone);
    quad(b, 0, len, middle + rise + .24, middle + rise + .54, .27, core ? verdigris : trim);
    if (core) {
      for (let j = 0; j < 4; j++) {
        const x = len * (.11 + j * .22);
        quad(b, x, x + len * .12, middle + .66, middle + 2.31, .28, charcoal);
      }
    } else {
      for (let j = rows - 4; j < rows; j++) {
        const y = deck + j * rise;
        quad(b, 0, len, y, y + .92, .26, trim);
      }
      quad(b, 0, len, peak - .7, peak + 1.04, .105, face);
      quad(d, 0, len, peak + .8, peak + 1.18, .16, trim);
      quad(d, 0, len, peak - .48, peak - .08, .22, bronze);
      // Terminate each warm strip at the core. Only the outer
      // corners have a short vertical return under the parapet.
      L.light(b, panel(e, 0, len, peak + .44, peak + .83, .235), 'white');
      if (end) for (const x of [0, len - .36])
        L.light(b, panel(e, x, x + .36, peak - 3.04, peak + .42, .32), 'white');
    }
    if (core || end) for (let j = 0; j < rows - 4; j++) {
      // Wider recessed centres already have extruded mullions and the
      // horizontal joints painted on every floor. Keep the fin at the
      // edge of each group and the complete run close to the street.
      if (j === L.mid || (core && j > 12 && j < rows - 8 && j % 3)) continue;
      const y = deck + rise * j;
      quad(d, 0, len, y, y + .28, .25, core ? mint : tone);
    }
  });
  slab(b, plan, peak, steel);
  const direction = edge(plan[4], plan[5]);
  canopy(L, site, direction, peak);
  // Three cheap shapes preserve the total height when the full asset unloads.
  const angle = Math.atan2(direction.dz, direction.dx);
  return [
    ['f', 0, -7, 0, 26, 25, 26, 25, top - 6, 8, angle, dark ? 0x9d877e : 0xc6b8aa],
    ['f', 0, top - 13, 0, 19, 19, 19, 19, 6, 4, angle + Math.PI / 4, mint],
    ['f', 0, top - 7, 0, 20.2, 20.2, 20.2, 20.2, 7, 4, angle + Math.PI / 4, cap],
  ];
}
