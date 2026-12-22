// Bicycles, metres, +Z forward, +X left, ground at y = 0. No rider in the model: whoever rides is seated on it by cycle-rider.js.
//  'city'  a plain flat-bar bicycle for the street (no green frame, no basket, so that it does not read as a city's public bike)
//  'share' the public share bike of Seoul: step-through, mudguards, chain case, front basket, lock unit. No logo or lettering.
// Dimensions are estimates from common adult sizes (28 inch and 24 inch wheels, 165 mm cranks). Built in the browser, no files.
import { kit, weld, add, mix, curve, flipX, TAU } from './bike-kit.js';

const { sin, cos, PI, abs, max } = Math;
// Contact points for the rider. bar: centre of the grip, turn: rise of the crank, reach: crank length.
export const FIT = {
  city: { R: .342, rear: -.52, front: .52, hub: .342, crank: [.285, -.015], reach: .165, pedal: .125, saddle: [.905, -.205], grip: [.262, .962, .338], ratio: 2.4 },
  share: { R: .333, rear: -.52, front: .55, hub: .33, crank: [.315, 0], reach: .155, pedal: .125, saddle: [.925, -.185], grip: [.262, 1.052, .262], ratio: 2 },
  // The utility roadster of the northern cities, drawn by app-ext/north-utility-bike.js with the shared parts below.
  north: { R: .335, rear: -.54, front: .54, hub: .335, crank: [.318, .008], reach: .165, pedal: .125, saddle: [.930, -.160], grip: [.262, 1.076, .205], ratio: 2, lean: .35 },
};
// Part tags, read by bikeMaterial: what turns, and what takes the paint colour.
const STILL = 0, REAR = 1, FRONT = 2, CRANK = 3, PEDAL = 4, PAINT = 8, GLOW = 16;
const rubber = 0x16181a, wall = 0x24272a, black = 0x1a1d21, satin = 0x2c3136, steel = 0xaab3b9, silver = 0xc9d0d4, chrome = 0xd8dee1, dark = 0x3b4248;
const lin = c => [c >> 16 & 255, c >> 8 & 255, c & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const both = f => [-1, 1].forEach(f), at = (i, p) => [i * p[0], p[1], p[2]];

// Triangles of one bicycle: { position, normal, color, tag, index }. fine adds the fittings that only show from a few steps away:
// chain links, chainring teeth, all spokes, cables and bolts (about 10,000 triangles, else about 5,000).
// body(tools) draws the frame and fittings of a bicycle kept in another file, on these wheels, cranks and pedals.
export function bikeParts(style = 'city', fine = true, body) {
  const F = FIT[style], share = style !== 'city', pos = [], col = [], tag = [], seen = new Map();
  let part = STILL, paint = 0;
  const K = kit((c, ...p) => {
    let v = seen.get(c); if (!v) seen.set(c, v = lin(c));
    for (const a of p) { pos.push(...a); col.push(...v); tag.push(part | paint); }
  }, fine ? .47 : .1, fine ? {} : { bar: 6, body: 8 });
  const { tube, lathe, patch, pod, box, grid, coil, seg, cap } = K;
  const spin = (p, f) => { const was = part; part = p; f(); part = was; }, painted = f => { paint = PAINT; f(); paint = 0; };
  const green = 0x178a4c, frame = share ? 0xe4e8e8 : 0xffffff, coat = share ? f => f() : painted;
  const [cy, cz] = F.crank;

  function wheel(z, tagged, front) {
    const c = [0, F.hub, z], R = F.R - (F.R - F.hub > .001 ? .003 : 0), w = share ? .021 : .0175, r = R - w * 1.75, L = (color, rows, o) => lathe(color, rows, c, { n: 48, least: fine ? 26 : 22, ...o });
    spin(tagged, () => {
      // Tyre with a tread band and a reflective line on its wall.
      if (!fine) L(rubber, [[-w * .70, r], [-w * .98, r + w * .7, share ? 0xb9bfc2 : rubber], [-w * .84, r + w * 1.1], [0, R], [w * .84, r + w * 1.1, share ? 0xb9bfc2 : rubber], [w * .98, r + w * .7], [w * .70, r]]);
      else L(rubber, [[-w * .66, r], [-w * .98, r + w * .55, share ? rubber : wall], [-w * .93, r + w * .85, share ? 0xb9bfc2 : rubber], [-w * .86, r + w * 1.05], [-w * .5, r + w * 1.56], [0, R], [w * .5, r + w * 1.56], [w * .86, r + w * 1.05, share ? 0xb9bfc2 : rubber], [w * .93, r + w * .85, share ? rubber : wall], [w * .98, r + w * .55], [w * .66, r]]);
      if (!fine) L(share ? silver : satin, [[-w * .72, r + .003], [-w * .70, r - .012], [0, r - .024], [w * .70, r - .012], [w * .72, r + .003]]);
      else L(share ? silver : satin, [[-w * .72, r + .003], [-w * .74, r - .006, share ? chrome : dark], [-w * .66, r - .015], [-w * .3, r - .024], [w * .3, r - .024], [w * .66, r - .015, share ? silver : satin], [w * .74, r - .006], [w * .72, r + .003]]);
      const flange = share ? .032 : .026, hw = share ? .034 : .030, n = fine ? 32 : 16;
      if (!fine) L(share ? silver : satin, [[-.048, .010], [-hw, .013], [-hw, flange], [-hw + .006, .014], [hw - .006, .014], [hw, flange], [hw, .013], [.048, .010]], { n: 14, least: 8 });
      else L(share ? silver : satin, [[-.048, .006], [-.046, .011], [-hw - .003, .013], [-hw - .002, flange], [-hw + .002, flange], [-hw + .006, .014], [hw - .006, .014], [hw - .002, flange], [hw + .002, flange], [hw + .003, .013], [.046, .011], [.048, .006]], { n: 20, least: 10 });
      // Spokes laced to alternating flanges, two crossed directions.
      for (let k = 0; k < n; k++) {
        const s = k % 2 ? 1 : -1, a = TAU * k / n, b = a + (k % 4 < 2 ? 1 : -1) * .95;
        tube(steel, [[s * hw, F.hub + (flange - .003) * sin(b), z + (flange - .003) * cos(b)], [s * .003, F.hub + (r - .022) * sin(a), z + (r - .022) * cos(a)]], .0011, { n: 3, caps: false, k: 1 });
      }
      for (const s of [-1, 1]) box(0xe58a20, [0, F.hub + s * r * .62, z], [.010, .050, .018], .002);
      if (fine) tube(black, [[0, F.hub, z + r - .02], [0, F.hub, z + r - .062]], .0028, { n: 6 });
      if (!share) { // disc rotor on the left with cut arms
        L(steel, [[hw + .010, .062], [hw + .012, .062], [hw + .012, .080], [hw + .010, .080], [hw + .010, .062]], { n: 40, least: 18 });
        for (let k = 0; k < 6; k++) { const a = TAU * k / 6; tube(satin, [[hw + .011, F.hub + .014 * sin(a), z + .014 * cos(a)], [hw + .011, F.hub + .063 * sin(a + .5), z + .063 * cos(a + .5)]], .0035, { n: 4, flat: .5, caps: false }); }
      }
      if (!front && !share) for (let k = 0; k < (fine ? 6 : 2); k++) L(k % 2 ? dark : steel, [[-.030 - k * .0032, .012], [-.030 - k * .0032, .062 - k * .0062], [-.0318 - k * .0032, .062 - k * .0062], [-.0318 - k * .0032, .012]], { n: 26, least: 14 }); // cassette
    });
    for (const s of [-1, 1]) lathe(chrome, [[s * .056, .005], [s * .056, .010], [s * .063, .010], [s * .066, .006], [s * .066, 0]], c, { n: 6, least: 6 });
  }
  wheel(F.rear, REAR, false); wheel(F.front, FRONT, true);

  // ---- crank set, pedals, chain (drive side is the right, -X) ----
  const ring = share ? .078 : .088, line = share ? -.050 : -.044;
  lathe(satin, [[-.036, .012], [-.036, .021], [.036, .021], [.036, .012]], [0, cy, cz], { n: 18, least: 10 });
  spin(CRANK, () => {
    const c = [0, cy, cz], teeth = fine && !body ? 44 : 0, n = teeth ? teeth * 2 : 20;
    const P = [[line + .0015, 0], [line + .0015, 1], [line - .0015, 1], [line - .0015, 0]].map(([x, o]) => Array.from({ length: n }, (_, j) => { const a = TAU * j / n, r = o ? ring + (teeth && j % 2 ? .0045 : 0) : ring - .013; return [x, cy + r * sin(a), cz + r * cos(a)]; }));
    grid(share ? silver : dark, P, { closed: true });
    for (let k = 0; k < 5; k++) { const a = TAU * k / 5 + .3; tube(share ? silver : satin, [[line, cy + .012 * sin(a), cz + .012 * cos(a)], [line, cy + (ring - .008) * sin(a), cz + (ring - .008) * cos(a)]], [.009, .005], { n: 6, flat: .5 }); }
    lathe(satin, [[-.075, 0], [-.075, .012], [-.040, .014], [.040, .014], [.075, .012], [.075, 0]], c, { n: 14, least: 8 });
    // The left arm points forward and the right arm back at rest.
    both(i => tube(share ? silver : satin, [[i * .070, cy, cz], [i * .076, cy, cz + i * F.reach * .5], [i * .083, cy, cz + i * F.reach]], [.0125, .009, .0105], { n: 10, flat: .62, k: 3 }));
  });
  spin(PEDAL, () => both(i => {
    const x = i * F.pedal, z = cz + i * F.reach;
    tube(steel, [[i * .080, cy, z], [i * .165, cy, z]], .0055, { n: 8 });
    for (const d of [-1, 1]) { box(black, [x, cy, z + d * .038], [.082, .018, .013], .004); box(0xe58a20, [x, cy, z + d * .0452], [.044, .010, .002], .0005); }
    for (const d of fine ? [-1, 0, 1] : [-1, 1]) box(black, [x + d * .036, cy, z], [.010, .016, .072], .003);
    for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) if (fine) lathe(steel, [[-.011, 0], [-.011, .0016], [.011, .0016], [.011, 0]], [x + a * .036, cy, z + b * .038], { axis: [0, 1, 0], n: 5, least: 5 });
  }));
  const chain = (r0, r1, c0, c1) => { // outer tangents round the ring and the sprocket
    const d = [c1[0] - c0[0], c1[1] - c0[1]], l = Math.hypot(...d), base = Math.atan2(d[0], d[1]), lean = Math.acos((r0 - r1) / l), pts = [], m = seg(16, 8);
    const P = (c, r, a) => [line, c[0] + r * sin(a), c[1] + r * cos(a)];
    for (let j = 0; j <= m; j++) pts.push(P(c0, r0, base + lean + (TAU - 2 * lean) * j / m));
    for (let j = 0; j <= m; j++) pts.push(P(c1, r1, base - lean + 2 * lean * j / m));
    pts.push(pts[0]);
    const link = pts.flatMap((p, j) => { const e = pts[j + 1]; if (!e) return [p]; const n = Math.hypot(...add(e, p, -1)) > .1 ? (fine ? 36 : 4) : 1; return Array.from({ length: n }, (_, k) => mix(p, e, k / n)); });
    const side = link.map((p, j) => { const a = link[max(0, j - 1)], b = link[Math.min(link.length - 1, j + 1)], t = Math.atan2(b[1] - a[1], b[2] - a[2]); return [0, cos(t), -sin(t)]; });
    grid((i, j) => i % 2 ? steel : dark, link.map((p, j) => [[-.0035, -.004], [-.0035, .004], [.0035, .004], [.0035, -.004]].map(([x, o]) => add(add(p, side[j], o), [x, 0, 0]))), { closed: true });
  };
  if (!share) chain(ring + .002, .034, [cy, cz], [F.hub, F.rear]);

  const T = (p, x = 0) => [x, p[0], p[1]], hubY = F.hub;
  if (body) body({ ...K, F, fine, both, T, saddle, grip, glow: f => spin(GLOW, f) }); else if (!share) city(); else seoul();

  function saddle([y, z], nose = 1) {
    pod(black, [[z - .125, .050, y - .034, y - .004], [z - .108, .072, y - .040, y + .002], [z - .06, .076, y - .040, y], [z, .056, y - .036, y - .006], [z + .06 * nose, .032, y - .032, y - .006], [z + .115 * nose, .023, y - .030, y - .006], [z + .140 * nose, .014, y - .026, y - .010]], { n: 24, k: 4, p: .72 });
    pod(0x33383d, [[z - .100, .012, y - .002, y + .0035], [z - .05, .012, y - .004, y + .0015], [z + .05, .007, y - .010, y - .004]], { n: 10, k: 3 }); // relief channel
    both(i => tube(steel, [[i * .030, y - .036, z - .10], [i * .021, y - .056, z - .05], [i * .021, y - .056, z + .04], [i * .010, y - .032, z + .105]], .0035, { n: 6, k: 4 }));
    box(satin, [0, y - .058, z - .01], [.050, .020, .036], .005);
  }
  function lever(i, g, inner) {
    box(satin, at(i, [inner, g[1] - .004, g[2] + .012]), [.026, .024, .026], .006);
    tube(silver, [at(i, [inner, g[1] - .010, g[2] + .024]), at(i, [inner + .030, g[1] - .018, g[2] + .040]), at(i, [g[0] + .010, g[1] - .024, g[2] + .036]), at(i, [g[0] + .036, g[1] - .024, g[2] + .040])], [.0065, .0055, .0045, .0055], { n: 8, k: 4, flat: .7 });
  }
  function grip(i, g, sweep) {
    const a = at(i, add(g, [-.062, 0, sweep * .062])), b = at(i, add(g, [.062, 0, -sweep * .062]));
    tube(black, [a, b], .0165, { n: 14 });
    for (let k = 0; k < (fine ? 9 : 0); k++) { const p = mix(a, b, .1 + k * .1), q2 = mix(a, b, .14 + k * .1); tube(satin, [p, q2], .0175, { n: 12, bevel: false }); }
    tube(satin, [mix(a, b, .97), mix(a, b, 1.04)], .0185, { n: 14 });
  }
  function stand() {
    tube(satin, [[.030, .300, -.09], [.050, .285, -.13], [.085, .270, -.36], [.088, .262, -.40]], [.010, .008, .007, .010], { n: 8, k: 3 });
  }

  function city() {
    const bb = [cy, cz], seatTop = [.760, -.150], headTop = [.868, .330], headLow = [.742, .366], S = F.saddle;
    painted(() => {
      // Hydroformed main tubes, slim stays, bridge plates.
      tube(frame, [T(headLow), T([.735, .368])], .0225, { n: 16 });
      tube(frame, [T(headTop), T(headLow)], .0215, { n: 18 });
      tube(frame, [T([.752, .362]), T([.640, .270]), T([.470, .138]), T([.300, .004])], [.0225, .0245, .0235, .021], { n: 18, k: 5, flat: 1.12, up: [1, 0, 0] });
      tube(frame, [T([.842, .336]), T([.806, .190]), T([.772, .020]), T([.738, -.142])], [.0185, .0175, .0165, .0155], { n: 16, k: 5 });
      tube(frame, [T(bb), T(seatTop)], .0168, { n: 16 });
      both(i => {
        tube(frame, [[i * .030, cy + .004, cz - .020], [i * .046, cy + .012, -.15], [i * .060, hubY - .008, -.40], [i * .060, hubY - .002, F.rear + .012]], [.0125, .0110, .0085, .0095], { n: 12, k: 5 });
        tube(frame, [[i * .012, .722, -.140], [i * .034, .660, -.210], [i * .056, .480, -.392], [i * .060, hubY + .010, F.rear + .008]], [.0095, .0085, .0078, .0088], { n: 12, k: 5 });
        box(frame, [i * .060, hubY, F.rear], [.008, .040, .044], .003);
      });
      tube(frame, [[-.036, .605, -.264], [.036, .605, -.264]], .0065, { n: 8 });
      // Straight-bladed fork.
      box(frame, [0, .722, .374], [.074, .030, .044], .010);
      both(i => tube(frame, [[i * .032, .720, .375], [i * .050, .650, .402], [i * .056, .480, .464], [i * .057, hubY, F.front]], [.0150, .0145, .0125, .0095], { n: 14, k: 5, flat: 1.15, up: [1, 0, 0] }));
    });
    for (const [p, r] of [[headTop, .0245], [headLow, .0255]]) { const d = add(T(headTop), T(headLow), -1); lathe(satin, [[-.004, .018], [-.004, r], [.005, r], [.005, .018]], T(p), { axis: d, n: 20 }); }
    // Decal bands on the down tube and head badge plate, blank.
    tube(dark, [T([.585, .226]), T([.505, .164])], .0252, { n: 18, k: 2, flat: 1.12, up: [1, 0, 0], caps: false });
    tube(satin, [T([.744, -.146]), T([.766, -.152])], .0195, { n: 16 });
    tube(satin, [T([.750, -.147]), T([S[0] - .052, S[1] + .008])], .0136, { n: 14 });
    saddle(S);
    // Stem, spacers, flat bar with a slight sweep.
    tube(satin, [T([.868, .330]), T([.918, .3155])], .0165, { n: 16 });
    tube(satin, [T([.912, .317]), T([.940, .366])], [.0175, .0165], { n: 14 });
    tube(black, [at(-1, [.31, F.grip[1], .330]), at(-1, [.20, .958, .346]), at(-1, [.09, .943, .368]), [0, .940, .370], [.09, .943, .368], [.20, .958, .346], [.31, F.grip[1], .330]], .0125, { n: 12, k: 4 });
    both(i => { grip(i, F.grip, .12); lever(i, F.grip, .186); });
    // Hoses to the calipers, gear cable, bell, front light, rear light, stand.
    tube(black, [[.186, .952, .362], [.130, .905, .418], [.050, .800, .412], [.062, .640, .412], [.066, .430, .478]], .0028, { n: 6 });
    tube(black, [[-.186, .952, .362], [-.120, .900, .415], [-.030, .800, .385], [-.026, .700, .335], [-.026, .470, .125], [-.040, .310, -.060], [-.066, .335, -.430]], .0026, { n: 6 });
    box(satin, [.052, hubY + .062, F.front - .052], [.024, .046, .030], .006);
    box(satin, [.050, hubY + .058, F.rear + .060], [.024, .046, .030], .006);
    lathe(chrome, [[-.010, .010], [-.008, .019], [.002, .020], [.010, .014], [.013, 0]], [-.120, .972, .362], { axis: [0, 1, .2], n: 16 });
    lathe(satin, [[-.030, .010], [-.026, .016], [.022, .018], [.028, .017, 0xe9f3f6], [.024, .013], [.024, 0]], [.105, .968, .392], { axis: [0, -.08, 1], n: 16 });
    lathe(0xb3141c, [[-.010, .014], [-.024, .013], [-.028, 0]], T([.812, -.190]), { axis: [0, .1, 1], n: 14 });
    stand();
    // Rear gear: hanger, cage, two pulleys.
    box(satin, [-.066, hubY - .036, F.rear - .006], [.012, .038, .030], .005);
    tube(satin, [[-.052, hubY - .058, F.rear + .004], [-.050, hubY - .132, F.rear + .038]], .009, { n: 8, flat: .45 });
    for (const p of [[-.052, hubY - .060, F.rear + .006], [-.050, hubY - .128, F.rear + .036]]) lathe(dark, [[-.003, 0], [-.003, .015], [.003, .015], [.003, 0]], p, { n: 12 });
    // Bottle in its cage on the down tube.
    const a = [0, .487, .146], d = [0, .185, .150], b = t => add(a, d, t), up = [0, .030, -.037];
    lathe(0x9fb3be, [[0, 0], [0, .030], [.110, .033], [.122, .026], [.134, .033], [.160, .033, dark], [.166, .029, dark], [.182, .020, dark], [.186, .009, dark], [.200, .009, dark], [.200, 0]], add(b(-.05), up), { axis: d, n: 18 });
    for (const t of [.10, .40]) tube(satin, [add(b(t), [-.010, 0, 0]), add(add(b(t), up), [-.037, 0, 0]), add(add(b(t), up, 1.9), [0, 0, 0]), add(add(b(t), up), [.037, 0, 0]), add(b(t), [.010, 0, 0])], .003, { n: 6, k: 4 });
  }

  function seoul() {
    const headTop = [.905, .392], headLow = [.735, .442], S = F.saddle;
    // One large low tube, reinforced at the head, runs down to the crank.
    tube(frame, [T([.790, .425]), T([.600, .340]), T([.430, .215]), T([.350, .090]), T([cy + .010, -.010])], [.030, .031, .031, .029, .026], { n: 18, k: 5, flat: 1.1, up: [1, 0, 0] });
    tube(frame, [T(headTop), T(headLow)], .024, { n: 18 });
    tube(frame, [T([cy, 0]), T([.690, -.112])], .0195, { n: 16 });
    both(i => {
      tube(frame, [[i * .034, cy, -.018], [i * .056, cy + .006, -.20], [i * .064, hubY, F.rear]], [.013, .011, .010], { n: 12, k: 4 });
      tube(frame, [[i * .016, .650, -.105], [i * .050, .560, -.250], [i * .064, hubY + .010, F.rear]], [.011, .010, .009], { n: 12, k: 4 });
      box(frame, [i * .064, hubY, F.rear], [.008, .040, .046], .003);
      tube(frame, [[i * .036, .728, .444], [i * .056, .660, .470], [i * .062, .500, .514], [i * .062, hubY, F.front]], [.0155, .015, .013, .010], { n: 14, k: 4 });
    });
    box(frame, [0, .732, .444], [.086, .030, .048], .011);
    for (const [p, r] of [[headTop, .027], [headLow, .028]]) lathe(satin, [[-.005, .018], [-.005, r], [.006, r], [.006, .018]], T(p), { axis: add(T(headTop), T(headLow), -1), n: 20 });
    // Green sleeve on the low tube, quick clamp, tall seat post with height marks.
    tube(green, [T([.560, .315]), T([.470, .249])], .0325, { n: 18, k: 2, flat: 1.1, up: [1, 0, 0], caps: false });
    tube(satin, [T([.682, -.110]), T([.716, -.117])], .0235, { n: 16 });
    tube(satin, [[-.022, .700, -.114], [-.044, .702, -.112], [-.050, .690, -.060]], .0045, { n: 8, k: 3 });
    tube(chrome, [T([.700, -.114]), T([S[0] - .055, S[1] + .014])], .0145, { n: 14 });
    if (fine) for (let k = 0; k < 5; k++) tube(satin, [T([.745 + k * .020, -.1245 - k * .0052]), T([.747 + k * .020, -.125 - k * .0052])], .0149, { n: 14, caps: false });
    saddle(S, .95);
    // Mudguards: rolled section, stays, white tail flash.
    for (const [z, a0, a1] of [[F.rear, .10 * PI, 1.10 * PI], [F.front, .22 * PI, 1.02 * PI]]) {
      const n = seg(30, 14), R = F.R + .020, sheet = (d, w) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n, m = seg(8, 4); return Array.from({ length: m + 1 }, (_, j) => { const u = -1 + 2 * j / m, r = R - d - .016 * abs(u) ** 2.4; return [w * u, hubY + r * sin(a), z + r * cos(a)]; }); });
      const out = sheet(0, .034), inner = sheet(.003, .032), k = Math.round(n * .86), rear = z < 0;
      grid(green, out.slice(0, k + 1)); grid(rear ? 0xe9eeec : green, out.slice(k)); grid(black, inner);
      for (const j of [0, out[0].length - 1]) grid(green, [out.map(r => r[j]), inner.map(r => r[j])]);
      for (const i of [0, n]) grid(green, [out[i], inner[i]]);
      for (const a of rear ? [.98 * PI, .62 * PI] : [.95 * PI]) both(i => tube(chrome, [[i * .064, hubY, z], [i * .034, hubY + (R - .016) * sin(a), z + (R - .016) * cos(a)]], .0024, { n: 5, caps: false }));
    }
    // Skirt guard over the upper half of the back wheel.
    both(i => {
      const n = seg(18, 8), P = Array.from({ length: n + 1 }, (_, j) => { const a = PI * (.24 + .52 * j / n); return [.150, .235, .322].map(r => [i * (.052 - .012 * (r - .15) / .17), hubY + r * sin(a), F.rear + r * cos(a)]); });
      grid(green, P); grid(0xe9eeec, P.map(r => [.42, .58].map(t => add(mix(r[1], r[2], t), [i * .0012, 0, 0]))));
      if (fine) for (const l of [P.map(r => r[0]), P.map(r => r[2]), P[0], P[n]]) tube(green, l, .0028, { n: 6, k: 1 });
    });
    // Closed chain case.
    const M = [[-.565, .058], [-.45, .062], [-.25, .070], [-.08, .088], [.03, .096], [.085, .070]].map(([z, h]) => [z, .0135, cy + (hubY - cy) * max(0, -z / .52) - h * .62, cy + (hubY - cy) * max(0, -z / .52) + h * .72, line - .004]);
    pod(green, M, { n: 18, k: 4, p: .5 });
    pod(0xe9eeec, M.slice(1, 4).map(([z, w, b, t, x]) => [z, .0145, (b + t) / 2 - .006, (b + t) / 2 + .006, x]), { n: 10, k: 4, p: .5 });
    // Quill stem, swept bar, grips, levers, bell.
    tube(silver, [T([.900, .394]), T([.985, .370]), T([1.030, .352])], .0150, { n: 14, k: 4 });
    box(silver, [0, 1.034, .350], [.050, .034, .036], .010);
    tube(silver, [at(-1, [.318, 1.050, .240]), at(-1, [.20, 1.054, .286]), at(-1, [.09, 1.046, .336]), [0, 1.036, .350], [.09, 1.046, .336], [.20, 1.054, .286], [.318, 1.050, .240]], .0120, { n: 12, k: 4 });
    both(i => { grip(i, F.grip, .36); lever(i, F.grip, .190); });
    lathe(chrome, [[-.008, .012], [-.006, .021], [.003, .022], [.012, .015], [.015, 0]], [-.120, 1.066, .322], { axis: [0, 1, 0], n: 18 });
    both(i => tube(black, [[i * .186, 1.040, .310], [i * .120, 1.000, .400], [i * .030, .900, .430], [i * .024, .780, .470]], .0030, { n: 6 }));
    // Basket: rolled rim, wire walls, solid floor, bracket to the head tube.
    {
      const y0 = .845, y1 = 1.045, B = (x, z, t) => [x * (.140 + .030 * t), y0 + (y1 - y0) * t, .600 + z * (.105 + .030 * t) + .012 * t], n = fine ? 13 : 8;
      const wire = (a, b, r = .0021) => tube(dark, [a, b], r, { n: 4, bevel: false, caps: false });
      for (const [t, r] of [[0, .0048], [.36, .0024], [.70, .0024], [1, .0062]]) {
        for (const z of [-1, 1]) tube(dark, [B(-1, z, t), B(1, z, t)], r, { n: 6 });
        both(i => tube(dark, [B(i, -1, t), B(i, 1, t)], r, { n: 6 }));
      }
      for (let j = 1; j < n; j++) { const u = -1 + 2 * j / n; for (const s of [-1, 1]) { wire(B(u, s, 0), B(u, s, 1)); wire(B(s, u, 0), B(s, u, 1)); } }
      for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) wire(B(x, z, 0), B(x, z, 1), .0042);
      box(satin, [0, y0, .600], [.276, .008, .206], .003);
      box(green, add(B(0, 1, .50), [0, 0, .004]), [.200, .085, .004], .002);
      box(satin, [0, .850, .470], [.058, .034, .110], .008);
      both(i => tube(satin, [[i * .062, hubY + .006, F.front], [i * .100, .600, .640], [i * .110, y0, .650]], .0042, { n: 6, k: 4 }));
      part = GLOW;
      lathe(0xfff3d6, [[.006, .024], [.010, .018], [.011, 0]], [0, .800, .705], { axis: [0, 0, 1], n: 18 });
      lathe(0xd8140e, [[-.004, .020], [-.010, .016], [-.011, 0]], [0, .640, F.rear - .205], { axis: [0, .25, 1], n: 16 });
      part = STILL;
      lathe(satin, [[-.050, 0], [-.048, .014], [-.030, .024], [.006, .0265], [.007, .0235]], [0, .800, .705], { axis: [0, 0, 1], n: 18 });
      box(satin, [0, .826, .690], [.018, .040, .020], .004);
      lathe(satin, [[.018, 0], [.018, .018], [-.004, .0225], [-.0045, .019]], [0, .640, F.rear - .205], { axis: [0, .25, 1], n: 16 });
    }
    // Lock unit behind the saddle tube with its code plate, and the stand.
    box(0x5b646b, [0, .640, -.178], [.092, .115, .060], .014);
    box(0xf3f5f4, [0, .700, -.178], [.058, .006, .044], .002);
    for (let k = 0; fine && k < 16; k++) if ((k * 7 + (k >> 2) * 5) % 3) box(0x14181b, [-.021 + (k % 4) * .014, .7034, -.195 + (k >> 2) * .0115], [.010, .001, .008], .0004);
    lathe(green, [[0, .013], [.004, .012], [.005, 0]], [.0455, .655, -.178], { axis: [1, 0, 0], n: 14 });
    stand();
  }
  return weld(pos, col, tag);
}

// The same bicycle for the distance: a few hundred triangles with the outline, colours and turning wheels of the full one.
export function farParts(style = 'city', body) {
  const F = FIT[style], share = style !== 'city', pos = [], col = [], tag = [], green = 0x178a4c, frame = share ? 0xe4e8e8 : 0xffffff;
  let part = STILL;
  const { quad, grid } = kit((c, ...p) => { const v = lin(c); for (const a of p) { pos.push(...a); col.push(...v); tag.push(part); } });
  const bar = (c, a, b, r, n = 3) => { // plain prism
    const d = add(b, a, -1), l = Math.hypot(...d), u = d.map(v => v / l), s = abs(u[0]) > .9 ? [0, 0, 1] : [1, 0, 0], t = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]];
    grid(c, [a, b].map(o => Array.from({ length: n }, (_, i) => add(add(o, s, r * cos(TAU * i / n)), t, r * sin(TAU * i / n)))), { closed: true });
  };
  const slab = (c, [x, y, z], [w, h, d]) => { const P = [-1, 1].map(k => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => [x + i * w / 2, y + k * h / 2, z + j * d / 2])); grid(c, P, { closed: true }); quad(c, ...P[1]); };
  for (const [z, t] of [[F.rear, REAR], [F.front, FRONT]]) {
    part = t;
    const ring = (x, r) => Array.from({ length: 16 }, (_, i) => [x, F.hub + r * sin(TAU * i / 16), z + r * cos(TAU * i / 16)]);
    grid(rubber, [ring(-.017, F.hub - .036), ring(0, F.hub), ring(.017, F.hub - .036)], { closed: true });
    grid(share ? silver : satin, [ring(-.012, F.hub - .036), ring(0, F.hub - .056), ring(.012, F.hub - .036)], { closed: true });
    for (let k = 0; k < 3; k++) { const a = PI * k / 3, d = [0, sin(a) * (F.hub - .05), cos(a) * (F.hub - .05)]; bar(steel, add([0, F.hub, z], d), add([0, F.hub, z], d, -1), .003); }
    bar(satin, [-.045, F.hub, z], [.045, F.hub, z], .022, 5);
  }
  const [cy, cz] = F.crank, [sy, sz] = F.saddle, G = F.grip, B = [0, cy, cz];
  part = STILL;
  if (body) body({ quad, grid, bar, slab, F, both }); else frameAndFittings();
  part = CRANK;
  bar(share ? silver : dark, [-.046, cy, cz], [-.04, cy, cz], .085, 10);
  both(i => bar(share ? silver : satin, [i * .07, cy, cz], [i * .083, cy, cz + i * F.reach], .011));
  part = PEDAL;
  both(i => slab(black, [i * F.pedal, cy, cz + i * F.reach], [.09, .018, .09]));
  return weld(pos, col, tag);
  function frameAndFittings() {
    const low = [0, .74, share ? .43 : .368], top = share ? [0, .90, .394] : [0, .87, .33], seat = [0, share ? .69 : .745, share ? -.11 : -.147];
    part = STILL | (share ? 0 : PAINT);
    if (share) { bar(frame, low, [0, .47, .249], .029, 5); bar(green, [0, .47, .249], [0, .36, .10], .029, 5); bar(frame, [0, .36, .10], B, .027, 5); } else { bar(frame, low, B, .024, 5); bar(frame, [0, .85, .336], seat, .017, 4); }
    bar(frame, low, top, .024, 5); bar(frame, B, seat, .018, 5);
    both(i => { const h = [i * .058, F.hub, F.rear]; bar(frame, [i * .03, cy, cz - .02], h, .011); bar(frame, [i * .012, seat[1] - .03, seat[2]], h, .010); bar(frame, [i * .045, low[1] - .015, low[2] + .01], [i * .058, F.hub, F.front], .013); });
    part = STILL;
    bar(share ? chrome : satin, seat, [0, sy - .05, sz], .014, 4); bar(share ? silver : satin, top, [0, G[1] - .01, G[2] + .06], .015, 4);
    both(i => { bar(share ? silver : black, [0, G[1] - .01, G[2] + .06], [i * (G[0] - .06), G[1], G[2] + .02], .012, 4); bar(black, [i * (G[0] - .06), G[1], G[2] + .02], [i * (G[0] + .06), G[1], G[2] - .02], .017, 4); });
    slab(black, [0, sy - .018, sz - .07], [.14, .036, .12]); slab(black, [0, sy - .020, sz + .06], [.05, .03, .16]);
    if (share) {
      slab(green, [-.055, (cy + F.hub) / 2 + .01, F.rear / 2], [.027, .13, .60]); slab(0x5b646b, [0, .64, -.178], [.09, .115, .06]);
      for (const [z, a, b] of [[F.rear, .1, 1.1], [F.front, .22, 1.02]]) { const arc = x => Array.from({ length: 9 }, (_, i) => { const t = PI * (a + (b - a) * i / 8); return [x, F.hub + (F.R + .018) * sin(t), z + (F.R + .018) * cos(t)]; }); grid(green, [arc(-.034), arc(.034)]); }
      both(i => { const arc = r => Array.from({ length: 6 }, (_, j) => { const t = PI * (.24 + .104 * j); return [i * .046, F.hub + r * sin(t), F.rear + r * cos(t)]; }); grid(green, [arc(.15), arc(.32)]); });
      const b = [0, 1].map(t => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, z]) => [x * (.14 + .03 * t), .845 + .2 * t, .6 + .012 * t + z * (.105 + .03 * t)]));
      for (const t of [0, .5, 1]) for (let i = 0; i < 4; i++) bar(dark, mix(b[0][i], b[1][i], t), mix(b[0][(i + 1) % 4], b[1][(i + 1) % 4], t), t === 1 ? .006 : .004);
      for (let i = 0; i < 4; i++) for (const t of [0, .33, .67]) bar(dark, mix(b[0][i], b[0][(i + 1) % 4], t), mix(b[1][i], b[1][(i + 1) % 4], t), .003);
      quad(green, [-.1, .90, .742], [.1, .90, .742], [.1, .985, .746], [-.1, .985, .746]); quad(dark, ...b[0]);
    } else bar(0x9fb3be, [0, .56, .20], [0, .69, .28], .032, 5);
  }
}

// The three versions of a bicycle, light to heavy: seen from afar, plain, detailed.
export const LEVELS = ['far', 'plain', 'detail'];
// Several fleets ask for the same bicycle: shape it once.
const shaped = new Map();
export const bikeShape = (style, level, body) => {
  const k = style + level, old = !body && shaped.get(k);
  if (old) return old;
  const m = level === 'far' ? farParts(style, body) : bikeParts(style, level === 'detail', body);
  const made = { position: new Float32Array(m.position), normal: new Float32Array(m.normal), color: new Float32Array(m.color), tag: new Float32Array(m.tag), index: new Uint16Array(m.index) };
  if (!body) shaped.set(k, made);
  return made;
};
// Shaping one takes 5 to 60 ms, so it is done in a worker before a fleet asks. bikeReady is false while that runs: ask again next frame.
// Without workers, or when one fails, bikeGeometry shapes it on the spot as before.
const waiting = new Map();
let shaper = null, alone = typeof Worker === 'undefined';
const settle = k => { waiting.get(k)?.done(); waiting.delete(k); if (!waiting.size) { shaper?.terminate(); shaper = null; } };
const giveUp = () => { alone = true; for (const k of [...waiting.keys()]) settle(k); };
export function bikeReady(style, ...levels) {
  let all = true;
  for (const level of levels) {
    const k = style + level;
    if (alone || shaped.has(k)) continue;
    all = false;
    if (waiting.has(k)) continue;
    const w = {}; w.promise = new Promise(done => { w.done = done; });
    waiting.set(k, w);
    try {
      if (!shaper) {
        shaper = new Worker(new URL('./bike-worker.js', import.meta.url), { type: 'module' });
        shaper.onmessage = ({ data: [style, level, made] }) => { shaped.set(style + level, made); settle(style + level); };
        shaper.onerror = giveUp;
      }
      shaper.postMessage([style, level]);
    } catch { giveUp(); return true; }
  }
  return all;
}
export const bikesShaped = (style, ...levels) => { bikeReady(style, ...levels); return Promise.all(levels.map(l => waiting.get(style + l)?.promise)); };
export function bikeGeometry(THREE, style = 'city', level = 'plain', body) {
  const m = bikeShape(style, level, body), g = new THREE.BufferGeometry(), F = FIT[style];
  for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(m[k]), 3));
  g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(m.tag), 1));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(m.index), 1));
  g.userData.fit = F;
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}

// Detailed models are for medium graphics quality and up, where the sun casts shadows (src/environment.js).
const suns = new WeakMap();
export const detailed = scene => {
  if (!scene) return false;
  if (!suns.has(scene)) suns.set(scene, scene.children?.find(o => o.isDirectionalLight));
  return !!suns.get(scene)?.castShadow;
};

// How much further each version is shown while the player zooms in: distances are chosen for a 60 degree view, where the lighter
// version differs by less than a pixel.
export const zoomed = () => { const f = globalThis.__game?.camera?.fov; return f < 60 ? Math.tan(PI / 6) / Math.tan(f * PI / 360) : 1; };

// A wheel angle past this folds the instance to a point: that bicycle is drawn by another model.
export const FOLD = 100;
// Wheels, crank and pedals turn in the shader. With instances each bike has its own angles in aTurn (wheel, crank), a single bike
// reads the uniform. Only the painted tubes take the instance colour.
export function bikeMaterial(THREE, style = 'city', turn = { value: [0, 0] }) {
  const F = FIT[style], m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .22, side: THREE.DoubleSide ?? 2 }), f = v => v.toFixed(4);
  m.userData.turn = turn;
  m.onBeforeCompile = s => {
    s.uniforms.uTurn = turn;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
attribute float aPart;
#ifdef USE_INSTANCING
attribute vec2 aTurn;
#define TURN aTurn
#else
uniform vec2 uTurn;
#define TURN uTurn
#endif
vec2 roll(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
float bikeId=mod(aPart,8.),bikeA=bikeId<.5?0.:bikeId<2.5?TURN.x:TURN.y;
if(bikeId>.5&&bikeId<3.5)objectNormal.yz=roll(objectNormal.yz,bikeA);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
if(bikeId>.5){
  vec2 hub=bikeId<1.5?vec2(${f(F.hub)},${f(F.rear)}):bikeId<2.5?vec2(${f(F.hub)},${f(F.front)}):vec2(${f(F.crank[0])},${f(F.crank[1])});
  if(bikeId<3.5)transformed.yz=hub+roll(transformed.yz-hub,bikeA);
  else{vec2 arm=vec2(0.,sign(position.x)*${f(F.reach)});transformed.yz+=roll(arm,bikeA)-arm;}
}
#ifdef USE_INSTANCING
if(aTurn.x>${f(FOLD - 1)})transformed=vec3(0.);
#endif`)
      .replace('#include <color_vertex>', `#include <color_vertex>
#ifdef USE_INSTANCING_COLOR
vColor.rgb=color.rgb*mix(vec3(1.),instanceColor.rgb,step(7.5,mod(aPart,16.)));
#endif`);
  };
  m.customProgramCacheKey = () => 'bike-' + style;
  return m;
}
// Pedal axle for a crank angle: [x, y, z] of the left (1) or right (-1) foot. Matches the shader above.
export const pedalAt = (F, side, a) => [side * F.pedal, F.crank[0] - side * F.reach * sin(a), F.crank[1] + side * F.reach * cos(a)];
