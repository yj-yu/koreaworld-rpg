// Cheongamjeong pavilion and the study Chungjae, Daksil village, Bonghwa. Published (encykorea.aks.ac.kr
// E0012484, E0069835): built 1526 on a turtle-shaped flat rock in a dug pond, reached by a plain bridge
// of long dressed stones; T-shaped plan with an open hall of two by two bays on the east under a hipped
// and gabled roof, and on the west a room one bay wide and two deep with raised floors front and back
// under a gable roof with wind boards; square posts on tall stone bases set straight on the bedrock,
// rubble and mud walls with round vent holes below the floor, carved rail round the raised floors.
// After the front photo on korean.visitkorea.or.kr (looked at only): gable end open to the east in two bays,
// dark red posts, sill panels and gable boards, green beams and eaves, two slim red props under the roof corners,
// rubble base in pale mortar, wide mossy rock, stone slabs up its north side and a single line of long bridge
// stones. The paint of the lower wing and the back is taken to match.
// Estimated: every size, the facing, the study (three bays, gable roof), pond outline and trees. Place and
// turn of the pavilion, the study and the ring of trees follow an aerial view.
// Local frame: x along the ridge of the hall (east), z to the front; y = 0 the pond bank at 209 m.
import { createLeveled, addBox, addPolyFrustum, addStrut, surface, mulberry32, addZelkovaTree, addKoreanPine, edge, slab } from '../leveled-kit.mjs';
import { C, place, giwaRoof, body, bay, balustrade, steps, tone, noise, rock, masonry, outEdges, strip } from './hanok.mjs';
import { rubble } from '../r8-andong/parts.mjs';

export const STUDY = { x: 17.9, y: .2, z: 4.8, ry: -1.74 };
export const RY = -.2, POND = 11.2, BRIDGE = { x: 5.5, z: -11.6, ry: .06 };
// Terrain model, 10 m grid from (-23, -23) of the origin in world axes.
const T = [[206.7, 206.5, 206.9, 207.8, 208.6, 209.1, 209.9], [206.1, 206.6, 207.5, 208.3, 208.8, 209, 209.6], [205.8, 206.7, 208, 208.8, 209.1, 209.4, 209.8], [205.8, 206.6, 208, 208.7, 209.3, 209.8, 209.9], [205.5, 206.3, 207.4, 208.3, 209.1, 209.4, 209.5], [205.5, 206, 206.7, 207.7, 208.8, 208.9, 209.1]];
export const BANK = 209;
export const ground = (x, z) => { const w = x * Math.cos(RY) + z * Math.sin(RY), k = -x * Math.sin(RY) + z * Math.cos(RY), u = Math.max(0, Math.min(5.99, (w + 23) / 10)), v = Math.max(0, Math.min(4.99, (k + 23) / 10)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j; return (T[j][i] * (1 - f) + T[j][i + 1] * f) * (1 - g) + (T[j + 1][i] * (1 - f) + T[j + 1][i + 1] * f) * g - BANK; };
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .84, metal: 0 }, emissive: [.95, .72, .42], seed: 2 }), { b, d } = L, n = noise(6);
  place(L, { ry: RY }, () => {
    // Pond in a stone-lined ring, grassy bank running out to the terrain.
    const N = 24, R = a => POND * (1 + .07 * Math.cos(a * 4 + .4) + .05 * n(Math.cos(a) * 2, Math.sin(a) * 2)), pt = (i, o) => { const a = i / N * Math.PI * 2, r = R(a) + o; return [Math.cos(a) * r, Math.sin(a) * r]; };
    slab(b, Array.from({ length: N }, (_, i) => pt(i, .1)), -.5, 0x4d5d50);
    for (let i = 0; i < N; i++) { const [p, q, r, s, t, u] = [pt(i, 0), pt(i + 1, 0), pt(i, .7), pt(i + 1, .7), pt(i, 6), pt(i + 1, 6)], e = edge(p, q, -1), g = c => Math.min(0, ground(...c) - .35), k = [0xa49d90, 0x98917f, 0xaca598][i % 3];
      e.quad(b, 0, e.len, -.9, .04, 0, k); b.pushQuad(0, [p[0], .04, p[1]], [q[0], .04, q[1]], [s[0], .02, s[1]], [r[0], .02, r[1]], tone(k, 1.05), [0, 1, 0]); e.quad(d, 0, e.len, -.26, -.23, -.012, 0x6b655a); e.quad(d, e.len * .5, e.len * .5 + .03, -.24, .04, -.012, 0x6b655a); e.quad(d, 0, .03, -.5, .04, -.012, 0x6b655a);
      const [m, w] = [pt(i, 2.8), pt(i + 1, 2.8)], hm = c => Math.max(ground(...c) - .1, -.25); b.pushQuad(0, [r[0], .02, r[1]], [s[0], .02, s[1]], [w[0], hm(w), w[1]], [m[0], hm(m), m[1]], tone(0x7d8058, 1 + .06 * n(i, 1)), [0, 1, 0]); b.pushQuad(0, [m[0], hm(m), m[1]], [w[0], hm(w), w[1]], [u[0], g(u) - .3, u[1]], [t[0], g(t) - .3, t[1]], tone(0x6f754e, 1 + .08 * n(i, 4)), [m[0], 8, m[1]]); }
    for (let i = 0; i < 20; i++) { const a = i * 2.4, r = 8.3 + 1.4 * ((i * .37) % 1), x = Math.cos(a) * r, z = Math.sin(a) * r; if ((Math.abs(x - 5.8) < 1.2 && z < 0) || x * x / 81 + z * z / 64 < 1) continue; addPolyFrustum(d, { cx: x, cz: z, y0: -.49, y1: -.485, r0: .4, r1: .38, sides: 6, hex: i % 2 ? 0x5f7443 : 0x6d8049 }); }
    // The turtle: a broad low back sloping out to the east, moss in the hollows, a head to the front.
    const back = (a, t) => { const c = Math.cos(a), s = Math.sin(a), q = 1 - (1 - t) ** 1.7, k = (1 - .62 * t ** 1.5) * (1 + .1 * n(c * 2, t * 2, s * 2) + .05 * n(c * 6, t * 4, s * 6)); return [.7 + (c > 0 ? 8 : 7.3) * c * k, -1.1 + (2.45 + .22 * n(c * 3, s * 3)) * q, .1 + s * 7.3 * k]; };
    const skin = (x, y, z) => { const m = n(x * .55, y, z * .55) + .5 * n(x * 1.7, y, z * 1.7), v = 1 + .22 * n(x * 1.3, y * 2, z * 1.3); return m > .3 && y > -.7 ? tone(0x656339, v) : m < -.55 ? tone(0x8e887d, v) : tone(0x6f6a62, v); };
    surface(b, (u, v) => back(-u * Math.PI * 2, v), 24, 5, (u, v) => skin(...back(-u * Math.PI * 2, v))); addPolyFrustum(b, { cx: .7, cz: .1, y0: 1.2, y1: 1.3, r0: 3.3, r1: 3.2, sides: 10, hex: 0x6f6a62 });
    rock(b, (a, t) => { const c = Math.cos(a), s = Math.sin(a), k = 1 - .5 * t * t; return [-2.6 + c * 1.4 * k, -1 + 1.6 * t, 7.1 + s * 1.7 * k]; }, { nu: 9, nv: 3, hex: 0x736e65, seed: 4 });
    for (const [x, z, s, r] of [[6.4, -5.3, 1, 1.5], [5.2, -4.4, 2, 1], [-6.4, -4.2, 4, 1.1]]) rock(b, (a, t) => { const k = r * (1 - .5 * t * t) * (1 + .2 * n(a + s, t * 2)); return [x + Math.cos(a) * 1.1 * k, -1 + (s === 2 ? 1.7 : 1.25) * t, z + Math.sin(a) * k]; }, { nu: 8, nv: 2, hex: 0x736d63, seed: 5 + s });
    // Bridge: long thick stones in one line, set from the north bank to the shoulder of the rock.
    place(L, BRIDGE, () => { for (const [z0, z1, o, h] of [[-.4, 3.1, 0, 0x9c968a], [3.05, 7.2, .04, 0xa6a094]]) { addBox(b, -.5, .5, .08 + o, .44 + o, z0, z1, h, 0, { bottom: true }); for (let i = 0; i < 4; i++) { const w = z0 + .3 + i * .85; d.pushQuad(0, [-.45 + (i % 2) * .4, .445 + o, w], [.02 + (i % 2) * .4, .445 + o, w + .1], [.05 + (i % 2) * .38, .445 + o, w + .55], [-.4 + (i % 2) * .4, .445 + o, w + .5], 0x77746a, [0, 1, 0]); } } addBox(b, -.75, .75, -1, .1, 2.7, 3.5, 0x8b8579); });
    // Pavilion. Floor above the rock on stone posts with rubble walls between.
    const y = 2.55, t = y + 2.55, W = tone(C.wood, .92), P = [[-4.2, -1.4, -3.95, 3.95], [-1.4, 3.8, -2.6, 2.6]];
    const RED = 0x6b2b24, GREEN = 0x2f6e58, GR2 = 0x255847, rng = mulberry32(12);
    outEdges(-4.2, -1.4, -2.6, 2.6).forEach((e, i) => { if (i === 1) return; masonry(b, e, { y0: .5, y1: y - .24, course: .43, len: .75, seed: 31 + i, hex: 0x9c9079, joint: 0xab9a78, gap: .045, vary: .14, o: -.12 }); if (e.len > 2) for (const f of [.3, .7]) { const m = e.len * f; for (let k = 0; k < 6; k++) { const A = q => e.p(m + Math.cos(q / 3 * Math.PI) * .13, y - .75 + Math.sin(q / 3 * Math.PI) * .13, -.07); b.pushTri(0, e.p(m, y - .75, -.07), A(k), A(k + 1), 0x2b2723); } } });
    outEdges(-1.4, 4.05, -2.85, 2.85).forEach((e, i) => { if (i < 3) rubble(b, e, { y0: .7, y1: y - .2, rng, tone }); });
    const stone = (x, z) => { addPolyFrustum(b, { cx: x, cz: z, y0: .4, y1: 1.65, r0: .27, r1: .21, sides: 4, hex: C.granite, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: 1.65, y1: y - .2, r0: .19, r1: .19, sides: 4, hex: RED, capTop: false }); };
    for (const x of [-4.2, -1.4]) for (const z of [-3.95, 3.95]) stone(x, z); stone(-4.2, -2.6); stone(-4.2, 2.6);
    for (const [x0, x1, z0, z1] of [[-4.4, -1.35, -4.4, 4.4], [-1.35, 4.05, -2.85, 2.85]]) addBox(b, x0, x1, y - .24, y, z0, z1, x1 > 0 ? 0x8d8375 : 0x5a2822, 0, { bottom: true });
    for (let i = 1; i < 9; i++) d.pushQuad(0, [-1.35 + i * .62, y + .006, -3], [-1.32 + i * .62, y + .006, -3], [-1.32 + i * .62, y + .006, 3], [-1.35 + i * .62, y + .006, 3], tone(W, .6), [0, 1, 0]);
    const opt = { r: .15, round: 4, wood: RED, base: .02, head: .28, footing: RED, y0: y, y1: t };
    body(L, { ...opt, xs: [-1.4, 1.2, 3.8], zs: [-2.6, 0, 2.6], sides: { front: 'open', back: ['open', 'plank'], right: 'open', left: 'none' }, inner: false });
    // Sill panels, green beams with a row of painted dots, carved arms on the posts, corner props.
    outEdges(-1.4, 3.8, -2.6, 2.6).forEach((e, i) => { if (i === 3) return; const c = [0, 2.6, 5.2]; for (let k = 0; k < 2; k++) if (i !== 2) e.bar(b, c[k] + .12, c[k + 1] - .12, y, y + .42, -.08, .06, tone(RED, .92), 0, { bottom: false });
      e.bar(b, -.35, e.len + .35, t - .3, t - .06, -.12, .12, GREEN); e.bar(b, -.45, e.len + .45, t + .04, t + .3, -.12, .12, GR2); e.quad(b, 0, e.len, t - .06, t + .04, -.05, 0x23332c);
      for (let k = 0; k < 14; k++) e.quad(d, (k + .5) * e.len / 14 - .07, (k + .5) * e.len / 14 + .07, t + .1, t + .24, .13, k % 2 ? 0xc3b795 : 0x9c5a3c);
      for (const s of c) { e.bar(d, s - .07, s + .07, t - .16, t + .14, .1, .5, GREEN); e.bar(d, s - .42, s + .42, t - .5, t - .3, -.09, .09, GREEN); e.quad(d, s - .055, s + .055, t - .13, t + .11, .505, 0xb3683f); } });
    for (const s of [-1, 1]) addStrut(b, [5.5, .1, s * 3.55], [5.62, t + .42, s * 3.62], .075, RED);
    place(L, { x: -2.8 }, () => body(L, { ...opt, xs: [-1.4, 1.4], zs: [-2.6, 0, 2.6], sides: { front: 'door', back: 'plank', left: ['window', 'window'], right: 'none' }, opt: { bars: 6, leaves: 2 } }));
    const f = edge([-1.4, 2.6], [-1.4, -2.6], -1); for (const s of [0, 2.6]) { bay(L, f, s + .13, s + 2.47, y + .05, t - .28, 'door', { wood: RED, lit: s > 0, leaves: 4, bars: 4 }); } f.bar(b, 0, f.len, t - .28, t, -.1, .1, GREEN);
    for (const s of [-1, 1]) { for (const x of [-4.2, -1.4]) addBox(b, x - .11, x + .11, y, t, s * 3.95 - .11, s * 3.95 + .11, RED); addBox(b, -4.35, -1.25, t - .28, t, s * 3.95 - .1, s * 3.95 + .1, GREEN, 0, { bottom: true }); for (const x of [-4.2, -1.4]) addBox(b, x - .1, x + .1, t - .28, t, Math.min(s * 2.6, s * 3.95), Math.max(s * 2.6, s * 3.95), GREEN, 0, { bottom: true }); balustrade(L, [[-4.35, y, s * 2.7], [-4.35, y, s * 4.35], [-1.3, y, s * 4.35], [-1.3, y, s * 3.05]], { h: .62, gap: 1.1, wood: RED }); }
    // Rough slabs up the north side of the rock to the open back bay.
    for (let i = 0; i < 5; i++) addBox(b, 4.75 - i * .42, 6.1 - i * .42 - (i % 2) * .15, i ? .4 + i * .3 : -.2, .8 + i * .36, -4.35 + (i % 2) * .15, -2.95, tone(0x8f897d, [1, .92, 1.08, .96, 1.04][i]));
    const roof = { nu: 6, gap: .52, ribW: .085, rafters: .75, rafterR: .06, flat: true, soffit: 0x37775f, rafter: GR2, ridgeH: .38, ridgeW: .32, ornament: .28 };
    place(L, { x: 2.0 }, () => giwaRoof(L, { ...roof, X: 3.95, Z: 3.95, y: t + .02, h: 2.35, kind: 'paljak', gable: 0x5d2620, wx: 1.85, wz: 2.65, lift: .5, g: .5 }));
    // Red bargeboards, boards and nail heads in the small gable.
    { const X = 3.95, G = .5, yy = q => t + .02 + 2.35 * (.6 * q + .4 * q * q) + .22 * q, x = 2 + X - G * X + .41; for (const q of [-1, 1]) for (let j = 0; j < 3; j++) { const [a, c] = [G + (1 - G) * j / 3, G + (1 - G) * (j + 1) / 3], P = (v, o) => [x, yy(v) - o, q * X * (1 - v)]; b.pushQuad(0, P(a, .08), P(c, .08), P(c, .42), P(a, .42), 0x7a322a, [1, 0, 0]); } for (let k = -3; k <= 3; k++) d.pushQuad(0, [x - .4, yy(G) - .1, k * .42 - .03], [x - .4, yy(G) - .1, k * .42 + .03], [x - .4, yy(1 - Math.abs(k) * .42 / X) - .4, k * .42 + .03], [x - .4, yy(1 - Math.abs(k) * .42 / X) - .4, k * .42 - .03], 0x3d1a16, [1, 0, 0]); }
    place(L, { x: -2.8, ry: Math.PI / 2 }, () => giwaRoof(L, { ...roof, X: 5.0, Z: 2.75, y: t + .06, h: 2.0, kind: 'matbae', wx: 4.05, wz: 1.45, lift: .22, gable: 0x5d2620, gap: .55 }));
    for (const s of [-1, 1]) b.pushQuad(0, [-4.25, t - .02, s * 4.04], [-1.35, t - .02, s * 4.04], [-1.35, t + 1.02, s * 4.04], [-4.25, t + 1.02, s * 4.04], 0x5d2620, [0, 0, s]);
    for (const s of [-1, 1]) for (let k = -3; k <= 3; k++) d.pushQuad(0, [-2.8 + k * .3 - .02, t + .3, s * 4.09], [-2.8 + k * .3 + .02, t + .3, s * 4.09], [-2.8 + k * .3 + .02, t + 1.95 - Math.abs(k) * .42, s * 4.09], [-2.8 + k * .3 - .02, t + 1.95 - Math.abs(k) * .42, s * 4.09], 0x3d1a16, [0, 0, s]);
    addBox(b, .5, 1.9, t - .36, t + .18, 2.72, 2.8, 0x2f2d2a); for (let i = 0; i < 3; i++) for (const [a, c, u, v] of [[-.14, .14, .1, .13], [-.14, .14, -.13, -.1], [-.02, .02, -.17, .15]]) d.pushQuad(0, [1.2 + (i - 1) * .43 + a, t - .09 + u, 2.806], [1.2 + (i - 1) * .43 + c, t - .09 + u, 2.806], [1.2 + (i - 1) * .43 + c, t - .09 + v, 2.806], [1.2 + (i - 1) * .43 + a, t - .09 + v, 2.806], 0xcfc8b6, [0, 0, 1]);
    // Chungjae: a small three-bay study facing the bridge.
    place(L, STUDY, () => { const q = .7; for (const e of outEdges(-4, 4, -1.9, 2.2)) { masonry(b, e, { y0: -.7, y1: .4, course: .37, len: .9, hex: 0x9f988a, seed: 41 }); e.quad(b, 0, e.len, -4, -.7, 0, 0x8d867a); } addBox(b, -4.05, 4.05, .38, .46, -1.95, 2.25, 0xb0a998); steps(b, -.6, .6, 2.25, 3.3, -.6, .4, 3);
      body(L, { xs: [-3.45, -1.15, 1.15, 3.45], zs: [-1.4, 1.4], y0: q, y1: q + 2.3, r: .13, round: 4, wood: W, base: .02, head: .22, sides: { front: ['door', 'door', 'open'], back: ['plaster', 'window', 'plank'], left: 'plaster', right: 'open' }, opt: { bars: 6 } }); addBox(b, -3.5, 3.5, .46, q, -1.45, 1.75, W); b.pushQuad(0, [1.15, q, -1.4], [1.15, q, 1.4], [1.15, q + 2.2, 1.4], [1.15, q + 2.2, -1.4], C.plaster, [1, 0, 0]);
      giwaRoof(L, { ...roof, soffit: C.wood, rafter: C.woodDark, X: 4.55, Z: 2.75, y: q + 2.25, h: 1.75, kind: 'matbae', nu: 4, wx: 3.55, wz: 1.45, lift: .18, ridgeLift: .1, gap: .62, ornament: .16, ridgeH: .28 }); addBox(b, -.55, .55, q + 2.02, q + 2.4, 1.53, 1.58, 0x34322e); });
    for (const [x, z, k, q] of [[-13.4, -8.6, .95, 5], [-14.6, 4.8, .8, 9]]) addZelkovaTree(b, { x, z, y: ground(x, z) - .15, scale: k, seed: q, detail: 'low' });
    addKoreanPine(b, { x: -2.5, z: 14.6, y: ground(-2.5, 14.6) - .1, scale: 1.25, leanX: .5, leanZ: -.3, seed: 12, detail: 'low' });
  });
  return L;
}
