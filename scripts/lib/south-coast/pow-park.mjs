// Geoje POW camp park: the tank hall, a building in the shape of a T-34, with a guard tower and wire fence.
// Sources: the hall is a building shaped like a T-34 tank (https://www.culture.go.kr/culture/themeView.do?seq=486);
// footprint 18.5 x 11.5 m from OpenStreetMap (ODbL). Which mapped footprint is the hall, its height, the front
// direction, the colours and the yard props are estimated.
import { createLeveled, addBox, addStrut, ribbon, tube, lathe, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL, facet, loft, wheel, lampPost, TAU } from './parts.mjs';

const OLIVE = 0x5d6848, SHADE = 0x515c3f, DARK = 0x424a34, TRACK = 0x4b4a45, STEEL = 0x77766e, WOOD = 0x86694c, CONC = 0xb7b2a6;

export function powPark() {
  const L = createLeveled({ seed: 11, flat: true, emissive: [1, .84, .55], matte: { rough: .8 } });
  const T = placedL(L, { ry: -.835 }), { b, d } = T; // local +x is the front
  // Paving and foundation inside the hall's own ground.
  addBox(b, -12.4, 13.9, -5, .14, -7.6, 7.6, CONC); addBox(b, 13.9, 14.5, -5, -.02, -5, 5, 0xa9a498);
  for (let k = 1; k < 9; k++) addBox(d, -12.4 + k * 2.87 - .02, -12.4 + k * 2.87 + .02, .14, .155, -7.6, 7.6, 0x9c978b);

  // Running gear. Belt outline in x, y with the drive wheel at the back.
  const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
  const belt = (g = 0) => [...arc(8.5, 2.75, 1.35 - g, -.9, Math.PI / 2, 5), [3, 3.95 - g], [-3, 3.95 - g], ...arc(-8.6, 2.75, 1.45 - g, Math.PI / 2, Math.PI + .9, 5), [-7.0, .14 + g], [7.0, .14 + g]];
  for (const s of [1, -1]) {
    const o = belt(), k = belt(.34), z0 = s * 3.55, z1 = s * 5.6;
    o.forEach((p, i) => { const q = o[(i + 1) % o.length], P = k[i], Q = k[(i + 1) % k.length], c = [0, 2.2, s * 4.6];
      facet(b, [[...p, z0], [...q, z0], [...q, z1], [...p, z1]], c, TRACK);
      facet(b, [[...p, z1], [...q, z1], [...Q, z1], [...P, z1]], c, 0x57564f);
      const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / .62)); // cleats across the links
      for (let j = 0; j < n; j++) { const t = (j + .5) / n, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t, l = Math.hypot(x, y - 2.2) || 1, e = [q[0] - p[0], q[1] - p[1]], m = Math.hypot(...e), ux = e[0] / m * .09, uy = e[1] / m * .09, nx = e[1] / m * .1, ny = -e[0] / m * .1; if (y < .3) continue;
        d.pushQuad(0, [x - ux + nx, y - uy + ny, z0], [x + ux + nx, y + uy + ny, z0], [x + ux + nx, y + uy + ny, z1 + s * .05], [x - ux + nx, y - uy + ny, z1 + s * .05], STEEL, [nx * 10, ny * 10, 0]);
        d.pushQuad(0, [x - ux, y - uy, z1 + s * .03], [x + ux, y + uy, z1 + s * .03], [x + ux + nx, y + uy + ny, z1 + s * .03], [x - ux + nx, y - uy + ny, z1 + s * .03], STEEL, [0, 0, s]); }
    });
    facet(b, [[-8, .5, s * 3.7], [8, .5, s * 3.7], [9, 3.6, s * 3.7], [-9.4, 3.6, s * 3.7]], [0, 2, 0], 0x3f4634); // hull side behind the wheels
    for (const x of [-6.2, -3.3, -.2, 2.9, 5.9]) {
      wheel(b, x, 1.98, s * 4.95, s, [[1.5, -.5, 0x3b3b39], [1.5, .48, 0x3b3b39], [1.22, .48, OLIVE], [1.12, .3, SHADE], [.5, .22, OLIVE], [.36, .5, DARK], [0, .55, DARK]], 14);
      for (let j = 0; j < 6; j++) { const a = j / 6 * TAU + .3, c = Math.cos(a), t = Math.sin(a), X = x + c * .8, Y = 1.98 + t * .8, Z = s * 5.24; d.pushQuad(0, [X - t * .15 - c * .2, Y + c * .15 - t * .2, Z], [X + t * .15 - c * .2, Y - c * .15 - t * .2, Z], [X + t * .2 + c * .2, Y - c * .2 + t * .2, Z], [X - t * .2 + c * .2, Y + c * .2 + t * .2, Z], 0x3a4030, [0, 0, s]); }
    }
    wheel(b, 8.5, 2.75, s * 4.95, s, [[1.0, -.3, DARK], [1.0, .45, OLIVE], [.72, .35, SHADE], [.3, .5, DARK], [0, .55, DARK]], 12);
    wheel(b, -8.6, 2.75, s * 4.95, s, [[1.1, -.3, DARK], [1.1, .4, OLIVE], [.6, .3, SHADE], [.4, .55, DARK], [0, .6, DARK]], 12);
  }
  // Lower hull and the sloped upper hull that reaches over the tracks.
  loft(b, [[8.6, .14, 3.6], [8.6, .14, -3.6], [-8.6, .14, -3.6], [-8.6, .14, 3.6]], [[10.3, 3.4, 3.6], [10.3, 3.4, -3.6], [-10.2, 3.4, -3.6], [-10.2, 3.4, 3.6]], SHADE, { top: false });
  const lo = [[10.3, 3.4, 3.6], [10.3, 3.4, -3.6], [9.2, 4.12, -5.6], [-9.6, 4.12, -5.6], [-10.2, 3.4, -3.6], [-10.2, 3.4, 3.6], [-9.6, 4.12, 5.6], [9.2, 4.12, 5.6]];
  const up = [[5.9, 6.1, 3.9], [5.9, 6.1, -3.9], [5.7, 6.1, -4.3], [-7.6, 6.1, -4.3], [-7.8, 6.1, -4.2], [-7.8, 6.1, 4.2], [-7.6, 6.1, 4.3], [5.7, 6.1, 4.3]];
  loft(b, lo, up, i => i === 0 ? OLIVE : i === 4 ? SHADE : i < 0 ? 0x626d4c : OLIVE);
  for (const s of [1, -1]) { // mudguards with drooping front flaps
    addBox(b, -9.9, 9.0, 4.05, 4.17, s * 3.6, s * 5.85, SHADE, 0, { bottom: true });
    facet(b, [[9.0, 4.17, s * 3.6], [9.0, 4.17, s * 5.85], [10.4, 3.5, s * 5.85], [10.4, 3.5, s * 3.6]], [8, 2, s * 4.6], SHADE);
    facet(b, [[-9.9, 4.17, s * 3.6], [-9.9, 4.17, s * 5.85], [-10.7, 3.7, s * 5.85], [-10.7, 3.7, s * 3.6]], [-8, 2, s * 4.6], SHADE);
    // Fuel drums on the hull side.
    for (const x of [-6.1, -2.6]) { tube(b, [[x - 1.3, 4.95, s * 5.25], [x + 1.3, 4.95, s * 5.25]], .56, OLIVE, { sides: 10 }); for (const e of [-1, 1]) for (let i = 1; i < 9; i++) { const p = j => [x + e * 1.3, 4.95 + Math.cos(j / 10 * TAU) * .56, s * 5.25 + Math.sin(j / 10 * TAU) * .56]; facet(b, [p(0), p(i), p(i + 1)], [x, 4.95, s * 5.25], SHADE); }
      for (const e of [-.8, .8]) tube(d, Array.from({ length: 10 }, (_, i) => [x + e, 4.95 + Math.cos(i / 10 * TAU) * .6, s * 5.25 + Math.sin(i / 10 * TAU) * .6]), .06, DARK, { sides: 3, closed: true }); }
    addBox(b, 1.2, 3.6, 4.17, 4.75, s * 4.95 - .4, s * 4.95 + .4, SHADE); addBox(d, 1.15, 3.65, 4.75, 4.82, s * 4.95 - .45, s * 4.95 + .45, OLIVE); // tool chest
    tube(d, [[-.3, 4.7, s * 5.0], [-.3, 5.3, s * 5.05], [4.6, 5.3, s * 5.05], [4.6, 4.7, s * 5.0]], .05, DARK, { sides: 4 });
  }
  // Glacis: driver hatch, machine gun ball, tow hooks, head lamp, spare links.
  const g = (t, z, o = 0) => { const n = [.523, .852]; return [10.3 - 4.4 * t + n[0] * o, 3.4 + 2.7 * t + n[1] * o, z]; };
  const plateOn = (B, t0, t1, z0, z1, o, hex) => { const p = [g(t0, z0, o), g(t0, z1, o), g(t1, z1, o), g(t1, z0, o)], c = g((t0 + t1) / 2, (z0 + z1) / 2, -1); facet(B, p, c, hex); const q = [g(t0, z0), g(t0, z1), g(t1, z1), g(t1, z0)]; for (let i = 0; i < 4; i++) facet(B, [p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i]], g((t0 + t1) / 2, (z0 + z1) / 2, o / 2), hex); };
  plateOn(b, .42, .95, .75, 2.65, .2, SHADE); plateOn(d, .66, .74, .95, 1.55, .27, 0x2b2f26); plateOn(d, .66, .74, 1.85, 2.45, .27, 0x2b2f26);
  { const c = g(.62, -1.7, 0); lathe(b, 0, 0, [[0, 0], [0, 0.01]], OLIVE, { sides: 3 }); for (let i = 0; i < 8; i++) { const r = (k, a) => { const u = [0, 0, 1], v = [-.852, .523, 0]; return [0, 1, 2].map(m => c[m] + (u[m] * Math.cos(a) + v[m] * Math.sin(a)) * k + [.523, .852, 0][m] * (.9 - k) * .75); }; const a = i / 8 * TAU, e = (i + 1) / 8 * TAU; facet(b, [r(.85, a), r(.85, e), r(.35, e), r(.35, a)], g(.62, -1.7, -1), SHADE); facet(b, [r(.35, a), r(.35, e), c.map((v, m) => v + [.523, .852, 0][m] * .45)], g(.62, -1.7, -1), SHADE); } tube(b, [[c[0] + .2, c[1] + .35, c[2]], [c[0] + 1.3, c[1] + .55, c[2]]], .12, 0x3a3d35, { sides: 6 }); }
  for (let k = 0; k < 5; k++) plateOn(d, .1, .26, -3.2 + k * .92, -2.4 + k * .92, .14, TRACK);
  for (const z of [-2.9, 2.9]) { const p = g(.08, z, .1); tube(d, [[p[0], p[1], z - .22], [p[0] + .45, p[1] + .1, z - .22], [p[0] + .45, p[1] + .1, z + .22], [p[0], p[1], z + .22]], .09, STEEL, { sides: 4 }); }
  { const p = g(.55, 3.45, 0); addBox(b, p[0] - .1, p[0] + .45, p[1] + .1, p[1] + .75, 3.1, 3.75, SHADE); addBox(b, p[0] + .45, p[0] + .5, p[1] + .18, p[1] + .67, 3.18, 3.67, 0xffe9bd, GLOW); }

  // Way in below the gun: a dark glass door between the tracks.
  addBox(b, 8.0, 10.5, .14, 3.32, -2.6, -2.2, 0x9c9a90); addBox(b, 8.0, 10.5, .14, 3.32, 2.2, 2.6, 0x9c9a90); addBox(b, 8.0, 10.7, 3.0, 3.4, -2.6, 2.6, 0x9c9a90, 0, { bottom: true });
  b.pushQuad(GLASS, [10.32, .16, 2.2], [10.32, .16, -2.2], [10.32, 3.0, -2.2], [10.32, 3.0, 2.2], 0x3d4e54, [1, 0, 0]);
  for (const z of [-2.15, -1.1, 0, 1.1, 2.15]) addBox(d, 10.32, 10.4, .16, 3.0, z - .04, z + .04, 0xc9c8c2); addBox(d, 10.32, 10.4, 2.25, 2.33, -2.2, 2.2, 0xc9c8c2); for (const z of [-.14, .14]) addBox(d, 10.4, 10.5, .95, 1.6, z - .02, z + .02, 0xd8d6d0);
  addBox(b, 10.45, 10.62, 2.86, 2.98, -1.7, 1.7, 0xffe9bd, GLOW, { bottom: true });
  // Way out at the back with a plain steel door.
  addBox(b, -10.35, -9.6, .14, 2.6, -1.4, 1.4, 0x9c9a90); addBox(b, -10.4, -10.35, .14, 2.4, -1.1, 1.1, 0x5e6668); addBox(d, -10.43, -10.4, .2, 2.35, -.02, .02, 0x33393b); addBox(d, -10.5, -10.4, 1.05, 1.13, -.8, .8, 0xc9c8c2);

  // Turret: cast shell with a flat roof, bustle, mantlet and long gun.
  const ring = (k, y, dx = 0) => [[5.1, 1.5], [5.1, -1.5], [3.4, -3.05], [-.4, -3.25], [-2.7, -2.1], [-2.7, 2.1], [-.4, 3.25], [3.4, 3.05]].map(([x, z]) => [1.2 + (x - 1.2) * k + dx, y, z * k]);
  tube(b, Array.from({ length: 18 }, (_, i) => [1.4 + Math.cos(i / 18 * TAU) * 2.75, 6.2, Math.sin(i / 18 * TAU) * 2.75]), .14, DARK, { sides: 4, closed: true });
  loft(b, ring(.93, 6.22), ring(1.03, 7.2), OLIVE, { top: false, bottom: true }); loft(b, ring(1.03, 7.2), ring(.86, 8.75), 0x626d4c, { top: false }); loft(b, ring(.86, 8.75), ring(.66, 9.05), OLIVE);
  loft(b, [[5.0, 6.7, 1.25], [5.0, 6.7, -1.25], [5.0, 8.5, -1.1], [5.0, 8.5, 1.1]], [[6.1, 6.95, .8], [6.1, 6.95, -.8], [6.1, 8.2, -.7], [6.1, 8.2, .7]], SHADE);
  const gun = x => [x, 7.58 + (x - 6) * .035, 0];
  tube(b, [gun(5.9), gun(8.2)], .5, OLIVE, { sides: 10 }); tube(b, [gun(8.2), gun(8.25)], u => .5 - u * .17, SHADE, { sides: 10 }); tube(b, [gun(8.2), gun(16.4)], u => .34 - u * .08, OLIVE, { sides: 10 });
  { const e = gun(16.4), r = (i, k) => [e[0] + (k > .2 ? 0 : -.1), e[1] + Math.cos(i / 10 * TAU) * k, Math.sin(i / 10 * TAU) * k]; for (let i = 0; i < 10; i++) { facet(d, [r(i, .26), r(i + 1, .26), r(i + 1, .15), r(i, .15)], [0, e[1], 0], STEEL); facet(b, [r(i, .19), r(i + 1, .19), [e[0] - .1, e[1], 0]], [0, e[1], 0], 0x1d1f1b); } }
  lathe(b, .2, -1.15, [[1.02, 8.95], [1.0, 9.65], [.9, 9.72], [0, 9.78]], OLIVE, { sides: 14 }); lathe(b, .4, 1.25, [[.85, 9.0], [.85, 9.2], [0, 9.26]], SHADE, { sides: 12 });
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3; addBox(d, .2 + Math.cos(a) * 1.02 - .13, .2 + Math.cos(a) * 1.02 + .13, 9.3, 9.45, -1.15 + Math.sin(a) * 1.02 - .13, -1.15 + Math.sin(a) * 1.02 + .13, 0x24312f); }
  for (const z of [-.75, .75]) lathe(b, -1.6, z, [[.5, 8.98], [.46, 9.22], [0, 9.38]], SHADE, { sides: 10 }); // fan covers
  for (const s of [1, -1]) { tube(d, [[2.6, 7.7, s * 3.0], [2.6, 7.85, s * 3.28], [.4, 7.85, s * 3.36], [.4, 7.7, s * 3.1]], .055, DARK, { sides: 4 }); tube(d, [[-1.7, 7.7, s * 2.55], [-1.75, 7.85, s * 2.8], [-.6, 7.85, s * 3.3], [-.5, 7.7, s * 3.1]], .055, DARK, { sides: 4 }); }
  // Engine deck: grilles, round hatch in the rear plate, two exhausts.
  addBox(b, -7.2, -3.4, 6.1, 6.42, -2.0, 2.0, SHADE); for (let k = 0; k < 9; k++) addBox(d, -7.0 + k * .4, -6.85 + k * .4, 6.42, 6.5, -1.7, 1.7, DARK);
  for (const s of [1, -1]) { addBox(b, -6.6, -3.6, 6.1, 6.24, s * 2.4, s * 3.8, DARK); tube(b, [[-8.6, 5.0, s * 2.1], [-9.7, 4.7, s * 2.1]], .42, STEEL, { sides: 8 }); }
  for (const s of [1, -1]) for (let k = 0; k < 6; k++) addBox(d, -6.4 + k * .48, -6.25 + k * .48, 6.24, 6.31, s * 2.5, s * 3.7, STEEL);
  // Weld lines and bolts on the big side plates.
  for (const s of [1, -1]) { for (const x of [-7.2, -.9, 5.2]) ribbon(d, [[x, 4.2, s * 5.58], [x, 6.05, s * 4.36]], .07, DARK, { across: [1, 0, 0] }); }

  // Camp guard tower, barbed wire on posts and a sandbag post beside the paving.
  const G = placedL(L, { x: -10.5, y: 1, z: 7.5, ry: .3 });
  const leg = (sx, sz, y) => [sx * (1.75 - y * .07), y, sz * (1.75 - y * .07)];
  for (const sx of [1, -1]) for (const sz of [1, -1]) addStrut(G.b, leg(sx, sz, -3), leg(sx, sz, 8.2), .15, WOOD);
  for (const [y0, y1] of [[.3, 2.9], [2.9, 5.4]]) for (let i = 0; i < 4; i++) { const c = [[1, 1], [1, -1], [-1, -1], [-1, 1]], p = c[i], q = c[(i + 1) % 4]; addStrut(G.b, leg(...p, y0), leg(...q, y1), .07, WOOD); addStrut(G.d, leg(...q, y0), leg(...p, y1), .07, WOOD); addStrut(G.b, leg(...p, y1), leg(...q, y1), .09, WOOD); }
  addBox(G.b, -1.9, 1.9, 5.45, 5.65, -1.9, 1.9, 0x7a5f45, 0, { bottom: true });
  for (const s of [1, -1]) { addBox(G.b, -1.85, 1.85, 5.65, 6.65, s * 1.8 - .05, s * 1.8 + .05, 0x94775a); addBox(G.b, s * 1.8 - .05, s * 1.8 + .05, 5.65, 6.65, -1.75, 1.75, 0x94775a); for (let k = 1; k < 4; k++) { addBox(G.d, -1.86, 1.86, 5.65 + k * .25 - .015, 5.65 + k * .25 + .015, s * 1.87 - .01, s * 1.87 + .01, 0x6a5139); addBox(G.d, s * 1.87 - .01, s * 1.87 + .01, 5.65 + k * .25 - .015, 5.65 + k * .25 + .015, -1.86, 1.86, 0x6a5139); } }
  { const e = 2.25, r = [[e, 8.05, e], [e, 8.05, -e], [-e, 8.05, -e], [-e, 8.05, e]], a = [0, 9.25, 0]; for (let i = 0; i < 4; i++) { facet(G.b, [r[i], r[(i + 1) % 4], a], [0, 7, 0], 0x7b7f80); } slab(G.b, r.map(p => [p[0], p[2]]), 8.04, WOOD, { down: true }); }
  tube(G.b, [[1.7, 6.95, 1.7], [2.25, 6.85, 2.25]], .3, 0x555c5e, { sides: 8 }); { const n = Math.SQRT1_2, c = [2.27, 6.85, 2.27]; for (let i = 0; i < 8; i++) { const r = j => [c[0] + Math.cos(j / 8 * TAU) * .27 * n, c[1] + Math.sin(j / 8 * TAU) * .27, c[2] - Math.cos(j / 8 * TAU) * .27 * n]; facet(G.b, [r(i), r(i + 1), c], [0, 6.9, 0], 0xffe9bd, GLOW); } }
  for (const s of [-.24, .24]) addStrut(G.b, [s, -.5, 2.7], [s, 5.65, 1.95], .05, WOOD); for (let k = 0; k < 13; k++) ribbon(G.d, [[-.24, .3 + k * .42, 2.62 - k * .05], [.24, .3 + k * .42, 2.62 - k * .05]], .06, WOOD);
  const post = [[-16.2, 9.5], [-13.4, 9.5], [-10.6, 9.5], [-7.8, 9.5], [-5, 9.5], [-2.2, 9.5], [.6, 9.5], [3.4, 9.5], [6.2, 9.5]].map(([x]) => [x + 4.2, -7.45]);
  for (const [x, z] of post) { addBox(b, x - .09, x + .09, -3, 2.5, z - .09, z + .09, 0xa9a599); addStrut(b, [x, 2.45, z], [x, 3.05, z - .5], .08, 0xa9a599); }
  for (const y of [.4, .8, 1.2, 1.6, 2.0, 2.4]) ribbon(y % .8 < .1 ? b : d, post.map(([x, z]) => [x, y, z - .1]), .035, 0x6d6a63);
  for (const t of [.35, .7, 1]) ribbon(d, post.map(([x, z]) => [x, 2.45 + .6 * t, z - .5 * t - .09]), .035, 0x6d6a63);
  const coil = []; for (let i = 0; i <= 90; i++) { const x = post[0][0] + (post.at(-1)[0] - post[0][0]) * i / 90, a = i * 1.05; coil.push([x, 3.25 + Math.cos(a) * .3, post[0][1] - .55 + Math.sin(a) * .3]); } ribbon(d, coil, .03, 0x7c7972);
  const S = placedL(T, { x: 12.7, y: .16, z: -5.1, ry: 1.2 }); // sandbags, three courses in a shallow bow
  for (let r = 0; r < 4; r++) for (let k = 0; k < 7 - (r === 3 ? 2 : 0); k++) { const a = -1.15 + (k + (r % 2) * .5 + (r === 3 ? .8 : 0)) * .34, R = 2.7, x = Math.sin(a) * R, z = Math.cos(a) * R - 2.7, Q = placedL(S, { x, z, y: r * .27 - .03, ry: a }); const lo2 = [[.46, 0, .22], [.46, 0, -.22], [-.46, 0, -.22], [-.46, 0, .22]]; loft(r < 3 ? Q.b : Q.d, lo2, lo2.map(p => [p[0] * .84, .29, p[2] * .75]), k % 2 ? 0xa89a78 : 0x9c8e6d); }
  // Name board without lettering, two path lamps.
  const N = placedL(T, { x: 13.2, y: .1, z: 4.7, ry: Math.PI / 2 }); addBox(N.b, -1.7, 1.7, .7, 2.0, -.07, .07, 0x4f5a42); addBox(N.d, -1.78, 1.78, .62, .7, -.1, .1, WOOD); addBox(N.d, -1.78, 1.78, 2.0, 2.08, -.1, .1, WOOD); for (const x of [-1.4, 1.4]) addBox(N.b, x - .08, x + .08, -3, .7, -.08, .08, WOOD);
  for (const [x, z] of [[12.6, 6.8], [12.6, -6.8], [-11.8, 6.9]]) { const p = b.at([x, 0, z]); lampPost(L, p[0], p[2], 3.6, .1); }
  return L;
}
