// Name boards in Chinese characters and the verse boards on the columns. The names are documented, the strokes are simplified by hand.
import { strip } from './parts-doors.mjs';

const G = {
  大: '0,.62 1,.62|.5,1 .46,.6 .05,0|.5,.6 .95,0',
  雄: '0,.78 .46,.78|.27,1 .2,.6 0,.2|.27,.5 .1,.15 .42,.2|.62,1 .5,.65|.58,.78 .58,0|.76,1 .8,.84|.58,.8 1,.8|.58,.55 .95,.55|.58,.3 .95,.3|.58,.05 1,.05|.78,.8 .78,.05',
  殿: '.08,.95 .5,.95 .5,.76 .08,.76|.08,.95 .08,.4 0,0|.15,.56 .52,.56|.12,.3 .56,.3|.25,.66 .25,.3|.41,.66 .41,.3|.25,.2 .13,0|.41,.2 .52,0|.6,.55 .66,.95 .88,.95 .88,.62 1,.6|.62,.42 .92,.42 .58,0|.66,.34 1,0',
  光: '.5,1 .5,.55|.2,.9 .3,.65|.8,.9 .7,.65|0,.55 1,.55|.38,.55 .32,.2 .05,0|.62,.55 .62,.08 .95,.08 .95,.25',
  極: '0,.7 .36,.7|.18,1 .18,0|.18,.65 0,.3|.18,.65 .34,.45|.42,.95 1,.95|.7,.95 .7,.3 .6,.22|.45,.42 .45,.7 .59,.7 .59,.42 .45,.42|.8,.7 1,.7 .8,.35|.82,.6 1,.35|.4,.06 1,.06',
  樂: '.38,.55 .38,.95 .62,.95 .62,.55 .38,.55|.38,.75 .62,.75|.2,1 .06,.8 .27,.75 .04,.52 .3,.55|.82,1 .72,.8 .93,.75 .7,.52 .97,.55|0,.38 1,.38|.5,.52 .5,0|.45,.35 .08,.02|.55,.35 .92,.02',
  羅: '.1,.75 .1,1 .9,1 .9,.75 .1,.75|.37,1 .37,.75|.63,1 .63,.75|.25,.7 .08,.52 .32,.48 .06,.28 .4,.3|.24,.3 .24,0|.1,.18 .04,.02|.38,.18 .44,.02|.6,.7 .5,.45|.58,.5 .58,0|.58,.55 1,.55|.58,.36 .95,.36|.58,.19 .95,.19|.58,.02 1,.02|.78,.55 .78,.02',
  漢: '.03,.95 .18,.82|0,.65 .14,.55|.02,.05 .2,.35|.3,.9 1,.9|.5,1 .5,.76|.8,1 .8,.76|.42,.52 .42,.72 .88,.72 .88,.52 .42,.52|.65,.78 .65,.26|.35,.38 .95,.38|.28,.24 1,.24|.62,.24 .28,0|.68,.24 1,0',
  崇: '.5,1 .5,.76|.15,.92 .15,.75 .85,.75 .85,.92|.5,.7 .5,.62|.05,.45 .05,.6 .95,.6 .95,.45|.25,.45 .75,.45|.12,.3 .88,.3|.5,.3 .5,0 .4,.04|.28,.2 .12,.03|.72,.2 .88,.03',
  烈: '.05,.95 .52,.95|.3,.95 .06,.62|.2,.8 .48,.8 .34,.5 .08,.3|.2,.62 .32,.55|.68,.92 .68,.5|.93,1 .93,.32 .8,.36|.1,.2 .03,.02|.38,.2 .4,.02|.62,.2 .67,.02|.88,.2 .98,.02',
  堂: '.5,1 .5,.8|.25,.95 .32,.83|.75,.95 .68,.83|.05,.6 .05,.76 .95,.76 .95,.6|.3,.42 .3,.62 .7,.62 .7,.42 .3,.42|.2,.25 .8,.25|.5,.42 .5,.02|.02,.02 .98,.02',
};

/** Characters in a wall frame, right to left as written. size = height of one, lean = how far the top stands out per metre. */
export function hanja(f, text, x, y, z, size, c, { lean = 0, w = .1, gap = .22 } = {}) {
  const n = text.length, step = size * (1 + gap);
  [...text].reverse().forEach((ch, i) => {
    const ox = x + (i - (n - 1) / 2) * step - size / 2;
    for (const l of G[ch].split('|')) {
      const p = l.split(' ').map(q => { const [u, v] = q.split(',').map(Number); return [ox + u * size, y + v * size]; });
      for (let j = 0; j + 1 < p.length; j++) { const g = lean ? leaning(f, y, lean) : f; strip(g, p[j], p[j + 1], size * w, z, c); }
    }
  });
}
// The frame f with points moved out by lean for every metre above y.
const leaning = (f, y, lean) => ({ poly: (P, c, b) => f.poly(P.map(([u, v, d]) => [u, v, d + (v - y) * lean]), c, b) });

/** Name board under the eave: x, y its lower middle, z its face. */
export function nameBoard(f, text, { x = 0, y, z, size = .5, ground = '#1d1a18', ink = '#e9e2cf', frame = '#3a2a20', lean = .28 } = {}) {
  const W = text.length * size * 1.22 + size * .3, H = size * 1.4, g = leaning(f, y, lean), e = size * .14;
  const R = (x0, x1, y0, y1, d, c) => g.poly([[x + x0, y0, d], [x + x1, y0, d], [x + x1, y1, d], [x + x0, y1, d]], c);
  R(-W / 2 - e, W / 2 + e, y - e, y + H + e, z, f.v(frame)); R(-W / 2, W / 2, y, y + H, z + .02, ground);
  g.poly([[x - W / 2 - e, y - e, z - .08], [x + W / 2 + e, y - e, z - .08], [x + W / 2 + e, y - e, z], [x - W / 2 - e, y - e, z]], frame);
  for (const s of [-1, 1]) { const u = x + s * (W / 2 + e), P = [[u, y - e, z], [u, y - e, z - .08], [u, y + H + e, z - .08], [u, y + H + e, z]]; g.poly(s > 0 ? P : P.reverse(), frame); }
  hanja(f, text, x, y + H * .5 - size / 2, z + .035 + size * .2 * lean, size, ink, { lean });
}

/** Narrow verse board hung on a column of radius r: six groups of strokes stand for the characters, which cannot be read in the photographs. */
export function verse(f, x, d, y0, y1, { ground = '#ece8dc', ink = '#23201d', w = .24, tip = null } = {}) {
  const g = f.at(x, d);
  g.box(-w / 2, w / 2, y0, y1, -.05, 0, ground, { skip: 'n' });
  if (tip) for (const [a, b] of [[y0, y0 + .16], [y1 - .16, y1]]) g.poly([[-w / 2, a, .004], [w / 2, a, .004], [w / 2, b, .004], [-w / 2, b, .004]], tip);
  const n = 6, a = y0 + (tip ? .22 : .1), h = (y1 - y0 - (tip ? .44 : .2)) / n, s = w * .32, r = f.rng;
  for (let i = 0; i < n; i++) {
    const y = a + h * (i + .5), q = (r() - .5) * h * .5;
    strip(g, [-s, y + q], [s, y + q + .02], .026, .008, ink); strip(g, [(r() - .5) * s, y + h * .36], [(r() - .5) * s * 1.6, y - h * .34], .028, .01, ink); strip(g, [-s * r(), y - h * .1], [s, y - h * (.1 + .24 * r())], .024, .012, ink);
  }
}
