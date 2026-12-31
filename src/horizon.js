// What the buildings around the camera hide. Each frame the walls of the near buildings are turned into a skyline seen from
// the eye: for every direction and several distances, the slope up to which nothing further away can be seen. A box or
// ball that lies wholly behind and below that skyline is not drawn. Only the main camera asks: shadows, mirrors and the reflection
// capture still see everything. It never guesses: whatever is not proven hidden is drawn.
import { Vector3 } from 'three';

const N = 1024, HALF = N / 2, RINGS = [10, 18, 30, 48, 75, 115, 175, 270, 420, 560], K = RINGS.length;
// Most short buildings disappear behind the first blocks. Try one
// more ring for taller walls across open ground such as a river.
const NEAR = 420, REACH = 560, HIGH = 16, MOVE = 12, RISE = 4, KEEP = 160;
// Directions as a number from 0 to N around the square |x| + |z| = 1. Same order as the true angle, without trigonometry.
const turn = (x, z) => { const q = x / (Math.abs(x) + Math.abs(z)); return (z >= 0 ? 1 - q : 3 + q) * (N / 4); };
const len = (x, z) => Math.sqrt(x * x + z * z); // Math.hypot is many times slower
const near = d => d > HALF ? d - N : d < -HALF ? d + N : d;

// lists(): array of the building lists (collider) whose tiles are on screen.
// ground(x, z): terrain height. A camera below it (metro, underpass, stream bed) sees the undersides of things, so nothing is hidden.
export function createHorizon(lists, ground) {
  const sky = new Float32Array(N * K), far = new Float32Array(N), best = new Float32Array(N);
  let ex = 0, ey = 0, ez = 0, on = false, walls = [], job = null, wx = NaN, wy = 0, wz = NaN, shown = [];

  // Upright, closed, solid outlines only: no stilts, no pitched roofs (their stated height is the ridge), no ledges.
  // A modelled landmark says so itself: solid is true, or the height up to which it is closed.
  function outline(b, list) {
    if (!('ridge' in b || b.solid) || b.ridge || b.pil || b.gw || b.proceduralFacade || !(b.pts?.length > 5)) return null;
    const x = Math.max(b.x0 - ex, ex - b.x1, 0), z = Math.max(b.z0 - ez, ez - b.z1, 0), d = len(x, z), top = b.solid > 1 ? b.solid : b.top;
    if (d > REACH || top < ey + 1.5 || d > NEAR && top < ey + HIGH) return null;
    const q = b.pts, n = q.length / 2;
    let area = 0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += q[i * 2] * q[j * 2 + 1] - q[j * 2] * q[i * 2 + 1]; }
    if (!(Math.abs(area) > 12)) return null;
    // A tile owns these vertices until its building list leaves the view.
    // Remember the winding, without copying and closing every polygon.
    return { p: q, clockwise: area < 0, d, list, won: 0, top, x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 };
  }
  // Of a thousand houses within reach only the first rows shape the skyline. They are picked anew every MOVE metres, or RISE
  // metres up or down, nearest first, a little per frame. Any choice is safe: a wall left out only means that something more is
  // drawn. So a round that has begun is finished even if the eye moves on or a tile arrives, and the next one follows. Started
  // over each time, it would never end while driving.
  function* pick() {
    const all = [];
    let n = 0;
    for (const list of shown) for (const b of list) {
      // Only look as far as the last ring for tall buildings.
      const reach = b.top >= ey + HIGH ? REACH : NEAR;
      if (b.x0 - ex > reach || ex - b.x1 > reach || b.z0 - ez > reach || ez - b.z1 > reach) n++;
      else { const w = outline(b, list); if (w) all.push(w); n += 16; }
      if (n > 4095) { n = 0; yield; }
    }
    yield; n = 0;
    all.sort((a, b) => a.d - b.d);
    best.fill(0);
    for (const w of all) { w.won = add(w, true); if (!(++n & 31)) yield; }
    // A distant tower only fills a free slot, never displacing a near wall.
    walls = all.filter(w => w.won > 1 && shown.includes(w.list))
      .sort((a, b) => (a.d > NEAR) - (b.d > NEAR) || b.won - a.won).slice(0, KEEP);
  }

  // One bearing per vertex, shared by both adjoining edges.
  let angles = new Float64Array(32);
  function add(w, trial) {
    const { p } = w, mid = turn(w.x - ex, w.z - ez), up = w.top - ey;
    if (p.length > 2 * angles.length) angles = new Float64Array(p.length);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < p.length; i += 2) {
      const d = near(turn(p[i] - ex, p[i + 1] - ez) - mid);
      angles[i / 2] = mid + d;
      if (d < lo) lo = d; if (d > hi) hi = d;
    }
    if (hi - lo > HALF * .9) return 0; // the eye is inside or right at the wall
    const a = Math.ceil(mid + lo), b = Math.floor(mid + hi);
    if (b <= a) return 0;
    for (let i = a; i < b; i++) far[i & N - 1] = 0;
    // The distance to the walls that face the eye, the farther end within each direction.
    for (let j = p.length - 2, i = 0; i < p.length; j = i, i += 2) {
      const x0 = p[j] - ex, z0 = p[j + 1] - ez, x1 = p[i] - ex, z1 = p[i + 1] - ez;
      const c = x0 * z1 - x1 * z0;
      if (w.clockwise ? c <= 0 : c >= 0) continue;
      const t0 = angles[j / 2], t1 = angles[i / 2], s = Math.min(t0, t1), e = Math.max(t0, t1);
      const r0 = len(x0, z0), r1 = len(x1, z1), from = Math.max(a, Math.floor(s)), to = Math.min(b, Math.ceil(e));
      const dx = x1 - x0, dz = z1 - z0;
      const at = t => { // distance along direction t to the line of this wall
        if (t <= s) return t0 < t1 ? r0 : r1;
        if (t >= e) return t0 < t1 ? r1 : r0;
        const q = (t & N - 1) / (N / 4), z = q <= 2 ? 1 - Math.abs(1 - q) : -(1 - Math.abs(3 - q)), x = q <= 2 ? 1 - q : q - 3;
        return Math.abs(c / (x * dz - z * dx)) * len(x, z);
      };
      let u = at(from);
      for (let j = from; j < to; j++) { const v = at(j + 1), m = Math.max(u, v), o = j & N - 1; if (m > far[o]) far[o] = m; u = v; }
    }
    let won = 0;
    for (let i = a; i < b; i++) {
      const o = i & N - 1, r = far[o];
      if (trial) { if (r && up / r > best[o] + .01) { best[o] = up / r; won++; } continue; }
      let k = 0; while (k < K && RINGS[k] < r) k++;
      if (k === K || !r) continue;
      const slope = up / r;
      if (slope > sky[k * N + o]) sky[k * N + o] = slope;
    }
    return won;
  }

  let revision = 0, stable = false;
  function update(camera) {
    const m = camera.matrixWorld.elements, still = ex === m[12] && ey === m[13] && ez === m[14];
    E[0] = ex = m[12]; E[1] = ey = m[13]; E[2] = ez = m[14];
    const was = walls, now = self.enabled && ey > ground(ex, ez) - 1 ? lists() : [];
    if (now.length !== shown.length || now.some((l, i) => l !== shown[i])) {
      // A tile that left the screen stops hiding things at once.
      walls = walls.filter(w => now.includes(w.list));
      shown = now; wx = NaN;
    }
    // Also by height: a start or a landing brings the eye straight down, and from high up no house reaches above it.
    if (!job && !(Math.abs(ex - wx) < MOVE && Math.abs(ez - wz) < MOVE && Math.abs(ey - wy) < RISE)) { wx = ex; wy = ey; wz = ez; job = pick(); }
    if (job?.next().done) job = null;
    on = now.length > 0 && walls.length > 0;
    stable = on && still && was === walls;
    if (!on || stable) return;
    revision++;
    sky.fill(0);
    for (const w of walls) if (w.top > ey + 1.5) add(w);
    for (let i = N, e = N * K; i < e; i++) if (sky[i - N] > sky[i]) sky[i] = sky[i - N];
  }

  // Asked for thousands of tile runs a frame, so it takes the box as six numbers in an array (F from o: min, max with one between) and works
  // on plain locals: every number passed to or returned by a function here became garbage, 6 MB a second in Gangnam.
  const B = new Float64Array(7), E = new Float64Array(3);
  function run(F, o) {
    if (!on) return false;
    const a = F[o] - E[0], b = F[o + 4] - E[0], c = F[o + 2] - E[2], e = F[o + 6] - E[2];
    const nx = a > 0 ? a : b < 0 ? -b : 0, nz = c > 0 ? c : e < 0 ? -e : 0, d = Math.sqrt(nx * nx + nz * nz);
    if (d < RINGS[0] + .3) return false;
    let k = K - 1; while (RINGS[k] > d - .3) k--;
    const up = F[o + 5] - E[1], slope = (up > 0 ? up : 0) / d + .001;
    // Only the two tangent corners bound the box. Above the X axis
    // the angle decreases as x increases, below it the order reverses.
    // Across that axis both tangents touch the nearer face (d > 0).
    const front = a > 0 ? a : b;
    const left = c >= 0 ? b : e <= 0 ? a : front;
    const right = c >= 0 ? a : e <= 0 ? b : front;
    const mid = turn((a + b) / 2, (c + e) / 2);
    const lo = near(turn(left, left >= 0 ? c : e) - mid);
    const hi = near(turn(right, right >= 0 ? e : c) - mid);
    for (let i = Math.floor(mid + lo), to = Math.floor(mid + hi), s = k * N; i <= to; i++) if (sky[s + (i & N - 1)] < slope) return false;
    return true;
  }
  const box = (x0, y0, z0, x1, y1, z1) => { B[0] = x0; B[1] = y0; B[2] = z0; B[4] = x1; B[5] = y1; B[6] = z1; return run(B, 0); };
  // Shell runs are immutable. Only cache after an unchanged skyline,
  // so flying through new tiles never allocates a cache for each of them.
  // A turn can expose new runs but does not change what the walls hide.
  function shellRun(range, offset) {
    const F = range.runs;
    if (!stable) return run(F, offset);
    let memo = range.horizonMemo;
    if (memo?.source !== F) {
      memo = range.horizonMemo = { source: F, revision, values: new Int8Array(F.length / 8) };
    } else if (memo.revision !== revision) {
      memo.values.fill(0);
      memo.revision = revision;
    }
    const i = offset / 8;
    if (!memo.values[i]) memo.values[i] = run(F, offset) ? 1 : -1;
    return memo.values[i] > 0;
  }

  // Asked by three for every mesh inside the view (scripts/vite-three-lean.mjs). Labels that ignore depth stay.
  const c = new Vector3();
  function hides(o, camera) {
    if (!camera.userData.main || o.material.depthTest === false) return false;
    const s = o.boundingSphere === undefined ? o.geometry.boundingSphere : o.boundingSphere, { reach } = o.userData;
    if (!s || !on && !reach) return false;
    c.copy(s.center).applyMatrix4(o.matrixWorld);
    const r = s.radius * o.matrixWorld.getMaxScaleOnAxis();
    // Thin things that are less than a few pixels wide from further away say so in userData.reach (metres).
    if (reach && len(c.x - ex, c.z - ez) > reach + r) return true;
    // Stairs and halls below the street can run under a building.
    return c.y + r > ey - 4 && box(c.x - r, c.y - r, c.z - r, c.x + r, c.y + r, c.z + r);
  }

  // __koopHorizon.enabled = false draws everything again, to compare pictures.
  const self = globalThis.__koopHorizon = { enabled: true, update, box, run, shellRun, hides, eye: E, get walls() { return walls.length; } };
  return self;
}
