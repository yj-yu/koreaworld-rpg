// The terrace of jars (jangdokdae) with soy sauce, bean and pepper paste: large ones behind, small ones in front, on a low base of field stones, brick or cement.
// The outline of the jars is the one of the region, see regions.js. ESTIMATED: how many and how large, the bases.
import { hash, mix, tint } from '../../nature/kit.js';
import { JARS } from './regions.js';
import { block } from './ground.js';
import { lathe } from './parts.js';

const BASE = .22;
const STONE = [.55, .53, .49];
const BASALT = [.27, .27, .28];
const CEMENT = [.66, .65, .61];
const BRICK = [.55, .3, .23];

/** A closed jar h metres tall standing at y, with its shallow lid */
export function jar(S, x, y, z, h, style, { sides = 7, shade = 1 } = {}) {
  const { line, glaze } = JARS[style];
  const body = tint(glaze, shade);
  const mouth = line[line.length - 1][0] * h;
  lathe(S, x, y, z, line.map(([r, up]) => [r * h, up * h]), sides, [tint(body, .85), body, tint(body, 1.18)]);
  const lid = mouth * 1.16;
  return lathe(S, x, y + h * .965, z, [[lid, 0], [lid * .92, .05 + h * .02], [0, .06 + h * .06]], sides, [tint(body, .8), tint(body, 1.25)]);
}

/** Middle and height of every jar on a base l by d metres: { u, v, h, back } */
export function setJars(l, d, style, seed) {
  const { tall, line } = JARS[style];
  const wide = Math.max(...line.map(p => p[0])) * 2;
  const row = (most, from, to, v, back) => {
    const sizes = [];
    let left = l - .14;
    while (sizes.length < most) {
      const h = from + (to - from) * hash(seed, sizes.length, back ? 81 : 82);
      if (h * wide + .05 > left) break;
      sizes.push(h);
      left -= h * wide;
    }
    // the rest of the length goes between them
    const gap = left / (sizes.length + 1);
    let u = -l / 2 + .07 + gap;
    return sizes.map(h => {
      const w = h * wide;
      u += w + gap;
      return { u: u - gap - w / 2, v, h, back };
    });
  };
  const deepest = tall * wide * .95;
  // the front row has what the back row leaves
  const room = d - .16 - deepest;
  return [
    ...row(3, tall * .75, tall * .95, -d / 2 + .06 + deepest / 2, true),
    ...row(5, room / wide * .7, room / wide, d / 2 - .06 - room / 2, false),
  ];
}

function base(out, at, t, region) {
  const { far, near } = out;
  const low = Math.min(...[-.5, .5].flatMap(u => [-.5, .5].map(v => at.ground(u * t.l, v * t.d)))) - .08;
  const top = Math.max(0, ...[-.5, .5].map(u => at.ground(u * t.l, 0))) + BASE;
  const kind = region.basalt ? BASALT : [STONE, STONE, CEMENT, BRICK][Math.floor(t.draw * 4)];
  far.box(0, low, 0, t.l, top - low, t.d, kind, { top: mix(kind, CEMENT, .5) });
  if (kind === STONE || kind === BASALT) {
    // rounded stones along the front edge
    const n = Math.round(t.l / .3);
    for (let i = 0; i < n; i++) {
      const u = ((i + .5) / n - .5) * t.l;
      near.rock(u, at.ground(u, t.d / 2) - .04, t.d / 2, t.l / n * .56, .13, .07, tint(kind, .85 + .35 * hash(i, 5, 84)), { seed: i + 1, sides: 5, rows: 1, rough: .2, sunk: .1 });
    }
  }
  return top;
}

export function terrace(out, at, t, { region }) {
  const { far, near } = out;
  far.at(at.x, at.y, at.z, at.yaw);
  near.at(at.x, at.y, at.z, at.yaw);
  const y = base(out, at, t, region);
  const seed = Math.floor(t.draw * 9999);
  for (const [i, p] of setJars(t.l, t.d, region.jars, seed).entries()) {
    const look = { shade: .85 + .35 * hash(seed, i, 85) };
    if (p.back) jar(far, p.u, y, p.v, p.h, region.jars, look);
    else jar(near, p.u, y, p.v, p.h, region.jars, { ...look, sides: 5 });
  }
  block(out, at, t.l, t.d, y + .5);
}
