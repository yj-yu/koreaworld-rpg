// Lamp posts of parks, paths, lanes and squares, seen from far: fewer than 40 triangles each until one stands beside them. The light looks to +z.
// ESTIMATED: four types, one for all lamps of a neighbourhood. The head glows with the street lamps of the game; light.js lays the light on the ground.
import { tint } from '../../nature/kit.js';
import { DARK, STEEL, pick } from '../standing/colours.js';

const LIGHT = [1, .93, .78];
const PAINT = [DARK, [.3, .32, .33], [.26, .33, .3], STEEL];
const ARM = [.55, .95]; // metres from the post to the middle of a head, on a low and on a high one

/** A flat head at z on an arm, its light below */
function flat(S, y, z, colour, glow) {
  S.box(0, y, z, .22, .07, .46, colour);
  S.mark(0, glow).quad([-.1, y, z - .21], [.1, y, z - .21], [.1, y, z + .21], [-.1, y, z + .21], LIGHT).mark();
}

/** A shade on top of the post: a plate over a glowing body */
function lantern(S, y, r, colour, wide) {
  S.mark(0, 1).bar([0, y, 0], [0, y + .34, 0], r, r * wide, 5, LIGHT).mark();
  S.bar([0, y + .34, 0], [0, y + .46, 0], r * 1.7, .02, 5, colour);
}

export function* lamp(site, f, out) {
  const { high, look } = site;
  const type = look & 3;
  const twin = look & 4;
  const S = f.put(out.far, 0, 0);
  const N = f.put(out.near, 0, 0);
  const colour = pick(PAINT, type + (look >> 3));
  const thick = high > 5 ? .075 : .05;
  const onTop = !twin && high <= 5 && (type === 0 || type === 2);
  S.bar([0, -.3, 0], [0, high, 0], thick, thick * .75, 4, colour);
  if (onTop) lantern(S, high, type ? .13 : .1, tint(colour, .8), type ? 1 : 1.5);
  else {
    const reach = ARM[high > 5 ? 1 : 0];
    const back = twin ? -reach : 0;
    S.quad([0, high - .07, back], [0, high - .07, reach], [0, high, reach], [0, high, back], colour).quad([0, high - .07, reach], [0, high - .07, back], [0, high, back], [0, high, reach], colour);
    for (const e of twin ? [1, -1] : [1]) flat(S, high - .02, e * reach, colour, 1);
  }
  f.solid(out, 0, 0, thick + .05, high);
  yield;
  N.bar([0, -.05, 0], [0, .06, 0], thick + .1, thick + .08, 6, tint(colour, .85), 1);
  N.bar([0, .06, 0], [0, .55, 0], thick + .035, thick + .02, 6, colour, 1);
  N.box(0, .62, thick, .07, .2, .02, tint(colour, 1.35), { bottom: true });
  if (onTop) for (let i = 0; i < 3; i++) {
    const t = i / 3 * 2 * Math.PI;
    N.bar([.15 * Math.cos(t), high, .15 * Math.sin(t)], [.17 * Math.cos(t), high + .36, .17 * Math.sin(t)], .01, .01, 3, colour);
  } else N.bar([0, high * .72, 0], [0, high * .72 + .05, 0], thick + .015, thick + .015, 6, tint(colour, .8), 2);
}
