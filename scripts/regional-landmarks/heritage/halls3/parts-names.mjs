// Name boards whose characters no other group has drawn. A few straight strokes each: readable shapes, not copies of the calligraphy.
import { bar, quad } from '../halls-chungcheong/parts-doors.mjs';
import { board as shared } from '../gwana-west/parts-names.mjs';

const { cos, sin } = Math;
const NEW = {
  延: '.62,.98 .9,.9|.72,.94 .72,.24|.5,.72 .5,.24 .98,.24|.72,.58 .94,.58|.08,.88 .34,.88 .14,.58 .34,.56 .26,.3 .02,.08|.1,.36 .34,.1 1,.02',
  壽: '.1,.93 .9,.93|.5,1 .5,.8|.2,.8 .8,.8|.08,.68 .92,.68 .92,.6|.2,.56 .7,.56|.45,.68 .45,.42|.06,.42 .94,.42|.12,.32 .12,.1 .42,.1 .42,.32 .12,.32|.5,.28 .98,.28|.82,.38 .82,.02 .7,.06|.6,.2 .68,.12',
  萬: '.04,.9 .96,.9|.3,1 .3,.8|.7,1 .7,.8|.22,.74 .22,.46 .78,.46 .78,.74 .22,.74|.22,.6 .78,.6|.5,.74 .5,.14|.08,.02 .08,.34 .92,.34 .92,.04 .82,.08|.3,.14 .72,.18|.62,.26 .74,.12',
  歲: '.5,1 .5,.8|.5,.9 .78,.9|.24,.94 .24,.8|.08,.8 .92,.8|.12,.68 .94,.68|.16,.68 .14,.3 .02,.02|.26,.54 .56,.54|.4,.54 .4,.34|.28,.34 .56,.34|.28,.24 .22,.12|.42,.34 .42,.06|.54,.24 .58,.14|.62,.76 .68,.3 .96,.02 .98,.18|.9,.52 .58,.04|.78,.78 .88,.7',
  晩: '.06,.84 .06,.2 .32,.2 .32,.84 .06,.84|.06,.52 .32,.52|.58,1 .42,.74|.54,.9 .82,.9 .7,.74|.46,.72 .46,.42 .92,.42 .92,.72 .46,.72|.68,.72 .66,.36 .4,.02|.76,.42 .76,.04 1,.04 1,.18',
  翠: '.08,.96 .44,.96 .44,.6 .36,.62|.14,.86 .28,.78|.12,.68 .36,.76|.54,.96 .92,.96 .92,.6 .84,.62|.6,.86 .74,.78|.58,.68 .84,.76|.5,.58 .5,.5|.08,.48 .92,.48|.3,.44 .1,.26|.28,.36 .44,.26|.72,.44 .54,.26|.7,.36 .92,.26|.04,.18 .96,.18|.5,.26 .5,0',
};
/** Same options as board() of ../gwana-west/parts-names.mjs, which draws the characters that are not in the list above. */
export function board(k, text, { x = 0, y, z, size = 0.5, lean = 0.28, ink = '#e9e2cf', edge = 0.1, weight = 0.1, ...o } = {}) {
  if (![...text].some(ch => NEW[ch])) return shared(k, text, { x, y, z, size, lean, ink, edge, weight, ...o });
  const { ground = '#1d1a18', rim = '#5a2d25' } = o, c = cos(lean), s = sin(lean), g = Object.create(k), step = size * 1.2, n = text.length, W = n * step + size * 0.2, H = size * 1.2;
  g.w = q => k.w([x + q[0], y + q[1] * c - q[2] * s, z + q[1] * s + q[2] * c]);
  g.box(-W / 2 - edge, W / 2 + edge, 0, H + 2 * edge, -0.07, 0, rim, { skip: '' }); quad(g, -W / 2, W / 2, edge, H + edge, 0.012, ground);
  [...text].forEach((ch, i) => {
    const u = ((n - 1) / 2 - i) * step, v = edge + (H - size) / 2;
    if (!NEW[ch]) { shared(plain(g, ground), ch, { x: u, y: v - 0.1 * size, z: 0.014, size, lean: 0, ink, edge: 0, weight, ground, rim: ground }); return; }
    NEW[ch].split('|').forEach((l, m) => l.split(' ').map(p => p.split(',').map(Number)).forEach((b, j, P) => { if (j) bar(g, u + (P[j - 1][0] - 0.5) * size, v + P[j - 1][1] * size, u + (b[0] - 0.5) * size, v + b[1] * size, size * weight * 0.85, 0.026 + m * 0.0005, ink); }));
  });
}
// A frame that swallows the box of a board inside a board, so that only the strokes remain.
const plain = g => { const f = Object.create(g); f.box = () => {}; return f; };
