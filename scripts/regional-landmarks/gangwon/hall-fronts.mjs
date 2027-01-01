// Cheap door, window and plank fronts for the wonju-hanok hall builder, so a whole temple yard fits one triangle budget.
import { C, hall, roof } from './wonju-hanok.mjs';

/** One side of a hall. kinds: d door, w window, b planks, g green shutters, - plain wall. Local x runs along the side, z is the wall plane. */
export function front(f, bays, z, y, H, kinds, o = {}) {
  let x = -bays.reduce((a, v) => a + v, 0) / 2; const pn = o.panel || C.plaster, wd = o.wood || C.timber;
  bays.forEach((w, i) => {
    const a = x + 0.2, c = x + w - 0.2, K = kinds[i % kinds.length]; x += w;
    const Q = (p, q, r, t, d, h, b = 0) => f.poly([[p, r, z + d], [q, r, z + d], [q, t, z + d], [p, t, z + d]], b ? h : f.v(h, 0.07), b);
    if (K === 'o') return;
    if (K === '-') { Q(a, c, y, y + H, 0, pn); Q(a, c, y + H * 0.42, y + H * 0.5, 0.05, wd); return; }
    if (K === 'b') { const n = Math.max(2, Math.round((c - a) / 0.6)); for (let j = 0; j < n; j++) Q(a + (c - a) * j / n, a + (c - a) * (j + 1) / n, y, y + H, 0, pn); return; }
    const lo = K === 'd' ? y + 0.12 : y + H * 0.36, hi = y + H * 0.84, n = o.leaves || 2, lit = o.glow === i;
    Q(a, c, y, lo, 0, K === 'd' ? wd : pn); Q(a, c, hi, y + H, 0, pn); Q(a, c, hi - 0.06, hi + 0.08, 0.06, wd);
    for (let j = 0; j < n; j++) {
      const p = a + (c - a) * j / n, q = a + (c - a) * (j + 1) / n, m = lo + (hi - lo) * (K === 'd' ? 0.3 : 0) + 0.06;
      Q(p, q, lo, hi, 0.02, wd); Q(p + 0.08, q - 0.08, m, hi - 0.08, 0.045, lit ? '#e8c88a' : o.leaf || C.paper, lit ? 2 : 0);
      if (o.bars) { for (const t of [0.35, 0.65]) Q(p, q, m + (hi - m) * t - 0.02, m + (hi - m) * t + 0.02, 0.06, wd); Q((p + q) / 2 - 0.02, (p + q) / 2 + 0.02, m, hi, 0.065, wd); }
    }
  });
}
/** hall() with those fronts instead of its lattice bays; sides = { s, n, e, w } kind strings. */
export function small(f, o, sides, fo = {}) {
  const h = hall(f, { ...o, faces: { s: 'open', n: 'open', e: 'open', w: 'open' } }), { X, Z } = h;
  for (const [k, r, b, d] of [['s', 0, o.bx, Z - (o.porch ? o.bz.at(-1) : 0)], ['n', Math.PI, [...o.bx].reverse(), Z], ['e', Math.PI / 2, [...o.bz].reverse(), X], ['w', -Math.PI / 2, o.bz, X]])
    if (sides[k]) front(f.at(0, 0, r), b, d - 0.04, o.base, o.colH, sides[k], k === 's' ? fo : { ...fo, bars: false, glow: -1 });
  return h;
}
/** Background hall: stone base, fronts, posts on the front row only, full tiled roof. About 450 triangles. */
export function lite(f, o, sides, fo = {}) {
  const sum = a => a.reduce((t, v) => t + v, 0), X = sum(o.bx) / 2, Z = sum(o.bz) / 2, y = o.base, H = o.colH, P = X + (o.podiumOut ?? 0.8), Q = Z + (o.podiumOut ?? 0.8), post = o.post || C.timber, beam = o.beam || post;
  f.box(-P, P, -(o.deep ?? 4), y - 0.2, -Q, Q, o.stones ? C.stoneDark : C.stone, { skip: 'tb', low: 0.6 }); f.box(-P - 0.05, P + 0.05, y - 0.2, y, -Q - 0.05, Q + 0.05, C.stoneHi);
  for (const [k, r, b, d, w] of [['s', 0, o.bx, Z, X], ['n', Math.PI, [...o.bx].reverse(), Z, X], ['e', Math.PI / 2, [...o.bz].reverse(), X, Z], ['w', -Math.PI / 2, o.bz, X, Z]]) {
    const g = f.at(0, 0, r), W2 = r % Math.PI ? Q : P, D2 = r % Math.PI ? P : Q;
    if (o.stones && k !== 'n') { const n = Math.round(2 * W2 / o.stones), h = (y - 0.2) / 2; for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const e = j ? 0.5 : 0, a = Math.max(-W2, -W2 + 2 * W2 * (i - e) / n), c = Math.min(W2, -W2 + 2 * W2 * (i + 1 - e) / n); g.poly([[a + 0.02, j * h + 0.02, D2 + 0.03], [c - 0.02, j * h + 0.02, D2 + 0.03], [c - 0.02, (j + 1) * h, D2 + 0.03], [a + 0.02, (j + 1) * h, D2 + 0.03]], f.v(C.stone, 0.16)); } }
    front(g, b, d - 0.04, y, H, sides[k], k === 's' ? fo : { ...fo, glow: -1 });
    g.poly([[-w, y + H - 0.3, d + 0.06], [w, y + H - 0.3, d + 0.06], [w, y + H + 0.68, d + 0.06], [-w, y + H + 0.68, d + 0.06]], beam);
    let x = -w; for (const v of [0, ...b]) { x += v; if (k === 's') g.box(x - 0.17, x + 0.17, y, y + H, d - 0.05, d + 0.16, post, { skip: 'nbt' }); else g.poly([[x - 0.15, y, d + 0.03], [x + 0.15, y, d + 0.03], [x + 0.15, y + H, d + 0.03], [x - 0.15, y + H, d + 0.03]], post); }
  }
  for (const st of o.steps || []) { const n = Math.max(2, Math.round((y - (st.y0 || 0)) / 0.25)), h = (y - (st.y0 || 0)) / n, g = f.at(st.at || 0, st.side === 'n' ? -Q : Q, st.side === 'n' ? Math.PI : 0); for (let i = 0; i < n; i++) g.box(-st.w / 2, st.w / 2, -0.6, y - h * (i + 1), 0.3 * i, 0.3 * i + 0.34, C.stoneHi, { skip: 'nb', low: 0.8, amt: 0.1 }); }
  const plate = y + H + 0.32, eave = plate + 0.42 - o.over * 0.12;
  return roof(f, { lod: 2, rows: 2, rafters: 0, pitch: 1.7, lift: 0.4, split: 0.42, tip: C.timberDark, ...o, EX: X + (o.overEnd ?? o.over), EZ: Z + o.over, eave, plate, wallX: X, wallZ: Z });
}
