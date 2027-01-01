// The Korean floor loom (beteul) in a low hut: the weaver sits at one end, straps the cloth beam to her waist and pulls the heddle with a cord at her foot. The warp runs
// up from the cloth to the warp beam. Fine ramie is woven in damp air, for in dry air the warp breaks; cloth is some 30 cm wide, 80 threads for each "sae"
// (encykorea E0061678, E0022799). ESTIMATED: sizes of the loom, 2.3 m long and 1.5 m high, and the hut.
import { mix, tint } from '../../nature/kit.js';
import { lathe } from '../../countryside/yard/parts.js';
import { stand } from '../../retreats/stand.js';
import { DARKWOOD } from '../../retreats/wood.js';
import { shed, table } from '../shed.js';

const WOOD = [.5, .36, .24];
const YARN = { ramie: [.9, .89, .8], hemp: [.78, .69, .46], loom: [.93, .9, .82] };
export const SEAT = { u: 0, v: .95, y: .45, floor: .12 };

export function loom(piece, env, out) {
  const h = stand(env, out, piece, { half: [1.9, 2], fall: .7 });
  if (!h) return;
  shed(h, 3.5, 3.8, { high: 2.15, rise: 1, roof: 'straw', walls: ['back', 'left'] });
  const yarn = YARN[piece.place.crafts.find(c => YARN[c])];
  const S = h.near;
  // two long beams on legs, higher at the far end
  for (const e of [-1, 1]) {
    h.far.bar([e * .36, .5, 1.05], [e * .36, .72, -1.2], .045, .045, 5, WOOD);
    for (const [z, y] of [[.9, .5], [-1.1, .7]]) h.far.box(e * .36, .12, z, .08, y - .12, .08, WOOD);
    S.bar([e * .33, .66, -.45], [e * .33, 1.62, -.35], .035, .03, 5, WOOD); // uprights of the heddle
  }
  S.bar([-.42, 1.62, -.35], [.42, 1.62, -.35], .04, .04, 6, tint(WOOD, .85));
  S.bar([0, 1.62, -.35], [0, 1.78, .5], .025, .02, 5, WOOD).bar([0, 1.78, .5], [.12, .2, .55], .007, .007, 3, yarn); // the bow and the cord to her foot
  h.far.bar([-.48, .98, -1.15], [.48, .98, -1.15], .11, .11, 8, mix(yarn, WOOD, .15), 2); // warp beam, full of yarn
  // the warp, parted by the heddle, and the woven cloth
  const half = .17;
  const strip = (z0, y0, z1, y1, c) => { S.quad([-half, y0, z0], [half, y0, z0], [half, y1, z1], [-half, y1, z1], c); S.quad([-half, y1, z1], [half, y1, z1], [half, y0, z0], [-half, y0, z0], tint(c, .8)); };
  strip(.6, .78, .1, .8, yarn);
  strip(.1, .8, -.38, .93, tint(yarn, .9));
  strip(.1, .8, -.38, .8, tint(yarn, .82));
  strip(-.38, .93, -1.15, 1.09, tint(yarn, .92));
  strip(-.38, .8, -1.15, .9, tint(yarn, .84));
  S.box(0, .74, .1, .46, .2, .04, DARKWOOD, { bottom: true }); // reed in its beater
  S.bar([-.24, .78, .62], [.24, .78, .62], .035, .035, 6, WOOD, 2); // cloth beam at her waist
  h.far.box(SEAT.u, SEAT.y - .05, SEAT.v, .8, .05, .32, tint(WOOD, 1.15), { bottom: true });
  // baskets with coils of joined yarn, a bolt that is done
  for (const [x, z] of [[1.15, -.9], [1.15, -.3]]) lathe(S, x, .12, z, [[.2, 0], [.27, .18], [.24, .19], [.18, .1], [0, .13]], 9, [[.62, .5, .3], [.62, .5, .3], yarn, yarn]);
  table(S, -1.15, -1.1, .8, .5, .5);
  for (const k of [0, 1]) S.bar([-1.4, .56 + k * .11, -1.1], [-.95, .56 + k * .11, -1.1], .055, .055, 8, tint(yarn, 1 - k * .08), 2);
  h.solid(0, .2, .45, 1);
  h.solid(0, -.8, .5, 1.2);
}
