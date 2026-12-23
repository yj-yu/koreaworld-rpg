// Gwangju Songjeong station (KTX and SRT). The glazed concourse hall faces the
// square under a long curved metal roof that sails out over the entrances; the
// tracks run behind it. Site and direction follow the mapped outline; the
// facade, bays, roof curve, doors and all dimensions are estimated.
import { BOTH, GLOW, addBox, addQuad, addStrut, addPolyFrustum, bar, curtainWall, finishModel, jitter, panel, paving, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(2015, [.66, .6, .46]), id = 'gwangju-songjeong-station-ktx';
const G = .8, F = 1.1, X = 39, ZB = -12.6, ZF = 12;       // ground, hall floor, half length, back and front glass
const metal = 0xb9bfc2, steel = 0x858d91, stone = 0x9c978d, dark = 0x4a5054, pale = 0xc7c8c3;
const front = (u, y, d = 0) => [u, y, ZF + d], back = (u, y, d = 0) => [-u, y, ZB - d];
const right = (u, y, d = 0) => [X + d, y, (ZF + ZB) / 2 - u], left = (u, y, d = 0) => [-X - d, y, (ZF + ZB) / 2 + u];
const HZ = (ZF - ZB) / 2, mix = (a, c, t) => a + (c - a) * t;

// Roof skin: high over the square, lower to the tracks, bowed along its length.
const RX = 43, R0 = -14.4, R1 = 23;
const roofY = (x, z) => {
  const c = Math.cos(x / RX * Math.PI / 2), t = (z - R0) / (R1 - R0);
  return 15.6 + 1.4 * c + (3.4 + 1.6 * c) * t ** 1.25;
};
const under = (x, z) => roofY(x, z) - mix(1.15, .5, Math.max(0, (z - ZF) / (R1 - ZF)));

// Plinth, floor and steps.
addBox(b, -X - .6, X + .6, 0, F - .12, ZB - .4, ZF + .5, shade(stone, .8));
addBox(b, -X - .7, X + .7, F - .12, F, ZB - .5, ZF + .6, stone);
paving(b, -36, 36, ZF + .6, 22.6, G + .03, { size: 1.5, hex: 0x98948b });
for (let i = 0; i < 48; i++) addQuad(b, [-36 + i * 1.5, G + .04, 20.6], [-34.55 + i * 1.5, G + .04, 20.6], [-34.55 + i * 1.5, G + .04, 20.3], [-36 + i * 1.5, G + .04, 20.3], 0xb0943f);
steps(b, { u: 0, w: 72, edge: ZF + .6, y0: G, y1: F, n: 1, base: 0, cheek: false, hex: stone });

// Front glass: ground floor, concourse storey and the tall glazed band above.
const BAYS = 13, bw = 2 * X / BAYS, xs = Array.from({ length: BAYS + 1 }, (_, i) => -X + i * bw);
for (let i = 0; i < BAYS; i++) {
  const u0 = xs[i] + .2, u1 = xs[i + 1] - .2, end = i === 0 || i === BAYS - 1;
  if (end) {
    panel(b, front, u0, u1, F, 13, -.1, shade(pale, .6));
    for (let j = 0; j < 10; j++) for (let k = 0; k < 3; k++) panel(b, front, u0 + k * (u1 - u0) / 3 + .02, u0 + (k + 1) * (u1 - u0) / 3 - .02, F + j * 1.19 + .02, F + (j + 1) * 1.19 - .02, -.06, jitter(b, pale, .06));
    for (let j = 0; j < 3; j++) panel(b, front, u0 + 1.9, u1 - 1.9, F + 3.4 + j * 2.4, F + 5 + j * 2.4, -.04, j === 1 ? 0x8a9da3 : 0x43545c, j === 1 ? GLOW : 0);
    curtainWall(b, front, u0, u1, 13, 14.9, { cols: 4, rows: 1, glass: 0x5b747f, frame: steel, lit: .3, d: -.1 });
    continue;
  }
  curtainWall(b, front, u0, u1, F + 4.9, 14.9, { cols: 4, rows: 5, glass: 0x5b747f, frame: steel, lit: .34, d: -.1, bar: .055, depth: .11 });
  if (i % 3 !== 1) curtainWall(b, front, u0, u1, F, F + 4.1, { cols: 4, rows: 2, glass: 0x566d77, frame: steel, lit: .4, d: -.1, bar: .055, depth: .11 });
}
// Upper glass up to the roof, one facet per bay.
for (const [f, sx, z] of [[front, 1, ZF - .1], [back, -1, ZB + .1]]) for (let i = 0; i < BAYS; i++) for (let k = 0; k < 4; k++) {
  const a = xs[i] + k * bw / 4, c = a + bw / 4, y = f === front ? 14.9 : 13.4;
  const q = [[a, y, z], [c, y, z], [c, under(c, z), z], [a, under(a, z), z]];
  addQuad(b, ...(sx > 0 ? q : q.reverse()), jitter(b, 0x4d646e, .1));
  addStrut(b, [a, y, z + sx * .06], [a, under(a, z), z + sx * .06], .035, steel);
}
bar(b, front, -X, X, 14.8, 15.05, -.1, .35, metal);
// Floor edge with a lit ribbon and the slab line of the concourse.
bar(b, front, -X, X, F + 4.1, F + 4.9, -.1, .3, pale);
panel(b, front, -X + bw, X - bw, F + 4.62, F + 4.7, .31, 0xf2e2bd, GLOW);
bar(b, front, -X + bw, X - bw, 10, 10.35, -.1, .16, pale);

// Slender steel columns stand forward of the glass and fork to carry the roof.
for (let i = 1; i < BAYS; i++) {
  const x = xs[i], z = ZF + 1.6;
  addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: G + .5, r0: .5, r1: .5, sides: 10, hex: stone });
  addPolyFrustum(b, { cx: x, cz: z, y0: G + .5, y1: 12.6, r0: .3, r1: .24, sides: 10, hex: metal, capTop: false });
  for (const s of BOTH) {
    addStrut(b, [x, 12.5, z], [x + s * 1.9, under(x + s * 1.9, z + 6), z + 6], .13, metal);
    addStrut(b, [x, 12.5, z], [x + s * 1.3, under(x + s * 1.3, z - 1.4), z - 1.4], .11, metal);
  }
  bar(b, front, x - .1, x + .1, F, 14.9, -.1, .22, metal);
}
for (const s of BOTH) bar(b, front, s * X - .3, s * X + .3, F, 15, -.3, .3, pale);

// Entrances: sliding doors, a slim canopy and lit soffit.
for (const i of [1, 4, 7, 10]) {
  const c = (xs[i] + xs[i + 1]) / 2, w = bw / 2 - .2;
  addBox(b, c - w + .25, c + w - .25, F + 3.5, F + 3.78, ZF, ZF + 3.6, metal, 0, { bottom: true });
  addQuad(b, [c - w + .5, F + 3.49, ZF + .3], [c + w - .5, F + 3.49, ZF + .3], [c + w - .5, F + 3.49, ZF + 3.3], [c - w + .5, F + 3.49, ZF + 3.3], 0xefe3c6, GLOW);
  for (const s of BOTH) addStrut(b, [c + s * (w - .5), F + 3.7, ZF + 3.4], [c + s * (w - .5), F + 7.4, ZF + .1], .03, steel);
  panel(b, front, c - w, c + w, F + 2.6, F + 4.1, -.08, 0x9fb0b2);
  for (let k = 0; k < 4; k++) {
    const u0 = c - w + k * w / 2, u1 = u0 + w / 2;
    panel(b, front, u0 + .05, u1 - .05, F + .05, F + 2.55, -.08, k === 1 || k === 2 ? 0xb8b195 : 0x586d74, k === 1 || k === 2 ? GLOW : 0);
    bar(b, front, u0 - .04, u0 + .04, F, F + 2.6, -.1, .02, dark);
    panel(b, front, u0 + .3, u1 - .3, F + 1.2, F + 1.27, -.07, pale);
  }
  bar(b, front, c - w, c + w, F + 2.55, F + 2.75, -.1, .14, dark);
}

// Side walls: metal cladding in long courses, a glazed corner next to the square.
for (const [f, s] of [[right, 1], [left, -1]]) {
  const x = s * X;
  for (let j = 0; j < 12; j++) for (let k = 0; k < 7; k++) {
    const u0 = -HZ + k * 2 * HZ / 7 + .015, u1 = u0 + 2 * HZ / 7 - .03, corner = s > 0 ? k < 2 : k > 4;
    if (corner) continue;
    panel(b, f, u0, u1, F + j * 1.15 + .015, F + (j + 1) * 1.15 - .015, .02, jitter(b, j < 3 ? stone : metal, .06));
    if ((j === 5 || j === 8) && k % 2 === 0) panel(b, f, u0 + .5, u1 - .5, F + j * 1.15 + .1, F + (j + 1) * 1.15 - .1, .04, 0x40515a);
  }
  panel(b, f, -HZ, HZ, F, F + 13.8, 0, shade(metal, .5));
  const u0 = s > 0 ? -HZ : HZ * 3 / 7, u1 = s > 0 ? -HZ * 3 / 7 : HZ;
  curtainWall(b, f, u0, u1, F, F + 13.8, { cols: 5, rows: 8, glass: 0x5b747f, frame: steel, lit: .3, d: .03 });
  for (let k = 0; k < 6; k++) {
    const z0 = mix(ZB, ZF, k / 6), z1 = mix(ZB, ZF, (k + 1) / 6), q = [[x, F + 13.8, z1], [x, F + 13.8, z0], [x, under(x, z0), z0], [x, under(x, z1), z1]];
    addQuad(b, ...(s > 0 ? q : q.reverse()), jitter(b, metal, .05));
  }
}

// Track side: ribbon windows over service doors, and the stub of the concourse
// that leads over the platforms.
panel(b, back, -X, X, F, 13.4, 0, shade(metal, .5));
for (let i = 0; i < 26; i++) for (let j = 0; j < 7; j++) {
  const u = -X + i * 3, glass = j === 2 || j === 5, y = F + j * 1.757;
  panel(b, back, u + .02, u + 2.98, y + .02, y + 1.737, .02, glass ? jitter(b, 0x455a64, .2) : jitter(b, j ? metal : stone, .05), glass && b.rng() < .3 ? GLOW : 0);
  if (glass) bar(b, back, u - .04, u + .04, y, y + 1.757, .02, .09, steel);
}
for (const u of [-30, -15, 6, 27]) { bar(b, back, u - 1.3, u + 1.3, F, F + 2.7, .02, .1, dark); panel(b, back, u - 1.15, u + 1.15, F + .05, F + 2.55, .11, 0x6f787b); }

// Roof: standing seams above, ribs and lit coffers below the sailing edge.
const NX = 32, NZ = 9;
const px = i => -RX + 2 * RX * i / NX, pz = j => mix(R0, R1, j / NZ);
for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
  const [x0, x1, z0, z1] = [px(i), px(i + 1), pz(j), pz(j + 1)];
  addQuad(b, [x0, roofY(x0, z1), z1], [x1, roofY(x1, z1), z1], [x1, roofY(x1, z0), z0], [x0, roofY(x0, z0), z0], jitter(b, metal, .035));
  addQuad(b, [x0, under(x0, z0), z0], [x1, under(x1, z0), z0], [x1, under(x1, z1), z1], [x0, under(x0, z1), z1], shade(pale, z1 > ZF ? .92 : .6));
}
for (let i = 0; i <= NX; i++) for (let j = 0; j < 3; j++) {
  const z0 = mix(R0, R1, j / 3), z1 = mix(R0, R1, (j + 1) / 3), x = px(i) * .998;
  addStrut(b, [x, roofY(x, z0) - .02, z0], [x, roofY(x, z1) - .02, z1], .06, shade(metal, .85));
}
for (let i = 0; i < NX; i++) {
  const x0 = px(i), x1 = px(i + 1);
  addQuad(b, [x0, under(x0, R1), R1], [x1, under(x1, R1), R1], [x1, roofY(x1, R1), R1], [x0, roofY(x0, R1), R1], pale);
  addQuad(b, [x1, under(x1, R0), R0], [x0, under(x0, R0), R0], [x0, roofY(x0, R0), R0], [x1, roofY(x1, R0), R0], pale);
  if (i > 1 && i < NX - 2) {
    addStrut(b, [x0, under(x0, ZF + .2) - .08, ZF + .2], [x0, under(x0, R1 - .3) - .08, R1 - .3], .09, metal);
    if (i % 2) for (const [z, l] of [[ZF + 4, 1.4], [ZF + 7.6, 1.4]]) {
      const c = (x0 + x1) / 2, y = z => under(c, z) - .02;
      addQuad(b, [c - .16, y(z), z], [c + .16, y(z), z], [c + .16, y(z + l), z + l], [c - .16, y(z + l), z + l], 0xf4ead0, GLOW);
    }
  }
}
for (const s of BOTH) for (let j = 0; j < NZ; j++) {
  const x = s * RX, z0 = pz(j), z1 = pz(j + 1), q = [[x, under(x, z1), z1], [x, under(x, z0), z0], [x, roofY(x, z0), z0], [x, roofY(x, z1), z1]];
  addQuad(b, ...(s > 0 ? q : q.reverse()), pale);
}

// Rooflights in two rows and small plant boxes towards the tracks.
for (let i = 2; i < NX - 2; i += 2) for (const z of [-6, 3]) {
  const x = px(i) + .55, y = z => roofY(x + .8, z) + .12, q = [[x, y(z + 3), z + 3], [x + 1.6, y(z + 3), z + 3], [x + 1.6, y(z), z], [x, y(z), z]];
  addBox(b, x - .1, x + 1.7, roofY(RX, z) - .4, y(z) - .02, z - .1, z + 3.1, steel, 0, { top: false });
  addQuad(b, ...q, 0x63797f, i % 4 ? 0 : GLOW);
}

// Blank name band and the station clock.
bar(b, front, -11, 11, 11.1, 12.9, .1, .3, dark);
panel(b, front, -10.7, 10.7, 11.3, 12.7, .31, 0x8fa0a4, GLOW);
for (let k = -4; k <= 4; k++) panel(b, front, k * 2.4 - .02, k * 2.4 + .02, 11.3, 12.7, .32, steel);
{
  const ring = (r, d, hex, bucket) => { for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, c = (i + 1) / 20 * Math.PI * 2; addQuad(b, front(14, 12, d), front(14 + r * Math.cos(a), 12 + r * Math.sin(a), d), front(14 + r * Math.cos(c), 12 + r * Math.sin(c), d), front(14, 12, d), hex, bucket); } };
  ring(1.15, .3, dark, 0); ring(1, .32, 0xe4e0d2, GLOW);
  addStrut(b, front(14, 12, .34), front(14.35, 12.5, .34), .035, dark); addStrut(b, front(14, 12, .34), front(13.7, 12.75, .34), .025, dark);
}

// Square: bollards, benches under the roof edge, planters and bicycle rails.
for (let i = 0; i < 25; i++) if (i % 6 !== 3) { const x = -36 + i * 3; addPolyFrustum(b, { cx: x, cz: 22.1, y0: G, y1: G + .85, r0: .11, r1: .1, sides: 8, hex: steel }); }
for (const x of [-30, -18.2, 0, 18.2, 30]) {
  addBox(b, x - 2.2, x + 2.2, G, G + .42, 18, 18.7, stone); addBox(b, x - 2.1, x + 2.1, G + .42, G + .5, 18.05, 18.65, 0x86684a);
}
await finishModel(b, id, { quantum: .002 });
