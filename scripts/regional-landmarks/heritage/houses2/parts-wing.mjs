// A range of a house: post and beam frame, rooms filled bay by bay, an outer floor behind the front columns, a tiled roof whose
// ends are hipped, gabled or run into the next range.
import { column, sides as faces } from '../halls-south/parts-hall.mjs';
import { tileRoof } from './parts-roof.mjs';
import { deck, hollow } from '../houses/parts-floor.mjs';
import { mortarTips } from '../churches-east/parts-hanok.mjs';
import { C, quad } from './parts-site.mjs';

const LOOK = { course: 0.66, rear: 1.2, rafters: 1.05, lift: 0.36, split: 0.44 }, SPARE = { course: 0.95, rear: 1.5, rafters: 0, plain: true };

/** Tie beam, white strip and plate on the outer face of every side; what hall() of halls-south draws, without the faces nobody sees. */
export function frame(f, { bx, bz, y, H, B, zone, over, flat }) {
  const S = faces(f, bx, bz), top = y + H, plate = top + B;
  for (const { f: g, d, half } of Object.values(S)) {
    g.box(-half - 0.14, half + 0.14, top - 0.34, top, d - 0.1, d + 0.1, C.timber, { skip: flat ? 'ntbew' : 'nt', low: 0.7 });
    quad(g, -half, half, top, plate, d - 0.03, g.v(zone, 0.04).map(m => m * 0.7)); g.box(-half - 0.1, half + 0.1, plate - 0.02, plate + 0.22, d - 0.1, d + 0.12, C.timber, { skip: 'ntew', low: 0.7 });
  }
  return { S, X: S.s.half, Z: S.e.half, top, plate, eave: plate + 0.4 - over * 0.12 };
}

/**
 * x, z, turn: middle of the range and the way it faces. y: top of its base, up: floor over the base, H: column height.
 * bx, bz: bays from left to right and from back to front. s, n: fillings from left to right as seen from outside, e, w: from back to front (null stays open).
 * porch: { s: [first, last] } bays of a side whose wall stands one bay (bz) back behind an open floor; under(f, x0, x1, y0, y1) fills below it.
 * ends, out: kind and overhang of the roof at the left and right end, a 'joint' runs into the finished wings of into. round, posts: round or many sided posts before an outer floor. mortar: sides whose tile rows end in white
 * balls. spare: a coarser roof without rafters, for ranges seen in passing. Returns the levels, the frame f and the roof.
 */
export function wing(s, { x = 0, z = 0, turn = 0, y = 0.4, up = 0.42, H = 2.6, bx, bz, ends = ['hip', 'hip'], over = 1.05, out = [over, over], rise = null, r = 0.12, round = false, posts = 6, B = 0.2, zone = '#d9cdb4', porch = {}, under = null, deckHex = '#80654a', solid = true, into = [], mortar = '', spare = false, look = {}, skipCol, stone = C.stoneHi, inner = zone, ...sides }) {
  const f = s.k.at(x, z, turn), h = frame(f, { bx, bz, y, H, B, zone, over, flat: spare && !Object.keys(porch).length }), fl = y + up, head = y + H - 0.34;
  const xs = h.S.s.P, zs = h.S.w.P, open = (i, j) => (porch.s && j === zs.length - 1 && i >= porch.s[0] && i <= porch.s[1] + 1) || (porch.n && !j && xs.length - 2 - i >= porch.n[0] - 1 && xs.length - 2 - i <= porch.n[1]);
  xs.forEach((a, i) => zs.forEach((b, j) => { // round posts stand free before an outer floor, square ones in the walls
    if ((i && j && i < xs.length - 1 && j < zs.length - 1) || skipCol?.(i, j)) return;
    const free = open(i, j); if (free && stone) f.box(a - r * 1.7, a + r * 1.7, y - 0.05, y + 0.12, b - r * 1.7, b + r * 1.7, stone, { amt: 0.14, low: 0.8 });
    if (spare && !free && i && i < xs.length - 1) quad(f.at(a, b, j ? 0 : Math.PI), -r * 0.85, r * 0.85, y, y + H, r * 0.8, C.timber); // flat post in a wall
    else if (free && round) column(f, a, b, y, H, { r, n: posts, stone: null, foot: 0.1 });
    else f.box(a - r * 0.85, a + r * 0.85, y, y + H, b - r * 0.85, b + r * 0.85, C.timber, { skip: 'tb' + (free ? '' : (i ? '' : 'e') + (i < xs.length - 1 ? '' : 'w') + (j ? 'n' : 's') + (j && j < zs.length - 1 ? 's' : '')), low: 0.8 });
  }));
  for (const q of 'senw') {
    const F = h.S[q], list = sides[q], P = porch[q], back = P ? (q === 's' ? bz.at(-1) : bz[0]) : 0;
    if (list) for (let i = 0, n = F.P.length - 1; i < n; i++) {
      const at = m => list[(q === 'e' ? n - 1 - m : m) % list.length], recessed = m => !!P && m >= P[0] && m <= P[1], g = at(i), first = i, deep = recessed(i);
      while (g?.merge && i + 1 < n && at(i + 1) === g && recessed(i + 1) === deep) i++; // plain bays side by side share one face behind their posts
      g?.(F.f.at(0, F.d - (deep ? back : 0)), F.P[first] + r * 0.8, F.P[i + 1] - r * 0.8, deep ? fl : y + 0.02, head);
    }
    if (!P) continue;
    const v = F.f, a = F.P[P[0]], b = F.P[P[1] + 1], w = F.d - back, n = P[1] - P[0];
    deck(v, [a, b], [w, F.d + 0.16], fl, { t: 0.13, hex: deckHex, gap: 0.8, edges: 's' });
    if (under) for (let i = P[0]; i <= P[1]; i++) under(v.at(0, F.d - 0.02), F.P[i] + r, F.P[i + 1] - r, y, fl - 0.13); else hollow(v, a, b, y, fl, w + 0.3);
    for (let i = 0; i <= n + 1; i++) v.box(F.P[P[0] + i] - r * 0.7, F.P[P[0] + i] + r * 0.7, fl, h.top, w - 0.02, w + 0.07, C.timber, { skip: 'nbt' });
    v.poly([[a, h.top - 0.02, w], [b, h.top - 0.02, w], [b, h.top - 0.02, F.d], [a, h.top - 0.02, F.d]], '#7d6a52'); quad(v, a, b, head, h.top, w + 0.01, v.v(inner, 0.03).map(m => m * 0.8));
    [[P[0], a, 1], [P[1] + 1, b, -1]].forEach(([i, at, t]) => { if (i && i < F.P.length - 1) quad(v.at(at, 0, t * Math.PI / 2), t > 0 ? -F.d : w, t > 0 ? -w : F.d, y, h.top, 0.02, inner); });
  }
  const a = -h.X - out[0], b = h.X + out[1], shape = { ...LOOK, ...(spare && SPARE), ...look };
  const roof = tileRoof(f, { a, b, ends, Z: h.Z, over, end: Math.max(0.35, Math.min(...out)), plate: h.plate, rise: rise ?? 0.62 * (h.Z + over), ...shape, ...(into.length && { clip: clear(f, into) }) });
  for (const q of mortar) { const e = q === 's' || q === 'n', [L, d] = e ? [(b - a) / 2, roof.EZ] : [roof.EZ, (b - a) / 2], g = f.at((a + b) / 2, 0, 'senw'.indexOf(q) * Math.PI / 2), { lift } = shape; mortarTips(g, [-L + 0.15, roof.eave, d + 0.02], [L - 0.15, roof.eave, d + 0.02], { step: 0.46, r: 0.08, bend: u => lift * Math.abs(u) ** 5 }); }
  if (solid) s.block(f, -h.X, h.X, -h.Z, h.Z, h.plate);
  return { ...h, ...roof, f, floor: fl, y, roof, a, b, ends, split: shape.split };
}

/** Height of the tiles of a finished wing over a point of the site, below everything where its roof does not reach. */
function tiles({ f, roof, a, b, ends, split }, X, Z) {
  const [cx, , cz, t] = f.m, dx = X - cx, dz = Z - cz, x = dx * Math.cos(t) - dz * Math.sin(t), z = dx * Math.sin(t) + dz * Math.cos(t), [u, kind] = x < (a + b) / 2 ? [x - a, ends[0]] : [b - x, ends[1]];
  if (u < 0 || Math.abs(z) > roof.EZ) return -Infinity;
  return roof.at(kind === 'hip' && u < split * roof.EZ ? Math.max(Math.abs(z), roof.EZ - u) : z);
}
/** Clip for a roof in the frame f that runs into the roofs of other wings: keeps what lies above their tiles. */
const clear = (f, others) => (x, y, z) => { const p = f.w([x, 0, z]); return others.every(o => y + f.m[1] > tiles(o, p[0], p[2]) - 0.05); };
