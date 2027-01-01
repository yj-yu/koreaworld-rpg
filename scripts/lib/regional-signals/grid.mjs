// Buckets of a fixed size over the plane.
export function buckets(size) {
  const M = new Map(), key = (i, j) => i * 1e6 + j, c = v => Math.floor(v / size);
  return {
    add(x, z, v) { const k = key(c(x), c(z)), a = M.get(k); if (a) a.push(v); else M.set(k, [v]); },
    *near(x, z, r) { for (let i = c(x - r); i <= c(x + r); i++) for (let j = c(z - r); j <= c(z + r); j++) { const a = M.get(key(i, j)); if (a) yield* a; } },
  };
}

// Union of n things: join(a, b), then groups().
export function union(n) {
  const up = Int32Array.from({ length: n }, (_, i) => i);
  const root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  return {
    join(a, b) { a = root(a); b = root(b); if (a !== b) up[Math.max(a, b)] = Math.min(a, b); },
    groups() { const G = new Map(); for (let i = 0; i < n; i++) { const r = root(i); (G.get(r) || G.set(r, []).get(r)).push(i); } return [...G.values()]; },
  };
}
