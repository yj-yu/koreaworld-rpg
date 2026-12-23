// Jeonju Nambu Market: one mouth of the covered market lane. Old two-storey
// shop blocks stand on both sides, a barrel roof covers the lane, night-market
// carts line its middle, and painted stairs climb to the youth mall, which
// opened in 2011 on the empty upper floor. Lane width follows the gap between
// market blocks in OpenStreetMap; facades and heights are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, panel, paving, shade, startModel, stoneBase, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2011), id = 'jeonju-nambu-market';
const G = 1, A = 3, OUT = 8.8, ZF = 10, ZB = -10.2, F2 = G + 3.5, TOP = G + 6.7;
const steel = 0x6f7a7d, brick = 0x7f5c4c, cream = 0xc9bfa9, dark = 0x3a3733, wood = 0x7d5b41;
const bright = [0x96503f, 0xad8445, 0x54766c, 0x566a80, 0x7d5a6c, 0x71805a];

// Lane floor and the block bases.
addBox(b, -OUT, OUT, 0, G - .06, ZB, ZF, 0x7d7a73, 0, { top: false });
paving(b, -A, A, ZB, ZF, G + .03, { size: 1, hex: 0x8c8880 });
for (const s of BOTH) addBox(b, s * 2.36 - .13, s * 2.36 + .13, G + .02, G + .045, ZB, ZF, 0x4b4c4b);

// Aisle frame: side -1 is the left block seen from the lane mouth.
const lane = s => (u, y, d = 0) => s < 0 ? [-A + d, y, -u] : [A - d, y, u];
const outer = s => s < 0 ? wallFrame('left', OUT) : wallFrame('right', OUT);

function brickWall(f, u0, u1, y0, y1, d, hex) {
  panel(b, f, u0, u1, y0, y1, d, hex);
  const rows = Math.round((y1 - y0) / .42);
  for (let j = 0; j < rows; j++) for (let i = 0; i < 3; i++) {
    const w = (u1 - u0) / 3, a = u0 + i * w + b.rng() * w * .4;
    panel(b, f, a, Math.min(u1, a + w * (.2 + b.rng() * .4)), y0 + (j + .2) * (y1 - y0) / rows, y0 + (j + .72) * (y1 - y0) / rows, d + .006, jitter(b, hex, .14));
  }
}
function windowSet(f, u, y, w, h, lit, frame = 0x6c665d) {
  bar(b, f, u - w / 2 - .07, u + w / 2 + .07, y - .1, y, 0, .14, 0x9c968a);
  panel(b, f, u - w / 2, u + w / 2, y, y + h, .02, lit ? 0xdcc592 : 0x3c4b4e, lit ? GLOW : 0);
  for (const k of [-1, 0, 1]) panel(b, f, u + k * (w / 2) - .035, u + k * (w / 2) + .035, y, y + h, .045, frame);
  for (const k of [0, .62, 1]) panel(b, f, u - w / 2 - .03, u + w / 2 + .03, y + h * k - .03, y + h * k + .03, .05, frame);
}
function awning(f, u0, u1, y, reach, c0, c1, d = 0) {
  const n = Math.max(4, Math.round((u1 - u0) / .42)), w = (u1 - u0) / n;
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w, c = a + w, hex = i % 2 ? c0 : c1;
    addQuad(b, f(a, y - .5, d + reach), f(c, y - .5, d + reach), f(c, y, d), f(a, y, d), hex);
    addQuad(b, f(c, y - .52, d + reach), f(a, y - .52, d + reach), f(a, y - .02, d), f(c, y - .02, d), shade(hex, .55));
    panel(b, f, a, c, y - .7, y - .5, d + reach, shade(hex, .9));
  }
}
// Produce: sloped trays heaped with small mounds.
function produce(f, u0, u1, y, d0, d1, seed) {
  bar(b, f, u0, u1, G, y - .12, d0, d1 - .1, 0x6e5a47);
  const n = Math.max(2, Math.round((u1 - u0) / .62)), w = (u1 - u0) / n;
  const hues = [0x964632, 0xb0763a, 0x647a45, 0xa89252, 0x74505a, 0xa39b80, 0x536946];
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) {
    const a = u0 + i * w + .03, c = a + w - .06, p = d0 + (d1 - d0) * k / 2, q = d0 + (d1 - d0) * (k + 1) / 2, h = y + .16 * (1 - k), hex = hues[(i * 3 + k * 2 + seed) % hues.length];
    bar(b, f, a, c, h - .12, h, p, q - .03, k ? 0x8d7452 : 0x4e6a78);
    const m = f((a + c) / 2, 0, (p + q) / 2);
    addPolyFrustum(b, { cx: m[0], cz: m[2], y0: h - .01, y1: h + .15, r0: Math.min(w, (d1 - d0) / 2) * .46, r1: Math.min(w, (d1 - d0) / 2) * .2, sides: 6, hex: jitter(b, hex, .1) });
  }
}
// Goods on racks at the back of an open shop.
function shop(f, u0, u1, seed, { closed = false } = {}) {
  const y1 = G + 2.62, w = u1 - u0;
  if (closed) {
    panel(b, f, u0, u1, G, y1, -.12, 0x7c827f);
    for (let j = 0; j < 12; j++) panel(b, f, u0, u1, G + j * .218 + .02, G + j * .218 + .07, -.105, 0x656b69);
  } else {
    panel(b, f, u0, u1, G, y1, -1.6, 0xa99c83);
    addQuad(b, f(u0, G + .02, 0), f(u1, G + .02, 0), f(u1, G + .02, -1.6), f(u0, G + .02, -1.6), 0x77716a);
    addQuad(b, f(u0, y1, -1.6), f(u1, y1, -1.6), f(u1, y1, 0), f(u0, y1, 0), 0x8f8878);
    addQuad(b, f(u0, G, 0), f(u0, G, -1.6), f(u0, y1, -1.6), f(u0, y1, 0), 0x968c78);
    addQuad(b, f(u1, G, -1.6), f(u1, G, 0), f(u1, y1, 0), f(u1, y1, -1.6), 0x968c78);
    for (let j = 0; j < 3; j++) {
      const y = G + .75 + j * .6; bar(b, f, u0 + .08, u1 - .08, y - .05, y, -1.6, -1.15, wood);
      const n = Math.round(w / .42);
      for (let i = 0; i < n; i++) if (b.rng() < .86) { const u = u0 + .12 + i * (w - .2) / n, h = .2 + b.rng() * .24; bar(b, f, u, u + (w - .2) / n * .78, y, y + h, -1.56, -1.25, jitter(b, [...bright, cream][(i * 5 + j * 2 + seed) % 7], .2)); }
    }
    bar(b, f, u0 + w * .25, u0 + w * .75, y1 - .12, y1 - .05, -.8, -.68, 0xfff0cf, GLOW);
    produce(f, u0 + .12, u1 - .12, G + .72, -.55, .62, seed);
  }
}
function board(f, u0, u1, y0, y1, d, hex, lit = false) {   // unlettered shop board
  bar(b, f, u0, u1, y0, y1, d, d + .13, shade(hex, .7));
  panel(b, f, u0 + .06, u1 - .06, y0 + .06, y1 - .06, d + .135, hex, lit ? GLOW : 0);
  panel(b, f, u0 + .2, u0 + .5, y0 + .14, y1 - .14, d + .14, shade(hex, 1.45));
}

const bays = 5, bw = (ZF - ZB) / bays;
for (const s of BOTH) {
  const f = lane(s), at = i => s < 0 ? -ZF + i * bw : ZB + i * bw;   // both run left to right as seen
  const youth = s > 0, back = 1.7;                                   // the youth mall sits back behind a deck
  for (let i = 0; i < bays; i++) {
    const u0 = at(i), u1 = u0 + bw, seed = i * 3 + (youth ? 1 : 0), stairBay = youth && i === bays - 1;
    if (!stairBay) {
      shop(f, u0 + .22, u1 - .22, seed, { closed: (i + (youth ? 1 : 0)) % 4 === 3 });
      board(f, u0 + .3, u1 - .3, G + 2.72, G + 3.28, .02, [0x55706b, 0xb79b5e, 0x7c4a3c, 0x55657d, 0xb3a78c][seed % 5], i % 2 === 0);
      awning(f, u0 + .15, u1 - .15, G + 2.68, .95, [0x7f3f36, 0x3f6458, 0x465b75][seed % 3], 0xc4bba6);
    }
    bar(b, f, u0 - .22, u0 + .22, G, F2, -.1, .1, 0x9a948a);
    if (youth) continue;
    // Left block, upper floor: old brick with small windows.
    brickWall(f, u0, u1, F2, TOP, 0, brick);
    for (const k of [.28, .72]) windowSet(f, u0 + bw * k, F2 + .85, 1.05, 1.15, (i * 2 + (k > .5)) % 3 === 0);
    if (i % 2) { bar(b, f, u0 + bw * .5 - .36, u0 + bw * .5 + .36, F2 + .22, F2 + .8, .02, .34, 0xb9b6ab); panel(b, f, u0 + bw * .5 - .24, u0 + bw * .5 + .1, F2 + .3, F2 + .72, .35, 0x55585a); }
  }
  bar(b, f, at(bays) - .22, at(bays), G, F2, -.1, .1, 0x9a948a);
  bar(b, f, at(0), at(bays), G + 3.3, F2 + .06, -.05, .16, 0xa29c90);
  const o = outer(s), xi = s * A, xo = s * OUT;
  // Backs and rear ends of the blocks; the neighbours stand against them.
  brickWall(o, ZB, ZF, 0, TOP, 0, youth ? 0xb5aa94 : 0x84594b);
  for (let i = 0; i < 5; i++) windowSet(o, -7.6 + i * 3.8, F2 + .8, 1.2, 1.2, i % 3 === 1);
  const rear = wallFrame('back', -ZB), r = v => youth ? [-OUT, -A - v] : [A + v, OUT];
  panel(b, rear, ...r(0), 0, youth ? F2 : TOP, 0, 0x9c9180); 
  if (youth) panel(b, rear, -OUT, -A - back, F2, TOP, 0, 0xa49a88);
  for (const u of youth ? [-7.4] : [4.4, 7.2]) windowSet(rear, u, F2 + .8, 1.3, 1.2, u === 7.2);
  {
    // Rear service side: shutter, door, meter box, pipes and a floor band.
    const c = youth ? -6.6 : 5.2, e = youth ? -3.9 : 7.7;
    bar(b, rear, ...r(0), G + 3.3, F2 + .05, 0, .1, 0xa29c90);
    bar(b, rear, c - 1.35, c + 1.35, G + 2.6, G + 2.9, 0, .22, 0x7a7f7c);
    for (let j = 0; j < 12; j++) { panel(b, rear, c - 1.25, c + 1.25, G + j * .217, G + (j + 1) * .217, .03, jitter(b, 0x858b87, .05)); panel(b, rear, c - 1.25, c + 1.25, G + j * .217, G + j * .217 + .04, .04, 0x5f6563); }
    bar(b, rear, e - .5, e + .5, G, G + 2.15, 0, .06, 0x6c6a63); panel(b, rear, e - .42, e + .42, G + .05, G + 2.07, .07, 0x586c66);
    for (const k of [0, .55]) bar(b, rear, e - .95 - k, e - .55 - k, G + 1.4, G + 1.95, 0, .16, 0xb3b0a5);
    const px = youth ? -OUT + .25 : OUT - .25;
    for (const k of [0, .22]) { const q = rear(px + (youth ? k : -k), 0, .08); addStrut(b, [q[0], G, q[2]], [q[0], TOP, q[2]], .045, 0x7f8380); }
  }
  // Flat roof with a parapet, tank and vents.
  const rx = youth ? xi + back : xi;
  addBox(b, Math.min(rx, xo), Math.max(rx, xo), TOP - .06, TOP, ZB, ZF, 0x77796f);
  bar(b, o, ZB, ZF, TOP, TOP + .45, -.18, .05, 0x9f988a);
  for (const [z, side] of [[ZF, 'front'], [-ZB, 'back']]) { const g = wallFrame(side, z), a = side === 'front' ? s : -s; bar(b, g, a > 0 ? Math.abs(rx) : -OUT, a > 0 ? OUT : -Math.abs(rx), TOP - .02, TOP + .45, -.18, .05, 0x9f988a); }
  addPolyFrustum(b, { cx: s * 7, cz: -6, y0: TOP, y1: TOP + 1.35, r0: .75, r1: .7, sides: 12, hex: 0x57718a });
  for (const z of [-2, 1.4]) addBox(b, s * 7.3 - .4, s * 7.3 + .4, TOP, TOP + .7, z - .45, z + .45, 0x9ea09a);
}

// Youth mall: a deck over the lane shops with small painted shopfronts.
{
  const f = lane(1), g = (u, y, d = 0) => f(u, y, d - 1.7), n = 6, w = (ZF - 3.9 - ZB) / n;
  addBox(b, A, A + 1.75, F2 - .02, F2 + .05, ZB, ZF - 3.9, 0x8d6a4b);
  for (let i = 0; i < n; i++) {
    const u0 = ZB + i * w, hex = bright[(i * 5 + 2) % 6];
    panel(b, g, u0, u0 + w, F2, TOP, 0, shade(hex, i % 2 ? 1.15 : .95));
    const d0 = u0 + .3, lit = i % 2 === 0;
    panel(b, g, d0 - .08, d0 + .93, F2 + .05, F2 + 2.18, .03, cream);
    panel(b, g, d0, d0 + .85, F2 + .05, F2 + 2.1, .05, shade(bright[(i * 5 + 4) % 6], .85));
    panel(b, g, d0 + .14, d0 + .71, F2 + 1.05, F2 + 1.9, .06, 0xe5cf9a, GLOW);
    windowSet(g, d0 + 1.75, F2 + .85, 1, 1.1, lit, cream);
    bar(b, g, u0 + .25, u0 + w - .25, F2 + 2.3, F2 + 2.68, .02, .14, shade(bright[(i * 5 + 1) % 6], 1.2));
    for (let k = 0; k < 2; k++) { const p = g(d0 + 1.35 + k * .7, 0, .28); addBox(b, p[0] - .15, p[0] + .15, F2 + .05, F2 + .38, p[2] - .15, p[2] + .15, 0x9b5c3f); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: F2 + .36, y1: F2 + .8, r0: .22, r1: .08, sides: 5, hex: jitter(b, 0x4f6f3b, .2) }); }
  }
  bar(b, g, ZB, ZF - 3.9, TOP - .28, TOP + .1, 0, .9, 0x6f6a60);
  // Railing in mixed colours.
  const m = 34, len = ZF - 3.9 - ZB;
  for (let i = 0; i <= m; i++) { const u = ZB + i * len / m; bar(b, f, u - .035, u + .035, F2 + .05, F2 + 1.05, -.1, -.04, i % 3 ? cream : bright[i % 6]); }
  bar(b, f, ZB, ZF - 3.9, F2 + 1.02, F2 + 1.12, -.14, 0, wood);
  // Painted stair from the lane mouth: it climbs away from the lane.
  const z0 = ZF - 3.75, z1 = ZF - .35, st = 18, x0 = A - .15, run = 5.3 / st;
  for (let i = 0; i < st; i++) {
    const x = x0 + i * run, y = G + (i + 1) * 3.5 / st;
    addBox(b, x, x + run + .02, G - .2, y - .03, z0, z1, shade(0x8d877c, i % 2 ? 1 : .94));
    addQuad(b, [x - .006, y - 3.5 / st, z0 + .1], [x - .006, y - 3.5 / st, z1 - .1], [x - .006, y - .035, z1 - .1], [x - .006, y - .035, z0 + .1], bright[i % 6]);
    addBox(b, x - .03, x + run, y - .03, y + .01, z0, z1, 0xa59f93);
  }
  addQuad(b, [A, G, z0 - .02], [OUT, G, z0 - .02], [OUT, TOP, z0 - .02], [A, TOP, z0 - .02], 0xb7a88b);
  // Mural on the stair wall: plain colour fields.
  for (let i = 0; i < 11; i++) { const x = 3.5 + i * .46, y = G + .9 + i * .3, h = .7 + (i * 7 % 5) * .24; addQuad(b, [x, y, z0], [x + .4, y, z0], [x + .4, Math.min(TOP - .4, y + h), z0], [x, Math.min(TOP - .4, y + h), z0], shade(bright[(i * 5) % 6], 1.1)); }
  for (let i = 0; i <= 17; i++) addStrut(b, [x0 + .1 + i * .3, G + i * .198 + .2, z1 + .02], [x0 + .1 + i * .3, G + 1 + i * .198, z1 + .02], .018, 0x6b6f70);
  for (const z of [z0 + .08, z1 - .08]) { addStrut(b, [x0, G + 1, z], [x0 + 5.2, F2 + 1, z], .035, 0xb5a24f); for (let i = 0; i < 5; i++) addStrut(b, [x0 + i * 1.3, G + i * .86, z], [x0 + i * 1.3, G + 1 + i * .86, z], .025, 0x6b6f70); }
  addBox(b, OUT - .32, OUT, G, TOP, z0, z1, 0xb5aa94);
  addBox(b, A + .05, OUT, TOP - .3, TOP, z0, ZF, 0x8a8478, 0, { bottom: true });
  addBox(b, A + .05, A + .4, G, TOP - .3, ZF - .32, ZF, 0x9a948a);
  addBox(b, OUT - .35, OUT, G, TOP - .3, ZF - .32, ZF, 0x9a948a);
  const front = wallFrame('front', ZF);
  bar(b, front, A + .4, OUT - .35, TOP - 1.35, TOP - .3, -.2, 0, 0x55706b);
  for (let i = 0; i < 6; i++) panel(b, front, A + .62 + i * .8, A + 1.22 + i * .8, TOP - 1.12, TOP - .52, .012, shade(bright[i], 1.25), i % 2 ? 0 : GLOW);
  bar(b, front, A + .4, OUT - .35, G + .1, G + 1, -.2, -.1, 0xa08c6a);
  for (let i = 0; i < 3; i++) addBox(b, 4.6 + i * 1.5, 4.8 + i * 1.5, TOP - .36, TOP - .3, z0 + 1.5, z0 + 1.9, 0xffe6b0, GLOW, { bottom: true });
}
// Left block, street front.
{
  const f = wallFrame('front', ZF);
  brickWall(f, -OUT, -A, F2, TOP, 0, brick);
  const g = (u, y, d = 0) => f(u - (OUT + A) / 2, y, d);
  shop(g, -2.7, -.1, 4); shop(g, .15, 2.7, 8);
  for (const u of [-OUT + .1, -(OUT + A) / 2, -A - .1]) bar(b, f, u - .16, u + .16, G, F2, -.12, .08, 0x9a948a);
  panel(b, f, -OUT, -A, G + 2.62, F2, 0, 0x9a948a);
  board(f, -OUT + .25, -(OUT + A) / 2 - .12, G + 2.75, G + 3.4, .03, 0xb79b5e, true); board(f, -(OUT + A) / 2 + .12, -A - .2, G + 2.75, G + 3.4, .03, 0x7c4a3c);
  awning(g, -2.75, -.05, G + 2.7, 1.1, 0x3f6458, 0xc4bba6); awning(g, .1, 2.75, G + 2.7, 1.1, 0x7f3f36, 0xc4bba6);
  for (const u of [-7.7, -5.9, -4.1]) windowSet(f, u, F2 + .9, 1.15, 1.2, u === -5.9);
  board(f, -8.6, -8.1, F2 + .35, TOP - .1, .05, 0x55657d, true);
  addStrut(b, [-OUT + .12, G, ZF + .1], [-OUT + .12, TOP, ZF + .1], .05, 0x7f8380);
}

// Barrel roof: steel arches, translucent sheets and a raised vent.
const S0 = G + 6.05, RISE = 2.55, SEG = 9, HW = A + .35;
const arc = t => { const a = Math.PI * (1 - t); return [HW * Math.cos(a), S0 + RISE * Math.sin(a) ** .9]; };
const ribs = 8, z = i => ZB - .1 + i * (ZF + .9 - ZB) / ribs;
for (let k = 0; k < SEG; k++) {
  const [x0, y0] = arc(k / SEG), [x1, y1] = arc((k + 1) / SEG), mid = Math.abs(k - (SEG - 1) / 2) < 1;
  for (let i = 0; i < ribs; i++) {
    const hex = jitter(b, mid ? 0xb9c2bd : 0x9fb0ae, .05), a = [x0, y0, z(i)], c = [x0, y0, z(i + 1)], d = [x1, y1, z(i + 1)], e = [x1, y1, z(i)];
    addQuad(b, a, c, d, e, hex); const lo = v => [v[0], v[1] - .05, v[2]];
    addQuad(b, lo(e), lo(d), lo(c), lo(a), shade(0xc3cbc4, .97 + b.rng() * .08), k % 4 === 0 ? 0 : 0);
  }
  for (let i = 0; i <= ribs; i++) addStrut(b, [x0, y0 - .1, z(i)], [x1, y1 - .1, z(i)], .055, steel);
  if (k) addStrut(b, [x0, y0 - .04, ZB - .1], [x0, y0 - .04, ZF + .9], .03, steel);
}
for (let i = 0; i <= ribs; i++) {
  addStrut(b, [-HW, S0 + .15, z(i)], [HW, S0 + .15, z(i)], .035, steel);
  for (const s of BOTH) { addStrut(b, [s * HW * .5, S0 + .15, z(i)], [s * HW * .62, S0 + RISE * .76, z(i)], .025, steel); addStrut(b, [s * .1, S0 + .15, z(i)], [s * HW * .5, S0 + RISE * .83, z(i)], .025, steel); }
}
for (const s of BOTH) {
  addStrut(b, [s * HW, S0 - .05, ZB - .1], [s * HW, S0 - .05, ZF + .9], .09, steel);
  if (s > 0) for (let i = 0; i <= ribs; i++) addStrut(b, [HW, F2, Math.min(z(i), ZF - .2)], [HW, S0, Math.min(z(i), ZF - .2)], .06, steel);
}
addBox(b, -.75, .75, S0 + RISE + .32, S0 + RISE + .4, ZB + .6, ZF + .2, 0x8b9694, 0, { bottom: true });
for (let i = 0; i < 9; i++) for (const s of BOTH) addStrut(b, [s * .55, S0 + RISE - .12, ZB + .8 + i * 2.4], [s * .55, S0 + RISE + .34, ZB + .8 + i * 2.4], .03, steel);

// Gateway at the lane mouth: posts, arch and a lit name board.
for (const s of BOTH) {
  addBox(b, s * 3.25 - .2, s * 3.25 + .2, G - .3, S0 + .2, ZF + .35, ZF + .75, 0x5c4a3d);
  addBox(b, s * 3.25 - .3, s * 3.25 + .3, G - .3, G + .55, ZF + .25, ZF + .85, HUE.granite);
}
{
  const f = wallFrame('front', ZF + .75);
  bar(b, f, -3.45, 3.45, S0 - 1, S0 + .22, -.4, .08, 0x5c4a3d);
  panel(b, f, -2.75, 2.75, S0 - .82, S0 + .04, .095, 0xcdbb91, GLOW);
  signText(b, f, '전주남부시장', 0, S0 - .69, .6, { d: .115, hex: 0x33261d });
  for (const s of BOTH) { addPolyFrustum(b, { cx: s * 3.1, cz: ZF + .95, y0: S0 - 1.65, y1: S0 - 1.1, r0: .2, r1: .2, sides: 8, hex: 0xb5533c, bucket: GLOW }); addStrut(b, [s * 3.1, S0 - 1.1, ZF + .95], [s * 3.1, S0 - .9, ZF + .95], .02, dark); }
  for (let i = 0; i < 7; i++) { const x = -2.4 + i * .8, h = RISE * Math.sqrt(1 - (x / HW) ** 2) * .9; addStrut(b, [x, S0 + .2, ZF + .55], [x, S0 + h, ZF + .55], .035, 0x5c4a3d); }
}

// Night-market carts down the middle, lamps and flags over the lane.
[6.1, 1.9, -2.3, -6.5].forEach((cz, i) => {
  const hex = [0x8a4236, 0x3f6458, 0xa07a36, 0x46597a][i], x0 = -.62, x1 = .62, y = G + .95;
  addBox(b, x0, x1, G + .25, y, cz - 1, cz + 1, 0x8b6b4d); addBox(b, x0 - .08, x1 + .08, y, y + .06, cz - 1.08, cz + 1.08, 0xb0aca2);
  for (const s of BOTH) {
    panel(b, wallFrame(s > 0 ? 'right' : 'left', .62, 0, cz), -.9, .9, G + .36, y - .1, .01, hex);
    for (const k of BOTH) { addStrut(b, [s * .58, G, cz + k * .95], [s * .58, G + 2.25, cz + k * .95], .03, 0x6b6f70); }
    addPolyFrustum(b, { cx: s * .5, cz: cz + .6, y0: G, y1: G + .3, r0: .12, r1: .12, sides: 6, hex: dark });
    awning(wallFrame(s > 0 ? 'right' : 'left', 0, 0, cz), -1.15, 1.15, G + 2.72, .95, hex, 0xc9c0ab);
  }
  addBox(b, -.05, .05, G + 2.1, G + 2.18, cz - .85, cz + .85, 0xffe9bb, GLOW, { bottom: true });
  for (let k = 0; k < 4; k++) { addBox(b, -.42, .42, y + .06, y + .15, cz - .88 + k * .45, cz - .53 + k * .45, 0x8f9496); for (const s of BOTH) addPolyFrustum(b, { cx: s * .2, cz: cz - .7 + k * .45, y0: y + .14, y1: y + .27, r0: .16, r1: .08, sides: 5, hex: jitter(b, [0xb0793b, 0x8a3d2c, 0x6f7d3e, 0xb9a270][(k + i) % 4], .15) }); }
});
for (let i = 0; i < 9; i++) {
  const lz = ZB + 1.4 + i * 2.15;
  addBox(b, -1.55, -1.43, S0 - .25, S0 - .17, lz - .6, lz + .6, 0xfff1d2, GLOW, { bottom: true });
  addBox(b, 1.43, 1.55, S0 - .25, S0 - .17, lz - .6, lz + .6, 0xfff1d2, GLOW, { bottom: true });
  if (i % 2) { addStrut(b, [-A, S0 - .4, lz], [A, S0 - .4, lz], .012, dark); for (let k = 0; k < 11; k++) { const x = -2.6 + k * .52; addQuad(b, [x - .13, S0 - .72, lz], [x + .13, S0 - .72, lz], [x + .13, S0 - .4, lz], [x - .13, S0 - .4, lz], bright[(k + i) % 6]); addQuad(b, [x + .13, S0 - .72, lz], [x - .13, S0 - .72, lz], [x - .13, S0 - .4, lz], [x + .13, S0 - .4, lz], bright[(k + i) % 6]); } }
}
await finishModel(b, id, { indoors: 9, fine: .8 });
