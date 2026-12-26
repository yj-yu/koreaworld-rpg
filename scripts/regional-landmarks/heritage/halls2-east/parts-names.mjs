// Name boards with characters that the other groups have not drawn. A few straight strokes each: readable shapes, not the calligraphy.
import { bar, quad } from '../halls-chungcheong/parts-doors.mjs';
import { hanja } from '../halls-yeongnam/parts-boards.mjs';

const { sin, cos } = Math;
const MINE = {
  圓: '.06,.96 .06,.02 .94,.02 .94,.96 .06,.96|.34,.86 .34,.72 .66,.72 .66,.86 .34,.86|.2,.64 .8,.64|.3,.56 .3,.24 .7,.24 .7,.56 .3,.56|.3,.46 .7,.46|.3,.35 .7,.35|.38,.22 .24,.1|.62,.22 .76,.1',
  通: '.12,.96 .22,.84|.04,.66 .24,.66 .1,.4 .24,.18 .02,.06|.2,.16 .4,.06 1,.06|.42,.94 .88,.94 .66,.78|.56,.86 .66,.78|.42,.74 .42,.2|.42,.74 .92,.74 .92,.2 .82,.24|.42,.56 .92,.56|.42,.4 .92,.4|.67,.74 .67,.2',
  靈: '.18,.98 .82,.98|.06,.78 .06,.88 .94,.88 .94,.78|.5,.98 .5,.68|.24,.8 .38,.78|.24,.71 .38,.69|.62,.79 .76,.79|.62,.7 .76,.7|.08,.6 .08,.46 .28,.46 .28,.6 .08,.6|.4,.6 .4,.46 .6,.46 .6,.6 .4,.6|.72,.6 .72,.46 .92,.46 .92,.6 .72,.6|.08,.37 .92,.37|.5,.37 .5,.04|.3,.28 .12,.1|.24,.24 .4,.12|.7,.28 .58,.12|.72,.22 .9,.08|.02,.03 .98,.03',
  山: '.5,1 .5,.06|.1,.66 .1,.06 .9,.06 .9,.66',
};

/** Board with its lower middle at 0, y, z, its top leaning out by `lean` radians; text is read from the right. */
export function charBoard(k, text, { y, z, size = .5, lean = .3, ground = '#1d1a18', ink = '#e9e2cf', rim = '#5a2d25', edge = .1, weight = .11 } = {}) {
  const c = cos(lean), s = sin(lean), g = Object.create(k), step = size * 1.2, n = text.length, W = n * step + size * .2, H = size * 1.18;
  g.w = q => k.w([q[0], y + q[1] * c - q[2] * s, z + q[1] * s + q[2] * c]);
  g.box(-W / 2 - edge, W / 2 + edge, 0, H + 2 * edge, -.07, 0, rim, { skip: '' }); quad(g, -W / 2, W / 2, edge, H + edge, .012, ground);
  [...text].forEach((ch, i) => {
    const u = ((n - 1) / 2 - i) * step, v = edge + (H - size) / 2;
    if (!MINE[ch]) { hanja(g, ch, u, v, .026, size, ink, { w: weight }); return; }
    for (const l of MINE[ch].split('|')) l.split(' ').map(q => q.split(',').map(Number)).forEach((b, j, P) => { if (j) bar(g, u + (P[j - 1][0] - .5) * size, v + P[j - 1][1] * size, u + (b[0] - .5) * size, v + b[1] * size, size * weight * .8, .026 + j * .001, ink); });
  });
}
