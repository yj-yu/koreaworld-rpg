// A tiled timber hall in one call: stone base, posts, wall bays, bracket row and roof.
import { addBox, edge } from '../leveled-kit.mjs';
import { giwaRoof, outEdges, stoneBase, tone } from './hanok.mjs';
import { P, brackets, posts, lattice } from './parts.mjs';

/** Boards hung over the gable of a gable roof, both ends. */
export function windBoards({ b, d }, { X, Z, y, h, drop = 1.1, hex = 0x6d5745, lap = .55 }) {
  const f = t => .6 * t + .4 * t * t, x = X - .32, ts = [lap, .75, 1];
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) for (let j = 0; j < 2; j++) { const [a, c] = [ts[j], ts[j + 1]], lo = y + h * f(lap) - drop; b.pushQuad(0, [s * x, lo, q * Z * (1 - a)], [s * x, y + h * f(a), q * Z * (1 - a)], [s * x, y + h * f(c), q * Z * (1 - c)], [s * x, lo, q * Z * (1 - c)], hex, [s, 0, 0]); }
    const w = Z * (1 - lap), n = Math.round(2 * w / .55);
    for (let i = 1; i < n; i++) { const z = -w + 2 * w * i / n; d.pushQuad(0, [s * (x + .03), y + h * f(lap) - drop, z - .025], [s * (x + .03), y + h * f(lap) - drop, z + .025], [s * (x + .03), y + h * f(1 - Math.abs(z) / Z), z + .025], [s * (x + .03), y + h * f(1 - Math.abs(z) / Z), z - .025], tone(hex, .62), [s, 0, 0]); }
  }
}

/** Front looks to +z. Bay types per side: door, plank, wall, window, open. */
export function hall(L, o) {
  const { xs, zs, floor, foot = -2, head, r = .22, wood = P.red, board = P.tealDark, arm = P.teal, tip = P.ochre, plaster = P.cream, paper = P.cream, frame = wood, bar = P.teal, kind = 'matbae', X, Z, y, h, sides, base = 1.5, stair = 3.4, bg = 1.7, bout = .9, roof = {}, lit = () => false, leaves = 4, near = true } = o, { b, d } = L;
  const x0 = xs[0], x1 = xs.at(-1), z0 = zs[0], z1 = zs.at(-1);
  stoneBase(L, x0 - base, x1 + base, z0 - base, z1 + base, foot, floor);
  posts(L, xs.flatMap(x => zs.map(z => [x, z])).filter(([x, z]) => x === x0 || x === x1 || z === z0 || z === z1), floor, head, r, { hex: wood });
  outEdges(x0, x1, z0, z1).forEach((e, i) => {
    const t = sides[['front', 'right', 'back', 'left'][i]], cut = i % 2 ? zs.slice().reverse() : i === 2 ? xs.slice().reverse() : xs;
    e.quad(b, 0, e.len, head - .42, head, .06, arm); e.quad(d, 0, e.len, head - .28, head - .16, .08, tip);
    for (let k = 0; k + 1 < cut.length; k++) {
      const s0 = Math.abs(cut[k] - cut[0]) + r * .8, s1 = Math.abs(cut[k + 1] - cut[0]) - r * .8, type = Array.isArray(t) ? t[k] : t, v0 = floor + .24, v1 = head - .42, m = (s0 + s1) / 2;
      if (type === 'open') continue;
      e.quad(b, s0, s1, floor, v0, .04, tone(wood, .85));
      if (type === 'door') lattice(L, e, s0, s1, v0, v1, { leaves: Array.isArray(leaves) ? leaves[k] : leaves, frame, paper, bar, bars: 3, rows: 4, o: -.05, hip: (v1 - v0) * .22, lit: lit(k) });
      else if (type === 'plank') { e.quad(b, s0, s1, v0, v1, -.05, tone(wood, .92)); for (const q of [m - .9, m, m + .9]) e.quad(q === m ? d : b, q - .06, q + .06, v0, v1, .01, tone(wood, .7)); }
      else { e.quad(b, s0, s1, v0, v1, -.05, plaster); const a = v0 + (v1 - v0) * .45; e.quad(b, s0, s1, a - .1, a + .1, .01, wood); if (type === 'window') { lattice(L, e, m - .75, m + .75, a + .1, v1 - .1, { leaves: 2, frame, paper, bar, bars: 3, rows: 2, o: -.02 }); } else e.quad(b, m - .09, m + .09, v0, v1, 0, wood); }
    }
  });
  const top = y + .1; if (bout) brackets(L, x0, x1, z0, z1, head, top, { gap: bg, out: bout, board, arm, tip, near, plate: tone(wood, .8) });
  if (kind === 'matbae') { const t = (Z - z1) / Z, v = y + h * (.6 * t + .4 * t * t); for (const s of [-1, 1]) b.pushQuad(0, [s * (x1 + .02), y - .3, -z1], [s * (x1 + .02), y - .3, z1], [s * (x1 + .02), v, z1], [s * (x1 + .02), v, -z1], plaster, [s, 0, 0]); }
  giwaRoof(L, { X, Z, y, h, kind, wx: x1, wz: z1, flat: true, nu: 4, gap: 1.1, soffit: arm, rafter: wood, rafters: 1.2, gable: plaster, ridgeH: .5, ornament: kind === 'matbae' ? .3 : .5, ...roof });
  if (kind === 'matbae' && o.boards !== false) windBoards(L, { X, Z, y, h, drop: 1.3, hex: tone(wood, .9) });
  if (stair) { const n = Math.max(2, Math.round((floor + .3) / .19)); for (let i = 0; i < n; i++) { const v = floor - (i + 1) * .19 + .0, z = z1 + base + .06 + i * .32; b.pushQuad(0, [-stair / 2, v, z], [stair / 2, v, z], [stair / 2, v, z + .32], [-stair / 2, v, z + .32], 0xb9b3a7, [0, 1, 0]); b.pushQuad(0, [-stair / 2, v - (i === n - 1 ? .8 : .19), z + .32], [stair / 2, v - (i === n - 1 ? .8 : .19), z + .32], [stair / 2, v, z + .32], [-stair / 2, v, z + .32], 0x98928a, [0, 0, 1]); }
    for (const s of [-1, 1]) { const x = s * (stair / 2 + .18), z = z1 + base, q = z + n * .32 + .1; addBox(b, x - .17, x + .17, -1, floor * .45, z, q, P.granite); b.pushQuad(0, [x - s * .17, floor * .45, z], [x - s * .17, floor, z], [x - s * .17, floor * .45, q], [x - s * .17, floor * .45, q], P.granite); b.pushQuad(0, [x + s * .17, floor * .45, z], [x + s * .17, floor, z], [x + s * .17, floor * .45, q], [x + s * .17, floor * .45, q], P.granite); b.pushQuad(0, [x - .17, floor, z], [x + .17, floor, z], [x + .17, floor * .45, q], [x - .17, floor * .45, q], 0xbab4a8, [0, 1, .3]); } }
}
export { edge };
