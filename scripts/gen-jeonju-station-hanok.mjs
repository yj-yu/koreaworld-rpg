// Jeonju Station as it stands in 2026. The 1981 hanok-style station is kept
// and a three-storey extension is going up behind it: the right section opened
// in July 2026, the left is still a building site. The plan of the old station
// follows its OpenStreetMap outline (hall, two wings, porch), which is centred
// 3 m left of the map point. Aerial views show the roof forms: the porch is a
// tall gabled cross roof whose ridge runs into the hall's ridge and shows a
// second gable towards the tracks, and a separate tiled annex stands to the
// north on its own mapped outline. Heights and the extension are estimated.
import { BOTH, GLOW, HUE, addBox, addStrut, bar, column, finishModel, jitter, paintedBeam, panel, paving, shade, startModel, steps, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1981), id = 'jeonju-station-hanok';
const G = 1.5, F = 1.95, CX = -3;                  // real ground, floor, axis
const wall = 0xcfc6b3, wood = 0x5f4636, dark = 0x46342a, trim = 0x557164, bronze = 0x4c4640;
const HX = 20.4, HZ0 = -12.7, HZ1 = 8.6, HT = 10.6;  // hall
const WX = 40.45, WZ1 = 2.55, WT = 6.7;              // wings

// Shared platform under the whole station.
stoneBase(b, CX - WX - 1, CX + WX + 1, 0, F, HZ0 - .6, WZ1 + 1.5, { course: 1, block: 8 });
stoneBase(b, CX - HX - 1, CX + HX + 1, 0, F, WZ1 + 1.4, HZ1 + 1.2, { course: .65, block: 4 });
stoneBase(b, CX - 10.2, CX + 10.2, 0, F, HZ1 + 1.1, 16, { course: .65, block: 3 });
steps(b, { u: CX, w: 19.6, edge: 16.05, y0: G, y1: F, n: 2, tread: .38, base: 1.1, cheek: false });
paving(b, CX - 10, CX + 10, HZ1 + .2, 15.9, F + .025, { size: 2.6, hex: 0x9a958a });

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
// Leave out roof pieces that lie wholly inside the hall or under another roof.
function roofOutside(opts, inside = p => Math.abs(p[0] - CX) < HX - .05 && p[2] > HZ0 && p[2] < HZ1 - .05 && p[1] < HT + 1) {
  const { pushQuad, pushTri } = b;
  b.pushQuad = (k, ...a) => a.slice(0, 4).every(inside) || pushQuad(k, ...a);
  b.pushTri = (k, ...a) => a.slice(0, 3).every(inside) || pushTri(k, ...a);
  // The kit starts the hip skirt at the gable's rake: bring it down to the foot
  // of the gable, so that the boarded triangle shows.
  const real = b.pushQuad, { cx = 0, cz = 0, gx, zg, turn } = opts; let low = null, high = null;
  b.pushQuad = (k, ...a) => {
    if (high) { const q = a.slice(0, 4), l = q.map(p => turn ? [Math.abs(p[2] - cz), p[0] - cx] : [Math.abs(p[0] - cx), p[2] - cz]);
      if (l.some(v => v[0] > gx + .3) && l.some(v => Math.abs(v[0] - gx) < .02 && Math.abs(v[1]) < zg - .02) && l.every(v => v[0] > gx - .02)) q.forEach((p, i) => { if (Math.abs(l[i][0] - gx) < .02) { const z = Math.abs(l[i][1]); if (z < zg) a[i] = [p[0], p[1] - high(gx - .001, z) + low, p[2]]; } }); }
    return real(k, ...a);
  };
  { const keep = b.pushQuad, t = b.pushTri; b.pushQuad = b.pushTri = () => {}; high = tiledRoof(b, opts).high; low = high(gx + .001, 0); Object.assign(b, { pushQuad: keep, pushTri: t }); }
  const roof = tiledRoof(b, opts);
  Object.assign(b, { pushQuad, pushTri });
  return roof;
}

// Papered lattice window: flat bars over a lit pane.
function lattice(f, u0, u1, y0, y1) {
  panel(b, f, u0, u1, y0, y1, .05, HUE.paper, GLOW); const w = u1 - u0;
  for (const [k, t] of [[0, .1], [1, .04], [2, .04], [3, .14], [4, .04], [5, .04], [6, .1]]) panel(b, f, u0 + w * k / 6 - t / 2, u0 + w * k / 6 + t / 2, y0, y1, .08, k % 3 ? dark : wood);
  for (const [k, t] of [[0, .1], [1, .04], [2, .04], [3, .04], [4, .1]]) { const y = y0 + (y1 - y0) * k / 4; panel(b, f, u0, u1, y - t / 2, y + t / 2, .09, k % 4 ? dark : wood); }
}
// A wall of concrete columns, dado, glazing and a band of lattice windows.
function facade(f, u0, u1, bays, top, { door = [], upper = true, pale = false } = {}) {
  const w = (u1 - u0) / bays, mid = upper ? F + 3.85 : top - .75;
  panel(b, f, u0, u1, F, top, 0, wall);
  for (let i = 0; i < bays; i++) {
    const a = u0 + i * w + .42, c = u0 + (i + 1) * w - .42, open = door.includes(i);
    if (!open) bar(b, f, a, c, F, F + .75, 0, .14, shade(HUE.granite, i % 2 ? 1.02 : .95));
    if (open) glazing(f, a, c, F + .03, mid - .2, { cols: 4, rows: 2, glass: 0x384a50, frame: bronze, lit: .45 });
    else glazing(f, a, c, F + .75, mid - .2, { cols: pale ? 2 : 3, rows: pale ? 1 : 2, glass: 0x384a50, frame: bronze, lit: pale ? .2 : .45 });
    if (open) for (const k of [1, 3]) bar(b, f, a + (c - a) * k / 4 - .5, a + (c - a) * k / 4 + .5, F + 1.05, F + 1.11, .12, .17, HUE.steel);
    if (upper) {
      bar(b, f, a - .42, c + .42, mid - .05, mid + .33, .02, .2, wood);
      if (pale || open) panel(b, f, a + .1, c - .1, mid + .75, top - 1.35, .05, 0x4d5a5c);
      else lattice(f, a + .1, c - .1, mid + .75, top - 1.35);
    }
  }
  for (let i = 0; i <= bays; i++) {
    const p = f(u0 + i * w, 0, .06);
    if (pale) addBox(b, p[0] - .32, p[0] + .32, F, top, p[2] - .32, p[2] + .32, wood, 0, { top: false });
    else column(b, p[0], p[2], F, top, .34, { hex: wood, footH: .3, sides: 5 });
  }
  const c = (u0 + u1) / 2, h = (u1 - u0) / 2, g = (u, y, d) => f(c + u, y, d);
  paintedBeam(b, g, h, top - .85, .5, { bays, d: .3, hex: trim, motif: pale ? [] : [HUE.redDark, 0xa9874f] });
  bar(b, g, -h - .3, h + .3, top - .3, top + .12, -.1, .42, wood);
  // Short bracket arms carry the eaves purlin.
  if (!pale) for (let i = 0; i <= bays; i++) {
    const u = -h + 2 * i * h / bays; if (Math.abs(f(c + u, 0, 0)[0] - CX) < 5) continue;
    bar(b, g, u - .14, u + .14, top - .2, top + .3, .3, 1.15, i % 2 ? trim : wood);
    bar(b, g, u - .1, u + .1, top - .62, top - .2, .3, .78, wood);
  }
}
// Plain rear wall towards the new building: windows between flat piers.
function rear(f, u0, u1, bays, top) {
  const w = (u1 - u0) / bays; panel(b, f, u0, u1, F, top, 0, wall);
  for (let i = 0; i < bays; i++) for (let y = F + 1; y < top - 2; y += 3.8) panel(b, f, u0 + i * w + .6, u0 + (i + 1) * w - .6, y, y + 1.9, .03, jitter(b, 0x384a50, .2));
  for (let i = 0; i <= bays; i++) panel(b, f, u0 + i * w - .3, u0 + i * w + .3, F, top, .05, wood);
  bar(b, f, u0, u1, top - .5, top + .12, 0, .35, trim);
}
const front = wallFrame('front', HZ1), back = wallFrame('back', -HZ0);
facade(front, CX - HX, CX + HX, 9, HT, { door: [3, 4, 5] });
rear(back, -CX - HX, -CX + HX, 9, HT);
for (const s of BOTH) {
  // The hall's side walls show above and in front of the wings.
  const f = wallFrame(s > 0 ? 'right' : 'left', HX, CX, (HZ0 + HZ1) / 2), h = (HZ1 - HZ0) / 2;
  panel(b, f, -h, h, F, HT, 0, wall);
  const a = s > 0 ? -h : h - 6;
  facade(f, a, a + 6, 1, HT, {});
  bar(b, f, -h, h, HT - .85, HT + .12, 0, .3, wood);
  // Wing walls.
  const x0 = s > 0 ? CX + HX : CX - WX, x1 = s > 0 ? CX + WX : CX - HX;
  facade(wallFrame('front', WZ1), x0 + .3, x1 - .3, 4, WT, { upper: false, pale: true });
  rear(wallFrame('back', -HZ0), -x1 + .3, -x0 - .3, 4, WT);
  facade(wallFrame(s > 0 ? 'right' : 'left', WX, CX, (HZ0 + WZ1) / 2), -7.62, 7.62, 2, WT, { upper: false, pale: true });
  roofOutside({ cx: CX + s * (WX + 2.1 - 14.2), cz: (HZ0 + WZ1) / 2, X: 14.2, Z: 9.75, eave: 7.35, ridge: 11.75, gx: 9.2, zg: 4.5, lift: .55, pitch: 2.7, seg: 2, rollR: .16, ridgeH: .6, ridgeW: .45, gable: 0xb9ab93, ends: false });
}
const eaves = { rafters: { step: 3.4, r: .15, hex: wood, inset: 2.6, tip: 0xb7a27e, flying: false }, gable: 0xb9ab93, eave: 11.45, seg: 2, rollR: .16 };
const hall = { ...eaves, cx: CX, cz: (HZ0 + HZ1) / 2, X: 23.4, Z: 13.6, ridge: 18.8, gx: 16.4, zg: 6.2, lift: .85, sag: .32, pitch: 2.95, ridgeH: .85, ridgeW: .6 };
const cross = { ...eaves, cx: CX, cz: 1.75, X: 15.1, Z: 10.2, turn: true, ridge: 18.55, gx: 10.6, zg: 5.2, lift: .75, sag: .3, pitch: 2.95, ridgeH: .75, ridgeW: .6 };
// Heights of both roofs, read once without drawing.
const { pushQuad, pushTri } = b; b.pushQuad = b.pushTri = () => {};
const hallTop = tiledRoof(b, hall).high, crossTop = tiledRoof(b, cross).high; Object.assign(b, { pushQuad, pushTri });
roofOutside(hall, ([x, y, z]) => Math.abs(x - cross.cx) < cross.Z && Math.abs(z - cross.cz) < cross.X && y < crossTop(cross.cz - z, x - cross.cx) - .25);
roofOutside(cross, ([x, y, z]) => Math.abs(x - hall.cx) < hall.X && Math.abs(z - hall.cz) < hall.Z && y < hallTop(x - hall.cx, z - hall.cz) - .25);

// Portico: tall columns under the gabled cross roof, open on three sides.
const P1 = 14.5, PT = HT;
for (let i = 0; i <= 4; i++) column(b, CX + (i - 2) * 4.24, P1 - .35, F, PT, .46, { hex: wood, footH: .5, sides: 8 });
for (const s of BOTH) {
  const f = wallFrame(s > 0 ? 'right' : 'left', 8.48, CX, 11.5);
  paintedBeam(b, f, 2.65, PT - .85, .55, { bays: 1, d: .24, hex: trim });
  bar(b, f, -2.9, 2.9, PT - .28, PT + .75, -.2, .34, wood);
}
const pf = wallFrame('front', P1 - .35, CX);
paintedBeam(b, pf, 8.7, PT - .85, .55, { bays: 4, d: .24, hex: trim, motif: [HUE.redDark, 0xa9874f] });
bar(b, pf, -8.9, 8.9, PT - .28, PT + .75, -.2, .34, wood);
for (let i = 0; i <= 8; i++) bar(b, pf, i * 2.12 - 8.62, i * 2.12 - 8.34, PT + .1, PT + .7, .3, 1.35, i % 2 ? trim : wood);
addBox(b, CX - 9, CX + 9, PT + .15, PT + .22, 8.6, P1, 0x9a8a72, 0, { bottom: true });
for (let i = 0; i < 4; i++) for (const z of [10.3, 12.6]) addBox(b, CX + (i - 1.5) * 4.24 - .5, CX + (i - 1.5) * 4.24 + .5, PT + .06, PT + .13, z - .5, z + .5, 0xffe7b8, GLOW, { bottom: true, top: false });
// Name board hung between the middle columns.
bar(b, pf, -3.5, 3.5, PT - 2.75, PT - .95, .1, .42, dark); panel(b, pf, -3.35, 3.35, PT - 2.6, PT - 1.1, .43, 0x2f4a42);
signText(b, pf, '전주역', 0, PT - 2.42, 1.15, { d: .46, hex: 0xe9dfc4, bucket: GLOW, w: .15, gap: .5 });

// Northern annex: a separate single-hall building under its own tiled roof.
{ const cx = -64.55, cz = -5.45, X = 9.6, Z = 5.6, top = 6.2;
  addBox(b, cx - X - .9, cx + X + .9, 0, F - .1, cz - Z - .9, cz + Z + .9, shade(HUE.granite, .95));
  for (const [side, dist, h, n] of [['front', Z, X, 4], ['right', X, Z, 2], ['left', X, Z, 2]]) facade(wallFrame(side, dist, cx, cz), -h, h, n, top, { upper: false, pale: true });
  rear(wallFrame('back', Z, cx, cz), -X, X, 4, top);
  roofOutside({ cx, cz, X: 11.7, Z: 7.7, eave: 6.85, ridge: 11.3, gx: 8.1, zg: 3.7, lift: .55, pitch: 2.7, seg: 2, rollR: .16, ridgeH: .6, ridgeW: .45, gable: 0xb9ab93, ends: false }, () => false); }

// Extension: right section finished, with a glazed front and bronze fins.
const E0 = -15.2, E1 = -26.4, ET = 14.6, EM = -3;
const right = CX + WX - .4;
addBox(b, EM, right, 0, G + .2, E1, E0, 0x8f8b82);
addBox(b, EM, right - .05, ET - .05, ET, E1 + .05, E0 - .05, 0x8b8a84);
for (const [side, dist, cx, cz, h, cols] of [['front', -E0, (EM + right) / 2, 2 * E0, (right - EM) / 2, 10], ['back', -E1, (EM + right) / 2, 0, (right - EM) / 2, 10], ['right', right, 0, (E0 + E1) / 2, (E0 - E1) / 2, 4]]) {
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
for (let i = 0; i < 7; i++) for (const z of [E1 + .9, E0 - .8]) addBox(b, L0 + .3 + i * 6, L0 + .95 + i * 6, G, G + 12, z - .32, z + .32, 0x98948b);
for (let i = 0; i < 7; i++) for (const k of [0, 1, 2]) if ((i + k * 3) % 4 < 3) for (const z of [E1 + 1]) addBox(b, L0 + 1 + i * 6, Math.min(EM - .2, L0 + 6 + i * 6), G + k * 4.1 + .2, G + k * 4.1 + (k === 2 ? 1.2 : 3.7), z - .1, z + .1, k === 2 ? 0x7f8f80 : 0x8b8274);
for (const z of [E1 + .15]) for (let i = 0; i <= 7; i++) addStrut(b, [L0 + i * 5.4, G, z], [L0 + i * 5.4, G + 13.2, z], .04, 0x9a9488);
for (let k = 2; k < 7; k += 2) addStrut(b, [L0, G + k * 2.1, E1 + .15], [L0 + 37.8, G + k * 2.1, E1 + .15], .04, 0x9a9488);
const hoard = (x0, z0, x1, z1) => {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 6)), ax = Math.abs(x1 - x0) > .1;
  for (let i = 0; i < n; i++) {
    const p = [x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n], q = [x0 + (x1 - x0) * (i + 1) / n, z0 + (z1 - z0) * (i + 1) / n], e = .05;
    addBox(b, Math.min(p[0], q[0]) - (ax ? -.02 : e), Math.max(p[0], q[0]) + (ax ? -.02 : e), G - .3, G + 3, Math.min(p[1], q[1]) - (ax ? e : -.02), Math.max(p[1], q[1]) + (ax ? e : -.02), jitter(b, i % 5 === 2 ? 0x7f9a92 : 0xb9b7ae, .05));
  }
};
hoard(L0 - .9, -27.6, L0 - .9, HZ0 - .9); hoard(L0 - .9, -27.6, EM + .4, -27.6); hoard(L0 - .9, HZ0 - .9, EM + 2, HZ0 - .9);

// Forecourt: planting beds, rails and lamps beside the porch.
for (const s of BOTH) {
  const x = CX + s * 16.2;
  addBox(b, x - 3.6, x + 3.6, 1, G + .45, 11.2, 13.8, 0x8f897e);
  addBox(b, x - 3.4, x + 3.4, G + .4, G + .5, 11.4, 13.6, 0x55613c);
  for (let i = 0; i < 2; i++) addBlob(b, { x: x - 1.7 + i * 3.4, y: G + .75, z: 12.4 + (i % 2) * .3, rx: 1.55, ry: .55, rz: .75, midHex: i % 2 ? 0x4c5a3c : 0x5e5a3e, jit: .3, seed: 5 + s + i * 4 });
  for (const u of [23.5, 33]) {
    const lx = CX + s * u;
    addStrut(b, [lx, G - .1, 6.4], [lx, G + 4.6, 6.4], .07, 0x4a4d4f);
    addBox(b, lx - .2, lx + .2, G + 4.6, G + 5.1, 6.2, 6.6, 0xf3deb0, GLOW);
    addBox(b, lx - .28, lx + .28, G + 5.1, G + 5.2, 6.12, 6.68, 0x3f4244);
  }
}
for (let i = 0; i < 5; i++) addBox(b, CX - 9.1 + i * 4.55 - .11, CX - 9.1 + i * 4.55 + .11, 1.3, G + .85, 17.7, 17.92, 0x7d7a72);
await finishModel(b, id, { quantum: .004, fine: 1, skirt: { boxes: [[-44.3, 38.3, -13.2, 4], [-75, -54.1, -11.9, 1]], depth: 3, hex: 0x8f887c } });
