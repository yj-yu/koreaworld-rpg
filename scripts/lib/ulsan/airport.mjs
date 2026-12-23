// Ulsan Airport terminal: two storey hall under a shallow curved roof, doors to the east.
import { slab, tube, addStrut, walls, edge, surface, GLASS, GLOW } from '../leveled-kit.mjs';
import { ringWall, prism, grow } from './shared.mjs';

const WHITE = 0xd5d5d1, PANEL = 0xbfc3c4, PANEL2 = 0xa8aeb1, GL = 0x55788d, FRAME = 0xaeb5b8, STONE = 0xa39f95, SOFF = 0xb6b9b8, METAL = 0xb4bcc0;
// The mapped outline is turned 2.3 degrees. e = east from the middle axis, n = south.
const c = Math.cos(.0402), q = Math.sin(.0402), at = (e, n) => [e * c + n * q, -e * q + n * c];
const rect = (e0, e1, n0, n1) => [at(e0, n0), at(e1, n0), at(e1, n1), at(e0, n1)];
const E0 = -23.6, E1 = 20.2, N0 = -38.6, N1 = 38.4, H = 11.2;
// Roof section: springs low over the kerb, peaks past the middle, falls to the apron.
const R0 = -27.2, R1 = 29.4, roof = e => { const t = (e - R0) / (R1 - R0); return 11.4 + 6.2 * Math.sin(Math.PI * Math.min(1, t * 1.02)) ** .85 * (1 - .12 * t) - 2.2 * Math.max(0, t - .8) / .2; };

export function airport(L) {
  const { b, d } = L, P = (e, y, n) => { const [x, z] = at(e, n); return [x, y, z]; };
  const body = rect(E0, E1, N0, N1);
  ringWall(b, grow(body, .3), -3, .2, STONE); slab(b, rect(E0 - .3, 32.5, N0 - .3, N1 + .3), .2, 0xaeaaa0); ringWall(b, rect(E1, 32.5, N0 - .3, N1 + .3), -3, .2, STONE);
  // East front: glass between round columns, a spandrel at the upper floor.
  const long = N1 - N0, east = edge(at(E1, N0), at(E1, N1), 1), west = edge(at(E0, N0), at(E0, N1), -1), ye = roof(E1) - .6, yw = roof(E0) - .6, n = 14, w = long / n;
  for (const [e, top] of [[east, ye], [west, yw]]) {
    e.quad(b, 0, long, .2, top, 0, GL, GLASS); e.bar(b, 0, long, 5, 6.1, 0, .3, WHITE); e.bar(b, 0, long, top - .5, top, 0, .3, WHITE); e.bar(b, 0, long, .2, .75, 0, .2, PANEL2);
    for (let k = 0; k <= n; k++) { const s = Math.min(long - .3, Math.max(.3, k * w)); e.bar(b, s - .3, s + .3, .2, top, 0, .42, WHITE); }
    for (let k = 0; k < n; k++) { for (const t of [.25, .5, .75]) e.bar(d, (k + t) * w - .04, (k + t) * w + .04, .75, top - .5, 0, .11, FRAME); if (k % 3 !== 2) e.quad(b, k * w + .4, (k + 1) * w - .4, 4.45, 4.85, .07, 0xe6e0cc, GLOW); if (k % 4 === 1) e.quad(b, k * w + .4, (k + 1) * w - .4, top - .85, top - .65, .07, 0xe6e0cc, GLOW); }
    for (const y of [2.8, 8.4]) e.bar(d, 0, long, y, y + .07, 0, .1, FRAME);
  }
  // End walls: panel joints, a window strip and a glazed curve under the roof.
  for (const [nn, o] of [[N0, 1], [N1, -1]]) {
    const e = edge(at(E0, nn), at(E1, nn), o), len = e.len, K = 12;
    for (let k = 0; k < K; k++) { const s = len * k / K, t = len * (k + 1) / K, a = roof(E0 + s) - .6, z = roof(E0 + t) - .6;
      e.quad(b, s, t, .2, H - .6, 0, k % 2 ? PANEL : 0xc6c9c9); b.pushQuad(GLASS, e.p(s, H - .6), e.p(s, a), e.p(t, z), e.p(t, H - .6), GL); addStrut(b, e.p(s, H - .6, .05), e.p(s, a, .05), .1, WHITE);
      if (k > 0 && k < K - 1) for (const y of [1.3, 6.7]) { e.quad(b, s + .35, t - .35, y, y + 1.9, .06, GL, GLASS); e.bar(d, s + .25, t - .25, y - .1, y, 0, .15, WHITE); e.bar(d, (s + t) / 2 - .04, (s + t) / 2 + .04, y, y + 1.9, .06, .12, FRAME); } }
    e.bar(b, 0, len, H - .75, H - .45, 0, .25, WHITE); e.bar(b, 0, len, 5.1, 5.5, 0, .14, PANEL2);
  }
  // Curved roof with standing seams, soffit and edges.
  const n0 = N0 - 3, n1 = N1 + 3, ex = u => R0 + (R1 - R0) * u, thick = u => .35 + .55 * Math.sin(Math.PI * u);
  surface(b, (u, v) => P(ex(u), roof(ex(u)), n1 + (n0 - n1) * v), 22, 1, METAL); surface(b, (u, v) => P(ex(u), roof(ex(u)) - thick(u), n0 + (n1 - n0) * v), 16, 1, SOFF);
  for (const nn of [n0, n1]) for (let i = 0; i < 22; i++) { const a = i / 22, z = (i + 1) / 22; b.pushQuad(0, P(ex(a), roof(ex(a)) - thick(a), nn), P(ex(a), roof(ex(a)) + .06, nn), P(ex(z), roof(ex(z)) + .06, nn), P(ex(z), roof(ex(z)) - thick(z), nn), WHITE, [0, 0, nn < 0 ? -1 : 1]); }
  for (const u of [0, 1]) b.pushQuad(0, P(ex(u), roof(ex(u)) - thick(u) - .1, n0), P(ex(u), roof(ex(u)) + .08, n0), P(ex(u), roof(ex(u)) + .08, n1), P(ex(u), roof(ex(u)) - thick(u) - .1, n1), WHITE, [u ? 1 : -1, 0, 0]);
  for (let i = 1; i < 28; i++) { const nn = n0 + (n1 - n0) * i / 28; tube(i % 4 ? d : b, Array.from({ length: 23 }, (_, k) => P(ex(k / 22), roof(ex(k / 22)) + .03, nn)), .08, 0xa3abaf, { sides: 3 }); }
  // Roof lights along the crown.
  for (let i = 0; i < 6; i++) { const m = -28 + i * 11.2; b.pushQuad(GLASS, P(-6, roof(-6) + .32, m - 2), P(4, roof(4) + .32, m - 2), P(4, roof(4) + .32, m + 2), P(-6, roof(-6) + .32, m + 2), 0x6d8a9a, [0, 1, 0]); for (const s of [-2, 2]) addStrut(b, P(-6, roof(-6) + .12, m + s), P(4, roof(4) + .12, m + s), .16, WHITE); }
  // Forked columns carry the eave over the kerb.
  for (let k = 0; k <= 7; k++) { const nn = N0 + 2 + (long - 4) * k / 7, y = roof(27.4) - .5; const p = P(27.4, 5.6, nn); tube(b, [P(27.4, -3, nn), p], .3, WHITE, { sides: 8 }); for (const o of [-2.3, 2.3]) addStrut(b, p, P(27.4, y, nn + o), .15, WHITE); addStrut(b, p, P(22.4, roof(22.4) - .7, nn), .13, WHITE); }
  // Two entrance porches from the mapped outline.
  for (const m of [-26.6, 21]) {
    const r = rect(E1, 24.7, m - 6.3, m + 6.3); ringWall(b, r, .2, 4.1, GL, GLASS); prism(b, rect(E1, 25.8, m - 7.1, m + 7.1), 4.1, 4.75, WHITE, { under: true });
    const e = edge(at(24.7, m - 6.3), at(24.7, m + 6.3), 1); for (let k = 0; k <= 6; k++) { const s = Math.min(e.len - .08, Math.max(.08, e.len * k / 6)); e.bar(b, s - .08, s + .08, .2, 4.1, 0, .14, WHITE); }
    e.bar(b, 0, e.len, 2.65, 2.85, 0, .16, WHITE); for (const s of [4.2, 8.4]) { e.quad(b, s - 1.9, s + 1.9, .22, 2.6, .06, 0x33434e, GLASS); e.bar(d, s - .04, s + .04, .22, 2.6, .06, .14, WHITE); }
    e.quad(b, .4, e.len - .4, 3.5, 3.9, .06, 0xe6e0cc, GLOW);
  }
  // Blank name panel in front of the upper glass.
  east.bar(b, 30, 48, 6.6, 8.3, .3, .5, 0x4f6478);
  // Apron side: two glazed bridge heads on legs.

  for (const m of [-20, 12]) { const r = rect(-34, E0, m - 1.7, m + 1.7); walls(r, (e, i) => { if (i === 1) return; e.quad(b, 0, e.len, 5.2, 5.9, 0, WHITE); e.quad(b, 0, e.len, 5.9, 7.4, 0, GL, GLASS); e.quad(b, 0, e.len, 7.4, 8.1, 0, WHITE); for (let k = 0; k <= 5; k++) { const t = Math.min(e.len - .06, Math.max(.06, e.len * k / 5)); e.bar(d, t - .06, t + .06, 5.9, 7.4, 0, .08, WHITE); } }); slab(b, r, 8.1, METAL); slab(b, r, 5.2, SOFF, { down: true });
    for (const o of [-1.1, 1.1]) tube(b, [P(-32, -3, m + o), P(-32, 5.2, m + o)], .2, PANEL2, { sides: 6 }); }
  for (const e of [-15, 15]) for (const nn of [N0 - .1, N1 + .1]) { const y = roof(e) - .8; tube(d, [P(e, .2, nn + Math.sign(nn) * .15), P(e, y, nn + Math.sign(nn) * .15)], .07, PANEL2, { sides: 5 }); }
}
