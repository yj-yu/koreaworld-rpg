// Name boards of the offices. The names are documented or legible in the official photographs, every character is drawn by hand as
// a few straight strokes: a readable shape, not a copy of the calligraphy.
import { bar, quad } from '../halls-chungcheong/parts-doors.mjs';
import { hanja } from '../halls-yeongnam/parts-boards.mjs';

const { sin, cos } = Math;
const OWN = {
  湖: '.04,.94 .14,.84|.0,.64 .12,.56|.02,.06 .16,.36|.22,.76 .56,.76|.39,.98 .39,.48|.24,.48 .24,.16 .54,.16 .54,.48 .24,.48|.68,.94 .68,.36 .58,.02|.68,.94 .96,.94 .96,.06|.68,.66 .96,.66|.68,.4 .96,.4',
  南: '.08,.86 .92,.86|.5,1 .5,.68|.08,.02 .08,.66 .92,.66 .92,.04 .82,.08|.34,.6 .4,.48|.66,.6 .6,.48|.26,.42 .74,.42|.22,.24 .78,.24|.5,.42 .5,.04',
  第: '.18,1 .04,.8|.14,.9 .44,.9|.62,1 .5,.8|.58,.9 .94,.9|.14,.7 .84,.7 .84,.52 .16,.52 .14,.34 .9,.34 .86,.1 .74,.12|.5,.7 .5,0|.46,.32 .06,.04',
  一: '0,.5 1,.5',
  藩: '0,.88 1,.88|.32,1 .32,.78|.68,1 .68,.78|.04,.7 .14,.62|0,.48 .1,.42|.02,.04 .16,.3|.84,.76 .38,.68|.26,.54 1,.54|.62,.72 .62,.36|.58,.52 .28,.32|.66,.52 .98,.32|.36,.32 .36,0 .88,0 .88,.32 .36,.32|.36,.16 .88,.16|.62,.32 .62,0',
  高: '.5,1 .5,.9|.04,.88 .96,.88|.3,.78 .3,.62 .7,.62 .7,.78 .3,.78|.08,0 .08,.5 .92,.5 .92,.02 .82,.06|.34,.36 .34,.14 .66,.14 .66,.36 .34,.36',
  興: '.24,.96 .1,.9 .12,.36|.12,.72 .24,.72|.12,.54 .24,.54|.76,.94 .9,.94 .88,.36|.76,.72 .88,.72|.76,.54 .88,.54|.34,.36 .34,.94 .66,.94 .66,.36|.42,.8 .58,.8|.42,.66 .42,.46 .58,.46 .58,.66 .42,.66|0,.3 1,.3|.34,.2 .1,0|.66,.2 .9,0',
  衙: '.2,1 .04,.78|.24,.74 .02,.46|.14,.58 .14,0|.32,.9 .66,.9|.5,.9 .46,.68|.32,.68 .68,.68|.3,.5 .66,.5|.34,.34 .34,.12 .62,.12 .62,.34 .34,.34|.74,.86 .98,.86|.72,.6 1,.6|.88,.6 .88,.04 .78,.08',
  門: '.06,0 .06,.96 .42,.96 .42,.56 .06,.56|.06,.76 .42,.76|.94,0 .94,.96 .58,.96 .58,.56 .94,.56|.94,.76 .58,.76|.94,0 .84,.05',
  存: '.04,.8 .96,.8|.44,1 .3,.6 .02,.28|.2,.5 .2,0|.42,.58 .84,.58 .62,.42|.62,.42 .62,.02 .5,.06|.34,.32 .98,.32',
  心: '.1,.56 .04,.24|.3,.72 .32,.12 .46,.02 .78,.04 .8,.24|.5,.9 .6,.68|.82,.64 .96,.36',
};

/** Board with its lower middle at x, y, z, its top leaning out by `lean` radians. text is read from the right, size is one character. */
export function board(k, text, { x = 0, y, z, size = 0.5, lean = 0.28, ground = '#1d1a18', ink = '#e9e2cf', rim = '#5a2d25', edge = 0.1, weight = 0.1 } = {}) {
  const c = cos(lean), s = sin(lean), g = Object.create(k), step = size * 1.2, n = text.length, W = n * step + size * 0.2, H = size * 1.2;
  g.w = q => k.w([x + q[0], y + q[1] * c - q[2] * s, z + q[1] * s + q[2] * c]);
  g.box(-W / 2 - edge, W / 2 + edge, 0, H + 2 * edge, -0.07, 0, rim, { skip: '' }); quad(g, -W / 2, W / 2, edge, H + edge, 0.012, ground);
  [...text].forEach((ch, i) => {
    const u = ((n - 1) / 2 - i) * step - size / 2, v = edge + (H - size) / 2;
    if (!OWN[ch]) { hanja(g, ch, u + size / 2, v, 0.026, size, ink, { w: weight }); return; }
    for (const stroke of OWN[ch].split('|')) stroke.split(' ').map(p => p.split(',').map(Number)).forEach((b, j, P) => { if (j) bar(g, u + P[j - 1][0] * size, v + P[j - 1][1] * size, u + b[0] * size, v + b[1] * size, size * weight * 0.85, 0.026 + j * 0.001, ink); });
  });
}

/** Narrow pale boards with a column of short strokes on the front of a wall or column (verses that the photographs do not let us read). */
export function verseBoard(f, x, y0, y1, z, { w = 0.18, ground = '#c79a45', ink = '#33281d', n = 6 } = {}) {
  f.box(x - w / 2, x + w / 2, y0, y1, z, z + 0.04, ground, { skip: 'nb' });
  for (let i = 0; i < n; i++) { const y = y1 - (y1 - y0) * (i + 0.5) / n, q = w * 0.3; bar(f, x - q, y + 0.04, x + q, y + 0.05, 0.022, z + 0.046, ink); bar(f, x, y + 0.09, x - q * (i % 2), y - 0.07, 0.022, z + 0.05, ink); }
}
