// Sangbuk township office, Ulju (1932): a Korean tiled hip-and-gable roof on a frame of square red posts, walls of white plaster over
// dark brick with raised white joints, glazed bays in between, a small gabled porch off the middle and a wide concrete platform.
import { addBox, addPolyFrustum, bar, panel, shade } from '../../../lib/honam-kit.mjs';
import { flagpole, letters } from '../../../lib/modern-kit.mjs';
import { addBlob } from '../../../lib/heritage-park-kit.mjs';
import { roof } from '../../gangwon/wonju-hanok.mjs';
import { shrub } from '../modern-west/parts-yard.mjs';
import { cloudPine } from './parts-garden.mjs';
import { anchor, publish, sides, start } from './parts-site.mjs';

const k = start(32), b = k.b, X = 7, Z = 3.5, FLOOR = .36, SILL = FLOOR + 1, HEAD = FLOOR + 2.72, PLATE = FLOOR + 3.2;
const RED = 0x7d3427, DARK = 0x3c2a24, PLASTER = 0xe9e6dc, BROWN = [0x3f2a27, 0x4a322d, 0x36241f, 0x54382f];
const S = sides(-X, X, -Z, Z), BAY = 2 * X / 6, END = 2 * Z / 4, out = { front: X, back: X, left: Z, right: Z };

/** Dark brick parapet with raised white joints between two posts. */
function brickBand(f, a, c, y0, y1) {
  panel(b, f, a, c, y0, y1, .02, 0xd9d4c8);
  const rows = Math.round((y1 - y0) / .105), h = (y1 - y0) / rows, n = Math.max(2, Math.round((c - a) / .46)), w = (c - a) / n;
  for (let j = 0; j < rows; j++) for (let i = j % 2 ? -.5 : 0; i < n; i++) panel(b, f, Math.max(a, a + i * w) + .008, Math.min(c, a + (i + 1) * w) - .008, y0 + j * h + .012, y0 + (j + 1) * h - .012, .032, BROWN[b.rng() * 4 | 0]);
}
/** One bay between posts: 'window' over brick with plaster strips beside it, 'wall' of plaster over brick, 'door' in brick, 'open'. */
function fill(f, a, c, kind) {
  const m = (a + c) / 2, w = c - a;
  panel(b, f, a, c, HEAD, PLATE + .1, 0, shade(PLASTER, .9)); bar(b, f, a, c, HEAD - .14, HEAD, 0, .09, RED);
  if (kind === 'open') return;
  if (kind === 'door') {
    panel(b, f, a, c, FLOOR + 2.1, HEAD - .14, 0, PLASTER); bar(b, f, a, c, FLOOR + 2.02, FLOOR + 2.16, 0, .09, RED);
    for (const [p, q] of [[a, m - .68], [m + .68, c]]) brickBand(f, p, q, FLOOR, FLOOR + 2.02);
    glazing(f, m - .68, m + .68, FLOOR, FLOOR + 2.02, [.12, .95, 1.85]); return;
  }
  brickBand(f, a, c, FLOOR, SILL); bar(b, f, a, c, SILL, SILL + .06, 0, .06, shade(PLASTER, .85));
  if (kind === 'wall') { panel(b, f, a, c, SILL + .06, HEAD - .14, 0, PLASTER); return; }
  const g = w * .13; for (const [p, q] of [[a, a + g], [c - g, c]]) panel(b, f, p, q, SILL + .06, HEAD - .14, 0, PLASTER);
  glazing(f, a + g, c - g, SILL + .06, HEAD - .14, [1.18]);
}
function glazing(f, a, c, y0, y1, bars) {
  const lit = b.rng() < .35, m = (a + c) / 2;
  panel(b, f, a, c, y0, y1, -.06, lit ? 0xbdae86 : 0x3f4a4e, lit ? 2 : 1);
  for (const u of [a + .035, m, c - .035]) panel(b, f, u - .035, u + .035, y0, y1, -.02, DARK);
  for (const y of [y0 + .035, y1 - .035, ...bars.map(v => y0 + v)]) panel(b, f, a, c, y - .035, y + .035, -.015, DARK);
}

// ---- frame and walls: six bays by four; bay lists run from left to right as seen from outside ----
const plan = { front: ['window', 'window', 'window', 'open', 'window', 'window'], back: ['wall', 'wall', 'window', 'window', 'window', 'window'], left: ['door', 'window', 'window', 'window'], right: Array(4).fill('window') };
for (const [side, bays] of Object.entries(plan)) {
  const f = S[side], L = out[side], w = L === X ? BAY : END;
  bays.forEach((t, i) => fill(f, -L + i * w + .1, -L + (i + 1) * w - .1, t));
  for (let i = 0; i <= bays.length; i++) { const u = -L + i * w; bar(b, f, u - .1, u + .1, FLOOR + .1, PLATE + .1, -.1, .1, RED); bar(b, f, u - .17, u + .17, FLOOR, FLOOR + .1, -.1, .17, 0xb5afa2); }
  bar(b, f, -L - .28, L + .28, PLATE - .02, PLATE + .2, -.05, .11, shade(RED, .85));
  // Struts from the posts to the purlin under the eave.
  for (let i = 1; i < bays.length; i++) { const u = -L + i * w; bar(b, f, u - .06, u + .06, PLATE + .02, PLATE + .18, .1, .62, shade(RED, .8)); }
}
addBox(b, -X, X, PLATE + .2, PLATE + .24, -Z, Z, 0x2a211c);
roof(k, { EX: X + 1.45, EZ: Z + 1.45, eave: PLATE + .2, rise: 2.35, split: .56, lift: .42, plate: PLATE, wallX: X, wallZ: Z, rafters: .42, rafterCol: '#6d3429', tip: '#8a5a45', gable: '#e8e5da' });

// Glazed entrance behind the open bay.
{
  const u0 = -X + 3 * BAY + .1, u1 = u0 + BAY - .2, f = (u, y, d) => S.front(u, y, d - 1.1);
  for (const [u, s] of [[u0, 1], [u1, -1]]) { const q = [[u, FLOOR, Z], [u, FLOOR, Z - 1.1], [u, HEAD, Z - 1.1], [u, HEAD, Z]]; b.pushQuad(0, ...(s > 0 ? q : q.reverse()), PLASTER); }
  b.pushQuad(0, [u0, HEAD - .1, Z - 1.1], [u1, HEAD - .1, Z - 1.1], [u1, HEAD - .1, Z], [u0, HEAD - .1, Z], 0xcfc9ba);
  panel(b, f, u0, u1, FLOOR, HEAD, 0, 0xb9a980, 2); for (let i = 0; i <= 4; i++) { const u = u0 + (u1 - u0) * i / 4; bar(b, f, u - .04, u + .04, FLOOR, HEAD, 0, .06, DARK); } for (const y of [.08, 1, 2.15]) bar(b, f, u0, u1, FLOOR + y - .04, FLOOR + y + .04, 0, .05, DARK);
}

// ---- porch: ridge at right angles to the hall, on two red posts, with the board of the community centre ----
{
  const cx = -X + 3.5 * BAY, z = Z + 2.2, f = (u, y, d) => [cx + u, y, z + d], top = FLOOR + 2.3;
  for (const s of [-1, 1]) {
    addBox(b, cx + s * 1.2 - .12, cx + s * 1.2 + .12, FLOOR, top + .1, z - .24, z, RED); addBox(b, cx + s * 1.2 - .2, cx + s * 1.2 + .2, FLOOR - .1, FLOOR + .16, z - .32, z + .08, 0xb5afa2);
    addBox(b, cx + s * 1.2 - .08, cx + s * 1.2 + .08, top - .12, top + .1, Z, z - .2, shade(RED, .85));
    brickBand((u, y, d) => [cx + s * 1.95 + u, y, z + .22 + d], -.42, .42, .02, FLOOR); addBox(b, cx + s * 1.95 - .42, cx + s * 1.95 + .42, -1.4, FLOOR, z - .5, z + .22, 0x5b4038);
  }
  bar(b, f, -1.75, 1.75, top + .08, top + .28, -.2, -.02, RED); b.pushTri(0, f(-1.5, top + .28, -.1), f(1.5, top + .28, -.1), f(0, top + 1.02, -.1), 0xe0dccf); for (const u of [-.6, 0, .6]) bar(b, f, u - .05, u + .05, top + .28, top + .95 - Math.abs(u) * .5, -.1, -.03, RED);
  roof(k.at(cx, (Z + z) / 2 + .1, -Math.PI / 2), { EX: (z - Z) / 2 + .45, EZ: 1.95, eave: top + .12, rise: 1, kind: 'matbae', lift: .16, pitch: .36, rows: 2, plate: top - .1, wallX: (z - Z) / 2 - .1, wallZ: 1.2, rafters: .4, rafterCol: '#6d3429', tip: '#8a5a45', buried: true });
  bar(b, f, -1.72, 1.72, top - .4, top + .04, .1, .16, 0x17817f); letters(b, '상북면 주민자치센터', { x: cx + .12, y: top - .31, z: z + .16, h: .26, hex: '#f1f3f0', depth: .015, weight: .12, track: .12 });
  addPolyFrustum(b, { cx, cz: Z + 1.2, y0: top + .1, y1: top + .3, r0: .12, r1: .12, sides: 8, hex: 0xf3e9cf, bucket: 2 });
  addBox(b, cx - 1.5, cx + 1.5, -2.4, FLOOR - .02, Z + 1.2, z + .3, 0xa9a69d); addBox(b, cx - 1.5, cx + 1.5, -2.4, FLOOR / 2, z + .3, z + .7, 0xa19e95);
}

// ---- platform, two broad steps at the end with the door ----
addBox(b, -X - 1.15, X + 1.15, -3.2, FLOOR, -Z - 1.15, Z + 1.15, 0xb0ada3);
addBox(b, -X - 1.6, -X - 1.15, -3.2, FLOOR - .17, -Z - 1.15, Z + 1.15, 0xa6a399);

// ---- yard: information board on blue posts, flag poles on a stepped block, standing stone, trees ----
{
  const z = Z + 3.6;
  for (const x of [-4.2, -2.5]) addBox(b, x - .08, x + .08, -1.2, 1.75, z - .08, z + .08, 0x5d7f9e);
  addBox(b, -4.1, -2.6, .75, 1.6, z - .04, z + .04, 0xe6e6e0); for (let i = 0; i < 5; i++) panel(b, (u, y, d) => [u, y, z + .05 + d], -3.95, -2.8 - (i % 3) * .1, 1.42 - i * .12, 1.46 - i * .12, 0, 0x6b7074);
  addBox(b, 3.5, 6.5, -1.4, .22, z - .8, z + .8, 0xb9b5aa); addBox(b, 3.8, 6.2, .22, .44, z - .5, z + .5, 0xc4c0b5);
  for (const x of [4.2, 5, 5.8]) flagpole(b, x, z, x === 5 ? 7.4 : 6.8, null);
  addPolyFrustum(b, { cx: -8.6, cz: Z + 2.2, y0: -.8, y1: 1.5, r0: .62, r1: .46, sides: 6, hex: 0x2f2b2b, altHex: 0x3a3534 }); addBlob(b, { x: -8.55, y: 1.45, z: Z + 2.2, rx: .52, ry: .55, rz: .42, hex: 0x332f2e, jit: .08, seed: 3 });
  cloudPine(b, 9.6, Z + 1.2, 3.4, 0, { seed: 5 }); shrub(b, 8.9, Z + 3.4, .8, 0, 0x4a6b33, 6); shrub(b, -6, z - .4, .6, 0, 0x5a7a3b, 8);
}

const MAP = -.7977;
await publish(k, {
  id: 'ulju-sangbuk-office', town: 'ulju', record: '79-0001020000000-26', name: '울산 구 상북면사무소', en: 'Former Sangbuk Township Office',
  ...anchor([35.591379, 129.08932], MAP, [-.1, 0], MAP),
  footprint: [[-9, -5.2], [8.9, -5.2], [8.9, 5.2], [6.8, 8.1], [-9.4, 8.1]],
  coll: [[-X, 0, -Z, Z, 5.8], [0, BAY, -Z, Z - 1.1, 5.8], [BAY, X, -Z, Z, 5.8], [-9.1, -8.1, 5.2, 6.2, 1.9], [3.5, 6.5, Z + 2.8, Z + 4.4, .3]],
  documented: 'Township office of 1932, one storey: a Korean tiled house combined with Japanese timber construction, the last of several of its kind in Ulsan. The windows were replaced by aluminium ones, six posts were renewed between 1990 and 2000, and since 2003 it has been a community centre. Outline and heading from the regional map (14 x 7 m between the outer posts).',
  estimated: 'the front to the south-west (the car park towards the road), heights, bay widths, the bays without windows, objects in the yard. The record gives 173.4 m2, more than the mapped outline; the model keeps the outline, which agrees with the six bays by four of the photographs.',
});
