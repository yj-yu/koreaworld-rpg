// Former building of the Gyeonggi Provincial Office, Suwon: four wings round a planted court, outer walks on every upper floor,
// a wall of pierced blocks before the stairs, a leaning parapet and a white roof room that widens upwards.
import { GLOW, addBox, addStrut, bar, jitter, panel, shade, wallFrame } from '../../../lib/honam-kit.mjs';
import { addBlob } from '../../../lib/heritage-park-kit.mjs';
import { flat, rect } from '../../../lib/modern-kit.mjs';
import { brickwork } from './parts-brick.mjs';
import { deckRail, flaredRoom, leaningParapet, walkStorey } from './parts-verandah.mjs';
import { placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { slab, spread } from '../schools-west/parts-walls.mjs';
import { screen } from '../schools3/parts-screens.mjs';

const b = start(1967), WHITE = 0xe4e3dc, CLAY = 0x5d4035, FRAME = 0x33393b, X = 34.8, Z = 28.6, CX = 20.2, CZ = 14.4, H = 4.35, DEEP = 1.5, ROOF = 3 * H + .1;
const at = (side, d) => wallFrame(side, d), front = at('front', Z), sides = [['front', X, Z], ['right', Z, X], ['back', X, Z], ['left', Z, X]];

// Ground floor: shop-like glazing between white posts, set back under the walk of the floor above.
function ground(f, u0, u1, n, { d = -DEEP, lit = .18, blue = 0x35506e } = {}) {
  const w = (u1 - u0) / n, top = H - .4; panel(b, f, u0, u1, -5, .55, d, shade(WHITE, .7));
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w, c = a + w, on = b.rng() < lit; panel(b, f, a, c, .55, top, d, on ? 0xc8bd96 : jitter(b, i % 3 ? 0x3f5058 : blue, .1), on ? GLOW : 1);
    for (const t of [.25, .5, .75]) panel(b, f, a + w * t - .045, a + w * t + .045, .55, top, d + .03, 0x9aa0a0); panel(b, f, a, c, 2.75, 2.85, d + .035, 0x9aa0a0);
    bar(b, f, a - .22, a + .22, -3.5, top, d, -.25, shade(WHITE, .97));
  }
}
// The four outer sides. Corners are closed by white fins as deep as the walks.
for (const [side, half, d] of sides) {
  const f = at(side, d), isFront = side === 'front', e = half - .35, L = isFront ? -half + 12.2 : -e, R = isFront ? half - 9.2 : e, n = isFront ? 10 : side === 'back' ? 13 : 11;
  ground(f, L, R, n); for (const k of [1, 2]) walkStorey(b, f, L, R, k * H, H, n, { white: WHITE });
  for (const s of [-1, 1]) { const [p, q] = s < 0 ? [-half, -e] : [e, half]; panel(b, f, p, q, -5, ROOF, 0, WHITE); const u = s < 0 ? -e : e; b.pushQuad(0, ...(s < 0 ? [[u, -5, 0], [u, -5, -DEEP], [u, ROOF, -DEEP], [u, ROOF, 0]] : [[u, -5, -DEEP], [u, -5, 0], [u, ROOF, 0], [u, ROOF, -DEEP]]).map(p => f(...p)), shade(WHITE, .8)); }
  slab(b, f, -half, half, ROOF - .5, ROOF, .02, WHITE, { under: true });
  b.pushQuad(0, f(L, ROOF - .5, -DEEP), f(R, ROOF - .5, -DEEP), f(R, ROOF - .5, 0), f(L, ROOF - .5, 0), shade(WHITE, .6));
}
// Front, left: the stairs behind two storeys of pierced white blocks over a base of dark and red clay courses.
{
  const u0 = -X + .35, u1 = -X + 12.2; panel(b, front, u0, u1, -5, 0, -.3, shade(CLAY, .7));
  brickwork(b, front, u0, u1, 0, H - .4, { d: -.3, bands: [0x2e2a29, 0x7d3b30, 0x2e2a29, 0x7d3b30, 0x2e2a29] });
  for (const k of [1, 2]) { slab(b, front, u0, u1, k * H - .4, k * H + .55, 0, WHITE, { under: true }); screen(b, front, u0, u1, k * H + .55, (k + 1) * H - .4, { hex: WHITE, dark: 0x8d9091, step: .6, row: .54, slot: [.4, .2], group: 3, d: -.25 }); }
  b.pushQuad(0, front(u1, 0, -DEEP), front(u1, 0, 0), front(u1, ROOF, 0), front(u1, ROOF, -DEEP), shade(WHITE, .8));
}
// Front, right: panels of dark terracotta courses in the depth of the walks.
{
  const u0 = X - 9.2, u1 = X - .35; panel(b, front, u0, u1, -5, 0, -.5, shade(CLAY, .7)); brickwork(b, front, u0, u1, 0, H - .4, { d: -.5, bands: [0x2e2a29, 0x2e2a29, 0x7d3b30, 0x2e2a29, 0x7d3b30, 0x2e2a29] });
  for (const k of [1, 2]) { slab(b, front, u0, u1, k * H - .4, k * H + .55, 0, WHITE, { under: true }); brickwork(b, front, u0, u1, k * H + .55, (k + 1) * H - .4, { d: -.5, row: .2, len: 1.5, bands: [CLAY] }); }
  b.pushQuad(0, front(u0, 0, 0), front(u0, 0, -DEEP), front(u0, ROOF, -DEEP), front(u0, ROOF, 0), shade(WHITE, .8));
}
// Entrance beside the stairs: a black canopy on a dark wall, doors, and a board clad in brown wood above.
{
  const c = -X + 17.6, u0 = c - 5.1, u1 = c + 5.1; addBox(b, u0, u1, H - 1.05, H + .15, Z - DEEP, Z + 3.4, 0x26282a, 0, { bottom: true });
  for (const u of [u0 + .35, u1 - .35]) addBox(b, u - .22, u + .22, -3, H - 1.05, Z + 2.6, Z + 3.1, 0x3a3c3e);
  bar(b, front, u0 + .4, u1 - .4, 0, H - 1.05, -DEEP, -DEEP + .2, 0x2b2d2f); for (let i = 0; i < 4; i++) { const a = c - 3 + i * 1.5; panel(b, front, a + .06, a + 1.44, .15, 2.75, -DEEP + .22, 0x56666c, i % 2 ? GLOW : 1); panel(b, front, a + 1.32, a + 1.38, 1, 1.5, -DEEP + .26, 0xb9bcbc); }
  addBox(b, u0 - .4, u1 + .4, -2.5, .14, Z - DEEP, Z + 4.2, 0xa8a59d);
  const v0 = -X + 9.2, v1 = v0 + 7.7, y0 = H + .15, y1 = 2 * H + .95; bar(b, front, v0, v1, y0, y1, -.3, .45, 0x5e4434); for (const u of spread(v0, v1, 11)) panel(b, front, u - .03, u + .03, y0, y1, .46, 0x3c2b22);
}
// Walls to the court: white render, long windows in dark frames, a clay base and downpipes.
for (const [side, half, d] of [['back', CX, -CZ], ['front', CX, -CZ], ['left', CZ, -CX], ['right', CZ, -CX]]) {
  const f = at(side, d); panel(b, f, -half, half, -3, .95, 0, CLAY); panel(b, f, -half, half, .95, ROOF, -.02, shade(WHITE, .97));
  for (let k = 0; k < 3; k++) for (const u of spread(-half + 1, half - 1, half > 15 ? 4 : 3)) {
    const w = 3.35, y = k * H + 1.45; panel(b, f, u - w - .08, u + w + .08, y - .08, y + 1.93, .005, FRAME);
    for (let i = 0; i < 4; i++) { const on = b.rng() < .22; panel(b, f, u - w + i * w / 2 + .05, u - w + (i + 1) * w / 2 - .05, y, y + 1.85, .02, on ? 0xc8bd96 : jitter(b, 0x42525a, .12), on ? GLOW : 1); }
  }
  for (const u of [-half * .5, half * .52]) addStrut(b, f(u, .1, .1), f(u, ROOF, .1), .07, 0x9a968c);
}
// Roof garden: green deck, leaning parapet outside, plain parapet to the court, timber rails and a small pavilion.
flat(b, rect(-X, X, -Z, Z), ROOF, 0x6f9a7a, { holes: [rect(-CX, CX, -CZ, CZ)] }); leaningParapet(b, rect(-X, X, -Z, Z), ROOF, .95, { white: WHITE });
for (const [side, half, d] of [['front', CX, CZ], ['back', CX, CZ], ['right', CZ, CX], ['left', CZ, CX]]) { const f = at(side, d); bar(b, f, -half, half, ROOF, ROOF + .7, 0, .35, shade(WHITE, .93)); const g = at({ front: 'back', back: 'front', left: 'right', right: 'left' }[side], -d); panel(b, g, -half, half, ROOF, ROOF + .7, 0, WHITE); }
deckRail(b, [[-X + .5, Z - .5], [X - .5, Z - .5], [X - .5, -Z + .5], [-X + .5, -Z + .5], [-X + .5, Z - .5]], ROOF + .55); { const x = CX + 1.2, z = CZ + 1.2; deckRail(b, [[-x, z], [x, z], [x, -z], [-x, -z], [-x, z]], ROOF); }
{
  const x = 21.5, z = 24.4; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) addBox(b, x + i * 2 - .1, x + i * 2 + .1, ROOF, ROOF + 2.5, z + j * 1.4 - .1, z + j * 1.4 + .1, 0x6d4c38);
  addBox(b, x - 2.8, x + 2.8, ROOF + 2.5, ROOF + 2.75, z - 2, z + 2, 0x5b4031, 0, { bottom: true });
}
flaredRoom(b, [-X + .2, -X + 14.8, 9.2, Z - 2.2], ROOF + 1.5, ROOF + 4.6, 1.35, { white: WHITE, neck: 1.5, lights: [[.16, .3], [.33, .47], [.6, .74]] }); addStrut(b, [-X + 13, ROOF + 4.6, Z - 5], [-X + 13, ROOF + 12, Z - 5], .05, 0xb9bcbc);
// Court: lawn with a path and trees, red maples among green ones.
flat(b, rect(-CX, CX, -CZ, CZ), .06, 0x6d8347); for (const [x0, x1, z0, z1] of [[-CX, CX, -1, 1], [-1.2, 1.2, -CZ, CZ]]) addBox(b, x0, x1, -1, .1, z0, z1, 0xa99a86);
[[-9, 6, 6.5, 0x7a2f35], [-13, -6, 5.4, 0x5f8a3e], [7, 7.6, 7, 0x6a9142], [13.5, -5.6, 6.2, 0x82343a], [5, -8, 4.6, 0x7a2f35], [15.5, 6.5, 4.4, 0x8fa045]].forEach(([x, z, h, hex], i) => {
  addStrut(b, [x, -1, z], [x + .3, h * .6, z], .16, 0x5f4d40); for (const [u, v, w, r] of [[-.24, .62, .12, .34], [.26, .68, -.14, .36], [0, .86, .05, .33]]) addBlob(b, { x: x + u * h, y: v * h, z: z + w * h, rx: r * h, ry: r * h * .5, rz: r * h * .95, hex, jit: .2, seed: i * 9 + r * 100 });
});

await publish(b, {
  id: 'suwon-old-provincial-office', record: '79-0006880000000-31', name: '경기도청사 구관', en: 'Former Building of the Gyeonggi Provincial Office', gu: '수원', enGu: 'Suwon',
  ...placeAt([37.275131, 127.00879], 1.4989, [-19.3, -8.4]),
  footprint: [[-X - .7, -Z - .7], [X + .3, -Z - .7], [X + .3, Z + .7], [-X + 23, Z + .7], [-X + 23, Z + 4.4], [-X + 11.8, Z + 4.4], [-X - .7, Z + .7]],
  coll: [[-X, X, CZ, Z, ROOF + .9], [-X, X, -Z, -CZ, ROOF + .9], [-X, -CX, -CZ, CZ, ROOF + .9], [CX, X, -CZ, CZ, ROOF + .9], [-X + .2, -X + 14.8, 9.2, Z - 2.2, ROOF + 4.6], [-CX, CX, -CZ, CZ, .1], [-X + 12.1, -X + 23.1, Z, Z + 4.2, .14]],
  documented: 'Office building completed in 1967, square ring round a planted court, narrow outer walks from the second floor up, stairs behind an airy wall, slanting parapet, exposed concrete and terracotta; surveyed area 4,390 m2. The point of the record lies some 830 m further north among houses, so the model stands on the mapped outline of about 57 by 70 m at the address of the record (Hyowon-ro 1).',
  estimated: 'heights, the width of the wings and the size of the court, the three sides that are not photographed, and the plants. The emblem on the brown board, the lettering, the cars and the glazed link to the next building are left out.',
});
