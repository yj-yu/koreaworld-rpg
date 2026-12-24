// Gamcheon Culture Village, Busan (감천문화마을): what stands around the painted houses.
//   The houses themselves are the city's own buildings (storeys: app-ext/korea-stream.js, paint: structs/hill-paint.js).
//   Here: blue water tanks and low parapets on the flat roofs, the parapet with a timber rail along the upper lane (감내2로), the stairs of the
//   alleys with painted risers, the child and the fox who sit on the parapet with their backs to the lane, the big fish put together from small
//   wooden fish, birds on the ridge of a few roofs, flower tubs.
//   Places: lanes, stairs, viewpoints and the statue from OpenStreetMap (ODbL). Estimates: which roof has a tank, sizes, colours, the wall that
//   carries the fish, the bird roofs. The child and the fox are own simple figures, not taken from any book picture.
import { rnd, walk } from './site-kit.js';
import { hillHome, VIEW } from '../structs/hill-paint.js';

const LANE = [[179115, 273988], [179117, 273973], [179112, 273960], [179112, 273952], [179114, 273946], [179119, 273934], [179125, 273928], [179133, 273921], [179141, 273915], [179149, 273911], [179165, 273907], [179169, 273904], [179178, 273893], [179185, 273882], [179185, 273863], [179189, 273836], [179193, 273831], [179202, 273828], [179219, 273825], [179224, 273815], [179230, 273801], [179234, 273789], [179248, 273775], [179253, 273771], [179260, 273768]];
const LANE2 = [[179263, 273772], [179283, 273795], [179291, 273808], [179302, 273828], [179316, 273852], [179326, 273868], [179328, 273880], [179331, 273893], [179343, 273922], [179348, 273952]];
// [width, painted risers, points, number of steps]. The first is the stairway to see the stars, 148 steps (OpenStreetMap), climbed on its treads
const STAIRS = [
  [1.8, 1, [[179215.6, 274058.2], [179204, 274052.7], [179189.5, 274047.9], [179179.6, 274045.9], [179168, 274041.2], [179155.8, 274038.5]], 148],
  [1.3, 1, [[179260.5, 273863.7], [179280.8, 273858], [179292.7, 273854.1], [179302.4, 273853.1], [179315.7, 273851.6]]],
  [1.2, 0, [[179244.4, 273882.9], [179235.9, 273876.7], [179227.8, 273869.6], [179222.9, 273868.4], [179220.9, 273863.1], [179213.6, 273856], [179207.3, 273850.3], [179202.4, 273844.6], [179190.4, 273834.5]]],
  [1.2, 0, [[179071.3, 273883.6], [179068.5, 273892], [179071.8, 273901], [179074.8, 273911.6], [179076.8, 273919.6]]],
];
export const CHILD = [VIEW.x, VIEW.z];
const PAINT = [0xe9a698, 0xefd08c, 0xa9d1ba, 0x9cc6dc, 0xd2bfdc, 0xf0e6c8, 0xefbb90, 0xafd8d6];
const FISHES = [0xd9583f, 0xe8a62c, 0x3f9b73, 0x2f80b5, 0x8a5fae, 0xf1e2b0, 0xe07b34, 0x2f9ea0];
const CEM = 0xb8b3a8, WOODR = 0x8a6242;

const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const TILES = ['358,547', '358,548'];
export function houses(sr) {
  const out = [];
  for (const k of TILES) for (const b of sr?.collider?.byChunk?.get?.(k) || []) {
    if (b.k !== 2 || b.tank || b.ledge || b.in || !b.pts || b.pts.length < 6) continue;
    const P = b.pts, n = P.length / 2; let x = 0, z = 0, A = 0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; x += P[i * 2]; z += P[i * 2 + 1]; A += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
    x /= n; z /= n; if (hillHome(x, z)) out.push({ P, n, x, z, A: Math.abs(A) / 2, cw: A > 0, top: b.top, ridge: b.ridge });
  }
  return out;
}

function tanks(K, H) {
  for (const h of H) {
    if (h.A < 18 || h.ridge || rnd(h.x, h.z) > .34) continue;
    const i = Math.floor(rnd(h.z, h.x) * h.n), x = h.x + (h.P[i * 2] - h.x) * .48, z = h.z + (h.P[i * 2 + 1] - h.z) * .48, big = h.A > 55, r = big ? .72 : .55;
    if (!inside(h.P, x, z)) continue;
    const v = rnd(h.x + 3, h.z), col = v < .72 ? 0x2f6fb8 : v < .88 ? 0x4a8fce : 0xd9d3bf;
    K.at(x, h.top, z, v * 6, () => { const close = Math.hypot(h.x - VIEW.x, h.z - VIEW.z) < 110; K.lathe(0, 0, [[r, .1], [r * .9, big ? 1.4 : 1.1]], col, { n: close ? 8 : 4, cap: true }); if (close) K.near(() => { K.box(0, 0, 0, r * 2.1, .16, r * 2.1, CEM); K.cyl(0, big ? 1.4 : 1.1, 0, r * .32, .1, 0x274f86, { n: 6 }); }); });
  }
}
function parapets(K, H, cx, cz, R) {
  for (const h of H) {
    if (h.ridge || h.A < 14 || h.n > 8 || Math.hypot(h.x - cx, h.z - cz) > R) continue;
    const t = rnd(h.x + 9, h.z), col = t < .4 ? 0xe6e1d5 : t < .6 ? 0xb9d8e4 : t < .8 ? 0xe9cf9a : 0xc9c3b6, hh = .32 + t * .3;
    for (let i = 0; i < h.n; i++) { const j = (i + 1) % h.n, a = [h.P[i * 2], h.top - .02, h.P[i * 2 + 1]], b = [h.P[j * 2], h.top - .02, h.P[j * 2 + 1]], L = Math.hypot(b[0] - a[0], b[2] - a[2]); if (L < .8) continue; K.at(0, 0, 0, 0, () => { const u = [a[0], a[1] + hh, a[2]], v = [b[0], b[1] + hh, b[2]]; if (h.cw) K.quad(b, a, u, v, col); else K.quad(a, b, v, u, col); }); }
  }
}
// seats a figure 1.25 m tall from the parapet up, +z is where it looks
export function child(K) {
  const SKIN = 0xe8bf9f, COAT = 0x3f8f8c, SCARF = 0xd8574a, HAIR = 0x6a4528, TROU = 0xe9e2cf, SHOE = 0x5a3b29;
  K.ball(0, .02, .02, .23, TROU, { n: 9, sy: .7, sx: 1.05 });
  for (const s of [-1, 1]) { K.tube([[s * .1, .08, .1], [s * .11, .1, .38], [s * .11, -.12, .45], [s * .11, -.32, .43]], t => .085 - t * .02, TROU, { n: 6 }); K.ball(s * .11, -.38, .49, .085, SHOE, { n: 6, m: 3, sz: 1.5, sy: .8 }); }
  K.lathe(0, 0, [[.27, .02], [.25, .16], [.2, .38], [.17, .52], [.09, .6]], COAT, { n: 10, sz: .82 });
  for (const s of [-1, 1]) { K.tube([[s * .17, .5, .02], [s * .27, .32, .04], [s * .25, .12, .1], [s * .2, .08, .2]], t => .062 - t * .014, COAT, { n: 6 }); K.ball(s * .19, .08, .23, .045, SKIN, { n: 6, m: 3 }); }
  K.lathe(0, 0, [[.13, .54], [.15, .6], [.13, .67], [.08, .68]], SCARF, { n: 9 });
  K.tube([[.05, .6, -.1], [.14, .56, -.2], [.26, .5, -.27], [.4, .5, -.3]], t => .055 - t * .02, SCARF, { n: 5 }); K.tube([[-.03, .6, -.12], [-.06, .42, -.2], [-.05, .24, -.23]], .045, SCARF, { n: 5 });
  K.ball(0, .86, .01, .19, SKIN, { n: 10, m: 6, sy: 1.05 });
  K.ball(0, .9, -.025, .205, HAIR, { n: 10, m: 6, sy: 1.02 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, q = .16; K.ball(Math.cos(a) * q, .97 + .05 * rnd(i, 3), Math.sin(a) * q - .03, .075, HAIR, { n: 5, m: 3 }); }
  K.ball(.02, 1.08, -.04, .09, HAIR, { n: 6, m: 3 });
}
export function fox(K) {
  const F = 0xc9743a, W = 0xeee3d2, D = 0x4b2f22;
  K.lathe(0, 0, [[.15, 0], [.16, .12], [.11, .3], [.07, .4]], F, { n: 8, sz: 1.15 });
  for (const s of [-1, 1]) K.tube([[s * .06, .24, .1], [s * .06, .1, .16], [s * .06, .01, .18]], .032, D, { n: 5 });
  K.ball(0, .24, .1, .075, W, { n: 6, m: 3, sy: 1.5 });
  K.ball(0, .48, .04, .11, F, { n: 8, m: 4, sy: .9 }); K.tube([[0, .47, .1], [0, .44, .23]], t => .055 - t * .04, W, { n: 6 }); K.ball(0, .445, .235, .018, 0x201a18, { n: 5, m: 2 });
  for (const s of [-1, 1]) { K.tri([s * .03, .56, .02], [s * .11, .54, .02], [s * .085, .7, 0], F); K.tri([s * .11, .54, -.02], [s * .03, .56, -.02], [s * .085, .7, 0], D); }
  K.tube([[0, .06, -.12], [.12, .05, -.26], [.28, .08, -.26], [.38, .16, -.18]], t => .05 + .05 * Math.sin(t * 2.6), F, { n: 6 }); K.ball(.4, .18, -.16, .05, W, { n: 5, m: 3 });
}
// outline of the big fish: half height at t 0 (nose) .. 1 (root of the tail)
const BODY = t => Math.sin(Math.PI * Math.min(1, t * 1.02) ** .72) * .5;
export function fish(K, L = 6.4, Hh = 2.5) {
  // small plank fish set like scales, front face +z
  const plank = (x, y, l, a, col) => K.at(x, y, 0, 0, () => { const c = Math.cos(a), s = Math.sin(a), q = (u, v, z = .05) => [u * c - v * s, u * s + v * c, z], h = l * .19; K.quad(q(-l * .5, 0), q(-l * .18, -h), q(l * .26, -h * .3), q(l * .26, h * .3), col, 0, [0, 0, 1]); K.tri(q(-l * .5, 0), q(l * .26, h * .3), q(-l * .18, h), col, 0, [0, 0, 1]); K.tri(q(l * .24, 0), q(l * .48, -h * .85), q(l * .48, h * .85), col, 0, [0, 0, 1]); });
  let k = 0; const l = .68, rows = 11;
  for (let r = 0; r < rows; r++) for (let x = -.5 + (r & 1) * .045; x < .5; x += .094) {
    const y = (r + .5) / rows - .5, t = x + .5; if (Math.abs(y) > BODY(t * .86 / .86) * .98 || t > .86) continue;
    plank(x * L * .86 - L * .02, y * Hh, l, (rnd(k, r) - .5) * .16, FISHES[Math.floor(rnd(k * 3.7, r + 5) * FISHES.length)]); k++;
  }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) plank(L * (.37 + .025 * i), s * (.1 + i * .17), l * .95, s * (.55 - i * .03), FISHES[(i + (s > 0 ? 3 : 0)) % FISHES.length]);
  K.at(-L * .335, Hh * .12, .06, 0, () => { for (const [r, z, c] of [[.17, .012, 0xf5f1e6], [.09, .024, 0x23262b]]) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = (i + 1) / 12 * 6.283; K.tri([0, 0, z], [Math.cos(a) * r, Math.sin(a) * r, z], [Math.cos(b) * r, Math.sin(b) * r, z], c, 0, [0, 0, 1]); } });
}
function bird(K, col) {
  K.ball(0, .42, 0, .2, col, { n: 7, m: 4, sz: 1.7, sy: .9 }); K.ball(0, .72, .26, .13, 0xe9c9ab, { n: 7, m: 4 }); K.ball(0, .77, .23, .135, 0x4a3a30, { n: 6, m: 3, lo: .45 });
  K.tube([[0, .5, .2], [0, .64, .25]], .06, col); K.tri([-.12, .42, -.3], [.12, .42, -.3], [0, .5, -.62], col); K.tri([.12, .42, -.3], [-.12, .42, -.3], [0, .5, -.62], col);
  for (const s of [-1, 1]) K.tube([[s * .07, 0, 0], [s * .07, .3, 0]], .018, 0x33302c, { n: 3 });
}

export const site = {
  id: 'gamcheon', x: 179205, z: 274000, show: 1000, near: 420,
  probes: [[179175, 273905], [179250, 273780], [179205, 274052], [179305, 273853], [179300, 273990]],
  sign: ({ streamer }) => TILES.reduce((n, k) => n + (streamer.collider?.byChunk?.get?.(k)?.length || 0), 0),
  ready: ({ streamer }) => TILES.every(k => streamer.collider?.byChunk?.get?.(k)?.length),
  *build(K, { ground, streamer }) {
    const H = houses(streamer), cells = new Map(), NONE = []; for (const h of H) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = (Math.floor(h.x / 14) + i) * 1e5 + Math.floor(h.z / 14) + j; cells.get(k)?.push(h) ?? cells.set(k, [h]); }
    const at = (x, z, pad = 0) => (cells.get(Math.floor(x / 14) * 1e5 + Math.floor(z / 14)) || NONE).some(h => Math.abs(h.x - x) < 14 && Math.abs(h.z - z) < 14 && [[0, 0], [pad, 0], [-pad, 0], [0, pad], [0, -pad]].some(([a, b]) => inside(h.P, x + a, z + b)));
    yield; tanks(K, H); yield;
    // upper lane: low painted wall and timber rail on the valley side wherever no house stands there
    let spot = null, best = 1e9; const free = [];
    for (const line of [LANE, LANE2]) {
      let run = null; const end = () => { run = null; };
      for (const [x, z, ux, uz, s] of walk(line, 2)) {
        const y = ground(x, z), l = ground(x - uz * 9, z + ux * 9), r = ground(x + uz * 9, z - ux * 9), sd = l < r ? 1 : -1, nx = -uz * sd, nz = ux * sd, o = 3.3, px = x + nx * o, pz = z + nz * o;
        if (y - Math.min(l, r) < 1.2 || at(px, pz, .9) || at(px + nx * 2, pz + nz * 2)) { end(); continue; }
        const g = Math.min(ground(px, pz), ground(px + nx * .6, pz + nz * .6)), top = Math.max(y, ground(px, pz)) + .72, p = { x: px, z: pz, nx, nz, top, g: g - .6, s, y };
        if (run && run.sd === sd && Math.hypot(px - run.x, pz - run.z) < 4) {
          const a = run, col = PAINT[Math.floor(s / 6) % PAINT.length], w = .17;
          const c = (q, k, h) => [q.x + q.nx * w * k, h, q.z + q.nz * w * k], f = sd > 0;
          const face = (A, B, C, D, cc) => f ? K.quad(A, B, C, D, cc) : K.quad(B, A, D, C, cc);
          face(c(p, -1, p.g), c(a, -1, a.g), c(a, -1, a.top), c(p, -1, p.top), col); face(c(a, 1, a.g), c(p, 1, p.g), c(p, 1, p.top), c(a, 1, a.top), 0xc9c4b8);
          face(c(p, -1, p.top), c(a, -1, a.top), c(a, 1, a.top), c(p, 1, p.top), 0xd8d3c6);
          p.wall = 1; free.push([a, p]);
          K.solid([[a.x - a.nx * w, a.z - a.nz * w], [p.x - p.nx * w, p.z - p.nz * w], [p.x + p.nx * w, p.z + p.nz * w], [a.x + a.nx * w, a.z + a.nz * w]], Math.min(a.top, p.top));
          const d = Math.hypot((a.x + p.x) / 2 - CHILD[0], (a.z + p.z) / 2 - CHILD[1]); if (d < best) { best = d; spot = { x: (a.x + p.x) / 2, z: (a.z + p.z) / 2, y: (a.top + p.top) / 2, nx: p.nx, nz: p.nz, a, p }; }
        }
        run = { ...p, sd };
      }
    }
    yield; K.near(() => parapets(K, H, VIEW.x + 40, VIEW.z + 35, 100)); yield;
    K.near(() => {
      for (const [a, p] of free) {
        if (spot && (a === spot.a || Math.hypot(a.x - spot.x, a.z - spot.z) < 4.5)) continue; // the figures sit in a gap of the rail
        for (const h of [.44]) K.tube([[a.x, a.top + h, a.z], [p.x, p.top + h, p.z]], h > .5 ? .05 : .035, WOODR, { n: 4 });
        K.box(p.x, p.top, p.z, .1, .56, .1, WOODR);
      }
      if (spot) K.at(spot.x, spot.y, spot.z, Math.atan2(spot.nx, spot.nz), () => { K.at(.1, .1, .02, 0, () => child(K), 1.3); K.at(-.85, 0, 0, .25, () => fox(K), 1.25); });
    });
    yield; K.near(() => {
      // stairs
      for (const [w, paint, line, n = 0] of STAIRS) K.stairs(ground, line, { w, n, riser: paint ? PAINT : 0x918d84, rail: 0x5d7f93, lift: .1, wide: true, walk: n > 0 });
      // birds with human faces watch from roofs above the lane (estimated spots)
      H.filter(h => !h.ridge && h.A > 25 && Math.hypot(h.x - 179262, h.z - 273790) < 75).sort((a, b) => b.top - a.top).slice(0, 7).forEach((h, i) => K.at(h.x + (h.P[0] - h.x) * .8, h.top + .3, h.z + (h.P[1] - h.z) * .8, rnd(i, 4) * 6, () => bird(K, [0x7a8fa8, 0xb07a5c, 0x8fa07a][i % 3]), 1.2));
    });
    this.spot = spot; yield;
    // the fish on its own wall beside the lane, where nothing stands between it and the walkers
    let seat = null, score = -1e9;
    for (const line of [LANE, LANE2]) for (const [x, z, ux, uz] of walk(line, 1.5)) for (const q of [-4.2, 4.2]) {
      const nx = -uz, nz = ux, wx = x + nx * q, wz = z + nz * q, d = Math.hypot(x - VIEW.x, z - VIEW.z); if (d < 16 || -d < score) continue;
      let ok = true; for (let t = -4; t <= 4 && ok; t += 2) for (let r = 0; r <= 1.6 && ok; r += .4) ok = !at(wx + ux * t - nx * q * r, wz + uz * t - nz * q * r, .5);
      const y = ground(x, z), rise = ground(wx, wz) - y; if (!ok || rise < -1.4 || Math.abs(ground(wx + ux * 3.6, wz + uz * 3.6) - ground(wx - ux * 3.6, wz - uz * 3.6)) > 1.6) continue;
      score = -d; seat = [wx, wz, Math.atan2(-nx * q, -nz * q), Math.max(y, ground(wx, wz))];
    }
    yield; if (seat) K.at(seat[0], seat[3], seat[1], seat[2], () => { K.box(0, -1.8, -.15, 7.4, 5.3, .3, 0xeae6da); K.box(0, 3.5, -.15, 7.6, .12, .42, 0xd9d4c8, { skip: '' }); K.near(() => K.at(0, 1.85, 0, 0, () => fish(K, 6.4, 2.3))); K.block(0, -.15, 7.4, .3, 3.5); });
    this.fishAt = seat;
  },
};
