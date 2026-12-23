// Jeonbuk State provincial government office, Hyoja-dong, Jeonju (2005).
// Published: an 18-storey building with about 103,000 sq m of floors. The plan
// follows the open map outlines corner by corner: a 111 x 48 m main block, an
// L-shaped west wing, a link and an east hall, all square to the plaza on the
// south. Storey heights, facades, roofs, the use of the wings and the entrance
// are estimated.
import { BOTH, GLOW, addBox, addQuad, bar, curtainWall, finishModel, jitter, panel, paving, shade, startModel, steps } from './lib/honam-kit.mjs';
import { addZelkovaTree } from './lib/heritage-park-kit.mjs';

const b = startModel(2005, [.62, .57, .44]), id = 'civic-jeonbuk-office';
const G = 5, FL = G + .75, TOP = 89;                    // ground at the pivot, plaza floor, crown
const L3 = FL + 15.6, H = 4.15, N = 15, EAVE = L3 + N * H;    // three tall public storeys, then fifteen office floors
const stone = 0xb3aea3, stoneDark = 0x8b867c, base = 0x77736b, alu = 0xa7adaf, dark = 0x3f464a, glass = 0x46606d;

// A wall between two [x, z] points; it faces +Z when it runs towards +X.
const wall = (p, q) => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ex = (q[0] - p[0]) / l, ez = (q[1] - p[1]) / l;
  const f = (u, y, d = 0) => [p[0] + ex * u - ez * d, y, p[1] + ez * u + ex * d];
  f.L = l;
  return f;
};
const flat = (x0, x1, z0, z1, y, hex) => addQuad(b, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex);
const lobby = () => shade(0x7d8783, .82 + b.rng() * .3), pane = (amount = .14) => jitter(b, glass, amount);

// Full-height pier: front and two cheeks, as both ends run into a cornice.
function post(f, u0, u1, y0, y1, d0, d1, hex) {
  panel(b, f, u0, u1, y0, y1, d1, hex);
  for (const u of [u0, u1]) addQuad(b, ...(u === u0 ? [f(u, y0, d0), f(u, y0, d1), f(u, y1, d1), f(u, y1, d0)] : [f(u, y0, d1), f(u, y0, d0), f(u, y1, d0), f(u, y1, d1)]), shade(hex, .86));
}

// Office floors in stone: a window band per floor, sill course, deep piers.
function offices(f, u0, u1, y0, y1, floors, bays, { lit = .22, pier = .8, depth = .7, ends = 1.5, hex = stone } = {}) {
  const h = (y1 - y0) / floors, a0 = u0 + ends, w = (u1 - u0 - 2 * ends) / bays;
  for (const [a, c] of [[u0, a0], [u1 - ends, u1]]) bar(b, f, a, c, y0, y1, -.1, depth, jitter(b, hex, .03));
  // One glass sheet per five floors; single panes differ in tone or are lit. The middle pane of a sheet stays bare, so it is never taken for hidden.
  for (let k = 0; k < 3; k++) panel(b, f, a0, u1 - ends, y0 + (y1 - y0) * k / 3, y0 + (y1 - y0) * (k + 1) / 3, -.02, pane(.05));
  // Shadow joints on the end piers, every floor.
  for (let j = 0; j < floors; j++) for (const [a, c] of [[u0, a0], [u1 - ends, u1]]) panel(b, f, a, c, y0 + j * h + .02, y0 + j * h + .12, depth + .012, shade(hex, .6));
  for (let j = 0; j < floors; j++) {
    const y = y0 + j * h;
    bar(b, f, a0, u1 - ends, y, y + h * .34, -.1, depth * .55, shade(hex, .93 + b.rng() * .06));
    let run = 0;
    for (let i = 0; i < bays; i++) {
      // Lit rooms come in short runs, as departments stay on together.
      if (run <= 0) run = b.rng() < lit ? 1 + Math.floor(b.rng() * 3) : 0;
      const on = run-- > 0; if (j % 5 === 2 && i === bays >> 1) continue;
      for (const m of on ? [0] : [0, .5]) if (on || b.rng() < .42) panel(b, f, a0 + (i + m) * w + .05, a0 + (i + m + (on ? 1 : .5)) * w - .05, y + h * .34, y + h, .02, on ? shade(0x7f8f8e, .85 + b.rng() * .25) : pane(.2), on ? GLOW : 0);
    }
  }
  for (let i = 1; i < bays; i++) post(f, a0 + i * w - pier / 2, a0 + i * w + pier / 2, y0, y1, 0, depth, hex);
}
// Slender mullions over a glazed run (two triangles each).
const mullions = (f, u0, u1, y0, y1, n, d, t = .09, hex = alu) => { for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; panel(b, f, u - t, u + t, y0, y1, d, hex); } };

// Main block: two stone masses with a recessed glass bay between them.
const X0 = -59, X1 = 52, Z0 = -22, Z1 = 26, A = -23, B = 16, R = 3.2;
const cut = 5.5, zm = 2;                             // glazed slots in the end walls
for (const [x0, x1] of [[X0, A], [B, X1]]) {
  addBox(b, x0 + .1, x1 - .1, L3, EAVE, Z0 + .1, Z1 - .1, shade(glass, .9));   // seen as the glass from far off
  offices(wall([x0, Z1], [x1, Z1]), 0, x1 - x0, L3, EAVE, N, 7);
  offices(wall([x1, Z0], [x0, Z0]), 0, x1 - x0, L3, EAVE, N, 7, { lit: .14 });
}
for (const s of BOTH) {
  const x = s > 0 ? X1 : X0, f = s > 0 ? wall([x, Z1], [x, Z0]) : wall([x, Z0], [x, Z1]);
  const m = s > 0 ? Z1 - zm : zm - Z0;
  offices(f, 0, m - cut, L3, EAVE, N, 3, { lit: .16 });
  offices(f, m + cut, 48, L3, EAVE, N, 3, { lit: .16 });
  curtainWall(b, f, m - cut, m + cut, L3, EAVE, { cols: 4, rows: N, glass, frame: alu, lit: .3, d: .06, spandrel: .24, bar: .12, depth: .1 });
}
// Glass bays, front and back: stair-high mullions and a floor band per storey.
for (const [f, lit] of [[wall([A, Z1 - R], [B, Z1 - R]), .34], [wall([B, Z0 + R], [A, Z0 + R]), .2]]) {
  addBox(b, A, B, L3, EAVE, Z0 + R + .1, Z1 - R - .1, shade(glass, .95));
  const W = B - A, cols = 13, w = W / cols;
  for (let k = 0; k < 3; k++) panel(b, f, 0, W, L3 + (EAVE - L3) * k / 3, L3 + (EAVE - L3) * (k + 1) / 3, -.03, pane(.05));
  for (let j = 0; j < N; j++) {
    const y = L3 + j * H;
    panel(b, f, 0, W, y, y + .95, .03, jitter(b, 0x5a6c74, .05));
    for (let i = 0; i < cols; i++) { const on = b.rng() < lit; if (j % 5 === 2 && i === cols >> 1) continue; for (const m of on ? [0] : [0, .5]) if (on || b.rng() < .45) panel(b, f, (i + m) * w, (i + m + (on ? 1 : .5)) * w, y + .95, y + H, 0, on ? shade(0x84989a, .85 + b.rng() * .25) : pane(.1), on ? GLOW : 0); }
    bar(b, f, 0, W, y + .86, y + 1.02, 0, .28, alu);
  }
  mullions(f, 0, W, L3, EAVE, cols * 2, .1, .05);
  for (let i = 0; i <= 3; i++) { const u = W * i / 3; if (i % 3) bar(b, f, u - .3, u + .3, L3, EAVE, 0, .8, shade(alu, 1.08)); }
}
for (const x of [A, B]) for (const s of BOTH) { // cheeks of the recess
  const z = s > 0 ? Z1 : Z0, q = [[x, L3, z], [x, L3, z - s * (R + .1)], [x, EAVE, z - s * (R + .1)], [x, EAVE, z]];
  addQuad(b, ...((x === A) === (s > 0) ? q : q.reverse()), shade(stone, .9));
}

// Crown: an open belvedere storey under one broad, thin roof plate.
addBox(b, X0 - .5, X1 + .5, EAVE, EAVE + .7, Z0 - .5, Z1 + .5, shade(stone, 1.06), 0, { bottom: true });
addBox(b, X0 + 5, X1 - 5, EAVE + .7, TOP - 1.6, Z0 + 5, Z1 - 5, dark);
{
  const lo = EAVE + .7, hi = TOP - 1.6;
  for (const [p, q, n] of [[[X0 + 5, Z1 - 5], [X1 - 5, Z1 - 5], 22], [[X1 - 5, Z0 + 5], [X0 + 5, Z0 + 5], 22], [[X1 - 5, Z1 - 5], [X1 - 5, Z0 + 5], 8], [[X0 + 5, Z0 + 5], [X0 + 5, Z1 - 5], 8]]) {
    const f = wall(p, q), w = f.L / n;
    for (let i = 0; i < n; i++) { const on = b.rng() < .45; panel(b, f, i * w + .08, (i + 1) * w - .08, lo + .4, hi - .1, .05, on ? lobby() : pane(), on ? GLOW : 0); }
  }
  for (let i = 0; i <= 12; i++) for (const z of [Z0 + .5, Z1 - .5]) { const x = X0 + .9 + (X1 - X0 - 1.8) * i / 12; addBox(b, x - .32, x + .32, lo, hi, z - .32, z + .32, stone); }
  for (const x of [X0 + .9, X1 - .9]) for (const z of [-10, 2, 14]) addBox(b, x - .32, x + .32, lo, hi, z - .32, z + .32, stone);
  // Plate with a thinner raised edge: the eave line of the building.
  addBox(b, X0 - 3, X1 + 3, hi, hi + .55, Z0 - 3, Z1 + 3, shade(stone, 1.12), 0, { bottom: true });
  addBox(b, X0 - 4.2, X1 + 4.2, hi + .55, TOP - .3, Z0 - 4.2, Z1 + 4.2, shade(stone, 1.2), 0, { bottom: true });
  addBox(b, X0 + 14, X1 - 14, TOP - .3, TOP, Z0 + 10, Z1 - 10, alu);
}

// Three public storeys: stone base, tall glazing between square columns.
addBox(b, X0 + .6, X1 - .6, 0, L3, Z0 + .6, Z1 - 5.4, dark);
addBox(b, X0, X1, L3 - 1.3, L3 + .02, Z0, Z1, shade(stone, 1.06), 0, { bottom: true });
addBox(b, X0 - .35, X1 + .35, L3 - .1, L3 + .35, Z0 - .35, Z1 + .75, shade(stone, 1.12), 0, { bottom: true });
{
  const f = wall([X0, Z1 - 5.4], [X1, Z1 - 5.4]), n = 24, w = 111 / n;
  for (let i = 0; i < n; i++) {
    const door = i > 9 && i < 14;
    for (const [lo, hi, on] of [[FL + .1, FL + 4.4, .5], [FL + 4.8, FL + 9.4, .55], [FL + 9.8, L3 - 1.3, .4]]) for (let k = 0; k < 2; k++) {
      const lit = b.rng() < on; panel(b, f, (i + k / 2) * w, (i + k / 2 + .5) * w, lo, hi, .03, lit ? lobby() : pane(), lit ? GLOW : 0);
    }
    bar(b, f, i * w - .07, i * w + .07, FL, L3 - 1.3, 0, .2, alu);
    panel(b, f, (i + .5) * w - .04, (i + .5) * w + .04, FL, L3 - 1.3, .06, alu);
    if (door) { // door leaves with pulls under a header
      bar(b, f, i * w, (i + 1) * w, FL + 2.7, FL + 2.95, .03, .3, dark);
      for (let k = 0; k < 4; k++) { const u = (i + k / 4) * w; bar(b, f, u + .02, u + .1, FL, FL + 2.7, .03, .14, dark); const h = k % 2 ? u + .2 : u + w / 4 - .16; bar(b, f, h, h + .05, FL + .8, FL + 1.8, .1, .2, 0xb9bdbb); }
    }
  }
  for (const y of [FL + 4.4, FL + 9.4]) bar(b, f, 0, 111, y, y + .4, 0, .32, shade(alu, .92));
  bar(b, f, 0, 111, 0, FL + .1, 0, .2, base);
  // Columns of the arcade, on the line of the piers above.
  for (let i = 0; i <= 14; i++) {
    const x = X0 + 1 + 109 * i / 14, k = i === 6 || i === 7 || i === 8 ? .75 : .6;
    addBox(b, x - k - .15, x + k + .15, FL - .2, FL + .7, Z1 - 1.6 - k, Z1 - .2 + .1, stoneDark);
    addBox(b, x - k, x + k, FL + .7, L3 - 1.3, Z1 - 1.5 - k, Z1 - .25, stone);
    for (const y of [FL + 4, FL + 7.6, FL + 11]) panel(b, (u, v, d = 0) => [x + u, v, Z1 - .25 + d], -k, k, y, y + .08, .012, shade(stone, .6));
  }
  for (let i = 0; i < 14; i++) { const x = X0 + 1 + 109 * (i + .5) / 14; addBox(b, x - .5, x + .5, L3 - 1.36, L3 - 1.3, Z1 - 3.4, Z1 - 2.8, 0xe8dcbc, GLOW, { bottom: true }); }
  flat(X0, X1, Z1 - 5.4, Z1, FL + .012, 0x99948a);
}
// End walls and back of the base.
for (const [p, q, n] of [[[X1, Z1 - 5.4], [X1, Z0], 7], [[X1, Z0], [X0, Z0], 18], [[X0, Z0], [X0, Z1 - 5.4], 7]]) {
  const f = wall(p, q), w = f.L / n;
  bar(b, f, 0, f.L, 0, FL + 1, -.7, .1, base);
  for (let i = 0; i < n; i++) for (const [lo, hi] of [[FL + 1, FL + 4.4], [FL + 5.6, FL + 9.4], [FL + 10.6, L3 - 1.3]]) {
    const on = b.rng() < .3; panel(b, f, i * w + .55, (i + 1) * w - .55, lo, hi, -.5, on ? lobby() : pane(), on ? GLOW : 0);
  }
  for (const y of [FL + 4.4, FL + 9.4]) bar(b, f, 0, f.L, y, y + 1.2, -.6, 0, jitter(b, stone, .04));
  for (let i = 0; i <= n; i++) bar(b, f, Math.max(0, i * w - .55), Math.min(f.L, i * w + .55), FL + 1, L3 - 1.3, -.6, .08, stone);
}

// Entrance canopy: a steel plate on four slim pairs of posts, lit below.
{
  const y = FL + 6.4, z0 = Z1 - 1, z1 = Z1 + 9.5, cx = (A + B) / 2;
  addBox(b, cx - 13, cx + 13, y, y + .55, z0, z1, shade(alu, 1.1), 0, { bottom: true });
  addBox(b, cx - 13.25, cx + 13.25, y + .55, y + .75, z0, z1 + .25, dark, 0, { bottom: true });
  for (const x of [-9.75, -3.25, 3.25, 9.75]) {
    for (const d of BOTH) addBox(b, cx + x + d * .32 - .11, cx + x + d * .32 + .11, FL, y, z1 - 1.5, z1 - 1.28, 0x868d8f);
    addBox(b, cx + x - .7, cx + x + .7, FL, FL + .35, z1 - 1.85, z1 - .95, stoneDark);
    addBox(b, cx + x - .12, cx + x + .12, y - .35, y, z0 + 2, z1 - .4, 0x868d8f, 0, { bottom: true });
  }
  for (let i = 0; i < 8; i++) for (const z of [Z1 + 2.6, Z1 + 6]) addBox(b, cx - 11.4 + i * 3.26 - .45, cx - 11.4 + i * 3.26 + .45, y - .05, y, z - .12, z + .12, 0xf0e4c4, GLOW, { bottom: true });
}
// Raised plaza with steps down to the south lawn.
addBox(b, -43.6, 52, 0, FL - .02, Z1 - .1, 42.4, base);
paving(b, -43.4, 51.8, Z1, 42.2, FL + .02, { size: 2.4, hex: 0xa19b90 });
for (let i = 0; i < 6; i++) flat(-42 + i * 16.6, -41.2 + i * 16.6, Z1 + .2, 42.1, FL + .032, 0x6f6a62);
steps(b, { u: -3.5, w: 44, edge: 42.4, y0: G - .15, y1: FL, n: 5, tread: .42, hex: 0xa8a297, base: 0 });
for (const x of [-34, 36]) { // planters with a seat edge and one tree
  addBox(b, x - 3, x + 3, FL, FL + .55, 34.4, 39.4, stoneDark); flat(x - 2.6, x + 2.6, 34.8, 39, FL + .56, 0x596740);
  addZelkovaTree(b, { x, z: 36.9, y: FL + .3, scale: .95, seed: 60 + x });
}
// Three flagpoles without flags, and bollard lamps.
for (const x of [14, 16.4, 18.8]) { addBox(b, x - .09, x + .09, FL, FL + 13.5, 39.9, 40.08, 0xb8bcbc); addBox(b, x - .45, x + .45, FL, FL + .4, 39.5, 40.5, stoneDark); }
for (let i = 0; i < 8; i++) { const x = -24.5 + i * 6; if (Math.abs(x + 3.5) > 1) { addBox(b, x - .12, x + .12, FL, FL + .8, 41.4, 41.64, dark); addBox(b, x - .13, x + .13, FL + .8, FL + .98, 41.39, 41.65, 0xeee0bc, GLOW); } }

// Low wings: stone frames round vertical windows, a glazed top band, a parapet.
function block(pts, y1, floors, { bays = 5, open = [], hex = stone, lit = .2 } = {}) {
  const lo = G + 1.4, h = (y1 - 1.5 - lo) / floors;
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], f = wall(p, q);
    if (open.includes(i)) return;
    const n = Math.max(2, Math.round(f.L / bays)), w = f.L / n;
    bar(b, f, 0, f.L, 0, lo, -.5, .15, base);
    panel(b, f, 0, f.L, lo, y1 - 1.5, -.35, shade(glass, .85));
    for (let j = 0; j < floors; j++) for (let k = 0; k < n; k++) {
      const on = b.rng() < lit; if (on || b.rng() < .4) panel(b, f, k * w + .4, (k + 1) * w - .4, lo + j * h + (j ? .9 : .2), lo + (j + 1) * h, -.3, on ? lobby() : pane(), on ? GLOW : 0);
      panel(b, f, (k + .5) * w - .05, (k + .5) * w + .05, lo + j * h, lo + (j + 1) * h, -.24, alu);
    }
    for (let j = 1; j < floors; j++) bar(b, f, 0, f.L, lo + j * h - .1, lo + j * h + .85, -.35, -.08, shade(hex, .95));
    for (let k = 0; k <= n; k++) post(f, Math.max(0, k * w - .6), Math.min(f.L, k * w + .6), lo, y1 - 1.5, -.35, .2, shade(hex, .98 + b.rng() * .04));
    bar(b, f, 0, f.L, y1 - 1.5, y1, -.5, .3, shade(hex, 1.06));
    panel(b, f, 0, f.L, y1 - .95, y1 - .85, .312, shade(hex, .6));
  });
}
// West wing (L plan) with a raised chamber lantern on the wide south part.
const W1 = G + 27;
block([[-91, 91], [-44, 91], [-44, 45], [-59, 45], [-59, -25], [-90.5, -25]], W1, 5, { bays: 5.4 });
flat(-90.6, -44.4, 45.4, 90.6, W1 - .5, 0x807d76); flat(-90.4, -59.4, -24.6, 45.4, W1 - .5, 0x807d76);
{
  const [x0, x1, z0, z1] = [-83, -52, 53, 83];
  addBox(b, x0, x1, W1 - .5, W1 + 4, z0, z1, stoneDark); addBox(b, x0 - 1.6, x1 + 1.6, W1 + 4, W1 + 4.8, z0 - 1.6, z1 + 1.6, shade(stone, 1.15), 0, { bottom: true });
  for (const [p, q] of [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]]) {
    const f = wall(p, q), n = 10, w = f.L / n; for (let i = 0; i < n; i++) { const on = b.rng() < .5; panel(b, f, i * w + .2, (i + 1) * w - .2, W1 + 1, W1 + 3.6, .03, on ? lobby() : pane(), on ? GLOW : 0); }
  }
  for (const z of [-14, 4, 22]) addBox(b, -80, -70, W1 - .5, W1 + 1.6, z - 4, z + 4, alu);
}
// Link: a glazed bridge of three floors.
{
  const y = G + 13;
  addBox(b, 52, 67.6, 0, y, -12.2, 6.8, dark); addBox(b, 51.8, 67.8, y, y + .8, -12.9, 7.5, shade(stone, 1.1), 0, { bottom: true });
  for (const f of [wall([52, 6.9], [67.6, 6.9]), wall([67.6, -12.3], [52, -12.3])]) curtainWall(b, f, 0, 15.6, G + .6, y, { cols: 6, rows: 3, glass, frame: alu, lit: .4, spandrel: .15, bar: .12, depth: .14 });
}
// East hall: blank stone box, a glazed foyer to the south under a deep roof edge.
{
  const y1 = G + 17.5, pts = [[67.6, 27.3], [71.9, 27.3], [114.9, 27.3], [123.2, 27.1], [123.1, -21.8], [104.8, -21.8], [104.8, -27.4], [81.6, -27.4], [81.6, -21.7], [67.5, -21.7]];
  pts.forEach((p, i) => {
    if (i === 1) return;
    const q = pts[(i + 1) % pts.length], f = wall(p, q), n = Math.max(1, Math.round(f.L / 2.4)), w = f.L / n, m = 5, h = (y1 - 1.2 - G - 1) / m;
    bar(b, f, 0, f.L, 0, G + 1, -.3, .12, base); panel(b, f, 0, f.L, G + 1, y1, 0, shade(stone, .5));
    for (let k = 0; k < n; k++) for (let j = 0; j < m; j++) panel(b, f, k * w + .04, (k + 1) * w - .04, G + 1 + j * h + .04, G + 1 + (j + 1) * h - .04, .03, jitter(b, 0xaaa294, .06));
    bar(b, f, 0, f.L, y1 - 1.2, y1, -.3, .4, shade(stone, 1.1));
    if (f.L > 30) for (const k of [4, 10, 16]) if (k < n) { const on = k === 10; panel(b, f, k * w + .5, (k + 1) * w - .5, G + 3, y1 - 3, .06, on ? lobby() : pane(), on ? GLOW : 0); }
  });
  const slabs = (f, L, lo, hi, m) => { const n = 18; for (let k = 0; k < n; k++) for (let j = 0; j < m; j++) panel(b, f, k * L / n + .04, (k + 1) * L / n - .04, lo + j * (hi - lo) / m + .04, lo + (j + 1) * (hi - lo) / m - .04, .03, jitter(b, 0xaaa294, .06)); panel(b, f, 0, L, lo, hi, 0, shade(stone, .5)); };
  flat(67.6, 123, -21.7, 27.2, y1 - .4, 0x807d76); flat(81.6, 104.8, -27.3, -21.7, y1 - .4, 0x807d76);
  const f = wall([71.9, 33.9], [114.9, 33.9]), g = [wall([71.9, 27.3], [71.9, 33.9]), wall([114.9, 33.9], [114.9, 27.3])];
  const cols = 14, w = 43 / cols, up = G + 12.5;
  bar(b, f, 0, 43, 0, FL, -.1, .1, base);
  for (let i = 0; i < cols; i++) for (let j = 0; j < 4; j++) { const on = b.rng() < .6; panel(b, f, i * w, (i + 1) * w, FL + j * (up - FL) / 4, FL + (j + 1) * (up - FL) / 4, 0, on ? lobby() : pane(), on ? GLOW : 0); }
  for (let i = 0; i <= cols; i++) bar(b, f, i * w - .08, i * w + .08, FL, up, 0, .3, alu);
  for (let j = 1; j < 4; j++) bar(b, f, 0, 43, FL + j * (up - FL) / 4 - .06, FL + j * (up - FL) / 4 + .06, 0, .16, alu);
  for (const s of g) curtainWall(b, s, 0, 6.6, G, up, { cols: 2, rows: 4, glass, frame: alu, lit: .5, bar: .12, depth: .14 });
  addBox(b, 70.4, 116.4, up, up + 1.1, 27, 37, shade(stone, 1.15), 0, { bottom: true });
  for (let i = 0; i < 5; i++) { const x = 73.4 + i * 10; addBox(b, x - .3, x + .3, 0, up, 35.6, 36.2, stone); }
  slabs(wall([71.9, 27.3], [114.9, 27.3]), 43, up, y1 - 1.2, 2); bar(b, wall([71.9, 27.3], [114.9, 27.3]), 0, 43, y1 - 1.2, y1, -.3, .4, shade(stone, 1.1));
  addBox(b, 71.9, 114.9, 0, FL, 33.9, 37.4, 0x99948a);
  steps(b, { u: 93.4, w: 30, edge: 37.4, y0: G, y1: FL, n: 4, tread: .4, hex: 0xa8a297, base: 0 });
  // Stage tower over the middle of the hall.
  const T = G + 24;
  addBox(b, 84, 107, y1 - .5, T, -18, 0, 0x99968e); addBox(b, 83.6, 107.4, T, T + .7, -18.4, .4, shade(stone, 1.1), 0, { bottom: true });
  for (let i = 0; i < 9; i++) panel(b, (u, y, d) => [84 + u, y, d], i * 2.55 + .3, i * 2.55 + .5, y1, T, .02, shade(stone, .55));
}
await finishModel(b, id, { quantum: .004, fine: 2.15 });
