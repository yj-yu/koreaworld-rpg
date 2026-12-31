import { edge, walls, slab, addStrut } from '../leveled-kit.mjs';
import { panel, ash, shadow, metal, bronze, stone, oak, blue } from './glass.mjs';

export function doors(L, e, s, t, y, height, depth, tone) {
  const { b, d } = L, { p } = e, c = (s + t) / 2, cap = y + height;
  e.quad(b, s, t, y - .45, cap, .23, shadow);
  const n = Math.max(2, Math.round((t - s) / 2.5));
  for (let i = 0; i < n; i++) {
    const l = s + i * (t - s) / n, r = s + (i + 1) * (t - s) / n;
    L.foyer(b, panel(e, l + .06, r - .06, y, cap, .32), i % 4);
    e.quad(d, (l + r) / 2 - .045, (l + r) / 2 + .045, y, cap, .37, bronze);
    if (Math.abs(c - (l + r) / 2) < 2) {
      for (const offset of [-.24, .24]) {
        const x = (l + r) / 2 + offset;
        addStrut(d, p(x, y + .7, .47), p(x, y + 1.58, .47), .045, metal);
      }
    }
  }
  // A deeper pair of glazed returns under the canopy. They use the
  // foyer's lit reveals only when the player can see into the recess.
  for (const [x, k] of [[s, 1], [t, 6]]) {
    L.foyer(d, [p(x, y, .36), p(x, cap, .36), p(x, cap, .71), p(x, y, .71)], k);
    e.quad(d, x - .06, x + .06, y - .2, cap, .73, metal);
  }
  e.quad(d, s, t, y + 2.63, y + 2.76, .38, shadow);
  e.quad(d, s, t, y + .04, y + .18, .38, metal);
  e.bar(b, s - .42, t + .42, cap, cap + .65, 0, depth, tone);
  L.light(b, panel(e, s - .37, t + .37, cap + .09, cap + .25, depth + .05), 'white');
  for (let i = 0; i < 2 * n; i++) {
    const x = s + (i + .5) * (t - s) / (n * 2);
    L.light(d, [p(x - .12, cap - .04, depth - .64), p(x + .12, cap - .04, depth - .64),
      p(x + .12, cap - .04, depth - .42), p(x - .12, cap - .04, depth - .42)], 'lobby');
  }
}

function arc(L, e, start, end) {
  const { b, d } = L, { p } = e;
  const face = t => {
    const [x, , z] = p(start + (end - start) * t, 0, .6 + 3 * (2 * t - 1) ** 2);
    return [x, z];
  };
  for (let i = 0; i < 8; i++) {
    const a = edge(face(i / 8), face((i + 1) / 8));
    const w = a.len;
    for (const [lo, hi] of [[9, 13.7], [16.4, 20]]) {
      a.quad(b, 0, w, lo, hi, 0, stone);
      a.quad(d, 0, .057, lo, hi, .035, metal);
      a.quad(d, 0, w, (lo + hi) / 2, (lo + hi) / 2 + .064, .04, metal);
    }
    L.foyer(b, panel(a, 0, w, 13.7, 16.4), i % 3 ? 7 : 4, 0x8098ac);
    L.light(b, panel(a, 0, w, 9.21, 9.51, .04), 'white');
    for (const y of [9, 20]) b.pushQuad(0, a.p(0, y), a.p(w, y), a.p(w, y, -4), a.p(0, y, -4), y === 20 ? metal : ash);
    if (i === 0 || i === 7) {
      const u = i === 0 ? 0 : w;
      b.pushQuad(0, a.p(u, 9), a.p(u, 20), a.p(u, 20, -4), a.p(u, 9, -4), stone);
    }
  }
}

export function terrace(L, { key, plan }) {
  const { b, d } = L, north = key === 'ab';
  slab(b, plan, 20, 0x849599);
  walls(plan, (e, i) => {
    const { len: w } = e;
    const front = north ? i >= 7 && i <= 9 : i < 7;
    const mall = north ? i >= 2 && i < 9 : i >= 1 && i < 9;
    const high = front ? 9 : 5;
    const face = front ? shadow : mall ? 0xc2bfbb : stone;
    e.quad(b, 0, w, -14, 20, 0, face);
    // The podium is cut into a hill. The service side continues
    // below grade with a second row of doors on the downhill pavement.
    if (w < 6) return;
    const n = Math.ceil(w / 6.75);
    for (let j = 0; j < n; j++) {
      const s = w * j / n, t = w * (j + 1) / n;
      const tone = front || j % 4 > 0 ? (j + 3 * i) % 8 : 7;
      for (let floor = -2; floor < (front ? 2 : 1); floor++) {
        if (floor === -2 && north && i >= 6 && i <= 9) continue;
        L.foyer(b, panel(e, s + .2, t - .2, floor * 4.72 + .16, floor * 4.72 + 4.35, .065),
          floor ? 5 + (i + j) % 3 : tone, floor ? 0x98acbb : 0xffffff);
      }
      e.quad(b, s, s + .38, -11, high, .15, mall ? ash : metal);
      for (const f of [.25, .5, .75]) e.quad(d, s + (t - s) * f, s + (t - s) * f + .074, -9.44, high, .15, shadow);
      if (j % 2 === 0) e.quad(d, s, s + .09, high, 20, .08, metal);
    }
    if (front) {
      if (w > 30) {
        arc(L, e, .1, w - .1);
        e.bar(b, w * .18, w * .42, 4.44, 15.3, 0, 3.7, blue);
        L.foyer(b, panel(e, w * .21, w * .39, 7.88, 9.56, 3.76), 7, 0x7f97a9);
        doors(L, e, w * .52, w * .52 + 10.8, 0, 4.18, 4.3, bronze);
      } else {
        e.quad(b, 0, w, 9, 20, .1, blue);
        L.foyer(b, panel(e, 0, w, 13.3, 16.1, .2), 4, 0x778baa);
      }
      return;
    }
    for (const y of [5, 10.1, 15, 19.48]) {
      e.quad(b, 0, w, y - .16, y + .36, .23, y === 19.48 ? stone : metal);
      if (y === 5) e.bar(d, 0, w, 4.72, 5, .08, .96, ash);
    }
    if (w < 20) return;
    for (let j = 0; j < n; j++) {
      const s = j * w / n, t = s + w / n;
      if (j % 8 < 2 && mall) {
        e.quad(b, s, t, 5, 20, .34, blue);
      } else {
        for (let k = 0; k < 3; k++) {
          L.foyer(b, panel(e, s + .28, t - .29, 6.15 + 5 * k, 8.42 + 5 * k, .14),
            (j + k) % 3 + (mall ? 3 : 5), 0x9da9b2);
        }
        e.quad(d, s, s + .13, 5, 19.44, .15, ash);
      }
    }
    for (const f of w > 110 ? [.24, .72] : [.56]) {
      const floor = (north ? i < 6 : i > 7) ? -4.72 : 0;
      const c = f * w;
      doors(L, e, c - 5.3, c + 5.3, floor, 4, 3.54, mall ? blue : oak);
    }
  });
  // Skylights and cooling grilles line the eastern service spine.
  const v = north ? edge([62, -31], [39, 64]) : edge([31, -19], [27, 69]);
  for (let j = 0; j < 5; j++) {
    const s = 3 + j * 16, t = s + 10.6, h = j % 2 ? 22.9 : 21.4;
    v.bar(b, s, t, 19.98, h, -6.5, 6.5, metal);
    v.quad(b, s, t, 19.98, h, -6.5, ash);
    for (let k = 0; k < 8; k++) {
      const x = s + .56 + 1.21 * k;
      d.pushQuad(0, v.p(x, h + .06, -5), v.p(x, h + .06, 5),
        v.p(x + .9, h + .06, 5), v.p(x + .9, h + .06, -5), j % 2 ? 0x5488a4 : shadow);
    }
  }
}
