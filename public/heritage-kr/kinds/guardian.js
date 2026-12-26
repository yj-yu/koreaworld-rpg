// Guards of a village or temple gate. Documented: the name, which gives the material and the sort (stone jangseung, beoksu of the south coast, wooden
// jangseung, dol hareubang of Jeju). Typical: they stand in pairs, a bearded one with a felt hat and one without; eyes bulge, fangs show; a
// general's title runs down the body, here as strokes; the Jeju ones wear a round hat with a narrow brim and hold their hands on the belly, one
// higher than the other. Estimated: sizes (the Jeju ones are 1.3 to 1.9 m tall on average, by the old seat they come from) and the distance of a pair.
import { hash, mix, tint } from '../../nature/kit.js';
import { BASALT, DARK, GRANITE, PALE, turned } from '../stone.js';
import { frontOf, limb, oval, pen, skin, weathered } from '../parts/skin.js';
import { ribbon, script } from '../parts/line.js';
import { mask } from '../parts/mask.js';
import { stone } from '../parts/crag.js';

const WOOD = [.47, .39, .3];
export const way = true;
export const foot = () => [2.2, 1];

/** form: 'hareubang', 'jangseung', 'beoksu' or 'wood'; pair: two of them. */
export function plan(name = '', seed = 1) {
  const q = i => hash(seed, i, 250), form = /(돌하르방|제주)/.test(name) ? 'hareubang' : /목장승/.test(name) ? 'wood' : /벅수/.test(name) ? 'beoksu' : 'jangseung';
  const alone = /(문화동|옆장승|황장승|국장승)/.test(name);
  return { form, pair: !alone, height: form === 'hareubang' ? 1.35 + .55 * q(1) : 1.6 + .8 * q(1), col: form === 'hareubang' ? BASALT : form === 'wood' ? WOOD : [GRANITE, PALE, mix(GRANITE, DARK, .5)][q(2) * 3 | 0], hatted: form === 'beoksu' || q(3) < .5 };
}

const HAREUBANG = [[0, .2, .17], [.1, .222, .19], [.34, .232, .2], [.5, .232, .19], [.585, .195, .16], [.625, .155, .145], [.68, .172, .16], [.78, .185, .17], [.86, .17, .16]];
const BRIM = [[.85, .17, .16], [.865, .222, .208], [.895, .222, .208], [.915, .168, .158], [.965, .15, .14], [.992, .09, .085], [1, .03, .03]];

function hareubang(far, near, col, seed) {
  const n = 12, front = frontOf(HAREUBANG), draw = (stack, c) => skin(far, stack.map(([y, a, b]) => oval(y, a, b, n, { pow: 2.2 })), weathered(c, seed, stack.length, .2), { smooth: true });
  draw(HAREUBANG, col); draw(BRIM, tint(col, .94));
  mask(far, near, HAREUBANG, { y: .772, r: .078, eye: .56, mouth: 'shut', col });
  const right = hash(seed, 11) < .5 ? 1 : -1; // which hand lies higher
  for (const e of [-1, 1]) {
    const y = e === right ? .44 : .33, d = front(.05, y);
    limb(far, [[e * .19, .555, .02], [e * .235, .45, .04], [e * .19, y - .005, .13], [e * .02, y + .012, d + .008]], [.05, .056, .05, [.03, .042]], 6, tint(col, 1.1));
    for (const k of [-1, 0, 1]) ribbon(near, [[e * .02, y + .012 + k * .017], [e * .085, y + .008 + k * .019]], .006, tint(col, .5), { z: d + .034 });
    limb(near, [[e * .182, .82, -.01], [e * .198, .775, -.01], [e * .176, .72, -.01]], [[.012, .026], [.017, .035], [.01, .02]], 4, col);
  }
}

const POST = [[-.25, .15, .125], [0, .15, .125], [.35, .148, .12], [.6, .152, .125], [.68, .168, .14], [.82, .172, .145], [.93, .145, .125], [1, .07, .065]];

function jangseung(far, near, p, seed, first) {
  const round = p.form === 'wood', lean = .05 * (hash(seed, 12) - .5), hat = p.hatted && first, stack = POST.map(([y, a, b]) => [y, a, b, lean * Math.max(0, y)]);
  const n = 12, loops = stack.map(([y, a, b, c], k) => oval(y, a, b, n, { pow: round ? 2 : 2.7 }).map(([x, h, z], i) => { const s = 1 - .07 * hash(seed, k * 13 + i, 13); return [x * s, h, z * s + c]; }));
  skin(far, loops, weathered(p.col, seed, stack.length, .2), { smooth: true });
  mask(far, near, stack, { y: .83, r: .078, eye: .5, mouth: p.form === 'beoksu' ? 'fangs' : ['fangs', 'grin', 'shut'][hash(seed, 14) * 3 | 0], brow: true, beard: first, col: p.col });
  for (const e of [-1, 1]) limb(near, [[e * .165, .87, 0], [e * .19, .81, 0], [e * .165, .73, 0]], [[.012, .025], [.02, .035], [.01, .02]], 4, p.col);
  if (hat) turned(far, [[.1, .915], [.225, .925], [.225, .95], [.13, .965], [.115, 1.05], [.06, 1.085], [0, 1.09]], 12, tint(p.col, .88));
  else limb(far, [[0, .96, 0], [0, 1.05, 0]], [.055, .04], 7, tint(p.col, .85)); // the topknot
  script(near, 0, .585, 1, 5, .088, tint(p.col, .5), seed, frontOf(stack)(0, .3) + .008);
}

export function* make({ far, near, out, at, seed, name }) {
  const p = plan(name, seed);
  far.at(at.x, at.y, at.z, at.yaw); near.at(at.x, at.y, at.z, at.yaw);
  for (const e of p.pair ? [-1, 1] : [0]) {
    const x = e * .62, g = at.ground(x, 0), jeju = p.form === 'hareubang', k = p.height * (e > 0 ? 1 : .93), s = seed + e;
    const base = Math.min(at.ground(x - .4, 0), at.ground(x + .4, 0), at.ground(x, .4), at.ground(x, -.4)) - .3, y = jeju ? g + .3 : g;
    if (jeju) stone(far, [[base, .42, .36, x], [g + .24, .4, .35, x], [y, .37, .32, x]], { n: 12, rough: .06, pow: 6, seed: s, col: tint(p.col, 1.12) });
    else stone(far, [[base, .42, .36, x], [g + .1, .36, .3, x], [g + .16, .22, .2, x]], { n: 9, rough: .25, seed: s, col: DARK, moss: .5 });
    const place = { x, y, k, yaw: -e * .12 + .08 * (hash(s, 15) - .5) };
    (jeju ? hareubang : jangseung)(pen(far, place), pen(near, place), ...(jeju ? [p.col, s] : [p, s, e >= 0]));
    out.solid(...at.at(x, 0), .38, at.y + y + k);
    yield;
  }
}
