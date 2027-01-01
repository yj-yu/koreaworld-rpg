// What only the Namsangol hanok village has: the main gate, Cheonugak over the pond, open gates one can walk through, jar terraces,
// chimneys, pines, bare plum trees, the pond's edge and island, the lid of the time capsule. The five houses come from plan.mjs.
// Seen on photographs and the guide board of the village: number of bays, colours, how things stand to each other. Metres are estimates.
// Every solid part needs an anchor (landmark-ground.js finds its foot by it). Small ones come before the large ones that hold them.
import { COL, Frame, PLAIN, at as pic, box, roof, wall } from './kit.mjs';

const RED = 0x7d2f24, GREEN = 0x2f6b56, PALE = 0x7fae93, GRANITE = 0xc6c1b5, JAR = 0x54321f, JAR2 = 0x38241b, SAND = 0xcdb694, BARK = 0x5d4a3c, BLACK = 0x2b2a28, GREY = 0x8d8a83, PAPER = 0xe9e4d6, SLATE = 0x6d6a64;
const TAU = Math.PI * 2;

/** Upright round post, n sides, r0 at the foot and r1 on top; `lean` moves its head. */
function pole(M, F, u, v, r0, r1, y0, y1, hex, n = 8, lean = [0, 0], cap = false) {
  const P = (k, r, y, q) => F.p(u + q * lean[0] + Math.cos(k / n * TAU) * r, y, v + q * lean[1] + Math.sin(k / n * TAU) * r);
  for (let k = 0; k < n; k++) { const m = (k + .5) / n * TAU; M.face('atlas', [P(k, r0, y0, 0), P(k + 1, r0, y0, 0), P(k + 1, r1, y1, 1), P(k, r1, y1, 1)], [PLAIN, PLAIN, PLAIN, PLAIN], hex, F.d(Math.cos(m), Math.sin(m))); }
  if (cap) M.face('atlas', Array.from({ length: n }, (_, k) => P(k, r1, y1, 1)), Array(n).fill(PLAIN), hex, [0, 1, 0]);
}
/** Level rectangle with a row picture, looking up or down. */
function level(M, F, u0, u1, v0, v1, y, row, up = 1, tall = 1) {
  const n = Math.max(1, Math.round((v1 - v0) / tall));
  for (let i = 0; i < n; i++) { const a = v0 + (v1 - v0) * i / n, b = v0 + (v1 - v0) * (i + 1) / n; M.face('atlas', [F.p(u0, y, a), F.p(u1, y, a), F.p(u1, y, b), F.p(u0, y, b)], [pic(row, 0, 0), pic(row, u1 - u0, 0), pic(row, u1 - u0, 1), pic(row, 0, 1)], COL.white, [0, up, 0]); }
}
/** A piece of the sign row, m0 to m1 metres of it, upright and looking to `out`. Read from the front, left to right. */
function sign(M, F, u0, u1, v, y0, y1, out, m0, m1) {
  const [a, b] = out > 0 ? [u0, u1] : [u1, u0];
  M.face('atlas', [F.p(a, y0, v), F.p(b, y0, v), F.p(b, y1, v), F.p(a, y1, v)], [pic('sign', m0, 0), pic('sign', m1, 0), pic('sign', m1, 1), pic('sign', m0, 1)], COL.white, F.d(0, out));
}
const both = (M, F, a, b, y0, y1, d, row, o) => { for (const s of [1, -1]) wall(M, F, [a[0] + d[0] * .05 * s, a[1] + d[1] * .05 * s], [b[0] + d[0] * .05 * s, b[1] + d[1] * .05 * s], y0, y1, [d[0] * s, d[1] * s], row, o); };

export function village(M, V, { solid, anchor, toXZ, heightAt, report }) {
  const frame = (at, heading = 180) => { const [x, z] = toXZ(at); return new Frame(x, z, (heading - 180) * Math.PI / 180); };
  const ground = (F, u, v) => { const p = F.p(u, 0, v); return heightAt(p[0], p[2]); };
  const high = (F, ...P) => Math.max(...P.map(([u, v]) => ground(F, u, v)));
  /** Solid box with its foot in the middle, or near a corner when something else already stands inside it. */
  const firm = (F, u0, u1, v0, v1, top, corner = false) => { const { low } = solid(F, u0, u1, v0, v1, top); anchor(F, corner ? u0 + .06 : (u0 + u1) / 2, corner ? v0 + .06 : (v0 + v1) / 2, low); return low; };

  /** Painted timber above a row of posts: beam, bracket band, ceiling, roof. */
  const crown = (F, hu, hv, y, over, rise, lift, wide = .5) => {
    for (const s of [1, -1]) { both(M, F, [-hu, s * hv], [hu, s * hv], y - wide, y, [0, 1], 'dan'); both(M, F, [s * hu, -hv], [s * hu, hv], y - wide, y, [1, 0], 'dan'); }
    const o = .22;
    for (const [a, b, d] of [[[-hu - o, hv + o], [hu + o, hv + o], [0, 1]], [[-hu - o, -hv - o], [hu + o, -hv - o], [0, -1]], [[hu + o, -hv - o], [hu + o, hv + o], [1, 0]], [[-hu - o, -hv - o], [-hu - o, hv + o], [-1, 0]]]) wall(M, F, a, b, y, y + .75, d, 'dan', { m0: 1 });
    level(M, F, -hu - o, hu + o, -hv - o, hv + o, y, 'board', -1);
    return roof(M, F, { U0: -hu - over, U1: hu + over, V0: -hv - over, V1: hv + over, y: y + .32, rise, ends: ['hip', 'hip'], wallIn: over - o, lift, thick: .24, foot: .2, raft: 'danraft', gable: 'board' });
  };

  { // Main gate: three bays, open all day
    const q = V.mainGate, F = frame(q.at, q.heading), U = [-5.3, -1.95, 1.95, 5.3], W = [-2.4, 0, 2.4], y = Math.max(ground(F, 0, 0), ground(F, -3, 0) - .3) + 3.7;
    for (const u of U) for (const v of W) { const g = ground(F, u, v), low = firm(F, u - .3, u + .3, v - .3, v + .3, y); box(M, F, u - .32, u + .32, v - .32, v + .32, low - .3, g + .22, GRANITE); pole(M, F, u, v, .2, .18, g + .2, y, RED); }
    crown(F, 5.3, 2.4, y, 1.9, 2.7, .5);
    // Leaves stand open in the middle row
    for (const u of [-1.95, 1.95, -5.3, 5.3]) { const s = Math.abs(u) < 2 ? Math.sign(-u) : Math.sign(-u), g = ground(F, u, .9); both(M, F, [u + s * .22, .1], [u + s * .22, 1.75], g + .2, y - .7, [1, 0], 'gate', { scale: 1.2 }); }
    for (const s of [1, -1]) both(M, F, [s * 1.95, 0], [s * 5.3, 0], y - .95, y - .5, [0, 1], 'plain', { hex: RED });
    for (const s of [1, -1]) sign(M, F, -1.55, 1.55, s * 2.62, y - .42, y + .36, s, 0, 1.98);
  }

  { // Cheonugak: a painted pavilion on stone legs, stairs at the east end
    const q = V.pavilion, F = frame(q.at, q.heading), hu = q.w / 2, hv = q.d / 2, cu = hu - 1, cv = hv - 1;
    const y = high(F, [-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv], [0, 0]) + 1.55, low0 = Math.min(ground(F, hu, hv), ground(F, hu, -hv), ground(F, -hu, hv)) - .5, top = y + 3.3;
    // Seen from the front (+v, south) east is on the left when the front looks south: u grows to the west side of a frame turned by 176
    const eastU = F.d(1, 0)[0] > 0 ? 1 : -1, U = Array.from({ length: 6 }, (_, i) => -cu + 2 * cu * i / 5);
    for (const u of U) for (const v of [-cv, 0, cv]) { if (v === 0 && Math.abs(u) < cu - .1) continue; firm(F, u - .2, u + .2, v - .2, v + .2, top); pole(M, F, u, v, .19, .17, y, top, RED); }
    for (const u of U) for (const v of [-hv + .45, hv - .45]) box(M, F, u - .36, u + .36, v - .36, v + .36, low0, y - .32, GRANITE, { skip: 't' });
    for (const u of [-hu + .5, hu - .5]) box(M, F, u - .36, u + .36, -.36, .36, low0, y - .32, GRANITE, { skip: 't' });
    for (const s of [1, -1]) { for (const [a, b] of [[low0, y - 1.32], [y - 1.32, y - .32]]) { const f0 = b - a > 1 ? 0 : 1 - (b - a); wall(M, F, [-hu + .5, s * (hv - .5)], [hu - .5, s * (hv - .5)], a, b, [0, s], 'grid', { f0: Math.max(0, f0) }); wall(M, F, [s * (hu - .5), -hv + .5], [s * (hu - .5), hv - .5], a, b, [s, 0], 'grid', { f0: Math.max(0, f0) }); } }
    box(M, F, -hu, hu, -hv, hv, y - .34, y, RED, { skip: 't', bottom: true }); level(M, F, -hu, hu, -hv, hv, y, 'board');
    // Balustrade, with a gap of 2 m for the stairs
    const e = .06, rail = (a, b, d) => { both(M, F, a, b, y, y + .92, d, 'rail'); const u0 = Math.min(a[0], b[0]) - e, u1 = Math.max(a[0], b[0]) + e, v0 = Math.min(a[1], b[1]) - e, v1 = Math.max(a[1], b[1]) + e; firm(F, u0, u1, v0, v1, y + .95); box(M, F, u0, u1, v0, v1, y + .9, y + .97, GREEN, { bottom: true }); };
    rail([-hu, hv], [hu, hv], [0, 1]); rail([-hu, -hv], [hu, -hv], [0, -1]); rail([-eastU * hu, -hv + .2], [-eastU * hu, hv - .2], [-eastU, 0]); rail([eastU * hu, -hv + .2], [eastU * hu, -1.1], [eastU, 0]); rail([eastU * hu, 1.1], [eastU * hu, hv - .2], [eastU, 0]);
    firm(F, -hu, hu, -hv, hv, y, true);
    const foot = ground(F, eastU * (hu + 3.4), 0), n = Math.ceil((y - foot) / .2) - 1, r = (y - foot) / (n + 1);
    for (let i = 0; i < n; i++) { const a = eastU * (hu + i * .3), b = eastU * (hu + (i + 1) * .3), t = y - r * (i + 1); const l = firm(F, Math.min(a, b), Math.max(a, b), -1.05, 1.05, t); box(M, F, Math.min(a, b), Math.max(a, b), -1.05, 1.05, l - .2, t, i > n - 3 ? GRANITE : COL.wood); }
    crown(F, cu, cv, top, 2.9, 3.5, .8, .6);
    for (const s of [1, -1]) sign(M, F, -.75, .75, s * (cv + .32), top - .5, top + .3, s, 2.02, 2.98);
  }

  { // Outdoor stage in front of it, low and planked
    const q = V.deck, F = frame(q.at, q.heading), hu = q.w / 2, hv = q.d / 2, y = high(F, [-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]) + .3, e = F.d(1, 0)[0] > 0 ? 1 : -1;
    const low = firm(F, -hu, hu, -hv, hv, y); box(M, F, -hu, hu, -hv, hv, low - .3, y - .1, COL.woodDark, { skip: 't' }); box(M, F, -hu - .05, hu + .05, -hv - .05, hv + .05, y - .16, y - .01, GREEN, { skip: 't' }); level(M, F, -hu, hu, -hv, hv, y, 'board');
    const g = ground(F, e * (hu + .7), 0), n = Math.max(1, Math.ceil((y - g) / .2) - 1);
    for (let i = 0; i < n; i++) { const a = e * (hu + .06 + i * .32), b = a + e * .32, t = y - (y - g) * (i + 1) / (n + 1), l = firm(F, Math.min(a, b), Math.max(a, b), -1.5, 1.5, t); box(M, F, Math.min(a, b), Math.max(a, b), -1.5, 1.5, l - .2, t, COL.wood); }
  }

  { // Guide board under a painted roof
    const F = frame(V.board.at, V.board.heading), y = high(F, [-3.6, 0], [3.6, 0]) + .15;
    for (const u of [-3.5, -1.25, 1.25, 3.5]) { firm(F, u - .15, u + .15, -.15, .15, y + 2.4); pole(M, F, u, 0, .14, .13, y - .8, y + 2.4 + (Math.abs(u) < 2 ? .4 : 0), RED); }
    for (const [a, b, h] of [[-3.35, -1.4, 0], [-1.1, 1.1, .35], [1.4, 3.35, 0]]) for (const s of [1, -1]) { wall(M, F, [a, s * .05], [b, s * .05], y + .55, y + 2.1 + h, [0, s], 'plain', { hex: RED }); wall(M, F, [a + .15, s * .08], [b - .15, s * .08], y + .85, y + 1.9 + h, [0, s], 'plain', { hex: h ? GREY : PAPER }); }
    both(M, F, [-3.5, 0], [3.5, 0], y + 2.1, y + 2.5, [0, 1], 'dan');
    roof(M, F, { U0: -4.3, U1: 4.3, V0: -1.35, V1: 1.35, y: y + 2.5, rise: .8, wallIn: 1, lift: .2, thick: .14, raft: 'danraft' });
    roof(M, F, { U0: -1.9, U1: 1.9, V0: -1.2, V1: 1.2, y: y + 3.15, rise: .8, wallIn: .9, lift: .18, thick: .14, raft: 'danraft' }); both(M, F, [-1.3, 0], [1.3, 0], y + 2.5, y + 3.4, [0, 1], 'dan');
  }

  for (const q of V.gates) { // Gates of the houses, their leaves folded back
    const F = frame(q.at, q.heading), hw = q.w / 2, tall = q.tall, side = q.side ?? 0, y0 = high(F, [-hw, 0], [hw, 0]), h = tall ? 2.85 : 2.3, y = y0 + h, d = tall ? 1.15 : .5;
    for (const s of [-1, 1]) {
      firm(F, s * hw - .14, s * hw + .14, -d, d, y); const g = Math.min(ground(F, s * hw, -d), ground(F, s * hw, d)) - .4;
      for (const v of [-d + .13, d - .13]) box(M, F, s * hw - .13, s * hw + .13, v - .13, v + .13, g, y + .2, COL.wood, { skip: 't' });
      for (const v of [-d + .13, d - .13]) box(M, F, s * hw - .2, s * hw + .2, v - .2, v + .2, g, y0 + .14, GRANITE);
      if (!side) wall(M, F, [s * (hw + .14), -d], [s * (hw + .14), d], g, y + .1, [s, 0], 'plain', { hex: 0xe4ddcd });
      const u = s * (hw - .16); both(M, F, [u, d - .1], [u, d - .1 + hw * .92], y0 + .16, y - .4, [1, 0], 'gate', { scale: 1.05 });
      if (q.paper) { const m = s > 0 ? 3.02 : 3.5, a = [F.p(u - s * .08, y0 + 1.3, d + .25), F.p(u - s * .08, y0 + 1.3, d + .95), F.p(u - s * .08, y0 + 1.55, d + .95), F.p(u - s * .08, y0 + 1.55, d + .25)], uv = [pic('sign', m, 0), pic('sign', m + .47, 0), pic('sign', m + .47, 1), pic('sign', m, 1)]; M.face('atlas', a, s * F.d(1, 0)[0] >= 0 === true ? uv : uv, COL.white, F.d(-s, 0)); }
      if (side) { // small rooms beside a raised gate
        const a = s > 0 ? hw + .14 : -hw - .14 - side, b = a + side, gl = firm(F, a, b, -d, d, y - .6); box(M, F, a, b, -d, d, gl - .4, y0 + .3, GRANITE, { skip: 't' });
        for (const v of [1, -1]) { wall(M, F, [a, v * d], [b, v * d], y0 + .3, y0 + 1.1, [0, v], 'rubble', { f1: .7 }); wall(M, F, [a, v * d], [b, v * d], y0 + 1.1, y - .55, [0, v], 'street', { scale: 2 / side }); }
        wall(M, F, [s > 0 ? b : a, -d], [s > 0 ? b : a, d], y0 + .3, y - .5, [s, 0], 'plain', { hex: 0xe4ddcd });
        roof(M, F, { U0: a - (s < 0 ? .6 : -.1), U1: b + (s > 0 ? .6 : -.1), V0: -d - .7, V1: d + .7, y: y - .5, rise: .8, wallIn: .7, lift: .16, thick: .14, ends: ['gable', 'gable'] });
      }
    }
    box(M, F, -hw, hw, -.1, .1, y - .32, y, COL.wood, { skip: 'lr', bottom: true }); box(M, F, -hw - .1, hw + .1, -.14, .14, Math.min(ground(F, -hw, 0), ground(F, hw, 0)) - .3, y0 + .12, GRANITE, { skip: 'lr' });
    for (const v of [1, -1]) both(M, F, [-hw, v * (d - .1)], [hw, v * (d - .1)], y - .1, y + .32, [0, 1], 'plank', { m0: 2 });
    roof(M, F, { U0: -hw - .75, U1: hw + .75, V0: -d - .75, V1: d + .75, y: y + .2, rise: tall ? 1.05 : .7, wallIn: .7, lift: .2, thick: .14, foot: .14 }); report.gates++;
  }

  // The rest is small and only drawn close up, trunks and crowns apart
  let seed = 9; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const q of V.jars) {
    const F = frame(q.at, q.heading), hu = q.w / 2, hv = q.d / 2, y = high(F, [-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]) + .4, low = firm(F, -hu, hu, -hv, hv, y + .3);
    for (const [a, b, d] of [[[-hu, hv], [hu, hv], [0, 1]], [[-hu, -hv], [hu, -hv], [0, -1]], [[hu, -hv], [hu, hv], [1, 0]], [[-hu, -hv], [-hu, hv], [-1, 0]]]) wall(M, F, a, b, low - .4, y, d, 'rubble', { f1: Math.min(1, (y - low + .4) / 1.3) });
    box(M, F, -hu, hu, -hv, hv, y - .02, y, GRANITE, { skip: 'fblr' }); M.fine = true;
    for (let row = 0; row < 3; row++) for (let i = 0, n = Math.floor(q.w / (.62 + .1 * (2 - row))); i < n; i++) {
      const s = (row === 0 ? 1.05 : row === 1 ? .8 : .55) * (.88 + .24 * rnd()), u = -hu + (i + .5) * q.w / n, v = -hv + .5 + row * (q.d - .9) / 2, hex = rnd() < .5 ? JAR : JAR2, n8 = row === 2 ? 5 : 7;
      let a = [.2, 0]; for (const b of [[.33, .34], [.34, .58], [.24, .84]]) { pole(M, F, u, v, a[0] * s, b[0] * s, y + a[1] * s, y + b[1] * s, hex, n8); a = b; }
      pole(M, F, u, v, .29 * s, .27 * s, y + .82 * s, y + .9 * s, hex, n8, [0, 0], true); pole(M, F, u, v, .07 * s, .05 * s, y + .9 * s, y + .97 * s, hex, 5, [0, 0], true);
    }
    M.fine = false;
  }
  for (const c of V.chimneys) { const F = frame(c, 176), y = ground(F, 0, 0), low = firm(F, -.4, .4, -.4, .4, y + 2.1); box(M, F, -.45, .45, -.45, .45, low - .3, y + .3, GRANITE); box(M, F, -.38, .38, -.38, .38, y + .3, y + 1.3, COL.white, { row: 'brick', skip: 't' }); box(M, F, -.38, .38, -.38, .38, y + 1.3, y + 1.9, COL.white, { row: 'brick', skip: 't' }); roof(M, F, { U0: -.6, U1: .6, V0: -.6, V1: .6, y: y + 1.88, rise: .3, wallIn: .2, lift: .04, thick: .08, lite: true, foot: .05 }); }

  const pine = (F, y, s, lean = rnd() * TAU) => {
    let u = 0, v = 0, h = y - .4, r = .19 * s; const L = [Math.cos(lean), Math.sin(lean)], tops = [];
    for (let i = 0; i < 4; i++) { const k = [.55, .95, .3, -.5][i] * s, w = rnd() * .5 - .25, d = [L[0] * k + w, L[1] * k - w], t = (i ? 1.25 : 1.5) * s; pole(M, F, u, v, r, r * .78, h, h + t, i > 1 ? 0x9c4a2e : BARK, i > 1 ? 4 : 5, d); u += d[0]; v += d[1]; h += t; r *= .78; tops.push([u, h, v]); }
    // A cloud of needles: a low uneven cushion with a jagged rim, hollow below, so that no two edges look alike
    const tuft = (cu, cy, cv, R, H, n = 9) => { const a0 = rnd() * TAU, J = Array.from({ length: n }, (_, k) => [(k & 1 ? .68 : 1) * (.80 + .34 * rnd()), (rnd() - .6) * .34 * H]), ring = (q, y1, k, wob = 1) => { const a = a0 + k / n * TAU, w = R * (q < 1 ? q * (.86 + .14 * J[k][0]) : J[k][0]); return F.p(cu + Math.cos(a) * w, y1 + J[k][1] * wob, cv + Math.sin(a) * w); };
      const top = F.p(cu + (rnd() - .5) * .3 * R, cy + H * (.9 + .3 * rnd()), cv + (rnd() - .5) * .3 * R), dip = F.p(cu, cy + H * .30, cv);
      for (let k = 0; k < n; k++) { const m = a0 + (k + .5) / n * TAU, out = F.d(Math.cos(m), Math.sin(m)), j = (k + 1) % n, A = ring(1, cy, k), B = ring(1, cy, j), C = ring(.62, cy + H * .66, j, -.8), D = ring(.62, cy + H * .66, k, -.8), x = k * .37, w = .37;
        M.face('atlas', [A, B, C, D], [pic('needle', x, .06), pic('needle', x + w, .06), pic('needle', x + w * .8, .6), pic('needle', x + w * .2, .6)], COL.white, [out[0], .5, out[2]]);
        M.face('atlas', [D, C, top], [pic('needle', x, .6), pic('needle', x + w, .6), pic('needle', x + w / 2, .98)], COL.white, [0, 1, 0]);
        M.fine = true; M.face('atlas', [A, B, dip], [pic('needle', x, .02), pic('needle', x + w, .02), pic('needle', x + w / 2, .2)], 0x8a9a88, [0, -1, 0]); M.fine = false; } };
    tuft(...tops[3], 1.0 * s, .72 * s); tuft(tops[3][0] + .55 * s, tops[3][1] - .28 * s, tops[3][2] - .4 * s, .8 * s, .5 * s, 7);
    for (let i = 0; i < 6; i++) { const [a, b, c] = tops[1 + (i >> 1)], m = lean + i * 2.4 + rnd(), R = (1.75 - .24 * (i >> 1) - rnd() * .3) * s; const q = [a + Math.cos(m) * R, b + (.05 + .3 * rnd()) * s, c + Math.sin(m) * R]; pole(M, F, a, c, .07 * s, .04 * s, b - .25 * s, q[1] + .1, BARK, 3, [q[0] - a, q[2] - c]);
      const w = (.92 - .1 * (i >> 1)) * s, e = m + 1.2 + rnd(); tuft(q[0], q[1], q[2], w, .46 * s, 7); tuft(q[0] + Math.cos(e) * w * .75, q[1] + (rnd() - .35) * .4 * s, q[2] + Math.sin(e) * w * .75, w * .72, .36 * s, 5); }
  };
  for (const [lat, lon, s] of V.pines) { const F = frame([lat, lon]), y = ground(F, 0, 0); firm(F, -.2, .2, -.2, .2, y + 2.5); pine(F, y, s); }

  const plum = (F, y, s) => { // bare in winter
    const limb = (u, v, h, dir, up, len, r, depth) => {
      const d = [Math.cos(dir) * len * (1 - up), Math.sin(dir) * len * (1 - up)]; M.fine = depth > 2; pole(M, F, u, v, r, r * .62, h, h + len * up, BARK, depth > 3 ? 2 : depth > 1 ? 3 : 5, d); M.fine = false; if (depth > 3) return;
      const n = depth === 0 ? 4 : depth === 3 ? 2 : 3; for (let i = 0; i < n; i++) limb(u + d[0], v + d[1], h + len * up, dir + (depth ? (i - (n - 1) / 2) * .75 : i * TAU / n) + rnd() * .5, .42 + rnd() * .34, len * (.62 + rnd() * .2), r * .6, depth + 1); };
    limb(0, 0, y - .3, rnd() * TAU, .93, 1.5 * s, .15 * s, 0);
  };
  for (const [lat, lon, s] of V.plums) { const F = frame([lat, lon]), y = ground(F, 0, 0), low = firm(F, -.8, .8, -.8, .8, y + .28); box(M, F, -.8, .8, -.8, .8, low - .3, y + .22, GREY, { top: 0x5d4a3c }); plum(F, y + .2, s); }

  { // The square pond's round island with an old pine
    const F = frame(V.island), R = 3.1, n = 14, y = V.water != null ? V.water + .55 : ground(F, 0, 0) + .3, low = firm(F, -R * .7, R * .7, -R * .7, R * .7, y);
    for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, m = (a + b) / 2, l = TAU * R / n; wall(M, F, [Math.cos(a) * R, Math.sin(a) * R], [Math.cos(b) * R, Math.sin(b) * R], y - 1.3, y, [Math.cos(m), Math.sin(m)], 'rubble', { m0: k * l % 4 }); }
    M.face('atlas', Array.from({ length: n }, (_, k) => F.p(Math.cos(k / n * TAU) * R, y, Math.sin(k / n * TAU) * R)), Array(n).fill(PLAIN), BARK, [0, 1, 0]); void low; pine(F, y, 1.25, 2.6);
  }
  // Stone edge of the pond with an iron fence towards the path
  for (const q of V.banks ?? []) { const P = q.line.map(toXZ), W = new Frame(0, 0, 0);
    for (let i = 0; i + 1 < P.length; i++) { const L = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), n = Math.ceil(L / 5), a = Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]);
      for (let k = 0; k < n; k++) { const f = new Frame(P[i][0] + (P[i + 1][0] - P[i][0]) * k / n, P[i][1] + (P[i + 1][1] - P[i][1]) * k / n, a), l = L / n, y = high(f, [0, 0], [l, 0]) + .28, low = firm(f, 0, l, -.3, .3, y + (q.fence ? .85 : 0));
        for (const s of [1, -1]) wall(M, f, [0, s * .3], [l, s * .3], y - 1.3, y, [0, s], 'rubble', { m0: k * l % 4 }); box(M, f, -.02, l + .02, -.36, .36, y - .06, y + .04, SLATE); void low;
        if (q.fence) { M.fine = true; for (let j = 0; j < 3; j++) box(M, f, l * j / 3 - .03, l * j / 3 + .03, -.03, .03, y, y + .95, BLACK); for (const h of [.18, .62, .88]) box(M, f, 0, l, -.02, .02, y + h, y + h + .04, BLACK, { skip: 'lr' }); M.fine = false; } } } }

  { // Seoul millennium time capsule: a round slab in a sunken ring, here on the level ground
    const q = V.capsule, F = frame(q.at), n = 40, C = (r, k) => [Math.cos(k / n * TAU) * r, Math.sin(k / n * TAU) * r], y = Math.max(...Array.from({ length: 8 }, (_, k) => ground(F, ...C(4, k * n / 8))));
    const low = firm(F, -2.7, 2.7, -2.7, 2.7, y + .42);
    for (const [r, h, hex, top] of [[5.2, .16, GREY, SLATE], [3.8, .42, SLATE, GREY], [1.5, .56, BLACK, BLACK]]) { for (let k = 0; k < n; k++) { const m = (k + .5) / n * TAU; wall(M, F, C(r, k), C(r, k + 1), low - .3, y + h, [Math.cos(m), Math.sin(m)], 'plain', { hex }); } M.face('atlas', Array.from({ length: n }, (_, k) => F.p(C(r, k)[0], y + h, C(r, k)[1])), Array(n).fill(PLAIN), top, [0, 1, 0]); }
    // Ring wall with a way in from the north
    for (let k = 0; k < n; k++) { const m = (k + .5) / n * TAU; if (Math.abs(m - TAU * .75) < .24) continue; const p = F.p(...[C(q.r, k)[0], 0, C(q.r, k)[1]]), e = F.p(C(q.r, k + 1)[0], 0, C(q.r, k + 1)[1]), l = Math.hypot(e[0] - p[0], e[2] - p[2]), f = new Frame(p[0], p[2], Math.atan2(e[2] - p[2], e[0] - p[0])), g = high(f, [0, 0], [l, 0]) + .85, b = firm(f, 0, l, -.2, .2, g); for (const s of [1, -1]) wall(M, f, [0, s * .2], [l, s * .2], b - .3, g, [0, s], 'sago', { f1: .8, m0: k * l % 4 }); box(M, f, -.03, l + .03, -.27, .27, g, g + .08, GRANITE); }
  }
  void SAND; void PALE;
}
