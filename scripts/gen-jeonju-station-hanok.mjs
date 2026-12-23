// Jeonju Station as it stands in 2026. The 1981 hanok-style station is kept
// and a three-storey extension is going up behind it: the right section opened
// in July 2026, the left is still a building site. The plan of the old station
// follows its OpenStreetMap outline (hall, two wings, porch), which is centred
// 3 m left of the map point. Heights and the look of the extension are estimated.
import { BOTH, GLOW, HUE, addBox, addStrut, bar, column, finishModel, handrail, jitter, latticeDoors, paintedBeam, panel, paving, shade, startModel, steps, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { addKoreanPine } from './lib/heritage-park-kit.mjs';

const b = startModel(1981), id = 'jeonju-station-hanok';
const G = 1.5, F = 1.95, CX = -3;                  // real ground, floor, axis
const wall = 0xcfc6b3, wood = 0x5f4636, dark = 0x46342a, trim = 0x557164, bronze = 0x4c4640;
const HX = 20.4, HZ0 = -12.7, HZ1 = 8.6, HT = 10.6;  // hall
const WX = 40.45, WZ1 = 2.55, WT = 6.7;              // wings

// Shared platform under the whole station.
stoneBase(b, CX - WX - 1, CX + WX + 1, 0, F, HZ0 - .6, WZ1 + 1.5, { course: .65, block: 4 });
stoneBase(b, CX - HX - 1, CX + HX + 1, 0, F, WZ1 + 1.4, HZ1 + 1.2, { course: .65, block: 4 });
stoneBase(b, CX - 10.2, CX + 10.2, 0, F, HZ1 + 1.1, 16, { course: .65, block: 1.6 });
steps(b, { u: CX, w: 19.6, edge: 16.05, y0: G, y1: F, n: 2, tread: .38, base: 1.1, cheek: false });
paving(b, CX - 10, CX + 10, HZ1 + .2, 15.9, F + .025, { size: 1.6, hex: 0x9a958a });

// Glazing with flat mullions, for the walls people see from further away.
function glazing(f, u0, u1, y0, y1, { cols, rows, glass, frame, lit, d = .05, t = .07, spandrel = 0 }) {
  const w = (u1 - u0) / cols, h = (y1 - y0) / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const on = b.rng() < lit;
    panel(b, f, u0 + i * w, u0 + (i + 1) * w, y0 + j * h, y0 + (j + 1) * h, d, on ? shade(0x566769, .85 + b.rng() * .35) : jitter(b, glass, .2), on ? GLOW : 0);
  }
  for (let i = 0; i <= cols; i++) panel(b, f, u0 + i * w - t / 2, u0 + i * w + t / 2, y0, y1, d + .03, frame);
  for (let j = 0; j <= rows; j++) panel(b, f, u0, u1, y0 + j * h - (j ? t / 2 + spandrel : t / 2), y0 + j * h + t / 2, d + .04, frame);
}
// Leave out roof pieces that lie wholly inside the hall.
function roofOutside(opts) {
  const inside = p => Math.abs(p[0] - CX) < HX - .05 && p[2] > HZ0 && p[2] < HZ1 - .05 && p[1] < HT + 1;
  const { pushQuad, pushTri } = b;
  b.pushQuad = (k, ...a) => a.slice(0, 4).every(inside) || pushQuad(k, ...a);
  b.pushTri = (k, ...a) => a.slice(0, 3).every(inside) || pushTri(k, ...a);
  tiledRoof(b, opts);
  Object.assign(b, { pushQuad, pushTri });
}

// A wall of concrete columns, dado, glazing and a band of lattice windows.
function facade(f, u0, u1, bays, top, { door = [], upper = true, pale = false } = {}) {
  const w = (u1 - u0) / bays, mid = upper ? F + 3.85 : top - .75;
  panel(b, f, u0, u1, F, top, 0, wall);
  for (let i = 0; i < bays; i++) {
    const a = u0 + i * w + .42, c = u0 + (i + 1) * w - .42, open = door.includes(i);
    if (!open) bar(b, f, a, c, F, F + .75, 0, .14, shade(HUE.granite, i % 2 ? 1.02 : .95));
    if (open) glazing(f, a, c, F + .03, mid - .2, { cols: 4, rows: 2, glass: 0x384a50, frame: bronze, lit: .45 });
    else glazing(f, a, c, F + .75, mid - .2, { cols: pale ? 2 : 3, rows: 2, glass: 0x384a50, frame: bronze, lit: pale ? .2 : .45 });
    if (open) for (const k of [1, 3]) bar(b, f, a + (c - a) * k / 4 - .5, a + (c - a) * k / 4 + .5, F + 1.05, F + 1.11, .12, .17, HUE.steel);
    if (upper) {
      bar(b, f, a - .42, c + .42, mid - .05, mid + .33, .02, .2, wood);
      if (pale || open) panel(b, f, a + .1, c - .1, mid + .75, top - 1.35, .05, 0x4d5a5c);
      else latticeDoors(b, f, a + .1, c - .1, mid + .75, top - 1.35, { leaves: 2, solid: 0, vert: 4, horiz: 4, frame: wood, lat: dark, d: .05 });
    }
  }
  for (let i = 0; i <= bays; i++) {
    const p = f(u0 + i * w, 0, .06);
    if (pale) addBox(b, p[0] - .32, p[0] + .32, F, top, p[2] - .32, p[2] + .32, wood, 0, { top: false });
    else column(b, p[0], p[2], F, top, .34, { hex: wood, footH: .3, sides: 6 });
  }
  const c = (u0 + u1) / 2, h = (u1 - u0) / 2, g = (u, y, d) => f(c + u, y, d);
  paintedBeam(b, g, h, top - .85, .5, { bays, d: .3, hex: trim, motif: [HUE.redDark, 0xa9874f, trim] });
  bar(b, g, -h - .3, h + .3, top - .3, top + .12, -.1, .42, wood);
  // Short bracket arms carry the eaves purlin.
  if (!pale) for (let i = 0; i <= bays * 2; i++) {
    const u = -h + i * h / bays;
    bar(b, g, u - .14, u + .14, top - .2, top + .3, .3, 1.15, i % 2 ? trim : wood);
    bar(b, g, u - .1, u + .1, top - .62, top - .2, .3, .78, wood);
  }
}
const front = wallFrame('front', HZ1), back = wallFrame('back', -HZ0);
facade(front, CX - HX, CX + HX, 9, HT, { door: [3, 4, 5] });
facade(back, -CX - HX, -CX + HX, 9, HT, { pale: true });
for (const s of BOTH) {
  // The hall's side walls show above and in front of the wings.
  const f = wallFrame(s > 0 ? 'right' : 'left', HX, CX, (HZ0 + HZ1) / 2), h = (HZ1 - HZ0) / 2;
  panel(b, f, -h, h, F, HT, 0, wall);
  const a = s > 0 ? -h : h - 6;
  facade(f, a, a + 6, 1, HT, {});
  bar(b, f, -h, h, HT - .85, HT + .12, 0, .3, wood);
  // Wing walls.
  const x0 = s > 0 ? CX + HX : CX - WX, x1 = s > 0 ? CX + WX : CX - HX;
  facade(wallFrame('front', WZ1), x0 + .3, x1 - .3, 4, WT, { upper: false });
  facade(wallFrame('back', -HZ0), -x1 + .3, -x0 - .3, 4, WT, { upper: false, pale: true });
  facade(wallFrame(s > 0 ? 'right' : 'left', WX, CX, (HZ0 + WZ1) / 2), -7.62, 7.62, 3, WT, { upper: false, pale: true });
  roofOutside({ cx: CX + s * (WX + 2.1 - 14.2), cz: (HZ0 + WZ1) / 2, X: 14.2, Z: 9.75, eave: 7.35, ridge: 11.75, gx: 9.2, zg: 4.5, lift: .55, pitch: 1.4, seg: 2, rollR: .15, ridgeH: .6, ridgeW: .45, gable: 0xb9ab93, rafters: { step: 2.3, r: .12, hex: wood, inset: 2, tip: 0xb7a27e, flying: false } });
}
tiledRoof(b, { cx: CX, cz: (HZ0 + HZ1) / 2, X: 23.4, Z: 13.6, eave: 11.45, ridge: 18.8, gx: 17.6, zg: 6.4, lift: .85, sag: .32, pitch: 1.45, seg: 3, rollR: .16, ridgeH: .85, ridgeW: .6, gable: 0xb9ab93, rafters: { step: 2.1, r: .14, hex: wood, inset: 2.9, tip: 0xb7a27e, flying: false } });

// Porch: open on three sides, with its own roof against the hall.
const P1 = 14.5, PT = 5.55;
for (let i = 0; i <= 4; i++) column(b, CX + (i - 2) * 4.24, P1 - .35, F, PT, .4, { hex: wood, footH: .5, sides: 10 });
for (const s of BOTH) {
  const f = wallFrame(s > 0 ? 'right' : 'left', 8.48, CX, 11.5);
  paintedBeam(b, f, 2.65, PT - .75, .5, { bays: 1, d: .2, hex: trim });
  bar(b, f, -2.9, 2.9, PT - .25, PT + .15, -.2, .3, wood);
}
const pf = wallFrame('front', P1 - .35, CX);
paintedBeam(b, pf, 8.7, PT - .75, .5, { bays: 4, d: .2, hex: trim, motif: [HUE.redDark, 0xa9874f, trim] });
bar(b, pf, -8.9, 8.9, PT - .25, PT + .15, -.2, .3, wood);
for (let i = 0; i <= 8; i++) bar(b, pf, i * 2.12 - 8.62, i * 2.12 - 8.34, PT - .1, PT + .32, .2, .95, i % 2 ? trim : wood);
addBox(b, CX - 9, CX + 9, PT + .15, PT + .22, 8.6, P1, 0x9a8a72, 0, { bottom: true });
for (let i = 0; i < 4; i++) for (const z of [10.3, 12.6]) addBox(b, CX + (i - 1.5) * 4.24 - .5, CX + (i - 1.5) * 4.24 + .5, PT + .06, PT + .13, z - .5, z + .5, 0xffe7b8, GLOW, { bottom: true });
roofOutside({ cx: CX, cz: 9.4, X: 11, Z: 7.1, eave: 6.35, ridge: 9.7, gx: 8, zg: 3.2, lift: .5, pitch: 1, seg: 2, rollR: .12, ridgeH: .5, ridgeW: .42, gable: 0xb9ab93, rafters: { step: 1.25, r: .1, hex: wood, inset: 1.9, tip: 0xb7a27e, flying: false } });
// Unlettered name board above the porch, between the two roofs.
const nb = wallFrame('front', HZ1, CX);
bar(b, nb, -4.6, 4.6, HT - .95, HT + .55, .5, 1.25, dark);
panel(b, nb, -4.35, 4.35, HT - .75, HT + .35, 1.262, 0xc9bb9c, GLOW);

// Extension: right section finished, with a glazed front and bronze fins.
const E0 = -15.2, E1 = -26.4, ET = 14.6, EM = -3;
const right = CX + WX - .4;
addBox(b, EM, right, 0, G + .2, E1, E0, 0x8f8b82);
addBox(b, EM, right - .05, ET - .05, ET, E1 + .05, E0 - .05, 0x8b8a84);
for (const [side, dist, cx, cz, h, cols] of [['front', -E0, (EM + right) / 2, 2 * E0, (right - EM) / 2, 14], ['back', -E1, (EM + right) / 2, 0, (right - EM) / 2, 14], ['right', right, 0, (E0 + E1) / 2, (E0 - E1) / 2, 4]]) {
  const f = side === 'front' ? wallFrame('front', E0, cx) : wallFrame(side, dist, side === 'right' ? 0 : cx, cz);
  glazing(f, -h, h, G + .2, ET - .9, { cols: cols - (cols > 9 ? 4 : 0), rows: 3, glass: 0x4b616a, frame: 0x6e6a63, lit: .4, t: .12, spandrel: .5 });
  for (let i = 0; i <= cols; i++) { const u = -h + 2 * i * h / cols; bar(b, f, u - .05, u + .05, G + 4.4, ET - .9, .12, .42, 0x7d6a55); }
  bar(b, f, -h - .1, h + .1, ET - .9, ET + .35, 0, .7, 0xa9a59b);
}
panel(b, wallFrame('left', -EM, 0, (E0 + E1) / 2), -5.6, 5.6, G, ET + .2, 0, 0x9b9890);
// Covered link between the old hall and the new building.
addBox(b, 2, 9, G, F + 3.5, E0 - .1, HZ0 + .1, 0x63767c);
addBox(b, 1.6, 9.4, F + 3.5, F + 3.8, E0, HZ0, 0xa9a59b);
for (let i = 0; i < 7; i++) addBox(b, 8 + i * 4, 10.2 + i * 4, ET, ET + 1, -22.8, -20.6, i % 2 ? 0x8d9499 : 0x7f868a);

// Left section: concrete frame, scaffold and site hoarding.
const L0 = CX - WX + 1.6;
for (let k = 0; k < 4; k++) addBox(b, L0, EM - .1, k ? G + k * 4.1 - .35 : 0, k ? G + k * 4.1 : G + .15, E1 + .4, E0 - .3, jitter(b, 0xa19d94, .05), 0, { bottom: true });
for (let i = 0; i < 7; i++) for (const z of [E1 + .9, (E0 + E1) / 2, E0 - .8]) addBox(b, L0 + .3 + i * 6, L0 + .95 + i * 6, G, G + 12, z - .32, z + .32, 0x98948b);
for (let i = 0; i < 7; i++) for (const k of [0, 1, 2]) if ((i + k * 3) % 4 < 3) for (const z of [E1 + 1, (E0 + E1) / 2]) addBox(b, L0 + 1 + i * 6, Math.min(EM - .2, L0 + 6 + i * 6), G + k * 4.1 + .2, G + k * 4.1 + (k === 2 ? 1.2 : 3.7), z - .1, z + .1, k === 2 ? 0x7f8f80 : 0x8b8274);
for (const z of [E1 + .15]) for (let i = 0; i <= 14; i++) addStrut(b, [L0 + i * 2.7, G, z], [L0 + i * 2.7, G + 13.2, z], .04, 0x9a9488);
for (let k = 1; k < 7; k++) addStrut(b, [L0, G + k * 2.1, E1 + .15], [L0 + 37.8, G + k * 2.1, E1 + .15], .04, 0x9a9488);
for (let i = 0; i < 12; i++) for (const s of BOTH) addBox(b, L0 + 1 + i * 3 + s * .1, L0 + 1.05 + i * 3 + s * .1, G + 12.3, G + 13.3, E0 - 1, E0 - .95, 0x7b5b48);
const hoard = (x0, z0, x1, z1) => {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 3)), ax = Math.abs(x1 - x0) > .1;
  for (let i = 0; i < n; i++) {
    const p = [x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n], q = [x0 + (x1 - x0) * (i + 1) / n, z0 + (z1 - z0) * (i + 1) / n], e = .05;
    addBox(b, Math.min(p[0], q[0]) - (ax ? -.02 : e), Math.max(p[0], q[0]) + (ax ? -.02 : e), G - .3, G + 3, Math.min(p[1], q[1]) - (ax ? e : -.02), Math.max(p[1], q[1]) + (ax ? e : -.02), jitter(b, i % 5 === 2 ? 0x7f9a92 : 0xb9b7ae, .05));
  }
};
hoard(L0 - .9, -27.6, L0 - .9, HZ0 - .9); hoard(L0 - .9, -27.6, EM + .4, -27.6); hoard(L0 - .9, HZ0 - .9, EM + 2, HZ0 - .9);

// Forecourt: planting beds, rails and lamps beside the porch.
for (const s of BOTH) {
  const x = CX + s * 16.2;
  stoneBase(b, x - 3.6, x + 3.6, 1, G + .45, 11.2, 13.8, { course: .5, block: 1.2, hex: 0x8f897e });
  addBox(b, x - 3.4, x + 3.4, G + .4, G + .5, 11.4, 13.6, 0x55613c);
  addKoreanPine(b, { x: x - 1.4, z: 12.5, y: G + .5, scale: .82, seed: 5 + s, detail: 'medium' });
  handrail(b, [[CX + s * 10.1, F, 15.9], [CX + s * 10.1, F, 10]], { h: 1, step: 2 });
  for (const u of [23.5, 33]) {
    const lx = CX + s * u;
    addStrut(b, [lx, G - .1, 6.4], [lx, G + 4.6, 6.4], .07, 0x4a4d4f);
    addBox(b, lx - .2, lx + .2, G + 4.6, G + 5.1, 6.2, 6.6, 0xf3deb0, GLOW);
    addBox(b, lx - .28, lx + .28, G + 5.1, G + 5.2, 6.12, 6.68, 0x3f4244);
  }
}
for (let i = 0; i < 8; i++) addBox(b, CX - 9.1 + i * 2.6 - .11, CX - 9.1 + i * 2.6 + .11, 1.3, G + .85, 17.7, 17.92, 0x7d7a72);
await finishModel(b, id, { quantum: .002, skirt: { boxes: [[-44.3, 38.3, -13.2, 4]], depth: 3, hex: 0x8f887c } });
