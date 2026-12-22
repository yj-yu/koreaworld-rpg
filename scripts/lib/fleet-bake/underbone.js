// Country motorbike of the street traffic: a 110 cc class underbone, the step-through that farms, markets and post rounds use.
// 17 inch wire-spoked wheels, round lamp in a cowl on the handlebar, pressed spine frame, broad leg shields, lying single cylinder,
// two chrome dampers, flat bench seat. Metres, +Z forward, +X left, ground at y = 0. Original design without a maker's marks,
// proportions follow the class (wheelbase 1.22 m, seat .77 m), all of it estimated.
// Saddle, foot bar and grips are the contact points of the shared rider (scooter.js seated).
import { add, mix, TAU } from '../../../public/traffic-ext/bike-kit.js';

const tyre = 0x17191c, black = 0x1b1f25, satin = 0x2b313a, slate = 0x454f5a, cast = 0x7d878f, steel = 0x9aa6ad, chrome = 0xc8cccc;
const ivory = 0xdcd8c8, ice = 0xc5f3ff, ruby = 0xf2273d, amber = [1.24, .42, .045], leather = 0x20242a;
const { sin, cos, PI, abs } = Math, R = .285, FRONT = .655, REAR = -.565;

export function underbone(K, { paint, at, both, link, level, keep }) {
  const { tube, lathe, patch, pod, box, grid, cap, quad } = K, fine = level === 2, far = level === 0;

  function wheel(z, w) {
    const c = [0, R, z], ties = [], L = (color, rows, n) => { n = 4 * Math.round(n * [.4, .72, 1][level] / 4); ties.push(lathe(color, rows, c, { n: 99, least: n })[0][0]); };
    L(tyre, far ? [[-w * .9, .216], [0, R], [w * .9, .216]] : !fine ? [[-w * .62, .214], [-w, .250], [0, R], [w, .250], [w * .62, .214]] : [[-w * .62, .214], [-w, .240], [-w * .92, .264], [-w * .45, .281], [0, R], [w * .45, .281], [w * .92, .264], [w, .240], [w * .62, .214]], 28);
    L(steel, far ? [[-.022, .214], [0, .196], [.022, .214]] : !fine ? [[-.022, .214], [-.026, .206], [.026, .206], [.022, .214]] : [[-.022, .214], [-.028, .220], [-.025, .208], [-.012, .202], [.012, .202], [.025, .208], [.028, .220], [.022, .214]], 28);
    L(cast, far ? [[-.046, 0], [-.040, .060], [.040, .050], [.046, 0]] : !fine ? [[-.052, 0], [-.044, .058], [.030, .064], [.052, 0]] : [[-.052, 0], [-.052, .024], [-.044, .058], [-.034, .064], [.030, .064], [.036, .040], [.046, .034], [.052, 0]], 18); // brake drum
    for (let k = 0, m = [4, 20, 28][level]; k < m; k++) {
      const s = k & 1 ? 1 : -1, a = TAU * k / m, b = a + (k & 2 ? .30 : -.30), on = (x, r, f) => [x, R + r * sin(f), z + r * cos(f)];
      ties.push(tube(chrome, [on(s * .030, .060, b), on(s * .004, .204, a)], .0019, { n: 3, bevel: false, caps: false })[0][0]);
    }
    link(satin, ...ties);
  }
  keep(() => wheel(REAR, .042));
  keep(() => wheel(FRONT, .036));

  // ---- fork, front mudguard ----
  const axle = [.072, R, FRONT], crown = [.066, .800, .405], leg = t => mix(axle, crown, t);
  both(i => {
    const P = t => at(i, leg(t));
    tube(cast, [add(P(0), [0, -.022, .010]), P(.42)], .019, { n: 22 });
    tube(chrome, [P(.40), P(.66)], .0135, { n: 20 });
    if (fine) lathe(black, [[0, .021], [.014, .021], [.018, .014]], P(.41), { axis: add(P(1), P(0), -1), n: 20 });
    tube(paint, [P(.64), P(1)], .027, { n: 24, bevel: !far });
    if (!far) lathe(steel, [[.018, 0], [.018, .013], [.030, .013], [.030, 0]].map(([x, r]) => [i * x, r]), P(0), { n: 6, least: 6 });
  });
  if (!far) lathe(steel, [[-.080, .008], [.080, .008]], [0, R, FRONT], { n: 8 });
  if (fine) tube(black, [[.060, .270, .600], [.095, .46, .555], [.085, .66, .475], [.05, .86, .40]], .0045, { n: 6, k: 3 });
  // Pressed guard: rounded crown, straight valance down both sides.
  const guard = (z, a0, a1, n, r, w, deep) => {
    n = [6, 12, 16][level];
    const sheet = (o, k) => Array.from({ length: n + 1 }, (_, i) => {
      const a = a0 + (a1 - a0) * i / n, e = Math.min(1, i / 2, (n - i) / 2) * .6 + .4;
      return [[-1, deep * e], [-1, .020], [-.82, .006], [-.40, 0], [0, -.002], [.40, 0], [.82, .006], [1, .020], [1, deep * e]].filter((_, j) => !far || j % 2 === 0).map(([x, d]) => [x * w * k, R + (r - d - o) * sin(a), z + (r - d - o) * cos(a)]);
    });
    const out = sheet(0, 1), inner = sheet(fine ? .004 : .012, .94);
    grid(paint, out); if (!far) grid(black, inner, { flip: true });
    for (const j of far ? [] : [0, 8]) grid(chrome, [out.map(p => p[j]), inner.map(p => p[j])]);
    if (!far) for (const i of [0, n]) grid(paint, [out[i], inner[i]]);
  };
  guard(FRONT, .16 * PI, .98 * PI, 16, .316, .056, .062);
  guard(REAR, .20 * PI, 1.03 * PI, 16, .330, .064, .080);
  if (!far) patch(black, [[[0, .262, .345], [.04, .262, .343]], [[0, .175, .352], [.046, .172, .350]]], 2, 4, { inside: [0, .22, .6] }); // mud flap

  // ---- frame, head and leg shields ----
  tube(paint, [[0, .885, .385], [0, .735, .345], [0, .575, .235], [0, .500, .075], [0, .520, -.080], [0, .590, -.190]], [.056, .058, .058, .056, .058, .062], { n: 28, k: 5, flat: 1.2, up: [1, 0, 0] });
  // Cover in front of the head tube, widening to the fork yoke.
  patch(paint, [
    [[0, .925, .490], [.050, .922, .478], [.084, .910, .425]],
    [[0, .830, .520], [.062, .826, .502], [.098, .815, .425]],
    [[0, .740, .535], [.056, .736, .518], [.092, .728, .445]],
    [[0, .660, .532], [.042, .656, .520], [.074, .650, .470]],
  ], 14, 16, { rim: .010, rimColor: satin, inside: [0, .8, .3] });
  if (!far) box(satin, [0, .748, .535], [.050, .030, .006], .001); // blank horn grille
  const shield = d => [
    [[.052, .845, .392], [.118, .832, .376], [.176, .795, .335]],
    [[.066, .720, .432], [.150, .706, .402], [.228, .676, .326]],
    [[.072, .580, .425], [.162, .566, .396], [.243, .540, .306]],
    [[.080, .440, .385], [.166, .428, .358], [.238, .405, .276]],
    [[.092, .335, .335], [.156, .322, .310], [.208, .322, .256]],
  ].map(r => r.map(p => add(p, [0, 0, -d])));
  patch(ivory, shield(0), 24, 16, { rim: far ? 0 : .009, inside: [.1, .6, 0] });
  if (!far) patch(ivory, shield(.007), 24, 16, { inside: [.1, .6, 1.4] });

  // ---- handlebar cowl, lamp, clock ----
  pod(paint, [[.290, .052, .972, 1.018], [.340, .092, .950, 1.044], [.430, .100, .925, 1.056], [.540, .096, .908, 1.056], [.606, .087, .904, 1.060]], { n: 66, k: 4, p: .92 });
  const lamp = [0, .982, .606], front = { axis: [0, 0, 1], n: 99, least: [8, 14, 22][level] };
  keep(() => {
  lathe(chrome, [[-.010, .084], [.006, .087], [.012, .080], [.004, .072]], lamp, front);
  lathe(0x5c6b78, [[.003, .073], [.004, .052, ice], [.010, .040], [.014, .020], [.015, 0]], lamp, front);
  });
  if (!far) lathe(chrome, [[0, .046], [.010, .046], [.012, .040, 0x10161c], [.010, .038, 0x10161c], [.010, 0]], [0, 1.040, .345], { axis: [0, .80, -.60], n: 30 });
  if (fine) { // clock face: ticks and a resting needle
    const N = [0, .80, -.60], U = [0, .60, .80], P = (x, y) => add(add([x, 1.040, .345], U, y), N, .0112);
    const bar = (a, r0, r1, w, c) => { const d = [cos(a), sin(a)], n = [-d[1] * w, d[0] * w]; quad(c, P(d[0] * r0 + n[0], d[1] * r0 + n[1]), P(d[0] * r0 - n[0], d[1] * r0 - n[1]), P(d[0] * r1 - n[0], d[1] * r1 - n[1]), P(d[0] * r1 + n[0], d[1] * r1 + n[1])); };
    for (let k = 0; k < 9; k++) bar(PI * (1.25 - 1.5 * k / 8), .027, .034, .0012, 0xdfe5e6);
    bar(PI * 1.25, 0, .026, .0014, 0xd8452c);
  }
  both(i => {
    const P = p => at(i, p);
    tube(paint, far ? [P([.060, 1.000, .425]), P([.168, 1.020, .360])] : [P([.060, 1.000, .425]), P([.115, 1.012, .392]), P([.168, 1.020, .360])], [.040, .032, .023], { n: 22, k: far ? 1 : 3, bevel: !far });
    if (!far) tube(chrome, [P([.150, 1.020, .356]), P([.245, 1.02, .350])], .0110, { n: 18 });
    lathe(black, (far ? [[.150, .016], [.342, .019], [.342, 0]] : [[.232, .0215], [.237, .0215], [.240, .0170], [.330, .0170], [.333, .0205], [.342, .0205], [.342, 0]]).map(([x, r]) => [i * x, r]), [0, 1.02, .35], { n: 22 });
    if (!far) box(satin, P([.208, 1.020, .352]), [.040, .044, .044], .008);
    if (!far) tube(chrome, [P([.196, 1.018, .392]), P([.250, 1.012, .404]), P([.330, 1.008, .394])], .0058, { n: 12, k: 3 });
    // Round mirror on a long stalk.
    tube(chrome, far ? [P([.196, 1.035, .362]), P([.262, 1.150, .368])] : [P([.196, 1.035, .362]), P([.215, 1.115, .372]), P([.262, 1.150, .368])], .0046, { n: 12, k: far ? 1 : 3 });
    lathe(black, (far ? [[-.004, 0, 0x9db6c2], [-.004, .050], [.018, .040], [.018, 0]] : [[-.004, 0], [-.004, .046, 0x9db6c2], [-.006, .050, chrome], [.006, .052], [.018, .036], [.024, 0]]).map(([x, r, c]) => [x, r, c]), P([.268, 1.172, .372]), { axis: [i * -.10, -.04, 1], n: 34, least: [6, 10, 14][level] });
    // Indicators, front and rear.
    for (const [p, q, d] of [[[.080, .952, .500], [.150, .946, .505], 1], [[.050, .600, -.770], [.128, .600, -.775], -1]]) {
      if (!far) tube(satin, [P(p), P(q)], .008, { n: 10, bevel: false, caps: false });
      if (far) box(amber, P(q), [.050, .046, .040]);
      else lathe(satin, [[-.026, 0], [-.020, .020], [.004, .029, amber], [.018, .024], [.024, 0]], P(q), { axis: [0, 0, d], n: 22 });
    }
  });

  // ---- engine: lying cylinder under the frame, foot bar, pedals ----
  pod(cast, [[-.175, .050, .225, .335], [-.130, .078, .195, .365], [.050, .078, .190, .372], [.110, .052, .215, .345]], { n: 28, k: 3, p: .62 });
  if (far) box(cast, [0, .285, .170], [.125, .120, .125]);
  else for (let j = 0; j < 6; j++) box(j & 1 ? cast : slate, [0, .285, .118 + j * .021], [j & 1 ? .092 : .132, j & 1 ? .088 : .126, .0215], .001);
  box(cast, [0, .285, .262], [.112, .112, .048], .010);
  if (!far) lathe(steel, [[-.060, .026], [-.066, .024], [-.066, 0]], [0, .290, .264], { n: 14 });
  if (!far) lathe(steel, [[.060, .026], [.066, .024], [.066, 0]], [0, .290, .264], { n: 14 });
  if (!far) lathe(cast, [[.070, .078], [.092, .074], [.100, .060], [.104, .030, slate], [.104, 0]], [0, .275, -.010], { n: 34 }); // generator cover, left
  if (!far) lathe(cast, [[-.070, .070], [-.094, .068], [-.101, .058], [-.101, 0]], [0, .285, .020], { n: 34 }); // clutch cover, right
  if (!far) lathe(cast, [[-.070, .048], [-.088, .046], [-.092, 0]], [0, .262, -.090], { n: 24 });
  if (fine) for (const [x, y, z] of [[.1005, .338, .015], [.1005, .230, -.055], [.1005, .230, .035], [-.1012, .338, .045], [-.1012, .235, .045], [-.1012, .285, -.035]]) lathe(steel, [[0, .007], [.005 * Math.sign(x), .006], [.005 * Math.sign(x), 0]], [x, y, z], { n: 6, least: 6 });
  if (!far) tube(black, [[0, .372, .100], [0, .415, .110], [0, .450, .060]], [.022, .020, .026], { n: 18, k: 3 }); // inlet
  if (!far) tube(slate, [[-.225, .345, .135], [-.110, .335, .115], [0, .180, .060], [.110, .335, .115], [.225, .345, .135]], .010, { n: 16, k: 3 });
  both(i => {
    if (!far) box(black, at(i, [.188, .354, .135]), [.108, .028, .034], .008);
    if (!far) tube(slate, [at(i, [.075, .300, -.205]), at(i, [.190, .336, -.265])], .008, { n: 10 });
    if (!far) box(black, at(i, [.188, .340, -.265]), [.080, .022, .026], .004);
  });
  if (!far) tube(steel, [[.108, .262, -.060], [.128, .262, .090], [.170, .268, .150]], .0055, { n: 10, k: 3 }); // gear lever, brake pedal, kick starter
  if (!far) tube(black, [[.140, .270, .150], [.182, .270, .150]], .009, { n: 12 });
  if (!far) tube(steel, [[-.108, .235, -.020], [-.128, .240, .110], [-.175, .262, .165]], .0060, { n: 10, k: 3 });
  if (!far) tube(steel, [[-.098, .262, -.090], [-.135, .275, -.110], [-.142, .390, -.190]], .0075, { n: 12, k: 3 });
  if (!far) tube(black, [[-.140, .392, -.190], [-.190, .396, -.190]], .010, { n: 12 });

  // ---- back end ----
  both(i => {
    tube(satin, [at(i, [.064, .305, -.150]), at(i, [.078, R, REAR - .030])], .015, { n: 20, flat: 1.3 });
    const lo = at(i, [.096, .305, -.590]), hi = at(i, [.112, .655, -.500]), p = t => mix(lo, hi, t), ax = add(hi, lo, -1);
    const rows = []; for (let k = 0; k <= 8; k += far ? 8 : 1) rows.push([.06 + .0278 * k, k & 1 ? .0265 : .0205]);
    lathe(black, rows, lo, { axis: ax, n: 24, least: [4, 6, 10][level] });
    const rod = tube(satin, [lo, p(.18)], .013, { n: 18, bevel: !far }), can = tube(chrome, [p(.60), p(.97)], .027, { n: 26, bevel: !far });
    const eyes = far ? [] : [lo, hi].map(e => lathe(steel, [[-.012, 0], [-.012, .013], [.014, .013], [.014, 0]], e, { n: 14 }));
    link(satin, can[0][0], rod[0][0], ...far ? [] : [eyes[0][1][0]]); // the damper hangs on the frame, it does not roll with the wheel
  });
  pod(satin, [[-.635, .012, .245, .325, .092], [-.590, .016, .218, .352, .092], [-.300, .015, .236, .346, .090], [-.135, .010, .252, .330, .088]], { n: 22, k: 3, p: .6 }); // chain case
  if (!far) lathe(steel, [[-.092, 0], [-.092, .012], [.104, .012], [.104, 0]], [0, R, REAR], { n: 6, least: 6 });
  link(satin, [.092, .300, -.300], [.064, .305, -.200], [.064, .310, -.200]);
  pod(paint, [[-.660, .074, .598, .690], [-.540, .106, .560, .705], [-.340, .116, .500, .705], [-.160, .108, .480, .700], [-.030, .070, .500, .690]], { n: 30, k: 4, p: .62 });
  patch(ivory, [
    [[.108, .662, -.085], [.124, .668, -.270], [.112, .664, -.465]],
    [[.118, .575, -.070], [.132, .572, -.260], [.118, .590, -.445]],
    [[.104, .488, -.110], [.118, .478, -.250], [.108, .515, -.395]],
  ], 14, 18, { rim: .012, inside: [0, .6, -.27] });
  if (!far) both(i => lathe(steel, [[0, .009], [i * .005, .008], [i * .005, 0]], at(i, [.128, .575, -.260]), { n: 12 }));
  // Bench seat with a strap.
  pod(leather, far ? [[-.610, .100, .702, .765], [-.480, .140, .694, .790], [-.170, .132, .686, .767], [.012, .060, .682, .736]] : [[-.610, .088, .705, .752], [-.590, .122, .700, .778], [-.480, .140, .694, .790], [-.320, .142, .690, .782], [-.170, .132, .686, .767], [-.050, .104, .682, .758], [.012, .060, .682, .736]], { n: 34, k: 3, p: .52 });
  if (!far) tube(0x3a4048, [[-.138, .712, -.395], [-.132, .784, -.395], [0, .7925, -.395], [.132, .784, -.395], [.138, .712, -.395]], .0075, { n: 10, k: 3, flat: .35, caps: false });
  if (!far) pod(chrome, [[-.605, .130, .694, .703], [-.300, .1455, .682, .692], [.000, .075, .672, .682]], { n: 20, k: 3, p: .5 });

  // Tail lamp, plate and its bracket.
  box(satin, [0, .598, -.795], [.074, .080, .060], .010);
  box(ruby, [0, .612, -.832], [.092, .050, .034], .008);
  box(amber, [0, .577, -.826], [.070, .014, .028], .001);
  box(satin, [0, .505, -.850], [.030, .150, .012], .002);
  box(0x2f5f9c, [0, .470, -.876], [.211, .134, .003], .001);
  box(0xeef1f0, [0, .470, -.8775], [.203, .126, .003], .001);
  box(satin, [0, .470, -.873], [.217, .140, .004], .001);

  // Exhaust low on the right: bend, long chromed can, slotted guard.
  tube(cast, [[-.020, .225, .270], [-.050, .165, .225], [-.100, .150, .080], [-.118, .172, -.120], [-.124, .196, -.240]], .0150, { n: 20, k: 4 });
  const a = [-.124, .194, -.225], b = [-.142, .268, -.800];
  tube(chrome, [a, mix(a, b, .14), mix(a, b, .5), mix(a, b, .94), b], [.016, .034, .037, .037, .024], { n: 30, k: 3 });
  if (!far) lathe(satin, [[0, .013], [.030, .012], [.030, .009, black], [.004, 0]], b, { axis: add(b, a, -1), n: 18 });
  tube(satin, [mix(a, b, .22), mix(a, b, .52)].map(p => add(p, [-.010, .008, 0])), .036, { n: 22, bevel: false });
  link(satin, mix(a, b, .5), [-.075, .30, -.300], [-.075, .31, -.300]);
  // Stands.
  if (!far) both(i => tube(black, [at(i, [.070, .215, -.170]), at(i, [.100, .110, -.300]), at(i, [.128, .098, -.345])], .009, { n: 12, k: 2 }));
  if (!far) tube(black, [[-.095, .125, -.285], [.095, .125, -.285]], .0075, { n: 10 });
  if (!far) tube(slate, [[.105, .205, .030], [.138, .165, -.080], [.150, .150, -.230]], .0085, { n: 12, k: 2 });
}
