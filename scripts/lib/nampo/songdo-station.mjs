// Songdo Bay Station of the marine cable car. The bent bar plan is the OSM
// footprint (22 m high). Its south end opens to the bay, where the ropes leave.
import { GLASS, GLOW, addBox, addStrut, tube, railing, slab, walls, lathe, edge } from '../leveled-kit.mjs';
import { WHITE, CONC, STEEL, DARK, curtain, prism, offsetRing, plate, lamp, stairs, lerp } from './common.mjs';

const O = [14, -26], at = r => r.map(([x, z]) => [x - O[0], z - O[1]]);
export const ORIGIN = O;
export const PLAN = at([[8.2, -6.1], [6.7, -24.6], [-15.2, -53.1], [-2.9, -63.6], [22.6, -31.5], [24.1, -5.8]]);
const BLUE = 0x3b7291, CAB = [0x8f3f3a, 0xc9c8c2, 0x35617a, 0xb98a3a];

/** Ten seat cabin hung at rope height y. */
function cabin(L, x, y, z, hex, floor = GLASS) {
  const { b, d } = L, h = 2.1, top = y - 1.9;
  const P = (r, yy) => [[-.62, -1], [.62, -1], [1, -.62], [1, .62], [.62, 1], [-.62, 1], [-1, .62], [-1, -.62]].map(([a, c]) => [x + a * r, yy, z + c * r * 1.05]);
  const bands = [[.74, top - h, .95, top - h + .35, hex, 0], [.95, top - h + .35, 1, top - h + .75, hex, 0], [1, top - h + .75, .93, top - .3, 0x3f5d6a, GLASS], [.93, top - .3, .7, top, 0xd0cfca, 0]];
  for (const [r0, y0, r1, y1, c, k] of bands) { const a = P(r0, y0), e = P(r1, y1); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; b.pushQuad(k, a[i], e[i], e[j], a[j], c); } }
  slab(b, P(.7, top).map(p => [p[0], p[2]]), top, 0xd0cfca); slab(b, P(.74, 0).map(p => [p[0], p[2]]), top - h, 0x4d5a60, { bucket: floor, down: true });
  for (let i = 0; i < 8; i++) tube(d, [P(1.01, top - h + .75)[i], P(.94, top - .3)[i]], .035, WHITE, { sides: 4 });
  tube(b, [[x, top, z], [x, top + .9, z], [x + .25, y - .3, z], [x, y, z]], .06, STEEL, { sides: 4 });
  addBox(d, x - .18, x + .18, y - .14, y + .12, z - .5, z + .5, DARK, 0, { bottom: true });
}

export function build(L) {
  const { b, d } = L;
  prism(b, PLAN, -3, .2, 0x8f8c86, { roof: 0x9d9a93 });
  walls(PLAN, (e, i) => {
    const south = i === 5, west = i < 2;
    // Ground floor shops and ticket hall, set back behind square columns
    const n = Math.max(2, Math.round(e.len / 5)), w = e.len / n;
    for (let k = 0; k < n; k++) {
      const a = k * w, c = a + w, on = (k + i) % 3 === 0;
      e.quad(b, a, c, .2, 3.9, -1.6, on ? 0x827c6c : 0x3f5661, on ? GLOW : GLASS); e.quad(b, a, c, 3.9, 4.6, -1.6, 0xb7b4ac);
      e.bar(b, Math.max(0, a - .35), a + .35, .2, 4.6, -.7, 0, WHITE);
      if (k === n - 1) e.bar(b, c - .35, c, .2, 4.6, -.7, 0, WHITE);
      for (const t of [.25, .5, .75]) e.bar(d, a + w * t - .05, a + w * t + .05, .2, 3.9, -1.6, -1.5, STEEL);
      e.bar(d, a, c, 2.6, 2.7, -1.6, -1.5, STEEL);
      e.bar(d, a + .8, c - .8, 3.95, 4.5, -1.6, -1.45, [BLUE, 0xc7c4ba, 0x8a5a45][(k + i) % 3]);
      d.pushQuad(GLOW, e.p(a + w / 2 - .3, 4.58, -1), e.p(a + w / 2 - .3, 4.58, -.6), e.p(a + w / 2 + .3, 4.58, -.6), e.p(a + w / 2 + .3, 4.58, -1), 0xaaa697, [0, -1, 0]);
    }
    b.pushQuad(0, e.p(0, 4.6, -1.7), e.p(e.len, 4.6, -1.7), e.p(e.len, 4.6, 0), e.p(0, 4.6, 0), 0xaaa79f, [0, -1, 0]);
    // Middle floors: broad glass on the road and bay sides, slatted wall behind
    if (west || south || i === 2) curtain(L, e, { ys: [4.9, 8.9, 12.6], bay: 2.4, band: .7, bandOut: .4, seed: 5 + i, lit: .16 });
    else {
      e.quad(b, 0, e.len, 4.6, 12.95, 0, 0xc3c0b8);
      const m = Math.round(e.len / 4.2), q = e.len / m;
      for (let k = 0; k < m; k++) for (const y of [5.9, 9.7]) {
        const on = (k * 5 + (y > 7 ? 2 : 0)) % 7 === 0;
        e.quad(b, k * q + .6, k * q + q - .6, y, y + 2, .03, on ? 0x787568 : 0x466070, on ? GLOW : GLASS);
        e.bar(d, k * q + .5, k * q + q - .5, y - .12, y, 0, .2, WHITE); e.bar(d, k * q + q / 2 - .05, k * q + q / 2 + .05, y, y + 2, .03, .1, WHITE);
        for (let s = .6; s < q - .5; s += .5) e.bar(d, k * q + s, k * q + s + .06, y, y + 2, .12, .24, 0xaeb2b0);
      }
      e.bar(b, 0, e.len, 8.6, 9, 0, .2, WHITE);
    }
    // Platform hall wall. The south end stays open for the cabins.
    if (!south) {
      e.quad(b, 0, e.len, 12.95, 14.2, 0, WHITE);
      const m = Math.round(e.len / 3), q = e.len / m;
      for (let k = 0; k < m; k++) { const open = (i === 0 || i === 4) && e.len * .5 > 0; e.quad(b, k * q, k * q + q, 14.2, 18.1, -.1, (k + i) % 5 === 1 ? 0x787568 : 0x50707e, (k + i) % 5 === 1 ? GLOW : GLASS); if (k) e.bar(b, k * q - .07, k * q + .07, 14.2, 18.1, -.1, .12, WHITE); if (open) e.bar(d, k * q, k * q + q, 16, 16.08, -.1, 0, WHITE); }
      e.quad(b, 0, e.len, 18.1, 19.2, 0, BLUE); e.bar(b, 0, e.len, 18, 18.2, -.1, .25, WHITE);
    } else {
      e.bar(b, -.1, .9, 12.95, 19.2, -1.2, .1, WHITE); e.bar(b, e.len - .9, e.len + .1, 12.95, 19.2, -1.2, .1, WHITE);
      e.bar(b, 0, e.len, 18.1, 19.3, -.6, .15, BLUE); e.bar(b, 0, e.len, 12.5, 13, 0, 2.6, CONC);
      railing(d, [e.p(.3, 13, 2.4), e.p(3.2, 13, 2.4)], { gap: 1, bars: 3 }); railing(d, [e.p(e.len - 3.2, 13, 2.4), e.p(e.len - .3, 13, 2.4)], { gap: 1, bars: 3 });
    }
  });
  slab(b, PLAN, 12.98, 0x8c8a85);
  // Interior wall behind the platform
  addBox(b, -7.2, 8.6, 13, 19, -6.6, -6.3, 0xbab7ae); addBox(b, -3.5, 4.5, 13, 16.4, -6.3, -6.25, 0x827c6c, GLOW);
  // Roof: a low swept wing along the bent bar, lifted above the mouth
  const W = [[-7.6, 23], [-7.9, 1.2], [-30.4, -28.2]], E = [[12.1, 23], [9.8, -6.2], [-16, -39]];
  const on = (A, t) => { const s = t * 2, k = Math.min(1, Math.floor(s)), f = s - k; return [0, 1].map(m => lerp(A[k][m], A[k + 1][m], f)); };
  plate(b, (u, v) => { const p = on(W, v), q = on(E, v), y = 19.75 + 1.9 * (1 - v) ** 2.2 + Math.sin(u * Math.PI) * .75; return [lerp(p[0], q[0], u), y, lerp(p[1], q[1], u)]; }, 8, 14, .5, WHITE, 0xbfbdb6);
  slab(b, offsetRing(PLAN, -.1), 19.15, 0xb9b6ae);
  walls(offsetRing(PLAN, -.8), (e, i) => { if (i !== 5) e.quad(b, 0, e.len, 19.1, 19.9, 0, 0x4a5f69, GLASS); });
  for (const x of [-6.2, 9]) addStrut(b, [x, 19, 19.6], [x, 21, 20.6], .16, WHITE);
  // Return wheel, rails, ropes and the first support on the promenade side
  const X0 = -.6, X1 = 5, rope = 17.4, tz = 38;
  tube(b, Array.from({ length: 20 }, (_, i) => [2.2 + Math.cos(i * Math.PI / 10) * 2.8, rope, 1 + Math.sin(i * Math.PI / 10) * 2.8]), .16, DARK, { sides: 5, closed: true });
  for (let i = 0; i < 4; i++) addStrut(d, [2.2, rope, 1], [2.2 + Math.cos(i * Math.PI / 2) * 2.8, rope, 1 + Math.sin(i * Math.PI / 2) * 2.8], .1, BLUE);
  addBox(b, 1.4, 3, 13, 17, .2, 1.8, 0x5f7480); addBox(b, .2, 4.2, 17.7, 18.7, -4, 6, 0xc7c5be, 0, { bottom: true });
  for (const x of [X0, X1]) {
    tube(b, [[x, rope, 1], [x, rope, 18], [x, rope + .3, tz]], .045, DARK, { sides: 4 });
    for (const o of [-.45, .45]) tube(b, [[x + o, rope + .5, 14], [x + o, rope + .8, tz]], .04, DARK, { sides: 4 });
    addBox(b, x - .5, x + .5, rope + .35, rope + .6, 1, 19.5, STEEL, 0, { bottom: true });
    for (let z = 8; z < 19; z += 1.1) tube(d, [[x + .2, rope - .02, z - .2], [x + .2, rope - .02, z + .2]], .16, DARK, { sides: 6 });
  }
  cabin(L, X0, rope, 8, CAB[0]); cabin(L, X1, rope, 4.5, CAB[1]); cabin(L, X1, rope, 15.4, CAB[2]); cabin(L, X0, rope + .15, 28.5, CAB[3]);
  // Tower: four legged tapering steel mast with a cross arm and sheaves
  const leg = (s, t, y) => { const k = 1 - y / 26; return [2.2 + s * (.65 + 1.5 * k), y, tz + t * (.65 + 1.5 * k)]; };
  for (const s of [-1, 1]) for (const t of [-1, 1]) { tube(b, [leg(s, t, -2.5), leg(s, t, 20.6)], .17, 0xcccdc9, { sides: 6 }); addBox(b, leg(s, t, 0)[0] - .5, leg(s, t, 0)[0] + .5, -2.5, .4, leg(s, t, 0)[2] - .5, leg(s, t, 0)[2] + .5, CONC); }
  for (let y = 1.5; y < 19; y += 3.6) for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) {
    addStrut(b, leg(...p, y), leg(...q, y), .07, 0xcccdc9); addStrut(d, leg(...p, y), leg(...q, y + 3.6), .055, 0xcccdc9); addStrut(d, leg(...q, y), leg(...p, y + 3.6), .055, 0xcccdc9);
  }
  addBox(b, -1.8, 6.2, 18.9, 19.5, tz - .35, tz + .35, BLUE, 0, { bottom: true });
  for (const x of [X0, X1]) { addBox(b, x - .55, x + .55, 18, 18.35, tz - 1.6, tz + 1.6, STEEL, 0, { bottom: true }); addBox(b, x - .1, x + .1, 18.3, 19, tz - .1, tz + .1, STEEL); addBox(d, x - .7, x + .7, 19.5, 19.55, tz - 1.6, tz + 1.6, 0x9aa09f, 0, { bottom: true }); railing(d, [[x - .7, 19.55, tz - 1.6], [x + .7, 19.55, tz - 1.6], [x + .7, 19.55, tz + 1.6], [x - .7, 19.55, tz + 1.6]], { gap: 1.6, bars: 2 }); }
  // Outside stair up to the second floor deck on the road side, lamps
  stairs(b, [-9.6, 0, 18], [0, -1], 2.2, 4.7, 8.6, 26);
  addBox(b, -10.7, -6.4, 4.4, 4.7, 6.8, 9.4, CONC, 0, { bottom: true });
  tube(b, [[-10.3, -2, 7.4], [-10.3, 4.4, 7.4]], .14, WHITE, { sides: 6 });
  railing(d, [[-10.7, 0, 18], [-10.7, 4.7, 9.4], [-10.7, 4.7, 6.8], [-6.8, 4.7, 6.8]], { gap: 1.4, bars: 2 }); railing(d, [[-8.5, 0, 18], [-8.5, 4.7, 9.4]], { gap: 1.4, bars: 2 });
  for (const [x, z] of [[-9, 24], [13, 24], [-12, -4]]) lamp(d, x, z, 0, 4.4);
}
