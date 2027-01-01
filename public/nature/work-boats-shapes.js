// The three working boats as one mesh: the shader keeps the parts of its kind and folds the others away. Lengths in metres, bow towards +x, working side towards -z,
// water line at y 0. A part may move: a man bends to his work, the winch lifts a rope of oysters.
import { ABALONE, LAVER, OYSTER } from './work-boats-plan.js';

// what a corner does: nothing, bend with the man, rise with the rope, shine
export const [STILL, MAN, ROPE, LAMP] = [0, 1, 2, 3];
const { sin, cos, PI } = Math;

const WHITE = [.62, .64, .62];
const BLUE = [.035, .12, .27];
const DECK = [.20, .23, .22];
const WOOD = [.23, .17, .11];
const STEEL = [.26, .28, .29];
const DARK = [.035, .037, .04];
const FLOAT_BLUE = [.03, .15, .33];
const OILSKIN = [.62, .17, .025];
const YELLOW = [.62, .44, .04];
const SKIN = [.42, .24, .15];
const SHELL = [.27, .255, .22];
const BAG = [.50, .52, .50];
const WEED = [.028, .02, .026];
const KELP = [.075, .062, .018];
const GLASS = [.04, .06, .075];

/** Also used by ice-fishing-shapes.js. Collects corners: P places, C colours, K kind, what it does, height of the hip or number of the man */
export function builder(kind) {
  const P = [];
  const C = [];
  const K = [];
  let act = [STILL, 0, 0];
  const tri = (a, b, c, colour) => {
    P.push(...a, ...b, ...c);
    for (let k = 0; k < 3; k++) {
      C.push(...colour);
      K.push(kind, ...act);
    }
  };
  const quad = (a, b, c, d, colour) => {
    tri(a, b, c, colour);
    tri(a, c, d, colour);
  };
  /** Box from its middle at the bottom. top: share of the size at the top */
  function box(x, y, z, l, h, w, colour, { top = 1, lid = colour, bottom = false } = {}) {
    const at = (a, b, c) => [x + a * l / 2 * (b ? top : 1), y + b * h, z + c * w / 2 * (b ? top : 1)];
    const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    ring.forEach(([a, c], k) => {
      const [e, f] = ring[(k + 1) % 4];
      quad(at(a, 0, c), at(a, 1, c), at(e, 1, f), at(e, 0, f), colour);
    });
    quad(at(-1, 1, -1), at(-1, 1, 1), at(1, 1, 1), at(1, 1, -1), lid);
    if (bottom) quad(at(-1, 0, -1), at(1, 0, -1), at(1, 0, 1), at(-1, 0, 1), colour);
  }
  /** Thin beam between two points */
  function beam(a, b, r, colour) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const n = Math.hypot(...d);
    const u = Math.abs(d[1]) > .8 * n ? [1, 0, 0] : [0, 1, 0];
    const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const unit = v => v.map(e => e / Math.hypot(...v));
    const s = unit(cross(d, u));
    const t = unit(cross(d, s));
    const at = (p, k) => p.map((e, i) => e + r * (cos(k * 2 * PI / 3) * s[i] + sin(k * 2 * PI / 3) * t[i]));
    for (let k = 0; k < 3; k++) quad(at(a, k), at(b, k), at(b, k + 1), at(a, k + 1), colour);
  }
  /** Heap: a low cone with an uneven rim */
  function heap(x, y, z, rx, h, rz, colour, n = 7) {
    const rim = k => [x + cos(k * 2 * PI / n) * rx * (k % 2 ? .9 : 1.05), y, z + sin(k * 2 * PI / n) * rz * (k % 3 ? 1 : .86)];
    const mid = k => [x + cos((k + .4) * 2 * PI / n) * rx * .52, y + h * (k % 2 ? .72 : .86), z + sin((k + .4) * 2 * PI / n) * rz * .52];
    for (let k = 0; k < n; k++) {
      const [a, b] = [k, (k + 1) % n];
      quad(rim(a), mid(a), mid(b), rim(b), colour.map(v => v * (.88 + .12 * (k % 3))));
      tri(mid(a), [x, y + h, z], mid(b), colour);
    }
  }
  /** Hull from stern to bow: [x, half width of the deck, half width at the water, height of the deck] */
  function hull(list, side, below, deck) {
    const z0 = list.z || 0;
    for (let k = 0; k + 1 < list.length; k++) {
      const [x, w, v, y] = list[k];
      const [X, W, V, Y] = list[k + 1];
      for (const s of [-1, 1]) {
        quad([x, .28, z0 + s * (v + (w - v) * .3)], [x, y, z0 + s * w], [X, Y, z0 + s * W], [X, .28, z0 + s * (V + (W - V) * .3)], side);
        quad([x, -.35, z0 + s * v * .9], [x, .28, z0 + s * (v + (w - v) * .3)], [X, .28, z0 + s * (V + (W - V) * .3)], [X, -.35, z0 + s * V * .9], below);
      }
      quad([x, y - .28, z0 - w], [x, y - .28, z0 + w], [X, Y - .28, z0 + W], [X, Y - .28, z0 - W], deck);
    }
    const [x, w, v, y] = list[0];
    quad([x, -.35, z0 - v], [x, y, z0 - w], [x, y, z0 + w], [x, -.35, z0 + v], side);
  }
  /** Man of 1.7 m at his work, facing dx, dz: legs stand, the rest bends at the hip. n: his number, with the sign of dz, or above 9 where he looks along the boat */
  function man(x, y, z, dx, dz, n, coat) {
    const [sx, sz] = [-dz, dx];
    for (const s of [-1, 1]) box(x + sx * .1 * s, y, z + sz * .1 * s, .17, .82, .17, coat);
    act = [MAN, y + .82, dz ? dz * n : n + 10];
    box(x, y + .8, z, .34, .6, .34, coat, { top: 1.08 });
    box(x, y + 1.44, z, .2, .24, .2, SKIN);
    box(x, y + 1.6, z, .26, .1, .26, n % 2 ? WHITE : FLOAT_BLUE);
    for (const s of [-1, 1]) beam([x + sx * .22 * s, y + 1.34, z + sz * .22 * s], [x + sx * .16 * s + dx * .42, y + .98, z + sz * .16 * s + dz * .42], .055, coat);
    act = [STILL, 0, 0];
  }
  const as = (what, a, b, draw) => {
    act = [what, a, b];
    draw();
    act = [STILL, 0, 0];
  };
  return { P, C, K, box, beam, heap, hull, man, as, quad, tri };
}

/** Oysters: the raft with its winch, and the boat that tows it alongside */
function oyster() {
  const b = builder(OYSTER);
  for (const z of [-2, 0, 2]) b.box(0, -.3, z, 11.6, .62, .8, FLOAT_BLUE);
  b.box(0, .32, 0, 12, .14, 5, WOOD);
  // the winch: two posts and an arm over the working side, a rope of oysters under it
  for (const x of [-1.1, 1.1]) b.beam([x, .4, -1.6], [x, 3.5, -2.1], .07, STEEL);
  b.beam([-1.4, 3.5, -2.1], [1.4, 3.5, -2.1], .08, STEEL);
  b.beam([0, 3.5, -2.1], [0, 3.8, -3.1], .07, STEEL);
  b.box(0, .46, -1.2, 1.1, .7, .8, FLOAT_BLUE);
  b.as(ROPE, 0, 0, () => {
    b.beam([0, -3.2, -3.1], [0, 3.7, -3.1], .02, DARK);
    for (let k = 0; k < 7; k++) b.box((k % 2 - .5) * .08, -3 + k * .5, -3.1, .34, .34, .34, SHELL.map(v => v * (.8 + .1 * (k % 3))), { top: .7, bottom: true });
  });
  // washing drum with its chute, the heap, the big bags
  b.box(2.6, .46, -.9, 1.9, 1.1, 1.2, STEEL, { lid: DARK });
  b.quad([1.6, 1.5, -1.3], [1.6, 1.5, -.5], [.5, 2.1, -.5], [.5, 2.1, -1.3], STEEL);
  b.heap(4.4, .46, -.9, 1.1, .75, 1.1, SHELL);
  for (const [x, z] of [[-4.9, 1.6], [-3.7, 1.7], [-2.5, 1.6], [-4.8, .4], [-3.6, .5], [4.9, 1.6], [3.7, 1.7]]) {
    b.box(x, .46, z, .98, .85, .98, BAG, { top: .94, lid: SHELL });
  }
  // awning
  for (const [x, z] of [[-5.4, -1.9], [-2.4, -1.9], [-5.4, .1], [-2.4, .1]]) b.beam([x, .4, z], [x, 2.7, z], .035, STEEL);
  b.box(-3.9, 2.7, -.9, 3.4, .06, 2.4, [.05, .16, .10]);
  b.man(.2, .46, -1.9, 0, -1, 1, OILSKIN);
  b.man(3.4, .46, -2, 0, 1, 2, OILSKIN);
  b.man(-1.9, .46, .9, -1, 0, 3, YELLOW);
  b.as(LAMP, 0, 0, () => { b.box(-1.1, 3.6, -1.9, .3, .16, .2, [.8, .8, .74], { bottom: true }); b.box(1.1, 3.6, -1.9, .3, .16, .2, [.8, .8, .74], { bottom: true }); });
  // the boat of 4.95 tons on the other side
  const tow = [[-5.2, 1.15, 1, .95], [-1, 1.3, 1.15, .95], [2.6, 1.15, .85, 1.1], [4.6, .6, .3, 1.35], [5.6, .05, .03, 1.6]];
  tow.z = 4.05;
  b.hull(tow, WHITE, BLUE, DECK);
  b.box(-2.6, .66, 4.05, 2.1, 1.75, 1.5, WHITE, { top: .94 });
  b.box(-2.55, 1.6, 4.05, 2.06, .5, 1.47, GLASS, { top: .97 });
  b.box(-2.6, 2.42, 4.05, 2.4, .08, 1.8, BLUE);
  b.beam([-2.6, 2.5, 4.05], [-2.6, 4.1, 4.05], .03, STEEL);
  for (const x of [-3.6, -.6, 1.8]) b.box(x, .3, 2.72, .5, .5, .16, DARK);
  return b;
}
/** Laver: a flat boat under the net, the cutter across its middle, the black heap */
function laver() {
  const b = builder(LAVER);
  b.hull([[-5.8, 1.7, 1.55, .8], [-1, 1.8, 1.65, .8], [3.4, 1.7, 1.45, .85], [5.4, 1.15, .7, 1.05], [6, .7, .3, 1.15]], WHITE, BLUE, DECK);
  // the net runs over two rollers
  for (const x of [-.2, 3.9]) b.beam([x, 1.45, -2.1], [x, 1.45, 2.1], .09, STEEL);
  for (const z of [-1.6, 1.6]) for (const x of [-.2, 3.9]) b.beam([x, .5, z], [x, 1.5, z], .05, STEEL);
  b.quad([5.9, .55, -1.05], [3.9, 1.56, -1.05], [3.9, 1.56, 1.05], [5.9, .55, 1.05], WEED);
  b.quad([3.9, 1.56, -1.05], [-.2, 1.56, -1.05], [-.2, 1.56, 1.05], [3.9, 1.56, 1.05], WEED);
  b.quad([-.2, 1.56, -1.05], [-1.3, 1.1, -1.05], [-1.3, 1.1, 1.05], [-.2, 1.56, 1.05], WEED);
  b.box(1.8, .52, 0, 1, .6, 2.6, STEEL, { lid: DARK });
  b.heap(-3, .52, 0, 1.9, .7, 1.4, WEED, 9);
  b.box(-6, .1, 0, .5, 1.2, .5, DARK);
  b.man(.6, .52, -1.35, 0, 1, 1, OILSKIN);
  b.man(2.9, .52, 1.35, 0, -1, 2, YELLOW);
  b.man(-5.1, .52, .5, 1, 0, 0, FLOAT_BLUE);
  return b;
}
/** Abalone: a larger boat with a crane and a load of kelp */
function abalone() {
  const b = builder(ABALONE);
  b.hull([[-6.6, 1.75, 1.55, 1.05], [-2, 1.95, 1.75, 1.05], [2.8, 1.8, 1.45, 1.15], [5.4, 1.05, .6, 1.5], [6.8, .05, .03, 1.85]], WHITE, BLUE, DECK);
  b.box(-4.9, .77, 0, 2.3, 1.95, 2.2, WHITE, { top: .93 });
  b.box(-4.85, 1.75, 0, 2.27, .55, 2.17, GLASS, { top: .965 });
  b.box(-4.9, 2.72, 0, 2.6, .09, 2.5, BLUE);
  b.beam([-5.4, 2.8, 0], [-5.4, 4.9, 0], .035, STEEL);
  // crane: foot, arm, boom over the cages, a bundle of kelp on the hook
  b.box(-2.6, .77, 0, .5, 1.5, .5, YELLOW);
  b.beam([-2.6, 2.2, 0], [-.9, 4.3, -.9], .11, YELLOW);
  b.beam([-.9, 4.3, -.9], [.9, 3.7, -3.4], .08, YELLOW);
  b.as(ROPE, 0, 0, () => {
    b.beam([.9, 1.7, -3.4], [.9, 3.6, -3.4], .018, DARK);
    b.box(.9, .9, -3.4, .9, .85, .8, KELP, { top: .35, bottom: true });
  });
  b.heap(.9, .8, 0, 2.2, .95, 1.35, KELP, 9);
  b.heap(3.6, .88, 0, .9, .5, .8, KELP);
  b.man(-1.5, .77, -1.3, 0, -1, 1, OILSKIN);
  b.man(2.9, .8, -1.2, 0, -1, 2, YELLOW);
  return b;
}

/** { P, C, K: [kind, what, hip, number] a corner, counts: triangles by kind } */
export function boats() {
  const all = { P: [], C: [], K: [], counts: [] };
  for (const b of [oyster(), laver(), abalone()]) {
    for (const n of ['P', 'C', 'K']) for (const v of b[n]) all[n].push(v);
    all.counts.push(b.P.length / 9);
  }
  return all;
}

export const HEAD = `
attribute vec3 aWbCol; attribute vec4 aWb; // kind, what it does, hip, number of the man
attribute vec2 aWbLife; // kind, own draw
uniform float uWbTime; varying vec3 vWbCol; varying float vWbLamp;
`;
export const PLACE = `
vec3 transformed = position;
if (abs(aWb.x - aWbLife.x) > .5) transformed = vec3(0.);
else {
  float own = aWbLife.y * 6.2832;
  if (aWb.y > .5 && aWb.y < 1.5) {
    // he bends to the work and comes up again, each at his own pace
    float n = abs(aWb.w), s = sin(uWbTime * (.9 + .13 * mod(n, 10.)) + n * 2.1 + own), bend = .16 + .34 * s * s, up = transformed.y - aWb.z, way = n > 9.5 ? 0. : sign(aWb.w);
    transformed.z += way * up * sin(bend); transformed.y -= up * (1. - cos(bend));
  } else if (aWb.y > 1.5 && aWb.y < 2.5) transformed.y += aWb.x < .5 ? 1.6 * fract(uWbTime * .045 + aWbLife.y) - .8 : .5 * sin(uWbTime * .23 + own);
  // swell: heave, roll and pitch
  float roll = .022 * sin(uWbTime * .83 + own), pitch = .012 * sin(uWbTime * .61 + own * 2.);
  transformed.y += .05 * sin(uWbTime * .72 + own * 3.) + transformed.z * roll + transformed.x * pitch;
}
vWbCol = aWbCol; vWbLamp = aWb.y > 2.5 ? 1. : 0.;
`;
