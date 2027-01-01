// What grows on the high tops, as far as a source names it for that mountain (peaks.js): yews (주목) with their dead trunks on Taebaeksan, Deogyusan and
//   Sobaeksan, dwarf stone pines (눈잣나무) round Daecheongbong, royal azaleas and azaleas, eulalia fields (억새), short mountain grass, juniper.
//   They change with the month: azaleas flower in May, eulalia turns silver in October and stands as straw all winter. frost.js whitens them.
// ESTIMATES: every single plant, its size and place, the number of plants (far fewer than in the real stands), flowering weeks by height.
import { hash, tint, mix } from '../nature/kit.js';
const { sin, cos, PI, max, min, abs } = Math, BARK = [.36, .27, .21], DEAD = [.62, .6, .57];
/** How a plant looks in month m (1..12): leaf colour, flower share, straw share */
export function look(kind, m) {
  if (kind === 'azalea') return { leaf: m < 5 || m > 10 ? null : m > 9 ? [.55, .24, .12] : [.27, .37, .17], flower: m === 5 ? .8 : 0, straw: 0 };
  if (kind === 'eulalia') return { leaf: m > 4 && m < 10 ? [.35, .46, .2] : [.62, .53, .36], flower: m > 8 && m < 12 ? 1 : 0, straw: m > 9 || m < 5 ? 1 : 0 };
  if (kind === 'grass') return { leaf: m > 4 && m < 10 ? [.33, .44, .19] : [.57, .49, .33], flower: 0, straw: m > 9 || m < 5 ? 1 : 0 };
  if (kind === 'shrubs') return { leaf: m > 4 && m < 11 ? (m > 9 ? [.5, .33, .13] : [.25, .36, .16]) : null, flower: 0, straw: 0 };
  return { leaf: { yew: [.13, .235, .13], pine: [.15, .27, .15], juniper: [.2, .3, .2] }[kind], flower: 0, straw: 0 };
}
// bare twigs: they carry the rime of a winter morning
function twigs(o, h, r, n, seed, col) {
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + hash(seed, i, 1), l = .5 + .5 * hash(seed, i, 2), m = [sin(a) * r * .45 * l, h * .55, cos(a) * r * .45 * l], e = [sin(a) * r * l, h * (.75 + .25 * l), cos(a) * r * l]; o.bar([0, -.05, 0], m, .018, .012, 3, col).bar(m, e, .012, .005, 3, col); }
}
const KIND = {
  yew(far, near, s, L) { // short, thick, leaning trunk; dark flat clouds of needles, bare stubs on the weather side
    const h = 2.6 + 2 * s(1), lean = (s(2) - .5) * .5, top = [lean, h * .8, lean * .5]; far.bar([0, -.3, 0], top, .2 + .08 * s(3), .07, 6, BARK);
    for (let i = 0; i < 5; i++) { const a = i * 2.4 + s(4) * 6, y = h * (.34 + .15 * i), r = (1.3 - .17 * i) * (.8 + .4 * s(5 + i)); far.rock(lean * y / h + sin(a) * r * .5, y, cos(a) * r * .5, r, r * .58, r * .9, tint(L.leaf, .85 + .35 * s(10 + i)), { seed: i + s.n, rough: .35, sunk: .3, sides: 6, rows: 2, smooth: true }); }
    near.bar(top, [lean + .3, h * 1.08, .1], .05, .01, 4, DEAD).bar([lean * .5, h * .5, 0], [lean * .5 - .7, h * .62, .3], .05, .012, 4, DEAD);
  },
  snag(far, near, s) { // a dead yew or fir: silver wood, broken top, stubs of limbs
    const h = 2.4 + 2.2 * s(1), l = (s(2) - .5) * .6; far.bar([0, -.3, 0], [l * .4, h * .55, 0], .19, .13, 7, DEAD).bar([l * .4, h * .55, 0], [l, h, .1], .13, .03, 6, tint(DEAD, .95));
    for (let i = 0; i < 6; i++) { const a = i * 2.2 + s(3) * 6, y = h * (.3 + .1 * i), q = .35 + .6 * s(4 + i); (i % 2 ? near : far).bar([l * y / h, y, 0], [l * y / h + sin(a) * q, y + .1 + .3 * s(10 + i), cos(a) * q], .045, .008, 4, tint(DEAD, .85 + .25 * s(20 + i))); }
  },
  pine(far, near, s, L) { for (let i = 0; i < 4; i++) { const a = i * 1.7 + s(1) * 6, d = .55 * s(2 + i), r = .5 + .35 * s(6 + i); far.rock(sin(a) * d, 0, cos(a) * d, r, r * .5, r * .85, tint(L.leaf, .8 + .4 * s(10 + i)), { seed: s.n + i, rough: .45, sunk: .2, sides: 6, rows: 2 }); } near.bar([0, 0, 0], [.5, .25, .3], .04, .02, 4, BARK); },
  juniper(far, near, s, L) { for (let i = 0; i < 5; i++) { const a = i * 2.4 + s(1) * 6, d = i ? .28 + .2 * s(2 + i) : 0, h = (i ? .5 : .85) + .4 * s(8 + i); far.rock(sin(a) * d, 0, cos(a) * d, .26, h * .6, .26, tint(L.leaf, .75 + .5 * s(14 + i)), { seed: s.n + i, rough: .5, sunk: .12, sides: 5, rows: 2 }); } },
  shrubs(far, near, s, L) { const h = .7 + .8 * s(1), r = .5 + .35 * s(2); twigs(far, h, r, 6, s.n, BARK); if (L.leaf) far.rock(0, h * .35, 0, r, h * .42, r, tint(L.leaf, .8 + .4 * s(3)), { seed: s.n, rough: .45, sunk: .1, sides: 6, rows: 2 }); },
  azalea(far, near, s, L) {
    const h = .9 + .7 * s(1), r = .55 + .35 * s(2); twigs(far, h, r, 7, s.n, tint(BARK, 1.15)); if (!L.leaf) return;
    far.rock(0, h * .3, 0, r, h * .42, r, mix(tint(L.leaf, .8 + .4 * s(3)), [.86, .48, .62], L.flower * .75), { seed: s.n, rough: .45, sunk: .1, sides: 7, rows: 2 });
    if (L.flower) for (let i = 0; i < 9; i++) { const a = i * 2.4, q = r * (.5 + .45 * s(5 + i)); near.rock(sin(a) * q, h * (.75 + .3 * s(20 + i)), cos(a) * q, .09, .07, .09, [.88, .5 + .15 * s(30 + i), .66], { seed: i, sides: 5, rows: 2, sunk: .3 }); }
  },
  eulalia(far, near, s, L) {
    const n = 9, h = L.straw ? 1.15 : .95; far.mark(0, 0, h);
    for (let i = 0; i < n; i++) { const a = s(i) * 6.3, d = .42 * s(10 + i), k = h * (.7 + .5 * s(20 + i)); far.blade(sin(a) * d, -.03, cos(a) * d, k, .03, s(30 + i) * 6.3, .25 * s(40 + i), tint(L.leaf, .8 + .4 * s(50 + i))); if (L.flower && i % 2) far.blade(sin(a) * d, k * .8, cos(a) * d, .34, .07, s(30 + i) * 6.3, .16, [.8, .76, .68]); }
    far.mark();
  },
  grass(far, near, s, L) { near.mark(0, 0, .4); for (let i = 0; i < 8; i++) { const a = s(i) * 6.3, d = .35 * s(10 + i); near.blade(sin(a) * d, -.02, cos(a) * d, .22 + .22 * s(20 + i), .035, s(30 + i) * 6.3, .14, tint(L.leaf, .8 + .4 * s(40 + i))); } near.mark(); },
};
const COUNT = { eulalia: 8, grass: 7 }; // tufts for each unit in peaks.js
/** Which plants a summit has: [kind, number, [from, to] metres from the top] */
export function stand(parts) {
  const S = parts.sheet || 2, out = []; for (const k of Object.keys(KIND)) if (parts[k]) out.push([k, parts[k] * (COUNT[k] || 1), k === 'snag' ? [S * .5 + 2.5, S * .5 + 4] : [S + 1.5, k === 'eulalia' || k === 'grass' ? Math.sqrt((S + 1.5) ** 2 + parts[k] * COUNT[k] * (k === 'grass' ? .8 : 1.5)) : S + (k === 'yew' ? 34 : 24)]]);
  if (parts.yew) out.push(['snag', max(1, parts.yew >> 2), [S + 4, S + 30]]); return out;
}
/** s { x, z, seed, parts, month }: everything stands free of rocks, ways and buildings; far fewer on low settings */
export function* build(s, env, out) {
  const { far, near } = out; let id = 0;
  for (const [kind, n, [a0, a1]] of stand(s.parts)) {
    const L = look(kind, s.month), few = env.low ? .5 : 1, pad = kind === 'yew' || kind === 'snag' ? .5 : .15;
    for (let i = 0; i < n * few; i++) {
      id++; const a = hash(s.seed, id, 1) * 2 * PI, d = a0 + (a1 - a0) * Math.sqrt(hash(s.seed, id, 2)), x = s.x + sin(a) * d, z = s.z + cos(a) * d; yield;
      if (s.path?.some(q => abs(q[0] - x) < 1.6 && abs(q[1] - z) < 1.6) || !env.free(x, z, pad)) continue;
      const y = env.H(x, z), r = k => hash(s.seed * 131 + id, k, 7); r.n = id; far.at(x, y, z, r(99) * 6.3); near.at(x, y, z, r(99) * 6.3);
      KIND[kind](far, near, r, L); if (pad === .5) out.solid(x, z, .22, y + 2);
    }
  }
}
