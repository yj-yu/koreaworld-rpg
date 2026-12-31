// The third-floor terrace has an oval rooflight and planted borders.
// All glazing and foliage below are baked, including the night wash.
import { edge, addStrut, walls, slab, mulberry32 } from '../leveled-kit.mjs';
import { panel, ash, metal, stone, shadow } from './glass.mjs';

function eye(L, y) {
  const { b, d } = L, n = 32;
  const p = (i, gain, lift) => {
    const t = i * Math.PI * 2 / n;
    return [-2.3 + 21.2 * gain * Math.cos(t), y + lift, 43.42 + 8.6 * gain * Math.sin(t)];
  };
  const band = (k, i, f1, f2, r, s, tone) =>
    k.pushQuad(0, p(i, f1, r), p(i, f2, s), p(i + 1, f2, s), p(i + 1, f1, r), tone);
  for (let i = 0; i < n; i++) {
    band(b, i, 1, 1, 0, .89, ash);
    L.foyer(b, [p(i, 1, .89), p(i, 1, 3.86), p(i + 1, 1, 3.86), p(i + 1, 1, .89)], i % 2 ? 4 : 6, 0x97b0b5);
    band(b, i, 1, 1, 3.86, 4.12, stone);
    band(b, i, 1, .57, 4.12, 5.22, 0x76a5b1);
    addStrut(b, p(i, 1.012, .8), p(i, 1.012, 4.21), .086, stone);
    addStrut(d, p(i, 1.012, 4.17), p(i + 2, .57, 5.32), .082, metal);
    addStrut(d, p(i, 1.012, 4.17), p(i - 2, .57, 5.32), .082, stone);
    L.light(b, [p(i, .57, 5.26), p(i, .52, 5.26), p(i + 1, .52, 5.26), p(i + 1, .57, 5.26)], 'pearl');
    b.pushTri(0, p(i, .58, 5.22), p(i + 1, .58, 5.22), p(0, 0, 5.57), 0x607c8c);
  }
}

export function garden(L, plan, y) {
  const { b, d } = L, rand = mulberry32(48821);
  slab(b, plan, y, 0xb9b0a0);
  const line = (a, c, e, f) => edge([a, c], [e, f]);
  const beds = [line(-68, 48, -32, 51), line(24, 47, 55, 47),
    line(-72, 54, -38, 58), line(29, 57, 61, 54)];
  for (const e of beds) {
    const { len, p } = e;
    e.bar(b, 0, len, y, y + .6, -1.45, 1.45, 0x69764f);
    e.quad(b, 0, len, y, y + .6, -1.45, stone);
    L.light(d, panel(e, 0, len, y + .05, y + .24, 1.52), 'lobby');
    // Beige plumes over sage-green foliage, with a variable crest.
    for (let s = .21; s < len; s += .36) {
      const x = s + rand() * .26, v = rand() * 2.2 - 1.1, high = .95 + rand() * .8;
      d.pushTri(0, p(s - .2, y + .56, v - .3), p(s + .29, y + .56, v + .3),
        p(x + .18, y + high, v - .06), rand() < .57 ? 0xb4aa6e : 0x8e995d);
    }
  }
  walls(plan, (e, i) => {
    if (i > 5 && i < 13) return;
    e.quad(b, 0, e.len, y, y + .34, .01, stone);
    e.quad(b, 0, e.len, y + 1.13, y + 1.21, .03, metal);
    const n = Math.ceil(e.len / 2.4);
    for (let j = 0; j < n; j++) {
      const x = j * e.len / n;
      e.quad(d, x, x + .08, y, y + 1.22, .08, ash);
    }
  });
  eye(L, y);
  // Folded frames over the terrace entrance are open at the sides.
  const e = line(-27, 33, -47, 33);
  for (let i = 0; i <= 4; i++) {
    const x = i * 4.8, top = e.p(x, y + 5.6, 6);
    addStrut(d, e.p(x, y, 1), top, .15, stone);
    addStrut(d, e.p(x, y, 11), top, .15, stone);
    if (i < 4) addStrut(d, top, e.p(x + 4.8, y + 5.6, 6), .14, shadow);
  }
}
