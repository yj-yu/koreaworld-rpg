// 성수이로 78. Visit Seoul, restaurants/daelimchanggo/KOPf8jiyc, photo 1:
// pitched end, black drip edge, divided light, hazard posts, timber leaves,
// side glass and a hanging lamp. MUSINSA newsroom (Seongsu shopping vol. 2,
// section 3) shows the next two gables, different brickwork and three displays.
// See tests/seongsu-mill.mjs for references and the fit to the game footprints.
// All measurements, window contents and light levels are estimates. No artwork,
// labels, photographs or lettering were copied. Retain both game doors per wall.
import { S, rgb, doorOf } from './storefront-kit.js';
import { millRoofs } from './mill-roofs.js';

const site = (x, z, face, kind, span, eave, rise) => ({
  at: [x, z], face, span, eave, rise, kind, estimated: true,
  bays: [0, 1].map(side => ({ k: 'shop', kind, side, estimated: true })),
});
export const walls = [
  site(6900.05, 2746.70, 287, 'mill', 8.38, 22.64, 1.75),
  site(6896.70, 2756.15, 288, 'store', 11.04, 22.18, 2.11),
  site(6893.50, 2767.20, 287, 'hall', 10.88, 22.18, 2.11),
];

const iron = rgb(0x282725), tin = rgb(0x747774), chalk = rgb(0xe2dfd4), brass = rgb(0x9e7e50);
const oil = rgb(0x504f45), warning = rgb(0xbaa363), light = rgb(0xffdaa2), glass = rgb(0x384042);
const wood = [0x915b34, 0x9f6940, 0x875234, 0xa66e41, 0x936039].map(rgb);
const brick = { mill: rgb(0x865540), store: rgb(0x936346), hall: rgb(0xb16b4d) };

// Work from the outside of each bay towards the centre of the whole elevation.
// The width varies with the game's actual shop wall. Reversing the winding too
// keeps the bright side of a mirrored plate towards the street.
function half(W, width, mirror) {
  const at = u => mirror ? width - u : u;
  const box = (a, b, ...args) => mirror ? W.box(at(b), at(a), ...args) : W.box(a, b, ...args);
  const face = (p, d, c, s = S.paint) => {
    const q = p.map(([x, y]) => [at(x), y, d]);
    if (mirror) q.reverse();
    W.quad(q, [0, 0, 1], c, s, q.map(([x, y]) => [x, y]));
  };
  return { W, at, box, face };
}

// Gallery. The outer strips remain usable glass doors to the game's rooms.
// The central loading leaves carry steel pulls, strap hinges and a worn rail.
function gateway({ W, at, box, face }, w, side, foot, open, level) {
  const post = 1.43, jamb = post + .395, edge = w - 1.26;
  box(post - .05, edge, foot, 3.825, 0, .048, glass, S.glass);
  box(post, jamb, foot, 3.833, .048, .159, oil, S.steel);
  box(post, w, 3.825, 4.214, 0, .159, oil, S.steel);
  for (let y = .05; y < 3.26; y += .59)
    face([[post, y], [jamb, y + .29], [jamb, y + .53], [post, y + .24]], .163, warning, S.stucco);
  for (let x = post + .02; x < w - .47; x += .55)
    face([[x, 3.825], [x + .225, 3.825], [x + .467, 4.214], [x + .242, 4.214]], .163, warning, S.stucco);
  for (const u of [jamb, edge - .053]) box(u, u + .053, foot, 3.825, 0, .103, iron, S.steel);
  for (const y of [.34, .97, 1.67, 2.41, 3.15]) box(jamb, edge, y, y + .038, .043, .091, iron, S.steel);
  box(jamb + .06, edge - .068, .056, .354, .04, .084, iron, S.steel);
  box(edge, w, foot, 3.825, 0, .073, iron, S.steel);
  for (let i = 0; i < 6; i++) {
    const a = edge + .21 * i;
    box(a + .006, a + .208, foot + .028, 3.812, .073, .102, wood[(i * 3 + side) % wood.length], S.wood, 'bt');
  }
  box(w - .15, w - .11, .36, 2.805, .104, .158, iron, S.steel);
  for (const y of [.37, 2.74]) box(w - .166, w - .094, y, y + .07, .101, .156, oil, S.steel);
  if (level) for (const y of [.28, 1.82, 3.54]) {
    box(edge - .042, edge + .188, y, y + .054, .102, .129, iron, S.steel);
    for (const u of [.018, .139]) box(edge + u, edge + u + .025, y + .015, y + .041, .129, .139, tin, S.steel, 'b');
  }
  // Concrete lintel with a dark drip groove. Lamp suspended from its centre.
  box(post - .116, w, 4.213, 4.315, 0, .55, oil, S.stone);
  box(post - .12, w, 4.29, 4.36, 0, .575, tin, S.steel);
  if (!side) {
    W.cyl(at(w), .37, 3.947, 4.214, .014, .014, 6, iron, S.steel, false);
    W.cyl(at(w), .37, 3.85, 3.952, .157, .043, 10, tin, S.steel);
    W.bulb(at(w), 3.854, .37, .076, open ? light : iron);
  }
  if (!side && level) {
    // A patinated fold in the conduit and a breaker box, off the door leaf.
    W.cyl(at(post + .04), .177, .24, 1.48, .015, .015, 6, iron, S.steel, false);
    box(post + .02, post + .194, 1.46, 1.81, .16, .224, oil, S.steel);
    box(post + .043, post + .169, 1.503, 1.742, .223, .237, iron, S.steel);
  }
}

// Original fashion displays. A coat on a rail, lapels, pockets and folded
// hems in a recessed frame. Keep the three large bays, omit advert imagery.
function display({ box, face }, a, b, v, level, open) {
  const m = (a + b) * .5, span = (b - a) * .45;
  const [back, fabric, reverse] = [[0xd3c5b4, 0x775042, 0x4e382d], [0x4e4847, 0xd2cbc0, 0x938475], [0xafa999, 0x35383d, 0x67685a]][v].map(rgb);
  const h = v === 2 ? .55 : .91;
  box(a, b, .11, 3.965, 0, .047, back, S.cloth);
  for (const u of [a, b - .052]) box(u, u + .052, .11, 3.965, .046, .153, tin, S.steel);
  box(a, b, .054, .14, 0, .157, iron, S.steel);
  box(a, b, 3.799, 3.96, 0, .173, iron, S.steel);
  box(a + .08, b - .08, 3.808, 3.851, .173, .184, open ? light : iron, S.lamp);
  box(m - .012, m + .012, 2.88, 3.81, .047, .087, brass, S.steel);
  for (const side of [-1, 1]) {
    const panel = (coords, d, c) => {
      const p = coords.map(([x, y]) => [m + side * span * x, y]);
      if (side < 0) p.reverse();
      face(p, d, c, S.cloth);
    };
    panel([[.025, h], [.58, h + .04], [.46, 2.70], [.016, 3.04]], .114, fabric);
    panel([[.42, 2.25], [.78, 1.29], [.92, 1.38], [.46, 2.70]], .106, reverse);
    panel([[.02, 2.27], [.29, 2.7], [.14, 2.97], [.015, 3.04]], .121, reverse);
    if (level) panel([[.21, 1.28], [.44, 1.31], [.42, 1.51], [.21, 1.48]], .122, reverse);
  }
  if (level) for (const y of [1.37, 1.68, 1.99, 2.30]) box(m - .056, m - .022, y, y + .034, .113, .129, brass, S.steel);
}

export function front(W, o, w, bay, level, can, open, height, grade = () => 0) {
  W.closed = !open;
  const { side, kind } = o, halfWall = half(W, w, side), { at, box } = halfWall;
  const [d0, d1] = doorOf(w, bay), a = side ? w - d1 : d0, b = side ? w - d0 : d1;
  const base = grade(at(w * .5), .1) - .042;
  const color = o.c ? rgb(o.c) : brick[kind], high = kind === 'mill' ? 4.35 : kind === 'hall' ? 4.815 : 4.045;
  box(.015, a - .019, base, high, 0, .032, color, S.brick);
  box(b + .019, w, base, high, 0, .032, color, S.brick);
  box(a - .019, b + .019, 2.32, high, 0, .032, color, S.brick);
  for (const x of [a - .057, b + .005]) box(x, x + .052, base, 2.35, 0, .096, iron, S.steel);
  box(a - .057, b + .057, 2.31, 2.375, 0, .101, tin, S.steel);
  if (kind === 'mill') return gateway(halfWall, w, side, base, open, level);
  if (kind === 'store') display(halfWall, .31, a - .22, side, level, open);
  if (kind === 'hall' && side) display(halfWall, b + .18, w - .68, 2, level, open);
  // Curtain wall and the vertical steel mullions of the tall entrance.
  const l = kind === 'store' ? a - .137 : b + .17, r = kind === 'store' ? w : w - .43;
  if (!side || kind === 'store') {
    const low = kind === 'store' ? 2.37 : .127;
    box(l, r, low, 4.023, .034, .051, glass, S.glass);
    for (const t of [l, r - .041]) box(t, t + .041, low, 4.031, 0, .129, tin, S.steel);
    for (const y of [low, 2.55, 3.64]) box(l, r, y, y + .043, 0, .11, tin, S.steel);
    if (kind === 'hall') {
      for (const f of [.21, .79]) box(l + (r - l) * f, l + (r - l) * f + .044, .127, 4.03, .045, .137, chalk, S.steel);
      box(l, r, .03, .127, 0, .146, chalk, S.stone);
      box(l, r, .71, .78, .05, .095, brass, S.steel);
    }
  }
  box(.012, w, 4.021, 4.087, 0, .16, tin, S.steel);
}

export function create(THREE, scene) {
  return { walls, front, lintel: 2.31, ...millRoofs(THREE, scene, walls) };
}
