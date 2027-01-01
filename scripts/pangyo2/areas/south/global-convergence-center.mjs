// Seongnam Global Convergence Center, 46 Dallaenae-ro: 8 storeys above ground, 3 below, 36,617 m2, finished 2022.
// Plan: mapped outline (OpenStreetMap, ODbL). The hanging glass corner over the public way, the upright fins, the broad stair and the round
// columns follow the architect's photographs of the finished building (looked at, not copied). Storey heights and levels are estimated.
import { along, offset, groundSpan, parapet, fin, GLASS } from '../../site.mjs';
import { finned, shopfront, columns, planter, solar, plant } from '../../facades.mjs';
import { upright, climb } from './parts.mjs';

const G = 59.6, Q = 64.4, H = 4.25, ROOF = Q + 7 * H, SOFFIT = Q + 4 * H, CROWN = ROOF - H, DARK = 0x353c40, STONE = 0xc6c8c6;
const W = [10284.4, 17478.6], S = [10326.7, 17507], SE = [10363.8, 17502.3], NE = [10373.3, 17447.7], NW = [10350, 17443.7];
const J = [[10346.8, 17462], [10348.6, 17469.7], [10342, 17491.6]], K = [[10328.5, 17487.7], [10333.6, 17468.7], [10332.8, 17465.1], [10325.7, 17460.2], [10329.4, 17454.7]], N = [10310.1, 17442];
const M = along(S, SE, .42);
export const lot = [W, S, SE, NE, [10373.9, 17444], [10352.8, 17438.5], [10329.4, 17454.7], N].map(p => [...p]);

export function build(a) {
  const west = [W, S, ...K, N], east = [M, SE, NE, NW, ...J];
  const low = e => { const p = e.p(e.len / 2, 0), l = e.p(0, 0), r = e.p(e.len, 0); return Math.min(...[p, l, r].map(v => a.ground(v[0] + a.X, v[2] + a.Z))) - 2; };
  const street = (e, o = -.4) => shopfront(a, e, { low: low(e), top: Q + .4, o, bay: 4, head: .6, wall: STONE, lit: .65 });
  const frame = (e, s0, s1, y0, y1) => { // glass box in a dark reveal
    finned(a, e, { s0, s1, y0, floors: Math.round((y1 - y0) / H), h: (y1 - y0) / Math.round((y1 - y0) / H), bay: 1.5, band: .3, fins: false, proud: .04, wall: 0x8fa3ad, glass: 0x466a7b, lit: .22 });
    fin(a.b, e, s0, s1, a.up(y1) - .5, a.up(y1) + .2, 0, .5, DARK);
  };
  const yard = (e, y1) => finned(a, e, { y0: Q, floors: Math.round((y1 - Q) / H), h: H, bay: 2, band: .5, fins: false, proud: .05, wall: 0xb4bfc4, glass: 0x3f5868, lit: .24 });
  a.walls(west, (e, i) => {
    const n = e.len;
    if (i === 0) { // toward the hill road
      upright(a, e, { s1: n - 13.5, y0: Q, y1: ROOF, h: H }); upright(a, e, { s0: n - 13.5, y0: Q, y1: SOFFIT, h: H }); upright(a, e, { s0: n - 13.5, y0: CROWN, y1: ROOF, h: H });
      frame(e, n - 13.5, n, SOFFIT, CROWN); fin(a.b, e, n - 13.9, n - 13.4, a.up(SOFFIT), a.up(CROWN), 0, .5, DARK); street(e);
    } else if (i === 1) { upright(a, e, { y0: Q, y1: SOFFIT, h: H }); street(e, -3); }
    else if (i === west.length - 1) { upright(a, e, { y0: Q, y1: ROOF, h: H }); street(e, 0); }
    else if (i === west.length - 2) { upright(a, e, { y0: Q, y1: CROWN - 4, h: H }); upright(a, e, { y0: CROWN, y1: ROOF, h: H }); frame(e, 0, n, CROWN - 4, CROWN); street(e, 0); }
    else { yard(e, ROOF); street(e, 0); }
  });
  a.walls(east, (e, i) => {
    const n = e.len;
    if (i === 0 || i === 1) { upright(a, e, { y0: Q, y1: ROOF, h: H }); street(e); }
    else if (i === 2) { upright(a, e, { s1: n - 7, y0: Q, y1: ROOF, h: H }); upright(a, e, { s0: n - 7, y0: Q, y1: SOFFIT, h: H }); upright(a, e, { s0: n - 7, y0: CROWN, y1: ROOF, h: H }); frame(e, n - 7, n, SOFFIT, CROWN); street(e, 0); }
    else if (i === east.length - 1) { yard(e, SOFFIT); street(e, 0); }
    else { yard(e, ROOF); street(e, 0); }
  });
  // Three storeys hang over the public way.
  const over = [S, M, J[2], K[0]];
  a.walls(over, (e, i) => {
    if (i === 0) { frame(e, 0, e.len, SOFFIT, CROWN); upright(a, e, { y0: CROWN, y1: ROOF, h: H }); fin(a.b, e, e.len - .5, e.len, a.up(SOFFIT), a.up(CROWN), 0, .5, DARK); }
    if (i === 2) finned(a, e, { y0: SOFFIT, floors: 3, h: H, bay: 1.8, band: .5, fins: false, proud: .05, wall: 0xb4bfc4 });
  });
  a.slab(over, SOFFIT, 0x6f777a, { down: true });
  a.slab(west, Q + .4, STONE, { down: true });
  const plan = [W, S, SE, NE, NW, ...J, ...K, N];
  parapet(a.b, a.ring(plan), a.up(ROOF), .6, 0xc2c9cc, 0x96968f);

  // The way: broad stair from the crossing up to the yard, which meets the path from the north.
  const foot = along(S, M, .5), head = along(K[0], J[2], .5), up = along(foot, head, .75);
  const start = along(foot, head, .12); climb(a, start, up, a.ground(...start), Q, 9.5, 55);
  a.slab([along(K[0], J[2], .02), along(K[0], J[2], .98), J[1], J[0], NW, K[4], K[3], K[1]], Q, 0xb2aea4);
  a.slab([along(up, head, 0, 6.6), along(up, head, 0, -6.6), J[2], K[0]], Q, 0xb2aea4);
  planter(a, [10337.5, 17484], [10340.8, 17470], Q, { w: 2 }); planter(a, [10338, 17460], [10340, 17450], Q, { w: 2 });
  const post = t => { const p = along(S, K[0], t, 0), m = along(over[0], over[1], .5); return [p[0] + (m[0] - S[0]) * .1 - .6, p[1] + (m[1] - S[1]) * .1]; };
  columns(a, [post(.05), post(.36), post(.67)], G - 1.5, Q + .4, .6, 0xe6e6e3);
  // Glass lobby that steps into the yard.
  const lobby = [J[0], J[1], [10343.5, 17468.6], [10342.6, 17462.6]];
  a.walls(lobby, (e, i) => { if (i) { e.quad(a.b, 0, e.len, a.up(Q), a.up(Q) + 7, 0, 0x7f98a3, GLASS); for (let s = 0; s <= e.len; s += e.len / Math.max(1, Math.round(e.len / 1.8))) fin(a.b, e, Math.max(0, s - .06), Math.min(e.len, s + .06), a.up(Q), a.up(Q) + 7, 0, .1, 0xc9d0d3); } }); a.slab(lobby, Q + 7, 0xc9d0d3);

  solar(a, [10322, 17492], [10297, 17475], ROOF, { rows: 3 }); solar(a, [10357, 17493], [10363.5, 17455], ROOF, { rows: 2 });
  for (const [x, z, w, l, h] of [[10316, 17466, 9, 12, 3.2], [10350, 17484, 6, 12, 3.4]]) { const [u, v] = a.at([x, z]); plant(a.L, u, v, a.up(ROOF), w, l, h, 0x7d868a); }

  const yards = [[along(up, head, 0, 6.6), along(up, head, 0, -6.6), J[2], K[0]], [K[0], J[2], J[1], K[1]], [K[1], J[1], J[0], K[4]], [K[4], J[0], NW]];
  for (const r of yards) { a.mass(r, 56, Q, STONE, { box: false }); a.floor(r, Q); }

  const top = ROOF + .6, HEX = 0x93a5b0, base = r => groundSpan(r)[0] - 3;
  for (const r of [[W, S, K[0], N], [N, K[0], K[1], K[2]], [N, K[3], K[4]], [M, SE, NE, J[2]]]) a.mass(r, base(r), top, HEX);
  // The upper wall steps back around the entrance and the lower glass lobby.
  const wing = [J[2], NE, NW, J[0]];
  a.mass(wing, base(wing), top, HEX, { roof: Q });
  a.cap([...wing, J[1]], Q, ROOF);
  a.cap(lobby, Q, Q + 7);
  a.mass(over, SOFFIT, top, HEX, { open: true });
  return { h: top - G };
}
