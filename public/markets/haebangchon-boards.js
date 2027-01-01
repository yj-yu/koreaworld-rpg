// Puts up the boards of haebangchon-signs.js: a panel with a rim, and letters cut out of thick sheet that are seen from the side as well.
//   const put = boards(T, S, block, uv); put(sign, x, y, z, yaw, back?)      (x, y, z) = middle of the foot on the wall, the board looks along yaw. back: letters on both sides
import { CELL } from './haebangchon-cells.js';
import { LETTERS } from './haebangchon-letters.js';
const { sin, cos, min, max, PI } = Math, EM = 400, cache = new Map();
const LIT = { lw: '#e9e2d2', lc: '#c9b27c', ly: '#c79a34', lr: '#b8301f', lt: '#2f9c80', lo: '#c0691e' }; // edge of a lit letter

export function boards(T, S, block, uv) {
  /** one letter: rings of points and the triangles of its face */
  const letter = (f, c) => { const k = f + c; let g = cache.get(k); if (g) return g; const [w, shapes] = LETTERS[f][c]; g = { w, parts: shapes.map(rings => { const R = rings.map(r => { const p = []; for (let i = 0; i < r.length; i += 2) p.push(new T.Vector2(r[i], r[i + 1])); return p; }); return { R, tri: T.ShapeUtils.triangulateShape(R[0], R.slice(1)), all: R.flat() }; }) }; cache.set(k, g); return g; };
  const paint = (P, N, col, I) => { // triangles in the world, I: which corners, four to a square when missing
    if (!P.length) return; const lit = LIT[col], G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(P.length / 3 * 2).fill(.5), 2)); if (I) G.setIndex(I); else { const J = []; for (let i = 0; i < P.length / 3; i += 4) J.push(i, i + 1, i + 2, i, i + 2, i + 3); G.setIndex(J); } S.geo(G, lit ? '#fff' : col, null, uv(CELL[lit ? col : 'white'])); G.dispose();
  };
  /** A row of letters. at(u, v, d) = place in the world; u, v = its middle; h = height of what is seen */
  const row = (at, nrm, [text, f, u, v, h, col, o = {}], d0) => {
    const L = [...text], stand = o.stand, sp = (o.sp || 0) * EM; let x = 0, X0 = 1e9, X1 = -1e9, Y0 = 1e9, Y1 = -1e9; const set = [];
    L.forEach((c, i) => { if (c === ' ') { x += EM * .3; return; } const g = letter(f, c), mir = o.mir?.includes(i), ox = stand ? -g.w / 2 : x, oy = stand ? -i * EM * 1.02 : 0; set.push([g, ox, oy, mir]); for (const p of g.parts) for (const q of p.R[0]) { X0 = min(X0, q.x + ox); X1 = max(X1, q.x + ox); Y0 = min(Y0, q.y + oy); Y1 = max(Y1, q.y + oy); } x += g.w + sp; });
    const k = h * (stand ? L.length : 1) / (Y1 - Y0), kx = o.wide ? min(k, o.wide / (X1 - X0)) : k, deep = min(o.deep ?? .08, h * .34), a = d0 + (o.out || 0), b = a + deep, cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2, F = [], FN = [], FI = [], E = [], EN = [];
    for (const [g, ox, oy, mir] of set) for (const p of g.parts) {
      const m = q => [u + ((mir ? g.w - q.x : q.x) + ox - cx) * kx, v + (q.y + oy - cy) * k], n = nrm(0, 0, 1);
      { const o = F.length / 3; for (const q of p.all) { F.push(...at(...m(q), b)); FN.push(...n); } for (const t of p.tri) for (const i of mir ? [t[0], t[2], t[1]] : t) FI.push(o + i); }
      if (deep > .009) for (const r of p.R) for (let i = 0; i < r.length; i++) {
        let A = m(r[i]), B = m(r[(i + 1) % r.length]); if (mir) [A, B] = [B, A]; const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, q = nrm(dy / l, -dx / l, 0);
        for (const c of [at(...A, a), at(...B, a), at(...B, b), at(...A, b)]) { E.push(...c); EN.push(...q); }
      }
    }
    paint(F, FN, col, FI); paint(E, EN, o.side || LIT[col] || shade(col, .62));
  };
  const shade = (c, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const outline = (b, e = 0) => { // seen from the front, counter clockwise from the left foot
    const X = b.w / 2 - e, f = b.flat, H = b.h - e, n = 22, p = [];
    if (b.shape === 'oval') { for (let i = 0; i < 28; i++) { const a = i * PI / 14; p.push([cos(a) * X, b.h / 2 + sin(a) * (b.h / 2 - e)]); } return p; }
    p.push([-X, e], [X, e]);
    if (b.shape === 'arch') for (let i = 0; i <= n; i++) { const a = i * PI / n; p.push([cos(a) * X, f - e * .4 + (H - f + e * .4) * sin(a) ** .8]); }
    else if (b.shape === 'shoulder') { const R = b.w * .235 - e; p.push([X, f - e]); for (let i = 0; i <= n; i++) { const a = i * PI / n; p.push([cos(a) * R, f - e + (H - f + e) * sin(a) ** .75]); } p.push([-X, f - e]); }
    return p;
  };
  const tube = (a, b, r, c) => { const A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), L = d.length(), G = new T.CylinderGeometry(r, r, L, 5, 1, true); S.geo(G, '#fff', new T.Matrix4().compose(A.addScaledVector(d, .5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1)), uv(CELL[c])); G.dispose(); };
  function put(b, x, y, z, yaw, both = 0) {
    const tx = cos(yaw), tz = -sin(yaw), nx = sin(yaw), nz = cos(yaw), D = b.d ?? .06, [cell, tint] = b.body || ['white', '#fff'];
    const at = (u, v, d) => [x + tx * u + nx * d, y + v, z + tz * u + nz * d], nrm = (u, v, d) => [tx * u + nx * d, v, tz * u + nz * d];
    const slab = (pts, d0, d1, c, col, faceCell) => { // any outline, a face in front and an edge
      const V = pts.map(p => new T.Vector2(...p)), tri = T.ShapeUtils.triangulateShape(V, []), F = [], N = [], U = [], [, , , , cw, ch] = CELL[c] || [], G = new T.BufferGeometry(), x0 = min(...pts.map(p => p[0])), y0 = min(...pts.map(p => p[1])), sx = max(...pts.map(p => p[0])) - x0, sy = max(...pts.map(p => p[1])) - y0;
      for (const t of tri) for (const i of t) { F.push(...at(...pts[i], d1)); N.push(...nrm(0, 0, 1)); U.push((pts[i][0] - x0) / (faceCell ? sx : max(sx, cw)), (pts[i][1] - y0) / (faceCell ? sy : max(sy, ch))); }
      G.setAttribute('position', new T.Float32BufferAttribute(F, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); S.geo(G, col, null, uv(CELL[c])); G.dispose();
      const P = [], Q = []; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, n = nrm(dy / l, -dx / l, 0), c = [at(...p, d0), at(...q, d0), at(...q, d1), at(...p, d1)]; for (const e of c) { P.push(...e); Q.push(...n); } }); paint(P, Q, b.rim?.[0] || (LIT[col] ? '#8a8578' : shade(tint, .8)));
    };
    const boxAt = (u, v, w, h, d0, d1, c, col, front) => block(...at(u, v - h / 2, (d0 + d1) / 2), w, h, d1 - d0, c, yaw, col, { under: 1, ...(front && { front }) });
    if (b.w) {
      if (b.shape) { slab(outline(b), 0, D, cell, b.rim?.[0] || tint); if (b.rim) slab(outline(b, b.rim[1]), D, D + .004, cell, tint); }
      else { const r = b.rim?.[1] || 0; boxAt(0, b.h / 2, b.w - r, b.h - r, 0, D, cell, b.face ? '#fff' : tint, b.face); if (r) for (const [u, v, w, h] of [[0, r / 2, b.w, r], [0, b.h - r / 2, b.w, r], [-b.w / 2 + r / 2, b.h / 2, r, b.h], [b.w / 2 - r / 2, b.h / 2, r, b.h]]) boxAt(u, v, w, h, 0, D + .018, 'tin', b.rim[0]); }
    }
    const F = D + (b.shape && b.rim ? .004 : 0), hoop = (u, v, rx, ry, w, c, d, a0 = 0, a1 = 2 * PI, n = 30) => { for (let i = 0; i < n; i++) { const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n, o = (a, e) => at(u + cos(a) * (rx + e), v + sin(a) * (ry + e), d), A = o(p, w), B = o(q, w), C = o(q, -w), E = o(p, -w), N = nrm(0, 0, 1); paint([...E, ...A, ...B, ...C], [...N, ...N, ...N, ...N], c); } };
    for (const [u, v, w, h, o, c] of b.bars || []) boxAt(u, v, w, h, D - .01, F + o, 'tin', c);
    for (const [u, v, rx, ry, o, c] of b.discs || []) slab(Array.from({ length: 26 }, (_, i) => [u + cos(i * PI / 13) * rx, v + sin(i * PI / 13) * ry]), D - .01, F + o, 'white', c);
    for (const [u, v, r, w, c] of b.rings || []) hoop(u, v, r, r, w, c, F + .03);
    for (const [u, v, rx, ry, w, c] of b.arcs || []) hoop(u, v, rx, ry, w, c, F + .002, 0, PI, 36);
    if (b.fan) { const cy = b.flat + .02, ry = b.h - b.flat - .05, rx = b.w / 2 - .05; hoop(0, cy, rx, ry, .004, b.fan, F + .002, 0, PI, 18); hoop(0, cy, rx * .86, ry * .84, .003, b.fan, F + .002, 0, PI, 18); for (let i = 1; i < 12; i++) { const a = i * PI / 12, p = (k, e) => at(cos(a) * rx * k - sin(a) * e, cy + sin(a) * ry * k + cos(a) * e, F + .002), N = nrm(0, 0, 1); paint([p(.86, -.003), p(1, -.003), p(1, .003), p(.86, .003)].flat(), Array(4).fill(N).flat(), b.fan); } }
    if (b.star) { const [u, v, r, c] = b.star, P = Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + i * PI / 5, q = i % 2 ? r * .42 : r; return [u + cos(a) * q, v + sin(a) * q]; }), m = [u, v]; slab(P, F, F + .05, 'tin', c); P.forEach((p, i) => { const q = P[(i + 1) % 10], A = at(...p, F + .05), B = at(...q, F + .05), C = at(...m, F + .13), n = nrm(...(d => [d[1] * .5, -d[0] * .5, .8])([q[0] - p[0], q[1] - p[1]].map(e => e / Math.hypot(q[0] - p[0], q[1] - p[1])))); paint([...A, ...B, ...C], [...n, ...n, ...n], c, [0, 1, 2]); }); } // a folded star
    if (b.neon) for (const [e, w] of [[.05, .008], [.085, .005]]) { const P = outline(b, e); P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) > .001) tube(at(...p, F + .02), at(...q, F + .02), w, b.neon); }); }
    if (b.ribbon) for (const s of [-1, 1]) { const u = s * (b.w / 2 - .42), h = b.h * .52, y1 = b.h * .24; slab([[u - .36, y1], [u + .36, y1], [u + .36 - (s > 0 ? 0 : .1), y1 + h / 2], [u + .36, y1 + h], [u - .36, y1 + h], [u - .36 + (s > 0 ? .1 : 0), y1 + h / 2]], F, F + .012, 'lw', '#fff', 1); }
    if (b.plate) { const [u, v, w, h, d, c] = b.plate; boxAt(u, v, w, h, D / 2 - d / 2, D / 2 + d / 2, 'tin', '#6b3a28'); boxAt(u, v, w - .06, h - .06, D / 2 - d / 2 - .004, D / 2 + d / 2 + .004, c, '#fff', c); }
    for (const t of [...(b.t || []), ...(b.small || [])]) row(at, nrm, t, F);
    if (both) put({ ...b, plate: null }, x, y, z, yaw + PI, 0);
  }
  return put;
}
