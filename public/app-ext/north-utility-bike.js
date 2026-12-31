// Utility roadster of the northern cities, in metres, +Z forward, ground at y = 0. An original design without maker marks. Dimensions
// are estimates from common 28 inch roadsters. Nobody is part of the model: north-cycles.js seats one of the game's citizens on it.
// Wheels, crank, pedals and saddle are shared with the street bicycles (traffic-ext/bicycle.js), as are the three versions
// 'detail' (up to 10,000 triangles), 'plain' (about 5,000) and 'far' (up to 1,500).
import { FIT, bikeGeometry } from '../traffic-ext/bicycle.js';
import { add, mix, TAU } from '../traffic-ext/bike-kit.js';

const { sin, cos, PI, abs } = Math;
export const rim = FIT.north.R, axle = FIT.north.front;
const iron = 0x4c5156, chrome = 0xc6c9c5, black = 0x202127, brass = 0xae8050;
// 0 and 2: high crossbar. 1 and 3: low swept tube. 1 carries canvas panniers, 2 a cloth parcel on the rack instead of a basket bag. 3 carries produce.
const FRAME = [0x26544e, 0x19867f, 0x263243, 0x42483d], BAG = [0x3f4d58, 0x695040, 0];
const at = (i, p) => [i * p[0], p[1], p[2]];
const RACK = [.776, -.805, -.306], GUARDS = [[FIT.north.rear, .10 * PI, 1.12 * PI], [FIT.north.front, .24 * PI, 1.04 * PI]];
// Flared open basket: x and z from -1 to 1, t from the floor to the rim.
const basket = (x, z, t) => [x * (.145 + .052 * t), .727 + .232 * t, .582 + z * (.105 + .039 * t)];
// Rings of a soft bag along y from [y, half width, half depth, z].
const bag = (x, rows, n) => rows.map(([y, w, d, z]) => Array.from({ length: n }, (_, j) => { const f = TAU * j / n, p = v => Math.sign(v) * abs(v) ** .6; return [x + w * p(cos(f)), y, z + d * p(sin(f))]; }));
const LINER = [[.738, .124, .086, .582], [.80, .138, .094, .582], [.870, .150, .102, .582], [.905, .132, .086, .578], [.918, .070, .044, .576]];
const PARCEL = [[.788, .130, .180, -.556], [.815, .168, .206, -.556], [.880, .182, .212, -.556], [.945, .172, .196, -.556], [.980, .132, .150, -.556], [.990, .060, .070, -.556]];
const PANNIER = [[.462, .050, .122, -.610], [.490, .076, .150, -.610], [.712, .084, .168, -.607], [.785, .070, .152, -.607], [.804, .040, .124, -.607]];
const FLAP = [[.660, .0885, .172, -.607], [.722, .0885, .173, -.607], [.790, .076, .162, -.607], [.812, .044, .132, -.607]];

// Two heads of napa cabbage in the wire basket, a tied sack on the carrier.
// Fold the leaves back over the pale centre. The two heights and lean angles keep the heads distinct from a distance.
function produce(grid, quad, level) {
  const fine = level === 2, near = level > 0, n = fine ? 8 : 6;
  const ring = sample => Array.from({ length: n }, (_, j) => sample(TAU * j / n, j));
  function seal(loop, color, flip = false) {
    const p = flip ? loop.slice().reverse() : loop;
    for (let i = 1; i + 2 < n; i += 2) quad(color, p[0], p[i], p[i + 1], p[i + 2]);
  }
  for (const side of [-1, 1]) {
    const head = (t, r, a) => [
      side * (.066 + .038 * t) + r * cos(a),
      .732 + (side < 0 ? .366 : .327) * t,
      .582 + side * (.028 * t - .008) + r * sin(a) * 1.26
    ];
    const rows = near ? [[0, .031], [.47, .071], [.86, .065], [.98, .044], [1, .013]] : [[0, .044], [.58, .074], [.92, .068], [1, .017]];
    const shades = near ? [0xc0cf80, 0x659032, 0xa5bc4a, 0xd9d861] : [0xa9b966, 0x6c972e, 0xb9ca55];
    const core = grid(i => shades[i],
      rows.map(([t, r]) => ring(a => head(t, r, a))), { closed: true });
    seal(core[0], 0xc2c587);
    seal(core.at(-1), 0xf1e888, true);
    if (!near) continue;
    const u = fine ? [-1, -.56, -.10, .10, .56, 1] : [-1, -.15, .15, 1];
    const blades = fine ? [[.12, .052, .53], [.48, .076, .90], [.73, .082, .84], [.93, .085, .76], [1, .053, .64]] : [[.13, .050, .5], [.65, .086, .95], [.995, .062, .68]];
    for (let j = 0; j < 5; j++) {
      const a = j * TAU / 5 + side * .4;
      const leaf = blades.map(([t, r, w]) => u.map(v => {
        const wave = sin(9 * v + j * 7);
        const tip = t * t * t * (.041 * sin(2 * j) + .013 * wave - .069 * v * v);
        return head(t + tip, r * (1 + .096 * wave * t + .067 * t * cos(j)), a + w * v + t * .21);
      }));
      grid((i, k) => k === (u.length / 2 - 1) ? (i > 1 ? 0x9aba4b : 0xe4e0aa) :
        i ? [0x558536, 0x7da441, 0x96b43e][(j + i + k) % 3] : 0x9cb84e, leaf);
    }
  }
  // The two bands indent the load and wrap under the rails. Gather the loose end behind the wheel.
  const cord = 0x494d43, gold = 0xceb35a, weave = 0xdabd63;
  const rows = near ? [
    [.371, .091], [.40, .127], [.457, .139], [.464, .132, cord], [.479, .132], [.555, .147], [.681, .142], [.696, .132, cord], [.711, .132], [.722, .141], [.766, .114],
    [.812, .039, cord], [.827, .031], [.85, .047], [.864, .065]
  ] : [[.371, .105], [.46, .142], [.70, .142], [.77, .120], [.83, .035], [.862, .058]];
  // Six-sided rings miss the vertical axis. Preserve the same height and contact with the rack.
  const height = n === 6 ? 2 / Math.sqrt(3) : 1;
  const bundle = rows.map(([d, w, color], i) => ring((a, k) => {
    const tail = d > .80, pleat = tail && k % 2 ? .56 : 1;
    if (tail) a += (d - .80) * 10;
    const half = tail ? w * pleat : Math.min(.127, w * .94);
    const h = .908 + half * sin(a) * (tail ? 1 : height);
    const strap = color === cord || rows[i - 1]?.[2] === cord;
    return [cos(a) * w * pleat, h < .8 && strap ? .768 : Math.max(.781, h), -d + (tail ? .013 * sin(3 * a) : 0)];
  }));
  grid((i, j) => rows[i][2] || (i > 11 && j % 2 ? 0xb99143 : j % 3 ? gold : weave), bundle, { closed: true });
  seal(bundle[0], weave);
  seal(bundle.at(-1), 0xa68b46, true);
}

function full(style) {
  const coat = FRAME[style], step = style % 2 > 0;
  return ({ tube, lathe, pod, box, grid, quad, coil, seg, cap, F, fine, both, T, saddle, grip, glow }) => {
    const [cy, cz] = F.crank, S = F.saddle, G = F.grip, H = F.hub, head = [.945, .333], low = [.722, .403], seat = [.806, -.152];
    const line = (c, pts, r, n = 5, o) => tube(c, pts, r, { n: fine ? n : Math.min(n, 5), caps: false, ...o });
    // Lugged steel frame: sleeves at the joints, not smooth welds.
    tube(coat, [T(head), T(low)], .0215, { n: 16 });
    tube(coat, [T([.748, .394]), T([cy, cz])], .0185, { n: 14 });
    tube(coat, [T([cy, cz]), T(seat)], .0175, { n: 14 });
    if (step) tube(coat, [T([.820, .372]), T([.640, .180]), T([.530, .020]), T([.505, -.062])], .0165, { n: 14, k: 4 });
    else tube(coat, [T([.880, .353]), T([.788, -.146])], .0165, { n: 14 });
    const top = step ? [.820, .372] : [.880, .353], sleeve = (a, b, t0, t1, r) => tube(coat, [T(mix(a, b, t0)), T(mix(a, b, t1))], r, { n: 14 });
    if (fine) { sleeve(head, low, -.02, .10, .0255); sleeve(head, low, .86, 1.02, .0255); sleeve([.748, .394], [cy, cz], .02, .10, .0215); sleeve([.748, .394], [cy, cz], .90, .98, .0215);
    sleeve([cy, cz], seat, .92, 1, .0215); if (!step) { sleeve(top, [.788, -.146], .02, .10, .0195); sleeve(top, [.788, -.146], .90, .98, .0195); } }
    both(i => {
      tube(coat, [[i * .034, cy, cz - .018], [i * .052, cy + .006, -.20], [i * .062, H, F.rear]], [.0115, .0105, .0095], { n: 10, k: 3 });
      tube(coat, [[i * .014, seat[0] - .020, seat[1] - .004], [i * .046, .590, -.340], [i * .062, H + .010, F.rear]], [.0090, .0085, .0085], { n: 10, k: 3 });
      box(iron, [i * .063, H, F.rear], [.007, .036, .050], .002);
      // Raked fork, bright crown caps.
      tube(coat, [[i * .034, .706, .410], [i * .054, .600, .440], [i * .058, .440, .482], [i * .060, H, F.front]], [.0150, .0145, .0115, .0090], { n: 12, k: 4 });
      if (fine) lathe(chrome, [[-.002, .012], [.004, .017], [.010, .012], [.012, 0]], [i * .034, .716, .407], { axis: [0, 1, -.3], n: 12 });
    });
    box(coat, [0, .706, .409], [.088, .026, .042], .008);
    line(chrome, [T([.832, -.158]), T([S[0] - .054, S[1] + .004])], .0130, 12);
    tube(iron, [T([.798, -.150]), T([.820, -.156])], .0225, { n: 14 });
    line(iron, [[-.024, .808, -.176], [.030, .808, -.176]], .0045, 6, { caps: true });
    // Sprung saddle.
    saddle(S);
    both(i => coil(chrome, [i * .046, S[0] - .092, S[1] - .092], [i * .046, S[0] - .040, S[1] - .092], .0145, .0028, fine ? 4 : 1.6, 3));
    line(iron, [[-.052, S[0] - .094, S[1] - .092], [0, S[0] - .078, S[1] - .02], [.052, S[0] - .094, S[1] - .092]], .0045, 6, { k: 3 });
    // Mudguards with stays, a bright tip and a flap.
    for (const [z, a0, a1] of GUARDS) {
      const n = seg(34, 14), R = F.R + .022, sheet = (d, w) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n, m = seg(8, 4); return Array.from({ length: m + 1 }, (_, j) => { const u = -1 + 2 * j / m, r = R - d - .015 * abs(u) ** 2.2; return [w * u, H + r * sin(a), z + r * cos(a)]; }); });
      const out = sheet(0, .033), inner = sheet(.0025, .031);
      grid(chrome, out); if (fine) grid(iron, inner);
      if (fine) for (const j of [0, out[0].length - 1]) grid(chrome, [out.map(r => r[j]), inner.map(r => r[j])]);
      for (const i of [0, n]) grid(chrome, [out[i], inner[i]]);
      for (const a of z < 0 ? [1.06 * PI, .74 * PI] : [.98 * PI, .62 * PI]) both(i => line(chrome, [[i * .064, H, z], [i * .034, H + (R - .012) * sin(a), z + (R - .012) * cos(a)]], .0027, 4));
      const p = [0, H + R * sin(a1), z + R * cos(a1)]; box(black, add(p, [0, -.030, z < 0 ? -.002 : -.004]), [.058, .070, .004], .001);
    }
    // Closed chain case with a raised rib, on the right.
    const M = [[-.590, .046], [-.540, .062], [-.40, .058], [-.20, .070], [-.06, .092], [.040, .100], [.098, .070]].map(([z, h]) => { const c = cy + (H - cy) * Math.max(0, -z / .54); return [z, .0125, c - h * .72, c + h * .80, -.050]; });
    pod(coat, M, { n: 16, k: 3, p: .5 });
    pod(chrome, M.slice(1, 5).map(([z, w, b, t, x]) => [z, .0138, (b + t) / 2 - .006, (b + t) / 2 + .006, x]), { n: 8, k: 3, p: .5 });
    // North road bars swept back to the rider, with rod brakes under them.
    tube(chrome, [T([.930, .338]), T([1.034, .305])], .0130, { n: 14 });
    tube(chrome, [T([1.026, .308]), T([1.042, .345])], [.0150, .0165], { n: 12 });
    const bar = i => [[0, 1.040, .345], [.075, 1.050, .345], [.165, 1.072, .310], [.215, 1.077, .240], [G[0] + .030, G[1], G[2] - .068]].map(p => at(i, p));
    tube(chrome, [...bar(-1).reverse(), ...bar(1).slice(1)], .0110, { n: 12, k: 4 });
    both(i => {
      grip(i, G, .95);
      line(chrome, [at(i, [.300, 1.046, .150]), at(i, [.235, 1.034, .232]), at(i, [.170, 1.036, .296]), at(i, [.060, 1.010, .352]), [i * .020, 1.004, .352]], [.0060, .0050, .0045, .0045, .0045], 6, { k: 3, caps: true });
      if (fine) line(chrome, [at(i, [.165, 1.070, .309]), at(i, [.165, 1.036, .300])], .0055, 6);
    });
    line(chrome, [T([1.004, .352]), T([.752, .428])], .0045, 6);
    // Stirrups that hold the brake pads to the rims.
    for (const [z, y, d] of [[F.front, .690, -.128], [F.rear, .690, .100]]) {
      line(chrome, [[-.030, y - .110, z + d * 1.35], [-.036, y, z + d], [0, y + .030, z + d * .92], [.036, y, z + d], [.030, y - .110, z + d * 1.35]], .0045, 6, { k: 3 });
      both(i => box(black, [i * .030, y - .110, z + d * 1.35], [.012, .018, .044], .002));
    }
    if (fine) line(chrome, [[.030, .742, .420], [.034, .330, .060], [.034, .470, -.260], [.030, .640, -.430]], .0035, 5, { k: 3 });
    lathe(chrome, [[-.008, .012], [-.006, .025], [.004, .026], [.016, .017], [.020, 0]], [-.115, 1.076, .330], { axis: [0, 1, 0], n: 18 });
    // Rear carrier: rails, slats, struts and a sprung clamp.
    const [ry, r0, r1] = RACK, slats = fine ? 7 : 5;
    line(iron, [[.066, ry, r1], [.080, ry, r1 - .05], [.080, ry, r0 + .04], [.050, ry, r0], [-.050, ry, r0], [-.080, ry, r0 + .04], [-.080, ry, r1 - .05], [-.066, ry, r1]], .0075, 8, { k: 2, caps: true });
    for (let i = 0; i < slats; i++) { const z = r1 - .030 - i * (r1 - r0 - .06) / (slats - 1); line(iron, [[-.080, ry, z], [.080, ry, z]], .0055, 6); }
    both(i => { line(iron, [[i * .068, H + .012, F.rear], [i * .080, ry, r0 + .12]], .0060, 6); line(iron, [[i * .068, H + .016, F.rear + .008], [i * .080, ry, r1 - .10]], .0060, 6); line(iron, [[i * .066, ry, r1], [i * .018, .770, -.168]], .0060, 6); });
    if (style < 2) line(chrome, [[-.045, ry + .010, r0 + .06], [-.045, ry + .026, r1 - .05], [.045, ry + .026, r1 - .05], [.045, ry + .010, r0 + .06]], .0042, 6, { k: fine ? 2 : 1, caps: true });
    // Double leg stand folded under the back hub, dynamo on the fork.
    both(i => line(iron, [[i * .070, H - .004, F.rear], [i * .082, H - .070, F.rear - .140], [i * .078, H - .118, F.rear - .235]], .0065, 7, { k: 2, caps: true }));
    line(iron, [[-.078, H - .118, F.rear - .235], [.078, H - .118, F.rear - .235]], .0065, 7, { caps: true });
    lathe(chrome, [[0, 0], [.002, .014], [.052, .015], [.060, .010], [.074, .010, black], [.078, 0]], [.082, .560, .452], { axis: [0, 1, 0], n: 14 });
    line(iron, [[.058, .600, .442], [.082, .590, .452]], .006, 6);
    // Wire basket: rolled rim, fine lattice, stays to the front hub.
    const n = fine ? 13 : 8, wire = (a, b, r = .0024) => tube(iron, [a, b], r, { n: 4, bevel: false, caps: false });
    for (const [t, r] of [[0, .0055], [.34, .0026], [.67, .0026], [1, .0075]]) {
      for (const z of [-1, 1]) tube(iron, [basket(-1, z, t), basket(1, z, t)], r, { n: 6 });
      both(i => tube(iron, [basket(i, -1, t), basket(i, 1, t)], r, { n: 6 }));
    }
    for (let j = 1; j < n; j++) { const u = -1 + 2 * j / n; for (const s of [-1, 1]) { wire(basket(u, s, 0), basket(u, s, 1)); wire(basket(s, u, 0), basket(s, u, 1)); } if (fine) wire(basket(u, -1, 0), basket(u, 1, 0)); }
    if (!fine) grid(iron, [[basket(-1, -1, 0), basket(1, -1, 0)], [basket(-1, 1, 0), basket(1, 1, 0)]]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) wire(basket(x, z, 0), basket(x, z, 1), .0050);
    both(i => line(iron, [[i * .068, H, F.front], [i * .110, .560, .640], basket(i * .8, .5, 0)], .0050, 6, { k: 2 }));
    box(iron, [0, .860, .430], [.050, .030, .110], .006);
    // Headlamp ahead of the basket, reflector behind the carrier.
    glow(() => lathe(0xede8d7, [[.024, .037], [.031, .028], [.034, 0]], [0, .869, .728], { axis: [0, 0, 1], n: 20 }));
    lathe(chrome, [[-.040, 0], [-.036, .018], [-.012, .034], [.022, .042], [.025, .036]], [0, .869, .728], { axis: [0, 0, 1], n: 20 });
    lathe(0xac3527, [[-.004, .030], [-.012, .026], [-.013, 0]], [0, .756, r0 - .012], { axis: [0, .1, 1], n: 16 });
    line(iron, [[0, ry, r0], [0, .756, r0 - .008]], .007, 6);
    // Loads.
    const sack = (c, x, rows) => { const P = bag(x, rows, fine ? 12 : 10); grid(c, P, { closed: true }); cap(typeof c === 'function' ? c(0) : c, P[0], false); cap(typeof c === 'function' ? c(9) : c, P.at(-1), true); };
    if (style === 3) produce(grid, quad, fine ? 2 : 1);
    else if (style !== 2) {
      sack(BAG[style], 0, LINER);
      line(black, [[-.070, .905, .580], [-.056, .972, .580], [.056, .972, .580], [.070, .905, .580]], .0050, 6, { k: 3 });
    } else {
      sack(i => i < 1 ? 0x8f7658 : i > 2 ? 0xc0ab85 : 0xb19b72, 0, PARCEL);
      const hug = (o, k) => line(iron, PARCEL.map(([y, w, d, z]) => k ? [o, y, z - d * k * (1 - (o / w) ** 2 * .18)] : 0).filter(Boolean), .0048, 5, { k: 2 });
      both(i => { for (const k of [-1, 1]) hug(i * .072, k * 1.012); line(iron, [[i * .072, .992, -.625], [i * .072, .994, -.487]], .0048, 5); });
      both(i => line(iron, PARCEL.map(([y, w]) => [i * w * 1.012, y, -.556]), .0048, 5, { k: 2 })); line(iron, [[-.06, .993, -.556], [.06, .993, -.556]], .0048, 5);
      if (fine) for (const x of [-.072, .072]) lathe(iron, [[-.004, .010], [.006, .010], [.008, 0]], [x, .994, -.556], { axis: [0, 1, 0], n: 8 });
    }
    if (style === 1) both(i => {
      sack(0x55584a, i * .166, PANNIER); sack(0x78624c, i * .166, FLAP);
      for (const z of [-.690, -.530]) {
        line(0x4c3c33, [[i * .180, .806, z], [i * .246, .775, z], [i * .257, .690, z], [i * .255, .575, z]], .010, 6, { flat: .4, up: [1, 0, 0], k: 2 });
        box(brass, [i * .260, .640, z], [.006, .030, .034], .001);
      }
      line(0x4c3c33, [[i * .070, .795, -.607], [i * .150, .815, -.607]], .012, 6, { flat: .4 });
    });
  };
}

function outline(style) {
  const coat = FRAME[style], step = style % 2 > 0;
  return ({ quad, grid, bar, slab, F, both }) => {
    const [cy, cz] = F.crank, [sy, sz] = F.saddle, G = F.grip, B = [0, cy, cz], low = [0, .722, .403], top = [0, .945, .333], seat = [0, .806, -.152];
    bar(coat, low, B, .021, 4); bar(coat, low, top, .023, 5); bar(coat, B, seat, .018, 4);
    if (step) { bar(coat, [0, .82, .372], [0, .60, .130], .017, 4); bar(coat, [0, .60, .130], [0, .505, -.062], .017, 4); } else bar(coat, [0, .88, .353], [0, .788, -.146], .017, 4);
    both(i => { const h = [i * .06, F.hub, F.rear]; bar(coat, [i * .03, cy, cz], h, .011); bar(coat, [i * .014, seat[1] - .02, seat[2]], h, .009); bar(coat, [i * .046, .706, .410], [i * .060, F.hub, F.front], .013); });
    bar(chrome, seat, [0, sy - .05, sz], .014, 4); bar(chrome, top, [0, 1.040, .345], .014, 4);
    both(i => { bar(chrome, [0, 1.040, .345], [i * .165, 1.072, .310], .012, 4); bar(chrome, [i * .165, 1.072, .310], [i * .225, 1.076, .255], .012, 4); bar(black, [i * .222, 1.076, .258], [i * .305, 1.076, .145], .017, 4); });
    slab(black, [0, sy - .018, sz - .07], [.14, .036, .12]); slab(black, [0, sy - .020, sz + .06], [.05, .03, .16]);
    for (const [z, a, b] of GUARDS) { const arc = (x, r) => Array.from({ length: 11 }, (_, i) => { const t = a + (b - a) * i / 10; return [x, F.hub + r * sin(t), z + r * cos(t)]; }); grid(chrome, [arc(-.033, F.R + .008), arc(0, F.R + .022), arc(.033, F.R + .008)]); }
    slab(coat, [-.050, (cy + F.hub) / 2, -.235], [.024, .12, .66]);
    const [ry, r0, r1] = RACK, mid = (r0 + r1) / 2;
    slab(iron, [0, ry, mid], [.160, .010, r1 - r0]); both(i => { bar(iron, [i * .068, F.hub, F.rear], [i * .080, ry, r0 + .12], .006); });
    slab(0xac3527, [0, .756, r0 - .014], [.052, .052, .014]); slab(0xede8d7, [0, .869, .745], [.066, .066, .034]);
    const c = [0, 1].map(t => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, z]) => basket(x, z, t)));
    for (const t of [0, .5, 1]) for (let i = 0; i < 4; i++) bar(iron, mix(c[0][i], c[1][i], t), mix(c[0][(i + 1) % 4], c[1][(i + 1) % 4], t), t === 1 ? .008 : .004);
    for (let i = 0; i < 4; i++) for (const t of [0, .25, .5, .75]) bar(iron, mix(c[0][i], c[0][(i + 1) % 4], t), mix(c[1][i], c[1][(i + 1) % 4], t), .0035);
    quad(iron, ...c[0]);
    const sack = (color, x, rows) => { const P = bag(x, rows, 8); grid(color, P, { closed: true }); quad(color, P.at(-1)[1], P.at(-1)[3], P.at(-1)[5], P.at(-1)[7]); };
    if (style === 3) produce(grid, quad, 0);
    else if (style !== 2) sack(BAG[style], 0, [LINER[0], LINER[2], LINER[4]]); else sack(0xb19b72, 0, [PARCEL[0], PARCEL[2], PARCEL[4]]);
    if (style === 1) both(i => { sack(0x55584a, i * .166, [PANNIER[0], PANNIER[1], PANNIER[2]]); sack(0x78624c, i * .166, [FLAP[0], FLAP[2], FLAP[3]]); });
  };
}

export const roadster = (THREE, style = 0, level = 'plain') => bikeGeometry(THREE, 'north', level, (level === 'far' ? outline : full)(style));
