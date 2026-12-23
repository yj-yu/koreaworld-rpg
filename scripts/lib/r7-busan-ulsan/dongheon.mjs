// Ulsan Dongheon, the old magistrate's office: main hall Banhakheon on its cut-stone terrace, the L-shaped inner
// quarters and the painted two-storey gate Gahangnu, each at its own spot in the park.
// Published: main hall 6 by 2 bays, bird-wing brackets, hip and gable roof: https://encykorea.aks.ac.kr/Article/E0040467 .
// Hall and gate places from aerial views; elevations from visitor photos (Korea Tourism Organization), looked at only.
// The inner quarters stand under tree shade in the aerial view: their place is good to a few metres. Heights estimated.
import { addBox, createLeveled, ribbon, GLOW } from '../leveled-kit.mjs';
import { rect, tone } from './kit.mjs';
import { giwaRoof, lerp, part, post, prism, range, stair, tent, TILE } from './shared.mjs';
import { box4, brackets, storey, RED, GREEN } from './temple.mjs';

const WOOD = 0x6a4c3b, DARK = 0x54392c, PLASTER = 0xd3cec1, PAPER = 0xb7a98d, STONE = [0xb9b2a1, 0xaca594, 0xc2bbab, 0xb1aa9b], FLOOR = 0x6f513e;

/** Cut-stone terrace wall with staggered blocks. */
function blocks({ b, d }, e, y0, y1, k = 0) { const n = Math.max(1, Math.round((y1 - y0) / .48)); for (const i of range(n)) { const a = lerp(y0, y1, i / n), c = lerp(y0, y1, (i + 1) / n); e.quad(b, 0, e.len, a, c, 0, STONE[(i + k) % 4]); e.quad(d, 0, e.len, a, a + .025, .012, 0x857f71); for (let s = .4 + (i % 2) * .65; s < e.len; s += 1.35) { e.quad(d, s, s + .025, a, c, .012, 0x857f71); if ((Math.round(s * 7) + i) % 3 === 0) e.quad(d, s + .03, Math.min(e.len, s + 1.33), a + .03, c, .008, STONE[(i + 2) % 4]); } } }
/** One bay of plastered or doored wall on a face. kind: d doors, w small window, p plaster. */
function bay({ b, d }, e, s0, s1, y0, y1, kind, lit) {
  e.quad(b, s0, s1, y0, y1, 0, PLASTER); e.quad(b, s0, s1, y1 - .32, y1 - .14, .03, WOOD); e.quad(d, s0, s1, y0 + .0, y0 + .16, .03, WOOD);
  const m = (s0 + s1) / 2, w = (s1 - s0) / 2 - (kind === 'w' ? .75 : .3); if (kind === 'p') { e.quad(b, s0, s1, y0 + 1, y0 + 1.14, .03, WOOD); return; }
  const a = kind === 'w' ? y0 + .75 : y0 + .1, t = y1 - .45; e.quad(b, m - w - .1, m + w + .1, a - .1, t + .1, .03, DARK); e.quad(b, m - w, m + w, kind === 'w' ? a : a + .45, t, .05, PAPER, lit ? GLOW : 0);
  const n = kind === 'w' ? 2 : 4; for (let i = 0; i < n; i++) { const l = m - w + i * 2 * w / n; for (const q of [0, .33, .66]) e.quad(d, l + q * 2 * w / n - (q ? .012 : .045), l + q * 2 * w / n + (q ? .012 : .045), a, t, .07, DARK); } for (let y = a + .6; y < t; y += .3) e.quad(d, m - w, m + w, y, y + .025, .07, DARK);
}

function mainHall(L) {
  const { b, d } = L, hx = 7.8, hz = 3.2, base = .6, fl = 1.2, cap = 3.95, w = 2.6;
  const T = rect(-10.2, 9.8, -5.2, 5.6); prism(b, T, -3, -2.2, STONE[1], { top: null }); box4(-10.2, 9.8, -5.2, 5.6).forEach((e, k) => blocks(L, e, -2.2, base, k)); prism(b, T, base, base, 0xb5ae9f);
  stair(b, 5.2, 5.6, [0, 1], 2, -1.6, base, 2.4, STONE[0], { cheek: .2 });
  addBox(b, -hx, hx, fl - .22, fl, -hz, hz + .3, FLOOR, 0, { bottom: true });
  for (const i of range(7)) for (const z of [-hz, hz]) { const x = -hx + i * w; addBox(d, x - .28, x + .28, base, base + .14, z - .28, z + .28, STONE[2]); post(b, x, z, base, cap, .17, WOOD, 6); }
  for (const x of [-hx, hx]) post(b, x, 0, base, cap, .17, WOOD, 6);
  const F = box4(-hx, hx, -hz, hz), I = box4(-hx, hx, -hz, 1.1)[0]; // front wall set back behind a veranda
  ['d', 'd', '', '', 'd', 'w'].forEach((k, i) => k && bay(L, I, i * w + .12, i * w + w - .12, fl, cap, k, i === 1 || i === 4));
  for (const i of range(6)) bay(L, F[2], i * w + .15, i * w + w - .15, fl, cap, i === 2 || i === 3 ? 'd' : i % 2 ? 'w' : 'p');
  for (const k of [1, 3]) { const e = F[k], o = k === 1 ? 2.1 : 0; bay(L, e, o + .15, o + 2.1, fl, cap, 'p'); bay(L, e, o + 2.3, o + 4.15, fl, cap, 'w'); }
  for (const s of [-1, 1]) { const x = s * w; b.pushQuad(0, [x, fl, -hz], [x, fl, 1.1], [x, cap, 1.1], [x, cap, -hz], PLASTER, [-s, 0, 0]); post(b, x, 1.1, fl, cap, .13, WOOD, 5); for (const y of [fl + 1, fl + 2]) ribbon(d, [[x - s * .02, y, -hz], [x - s * .02, y, 1.1]], .13, WOOD); }
  // Railed raised floor on the two east bays, name board, beam and bird-wing brackets.
  for (const y of [fl + .1, fl + .62]) ribbon(b, [[w, y, hz + .3], [hx + .1, y, hz + .3], [hx + .1, y, 1.1]], y > fl + .5 ? .1 : .14, DARK); for (const i of range(9)) ribbon(d, [[lerp(w, hx, i / 8), fl, hz + .31], [lerp(w, hx, i / 8), fl + .62, hz + .31]], .08, DARK, { across: [1, 0, 0] });
  addBox(b, -1.15, 1.15, cap - .15, cap + .5, hz + .32, hz + .4, 0x25292a, 0, { bottom: true }); for (const k of [-1, 0, 1]) addBox(d, k * .7 - .2, k * .7 + .2, cap, cap + .36, hz + .4, hz + .42, 0xcfcabb);
  for (const e of F) { e.bar(b, -.2, e.len + .2, cap - .25, cap + .02, -.1, .1, WOOD); e.bar(b, -.6, e.len + .6, cap + .3, cap + .52, -.12, .12, DARK); const n = Math.round(e.len / w); for (const i of range(n + 1)) { const s = i * e.len / n; e.bar(d, s - .06, s + .06, cap - .05, cap + .28, 0, .62, 0x7d6350); } for (const i of range(n)) e.quad(d, (i + .35) * e.len / n, (i + .65) * e.len / n, cap + .02, cap + .3, .06, 0x7d6350); e.quad(b, 0, e.len, cap, cap + .6, 0, 0xc4bba9); }
  giwaRoof(L, { ex: 9.9, ez: 5.3, rx: 6.9, hx, hz, eave: cap + .42, ridge: cap + 3.7, split: .52, lift: .5, nx: 8, rows: .42, rowW: .15, gap: .5, rise: .35, ridgeH: .5, soffit: 0x7a6350, rafter: 0x6a5040, gable: 0xc9c2b2 });
}

/** Inner quarters: a long body with an open veranda on the court side and a lower wing at its north end. */
function inner(L) {
  const { b, d } = L, body = l => {
    const hx = 6, hz = 2.5, base = .35, fl = .85, cap = 3.2, w = 2.4, F = box4(-hx, hx, -hz, hz), I = box4(-hx, hx, -hz, 1)[0];
    prism(l.b, rect(-hx - .9, hx + .9, -hz - .9, hz + 1.1), -1.5, base, 0xb4afa3); addBox(l.b, -hx, hx + .6, fl - .16, fl, -hz - .5, hz + .3, FLOOR, 0, { bottom: true });
    for (const i of range(6)) for (const z of [-hz, hz]) post(l.b, -hx + i * w, z, base, cap, .13, WOOD, 5);
    ['d', '', '', 'd', 'd'].forEach((k, i) => k && bay(l, I, i * w + .1, i * w + w - .1, fl, cap, k, i === 3)); for (const i of range(5)) bay(l, F[2], i * w + .12, i * w + w - .12, fl, cap, i % 2 ? 'w' : 'd'); for (const k of [1, 3]) { bay(l, F[k], k === 1 ? 1.6 : .12, k === 1 ? 3.25 : 1.7, fl, cap, 'd', k === 1); bay(l, F[k], k === 1 ? 3.4 : 1.85, k === 1 ? 4.9 : 3.4, fl, cap, 'd'); }
    for (const e of F) { e.bar(l.b, -.2, e.len + .2, cap - .22, cap, -.08, .08, WOOD); e.quad(l.b, 0, e.len, cap, cap + .45, 0, 0xc4bba9); }
    giwaRoof(l, { ex: hx + 1.5, ez: 3.9, rx: 4.6, hx, hz, eave: cap + .1, ridge: cap + 2.7, split: .5, lift: .4, nx: 6, rows: .45, rowW: .16, gap: .6, rise: .35, ridgeH: .42, soffit: 0x7a6350, rafter: 0x6a5040, gable: 0xc9c2b2 });
  }, wing = l => {
    const hx = 4.4, hz = 1.8, base = .3, fl = .75, cap = 2.7, w = 2.2, F = box4(-hx, hx, -hz, hz);
    prism(l.b, rect(-hx - .6, hx + .6, -hz - .7, hz + .8), -1.5, base, 0xb4afa3); for (const i of range(5)) for (const z of [-hz, hz]) post(l.b, -hx + i * w, z, base, cap, .12, WOOD, 5);
    addBox(l.b, -hx, hx, fl - .16, fl, -hz, hz + .3, FLOOR, 0, { bottom: true }); for (const i of [1, 2, 3]) { bay(l, F[0], i * w + .1, i * w + w - .1, fl, cap, i === 2 ? 'w' : 'd'); bay(l, F[2], (3 - i) * w + .1, (3 - i) * w + w - .1, fl, cap, 'p'); } bay(l, F[1], .1, 3.5, fl, cap, 'w');
    for (const e of F) { e.bar(l.b, -.2, e.len + .2, cap - .2, cap, -.08, .08, WOOD); e.quad(l.b, 0, e.len, cap, cap + .4, 0, 0xc4bba9); }
    giwaRoof(l, { ex: hx + 1.2, ez: 2.9, rx: 3.6, hx, hz, eave: cap + .1, ridge: cap + 1.9, split: .5, lift: .3, nx: 4, rows: .5, rowW: .17, gap: .7, rise: .3, ridgeH: .35, seg: 2, soffit: 0x7a6350, rafter: 0x6a5040, gable: 0xc9c2b2 });
  };
  part(L, body, Math.PI / 2, 5.2, 1.6); part(L, wing, 0, -3.4, -2.8);
}

/** Gahangnu: red painted gate, three bays, doors with the taegeuk below and an open railed floor above. */
function gate(L) {
  const { b, d } = L, hx = 3.9, hz = 1.75, fl = 3.1, cap = 5.35, G = .55;
  const F = box4(-hx, hx, -hz, hz), P = box4(-hx - 1, hx + 1, -hz - 1, hz + 1); prism(b, rect(-hx - 1, hx + 1, -hz - 1, hz + 1), -2, G, 0x9d968a); P.forEach((e, k) => blocks(L, e, -.3, G, k)); stair(b, 0, hz + 1, [0, 1], 3.2, -.35, G, 1.1, STONE[0]);
  for (const i of range(4)) for (const z of [-hz, hz]) { const x = -hx + i * 2.6; post(b, x, z, G, G + .75, .34, STONE[2], 6, .26); post(b, x, z, G + .75, fl, .22, 0x8f3029, 7); post(b, x, z, fl, cap, .17, 0x8f3029, 6); }
  for (const s of [-1, 1]) { b.pushQuad(0, [s * 1.3, G, -.05], [s * hx, G, -.05], [s * hx, fl, -.05], [s * 1.3, fl, -.05], 0x7c2f29, [0, 0, 1]);
    const c = [s * 2.6, 1.9], disk = (r, a0, a1, h, z) => { for (const i of range(8)) { const [u, v] = [i, i + 1].map(k => a0 + (a1 - a0) * k / 8); d.pushTri(0, [c[0], c[1], z], [c[0] + Math.cos(u) * r, c[1] + Math.sin(u) * r, z], [c[0] + Math.cos(v) * r, c[1] + Math.sin(v) * r, z], h, [0, 0, 1]); } };
    disk(.8, 0, Math.PI, 0xa8432f, 0); disk(.8, Math.PI, Math.PI * 2, 0x35519a, 0); for (const [x, h] of [[-.4, 0x35519a], [.4, 0xa8432f]]) for (const i of range(8)) { const [u, v] = [i, i + 1].map(k => k / 8 * Math.PI * 2); d.pushTri(0, [c[0] + x, c[1], .01], [c[0] + x + Math.cos(u) * .4, c[1] + Math.sin(u) * .4, .01], [c[0] + x + Math.cos(v) * .4, c[1] + Math.sin(v) * .4, .01], h, [0, 0, 1]); } }
  addBox(b, -hx - .75, hx + .75, fl - .3, fl, -hz - .75, hz + .75, 0x8a4a3c, 0, { bottom: true });
  for (const e of box4(-hx - .7, hx + .7, -hz - .7, hz + .7)) { ribbon(b, [e.p(0, fl + .85, 0), e.p(e.len, fl + .85, 0)], .12, 0x8f3029); ribbon(b, [e.p(0, fl + .25, 0), e.p(e.len, fl + .25, 0)], .36, 0x7f5a48); const n = Math.round(e.len / .9); for (const i of range(n + 1)) ribbon(d, [e.p(i * e.len / n, fl), e.p(i * e.len / n, fl + .85)], .09, GREEN, { across: [e.dx, 0, e.dz] }); }
  for (const e of F) { e.bar(b, -.2, e.len + .2, cap - .3, cap, -.09, .09, GREEN); brackets(L, e, cap, cap + .75, .87); e.quad(b, 0, e.len, fl, fl + .02, 0, RED); }
  addBox(b, -.95, .95, cap - .15, cap + .55, hz + .45, hz + .53, 0x25292a, 0, { bottom: true }); for (const k of [-1, 0, 1]) addBox(d, k * .55 - .17, k * .55 + .17, cap, cap + .38, hz + .53, hz + .55, 0xd5d0c1);
  giwaRoof(L, { ex: 6, ez: 3.75, rx: 3.9, hx, hz, eave: cap + .55, ridge: cap + 3.1, split: .5, lift: .5, nx: 6, rows: .45, rowW: .16, gap: .45, rise: .3, ridgeH: .42, soffit: 0x5d8574, rafter: 0x8a4f40, gable: 0x8a4a3c });
}

/** Rubble wall under a small tiled cap. */
function wall(L, p, q, y0, y1, h = 1.7) {
  const { b, d } = L, l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l], at = (c, k, y) => [c[0] + n[0] * k, y, c[1] + n[1] * k];
  for (const s of [-1, 1]) { b.pushQuad(0, at(p, s * .28, y0 - 1.6), at(q, s * .28, y1 - 1.6), at(q, s * .24, y1 + h), at(p, s * .24, y0 + h), 0xa39a89, [n[0] * s, 0, n[1] * s]); const m = Math.round(l / .62); for (const i of range(m)) for (const j of [0, 1, 2]) { const u = (i + (j % 2) * .5 + .08) / m, v = Math.min(1, u + .8 / m), P = (t, y) => { const c = [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; return at(c, s * .3, lerp(y0, y1, t) + y); }; d.pushQuad(0, P(u, .1 + j * .5), P(v, .12 + j * .5), P(v, .48 + j * .5), P(u, .5 + j * .5), [0x8d8475, 0xb2a998, 0x9c8a74, 0x857e73][(i * 3 + j) % 4], [n[0] * s, 0, n[1] * s]); } }
  tent(b, [[p[0], y0 + h + .05, p[1]], [q[0], y1 + h + .05, q[1]]], 1, .42, TILE);
}

export function build() {
  const L = createLeveled({ flat: true, seed: 74, emissive: [1, .78, .48], matte: { rough: .85, metal: 0 } }), O = [5.1, 30.5], at = (x, z) => [x - O[0], z - O[1]];
  part(L, mainHall, 0, 0, 0); part(L, inner, 0, ...at(-17, 41.5), -2.1); part(L, gate, 0, ...at(22.8, 101.9), -3.7);
  wall(L, at(17.8, 102), at(11.5, 103.5), -3.9, -4.1); wall(L, at(30.6, 102), at(36.5, 102), -3.6, -3.4);
  // Small side gate beside the main one.
  part(L, l => { for (const x of [-.95, .95]) post(l.b, x, 0, -.4, 2.3, .14, 0x8f3029, 6); addBox(l.b, -1.1, 1.1, 2.1, 2.35, -.1, .1, GREEN); l.b.pushQuad(0, [-.85, 0, 0], [.85, 0, 0], [.85, 2.1, 0], [-.85, 2.1, 0], 0x7c2f29, [0, 0, 1]); giwaRoof(l, { kind: 'matbae', ex: 1.7, ez: .95, rx: 1.65, hx: 1, hz: .3, eave: 2.35, ridge: 3.1, lift: .1, nx: 2, rows: .4, rowW: .16, gap: .5, rise: .1, ridgeH: .25, seg: 2, plain: true }); }, 0, ...at(29.3, 102), -3.6);
  return L;
}
