// Rock art (amgakhwa) and letters cut in rock (gakseok). Documented: the name, and what each well known panel mostly shows: whales, beasts and boats at
// Bangudae; lozenges, waves and rings with lines of letters below at Cheonjeon-ri, whose face hangs over; shield faces and rings at Goryeong
// Janggi-ri; hilt shapes at Chilpo-ri, Boseong-ri, Gaheung-dong and Seokjang-dong; horseshoe marks on a gently sloping rock at Sugok-ri.
// The layout of a panel is ours and coarser than the original, letters are only suggested, sizes are estimates.
import { hash, mix, tint } from '../../nature/kit.js';
import { DARK, GRANITE } from '../stone.js';
import { pen } from '../parts/skin.js';
import { script } from '../parts/line.js';
import { boulder, crag } from '../parts/crag.js';
import { beast, boat, hilt, hoof, lozenges, shield, sun, waves, whale } from '../parts/motifs.js';

const SHALE = [.52, .47, .42];
const SETS = {
  hunt: ['whale', 'calf', 'deer', 'whale', 'tiger', 'boat', 'whale', 'deer', 'calf', 'whale', 'tiger', 'whale', 'boat', 'deer'],
  signs: ['sun', 'lozenges', 'waves', 'lozenges', 'sun', 'lozenges', 'waves', 'sun'],
  shields: ['shield', 'sun', 'shield', 'shield', 'sun', 'shield', 'shield', 'sun'],
  hilts: ['hilt', 'hilt', 'sun', 'hilt', 'hilt', 'hilt', 'shield', 'hilt'],
  hoofs: ['hoof', 'hoof', 'hoof', 'sun', 'hoof', 'hoof', 'hoof', 'hoof', 'hoof', 'hoof'],
};
const DRAW = { sun, lozenges, waves, shield, hilt, hoof, boat, whale: (P, x, y, s, c, b) => whale(P, x, y, s, c, b), calf: (P, x, y, s, c, b) => whale(P, x, y, s, c, b, true), deer: (P, x, y, s, c, b) => beast(P, x, y, s, c, b), tiger: (P, x, y, s, c, b) => beast(P, x, y, s, c, b, true) };

export const foot = () => [6, 3.6];

/** set: which signs; lean of the face; letters: true for lines of writing. */
export function plan(name = '', seed = 1) {
  const letters = /각석/.test(name), set = letters ? null : /반구대/.test(name) ? 'hunt' : /천전리/.test(name) ? 'signs' : /(장기리|양전동|안화리)/.test(name) ? 'shields' : /수곡리/.test(name) ? 'hoofs'
    : /(칠포리|보성리|가흥|석장동|안심리|대곡리)/.test(name) ? 'hilts' : ['shields', 'hilts', 'signs'][hash(seed, 1, 290) * 3 | 0];
  const wide = set === 'hunt' ? 3.3 : 2 + .8 * hash(seed, 2, 290);
  return { set, letters, wide: letters ? 1.7 : wide, high: set === 'hoofs' ? 1.5 : letters ? 2.6 : 2.2 + .7 * hash(seed, 3, 290), lean: set === 'hoofs' ? .85 : set === 'signs' ? -.12 : .05 + .1 * hash(seed, 4, 290), col: letters ? mix(GRANITE, DARK, .4) : SHALE };
}

export function* make({ far, near, out, at, seed, name }) {
  const p = plan(name, seed), front = p.set === 'hoofs' ? 1.7 : 1.2, ground = Math.max(...[-2, -1, 0, 1, 2].map(u => at.ground(u, front))), h = ground + p.high;
  far.at(at.x, at.y, at.z, at.yaw); near.at(at.x, at.y, at.z, at.yaw);
  const w = Math.min(3.5, p.wide + .5), plane = crag(far, at, { w, h: h * 1.2 + .2, back: 2.2, z: front, lean: p.lean, panel: p.wide, col: p.col, seed, dome: .12, peak: .1, jut: .5 });
  yield;
  const y = ground + .25, P = pen(near, { y, z: plane(y), lean: p.lean }), cut = tint(p.col, p.set === 'hunt' ? .62 : .55), tall = p.high - .35;
  if (p.letters) { const rows = 5 + (seed & 1), size = tall / (rows * 1.12); script(P, 0, tall, Math.min(5, Math.floor(p.wide * 1.7 / size / 1.35)), rows, size, cut, seed); }
  else {
    const set = SETS[p.set], rows = 2, cols = set.length / rows, broad = p.wide * 1.62, step = broad / cols, s = Math.min(step * .46, tall * .235);
    for (const [i, m] of set.entries()) {
      const c = i % cols, r = i / cols | 0, x = (c + .5) * step - broad / 2 + step * .2 * (hash(seed, i, 291) - .5), v = tall * (r ? .26 : .75) + s * .5 * (hash(seed, i, 292) - .5);
      DRAW[m](P, x, v, s * (.82 + .18 * hash(seed, i, 293)), cut, tint(p.col, 1.05));
      if (i % 4 === 3) yield;
    }
  }
  yield;
  for (const e of [-1, 1]) boulder(far, at, e * (w - .1), front - .3, .5 + .4 * hash(seed, 294 + e), .35 + .5 * hash(seed, 297 + e), .5, p.col, seed + e);
  for (const u of [-1, 0, 1]) for (const v of [0, -1.2]) out.solid(...at.at(u * (w - .9), v), 1.05, at.y + h);
}
