// The banks of one rebuild of the rail mesh (props-ext/railways.js): heights for every piece, their sides and collision.
import { createCrossingTable } from './table.js';
import { network, placesNear } from './network.js';
import { raise } from './raise.js';
import { drawSide, FOOT } from './shape.js';
import { blocksOf, createSolids } from './solids.js';
const { hypot, max, min } = Math;
const LIFT = .25, SEEN = .35, DROP = 1.2, NEAR = 1000; // LIFT: bed over the ground (KR_LIFT of railways.js). SEEN: a lower bank is only ballast. DROP: a hillside this far below the bed gets one too, within NEAR metres
const PLATFORM = 9, SHARE = 400, LEVEL = .5; // metres from a platform that stay on the ground, places between two looks at the clock

export function createRailBanks({ url, onReady, collider = () => null }) {
  let seen = null, net = null, Y = null, blocks = [], X = 0, Z = 0;
  const table = createCrossingTable(url, () => { if (seen) onReady?.(); }), solids = createSolids(collider);
  // Height of the bed d metres along a piece, NaN without one
  const linkAt = (way, d) => { let lo = 1, hi = way.D.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (way.D[m] < d) lo = m + 1; else hi = m; } return lo; };
  const levelAt = (way, d) => {
    const lo = linkAt(way, d);
    const a = Y[way.ids[lo - 1]], b = Y[way.ids[lo]], t = (d - way.D[lo - 1]) / (way.D[lo] - way.D[lo - 1] || 1);
    return a + (b - a) * max(0, min(1, t));
  };
  const nodeAt = (way, d) => { const k = linkAt(way, d); return way.ids[d - way.D[k - 1] < way.D[k] - d ? k - 1 : k]; };
  // [left, right]: metres to the middle between this track and the one beside it on the same bank, 0 without one
  const between = (way, s, nx, nz) => {
    const i = nodeAt(way, s[4]), j = net.N[i].beside, out = [0, 0];
    if (j < 0 || net.N[j].deck || Math.abs(Y[j] - Y[i]) > LEVEL) return out;
    const off = (net.N[j].x - net.N[i].x) * nx + (net.N[j].z - net.N[i].z) * nz;
    out[off < 0 ? 0 : 1] = Math.abs(off) / 2 + .1;
    return out;
  };
  // The line stops here in the track data: the bank gets an end wall
  const dead = i => net.E[i].filter((_, k, L) => k % 2 && L[k] > 0).length < 2;
  return {
    // pieces: the regional ground tracks near by. gnd(x, z): terrain. platforms: [[ax, az, bx, bz], ...] edges of the ones on the
    // ground. held(p, d): height a cutting gives the track d metres along piece p, or null. Yields to keep a frame short.
    *begin(x, z, r, pieces, gnd, platforms = [], held = () => null) {
      net = Y = null; blocks = [];
      if (!pieces.length) return;
      seen = true; X = x; Z = z;
      const cross = table.near(x, z, r + 600); if (!cross) return;
      const web = yield* network(pieces), { N, E, at } = web, base = new Float64Array(N.length), fixed = new Float64Array(N.length).fill(NaN); yield;
      for (let i = 0; i < N.length; i++) {
        const n = N[i], nx = n.v * 2.3, nz = -n.u * 2.3, h = max(gnd(n.x, n.z), gnd(n.x - nx, n.z - nz), gnd(n.x + nx, n.z + nz));
        base[i] = Number.isFinite(h) ? h + LIFT : NaN;
        if (n.road) { fixed[i] = base[i]; n.stay = true; }
        if (i % SHARE === SHARE - 1) yield;
      }
      const near = placesNear(N);
      for (const c of cross) for (const i of near(c.x, c.z, c.r)) if (N[i].ground) { fixed[i] = base[i]; N[i].stay = true; }
      for (const [ax, az, bx, bz] of platforms) for (const i of near(ax, az, PLATFORM, bx, bz)) if (N[i].ground) fixed[i] = base[i];
      yield;
      for (const [p, way] of at) way.ids.forEach((i, k) => { const y = held(p, way.D[k]); if (y != null) fixed[i] = y; });
      yield; Y = yield* raise(base, fixed, E); net = web;
    },
    // Level that a bridge meets at one end of piece p, where another piece comes up on a bank. NaN without one.
    end(p, last) { const way = net?.at.get(p); if (!way) return NaN; const i = way.ids[last ? way.ids.length - 1 : 0]; return net.N[i].ground ? Y[i] : NaN; },
    // S: the drawn points of piece p [x, z, y, state, metres, ...]. Lifts them, and notes for shape.js the ground
    // beside it (.bank), whether that makes it a bank (.high), the next track (.twin) and an open end (.cap)
    lift(S, p, gnd) {
      const way = net?.at.get(p); if (!way) return;
      S.forEach((s, i) => {
        if (s[3] === 1) return;
        const y = levelAt(way, s[4]), up = y > s[2] ? y - s[2] : 0; s[2] += up;
        if (up < SEEN && hypot(s[0] - X, s[1] - Z) > NEAR) return;
        const a = S[max(0, i - 1)], b = S[min(S.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l;
        s.bank = [gnd(s[0] - nx * FOOT, s[1] - nz * FOOT), gnd(s[0] + nx * FOOT, s[1] + nz * FOOT)];
        s.high = up >= SEEN || s[2] - min(...s.bank) > DROP && !net.N[nodeAt(way, s[4])].stay;
        s.twin = between(way, s, nx, nz);
        s.cap = i === 0 && dead(way.ids[0]) || i === S.length - 1 && dead(way.ids.at(-1));
      });
    },
    // After every other change of S: what people bump into
    solid(S) { blocks.push(...blocksOf(S)); },
    side: drawSide,
    show(extra) { if (extra) blocks.push(...extra); solids.show(blocks); },
    close() { net = Y = null; blocks = []; solids.show([]); },
    get count() { return blocks.length; },
  };
}

// Foot of a mast beside a track: on the ground, down in a cutting, or up on the shoulder of a bank.
export const mastFoot = (ground, track) => track == null ? ground : track > ground + 1 ? track - .3 : min(ground, track);
