// Asia Culture Center, Gwangju, laid out from its real plan: an L of halls
// under a public roof park wraps a sunken plaza, a children's garden lies on the
// west block, a long concourse roof crosses the north and a roofed bamboo garden
// covers the library. Terrain cannot be cut open, so the plaza keeps street level
// and the roof park stands 6 m over it. World axes: x east, z south, no turn.
import { GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, finishModel, jitter, mulberry32, shade, startModel } from './lib/honam-kit.mjs';

const b = startModel(518, [.66, .62, .52]), id = 'gwangju-acc', rng = mulberry32(38);
const G = 2.8, D = G + 6;               // street level at the pivot and the park deck
const granite = 0xa29f98, dark = 0x4d5054, white = 0xc9ccca, lawn = 0x5f6a43, sand = 0x94836c, path = 0x8f8f8c, teal = 0x4f7a80, frost = 0xd3d9d2, leaf = 0x3d4b30;

const area = p => p.reduce((a, v, i) => { const w = p[(i + 1) % p.length]; return a + v[0] * w[1] - w[0] * v[1]; }, 0) / 2;
const ccw = p => area(p) < 0 ? p : [...p].reverse();   // order that faces up
function flat(p, y, hex, bucket = 0) {
  const q = ccw(p), at = v => [v[0], typeof y === 'function' ? y(...v) : y, v[1]];
  if (q.length === 4) return addQuad(b, ...q.map(at), hex, bucket);
  for (let i = 1; i < q.length - 1; i++) addTri(b, at(q[0]), at(q[i]), at(q[i + 1]), hex, bucket);
}
function clip(p, axis, k, sign) {
  const o = [];
  p.forEach((v, i) => {
    const w = p[(i + 1) % p.length], a = (v[axis] - k) * sign, c = (w[axis] - k) * sign;
    if (a >= 0) o.push(v);
    if (a * c < 0) { const t = a / (a - c); o.push([v[0] + (w[0] - v[0]) * t, v[1] + (w[1] - v[1]) * t]); }
  });
  return o;
}
// Convex field in grid cells, each cell coloured (or left out) by the callback.
function field(p, step, y, hex) {
  const xs = p.map(v => v[0]), zs = p.map(v => v[1]);
  for (let x = Math.floor(Math.min(...xs) / step) * step; x < Math.max(...xs); x += step)
    for (let z = Math.floor(Math.min(...zs) / step) * step; z < Math.max(...zs); z += step) {
      let c = clip(clip(clip(clip(p, 0, x, 1), 0, x + step, -1), 1, z, 1), 1, z + step, -1);
      if (c.length < 3 || Math.abs(area(c)) < .02) continue;
      const h = hex(x + step / 2, z + step / 2);
      if (h != null) flat(c, y, jitter(b, h, .07));
    }
}
const inPoly = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, d] = p[i], [e, g] = p[j]; if ((d > z) !== (g > z) && x < (e - a) * (z - d) / (g - d) + a) c = !c; } return c; };
// Soft-edged beds laid on a field: irregular outlines that stay inside the plan.
function beds(p, count, r0, r1, y, hex, keep = () => true) {
  const xs = p.map(v => v[0]), zs = p.map(v => v[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), out = [];
  for (let k = 0; k < count * 12 && out.length < count; k++) {
    const x = x0 + rng() * (x1 - x0), z = z0 + rng() * (z1 - z0), r = r0 + rng() * (r1 - r0), a0 = rng() * 6, st = .6 + rng() * .8, n = 9;
    const q = Array.from({ length: n }, (_, i) => { const a = a0 + i / n * 2 * Math.PI, m = r * (.78 + rng() * .4); return [x + Math.cos(a) * m, z + Math.sin(a) * m * st]; });
    if (!q.every(v => inPoly(...v, p)) || !keep(x, z, r) || out.some(o => Math.hypot(o[0] - x, o[1] - z) < (o[2] + r) * .62)) continue;
    out.push([x, z, r]); flat(q, y + out.length * .0008, jitter(b, hex, .1));
  }
  return out;
}
// Wall frame along p to q; outside is on the right hand of the walk p to q seen from above.
const along = (p, q) => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l;
  return { l, f: (u, y, d = 0) => [p[0] + dx * u - dz * d, y, p[1] + dz * u + dx * d] };
};
const face = (f, u0, u1, y0, y1, d, hex, k = 0) => addQuad(b, f(u0, y0, d), f(u1, y0, d), f(u1, y1, d), f(u0, y1, d), hex, k);
function beam(f, u0, u1, y0, y1, d0, d1, hex, k = 0) {
  face(f, u0, u1, y0, y1, d1, hex, k);
  addQuad(b, f(u0, y1, d1), f(u1, y1, d1), f(u1, y1, d0), f(u0, y1, d0), hex, k);
  addQuad(b, f(u0, y0, d0), f(u0, y0, d1), f(u0, y1, d1), f(u0, y1, d0), hex, k);
  addQuad(b, f(u1, y0, d1), f(u1, y0, d0), f(u1, y1, d0), f(u1, y1, d1), hex, k);
  addQuad(b, f(u1, y0, d1), f(u0, y0, d1), f(u0, y0, d0), f(u1, y0, d0), hex, k);
}
function prism(p, y0, y1, hex, top = hex) {
  const q = ccw(p);
  q.forEach((v, i) => { const { l, f } = along(v, q[(i + 1) % q.length]); face(f, 0, l, y0, y1, 0, hex); });
  if (top != null) flat(p, y1, top);
}
// Slab-faced granite wall with a coping.
function stone(p, q, y0, y1, hex = granite, w = 5.4) {
  const { l, f } = along(p, q), n = Math.max(1, Math.round(l / w)), split = Math.max(y0 + .6, y1 - 2.6);
  for (let i = 0; i < n; i++) for (const [lo, hi] of [[y0, split], [split, y1]])
    face(f, i * l / n, (i + 1) * l / n, lo, hi, 0, jitter(b, hex, .08));
  beam(f, 0, l, y1, y1 + .5, -.45, .12, shade(hex, 1.15));
}
// Tall hall glazing towards the plaza: panes, steel fins, a white roof edge with lamps.
function hall(p, q, step = 4.6) {
  const { l, f } = along(p, q), n = Math.round(l / step), w = l / n, T = D - .75;
  for (let i = 0; i < n; i++) {
    for (const [lo, hi, m] of [[0, G + 2.6, .75], [G + 2.6, T, 1]]) {
      const lit = lo && rng() < .34;
      face(f, i * w, (i + 1) * w, lo, hi, 0, lit ? shade(0x6d8b99, .9 + rng() * .3) : jitter(b, shade(0x4d626b, m), .16), lit ? GLOW : 0);
    }
    beam(f, i * w - .07, i * w + .07, 0, T, 0, .4, 0x9da4a6);
    if (i % 3 === 1) beam(f, i * w + .5, i * w + w - .5, D + .5, D + .62, -.5, -.2, 0xe6e2d2, GLOW);
  }
  beam(f, 0, l, G + 2.5, G + 2.72, 0, .3, 0x8b9294);
  beam(f, 0, l, T, D + .5, -.8, .7, white);
}

// Deck plans, metres from the pivot.
const E = { x0: 45.2, x1: 94.6, z0: -138.6, z1: 13 };
const south = [[-76, 69], [45.6, 13], [88.6, 13], [94.6, 62], [93, 80], [72.4, 93], [-17, 137], [-52, 150]];
const kids = [[-138.7, 64], [-100.5, 46], [-55, 157], [-97, 174]];
const lib = [[-55, -208], [-12, -231], [21, -175], [-23, -150]];
const ring = (x, z, r, n) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 2 * Math.PI) * r, z + Math.sin(i / n * 2 * Math.PI) * r]);

// Halls.
hall([E.x0, E.z1], [E.x0, E.z0]);
hall([-76, 69], [E.x0, E.z1]);
stone([E.x0, E.z0], [62, E.z0], 0, D); stone([62, E.z0], [62, -161.7], 0, D);
stone([62, -161.7], [E.x1, -165], 0, D);
stone([-52, 150], [-76, 69], 0, D, dark);

// Street edge: stone base, frosted light wall and the long glass roof lights over it.
function lightWall(p, q, wide, roof = true) {
  const { l, f } = along(p, q), n = Math.round(l / 5.2), w = l / n;
  for (let i = 0; i < n; i++) {
    face(f, i * w, (i + 1) * w, 0, G + 2, 0, jitter(b, granite, .08));
    face(f, i * w + .06, (i + 1) * w - .06, G + 2, D + (roof ? .9 : 0), .02, shade(frost, .72 + rng() * .1), GLOW);
    beam(f, i * w - .08, i * w + .08, G + 1.9, D + .9, 0, .2, 0x7d8587);
    if (!roof) continue;
    const y0 = D + .95, y1 = D + 1.7;
    for (const [a, c] of [[0, .5], [.5, 1]])
      addQuad(b, f((i + a) * w + .05, y0, -.3), f((i + c) * w - .05, y0, -.3), f((i + c) * w - .05, y1, -wide + .3), f((i + a) * w + .05, y1, -wide + .3), jitter(b, teal, .1));
    addQuad(b, f(i * w - .08, y0 + .03, -.3), f(i * w + .08, y0 + .03, -.3), f(i * w + .08, y1 + .03, -wide + .3), f(i * w - .08, y1 + .03, -wide + .3), 0x9fb0b2);
  }
  beam(f, 0, l, G + 1.85, G + 2.05, 0, .3, white);
  if (!roof) return;
  beam(f, 0, l, D + .7, D + 1.05, -.4, .25, white);
  beam(f, 0, l, D, D + 1.8, -wide, -wide + .35, white);
  for (const u of [0, l - .3]) beam(f, u, u + .3, D, D + 1.4, -wide, -.2, white);
  const back = along(f(l, 0, -wide).filter((_, i) => i !== 1), f(0, 0, -wide).filter((_, i) => i !== 1));
  face(back.f, 0, l, D, D + 1.8, 0, white);
}
lightWall([E.x1, -80], [E.x1, -165], 6);
stone([E.x1, -23], [E.x1, -80], 0, D);
lightWall([E.x1, 62.4], [E.x1, -23], 6);
stone([93, 80], [94.6, 62], 0, D);
stone([72.4, 93], [77, 89.7], 0, D); stone([90, 81.3], [93, 80], 0, D);
lightWall([-17, 137], [72.4, 93], 6.2);
stone([-52, 150], [-17, 137], 0, D); // turned by the winding of the plan below
stone([-17, 137], [-52, 150], 0, D);

// Entrance stair cut into the street corner.
{
  const c0 = [77, 89.7], c1 = [90, 81.3], { l, f } = along(c0, c1), n = 18, run = .62;
  for (let i = 0; i < n; i++) {
    const y = D - i * 6.3 / n, d = -7 + i * run;
    addQuad(b, f(0, y, d + run), f(l, y, d + run), f(l, y, d), f(0, y, d), jitter(b, granite, .06));
    face(f, 0, l, y - 6.3 / n, y, d + run, shade(granite, .82));
    if (d > -.2) for (const [a, c] of [[0, 1], [1, 0]]) { const s = along(f(a * l, 0, d + (a ? run : 0)).filter((_, k) => k !== 1), f(a * l, 0, d + (a ? 0 : run)).filter((_, k) => k !== 1)); face(s.f, 0, run, 0, y, 0, granite); }
  }
  for (const u of [.2, l / 2, l - .2]) { addStrut(b, f(u, D + 1, -7), f(u, G + .75, -7 + n * run), .045, 0x9ba2a5); for (let i = 0; i <= 5; i++) addStrut(b, f(u, D - i * 1.25, -7 + i * n * run / 5), f(u, D + 1 - i * 1.25, -7 + i * n * run / 5), .035, 0x9ba2a5); }
}

// Park surface: decomposed granite, stone paths and winter lawn, as in the plan.
const plots = [];
{
  const X1 = E.x1 - 6;
  field([[E.x0, E.z0], [62, E.z0], [62, E.z1], [E.x0, E.z1]], 14, D, () => sand);
  field([[69.5, -138], [X1, -138], [X1, E.z1], [69.5, E.z1]], 14, D, () => sand);
  field([[62, -161.7], [X1, -164.4], [X1, -138], [62, -138]], 9, D, () => path);
  field([[62, -138], [69.5, -138], [69.5, E.z1], [62, E.z1]], 8, D, () => path);
  field([[X1, -80], [E.x1, -80], [E.x1, -23], [X1, -23]], 12, D, () => path);
  flat([[69.5, -72], [X1, -72], [X1, -56], [69.5, -56]], D + .04, path);
  const clear = (x, z, r) => Math.abs(z + 64) > 9 + r;
  plots.push(...beds([[E.x0 + 1, E.z0 + 1], [61.5, E.z0 + 1], [61.5, 12], [E.x0 + 1, 12]], 17, 4, 8, D + .05, lawn));
  plots.push(...beds([[70, -137], [X1, -137], [X1, 12], [70, 12]], 17, 4, 8.5, D + .05, lawn, clear));
  field([[-76, 69], [45.6, 13], [66, 13], [52, 50], [56, 94.1], [-19.7, 131.4], [-55.6, 138]], 14, D, () => sand);
  field([[66, 13], [X1, 13], [88.6, 74], [86.2, 75.5], [73.2, 83.9], [69.7, 87.4], [56, 94.1], [52, 50]], 9, D, () => path);
  flat(ring(28, 72, 12, 12), D + .03, path);
  const arm = [[-73, 69], [45, 14], [60, 14], [51, 52], [55, 89], [-23, 128], [-52, 135]];
  plots.push(...beds(arm, 40, 4, 9, D + .05, lawn, (x, z, r) => Math.hypot(x - 28, z - 72) > 9 + r && Math.hypot(x - 10, z - 76) > 8 + r && !(x < -16 && z > 72)));
  plots.push(...beds([[64, 14], [87.5, 14], [87.5, 50], [70, 50]], 5, 4, 7, D + .05, lawn));
  const stairIn = [[73.2, 83.9], [86.2, 75.5]];
  flat([stairIn[1], [88.6, 74], [94.6, 62], [93, 80], [90, 81.3]], D, path);
  flat([[88.6, 62.4], [94.6, 62], [88.6, 74]], D, path);
  flat([[69.7, 87.4], stairIn[0], [77, 89.7], [72.4, 93]], D, path);
  flat([[-55.6, 138], [-19.7, 131.4], [-17, 137], [-52, 150]], D, path);
}

// Children's garden: orange play paths and a turquoise play floor on the west block.
{
  const q = ccw(kids);
  q.forEach((v, i) => stone(v, q[(i + 1) % 4], 0, D, i % 2 ? shade(granite, .55) : shade(granite, .65), 7));
  field(kids, 14, D, () => 0x7f6656);
  beds(kids, 20, 4, 9, D + .05, lawn, (x, z) => z < 122);
  flat(ring(-84, 142, 17, 14), D + .08, 0x80533f);
  flat(ring(-84, 145, 11, 14), D + .12, 0x4d7f7c);
  addPolyFrustum(b, { cx: -82, cz: 127, y0: D, y1: D + 3.2, r0: 7, r1: 7, sides: 14, hex: 0x8b8f90, capTop: false });
  addPolyFrustum(b, { cx: -82, cz: 127, y0: D + 3.2, y1: D + 3.9, r0: 7.6, r1: 7.2, sides: 14, hex: 0x8a5a50 });
  for (const [x, z, r] of [[-117, 78, 4], [-107, 98, 4.6], [-96, 112, 3.8], [-89, 104, 3], [-112, 118, 3.4]]) { flat(ring(x, z, r + .5, 10), D + .08, white); flat(ring(x, z, r, 10), D + .12, rng() < .5 ? 0x80533f : 0x5b817e); }
  for (const [x, z] of [[-97, 107], [-98, 116], [-110, 84]]) {
    addBox(b, x - 1.8, x + 1.8, D + 2.4, D + 2.6, z - 1.8, z + 1.8, white, 0, { bottom: true });
    for (const i of [-1, 1]) for (const k of [-1, 1]) addBox(b, x + i * 1.6 - .07, x + i * 1.6 + .07, D, D + 2.4, z + k * 1.6 - .07, z + k * 1.6 + .07, white);
  }
}

// Bamboo garden over the library.
{
  const q = ccw(lib), c = [-17, -191];
  q.forEach((v, i) => stone(v, q[(i + 1) % 4], 0, D + .6, i === 1 ? granite : shade(granite, .6), 6));
  field(lib, 14, D, () => 0x857257);
  const at = (u, v) => [0, 1].map(k => (lib[0][k] * (1 - u) + lib[1][k] * u) * (1 - v) + (lib[3][k] * (1 - u) + lib[2][k] * u) * v);
  for (let i = 0; i < 13; i++) for (let j = 0; j < 17; j++) {
    const edge = Math.min(i, 12 - i) < 3 || Math.min(j, 16 - j) < 4;
    if (!edge || rng() < .28) continue;
    const [x, z] = at((i + .7 + rng() * .5) / 13.4, (j + .7 + rng() * .5) / 17.4), h = 2.4 + rng() * 2.4;
    addPolyFrustum(b, { cx: x, cz: z, y0: D, y1: D + h, r0: 2, r1: .6, sides: 5, hex: jitter(b, 0x44562f, .22), capTop: true, angleOff: rng() * 6 });
  }
  for (const [u, v] of [[-7, -9], [4, 2], [-5, 5], [4, 15]]) skylight(c[0] + u, c[1] + v, 3, 5, 1.5, -.5);
}

// Roof lights: white frames over the halls that glow at night.
function skylight(x, z, w = 2, d = 2, h = 1.5, turn = 0) {
  const c = Math.cos(turn), s = Math.sin(turn), at = (u, v) => [x + u * c - v * s, z + u * s + v * c];
  const P = (g, y0, y1, hex, k, top) => {
    const q = ccw([at(-w / 2 - g, -d / 2 - g), at(w / 2 + g, -d / 2 - g), at(w / 2 + g, d / 2 + g), at(-w / 2 - g, d / 2 + g)]);
    q.forEach((v, i) => { const e = along(v, q[(i + 1) % 4]); face(e.f, 0, e.l, y0, y1, 0, hex, k); });
    if (top != null) flat(q, y1, top);
  };
  P(.25, D, D + .3, granite, 0, granite);
  P(0, D + .3, D + h, shade(frost, .85), GLOW);
  P(.12, D + h, D + h + .16, 0xd0d4d2, 0, 0xdadedc);
}
for (const [x, z] of [
  [76, -161], [76, -140], [66.7, -130], [57.2, -120], [76.1, -120], [66.7, -110.5], [57.2, -100], [76.1, -100], [66.7, -90], [57.2, -80], [76.1, -80],
  [57.2, -40], [66.7, -40], [66.7, -30], [57.2, -20.3], [66.7, -10], [57.6, -.6], [67.2, -.6], [57.6, 19.4], [67.2, 19.8], [67.2, 29.6], [76.8, 29.6], [76.8, -.6],
]) skylight(x, z);
for (const [x, z] of [[48.4, 32.2], [44, 42.8], [35.4, 47.4], [26.8, 52], [17.4, 55.6], [8.2, 60.6], [-.8, 65.2], [-9.6, 69.4], [-6.6, 53], [-4.8, 78.4], [-.4, 88.4], [13.2, 93.8], [4.4, 98.4], [27.8, 101.2], [10, 109.4], [31.4, 84.8], [40.2, 80.2], [49.2, 75.8], [58, 71.8], [26.4, 74.8], [51.6, 61.4]])
  skylight(x, z, 2, 2, 1.5, -.45);
skylight(-18.4, 70, 4.4, 9, 2.4, -.4);

// Round well in the south park.
addPolyFrustum(b, { cx: 10, cz: 76, y0: D, y1: D + 1, r0: 8.4, r1: 8.4, sides: 20, hex: white, capTop: false });
flat(ring(10, 76, 8.4, 20), D + 1, white);
addPolyFrustum(b, { cx: 10, cz: 76, y0: D + 1.02, y1: D + 1.9, r0: 7.8, r1: 1, sides: 20, hex: 0x33474f, altHex: 0x4d656c, capTop: true });

// Lift and stair pavilions: white frames with a louvred roof.
function pavilion(x, z, w, d, turn, h = 3.8) {
  const c = Math.cos(turn), s = Math.sin(turn), at = (u, v) => [x + u * c - v * s, z + u * s + v * c];
  const box = (g, y0, y1, hex, top) => prism([at(-w / 2 - g, -d / 2 - g), at(w / 2 + g, -d / 2 - g), at(w / 2 + g, d / 2 + g), at(-w / 2 - g, d / 2 + g)], y0, y1, hex, top);
  box(0, D, D + h, 0x526a73, null);
  for (let i = 0; i <= 6; i++) for (const k of [-1, 1]) { const u = -w / 2 + w * i / 6, v = at(u, k * d / 2); addBox(b, v[0] - .1, v[0] + .1, D, D + h, v[1] - .1, v[1] + .1, white); }
  box(.6, D + h, D + h + .6, white, white); 
  box(-.9, D + h + .6, D + h + .7, dark, dark);
  for (let i = 0; i < 9; i++) { const u = -w / 2 + 1.4 + (w - 2.8) * i / 8, q = [at(u - .22, -d / 2 + 1), at(u + .22, -d / 2 + 1), at(u + .22, d / 2 - 1), at(u - .22, d / 2 - 1)]; flat(q, D + h + .8, white); }
}
pavilion(78.5, -64, 22, 7, 0);
pavilion(64.2, 55, 16, 5.2, 1.13, 3.4);
// Terrace dug beside the south pavilion.
prism([[43, 65], [58, 57], [61.5, 63], [44.5, 71]], D, D + .12, 0x3b3835);

// Rising timber deck of the east park.
{
  const n = 9, P = t => { const a = [58, -9], c = [82, -22], e = [91, -50]; return [0, 1].map(k => a[k] * (1 - t) ** 2 + 2 * c[k] * t * (1 - t) + e[k] * t * t); };
  for (let i = 0; i < n; i++) {
    const p = P(i / n), q = P((i + 1) / n), dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), w = 5 - i * .15, nx = -dz / l * w, nz = dx / l * w, y0 = D + .2 + 2.6 * i / n, y1 = D + .2 + 2.6 * (i + 1) / n;
    const A = [p[0] + nx, p[1] + nz], B = [q[0] + nx, q[1] + nz], C = [q[0] - nx, q[1] - nz], F = [p[0] - nx, p[1] - nz];
    addQuad(b, [A[0], y0, A[1]], [B[0], y1, B[1]], [C[0], y1, C[1]], [F[0], y0, F[1]], jitter(b, i % 2 ? 0x7d6448 : 0x86705a, .06));
    addQuad(b, [A[0], D, A[1]], [B[0], D, B[1]], [B[0], y1, B[1]], [A[0], y0, A[1]], 0x6a5a45);
    addQuad(b, [C[0], D, C[1]], [F[0], D, F[1]], [F[0], y0, F[1]], [C[0], y1, C[1]], 0x6a5a45);
    if (i === n - 1) addQuad(b, [B[0], D, B[1]], [C[0], D, C[1]], [C[0], y1, C[1]], [B[0], y1, B[1]], 0x6a5a45);
  }
}

// Theatre block with its paved roof, plant cabins and the louvred hall roof beside it.
{
  const T = D + 6.4, top = [[-59, 94], [-50, 78], [-28, 71], [-17, 100], [-48, 111.4]], q = ccw(top);
  q.forEach((v, i) => {
    const { l, f } = along(v, q[(i + 1) % q.length]), n = Math.max(2, Math.round(l / 3.4));
    for (let k = 0; k < n; k++) { face(f, k * l / n + .08, (k + 1) * l / n - .08, D, T - .9, 0, k % 4 === 2 ? 0x54666e : jitter(b, dark, .1)); }
    face(f, 0, l, D, T, -.05, shade(dark, .7));
    beam(f, 0, l, T - .9, T + .7, -.5, .15, white);
  });
  field(top, 5, T, () => 0xa7a196);
  const s = (p, y, hex, t) => prism(p, T, T + y, hex, t);
  s([[-40.5, 77], [-31, 73.5], [-24, 92], [-33.5, 95.5]], 2.8, 0xb5b3ad, 0x8f9190);
  s([[-46, 88], [-40, 86], [-37.5, 92], [-43.5, 94.5]], 1.4, 0x5c6c74, 0x455660);
  s([[-37, 101], [-21, 95], [-20, 98.5], [-35.5, 104.5]], 1.2, white, 0x6b7072);
  const L = [[-46, 117.5], [-12, 104], [-5.5, 117], [-38, 131.6]], P = (u, v) => [0, 1].map(k => (L[0][k] * (1 - u) + L[1][k] * u) * (1 - v) + (L[3][k] * (1 - u) + L[2][k] * u) * v);
  prism(L, D, D + 2.2, 0x4d5a62, 0x39424a);
  for (let i = 0; i < 22; i++) for (const [v0, v1] of [[.02, .4], [.62, .98]]) flat([P((i + .12) / 22, v0), P((i + .88) / 22, v0), P((i + .88) / 22, v1), P((i + .12) / 22, v1)], D + 2.35, jitter(b, 0x5f727e, .1));
  prism([P(.2, .45), P(.96, .45), P(.96, .56), P(.2, .56)], D + 2.2, D + 2.7, white);
}

// Concourse: the long concrete roof that bridges the plaza's north end.
{
  const p = [-1.8, -119], q = [62.5, -159.8], { l, f } = along(p, q), W = 10.4, T = G + 11.4;
  for (const [g, o] of [[f, 1], [along(q, p).f, 0]]) {
    const d = o ? 0 : W, n = 16;
    for (let i = 0; i < n; i++) {
      face(g, i * l / n, (i + 1) * l / n, 0, T - 3.6, d, jitter(b, 0x8e8d89, .05));
      const lit = rng() < .4;
      face(g, i * l / n + .1, (i + 1) * l / n - .1, T - 3.6, T - 1, d - .1, lit ? shade(0x6d8b99, 1) : jitter(b, 0x40545d, .16), lit ? GLOW : 0);
      beam(g, i * l / n - .1, i * l / n + .1, T - 3.6, T - 1, d - .1, d + .12, 0x9da4a6);
    }
    beam(g, 0, l, T - 1, T, d - .4, d + .35, 0xaaa9a3);
  }
  for (const [u, r] of [[0, 1], [l, 0]]) { const a = f(u, 0, r ? -W : 0), c = f(u, 0, r ? 0 : -W), e = along([a[0], a[2]], [c[0], c[2]]); face(e.f, 0, W, 0, T, 0, 0x9b9a95); }
  for (let i = 0; i < 12; i++) addQuad(b, f(i * l / 12 + .05, T, 0), f((i + 1) * l / 12 - .05, T, 0), f((i + 1) * l / 12 - .05, T, -W), f(i * l / 12 + .05, T, -W), jitter(b, 0x9d9c97, .05));
  // Lift head with a lamp box at the street end.
  const h = [f(l - 5, 0, -W + 6), f(l, 0, -W + 6), f(l, 0, -W), f(l - 5, 0, -W)].map(v => [v[0], v[2]]);
  prism(h, T, T + 1.3, white, 0xb9bcbb);
}

// Plaza paving laid over the ground, with the pale and brown rings of the design.
const DEM = { x0: -80, z0: -45, s: 12.5, rows: [[-0.67,0.14,1.49,2.28,2.44,2.92,3.03,3.03,2.51,1.75,1.23], [0.29,0.94,1.78,2.2,2.02,1.55,1.48,1.42,0.89,0.38,0.29], [1.61,1.93,2.1,1.97,1.31,0.66,0.51,0.02,-0.38,-0.77,-1.03], [2.15,2.25,1.93,1.53,1.01,0.35,0.2,-0.46,-1.04,-1.45,-1.49], [2.34,2.25,1.66,1.1,0.73,0.34,0.2,-0.46,-1.09,-1.51,-1.49], [2.24,2.09,1.51,0.74,0.32,0.26,0.21,-0.32,-0.66,-1.06,-1.31], [1.5,1.35,0.81,0.36,0.26,0.25,0.24,0.14,-0.29,-0.74,-0.6], [0.69,0.55,0.39,0.25,0.25,0.25,0.25,0.25,0.1,-0.05,0.18], [-0.11,-0.26,-0.26,-0.08,0.23,0.25,0.25,0.25,0.25,0.25,0.48]] };
const ground = (x, z) => {
  const u = Math.min(DEM.rows[0].length - 1.001, Math.max(0, (x - DEM.x0) / DEM.s)), v = Math.min(DEM.rows.length - 1.001, Math.max(0, (z - DEM.z0) / DEM.s)), i = Math.floor(u), j = Math.floor(v), a = u - i, c = v - j, R = DEM.rows;
  return G + .12 + (R[j][i] * (1 - a) + R[j][i + 1] * a) * (1 - c) + (R[j + 1][i] * (1 - a) + R[j + 1][i + 1] * a) * c;
};
{
  const west = [[-73, 12], [-6, -24], [20, 24.8], [-44, 53.5], [-68, 40]], east = [[-6, -24], [18, -38], [44, -41], [44.6, 13.4], [20, 24.8]];
  for (const p of [west, east]) field(p, 5, ground, () => 0x9b9890);
  const inside = (x, z) => x < 44 && z < 32.5 - .46 * x && z > -28.5 - .56 * x + 2.5;
  const band = (cx, cz, r0, r1, a0, a1, hex, up) => {
    const n = Math.round((a1 - a0) * r1 / 3.4), m = Math.max(1, Math.round((r1 - r0) / 6));
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([s, t]) => { const a = a0 + (a1 - a0) * s / n, r = r0 + (r1 - r0) * t / m; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; });
      if (q.every(v => inside(...v))) flat(q, (x, z) => ground(x, z) + up, jitter(b, hex, .05));
    }
  };
  band(-31, -2, 14, 22, 0, Math.PI * 2, 0x77716a, .05);
  band(-31, -2, 22, 35, 0, Math.PI * 2, 0xaeaaa0, .04);
  band(38, -26, 6, 30, 1.2, 4.2, 0x77716a, .08);
  band(42, 12, 24, 30, 2.2, 4.8, 0xb4b0a6, .1);
}

// Evergreen shrubs on the lawns.
for (const [x, z, r] of plots) for (let i = 0; i < 2; i++) {
  const a = rng() * 6.3, s = .7 + rng() * .8, m = r * .5 * rng();
  addPolyFrustum(b, { cx: x + Math.cos(a) * m, cz: z + Math.sin(a) * m, y0: D, y1: D + s * 1.1, r0: s, r1: s * .72, sides: 5, hex: jitter(b, leaf, .2), angleOff: a });
}
await finishModel(b, id, { quantum: .0075, fine: 1 });
