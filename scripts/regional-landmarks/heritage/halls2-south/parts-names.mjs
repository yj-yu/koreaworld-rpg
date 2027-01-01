// Name boards of the group. The names are documented, every character is drawn by hand as a few straight strokes:
// a readable shape, not a copy of the calligraphy. Characters that the Yeongnam halls already have come from there.
import { bar, quad } from '../halls-chungcheong/parts-doors.mjs';
import { hanja } from '../halls-yeongnam/parts-boards.mjs';

const { sin, cos } = Math;
const MORE = {
  寂: '.5,1 .5,.9|.06,.72 .06,.86 .94,.86 .94,.72|.3,.72 .3,.4|.3,.58 .48,.58|.08,.4 .5,.4|.3,.4 .3,.06 .2,.1|.14,.28 .08,.12|.44,.28 .5,.14|.56,.64 .92,.64 .56,.02|.62,.46 .96,.02',
  成: '.1,.78 .94,.78|.16,.78 .14,.3 0,.02|.16,.52 .42,.52 .4,.2 .28,.24|.56,1 .6,.5 .92,.04 .98,.24|.86,.56 .44,.04|.72,.98 .84,.88',
  明: '.06,.86 .06,.24 .36,.24 .36,.86 .06,.86|.06,.55 .36,.55|.56,.95 .54,.4 .42,.02|.56,.95 .94,.95 .94,.04 .82,.08|.56,.66 .94,.66|.56,.4 .94,.4',
  倫: '.26,1 .04,.56|.16,.72 .16,0|.64,1 .3,.62|.64,1 1,.62|.5,.66 .8,.66|.4,.02 .4,.5 .92,.5 .92,.02|.4,.28 .92,.28|.57,.5 .57,.06|.74,.5 .74,.06',
  寶: '.5,1 .5,.92|.04,.76 .04,.88 .96,.88 .96,.76|.1,.72 .44,.72|.12,.6 .42,.6|.08,.48 .46,.48|.27,.72 .27,.48|.56,.74 .94,.74|.6,.6 .9,.6|.56,.48 .94,.48|.75,.74 .75,.48|.24,.4 .24,.13 .78,.13 .78,.4 .24,.4|.24,.31 .78,.31|.24,.22 .78,.22|.36,.13 .14,0|.64,.13 .88,0',
};

/** Board with its lower middle at x, y, z, its top leaning out by `lean` radians. text is read from the right, in columns of `rows`; size is one character. */
export function nameBoard(k, text, { x = 0, y, z, size = .5, lean = .28, ground = '#1d1a18', ink = '#e9e2cf', rim = '#5a2d25', edge = .12, gap = .2, weight = .12, rows = 1 } = {}) {
  const c = cos(lean), s = sin(lean), g = Object.create(k), n = Math.ceil(text.length / rows), step = size * (1 + gap), W = n * step + size * .2, H = rows * step + size * .16;
  g.w = q => k.w([x + q[0], y + q[1] * c - q[2] * s, z + q[1] * s + q[2] * c]);
  g.box(-W / 2 - edge, W / 2 + edge, 0, H + 2 * edge, -.07, 0, rim, { skip: '' });
  quad(g, -W / 2, W / 2, edge, H + edge, .012, ground);
  [...text].forEach((ch, i) => {
    const u = ((n - 1) / 2 - Math.floor(i / rows)) * step, v = edge + (H - size) / 2 + ((rows - 1) / 2 - i % rows) * step;
    if (!MORE[ch]) { hanja(g, ch, u, v, .026, size, ink, { w: weight }); return; }
    for (const l of MORE[ch].split('|')) {
      const p = l.split(' ').map(q => q.split(',').map(Number));
      for (let j = 0; j + 1 < p.length; j++) bar(g, u + (p[j][0] - .5) * size, v + p[j][1] * size, u + (p[j + 1][0] - .5) * size, v + p[j + 1][1] * size, size * weight * (n > 3 ? .75 : .9), .026 + j * .001, ink);
    }
  });
}
