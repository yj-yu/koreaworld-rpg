// Ganjeolgot wish postbox: a green postbox 5 m high with a red vaulted top on a red path square.
// Form and colours from a public photo, place and front (to the road) from an aerial view (reference only).
// Reported size: 5 m high, 2.4 m wide. Estimated: depth, slot, hood, panel lines, edge strips, door. No lettering.
import { createLeveled, addBox, ribbon } from '../leveled-kit.mjs';

export function build() {
  const L = createLeveled({ flat: 'all', matte: { rough: .5, metal: .08 } }), { b, d } = L;
  const G = 0x1f5a35, G2 = 0x1a4c2d, RED = 0xb8342a, W = 1.2, D = 1, H = 3.8, S = 16; // front to +z
  addBox(b, -2.3, 2.3, -1.1, .06, -2.3, 2.3, 0xb08c7e, 0, { bottom: false });
  for (const s of [-1.8, -.9, 0, .9, 1.8]) { ribbon(d, [[s, .064, -2.3], [s, .064, 2.3]], .02, 0x8a6b60, { across: [1, 0, 0] }); ribbon(d, [[-2.3, .064, s], [2.3, .064, s]], .02, 0x8a6b60, { across: [0, 0, 1] }); }
  addBox(b, -W - .04, W + .04, .06, .22, -D - .04, D + .04, 0x23382b, 0, { bottom: false });
  const wall = (y0, y1, g) => { for (const o of [-1, 1]) {
    b.pushQuad(0, [-W, y0, o * D], [W, y0, o * D], [W, y1, o * D], [-W, y1, o * D], g, [0, 0, o]);
    b.pushQuad(0, [o * W, y0, -D], [o * W, y0, D], [o * W, y1, D], [o * W, y1, -D], g, [o, 0, 0]); } };
  wall(.22, .7, 0x1b4a2d); wall(.7, 2.4, G); wall(2.4, H, 0x23613a);
  // Red vault with flat ends.
  const arc = i => { const a = Math.PI * i / S; return [-Math.cos(a) * W, H + Math.sin(a) * 1.2]; };
  const at = [], nor = [], col = [], idx = [], c = [(RED >> 16) / 255, (RED >> 8 & 255) / 255, (RED & 255) / 255].map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  for (let i = 0; i <= S; i++) { const [x, y] = arc(i), n = [x / W, (y - H) / 1.2, 0]; at.push([x, y, -D], [x, y, D]); nor.push(n, n); col.push(c, c); if (i < S) idx.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); }
  b.pushIndexedMesh(0, at, nor, col, idx);
  for (const o of [-1, 1]) for (let i = 0; i < S; i++) { const p = arc(i), q = arc(i + 1); b.pushTri(0, [0, H, o * D], [...p, o * D], [...q, o * D], 0xae3128, [0, 0, o]);
    const k = v => [v[0] * 1.012, H + (v[1] - H) * 1.012]; b.pushQuad(0, [...p, o * D], [...k(p), o * (D + .05)], [...k(q), o * (D + .05)], [...q, o * D], 0x8f2822, [0, 0, o]); }
  addBox(b, -W - .03, W + .03, H - .06, H + .06, -D - .03, D + .03, 0x8f2822, 0, { bottom: true });
  // Slot: a deep red mouth under a sloping green hood.
  addBox(b, -1.08, 1.08, 2.18, 3.3, D, D + .05, 0x17402a, 0, { bottom: true });
  b.pushQuad(0, [-1, 2.26, D + .055], [1, 2.26, D + .055], [1, 3.2, D + .055], [-1, 3.2, D + .055], RED, [0, 0, 1]);
  b.pushQuad(0, [-1.1, 3.42, D], [1.1, 3.42, D], [1.1, 3.2, D + .42], [-1.1, 3.2, D + .42], G, [0, .88, .46]);
  b.pushQuad(0, [-1.1, 3.36, D], [1.1, 3.36, D], [1.1, 3.15, D + .42], [-1.1, 3.15, D + .42], G2, [0, -.88, -.46]);
  b.pushQuad(0, [-1.1, 3.15, D + .42], [1.1, 3.15, D + .42], [1.1, 3.2, D + .42], [-1.1, 3.2, D + .42], G2, [0, 0, 1]);
  // Steel edges, side panel lines and the door for the letters at the back.
  for (const x of [-1, 1]) for (const z of [-1, 1]) addBox(b, x * W - .035, x * W + .035, .22, H - .06, z * D - .035, z * D + .035, G2, 0);
  for (const x of [-1, 1]) for (const y of [1.3, 2.5]) ribbon(d, [[x * (W + .012), y, -D], [x * (W + .012), y, D]], .03, 0x163d25);
  ribbon(d, [[-W, .72, D + .012], [W, .72, D + .012]], .03, 0x163d25);
  addBox(b, -.55, .55, .3, 2.3, -D - .05, -D, 0x276a40, 0); addBox(d, .36, .44, 1.1, 1.35, -D - .11, -D - .05, 0xb9bbb6, 0);
  for (const y of [.6, 1.9]) addBox(d, -.6, -.5, y, y + .18, -D - .08, -D - .05, 0x8c9490, 0);
  // The front looks west to the road.
  for (const k of [b, d]) for (const { pos, norm } of k.buckets) for (const a of [pos, norm]) for (let i = 0; i < a.length; i += 3) [a[i], a[i + 2]] = [-a[i + 2], a[i]];
  return L;
}
