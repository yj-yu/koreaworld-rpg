// Standing stones (seondol, ipseok). Documented: the name, and what is said of a few: a row at Sinpo-ri, two stones at Gakgi-ri, the stone of Jincheon-dong on
// a stone lined platform with rings cut into it, the drawing of a hermit at Nongsan-ri, a capstone beside the one of Hyucheon-ri. Typical forms: a flat blade with a slanting
// edge, a squared pillar, a blunt post, a stone with shoulders like a person. Sizes are estimates between 1.4 and 3.4 m.
import { hash, mix, tint } from '../../nature/kit.js';
import { DARK, GRANITE, PALE } from '../stone.js';
import { pen } from '../parts/skin.js';
import { arc, circle, ribbon, rings, script } from '../parts/line.js';
import { boulder, lowRim, stone } from '../parts/crag.js';

const SHAPES = {
  blade: { n: 9, pow: 3, depth: .3, rows: [[0, 1], [.35, 1.05], [.68, .95], [.88, .72], [1, .4]] },
  pillar: { n: 12, pow: 5, depth: .75, rows: [[0, 1], [.4, .97], [.85, .9], [1, .74]] },
  post: { n: 9, pow: 2.3, depth: .8, rows: [[0, 1], [.3, 1.05], [.65, .92], [.9, .72], [1, .4]] },
  shoulders: { n: 10, pow: 3, depth: .42, rows: [[0, .9], [.3, 1.05], [.6, 1.1], [.72, .84], [.88, .74], [1, .46]] },
};

export const foot = ({ name = '' }) => /진천동/.test(name) ? [2.9, 2.5] : [2.2, 1.6];

/** count of stones, form, what is special. bare: a name for a sea stack or cliff that no stone of ours can stand for. */
export function plan(name = '', seed = 1) {
  const q = i => hash(seed, i, 270), form = /석탄리/.test(name) ? 'shoulders' : ['blade', 'blade', 'pillar', 'post', 'shoulders'][q(1) * 5 | 0];
  const count = /(입석군|선돌군)/.test(name) ? 5 : /각기리/.test(name) ? 2 : 1;
  const extra = /진천동/.test(name) ? 'platform' : /선인상/.test(name) ? 'hermit' : /지석/.test(name) ? 'capstone' : /인동/.test(name) ? 'letters' : null;
  return { bare: /영월 선돌/.test(name), form, count, extra, height: 1.6 + 1.7 * q(2) ** 1.4, col: [GRANITE, PALE, mix(GRANITE, DARK, .6)][q(3) * 3 | 0] };
}

function menhir(S, at, x, z, h, form, col, seed, y = at.ground(x, z)) {
  const F = SHAPES[form], w = h * (form === 'pillar' ? .13 : .19), low = Math.min(y, lowRim(at, x, z, w)) - .4, lean = [.08 * (hash(seed, 4) - .5), .1 * (hash(seed, 5) - .5)];
  const rows = [[low, w, w * F.depth, x, z], ...F.rows.slice(1).map(([t, k]) => [y + h * t, w * k, w * k * F.depth, x + lean[0] * h * t, z + lean[1] * h * t])];
  stone(S, rows, { n: F.n, pow: F.pow, rough: .19, seed, col, moss: .45, tilt: [form === 'blade' ? 1.7 * (hash(seed, 6) - .5) : .1, 0] });
  return { w, front: w * F.depth };
}

export function* make({ far, near, out, at, seed, name }) {
  const p = plan(name, seed); if (p.bare) return;
  far.at(at.x, at.y, at.z, at.yaw); near.at(at.x, at.y, at.z, at.yaw);
  let y = at.ground(0, 0);
  if (p.extra === 'platform') {
    y = Math.max(at.ground(1.3, 1.1), at.ground(-1.3, 1.1), at.ground(1.3, -1.1), at.ground(-1.3, -1.1)) + .35;
    for (let i = 0; i < 16; i++) { // the kerb of field stones round the filled platform
      const a = i / 16 * 4, side = a | 0, t = (a % 1) * 2 - 1, [u, v] = [[t, 1], [1, -t], [-t, -1], [-1, t]][side], x = u * 1.3, z = v * 1.1, g = lowRim(at, x, z, .3);
      stone(far, [[g - .3, .34, .3, x, z], [y - .05, .33, .28, x, z], [y + .04, .24, .2, x, z]], { n: 6, pow: 3, seed: seed + i, col: tint(p.col, .85) });
    }
    far.box(0, -.3, 0, 2.5, y + .28, 2.1, [.47, .43, .33]);
  }
  yield;
  for (let i = 0; i < p.count; i++) {
    const x = p.count === 1 ? (p.extra === 'capstone' ? -.6 : 0) : (i - (p.count - 1) / 2) * (p.count === 2 ? 1.1 : .52), z = p.count > 2 ? .5 * (hash(seed, i, 271) - .5) : 0, h = p.height * (p.count === 1 ? 1 : p.count === 2 ? .8 - .2 * i : .38 + .3 * hash(seed, i, 272));
    const form = p.count === 1 ? p.form : ['post', 'blade', 'shoulders'][(seed + i) % 3 | 0] || 'post', s = menhir(far, at, x, z, h, form, p.col, seed + i * 7, p.extra === 'platform' ? y : undefined);
    out.solid(...at.at(x, z), s.w, at.y + at.ground(x, z) + h);
    if (!i && p.count === 1) marks(near, p, x, y, h, s, seed);
    yield;
  }
  if (p.extra === 'capstone') { boulder(far, at, .55, .1, .62, .42, .5, p.col, seed + 3, { pow: 3 }); out.solid(...at.at(.55, .1), .55, at.y + at.ground(.55, .1) + .42); }
  else if (p.count === 1 && p.extra !== 'platform') for (let i = 0; i < 4; i++) { const a = i * 1.6 + seed % 6; boulder(near, at, Math.sin(a) * p.height * .24, Math.cos(a) * p.height * .16, .2, .14, .16, p.col, seed + i, { n: 6 }); }
}

function marks(near, p, x, y, h, { w, front }, seed) {
  const P = pen(near, { x, y, z: front * 1.02 }), c = tint(p.col, .6);
  if (p.extra === 'platform') { rings(P, 0, h * .55, w * .42, 3, .025, c, .01); rings(P, -w * .3, h * .3, w * .28, 2, .022, c, .01); }
  if (p.extra === 'letters') script(P, 0, h * .8, 1, 5, h * .12, c, seed);
  if (p.extra === 'hermit') {
    const put = (pts, closed = false) => ribbon(P, pts, .018, c, { closed, z: .012 });
    put(circle(0, h * .72, w * .24, 10), true); put(arc(0, h * .73, w * .4, w * .36, -1.5, 1.5, 6));
    for (const e of [-1, 1]) { put([[e * w * .12, h * .64], [e * w * .5, h * .55], [e * w * .55, h * .4], [e * w * .1, h * .42]]); put([[e * w * .45, h * .42], [e * w * .5, h * .16], [0, h * .14]]); }
  }
}
