// The old Sorokdo light, Goheung: a 7.5 m round tower of white painted brick on
// the southern tip of the island, built in 1937 by the forced labour of the
// patients confined there, dark since 2011. Height, form, material and date are
// published; taper, door, gallery, lantern, wall and path are estimated. The
// model ground is y = 3 because the headland slopes under the court.
import { GLOW, addBox, addPolyFrustum, addQuad, addStrut, finishModel, jitter, shade, startModel } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1937, [.7, .62, .45]), id = 'goheung-sorokdo-lighthouse', G = 3, TAU = Math.PI * 2;
const white = 0xb9b6ab, bare = 0x85513f, stone = 0x837d72, iron = 0x3c4143, rust = 0x6b4a38, grass = 0x77704c;
const P = (cx, cz, y0, y1, r0, r1, hex, sides = 24, bucket = 0) => addPolyFrustum(b, { cx, cz, y0, y1, r0, r1, sides, hex, bucket });

// Low mound and round court of rough slabs held by a kerb, buried on the slope.
P(0, 0, 0, G - .1, 7.6, 7, jitter(b, 0x6d675a, .06), 28);
for (let k = 0; k < 28; k++) {
  const a = k / 28 * TAU, e = (k + 1) / 28 * TAU, q = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r];
  for (const [r0, r1, c] of [[1.8, 3.4, 0x928c80], [3.4, 5, 0x8b8579]]) addQuad(b, q(a + .008, r1, G), q(a + .008, r0, G), q(e - .008, r0, G), q(e - .008, r1, G), jitter(b, c, .13));
  addQuad(b, q(a, 7, G - .1), q(a, 5, G - .03), q(e, 5, G - .03), q(e, 7, G - .1), jitter(b, grass, .14));
}
// Rubble wall round the court, open towards the path on +Z.
for (let row = 0; row < 3; row++) for (let k = 0; k < 46; k++) {
  const a = (k + (row % 2) / 2) / 46 * TAU, w = TAU / 46 * .47, r = 5.6 + (b.rng() - .5) * .09;
  if (Math.abs(((a - Math.PI / 2 + 9.42478) % TAU) - Math.PI) < .24) continue;
  const y = G - .2 + row * .3, h = .28 + b.rng() * .03, q = (t, d, v) => [Math.cos(t) * (r + d), v, Math.sin(t) * (r + d)], c = jitter(b, stone, .2);
  addQuad(b, q(a + w, .2, y), q(a - w, .2, y), q(a - w, .18, y + h), q(a + w, .18, y + h), c);
  addQuad(b, q(a - w, -.2, y), q(a + w, -.2, y), q(a + w, -.18, y + h), q(a - w, -.18, y + h), c);
  addQuad(b, q(a + w, .18, y + h), q(a - w, .18, y + h), q(a - w, -.18, y + h), q(a + w, -.18, y + h), shade(stone, 1.12));
  for (const s of [-1, 1]) { const v = [q(a + s * w, -.2, y), q(a + s * w, .2, y), q(a + s * w, .18, y + h), q(a + s * w, -.18, y + h)]; addQuad(b, ...(s > 0 ? v : v.reverse()), shade(stone, .8)); }
}
// Path steps down the slope.
for (let k = 0; k < 7; k++) addBox(b, -.95 + b.rng() * .1, .95 + b.rng() * .1, G - 1 - k * .1, G - k * .16, 5.2 + k * .42, 5.66 + k * .42, jitter(b, 0x8d877b, .1), 0);

// Tower: stone foot, then painted brick laid in visible courses. Paint has
// come away in patches, more of them near the ground and on the sea side.
P(0, 0, G - .1, G + .32, 1.72, 1.7, stone); P(0, 0, G + .32, G + .42, 1.62, 1.5, 0xa8a499);
const y0 = G + .42, y1 = G + 5.2, R = y => 1.42 - .34 * (y - y0) / (y1 - y0), ROWS = 34, N = 30, h = (y1 - y0) / ROWS;
const door = (a, y) => Math.abs(((a - Math.PI / 2 + 9.42478) % TAU) - Math.PI) < .27 && y < G + 2.45;
for (let j = 0; j < ROWS; j++) for (let i = 0; i < N; i++) {
  const a = (i + (j % 2) / 2) / N * TAU, e = a + TAU / N, m = (a + e) / 2, y = y0 + j * h; if (door(m, y)) continue;
  const d = (b.rng() - .5) * .022, q = (t, v, k) => { const r = R(v) + d + k; return [Math.cos(t) * r, v, Math.sin(t) * r]; }, wear = b.rng() < .035 + .16 * Math.max(0, 1 - j / 6) * (Math.sin(m) < 0 ? 1 : .35);
  addQuad(b, q(e, y, 0), q(a, y, 0), q(a, y + h, 0), q(e, y + h, 0), wear ? jitter(b, bare, .16) : jitter(b, j % 6 === 0 ? 0xaeaba0 : white, .055));
}
P(0, 0, y0, y1, 1.3, .97, 0x6f6a62, 20);
const cut = (d, u, v0, v1, hex, k = 0) => { const c = Math.cos(d), s = Math.sin(d), r = R((v0 + v1) / 2) + k, f = (x, y) => [c * r - s * x, y, s * r + c * x]; addQuad(b, f(u, v0), f(-u, v0), f(-u, v1), f(u, v1), hex); };
// Door in a plain cement frame, three narrow windows, name plate over the door.
addBox(b, -.52, .52, y0 - .1, G + 2.5, 1.12, 1.5, 0xa09c91, 0); addBox(b, -.4, .4, y0 - .06, G + 2.28, 1.2, 1.53, 0x4e5a55, 0);
for (const x of [-.2, .2]) { addBox(b, x - .15, x + .15, G + .56, G + 1.3, 1.5, 1.55, 0x5a6761, 0); addBox(b, x - .15, x + .15, G + 1.4, G + 2.14, 1.5, 1.55, 0x5a6761, 0); }
addBox(b, .27, .32, G + 1.24, G + 1.42, 1.52, 1.6, iron, 0); addBox(b, -.72, .72, G + 2.5, G + 2.62, 1.05, 1.72, 0x9b978c, 0);
addBox(b, -.68, .68, G + .1, G + .32, 1.5, 2.1, stone, 0);
addBox(b, -.62, .62, G + 2.74, G + 3.12, 1.1, 1.38, 0x4a4f4e, 0);
signText(b, (u, y, d = 0) => [u, y, 1.38 + d], '소록도 등대', 0, G + 2.81, .22, { d: .02, hex: 0xc9c4b4, bucket: 0 });
for (const [d, v] of [[0, 2.9], [Math.PI, 2.9], [Math.PI / 2, 3.55]]) { cut(d, .24, G + v - .08, G + v + .86, 0x9d998e, .022); cut(d, .15, G + v, G + v + .76, 0x37464a, .034); cut(d, .015, G + v, G + v + .76, 0x9d998e, .044); }
// Corbelled brick head, slab gallery with an iron rail, small iron lantern.
for (let k = 0; k < 3; k++) P(0, 0, y1 + k * .1, y1 + (k + 1) * .1, 1.13 + k * .11, 1.13 + k * .11, k % 2 ? 0xa9a69b : white);
P(0, 0, y1 + .3, y1 + .44, 1.55, 1.55, 0xa7a398);
const g = y1 + .44; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, e = a + TAU / 12, q = (t, y) => [Math.cos(t) * 1.46, y, Math.sin(t) * 1.46]; addStrut(b, q(a, g), q(a, g + .85), .02, rust); for (const y of [.45, .85]) addStrut(b, q(a, g + y), q(e, g + y), .018, rust); }
P(0, 0, g, g + .42, .66, .64, 0xa5a297, 16); P(0, 0, g + .42, g + 1.12, .5, .5, 0x59686a, 12);
for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, x = Math.cos(a) * .55, z = Math.sin(a) * .55; addStrut(b, [x, g + .42, z], [x, g + 1.12, z], .025, iron); }
P(0, 0, g + 1.12, g + 1.2, .72, .72, 0x8f8d84, 16); P(0, 0, g + 1.2, g + 1.48, .68, .22, 0x9c998f, 16); P(0, 0, g + 1.48, g + 1.62, .1, .08, iron, 8); addStrut(b, [0, g + 1.55, 0], [0, G + 7.5, 0], .015, iron);
// Two low solar lamps at the entry, dry winter tufts and outcrops on the mound.
for (const x of [-1.5, 1.5]) { addBox(b, x - .07, x + .07, G - .4, G + .55, 6.1, 6.24, iron, 0); addBox(b, x - .085, x + .085, G + .55, G + .68, 6.085, 6.255, 0xb7a678, GLOW); addBox(b, x - .11, x + .11, G + .68, G + .72, 6.06, 6.28, iron, 0); }
for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + .1, r = 6.15 + b.rng() * .75; if (Math.abs(a - Math.PI / 2) < .5) continue; const s = .16 + b.rng() * .24, rock = i % 4 === 0; addBlob(b, { x: Math.cos(a) * r, y: G - .06, z: Math.sin(a) * r, rx: s * (rock ? 1.7 : 1), ry: s, rz: s * 1.2, hex: rock ? 0x6f6a60 : [0x7d7348, 0x6c6a43, 0x877a52][i % 3], jit: .24, sub: 0, seed: 40 + i }); }
await finishModel(b, id, {});
