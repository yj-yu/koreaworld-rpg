// Former Daejeong Township Office, Jeju (1955): a symmetrical block of squared basalt whose walls lean in a little at the corners,
// tall windows in deep white reveals, a wide low roof and a stone porch in the middle.
import { addBox, addStrut, bar, jitter, panel, shade, steps } from '../../../lib/honam-kit.mjs';
import { addKoreanPine } from '../../../lib/heritage-park-kit.mjs';
import { flagpole, lathe } from '../../../lib/modern-kit.mjs';
import { courses, wall } from '../modern-west/parts-walls.mjs';
import { row } from '../modern-west/parts-openings.mjs';
import { COVER, hip } from '../modern-east/parts-roofs.mjs';
import { nameBoard } from '../civic-west/parts-front.mjs';
import { battered, vent, whiteFrame } from './parts-relief.mjs';
import { anchor, publish, sides, start } from './parts-site.mjs';

const k = start(55), b = k.b, BASALT = 0x504e4d, MORTAR = 0x8a7c60, WHITE = 0xeceeec, X = 7.75, Z = 4.58, TOP = 7.3, LEAN = .016, FLOOR = .45, STEP = 1.55;
const stone = { hex: BASALT, bed: MORTAR, row: .37, run: .74, joint: .04, amount: .17, bond: .04 }, S = sides(-X, X, -Z, Z);
const sash = { w: .92, cols: 2, rows: 1, meet: .44, frame: WHITE, depth: .34, lit: .15, wallHex: 0xffffff }, LOW = { ...sash, y: 1.15, h: 2.25 }, HIGH = { ...sash, y: 4.85, h: 2.25 };

/** Leaning wall of one side with its windows, corner stones of a paler cut and a string of long foot stones. */
function side(f0, half, low, high, extra = [], cut = null) {
  const f = battered(f0, half, LEAN), O = [...row(low, LOW), ...row(high, HIGH)];
  wall(b, f, -half, half, .4, TOP, [...O, ...extra], stone); if (cut) for (const u of cut) vent(b, f, u, 4.05, .3, WHITE);
  courses(b, f, -half, half, -.2, .4, { ...stone, row: .6, run: 1.5, d: .07, hex: shade(BASALT, 1.15) }); bar(b, f, -half, half, -3, -.18, 0, .05, 0x55514b); bar(b, f, -half, half, .38, .41, 0, .07, MORTAR);
  for (const o of O) whiteFrame(b, f, o, WHITE);
  // Upper windows reach the eave: a white head runs from jamb to jamb.
  for (const u of high) bar(b, f, u - .55, u + .55, HIGH.y + HIGH.h, HIGH.y + HIGH.h + .08, 0, .05, WHITE);
  return f;
}
const nine = Array.from({ length: 9 }, (_, i) => (i - 4) * STEP), front = side(S.front, X, nine.filter(u => Math.abs(u) > 2 * STEP - .1), nine, [], [-4.55, 4.55]);
const left = side(S.left, Z, [-2.9, .2, 2.7], [-2.9, .2, 2.7], [], [1.45]), right = side(S.right, Z, [-2.7, -.2, 2.9], [-2.7, -.2, 2.9], [], [-1.45]);
side(S.back, X, [-6.2, -4.65, 4.65, 6.2], [-6.2, -4.65, -3.1, 3.1, 4.65, 6.2], [{ kind: 'door', u: 0, y: FLOOR, w: 1.6, h: 2.4, leaves: 2, glass: .7, hex: 0x6a7472, lit: 1 }, { ...HIGH, u: 0, y: 4.2, w: 1.5 }]);
// Wide low roof: boarded soffit, dark brown edge, white pipes at the corners.
const DARKTIN = { ...COVER.tin, step: .5, rows: 2, lo: '#4a4440', hi: '#5a534d', ridge: '#3a3531', under: '#6b5a44', edge: '#3b322b' }, roof = hip(k, { X: X - .12, Z: Z - .12, top: TOP, pitch: .27, over: .98, cover: DARKTIN });
for (const [f, h] of [[S.front, X], [S.back, X], [S.left, Z], [S.right, Z]]) bar(b, f, -h - .88, h + .88, roof.eave - .2, roof.eave + .02, .8, .9, 0x453a31);
for (const [f, U, h] of [[front, [-X + .25, X - .25], X], [left, [Z - .3], Z], [right, [.3 - Z], Z]]) for (const u of U) { addStrut(b, f(u, .15, .12), f(u, TOP - .35, .12), .055, WHITE); addStrut(b, f(u, TOP - .35, .12), f(u, TOP - .05, .6), .05, WHITE); for (const y of [1.6, 3.9, 6]) bar(b, f, u - .09, u + .09, y, y + .06, 0, .19, WHITE); }

// ---- porch: two stone piers, white rounded beam, dark red roof, glazed doors set back ----
{
  const D = Z + 2.6, w = 2.85, H = 3.45, P = sides(-w, w, Z - .1, D), RED = { ...COVER.tin, step: .42, rows: 1, lo: '#54302d', hi: '#653a36', ridge: '#43241f', under: '#d9dbd8', edge: '#dcdedb' };
  for (const s of [-1, 1]) {
    const a = s < 0 ? -w : 1.5, c = s < 0 ? -1.5 : w; courses(b, P.front, a, c, -.2, H, { ...stone, amount: .15 });
    courses(b, s < 0 ? P.left : P.right, s < 0 ? Z - .1 : -D, s < 0 ? D : .1 - Z, -.2, H, stone); const inner = [[s * 1.5, 0, D], [s * 1.5, 0, Z], [s * 1.5, H, Z], [s * 1.5, H, D]]; b.pushQuad(0, ...(s > 0 ? inner : inner.reverse()), shade(BASALT, .9));
    addBox(b, s < 0 ? -w - .04 : 1.46, s < 0 ? -1.46 : w + .04, -3, -.15, Z, D + .05, 0x55514b);
    addStrut(b, [s * (w + .08), .1, D - .2], [s * (w + .08), H + .1, D - .2], .05, WHITE);
  }
  for (const [y, h, out, c] of [[H, .16, .2, shade(WHITE, .92)], [H + .16, .14, .5, WHITE], [H + .3, .2, .62, WHITE]]) addBox(b, -w - out, w + out, y, y + h, Z - .1, D + out, c, 0, { bottom: true });
  hip(k.at(0, (Z + D) / 2), { X: w, Z: (D - Z) / 2, top: H + .42, pitch: .24, over: .6, cover: RED });
  bar(b, P.front, -1.5, 1.5, H - .5, H, -.35, 0, shade(BASALT, 1.05)); panel(b, P.front, -1.5, 1.5, H - .46, H - .04, .012, shade(WHITE, .5));
  addBox(b, -1.5, 1.5, -2.5, FLOOR, Z - .1, D - .02, 0x96928a); steps(b, { u: 0, w: 3.6, edge: D + .05, y0: 0, y1: FLOOR, n: 3, tread: .36, hex: 0x8f897b });
  // Doors: steel frame, four leaves, transom with one lamp behind it.
  const f = (u, y, d) => S.front(u, y, d + .35); panel(b, f, -1.5, 1.5, FLOOR, H, 0, 0x3f5552, 1); panel(b, f, -1.4, 1.4, 2.72, H - .55, .01, 0xa9b0a6, 2); panel(b, f, -.68, .68, FLOOR + .06, 2.6, .01, 0x99a096, 2);
  for (const u of [-1.46, -.72, 0, .72, 1.46]) bar(b, f, u - .04, u + .04, FLOOR, H - .5, .01, .08, 0xa9adab); for (const y of [2.62, H - .56]) bar(b, f, -1.5, 1.5, y, y + .08, .01, .09, 0xa9adab);
  for (const s of [-1, 1]) bar(b, f, s * .12 - .02, s * .12 + .02, 1.2, 1.7, .05, .13, 0xd0d3d1);
  nameBoard(b, P.front, 1.78, 1, 2.75, .34, 0xe4e2d8, { marks: 6, ink: 0x3a3c3c });
  for (const [x, z] of [[-2.6, D + .55], [-1.95, D + .5], [2.1, D + .5], [2.75, D + .6]]) { lathe(b, x, z, [[.2, 0], [.27, .42], [.24, .44], [.02, .4]], '#2f3f58', { sides: 8 }); for (let i = 0; i < 7; i++) { const a = i * .9, c = Math.cos(a), s = Math.sin(a); b.pushTri(0, [x - s * .09, .42, z + c * .09], [x + s * .09, .42, z - c * .09], [x + c * .42, .95 + (i % 3) * .1, z + s * .42], jitter(b, 0x4b6b35, .2)); b.pushTri(0, [x + s * .09, .42, z - c * .09], [x - s * .09, .42, z + c * .09], [x + c * .42, .95 + (i % 3) * .1, z + s * .42], 0x3c5a2c); } }
}

// ---- forecourt: three flagpoles in a stone bed at the left, a leaning pine in a round white kerb at the right ----
addBox(b, -6.7, -2.9, -1, .22, Z + 1.05, Z + 1.75, 0x66615a); for (const x of [-6.2, -4.8, -3.4]) { flagpole(b, x, Z + 1.4, 7, null); lathe(b, x, Z + 1.4, [[.07, 6.98], [.1, 7.06], [.02, 7.16]], '#c9b36a', { sides: 6 }); }
const PINE = [6.6, 9.4]; lathe(b, PINE[0], PINE[1], [[1.35, -1], [1.35, .28], [1.12, .28], [1.12, .16]], '#e2e3df', { sides: 16, smooth: false }); lathe(b, PINE[0], PINE[1], [[1.13, .16], [.02, .3]], '#5d4c39', { sides: 10 });
addKoreanPine(b, { x: PINE[0], z: PINE[1], y: .2, scale: 1.25, seed: 5 });

const MAP = .037;
await publish(k, {
  id: 'seogwipo-daejeong-office', town: 'seogwipo', record: '79-0001570000000-50', name: '남제주 구 대정면사무소', en: 'Former Daejeong Township Office, Jeju',
  ...anchor([33.225147, 126.256286], MAP, [-1.25, 1.4], MAP),
  footprint: [[-8.1, -10.1], [8.1, -10.1], [8.1, 7.5], [-8.1, 7.5]],
  coll: [[-X, X, -Z, Z, TOP], [-2.85, -1.5, Z, Z + 2.6, 4], [1.5, 2.85, Z, Z + 2.6, 4], [-1.5, 1.5, Z, Z + 2.6, FLOOR], [-6.7, -2.9, Z + 1.05, Z + 1.75, .22], [5.4, 7.8, 8.2, 10.6, .28]],
  documented: 'Office of 1955 on two floors, 142.08 m2 on the ground, 284.16 m2 in all, symmetrical, built of basalt cut to a regular size, its walls leaning in slightly at the corners, all named in the record. Nine upper windows, white reveals, porch, vents, flagpoles and pine follow the photographs. The mapped outline is 15.5 m wide, which with the documented area gives a depth of 9.2 m; what the outline holds beyond that is taken as a later annex and left open.',
  estimated: 'heights, amount of the lean, rear and right side, the marks on the board. The slogan over the porch and air conditioners are left out.',
});
