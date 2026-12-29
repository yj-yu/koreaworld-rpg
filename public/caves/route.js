// The way through a cave as numbers: one frame for every metre of the published length of the trail, with the width and height of the passage there and the steps.
// ESTIMATED: the bends. The bearing at the mouth, lengths, steps, halls and drops are those of the data file.
const { abs, cos, floor, hypot, max, min, PI, round, sin, sqrt } = Math;
const RISER = .17, TREAD = .33; // a step where no source gives one: metres up and metres of trail
const FLIGHT = 14;              // steps between two landings
const smooth = t => t * t * (3 - 2 * t);
const clamp = (v, a, b) => max(a, min(b, v));

/** The flights of one part: { s, len, n, rise } with rise the metres up (or down) of one step. All its steps, and together its change of height */
export function flightsOf({ len, dy = 0, steps: n = 0, k }, from = 0) {
  if (!n) return [];
  let net = clamp(round(dy / RISER), -n, n);
  if ((n + net) % 2) net += net < n ? 1 : -1;
  const rise = net ? abs(dy / net) : RISER;
  const first = net < 0 || !net && dy < 0 ? -1 : 1;
  const ahead = (n + abs(net)) / 2;               // steps in the main direction, the others lead back
  const sizes = [];
  for (const [count, way] of [[ahead, first], [n - ahead, -first]]) for (let left = count; left > 0; left -= FLIGHT) sizes.push([min(FLIGHT, left), way]);
  const tread = k === 'stair' ? len * .9 / n : TREAD, room = (len - tread * n) / (sizes.length + 1);
  let s = from + room;
  return sizes.map(([count, way]) => {
    const f = { s, len: count * tread, n: count, rise: rise * way };
    s += f.len + room;
    return f;
  });
}

/** Height over the start of the part at s metres of the trail */
function climb(part, flights, from, s) {
  if (!flights.length) return (part.dy || 0) * smooth(clamp((s - from) / part.len, 0, 1));
  let y = 0;
  for (const f of flights) y += f.rise * f.n * clamp((s - f.s) / f.len, 0, 1);
  return y;
}

/** Halls swell out of the passage and close again, other parts pass into one another over a few metres */
function sizeAt(parts, starts, i, s) {
  const p = parts[i], t = (s - starts[i]) / p.len, a = parts[i - 1] || p, b = parts[i + 1] || p;
  const open = p.k === 'hall' || p.k === 'lake';
  return ['w', 'h'].map(q => {
    if (open) {
      const side = t < .5 ? (i ? a[q] : p[q] * .45) : (i < parts.length - 1 ? b[q] : p[q] * .45);
      const edge = min(side, p[q]);
      return edge + (p[q] - edge) * sqrt(max(0, 1 - (2 * t - 1) ** 2)) ** .8;
    }
    const near = min(5, p.len / 3), d0 = s - starts[i], d1 = p.len - d0;
    const to = (o, d) => (o === p || o.k === 'hall' || o.k === 'lake' || d > near ? p[q] : p[q] + (min(o[q], p[q]) - p[q]) * .5 * smooth(1 - d / near));
    return min(to(a, d0), to(b, d1));
  });
}

export function planRoute(cave) {
  const { parts, open: L, bearing, bend, loop } = cave, n = L + 1;
  const [X, Y, Z, A, W, H] = Array.from({ length: 6 }, () => new Float64Array(n));
  const P = new Uint8Array(n), starts = [], flights = [];
  let s0 = 0;
  for (const p of parts) { starts.push(s0); flights.push(flightsOf(p, s0)); s0 += p.len; }
  const seed = [...cave.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7);
  const want = s => bearing + (loop ? 2 * PI * s / L : 0) + bend * (.62 * sin(s / 41 + seed) + .38 * sin(s / 17.3 + seed * 2.3) - .62 * sin(seed) - .38 * sin(seed * 2.3)) * smooth(min(1, s / 30));
  let base = 0, part = 0, a = bearing;
  for (let i = 0; i < n; i++) {
    while (part < parts.length - 1 && i >= starts[part] + parts[part].len) { base += climb(parts[part], flights[part], starts[part], starts[part] + parts[part].len); part++; }
    P[i] = part;
    [W[i], H[i]] = sizeAt(parts, starts, part, i);
    Y[i] = base + climb(parts[part], flights[part], starts[part], i);
    const turn = 1 / (W[i] * .75 + 4);              // the passage never folds over its own wall
    a += clamp(want(i) - a, -turn, turn);
    A[i] = a;
    if (!i) continue;
    const flat = sqrt(max(.04, 1 - (Y[i] - Y[i - 1]) ** 2));
    X[i] = X[i - 1] + sin(A[i - 1]) * flat;
    Z[i] = Z[i - 1] + cos(A[i - 1]) * flat;
  }
  if (loop) close(X, Z, A, W[0] + 9);
  return { cave, L, X, Y, Z, A, W, H, P, parts, starts, flights, ...readers({ L, X, Y, Z, A, W, H }) };
}

/** Brings the end of a round trail back beside its beginning */
function close(X, Z, A, gap) {
  const n = X.length - 1, ex = X[0] + cos(A[0]) * gap - X[n], ez = Z[0] - sin(A[0]) * gap - Z[n];
  for (let i = 0; i <= n; i++) { X[i] += ex * i / n; Z[i] += ez * i / n; }
  for (let i = 0; i < n; i++) {
    let d = Math.atan2(X[i + 1] - X[i], Z[i + 1] - Z[i]) - A[i];
    d -= 2 * PI * round(d / (2 * PI));
    A[i] += d;
  }
  A[n] = A[n - 1];
}

function readers({ L, X, Y, Z, A, W, H }) {
  const mix = (V, s) => { const q = clamp(s, 0, L), i = min(L - 1, floor(q)); return V[i] + (V[i + 1] - V[i]) * (q - i); };
  const read = {
    x: s => mix(X, s), y: s => mix(Y, s), z: s => mix(Z, s), yaw: s => mix(A, s), w: s => mix(W, s), h: s => mix(H, s),
    /** point u metres to the left of the trail (the side of +x when it leads to +z) */
    side(s, u) { const a = mix(A, s); return [mix(X, s) + cos(a) * u, mix(Z, s) - sin(a) * u]; },
    /** where (x, z) is on the trail near s: [s, u] */
    find(x, z, s, reach = 6) {
      let best = Infinity, at = s;
      const lo = max(0, floor(s - reach)), hi = min(L, Math.ceil(s + reach));
      for (let i = lo; i <= hi; i++) { const d = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (d < best) { best = d; at = i; } }
      for (let turn = 0; turn < 3; turn++) {
        const a = mix(A, at), flat = max(.2, sqrt(max(.04, 1 - (mix(Y, min(L, at + .5)) - mix(Y, max(0, at - .5))) ** 2)));
        at = clamp(at + ((x - mix(X, at)) * sin(a) + (z - mix(Z, at)) * cos(a)) / flat, 0, L);
      }
      const a = mix(A, at);
      return [at, (x - mix(X, at)) * cos(a) - (z - mix(Z, at)) * sin(a)];
    },
  };
  return read;
}

/** Shortest free distance between two stretches of the trail that are not neighbours: below zero the passages would cut into each other */
export function clearance({ L, X, Y, Z, W, H, cave }) {
  let least = Infinity;
  for (let i = 0; i <= L; i += 3) for (let j = i + 3; j <= L; j += 3) {
    const reach = (W[i] + W[j]) / 2;
    if (j - i < reach * 1.8 + 30 || cave.loop && i < 45 && j > L - 45) continue;
    if (Y[i] > Y[j] + H[j] + 2 || Y[j] > Y[i] + H[i] + 2) continue;
    least = min(least, hypot(X[i] - X[j], Z[i] - Z[j]) - reach);
  }
  return least;
}
