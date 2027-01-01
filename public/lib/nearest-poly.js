// The house a piece of a village model belongs to: of all outlines the one nearest to a point (0 inside it), the lowest number among
// equals, as a plain scan over all of them gives. Bukchon has 1,500 outlines and 30,000 pieces in each of its models.
// The corners lie in two flat rows, because every number of [[x, z], ...] is an object to be opened first.
export function outlines(coll) {
  const nb = coll.length, from = new Int32Array(nb + 1);
  for (let b = 0; b < nb; b++) from[b + 1] = from[b] + coll[b].pts.length;
  const X = new Float64Array(from[nb]), Z = new Float64Array(from[nb]);
  coll.forEach((c, b) => c.pts.forEach((p, i) => { X[from[b] + i] = p[0]; Z[from[b] + i] = p[1]; }));
  function inside(b, x, z) {
    let c = false;
    for (let i = from[b], end = from[b + 1], j = end - 1; i < end; j = i++) if ((Z[i] > z) !== (Z[j] > z) && x < (X[j] - X[i]) * (z - Z[i]) / (Z[j] - Z[i]) + X[i]) c = !c;
    return c;
  }
  // hypot is slow and only the shortest side counts: it is asked only for sides that the plain sum of squares does not rule out.
  function away(b, x, z) {
    if (inside(b, x, z)) return 0;
    let d = Infinity, most = Infinity;
    for (let i = from[b], end = from[b + 1], j = end - 1; i < end; j = i++) {
      const ax = X[j], az = Z[j], dx = X[i] - ax, dz = Z[i] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      const u = x - ax - t * dx, v = z - az - t * dz;
      if (u * u + v * v > most) continue;
      const h = Math.hypot(u, v); if (h < d) { d = h; most = h * h * (1 + 1e-9); }
    }
    return d;
  }
  return { nb, X, Z, from, inside, away };
}

// The boxes of the outlines go into a grid once. A piece looks at the cells round it, ring by ring, until it meets an outline. The smallest
// distance among those is an upper bound, and since a box is never farther than its outline, every outline that could do better has a box
// inside the square of that size (taken a little wider than the bound). The pieces of a house follow each other in a model, so the house
// of the last piece is asked first: when it is near, the square is small and the rings are not needed.
export function nearestPoly(out) {
  const { nb, X, Z, from, away } = out, bx0 = new Float64Array(nb), bx1 = new Float64Array(nb), bz0 = new Float64Array(nb), bz1 = new Float64Array(nb);
  let X0 = Infinity, X1 = -Infinity, Z0 = Infinity, Z1 = -Infinity;
  for (let b = 0; b < nb; b++) {
    let a = Infinity, A = -Infinity, q = Infinity, Q = -Infinity;
    for (let i = from[b]; i < from[b + 1]; i++) { const x = X[i], z = Z[i]; if (x < a) a = x; if (x > A) A = x; if (z < q) q = z; if (z > Q) Q = z; }
    bx0[b] = a; bx1[b] = A; bz0[b] = q; bz1[b] = Q;
    if (a < X0) X0 = a; if (A > X1) X1 = A; if (q < Z0) Z0 = q; if (Q > Z1) Z1 = Q;
  }
  const W = X1 - X0, H = Z1 - Z0, cs = Math.max(Math.sqrt(W * H / nb) * 1.5, 1e-3);
  const gx = Math.min(128, Math.max(1, Math.ceil(W / cs))) || 1, gz = Math.min(128, Math.max(1, Math.ceil(H / cs))) || 1, sx = gx / (W || 1), sz = gz / (H || 1);
  const col = x => Math.min(gx - 1, Math.max(0, Math.floor((x - X0) * sx))), line = z => Math.min(gz - 1, Math.max(0, Math.floor((z - Z0) * sz)));
  const start = new Int32Array(gx * gz + 1);
  const each = f => { for (let b = 0; b < nb; b++) { const i1 = col(bx1[b]), j0 = line(bz0[b]), j1 = line(bz1[b]); for (let i = col(bx0[b]); i <= i1; i++) for (let j = j0; j <= j1; j++) f(j * gx + i, b); } };
  each(c => { start[c + 1]++; });
  for (let c = 0; c < gx * gz; c++) start[c + 1] += start[c];
  const list = new Int32Array(start[gx * gz]), fill = start.slice(0, gx * gz);
  each((c, b) => { list[fill[c]++] = b; });
  const seen = new Int32Array(nb), near = Math.min(1 / sx, 1 / sz);
  let turn = 0, best = 0, bd = Infinity, px = 0, pz = 0, last = 0;
  function ask(b) {
    if (seen[b] === turn) return;
    seen[b] = turn;
    const dx = Math.max(bx0[b] - px, 0, px - bx1[b]), dz = Math.max(bz0[b] - pz, 0, pz - bz1[b]);
    if (!(Math.sqrt(dx * dx + dz * dz) * (1 - 1e-9) - 1e-6 <= bd)) return; // its box is already farther than the best
    const d = away(b, px, pz); if (d < bd || d === bd && b < best) { bd = d; best = b; }
  }
  const cell = c => { for (let k = start[c], end = start[c + 1]; k < end; k++) ask(list[k]); };
  return (x, z) => {
    if (++turn > 2e9) { seen.fill(0); turn = 1; }
    best = 0; bd = Infinity; px = x; pz = z;
    const ci = col(x), cj = line(z);
    if (!(ci >= 0 && cj >= 0)) return 0; // no place (NaN): as the plain scan answers
    ask(last);
    // Far from the last house its distance says little: look again from here.
    if (bd > near) { seen[last] = turn - 1; best = 0; bd = Infinity; }
    for (let r = 0, R = Math.max(gx, gz); r < R && bd === Infinity; r++) {
      const i0 = Math.max(0, ci - r), i1 = Math.min(gx - 1, ci + r), j0 = Math.max(0, cj - r), j1 = Math.min(gz - 1, cj + r);
      for (let j = j0; j <= j1; j++) {
        if (j === cj - r || j === cj + r) for (let i = i0; i <= i1; i++) cell(j * gx + i);
        else { if (ci - r >= 0) cell(j * gx + ci - r); if (ci + r < gx) cell(j * gx + ci + r); }
      }
    }
    if (bd === Infinity) return 0;
    const reach = bd * (1 + 1e-6) + 1e-4, i1 = col(x + reach), j0 = line(z - reach), j1 = line(z + reach);
    for (let i = col(x - reach); i <= i1; i++) for (let j = j0; j <= j1; j++) cell(j * gx + i);
    return last = best;
  };
}
