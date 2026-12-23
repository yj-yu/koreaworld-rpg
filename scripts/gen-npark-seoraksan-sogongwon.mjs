// Seoraksan Sogongwon: the one-pillar gate of Sinheungsa that spans the valley path, with its paved forecourt.
import { C, Kit, capWall, hash, isMain, mul } from './gen-yangyang-naksansa-uisangdae.mjs';

if (isMain(import.meta.url)) {
  const k = new Kit(17), PX = 2.75;
  // Forecourt of split granite, flush with the path
  for (let i = -6; i < 6; i++) for (let j = -3; j < 3; j++) { const g = .018, o = (j & 1) * .4 - .2, y = .02 + .015 * hash(i, j); k.face([[i * .8 + g + o, y, j * .9 + .9 - g], [i * .8 + .8 - g + o, y, j * .9 + .9 - g], [i * .8 + .8 - g + o, y, j * .9 + g], [i * .8 + g + o, y, j * .9 + g]], k.v(C.stone, .16)); }
  k.box(-5.3, 5.3, -2.4, 0, -2.6, 2.6, mul(C.gravel, .6), { skip: 'b' });
  for (const s of [-1, 1]) k.box(s * 5.3 - .14, s * 5.3 + .14, -.5, .02, -2.6, 2.6, mul(C.stone, 1.1), { skip: 'b' });
  // Two great posts on tall turned stones, tied front and back by slim props
  const top = 5.25;
  for (const s of [-1, 1]) {
    k.box(s * PX - .85, s * PX + .85, -.4, .24, -.85, .85, C.stone, { skip: 'b' });
    k.post(s * PX, 0, [[.24, .78, .75], [.42, .82], [.95, .72, 1.1], [1.05, .62, 1.15]], 14, C.stone, { cap: true });
    k.post(s * PX, 0, [[1.03, .5, .7], [2.4, .53], [top - .9, .46], [top - .85, .46, .55], [top, .44, .5]], 16, C.red);
    for (const z of [-2.15, 2.15]) { k.post(s * (PX + .75), z, [[-.1, .3, .8], [.42, .24, 1.1]], 8, C.stone, { cap: true }); k.post(s * (PX + .75), z, [[.4, .14, .8], [top + .62, .115]], 8, C.red); k.beam([s * (PX + .75), 2.6, z], [s * PX, 2.6, 0], .14, .2, C.jade, { top: true }); }
    // carved wing brace on both sides of the post
    for (const [u, w] of [[-s, 1.15], [s, .85]]) for (const z of [-.06, .06]) k.face([[s * PX + u * .42, top - .42, z], [s * PX + u * (.42 + w), top - .42, z], [s * PX + u * (.42 + w * .6), top - .7, z], [s * PX + u * .55, top - 1.35, z], [s * PX + u * .42, top - 1.5, z]], C.jadeLight, { n: [0, 0, z] });
  }
  k.box(-PX - 1.1, PX + 1.1, top - .42, top - .02, -.2, .2, C.jade, { lo: .6, skip: '' });
  k.box(-PX - .5, PX + .5, top - .86, top - .54, -.14, .14, C.red, { lo: .6, skip: '' });
  for (let i = 0; i < 7; i++) for (const z of [-1, 1]) { const x = -PX + .75 + i * (PX * 2 - 1.5) / 6; k.at(x, top - .22, 0, z > 0 ? 0 : Math.PI, () => { k.face([[-.3, 0, .215], [0, -.16, .215], [.3, 0, .215], [0, .16, .215]], i % 2 ? C.ochre : C.blue); k.face([[-.14, 0, .225], [0, -.08, .225], [.14, 0, .225], [0, .08, .225]], C.cream); }); }
  k.box(-PX - 1.25, PX + 1.25, top, top + .2, -.42, .42, C.red, { lo: .6, skip: '' });
  // Dense stepped bracket work
  for (let i = 0; i < 9; i++) for (const s of [1, -1]) k.bracket(-PX - 1 + i * (PX + 1) / 4, top + .2, s * .3, s > 0 ? 0 : Math.PI, 4, 1.02);
  for (const s of [1, -1]) for (const z of [-.22, .22]) k.bracket(s * (PX + 1.1), top + .2, z, s * Math.PI / 2, 3, 1.05);
  k.box(-PX - 1.05, PX + 1.05, top + .2, top + 1.35, -.24, .24, C.redDark, { skip: 't' });
  k.plaque(0, top - .12, .62, 2.5); k.plaque(0, top - .12, -.62, 0.01);
  k.roof({ W: 5.05, D: 3.55, y: top + 1.32, H: 2.35, R: 3.45, tg: .42, lift: .62, pitch: .3, rows: 6, px: PX + 1.55, pz: 1.45, plate: top + 1.42, step: .36, dbl: true, brick: false });
  for (const s of [-1, 1]) k.lantern(s * 1.35, top - .9, 0, 1.1);
  // Side walls stop short of the path verge
  for (const s of [-1, 1]) { const a = [s * 4.15, 0], b = [s * 8.4, -.5]; capWall(k, s > 0 ? a : b, s > 0 ? b : a, -.1, 1.65, { th: .6, buried: 2.4, rows: 6, len: .7 }); }
  // Trail boards beside the forecourt
  k.at(-6.9, 0, 7.8, .6, () => { for (const x of [-1, 1]) k.box(x - .07, x + .07, -.3, 2.1, -.07, .07, C.woodOld, { skip: 'b' }); k.box(-1.1, 1.1, .75, 1.9, -.05, .05, mul(C.woodOld, 1.4), { skip: '' }); k.face([[-.95, .85, .06], [.95, .85, .06], [.95, 1.8, .06], [-.95, 1.8, .06]], [.18, .3, .18]); for (let i = 0; i < 4; i++) k.face([[-.8, 1.55 - i * .17, .07], [.8 - i * .2, 1.55 - i * .17, .07], [.8 - i * .2, 1.6 - i * .17, .07], [-.8, 1.6 - i * .17, .07]], C.cream); k.beam([-1.2, 2.1, 0], [1.2, 2.1, 0], .5, .08, C.woodOld, { top: true, far: true }); });
  [[7.4, 4.2, 10.5, 3], [-7.2, 3.4, 9.5, 5], [7.8, -5, 11, 9], [-7.6, -5.2, 10, 14]].forEach(([x, z, h, seed]) => k.pine(x, 0, z, { h, lean: .9, dir: seed, r: .27, pads: 9, spread: 2.5, seed, sink: 2.2 }));
  console.log(k.count()); await k.save('npark-seoraksan-sogongwon');
}
