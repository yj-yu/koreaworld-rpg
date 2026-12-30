// Road tunnels outside Seoul: public/data/korea-tunnels.bin (scripts/build-korea-tunnels.mjs).
// Position, length and name come from the NGII digital topographic map (N3A_A0110020), the line through each bore from the
// game's own national road tiles. No height is in that map: the floor runs straight between the ground at the two mouths,
// an estimate, the same rule as the tunnels of Seoul. This file has no imports, so the page, the chunk worker, the build
// script and the tests all read one set of rules.
const { min, max, floor, hypot, round, abs } = Math;
export const TUNNEL_MAGIC = 0x4e55544b; // 'KTUN'
// A road piece inside a bore. The national tiles never set bridge and underpass together, so the pair is free for this mark.
export const BORED = 65;
export const isBored = flags => flags < 128 && (flags & BORED) === BORED;
const CHUNK = 500, SNAP = 1.3, EASE = 120, EASE_N = 4, STUB = 40;

export function encodeTunnels(list) {
  const out = [], names = [...new Set(list.map(t => t.nm || ''))], te = new TextEncoder();
  const u = v => { while (v > 127) { out.push(v % 128 | 128); v = floor(v / 128); } out.push(v); };
  const z = v => u(v < 0 ? -2 * v - 1 : 2 * v);
  for (let i = 0; i < 4; i++) out.push(TUNNEL_MAGIC >>> 8 * i & 255);
  u(names.length); for (const n of names) { const b = te.encode(n); u(b.length); out.push(...b); }
  u(list.length);
  let px = 0, pz = 0;
  for (const { P, w, nm } of list) {
    u(names.indexOf(nm || '')); u(round(w * 10)); u(P.length);
    let x = px, y = pz;
    P.forEach(([a, b], i) => { const X = round(a * 10), Z = round(b * 10); z(X - x); z(Z - y); x = X; y = Z; if (!i) { px = X; pz = Z; } });
  }
  return Uint8Array.from(out);
}

export function decodeTunnels(buffer) {
  const b = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let o = 4;
  const u = () => { let v = 0, s = 1, c; do { c = b[o++]; if (c === undefined) throw Error('Truncated tunnel table'); v += (c & 127) * s; s *= 128; } while (c & 128); return v; };
  const z = () => { const v = u(); return v % 2 ? -(v + 1) / 2 : v / 2; };
  if ((b[0] | b[1] << 8 | b[2] << 16 | b[3] << 24) !== TUNNEL_MAGIC) throw Error('Not a tunnel table');
  const td = new TextDecoder(), names = Array.from({ length: u() }, () => { const n = u(); return td.decode(b.subarray(o, o += n)); });
  let px = 0, pz = 0;
  const list = Array.from({ length: u() }, (_, id) => {
    const nm = names[u()], w = u() / 10, n = u();
    // Both deltas take at least one byte. Bound the allocation before
    // trusting the point count, even on a truncated response.
    if (n > (b.length - o) / 2) throw Error('Truncated tunnel table');
    const P = new Array(n);
    let x = px, y = pz, x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i++) {
      x += z(); y += z(); if (!i) { px = x; pz = y; }
      const X = x / 10, Z = y / 10; P[i] = [X, Z];
      x0 = min(x0, X); x1 = max(x1, X); z0 = min(z0, Z); z1 = max(z1, Z);
    }
    return { id, t: 2, kr: 1, nm: nm || undefined, w, P, x0, z0, x1, z1 };
  });
  if (o !== b.length) throw Error('Unexpected tunnel data');
  return list;
}

export function arcs(P) {
  const D = new Array(P.length || 1);
  D[0] = 0;
  for (let i = 1; i < P.length; i++) D[i] = D[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  return D;
}
// Nearest place on the line: [metres from its start, distance]. Beyond an end the metres run on, below 0 or past the length.
export function along(P, D, x, z) {
  let best = Infinity, s = 0;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], l = D[i] - D[i - 1] || 1, dx = (P[i][0] - a[0]) / l, dz = (P[i][1] - a[1]) / l;
    const t = (x - a[0]) * dx + (z - a[1]) * dz, c = max(i === 1 ? -Infinity : 0, min(i === P.length - 1 ? Infinity : l, t));
    const d = hypot(x - a[0] - dx * c, z - a[1] - dz * c);
    if (d < best) { best = d; s = D[i - 1] + c; }
  }
  return [s, best];
}

// Tunnels by 500 m chunk. pad: a mouth and its walls reach past the end of the line.
export function tunnelIndex(list, pad = 60) {
  const cells = new Map();
  // A signed pair of 500 m cells easily covers the whole country. Do
  // not wrap far-away or fractional queries into a valid Korean cell.
  const key = (x, z) => Number.isInteger(x) && Number.isInteger(z) &&
    x >= -8192 && x < 8192 && z >= -8192 && z < 8192 ? x * 16384 + z : x + ',' + z;
  for (const t of list) {
    t.D = arcs(t.P); t.L = t.D.at(-1);
    const seen = new Set();
    for (let i = 1; i < t.P.length; i++) {
      const [ax, az] = t.P[i - 1], [bx, bz] = t.P[i], n = max(1, Math.ceil((t.D[i] - t.D[i - 1]) / 100));
      for (let k = 0; k <= n; k++) {
        const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n;
        for (let a = floor((x - pad) / CHUNK); a <= floor((x + pad) / CHUNK); a++) for (let b = floor((z - pad) / CHUNK); b <= floor((z + pad) / CHUNK); b++) seen.add(key(a, b));
      }
    }
    // Most cells have just one bore or a pair. Grow a dynamic array
    // only at busier junctions, preserving the input order and identity.
    for (const k of seen) {
      const cell = cells.get(k);
      if (!cell) cells.set(k, [t]);
      else if (cell.length === 1) cells.set(k, [cell[0], t]);
      else cell.push(t);
    }
  }
  const none = [];
  return { list, at: (tx, tz) => cells.get(key(tx, tz)) || none };
}

// Split the roads of a chunk where they enter and leave a bore. The part inside carries the BORED mark: it is not drawn on
// the hillside, and the traffic graph gets the tunnel floor for it. Points are kept to the 0.1 m of the chunk format, so
// both halves of a cut meet in one node.
const dm = v => round(v * 10) / 10;
export function cutBores(roads, tunnels) {
  if (!tunnels.length) return roads;
  const out = [];
  for (const r of roads) {
    if (r.c > 5 || r.pts.length < 4) { out.push(r); continue; }
    const p = r.pts, cuts = [];
    for (const t of tunnels) for (let i = 2; i < p.length; i += 2) {
      const ax = p[i - 2], az = p[i - 1], bx = p[i], bz = p[i + 1];
      if (max(ax, bx) < t.x0 - 2 || min(ax, bx) > t.x1 + 2 || max(az, bz) < t.z0 - 2 || min(az, bz) > t.z1 + 2) continue;
      const l = hypot(bx - ax, bz - az); if (l < .05) continue;
      // The bore follows this very road, so its line lies on the segment. Sample it: a long road may run on past the mouth.
      const n = max(2, Math.ceil(l / 6)), S = [];
      for (let k = 0; k <= n; k++) S.push(along(t.P, t.D, ax + (bx - ax) * k / n, az + (bz - az) * k / n));
      for (let k = 0; k < n; k++) {
        const [s0, d0] = S[k], [s1, d1] = S[k + 1];
        if (d0 > SNAP || d1 > SNAP || abs(s1 - s0) < .7 * l / n) continue; // off the line, or only crossing it
        const e0 = s0 < 0 ? 0 : s0 > t.L ? t.L : s0, e1 = s1 < 0 ? 0 : s1 > t.L ? t.L : s1;
        if (abs(e1 - e0) < .02) continue;
        const u0 = (e0 - s0) / (s1 - s0), u1 = (e1 - s0) / (s1 - s0);
        cuts.push([(i >> 1) - 1 + (k + u0) / n, (i >> 1) - 1 + (k + u1) / n]);
      }
    }
    if (!cuts.length) { out.push(r); continue; }
    cuts.sort((a, b) => a[0] - b[0]);
    const runs = [];
    for (const c of cuts) { const q = runs.at(-1); if (q && c[0] <= q[1] + .02) q[1] = max(q[1], c[1]); else runs.push([...c]); }
    const at = v => { const i = min((p.length >> 1) - 2, floor(v)), f = v - i; return f < 1e-6 ? [p[2 * i], p[2 * i + 1]] : f > 1 - 1e-6 ? [p[2 * i + 2], p[2 * i + 3]] : [dm(p[2 * i] + (p[2 * i + 2] - p[2 * i]) * f), dm(p[2 * i + 1] + (p[2 * i + 3] - p[2 * i + 1]) * f)]; };
    // A national address road can be marked as a named structure over a longer stretch than the bore. In the open it is a street again.
    const open = r.flags & 64 ? r.flags & ~64 : r.flags, bored = r.flags & 0b10 | (r.flags & 48) | BORED;
    const emit = (a, b, flags) => {
      if (b - a < 1e-6) return;
      const q = [...at(a)];
      for (let i = floor(a + 1e-6) + 1; i < b - 1e-6; i++) q.push(p[2 * i], p[2 * i + 1]);
      q.push(...at(b));
      let len = 0; for (let i = 2; i < q.length; i += 2) len += hypot(q[i] - q[i - 2], q[i + 1] - q[i - 1]);
      if (len < .15) return;
      // A mapped bridge often runs on a few metres into the hill it leads to. What is left of it in front of the mouth lies on
      // the ground: as a deck of its own it would stand clear of the road.
      if (flags === open && flags & 1 && len < STUB) flags &= flags & 48 && (flags & 48) !== 48 ? ~33 : ~1;
      out.push({ ...r, flags, pts: q });
    };
    let from = 0;
    for (const [a, b] of runs) { emit(from, a, open); emit(a, b, bored); from = b; }
    emit(from, (p.length >> 1) - 1, open);
  }
  return out;
}

// Floor of a bore: straight between the heights of its mouths. A regional DEM sample and the terrain that is drawn (levelled
// for roads, coast and hills) differ by up to a few metres, so within EASE metres of a mouth the floor is brought to the
// drawn ground there. ground(x, z) gives that height, or null while the place has no terrain yet.
export function boreFloor(t, ya, yb, ground) {
  const { P, D, L } = t, ease = min(EASE, L / 2), ends = [[0, ya, P[0]], [1, yb, P.at(-1)]].map(([, y, p]) => { const g = ground?.(p[0], p[1]); return g == null || !Number.isFinite(g) ? 0 : g - y; });
  const S = new Set(D); for (let k = 1; k <= EASE_N; k++) { S.add(ease * k / EASE_N); S.add(L - ease * k / EASE_N); }
  const s = [...S].sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > .05), Q = [], Y = [];
  s[s.length - 1] = L;
  let i = 1;
  for (const v of s) {
    while (i < D.length - 1 && D[i] < v) i++;
    const f = max(0, min(1, (v - D[i - 1]) / (D[i] - D[i - 1] || 1)));
    Q.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f]);
    Y.push(ya + (yb - ya) * v / L + ends[0] * max(0, 1 - v / ease) + ends[1] * max(0, 1 - (L - v) / ease));
  }
  return [Q, Y];
}

// Height of a floor from boreFloor at the nearest place on it.
export function floorAt(Q, Y, D, x, z) {
  const s = max(0, min(D.at(-1), along(Q, D, x, z)[0]));
  let i = 1; while (i < D.length - 1 && D[i] < s) i++;
  return Y[i - 1] + (Y[i] - Y[i - 1]) * (s - D[i - 1]) / (D[i] - D[i - 1] || 1);
}

// The ground at a mouth. A road drawn on a hillside leans with the slope, so a wide one met the level floor of its bore with
// one edge a metre up and the other a metre down. As a builder would, cut and fill: level across the road, at the height of
// its middle, over the last metres before the mouth and just behind it, then back into the hill. heights is the n x n grid of
// a terrain tile, sample(x, z) the untouched ground (null where there is none yet), so tiles agree along their seams.
const APRON = 40, FADE = 30, BEHIND = 6, SHOULDER = 4, BANK = 14;
export function gradeMouths(heights, n, cell, x0, z0, tunnels, sample, keep) {
  let done = 0;
  for (const t of tunnels) for (const end of [0, 1]) {
    const m = t.P[end ? t.P.length - 1 : 0], k = t.P[end ? t.P.length - 2 : 1], l = hypot(k[0] - m[0], k[1] - m[1]) || 1;
    const ux = (m[0] - k[0]) / l, uz = (m[1] - k[1]) / l, half = t.w / 2 + SHOULDER, R = APRON + FADE + half + BANK, line = new Map();
    if (m[0] + R < x0 || m[0] - R > x0 + (n - 1) * cell || m[1] + R < z0 || m[1] - R > z0 + (n - 1) * cell) continue;
    const axis = s => { s = max(0, s); const i = floor(s / 5), g = v => { if (!line.has(v)) line.set(v, sample(m[0] + ux * v * 5, m[1] + uz * v * 5)); return line.get(v); }, a = g(i), b = g(i + 1); return a == null || b == null ? null : a + (b - a) * (s / 5 - i); };
    for (let j = max(0, floor((m[1] - R - z0) / cell)); j <= min(n - 1, (m[1] + R - z0) / cell); j++) for (let i = max(0, floor((m[0] - R - x0) / cell)); i <= min(n - 1, (m[0] + R - x0) / cell); i++) {
      const q = j * n + i; if (keep?.(q)) continue;
      const dx = x0 + i * cell - m[0], dz = z0 + j * cell - m[1], s = dx * ux + dz * uz, o = abs(dz * ux - dx * uz);
      const a = s < 0 ? 1 + (s + BEHIND) / 10 : 1 - (s - APRON) / FADE, b = 1 - (o - half) / BANK, w = max(0, min(1, a)) * max(0, min(1, b));
      if (!w) continue;
      const y = axis(s); if (y == null) continue;
      heights[q] += (max(0, y) - heights[q]) * w; done++;
    }
  }
  return done;
}

// Trees stand on the hill, not in the vault: no tree where the ground over a bore is thinner than its roots need.
export const overBore = (list, ground) => (x, z) => list.some(t => {
  if (x < t.x0 - 16 || x > t.x1 + 16 || z < t.z0 - 16 || z > t.z1 + 16) return false;
  t.C ??= arcs(t.P);
  const [s, d] = along(t.P, t.C, x, z);
  return d < t.w / 2 + 3 && s > -4 && s < t.C.at(-1) + 4 && ground(x, z) - floorAt(t.P, t.Y, t.C, x, z) < 10;
});
