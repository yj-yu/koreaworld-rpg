// The ground of a yard and what closes it off: gravel on a level fill with a retaining wall, the service road, fence, barbed wire, warning signs, gate, and all solid parts.
// ESTIMATED: heights, colours, the place of the gate. The words are the usual warnings; a name stands on the gate only where a bus stop beside it is called after the substation.
import { corners, world } from './plan.js';
import { GATE } from './layout.js';
import { flat } from './steel.js';
import { hash, tint } from '../../nature/kit.js';

export const FENCE = 2.4;
const GRAVEL = [.6, .59, .56];
const ASPHALT = [.3, .3, .31];
const CONCRETE = [.68, .67, .64];
const WIRE = [.3, .45, .38];
const STEEL = [.62, .64, .65];
const YELLOW = [.98, .8, .08];
const RED = [.78, .1, .08];
const BLACK = [.08, .08, .08];
const WHITE = [.94, .94, .92];

/** low: metres from the gravel down to the lowest ground */
export function ground(S, s, low, lod) {
  const { w, d } = s, a = w / 2 + .35, b = d / 2 + .35, C = [[-a, b], [a, b], [a, -b], [-a, -b]];
  for (let i = 0; i < 4; i++) { const p = C[i], q = C[(i + 1) % 4]; S.quad([p[0], -low - 1.2, p[1]], [q[0], -low - 1.2, q[1]], [q[0], .35, q[1]], [p[0], .35, p[1]], CONCRETE); }
  S.mark(1);
  const n = lod ? Math.ceil(w / 20) : 1, m = lod ? Math.ceil(d / 20) : 1;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const x = -w / 2 + i * w / n, z = -d / 2 + j * d / m;
    S.quad([x, 0, z], [x, 0, z + d / m], [x + w / n, 0, z + d / m], [x + w / n, 0, z], tint(GRAVEL, lod ? .975 + .05 * hash(i, j, s.i) : 1));
  }
  // service road along the strip, in the frame of the yard: at the end with the gate
  const e = s.flip ? -1 : 1, x0 = -w / 2 + s.road[0], x1 = -w / 2 + s.road[1], road = (u0, u1, v0, v1) => S.quad([Math.min(e * u0, e * u1), .05, v0], [Math.min(e * u0, e * u1), .05, v1], [Math.max(e * u0, e * u1), .05, v1], [Math.max(e * u0, e * u1), .05, v0], ASPHALT);
  road(x0, x1, -d / 2 + 4, s.gate + GATE / 2);
  road(-w / 2, x0, s.gate - GATE / 2, s.gate + GATE / 2);
  S.mark();
  // kerb wall and rails of the fence
  for (const [x, z, l, k] of [[0, d / 2, w, 0], [0, -d / 2, w, 0], [w / 2, 0, d, 1], [-w / 2, 0, d, 1]]) {
    S.box(x, 0, z, k ? .2 : l, .45, k ? l : .2, CONCRETE);
    for (const y of [FENCE, .75]) if (lod || y > 1) S.box(x, y, z, k ? .07 : l, .07, k ? l : .07, WIRE, { bottom: true });
    if (!lod) continue;
    const posts = Math.max(2, Math.min(16, Math.round(l / 6)));
    for (let i = 0; i <= posts; i++) { const t = -l / 2 + l * i / posts; S.bar([k ? x : t, .4, k ? t : z], [k ? x : t, FENCE + .1, k ? t : z], .05, .05, 3, WIRE); }
  }
  return S;
}

/** A panel of the fence seen from outside (+z): mesh, arms with three strands of barbed wire, and on some a sign. Returns the words */
export function fence(S, l, sign) {
  const n = Math.round(l / .3), arms = Math.round(l / 3);
  for (let i = 0; i <= n; i++) flat(S, [-l / 2 + i * l / n, .45, 0], [-l / 2 + i * l / n, FENCE, 0], .012, [1, 0, 0], WIRE);
  for (let y = .95; y < FENCE - .1; y += .24) flat(S, [-l / 2, y, 0], [l / 2, y, 0], .014, [0, 1, 0], WIRE);
  for (let i = 0; i < arms; i++) { const x = -l / 2 + (i + .5) * l / arms; S.bar([x, .4, 0], [x, FENCE, 0], .035, .035, 4, WIRE); S.bar([x, FENCE, 0], [x, FENCE + .42, .32], .025, .025, 3, WIRE); }
  for (const t of [.3, .65, 1]) flat(S, [-l / 2, FENCE + .42 * t, .32 * t], [l / 2, FENCE + .42 * t, .32 * t], .02, [0, 1, 0], STEEL);
  return sign ? plate(S, 0) : [];
}

// yellow plate with the lightning sign: [text, x, foot, half width, height, colour, distance in front]
function plate(S, x) {
  S.box(x, 1.15, .09, 1.3, .9, .05, YELLOW, { bottom: true });
  const z = .16, y = 1.62, T = (P, col, q) => S.tri(...P.map(([a, b]) => [x + a, y + b, z + q]), col);
  T([[-.24, -.02], [.24, -.02], [0, .39]], RED, 0);
  T([[-.17, .025], [.17, .025], [0, .315]], YELLOW, .045);
  T([[.03, .26], [-.065, .14], [.02, .15]], BLACK, .09);
  T([[-.03, .04], [.065, .165], [-.02, .15]], BLACK, .09);
  return [['고압 위험', x, 1.4, .5, .17, RED, .15], ['접근 금지', x, 1.2, .42, .14, BLACK, .15]];
}

/** Double gate with its posts, the board with the name beside it */
export function gate(S, s, lod) {
  const g = GATE / 2;
  for (const e of [-1, 1]) {
    S.box(e * (g + .3), 0, 0, .6, 2.9, .6, CONCRETE);
    S.box(e * g / 2, 1.9, .14, g - .1, .08, .08, STEEL, { bottom: true });
    S.box(e * g / 2, .18, .14, g - .1, .08, .08, STEEL, { bottom: true });
    const n = lod > 1 ? 14 : lod ? 5 : 2;
    for (let i = 0; i <= n; i++) S.box(e * (.06 + (g - .14) * i / n), .15, .14, i % n ? .04 : .09, 2, .05, STEEL);
  }
  if (!lod) return [];
  S.mark(0, 1);
  for (const e of [-1, 1]) S.box(e * (g + .3), 2.9, 0, .34, .28, .34, [1, .9, .7]);
  S.mark();
  const x = g + 2.1, name = s.name ? s.name + '변전소' : '변전소';
  S.box(x, .4, .16, 2.6, 1.35, .1, WHITE, { bottom: true });
  S.box(x, .4, .2, 2.6, .5, .09, RED, { bottom: true });
  return [[name, x, 1.12, 1.05, .42, BLACK, .26], ['관계자 외 출입 금지', x, .54, 1.1, .22, WHITE, .3]];
}

/** Solid parts: the fill, the fence, houses and transformers, as { P: corners, top above the gravel } */
export function solids(s, units) {
  const box = (u, v, a, b, top) => ({ P: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => world(s, u + i * a, v + j * b)), top });
  const out = [{ P: corners(s, .35), top: 0 }];
  for (const [u, v, l, k] of [[0, s.d / 2, s.w, 0], [0, -s.d / 2, s.w, 0], [s.w / 2, 0, s.d, 1], [-s.w / 2, 0, s.d, 1]]) {
    const n = Math.ceil(l / 24);
    for (let i = 0; i < n; i++) { const t = -l / 2 + (i + .5) * l / n; out.push(k ? box(u, t, .3, l / n / 2, FENCE + .4) : box(t, v, l / n / 2, .3, FENCE + .4)); }
  }
  for (const q of units) {
    if (q.h && q.l) out.push(box(q.u, q.v, q.l / 2, q.b / 2, q.h + .7));
    if (q.kind === 'transformer') out.push(box(q.u, q.v, 2.8 * s.c.s, 3.2 * s.c.s, 5.5 * s.c.s));
  }
  return out;
}
