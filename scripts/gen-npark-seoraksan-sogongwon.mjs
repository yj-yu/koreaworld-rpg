// Seoraksan Sogongwon: the single-bay gate of Sinheungsa beside the valley path, with its paved forecourt.
// Two red posts between short stay posts, a deep bracketed gable roof and long hanging wind boards at both ends.
import { C, Kit, hash, isMain, mul } from './gen-yangyang-naksansa-uisangdae.mjs';

if (isMain(import.meta.url)) {
  const k = new Kit(17), PX = 2.6, GOLD = [.78, .5, .09];
  // Forecourt of split granite, flush with the path
  for (let i = -6; i < 6; i++) for (let j = -3; j < 3; j++) { const g = .018, o = (j & 1) * .4 - .2, y = .02 + .015 * hash(i, j); k.face([[i * .8 + g + o, y, j * .9 + .9 - g], [i * .8 + .8 - g + o, y, j * .9 + .9 - g], [i * .8 + .8 - g + o, y, j * .9 + g], [i * .8 + g + o, y, j * .9 + g]], k.v(C.stone, .16)); }
  k.box(-5.3, 5.3, -2.4, 0, -2.6, 2.6, mul(C.gravel, .6), { skip: 'b' });
  for (const s of [-1, 1]) k.box(s * 5.3 - .14, s * 5.3 + .14, -.5, .02, -2.6, 2.6, mul(C.stone, 1.1), { skip: 'b' });
  const top = 4.8;
  for (const s of [-1, 1]) {
    // main post on a low square stone, stay posts front and back with stone knobs, boards between them
    k.box(s * PX - .42, s * PX + .42, -.4, .34, -.42, .42, C.stone, { skip: 'b', lo: .8 });
    k.post(s * PX, 0, [[.34, .34, .75], [1.6, .35], [top - .9, .31], [top - .85, .31, .55], [top, .3, .5]], 14, C.red);
    for (const q of [-1, 1]) {
      const z = q * 1.2;
      k.box(s * PX - .32, s * PX + .32, -.4, .3, z - .32, z + .32, C.stone, { skip: 'b', lo: .8 });
      k.box(s * PX - .19, s * PX + .19, .3, 2.75, z - .19, z + .19, C.red, { lo: .75 });
      k.post(s * PX, z, [[2.75, .1], [2.82, .17], [2.96, .21, 1.15], [3.1, .16, 1.2], [3.2, .03, 1.2]], 8, mul(C.stone, 1.5));
      k.box(s * PX - .06, s * PX + .06, .55, 2.45, Math.min(q * .3, q * 1.02), Math.max(q * .3, q * 1.02), C.red, { lo: .7, skip: 'bns' });
      for (const e of [-1, 1]) k.box(s * PX + (e > 0 ? .06 : -.085), s * PX + (e > 0 ? .085 : -.06), 1.15, 2.1, Math.min(q * .42, q * .92), Math.max(q * .42, q * .92), C.ochre, { skip: e > 0 ? 'w' : 'e' });
    }
    // carved wing brace under the beam, inside and out
    for (const [u, w] of [[-s, .95], [s, .7]]) for (const z of [-.06, .06]) k.face([[s * PX + u * .28, top - .86, z], [s * PX + u * (.28 + w), top - .86, z], [s * PX + u * (.28 + w * .55), top - 1.06, z], [s * PX + u * .42, top - 1.55, z], [s * PX + u * .28, top - 1.9, z]], C.jadeLight, { n: [0, 0, z] });
  }
  k.box(-PX - .95, PX + .95, top - .46, top - .02, -.2, .2, C.jade, { lo: .6, skip: '' });
  k.box(-PX - .4, PX + .4, top - .9, top - .56, -.14, .14, C.red, { lo: .6, skip: '' });
  for (let i = 0; i < 7; i++) for (const z of [-1, 1]) { const x = -PX + .75 + i * (PX * 2 - 1.5) / 6; k.at(x, top - .24, 0, z > 0 ? 0 : Math.PI, () => { k.face([[-.3, 0, .215], [0, -.17, .215], [.3, 0, .215], [0, .17, .215]], i % 2 ? C.ochre : C.blue); k.face([[-.14, 0, .225], [0, -.08, .225], [.14, 0, .225], [0, .08, .225]], C.cream); }); }
  k.box(-PX - 1.05, PX + 1.05, top, top + .2, -.42, .42, C.red, { lo: .6, skip: '' });
  // Dense stepped bracket work
  for (let i = 0; i < 7; i++) for (const s of [1, -1]) k.bracket(-PX - .75 + i * (PX + .75) / 3, top + .2, s * .3, s > 0 ? 0 : Math.PI, 4, 1.02);
  k.box(-PX - .9, PX + .9, top + .2, top + 1.35, -.24, .24, C.redDark, { skip: 't' });
  // Long black name board with gilt strokes, tipped forward under the front eave
  k.at(0, top + .62, 1.62, 0, () => {
    const L = (x0, x1, y0, y1, o, c) => { const z = y => .1 + .22 * y + o; k.face([[x0, y0, z(y0)], [x1, y0, z(y0)], [x1, y1, z(y1)], [x0, y1, z(y1)]], c); };
    k.box(-2.1, 2.1, -.5, .5, -.1, -.02, C.black, { skip: '' }); L(-2.1, 2.1, -.52, .52, 0, C.ochre); L(-2.03, 2.03, -.46, .46, .012, C.black);
    for (let i = 0; i < 5; i++) { const x = 1.5 - i * .72, h = hash(i, 7); for (const [a, b, c, d] of [[-.24, .24, .2, .26], [-.03, .03, -.3, .32], [-.2, .2, .02, .07], [-.24, -.19, -.28, .1 + h * .1], [.18, .23, -.28, .05 + h * .15], [-.22, .22, -.2 - h * .08, -.15 - h * .08]]) L(x + a, x + b, c, d, .02, GOLD); }
  });
  const W = 5.15, D = 3.6, y = top + 1.3, H = 2.3, px = W - .42;
  k.roof({ W, D, y, H, tg: .42, lift: .5, pitch: .3, rows: 5, px, pz: 1.45, plate: top + 1.4, step: .42, dbl: true, gable: 'matbae', seg: 10 });
  // Hanging wind boards: weathered planks that follow the verge and end in a curve well below the eave
  const f = t => y + H * (.58 * t + .42 * t * t), N = 10, foot = z => y - 1.95 + 1.1 * (Math.abs(z) / 2.9) ** 2.2;
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    const x = s * (px + .14) + e * .04, n = [e, 0, 0];
    for (let i = 0; i < N; i++) {
      const a = -2.9 + 5.8 * i / N, b = a + 5.8 / N - .02, u = z => f(1 - Math.abs(z) / D) - .2, c = k.v([.15, .125, .105], .18);
      k.face([[x, foot(a), a], [x, foot(b), b], [x, u(b), b], [x, u(a), a]], [mul(c, .8), mul(c, .8), c, c], { n });
      if (e === s) { const r = x + s * .035; k.face([[r, foot(a) - .03, a], [r, foot(b) - .03, b], [r, foot(b) + .13, b], [r, foot(a) + .13, a]], C.red, { n }); }
    }
  }
  console.log(k.count()); await k.save('npark-seoraksan-sogongwon');
}
