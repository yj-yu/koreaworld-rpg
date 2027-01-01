// Suncheon Bus Terminal, Jangcheon 3-gil 13. The plan is the mapped slab at
// 34.94759 N, 127.49137 E (80 m long, 12.5 m high in the building record). An
// aerial picture (looked at for proportions only) shows two parts under green
// waterproof roofs: a 49 m wing and a 31 m head towards the street that stands a
// little higher and deeper, with white parapets and a blue metal roof on top, a
// narrow ribbed canopy on the yard side and slanted coach bays on a tan apron.
// Express and intercity buses share it since 2008. The lower lintel, head
// walls, entrance hall connection and platform vaults use the paired entrance
// and boarding photos listed in scripts/blender/gen_hero_terminal_suncheon.py.
import { BOTH, addBox, addPolyFrustum, addQuad, addStrut, bar, jitter, panel, shade, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { createLeveled } from './lib/leveled-kit.mjs';
import { writeSuncheon } from './lib/suncheon-terminal.mjs';
import { suncheonFinish } from './lib/suncheon-finishes.mjs';

const id = 'terminal-suncheon', model = createLeveled({seed:2008,flat:'all'});
const { b } = model;
model.everyDevice = true;
const plan = { ground:1.5, floor:1.68, apron:1.63, coaches:[-3.7,9.5], skew:.235 };
const G = 2.5; // Keep the eaves and roof levels of the measured two-part shell.
const tile=0xb2baa0, white=0xd1d0c6, green=0x37634f, red=0x86402f, deck=0x46614f, metal=0x4c7fa0;
const XM = 9;
const PARTS = [{ x0: -40, x1: XM, z0: -7.6, z1: 7.9, T: G + 10.6 }, { x0: XM, x1: 40, z0: -7.6, z1: 9.75, T: G + 11.5 }];
const at = (z, s = 1) => (u, y, d = 0) => [u, y, z + s * d], rear = z => (u, y, d = 0) => [-u, y, z - d];
for (const [i, p] of PARTS.entries()) {
  const { x0, x1, z0, z1, T } = p, TOP = T + .9, h = (z1 - z0) / 2;
  for (const [g, a, c] of [[at(z1), x0, x1], [rear(z0), -x1, -x0], [wallFrame('left', -x0, 0, (z0 + z1) / 2), -h, h], [wallFrame('right', x1, 0, (z0 + z1) / 2), -h, h]]) { bar(b, g, a - .15, c + .15, T - .1, TOP, -.35, .2, white); panel(b, (u, y, d = 0) => g(a + c - u, y, -.35 - d), a, c, T, TOP, 0, shade(white, .8)); }
  addQuad(b, [x0, T + .02, z1], [x1, T + .02, z1], [x1, T + .02, z0], [x0, T + .02, z0], deck);
  for (const u of i ? [18, 30] : [-30, -18, -6]) addBox(b, u - .05, u + .05, T, T + .05, z0 + .4, z1 - .4, shade(deck, .8), 0, {});
}
{ // Roof of the head: blue metal shed falling to the front, stair room, tanks; plant at the far end of the wing.
  const T = PARTS[1].T, x0 = 11.5, x1 = 23.5, y0 = T + 1.3, y1 = T + 2.9, z0 = -1, z1 = 9.4;
  addBox(b, x0 + .3, x1 - .3, T, y0 - .1, z0 + .2, z1 - .4, white); const v = [[x0, y0, z1], [x1, y0, z1], [x1, y1, z0], [x0, y1, z0]]; for (let k = 0; k < 8; k++) { const a = x0 + k * 1.5, c = a + 1.5; addQuad(b, [a, y0, z1], [c, y0, z1], [c, y1, z0], [a, y1, z0], jitter(b, metal, .05)); addStrut(b, [c, y0 + .03, z1], [c, y1 + .03, z0], .04, shade(metal, .7)); }
  addQuad(b, [x0, y0 - .15, z1], [x1, y0 - .15, z1], [x1, y0, z1], [x0, y0, z1], white); addQuad(b, [x1 - .3, T, z0 + .2], [x0 + .3, T, z0 + .2], [x0 + .3, y1, z0 + .01], [x1 - .3, y1, z0 + .01], white); for (const s of BOTH) { const x = s < 0 ? x0 + .3 : x1 - .3, q = [[x, y0 - .15, z1 - .4], [x, y0 - .15, z0 + .2], [x, y1 - .03, z0 + .2]]; b.pushTri(0, ...(s > 0 ? q : [q[1], q[0], q[2]]), white); }
  addBox(b, 24.5, 35, T, T + 1.5, 4.2, 5, white); addBox(b, 33, 38, T, T + 2.6, -6.6, -2.6, tile); addBox(b, 32.8, 38.2, T + 2.6, T + 2.8, -6.8, -2.4, white);
  const L = PARTS[0].T; addBox(b, -39, -34.5, L, L + 2.6, -3.6, 3, tile); addBox(b, -39.2, -34.3, L + 2.6, L + 2.8, -3.8, 3.2, white); addPolyFrustum(b, { cx: -32, cz: 0, y0: L, y1: L + 1.9, r0: 1.1, r1: 1.05, sides: 12, hex: 0x6f8797 }); addPolyFrustum(b, { cx: -32, cz: 0, y0: L + 1.9, y1: L + 2.2, r0: 1.05, r1: .3, sides: 12, hex: 0x6f8797 });
  for (const x of [-22, -12]) { addBox(b, x - 1.1, x + 1.1, L, L + 1.3, -4.6, -3.2, 0x9a9f9e); addBox(b, x - 1.13, x + 1.13, L + .5, L + .8, -4.63, -3.17, 0x757c7c); }
}

// Retain both unbranded coaches, tyre contact and the direction of the
// slanted stands. Their precise locations are illustrative.
// Blender gives the original two tyre profiles depth and hubs.
const K = plan.skew, zr = -11.6;
function coach(x, hex, stripe) {
  const y = plan.ground + plan.apron, z1 = -11.9, z0 = z1 - 11.6, w = 1.24, box = (...a) => addBox(b, x + a[0], x + a[1], y + a[2], y + a[3], a[4], a[5], a[6], a[7] || 0, a[8] || {});
  box(-w, w, .38, 1.55, z0, z1, hex, 0, { bottom: true }); box(-w + .04, w - .04, 1.55, 2.75, z0 + .05, z1 - .1, 0x2f3b42); box(-w, w, 2.72, 3.22, z0, z1 - .16, hex, 0, { bottom: true }); box(-.8, .8, 3.22, 3.4, z0 + 3, z0 + 6, 0xb2b5b1);
  for (const s of BOTH) { const g = wallFrame(s < 0 ? 'left' : 'right', w, x, (z0 + z1) / 2); for (let k = 0; k < 5; k++) bar(b, g, -5.75 + k * 2.6, -5.67 + k * 2.6, y + 1.55, y + 2.72, -.05, 0, 0x20282c);
    panel(b, g, -5.8, 5.8, y + 1.05, y + 1.35, .006, stripe); panel(b, g, -5.8, 5.8, y + .86, y + .94, .006, stripe); for (let k = 0; k < 4; k++) panel(b, g, -2.6 + k * 1.3, -2.58 + k * 1.3, y + .42, y + 1.03, .008, 0x55595a);
    addBox(b, x + s * (w + .1), x + s * (w + .32), y + 1.7, y + 2.3, z1 + .05, z1 + .2, 0x2b3033, 0, { bottom: true }); addStrut(b, [x + s * (w - .1), y + 2.7, z1 - .1], [x + s * (w + .2), y + 2.3, z1 + .12], .03, 0x2b3033); }
  const n = wallFrame('front', 0, x, z1), r = wallFrame('back', 0, x, z0);
  panel(b, n, -w + .06, w - .06, y + 1.35, y + 2.8, .01, 0x2f4048); bar(b, n, -.02, .02, y + 1.35, y + 2.8, .01, .03, 0x23292c); bar(b, n, -w, w, y + .4, y + .72, 0, .1, 0x4c5153); for (const s of BOTH) panel(b, n, s * .92 - .22, s * .92 + .22, y + .82, y + 1.05, .012, 0xd8d3c0);
  panel(b, r, -.95, .95, y + 1.7, y + 2.6, .01, 0x2f3b42); for (const s of BOTH) panel(b, r, s * 1.05 - .1, s * 1.05 + .1, y + .8, y + 1.4, .012, 0x7c2820); panel(b, r, -.8, .8, y + .6, y + 1.4, .01, shade(hex, .75));
}
{ const push = b.pushTri, A = Math.atan(K), c = Math.cos(A), s = Math.sin(A); let px = 0; const turn = p => { const x = p[0] - px, z = p[2] - zr; return [px + x * c + z * s, p[1], zr - x * s + z * c]; }; b.pushTri = (k, p, q, r, h) => push(k, turn(p), turn(q), turn(r), h); const quad = b.pushQuad; b.pushQuad = (k, p, q, r, t, h) => { b.pushTri(k, p, q, r, h); b.pushTri(k, p, r, t, h); };
  for (const [x, h, t] of [[plan.coaches[0], 0xb9bab4, green], [plan.coaches[1], 0xb5b8b8, red]]) { px = x; coach(x, h, t); } b.pushTri = push; b.pushQuad = quad; }

// Reserve atlas 0's two steel finishes after checking the legacy shell.
// The photo from the coach yard shows the same terminal name on the end
// wall and above the canopy. Only the wood fascia carries it on the front.
const finish = suncheonFinish(model);
const name = '순천종합버스터미널';
const lit = [1,52/255,14/255], steel = [1,52/255,48/255];
signText(b,at(11.42),name,24.5,plan.ground+4.68,.744,{hex:lit,w:.125,gap:.22});
signText(b,rear(-7.99),name,-33.58,plan.ground+10.84,1.17,{hex:steel,w:.13,gap:.175});
signText(b,wallFrame('right',40.22,0,.98),name,0,plan.ground+7.36,1.34,{hex:lit,w:.121,gap:.16});
await writeSuncheon(model,id,plan,finish);
