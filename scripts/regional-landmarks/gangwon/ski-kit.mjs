// Resort base helpers: condominium slabs on mapped outlines, pitched and flat roofs, ski houses and lifts.
// Plan coordinates are metres from the site origin, x east and z south, so the models use ry 0.
import { ShapeUtils, Vector2 } from 'three';
import { mix, range, Site } from '../../gen-taebaek-kit.mjs';

export { mix, range, Site };
export const GLASS = ['#2b3b46', '#364a56', '#435964', '#536c78'], LIT = '#8f9a92';
const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
export const wind = p => area(p) > 0 ? [...p].reverse() : p;
// Mitred offset of a wound plan, out positive.
export function offset(p, d) {
  return p.map((b, i) => {
    const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], n = (u, v) => { const L = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [-(v[1] - u[1]) / L, (v[0] - u[0]) / L]; };
    const m = n(a, b), k = n(b, c), q = Math.max(.45, 1 + m[0] * k[0] + m[1] * k[1]);
    return [b[0] + (m[0] + k[0]) / q * d, b[1] + (m[1] + k[1]) / q * d];
  });
}
export const inside = (p, x, z) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) r = !r; } return r; };

export class Resort extends Site {
  constructor(id, o) { super(id, o); this.foot = []; }
  cap(plan, y, color, shade = 1) {
    const v = plan.map(q => new Vector2(q[0], -q[1]));
    for (const t of ShapeUtils.triangulateShape(v, [])) { const f = t.map(i => [plan[i][0], y, plan[i][1]]); this.face(area(f.map(q => [q[0], q[2]])) > 0 ? f.reverse() : f, color, { shade: [shade, shade, shade] }); }
  }
  // Run fn(length, index) for each edge in a frame with +x along the wall, +z outward and its middle at x = 0.
  walls(plan, y, fn) {
    plan.forEach((a, i) => { const b = plan[(i + 1) % plan.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L > .3) this.at((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, Math.atan2(-dz, dx), () => fn(L, i)); });
  }
  pane(x0, x1, y0, y1, z, lit = .1) {
    const g = this.rng() < lit; this.face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], g ? LIT : GLASS[this.rng() * 4 | 0], { glow: g, shade: g ? undefined : [.85, .85, 1.2, 1.2] });
  }
  // Full height glazing with mullions and transoms.
  glazing(x0, x1, y0, y1, n, rows, { z = .1, lit = .3, frame = '#565b5c', bar = .14 } = {}) {
    const w = (x1 - x0) / n, h = (y1 - y0) / rows; this.face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], frame);
    for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) this.pane(x0 + i * w + bar / 2, x0 + (i + 1) * w - bar / 2, y0 + j * h + bar / 2, y0 + (j + 1) * h - bar / 2, z + .07, lit);
  }
  /* Storeyed block. plan wound by wind(). style of the floors: 'balcony' has slabs and solid parapets, 'window' plain
     openings, 'band' ribbon windows. quiet: wall indices left as plain gable walls with a stair window column. */
  block(plan, { y = 0, skirt = 6, h, ground = 4.2, floor = 3, wall = '#d8d2c4', base = '#8d867b', trim = '#f0ece2', bay = 6, style = 'balcony', quiet = [], lit = .1, piers = true, shop = 2, short = 7, accent } = {}) {
    plan = wind(plan); this.foot.push({ plan, y, h });
    const n = Math.max(1, Math.round((h - ground) / floor)), f = (h - ground) / n;
    this.walls(plan, y, (L, i) => {
      const e = L / 2;
      this.face([[-e, -skirt, 0], [e, -skirt, 0], [e, ground, 0], [-e, ground, 0]], base, { shade: [.62, .62, 1, 1] });
      this.face([[-e, ground, 0], [e, ground, 0], [e, h, 0], [-e, h, 0]], quiet.includes(i) && accent ? accent : wall, { shade: [.86, .86, 1.03, 1.03] });
      this.box(0, ground - .3, .22, L + .3, ground + .15, .44, trim, { bottom: true, skip: 'b' });
      if (L < short || quiet.includes(i)) { if (L > 3) for (let k = 0; k < n; k++) this.pane(-.8, .8, ground + k * f + .8, ground + k * f + 2.2, .12, lit); return; }
      const m = Math.max(1, Math.round((L - 1.2) / bay)), w = (L - 1.2) / m, X = k => -e + .6 + k * w;
      if (shop) for (let k = 0; k < m; k++) this.glazing(X(k) + .45, X(k + 1) - .45, .35, ground - .7, shop, 1, { lit: .3 });
      for (let j = 0; j < n; j++) {
        const y0 = ground + j * f;
        for (let k = 0; k < m; k++) {
          if (style === 'window') { this.pane(X(k) + w * .2, X(k + 1) - w * .2, y0 + .8, y0 + f - .55, .12, lit); }
          else if (style === 'band') this.pane(X(k) + .16, X(k + 1) - .16, y0 + .9, y0 + f - .35, .12, lit);
          else this.pane(X(k) + .5, X(k + 1) - .5, y0 + .15, y0 + f - .4, .12, lit);
        }
        if (style === 'balcony') { const c = this.tint(trim, .04); this.face([[-e + .6, y0 - .15, 1.15], [e - .6, y0 - .15, 1.15], [e - .6, y0 + .95, 1.15], [-e + .6, y0 + .95, 1.15]], c); this.face([[-e + .6, y0 - .15, 0], [e - .6, y0 - .15, 0], [e - .6, y0 - .15, 1.15], [-e + .6, y0 - .15, 1.15]], c, { shade: [.4, .4, .6, .6] }); }
        else if (style === 'window') this.face([[-e + .5, y0 + .42, .26], [e - .5, y0 + .42, .26], [e - .5, y0 + .78, .08], [-e + .5, y0 + .78, .08]], trim);
      }
      if (piers) for (let k = 0; k <= m; k++) this.box(X(k), ground, style === 'balcony' ? .66 : .25, style === 'balcony' ? .34 : .6, h, style === 'balcony' ? 1.32 : .5, wall, { top: false, skip: 'b' });
    });
    return this;
  }
  flat(plan, y, { rim = 1.1, trim = '#e8e3d8', deck = '#7c7b76', out = .35 } = {}) {
    plan = wind(plan); this.cap(plan, y, deck); const o = offset(plan, out);
    this.walls(o, y, L => { const e = L / 2; this.face([[-e, -.5, 0], [e, -.5, 0], [e, rim, 0], [-e, rim, 0]], trim); this.face([[-e, rim, 0], [e, rim, 0], [e - .3, rim, -out - .3], [-e + .3, rim, -out - .3]], trim); this.face([[e, 0, -out - .3], [-e, 0, -out - .3], [-e, rim, -out - .3], [e, rim, -out - .3]], trim, { shade: [.6, .6, .9, .9] }); this.face([[-e, -.5, -out - .1], [e, -.5, -out - .1], [e, -.5, 0], [-e, -.5, 0]], trim, { shade: [.5, .5, .6, .6] }); });
  }
  // Hipped skirt of seamed sheet all round a plan, with a flat crown.
  mansard(plan, y, { out = 1.2, run = 5, rise = 5, color = '#5a6a63', trim = '#ece6d9', pitch = 3, crown } = {}) {
    plan = wind(plan); const a = offset(plan, out), b = offset(plan, -run);
    this.cap(b, y + rise, crown || mix(color, '#2a2a2a', .25));
    a.forEach((p, i) => {
      const j = (i + 1) % a.length, q = a[j], s = b[j], r = b[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / pitch)), at = (u, v, t) => u.map((c, k) => c + (v[k] - c) * t);
      for (let k = 0; k < n; k++) { const A = at(p, q, k / n), B = at(p, q, (k + 1) / n), C = at(r, s, (k + 1) / n), D = at(r, s, k / n); this.face([[A[0], y, A[1]], [B[0], y, B[1]], [C[0], y + rise, C[1]], [D[0], y + rise, D[1]]], color, { vary: .12, shade: [.85, .85, 1.1, 1.1] }); }
      this.face([[p[0], y - .55, p[1]], [q[0], y - .55, q[1]], [q[0], y, q[1]], [p[0], y, p[1]]], trim);
      const g = offset(plan, -.2)[i], d = offset(plan, -.2)[j]; this.face([[g[0], y - .55, g[1]], [d[0], y - .55, d[1]], [q[0], y - .55, q[1]], [p[0], y - .55, p[1]]], trim, { shade: [.4, .4, .6, .6] });
    });
  }
  /* Gable roof centred on the local origin: ridge along x, half length hx, half depth hz, eave y, rise. wallTo closes the
     gable down to that height. */
  gable(hx, hz, y, rise, { over = 1.2, color = '#5a4d43', trim = '#7a5236', wall = '#e2d6bb', pitch = 2.4, window = true, timber } = {}) {
    const sl = rise / hz, E = hz + over, X = hx + over, ye = y - over * sl, n = Math.max(2, Math.round(2 * X / pitch)), top = y + rise + .25;
    for (const s of [1, -1]) this.at(0, 0, 0, s > 0 ? 0 : Math.PI, () => {
      for (let i = 0; i < n; i++) { const a = -X + 2 * X * i / n, b = -X + 2 * X * (i + 1) / n; this.face([[a, ye + .25, E], [b, ye + .25, E], [b, top, 0], [a, top, 0]], color, { vary: .13, shade: [.85, .85, 1.1, 1.1] }); }
      this.face([[-X, ye - .15, E], [X, ye - .15, E], [X, ye + .25, E], [-X, ye + .25, E]], trim);
      this.face([[-X, y + rise - .15, 0], [X, y + rise - .15, 0], [X, ye - .15, E], [-X, ye - .15, E]], trim, { shade: [.4, .4, .65, .65] });
      for (const k of [1, -1]) { const f = [[k * X, ye - .15, E], [k * X, y + rise - .15, 0], [k * X, top, 0], [k * X, ye + .25, E]]; this.face(k > 0 ? f : f.reverse(), trim); }
    });
    for (const k of [1, -1]) this.at(k * hx, 0, 0, k * Math.PI / 2, () => {
      this.face([[-hz, y, 0], [hz, y, 0], [0, y + rise, 0]], wall);
      if (window && rise > 2.6) this.pane(-Math.min(1.4, hz * .25), Math.min(1.4, hz * .25), y + .4, y + rise * .55, .1, .4);
      if (timber) { this.box(0, y - .15, .12, hz * 2, y + .2, .24, timber, { skip: 'b', bottom: true }); for (const m of [-1, 1]) this.bar([m * hz * .52, y, .12], [m * hz * .52, y + rise * .46, .12], .26, .22, timber, { open: false }); this.box(0, y + rise * .6, .12, hz * .74, y + rise * .6 + .26, .24, timber, { skip: 'b', bottom: true }); }
    });
    this.box(0, top - .05, 0, 2 * X, top + .16, .5, trim);
  }
  // Dormer standing on a roof slope, front at local z 0, running back depth metres.
  dormer(y, w, h, depth, { color = '#5a4d43', wall = '#e2d6bb', trim = '#7a5236', lit = .25 } = {}) {
    const a = w / 2, p = y + h + a * .75; this.face([[-a, y, 0], [a, y, 0], [a, y + h, 0], [0, p, 0], [-a, y + h, 0]], wall); this.pane(-a + .35, a - .35, y + .5, y + h - .1, .08, lit);
    for (const k of [1, -1]) { const s = [[k * a, y, 0], [k * a, y, -depth], [k * a, y + h, -depth], [k * a, y + h, 0]], o = a + .4, e = y + h - .3, r = [[k * o, e, .5], [k * o, e, -depth], [0, p + .1, -depth], [0, p + .1, .5]], g = [[k * o, e - .25, .5], [k * o, e, .5], [0, p + .1, .5], [0, p - .2, .5]]; this.face(k > 0 ? s : s.reverse(), wall, { shade: [.7, .7, .8, .8] }); this.face(k > 0 ? r : r.reverse(), color); this.face(k > 0 ? g : g.reverse(), trim); }
  }
  // Alpine wing: rubble storey, plastered floors with shutters, balconies on the gables and a steep dormered roof.
  lodge(x, z, dx, dz, hx, hz, { y = 0, skirt = 5, eave = 12, rise = 9, wall = '#e0cfa6', roof = '#544a43', wood = '#6f4a31', stone = '#8d8373', bay = 5.5, dormers = true, spread = 5.5, shop = 2, lit = .2, ends = [1, 1] } = {}) {
    const ry = Math.atan2(-dz, dx), c = Math.cos(ry), n = Math.sin(ry), at = (u, v) => [x + u * c + v * n, z - u * n + v * c], plan = [[-hx, hz], [hx, hz], [hx, -hz], [-hx, -hz]].map(q => at(...q));
    this.block(plan, { y, skirt, shop, h: eave, ground: 4, floor: 3.1, wall, base: stone, trim: wood, style: 'window', piers: false, bay, lit, short: 5 });
    this.at(x, y, z, ry, () => {
      this.gable(hx, hz, eave, rise, { color: roof, trim: wood, wall, timber: wood, over: 1.5, pitch: 6 });
      ends.forEach((on, i) => on && this.at(i ? -hx : hx, 0, 0, i ? -Math.PI / 2 : Math.PI / 2, () => { for (const Y of [6.9, 10]) { this.box(0, Y, .75, hz * 1.1, Y + .15, 1.5, wood, { skip: 'b', bottom: true }); this.box(0, Y + .25, 1.45, hz * 1.1, Y + 1.05, .08, wood, { vary: .08 }); } for (const k of [-1, 1]) this.box(k * hz * .55, 4, 1.4, .24, eave + .2, .24, wood, { top: false }); }));
      if (dormers) { const m = Math.max(1, Math.round(hx / spread)); for (const k of [0, Math.PI]) this.at(0, 0, 0, k, () => { for (let i = 0; i < m; i++) this.at(-hx + (i + .5) * 2 * hx / m, eave, hz * .74, 0, () => this.dormer(0, 3, 2.9 + rise * .1, hz * .55, { color: roof, wall, trim: wood })); }); }
    });
  }
  /* Chair or gondola line from A to B, plan points with ground heights: drive terminal at A, return at B, lattice free
     round pylons, two ropes and carriers. */
  lift(A, B, ground, { hall = false, pylons = 3, seats = 14, hood = '#d8dcdd', stripe = '#3b6d8f', cabin = '#c44a36', gauge = 5, tall = 9 } = {}) {
    const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx), g0 = ground(...A), g1 = ground(...B), S = '#8b9294', D = '#3c4143', hg = gauge / 2;
    const terminal = (x, g, dir) => this.at(A[0] + dx * x / L, g, A[1] + dz * x / L, ry + (dir < 0 ? Math.PI : 0), () => {
      this.box(0, -2.4, 0, 15, .15, 8.6, '#8f8c86', { lo: .6 });
      for (const u of [-4, 3]) this.box(u, .15, 0, 1.1, 4.4, 1.3, '#b9bab6', { top: false });
      const prof = [[-2.6, 4.3], [-3, 5.1], [-2.5, 6.3], [-1.2, 6.9], [1.2, 6.9], [2.5, 6.3], [3, 5.1], [2.6, 4.3]], sec = [[-7.6, .5], [-6.7, .92], [-4.5, 1], [5.2, 1], [7, .8]];
      for (let i = 0; i + 1 < sec.length; i++) for (let k = 0; k < prof.length; k++) { const [p, q] = [prof[k], prof[(k + 1) % prof.length]], pt = ([z, y], [u, s]) => [u, 5.3 + (y - 5.3) * s, z * s]; this.face([pt(p, sec[i]), pt(q, sec[i]), pt(q, sec[i + 1]), pt(p, sec[i + 1])].reverse(), k === 0 || k === 6 ? stripe : k === 7 ? D : hood); }
      for (const [u, k] of [[sec[0], 1], [sec[4], 0]]) { const f = prof.map(([z, y]) => [u[0], 5.3 + (y - 5.3) * u[1], z * u[1]]); this.face(k ? f.reverse() : f, k ? hood : D); }
      this.turn(0, 0, [[3.85, hg], [4.1, hg]], D, { sides: 14 });
      if (dir > 0) { this.box(-4, .15, 5.6, 2.6, 2.9, 2.4, '#c9c4b8'); this.at(-4, 0, 6.8, 0, () => this.pane(-1, 1, 1.3, 2.4, .05, .7)); this.box(-4, 2.9, 5.6, 3.1, 3.1, 2.9, stripe, { bottom: true }); for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { this.bar([4 + i * 2.2, .1, k * 3.6], [4 + i * 2.2, 1.1, k * 3.6], .08, .08, S); if (i) this.bar([1.8 + i * 2.2, 1.05, k * 3.6], [4 + i * 2.2, 1.05, k * 3.6], .06, .06, S); } }
    });
    terminal(0, g0, 1); terminal(L, g1, -1);
    this.at(A[0], 0, A[1], ry, () => {
      const pts = [[0, g0 + 4]];
      for (let i = 1; i <= pylons; i++) { const x = L * (i - .55) / (pylons - .1), g = ground(A[0] + dx * x / L, A[1] + dz * x / L), y = g + tall; pts.push([x, y]); this.turn(x, 0, [[g - 1.3, .55], [g + .4, .55], [g + .4, .42], [y + .5, .27]], S, { sides: 8 }); this.box(x, y + .15, 0, .4, y + .55, gauge + .8, S, { bottom: true }); for (const k of [-1, 1]) { this.box(x, y - .12, k * hg, 2.6, y + .12, .22, D, { bottom: true }); this.box(x, y + .55, k * (hg - .5), 1.6, y + .62, .7, S); } }
      pts.push([L, g1 + 4]);
      const Y = x => { let i = 0; while (i + 2 < pts.length && x > pts[i + 1][0]) i++; const [a, b] = [pts[i], pts[i + 1]], t = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t - 4 * t * (1 - t) * (b[0] - a[0]) * .012; };
      const N = pylons * 4 + 4; for (const k of [-1, 1]) for (let i = 0; i < N; i++) { const a = L * i / N, b = L * (i + 1) / N; for (const [v, w] of [[.05, 0], [0, .05]]) this.face([[a, Y(a) - v, k * hg - w], [b, Y(b) - v, k * hg - w], [b, Y(b) + v, k * hg + w], [a, Y(a) + v, k * hg + w]], D); }
      for (let i = 0; i < seats; i++) { const k = i % 2 ? 1 : -1, x = 11 + (L - 22) * (i + .4) / seats, y = Y(x), z = k * hg; this.bar([x, y, z], [x, y - 1.7, z], .08, .08, S);
        if (hall) { this.box(x, y - 3.9, z, 1.9, y - 2.75, 1.7, cabin, { lo: .8, top: false, bottom: true }); this.box(x, y - 2.75, z, 1.82, y - 1.95, 1.62, '#2d3d47', { top: false }); this.box(x, y - 1.95, z, 1.9, y - 1.7, 1.7, '#e6e6e2'); }
        else { this.box(x, y - 2.62, z, .5, y - 2.5, 2.1, D, { bottom: true }); this.box(x - .25 * k, y - 2.5, z, .08, y - 1.75, 2.1, stripe); this.box(x, y - 1.75, z, .1, y - 1.67, 2.2, S, { bottom: true }); } }
    });
  }
  // Timber terrace on a masonry edge, with rail, tables and ski racks along the front.
  terrace(w, d, { foot = 5, racks = 2, tables = 4, deck = '#83644a' } = {}) {
    const c = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]].map(([x, z]) => this.f([x, .02, z])); this.foot.push({ plan: c.map(q => [q[0], q[2]]), y: c[0][1], h: 0 });
    this.box(0, -foot, 0, w, -.05, d, '#8b8377', { lo: .55 }); const n = Math.min(14, Math.round(d / .9)); for (let i = 0; i < n; i++) this.box(0, -.05, -d / 2 + (i + .5) * d / n, w, .02, d / n - .06, deck, { vary: .14, skip: 'blr' });
    for (let i = 0; i < racks; i++) { const x = -w * .36 + w * .72 * (i + .3) / racks; for (const y of [.5, 1.15]) this.box(x, y, d / 2 - 1.2, 4.4, y + .1, .12, '#7a5236', { bottom: true }); for (const k of [-2.1, 2.1]) this.bar([x + k, 0, d / 2 - 1.2], [x + k, 1.3, d / 2 - 1.2], .12, .12, '#7a5236'); for (let j = 0; j < 8; j++) this.bar([x - 1.9 + j * .5, 0, d / 2 - .8], [x - 1.9 + j * .5, 1.65 + j % 3 * .07, d / 2 - 1.1], .1, .05, ['#b23a2e', '#2b5f8f', '#d9b23a', '#e6e3da'][j % 4]); }
    for (let i = 0; i < tables; i++) { const x = -w * .42 + w * .84 * (i + .5) / tables, z = -d * .12 + (i % 2) * d * .16; this.box(x, .7, z, 1.9, .78, .85, '#94704f', { bottom: true }); this.box(x, 0, z, .2, .7, .5, '#4a4038', { top: false }); for (const k of [-.75, .75]) this.box(x, .02, z + k, 1.9, .46, .3, '#94704f'); }
  }
  colliders(margin = 0) { return this.foot.map(({ plan, y, h }) => ({ pts: plan.map(p => p.map(v => +(v + margin).toFixed(1))), h: +(y + h).toFixed(1) })); }
}
