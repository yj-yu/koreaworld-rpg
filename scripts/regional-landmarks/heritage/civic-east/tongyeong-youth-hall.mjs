// Hall of the former Tongyeong Youth League (1923): a plain two-storey brick block on a slope, nine upright windows a floor, a dark
// boarded eave and a low red hipped roof with a short ridge. Undecorated on purpose; the brick work and the windows are the design.
import { addBox, addStrut, bar, jitter, panel, shade } from '../../../lib/honam-kit.mjs';
import { wall } from '../modern-west/parts-walls.mjs';
import { row } from '../modern-west/parts-openings.mjs';
import { downpipe, palm, plaque, shrub } from '../modern-west/parts-yard.mjs';
import { spread } from '../schools-west/parts-walls.mjs';
import { COVER, hip } from '../modern-east/parts-roofs.mjs';
import { anchor, publish, sides, start } from './parts-site.mjs';

const k = start(23), b = k.b, X = 9.35, Z = 5.3, YARD = -1.1, BASE = YARD + .95, TOP = 6.45, EAVE = 6.95, BRICK = 0x93503c, WHITE = 0xe3e2da, DARK = 0x3a302a;
const S = sides(-X, X, -Z, Z), F = S.front, brick = { hex: BRICK, row: .34, run: 1.7, amount: .08 };
const win = { w: .92, cols: 2, rows: 2, meet: .52, frame: WHITE, depth: .14, lit: .3, lintel: { h: .24, lap: .04, out: .012, hex: shade(BRICK, .84) }, sill: { h: .13, lap: .06, out: .07, hex: shade(BRICK, .6) } };
const HIGH = { ...win, y: 4.05, h: 1.95 }, LOW = { ...win, y: YARD + 1.55, h: 1.75 }, SMALL = { ...win, y: 1.75, h: 1.0, meet: 0 };
const nine = spread(-X + .15, X - .15, 9), five = spread(-Z + .3, Z - .3, 5);

// ---- brick block; the lower floor of the rear stands in the slope and has only a few small windows ----
wall(b, F, -X, X, BASE, TOP, [...row(nine, HIGH), ...row(nine.filter(u => Math.abs(u) > 1), LOW)], brick);
wall(b, S.back, -X, X, .3, TOP, [...row(nine, HIGH), ...row([nine[4], nine[6], nine[7]], SMALL)], brick);
for (const f of [S.left, S.right]) wall(b, f, -Z, Z, BASE, TOP, [...row(five, HIGH), ...row(five.slice(1, 4), { ...SMALL, y: 1.55 })], brick);
for (const [f, L] of [[F, X], [S.back, X], [S.left, Z], [S.right, Z]]) {
  bar(b, f, -L - .05, L + .05, -4.6, f === S.back ? .3 : BASE, -.1, .07, 0xb9b5aa);
  // Two courses of dark brick between the floors, dark boards from the wall head to the eave.
  bar(b, f, -L, L, 3.3, 3.38, 0, .03, shade(BRICK, .75)); bar(b, f, -L - .02, L + .02, TOP, EAVE + .1, -.05, .06, DARK);
  const n = Math.round(L / .55); for (let i = 0; i <= n; i++) { const u = -L + 2 * L * i / n; bar(b, f, u - .05, u + .05, TOP + .12, TOP + .34, .06, .6, shade(DARK, 1.25)); }
}
const roof = hip(k, { X, Z, top: EAVE, pitch: .43, over: .72, cover: { ...COVER.slate, step: 1.007, rows: 1, round: .02, lo: '#8c322a', hi: '#97392f', ridge: '#7d2b25', under: '#4a3d33', edge: '#5b2620', rw: .14, rh: .05 } });
for (const [f, U] of [[F, [-X + .3, -1.02, X - .3]], [S.back, [-X + .3, .98, X - .3]], [S.left, [.98]], [S.right, [.98]]]) for (const u of U) {
  const y0 = f === F && u === -1.02 ? 2.95 : f === S.back ? 1 : -.4; downpipe(b, f, u, y0, TOP - .1, WHITE); addStrut(b, f(u, TOP, .1), f(u, roof.eave, .72), .05, WHITE);
}

// ---- entrance: aluminium and glass box under a flat canopy, its painted board without the lettering, a concrete ramp ----
{
  const W = 1.45, D = 2.1, H = YARD + 2.65, ALU = 0xb9bfc1, at = sides(-W, W, Z, Z + D), Y = YARD + .18;
  addBox(b, -1.9, 1.9, -4.4, Y, Z, Z + D + .3, 0xb3aea2); b.pushQuad(0, [-1.7, YARD - .35, Z + D + 2.4], [1.7, YARD - .35, Z + D + 2.4], [1.7, Y, Z + D + .3], [-1.7, Y, Z + D + .3], 0xbcb7aa);
  for (const s of [-1, 1]) { const q = [[s * 1.7, -4, Z + D + 2.4], [s * 1.7, -4, Z + D + .3], [s * 1.7, Y, Z + D + .3], [s * 1.7, YARD - .35, Z + D + 2.4]]; b.pushQuad(0, ...(s > 0 ? q : q.reverse()), 0xa39e92); }
  for (const [f, a, c, n] of [[at.front, -W, W, 4], [at.right, -Z - D, -Z, 3], [at.left, Z, Z + D, 3]]) {
    panel(b, f, a, c, Y, H, -.05, 0x7e8f94, f === at.front ? 2 : 1);
    for (let i = 0; i <= n; i++) { const u = a + (c - a) * i / n; bar(b, f, u - .035, u + .035, Y, H, -.05, .02, ALU); }
    for (const y of [Y + .05, Y + .95, H - .5, H - .04]) bar(b, f, a, c, y - .035, y + .035, -.05, .015, ALU);
  }
  addBox(b, -2.05, 2.05, H, H + .14, Z, Z + D + .45, 0xc9c8c0, 0, { bottom: true }); addBox(b, -1.95, 1.95, H + .14, H + .42, Z, Z + D + .3, WHITE);
  bar(b, F, -1.85, 1.85, H + .42, H + 1.4, D + .1, D + .2, 0x28408c); addBox(b, -1.85, 1.85, H + .42, H + 1.4, Z + D + .05, Z + D + .1, 0x8a8f94);
  for (const [y, a, n] of [[H + 1.03, -1.55, 7], [H + .6, -.85, 8]]) for (let i = 0; i < n; i++) { const u = a + i * .32; for (const [p, q, r, s] of [[0, .2, 0, .045], [0, .2, .1, .145], [.08, .125, 0, .24], [0, .2, .2, .24]]) panel(b, F, u + p, u + q, y + r, y + s, D + .215, 0xe9ecef); }
  for (const s of [-1, 1]) addStrut(b, [s * 1.2, H + 1.38, Z + D + .08], [0, H + 1.75, Z + .05], .03, ALU);
  bar(b, F, -.95, .95, BASE, H, -.05, .02, 0x5e6668);
}

// ---- planting along the front: two windmill palms, dark shrubs, stone kerb ----
for (const s of [-1, 1]) {
  addBox(b, s < 0 ? -X : 2.1, s < 0 ? -2.1 : X, -4.4, YARD - .02, Z, Z + 2.1, 0x6a5a45);
  for (let i = 0; i < 6; i++) { const a = 2.1 + i * (X - 2.1) / 6, c = a + (X - 2.1) / 6 - .02; addBox(b, s < 0 ? -c : a, s < 0 ? -a : c, -4.4, YARD + .14, Z + 2.1, Z + 2.3, jitter(b, 0xa9a498, .1)); }
  palm(b, s * 3, Z + 1.35, 3.1, YARD); palm(b, s * 3.35, Z + 1.7, 1.5, YARD);
  for (const [u, r] of [[4.6, .75], [6, .9], [7.6, .8], [8.7, .55]]) shrub(b, s * u, Z + 1.2, r, YARD - .15, u > 7 ? 0x344b2c : 0x3f5a30, Math.round(u * 5 + s));
}
plaque(b, 2.7, Z + 3.2, YARD - .35);

const MAP = -.4786;
await publish(k, {
  id: 'tongyeong-youth-hall', town: 'tongyeong', record: '79-0000360000000-38', name: '구 통영청년단 회관', en: 'Former Tongyeong Youth League Hall',
  ...anchor([34.847034, 128.421568], MAP, [0, -.1], MAP + Math.PI / 2),
  footprint: [[-10.2, -6.1], [10.2, -6.1], [10.2, 7.7], [-10.2, 7.7]],
  coll: [[-X, X, -Z, Z, 8.5], [-1.45, 1.45, Z, Z + 2.1, 1.6]],
  documented: 'Hall of 1923, paid for by the townspeople after the March First Movement: two storeys, 396.7 m2 in all, symmetrical with the entrance in the middle, upright windows in rows on both floors, hardly any ornament. Outline and heading from the regional map; the walls stand .65 m inside it, which gives the documented area.',
  estimated: 'the front to the south-east (the lower side of the slope), heights, windows of the ends and of the lower floor at the back, which stands in the slope. The glass porch, the board without its text and the palms follow the photographs of the record.',
});
