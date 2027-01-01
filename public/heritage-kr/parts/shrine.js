// The small red shrine that honours a loyal subject, a dutiful child or a faithful wife (jeongnyeo): a tiled house of one bay, or of several
// for a family with several honours, with upright red bars all round (hongsal), a red board under the eaves and a low tiled wall about it.
// Read from the name: whom it honours, the number of bays, a stone inside (-bi), a gate form (-mun). Sizes are typical, the wall an estimate.
import { hash } from '../../nature/kit.js';
import { GRANITE, worn } from '../stone.js';
import { hall } from './hall.js';
import { roundSlab } from './stele-parts.js';
import { tileWall } from './tile-wall.js';
import { plaque, RED } from './timber.js';

/** One word for the red board. */
export const honourOf = name => ['열녀', '효자', '충신', '삼강'].find(word => name.includes(word)) || (/열(부|각)/.test(name) ? '열녀' : /효/.test(name) ? '효자' : /충/.test(name) ? '충신' : '정려');

/** Bays along the front. */
export const honours = name => /십이|칠|팔|오충|육세/.test(name) ? 3 : /삼강|삼충|쌍|양세|형제|삼효|\./.test(name) ? 2 : 1;

export const honourForm = name => /문$/.test(name.trim()) ? 'gate' : /비$|비각$/.test(name.trim()) ? 'stone' : 'house';

/** The shrine; P as in hall.js. */
export function* shrineGate(P, { seed, name }) {
  const { far, near, out, at } = P, bays = honours(name), form = honourForm(name), w = [2, 2.9, 3.7][bays - 1], d = form === 'gate' ? 1.3 : 1.7;
  const roof = { form: hash(seed, 31) < .6 ? 'gable' : 'half', over: .55, lift: .22 };
  const fill = side => side === 2 && form !== 'gate' ? 'wall' : form === 'gate' && side % 2 ? 'wall' : 'grille';
  const B = yield* hall(P, { w, d, nx: bays, nz: 1, terrace: .18, high: 2 + .2 * hash(seed, 32), fill, closed: true, wood: RED, thick: .18, seed, roof });
  plaque(near, out, at, 0, B.beam - .24, d / 2 + .12, honourOf(name), { high: .3, col: [.52, .12, .09] });
  // inside: the stone, or a white board with the words of the honour
  if (form === 'stone') roundSlab(far, 0, B.stage - .1, 1.45, .55, .2, worn(GRANITE, seed, 1));
  else if (form === 'house') far.box(0, B.stage + 1, -d / 2 + .12, w * .6, .5, .05, [.84, .8, .7], { bottom: true });
  yield;
  if (form === 'gate') {
    const x = w / 2 + .1;
    yield* tileWall(P, [-x - 1, 0], [-x, 0], { high: 1.4, seed });
    yield* tileWall(P, [x, 0], [x + 1, 0], { high: 1.4, seed: seed + 1 });
  } else if (bays < 3 && hash(seed, 33) < .75) {
    const x = w / 2 + .9, z = d / 2 + .95;
    yield* tileWall(P, [-x, z], [-.6, z], { high: .8, seed });
    yield* tileWall(P, [.6, z], [x, z], { high: .8, seed: seed + 1 });
    yield* tileWall(P, [x, z], [x, -z], { high: .8, seed: seed + 2 });
    yield* tileWall(P, [x, -z], [-x, -z], { high: .8, seed: seed + 3 });
    yield* tileWall(P, [-x, -z], [-x, z], { high: .8, seed: seed + 4 });
  }
}
