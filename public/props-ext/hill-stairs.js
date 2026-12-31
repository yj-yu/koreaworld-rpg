// Stairs of hillside alleys (골목 계단). Footpaths of the map (OpenStreetMap, class 7) that climb between houses faster than a lane can
//   lay as smooth paving up slopes of 25 to 80 %. In Changsin-dong, Ihwa-dong, Huam-dong or Haebangchon those are flights of cast concrete
//   steps with a pipe handrail along one side. The chunks do not keep which path is tagged as steps, so the slope decides.
//   Estimates (추정): which path is a stair (mean slope over 25 %, houses beside it, no street alongside), riser 15 to 20 cm, tread depth
//   (from the slope), width (up to the walls, 2.2 m where open), the side, height and paint of the handrail.
//   Each tread is level and never lower than the ground, so the slope under it does not show through. People walk on
//   a plane along the treads and the rail stops them (parts in the registry of moving-solids.js, within SOLID metres). Rails stop at every other way
//   and in front of house gates and villa entrances.
//   Drawing: the shared street box pool, +0 draw calls. The nearest STEPS treads are boxes; flights behind them are tilted slabs on which
//   box-surface.js draws the steps. At most MAX boxes of 12 triangles.
import { boxPool } from './box-pool.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { hash, isBldg, pip } from './alley-life.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';

const FAR = 90, STEPS = 104, RAILS = 38, SLABS = 24, SOLID = 30;
export const MAX = STEPS + RAILS + SLABS;
const CEMENT = [[.31, .308, .292], [.35, .345, .325], [.27, .27, .26], [.33, .318, .29]];
const PIPE = [[.5, .51, .51], [.5, .51, .51], [.46, .47, .47], [.08, .19, .12], [.1, .2, .3], [.42, .33, .1]]; // stainless, or faded green, blue, yellow

// Points along a polyline: at(t) gives [x, z, ux, uz], the direction averaged over 1.4 m so that treads turn with a bend
export function track(P) {
  const S = [0];
  for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const len = S.at(-1);
  const pt = t => {
    let i = 1;
    while (i < P.length - 1 && S[i] < t) i++;
    const l = S[i] - S[i - 1] || 1, k = (t - S[i - 1]) / l;
    return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k];
  };
  const at = t => {
    const [x, z] = pt(t), a = pt(Math.max(0, t - .7)), b = pt(Math.min(len, t + .7)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [x, z, (b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  return { len, at };
}

// Stretches [t0, t1] of a path that are stairs. h(t): ground, ok(t): no carriageway, no house on it
export function stretches(len, h, ok) {
  const out = [], D = 1.5, n = Math.floor(len / D);
  let a = -1, sign = 0, soft = 0;
  const end = i => {
    if (a >= 0) {
      const t0 = a * D, t1 = (i - soft) * D, rise = Math.abs(h(t1) - h(t0)), run = t1 - t0;
      if (run >= 3 && rise > .9 && rise / run > .25 && rise / run < .8) out.push([t0, t1]);
    }
    a = -1; soft = 0;
  };
  for (let i = 0; i < n; i++) {
    const g = (h((i + 1) * D) - h(i * D)) / D, s = Math.sign(g), steep = Math.abs(g) > .19 && Math.abs(g) < .95, free = ok((i + .5) * D) && ok((i + 1) * D);
    if (a >= 0 && (!free || Math.abs(g) >= .95 || steep && s !== sign)) end(i);
    if (!free) continue;
    if (steep) { if (a < 0) { a = i; sign = s; } soft = 0; }
    else if (a >= 0 && ++soft > 2) { soft--; end(i); } // up to 3 m of landing inside a flight
  }
  end(n);
  return out;
}

// Treads [t0, t1, top] going up from t = 0 to run. s(t): height of the paving, which no tread may lie under
export function treads(run, s, riser) {
  const out = [], D = .08;
  let top = s(0), from = -1;
  for (let t = 0; t <= run; t += D) {
    if (s(t) <= top) continue;
    if (from >= 0) out.push([from, t, top]);
    from = t;
    while (top < s(t)) top += riser;
  }
  if (from >= 0) out.push([from, run, Math.max(s(run), top - riser + .03) + .008]); // the last one ends flush with the way above
  return out;
}

export function createHillStairs({ THREE }, scene) {
  const G = () => globalThis.__game, tiles = new Map(), PM = new Float32Array(MAX * 16), PC = new Float32Array(MAX * 3);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), S = new THREE.Vector3();
  const stats = scene.userData.hillStairs = { flights: 0, boxes: 0, ms: 0, all: [] };
  const low = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';
  let pool = null, dead = false, raf = 0, key = '', solids = [], solidKey = '';

  function* compute(tx, tz, roads) {
    const g = G(), st = g.streamer, coll = st.collider, H = g.heightAt, out = [], ways = [], blds = [];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      for (const w of st.roadsOfChunk(tx + a, tz + b)) if (!w.ys && !w.bridge) ways.push(w);
      for (const q of coll.byChunk.get(tx + a + ',' + (tz + b)) || []) if (isBldg(q)) blds.push(q);
    }
    yield;
    for (const w of roads) {
      if (w.c !== 7 || w.ys || w.bridge || w.pts.length < 2) continue;
      const P = w.pts, tr = track(P), h = t => { const p = tr.at(t); return H(p[0], p[1]); };
      if (tr.len < 3) continue;
      let steep = false;
      for (let t = 0; t + 3 <= tr.len && !steep; t += 3) steep = Math.abs(h(t + 3) - h(t)) > .66;
      if (!steep) continue;
      yield;
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      const B = blds.filter(q => q.x0 < x1 + 15 && q.x1 > x0 - 15 && q.z0 < z1 + 15 && q.z1 > z0 - 15), segs = [];
      for (const r of ways) if (r !== w) for (let i = 1; i < r.pts.length; i++) {
        const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i];
        if (Math.min(ax, bx) > x1 + 12 || Math.max(ax, bx) < x0 - 12 || Math.min(az, bz) > z1 + 12 || Math.max(az, bz) < z0 - 12) continue;
        const l = Math.hypot(bx - ax, bz - az) || 1;
        segs.push([ax, az, (bx - ax) / l, (bz - az) / l, l, r.w / 2, r.c]);
      }
      yield;
      const off = (s, x, z) => { const k = Math.max(0, Math.min(s[4], (x - s[0]) * s[2] + (z - s[1]) * s[3])); return Math.hypot(x - s[0] - s[2] * k, z - s[1] - s[3] * k); };
      const built = (x, z) => B.some(q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && pip(x, z, q.pts));
      const ok = t => {
        const [x, z, ux, uz] = tr.at(t);
        if (built(x, z)) return false;
        // off the carriageway, and no pavement along a steep street
        // Two paths side by side are the edges of one wide way
        return !segs.some(s => { const d = off(s, x, z); if (s[6] > 5) return d > .3 && d < 4 && Math.abs(ux * s[2] + uz * s[3]) > .95; const along = Math.abs(ux * s[2] + uz * s[3]); return d < s[5] + .45 + 1.2 * along || d < s[5] + 4 && along > .85; });
      };
      for (const [a, b] of stretches(tr.len, h, ok)) {
        yield;
        const up = h(b) > h(a), run = b - a, at = t => { const p = tr.at(up ? a + t : b - t); return up ? p : [p[0], p[1], -p[2], -p[3]]; };
        const [mx, mz] = at(run / 2);
        if (!B.some(q => q.x0 < mx + 9 && q.x1 > mx - 9 && q.z0 < mz + 9 && q.z1 > mz - 9)) continue; // a trail in the woods
        // the road surface of this place is built a little after the chunk: wait for it, asking would build it all at once
        for (let i = 0; i < 40 && coll.roadReady?.(mx, mz, run / 2 + 2) === false; i++) yield 1;
        const seed = Math.round(mx * 4) * 7919 + Math.round(mz * 4), r = q => hash(seed, 40 + q);
        // free width to the right (e = 1) and left of the middle
        const wide = (t, e) => { const [x, z, ux, uz] = at(t); for (let d = .6; d < 1.75; d += .1) if (built(x - uz * e * d, z + ux * e * d)) return d + .02; return 1.32; };
        const paved = (x, z) => { const y = H(x, z), q = coll.roadAt(x, z, y + .8, y + .1); return Math.max(y + .02, q > y - .3 ? q : -Infinity) + .012; };
        const cache = new Map(), surf = t => {
          const k = Math.round(t / .24);
          let v = cache.get(k);
          if (!v) {
            const [x, z, ux, uz] = at(Math.min(run, k * .24)), L = wide(k * .24, -1), R = wide(k * .24, 1), y = [-L + .1, 0, R - .1].map(e => paved(x - uz * e, z + ux * e));
            cache.set(k, v = { hi: Math.max(...y), lo: Math.min(...y), L, R });
          }
          return v;
        };
        for (let t = 0; t < run; t += .24) { surf(t); if (Math.round(t / .24) % 12 === 0) yield; }
        let cross = 0;
        for (const v of cache.values()) cross = Math.max(cross, v.hi - v.lo);
        if (cross > 1.1) continue; // the path runs along the slope, not up it
        const s = t => { const k = t / .24, i = Math.floor(k), f = k - i; return surf(i * .24).hi * (1 - f) + surf(Math.min(run, (i + 1) * .24)).hi * f; };
        const slope = (h(up ? b : a) - h(up ? a : b)) / run, riser = Math.max(.15, Math.min(.2, slope * .32)), T = treads(run, s, riser);
        if (T.length < 5) continue;
        const col = CEMENT[Math.floor(r(1) * CEMENT.length)], F = { x: mx, z: mz, half: run / 2, steps: [], slabs: [], rails: [], solid: [] };
        T.forEach(([t0, t1, top], i) => {
          const k = Math.ceil((t1 - t0) / 1.3), tone = .9 + .2 * hash(seed + i, 7), c = col.map(v => v * tone);
          for (let j = 0; j < k; j++) {
            const q0 = t0 + (t1 - t0) * j / k, q1 = t0 + (t1 - t0) * (j + 1) / k, m = Math.min(run, (q0 + q1) / 2), v = surf(m), [x, z, ux, uz] = at(m), side = (v.R - v.L) / 2, w = v.L + v.R;
            const last = i === T.length - 1 && j === k - 1, dz = q1 - q0 + (last ? 0 : .2), e = (q0 + q1) / 2 - m + (last ? 0 : .1), cx = x - uz * side + ux * e, cz = z + ux * side + uz * e;
            // the height tells box-surface.js that this is a step
            const hh = Math.max(3, Math.ceil((top - v.lo + .2) / .05)) * .05 + .0023;
            F.steps.push([cx, top - hh / 2, cz, Math.atan2(ux, uz), 0, w, hh, dz, c]);
          }
        });
        // tilted slabs along the noses, for a view from afar
        const nose = t => { let y = T[0][2]; for (const q of T) { if (q[0] > t) break; y = q[2]; } return y; };
        const ks = Math.max(1, Math.ceil(run / 3.2));
        for (let i = 0; i < ks; i++) {
          const q0 = run * i / ks, q1 = run * (i + 1) / ks, m = (q0 + q1) / 2, v = surf(m), y0 = Math.max(s(q0) + .05, nose(q0) - riser * .5), y1 = Math.max(s(q1) + .05, nose(q1) - riser * .5), [x, z, ux, uz] = at(m), side = (v.R - v.L) / 2;
          const n = Math.max(1, Math.min(30, T.filter(q => q[0] >= q0 && q[0] < q1).length)), l = Math.hypot(q1 - q0, y1 - y0);
          F.solid.push({ x: x - uz * side, z: z + ux * side, ux, uz, low: Math.min(y0, y1) - 1, top: Math.max(y0, y1), hw: (v.L + v.R) / 2, hl: (q1 - q0) / 2 + .05, y0, y1 });
          F.slabs.push([x - uz * side, (y0 + y1) / 2 - .03, z + ux * side, Math.atan2(ux, uz), -Math.atan2(y1 - y0, q1 - q0), v.L + v.R, .0611 + n * 1e-4, l + .06, col]);
        }
        // one handrail, on the side with fewer ways into it
        if (r(2) < .86) {
          const pipe = PIPE[Math.floor(r(3) * PIPE.length)], kr = Math.max(1, Math.round((run - .3) / 1.7)), rh = .84 + .1 * r(4), best = [];
          for (const e of [-1, 1]) {
            const L = [];
            for (let i = 0; i <= kr; i++) {
              const t = .15 + (run - .3) * i / kr, [x, z, ux, uz] = at(t), d = surf(t)[e < 0 ? 'L' : 'R'] - .13, X = x - uz * e * d, Z = z + ux * e * d;
              L.push({ X, Z, y: nose(t), open: segs.some(q => off(q, X, Z) < q[5] + .35) || B.some(q => q.porch && Math.hypot(X - q.porch[0], Z - q.porch[1]) < q.porch[2] + .8) });
            }
            best.push([L.filter(q => !q.open).length + r(e < 0 ? 5 : 6) * .8, L]);
          }
          const L = best[0][0] > best[1][0] ? best[0][1] : best[1][1];
          for (let i = 0; i <= kr; i++) {
            const p = L[i], q = L[i + 1], join = (a, b) => a && b && !a.open && !b.open;
            if (join(L[i - 1], p) || join(p, q)) F.rails.push([p.X, p.y + rh / 2 - .03, p.Z, 0, 0, .042, rh, .042, pipe]);
            if (!join(p, q)) continue;
            const dx = q.X - p.X, dz = q.Z - p.Z, dy = q.y - p.y, f = Math.hypot(dx, dz), l = Math.hypot(f, dy);
            if (f > 2.6 || Math.abs(dy) > 2.2) continue;
            for (const [y, d] of [[rh, .046], [rh * .5, .032]]) F.rails.push([(p.X + q.X) / 2, (p.y + q.y) / 2 + y, (p.Z + q.Z) / 2, Math.atan2(dx, dz), -Math.atan2(dy, f), d, d, l + .04, pipe]);
            F.solid.push({ x: (p.X + q.X) / 2, z: (p.Z + q.Z) / 2, ux: dx / f, uz: dz / f, low: Math.min(p.y, q.y) - .3, top: Math.max(p.y, q.y) + rh, hw: .03, hl: f / 2, y0: p.y + rh, y1: q.y + rh, rail: true });
          }
          F.rail = L;
        }
        out.push(F);
      }
    }
    return out;
  }

  function draw(px, pz) {
    const near = [], R = low || G().mobile?.lowSpecActive ? 55 : FAR;
    for (const t of tiles.values()) for (const f of t.list || []) { const d = Math.hypot(f.x - px, f.z - pz) - f.half; if (d < R) near.push([d, f]); }
    near.sort((a, b) => a[0] - b[0]);
    let n = 0;
    const put = ([x, y, z, yaw, tilt, sx, sy, sz, c]) => {
      M.compose(V.set(x, y, z), Q.setFromEuler(E.set(tilt, yaw, 0)), S.set(sx, sy, sz)).toArray(PM, n * 16);
      PC.set(c, n++ * 3);
    };
    // whole pieces of 3.2 m change between steps and slab: rank the pieces by distance, steps for the nearest
    let steps = STEPS, slabs = SLABS;
    const D = q => Math.hypot(q[0] - px, q[2] - pz), pieces = near.flatMap(([, f]) => f.slabs.map(s => ({ s, d: D(s), own: [] , f })));
    for (const [, f] of near) { const own = pieces.filter(p => p.f === f); for (const q of f.steps) { let b = own[0], bd = Infinity; for (const p of own) { const d = Math.hypot(p.s[0] - q[0], p.s[2] - q[2]); if (d < bd) { bd = d; b = p; } } b.own.push(q); } }
    pieces.sort((a, b) => a.d - b.d);
    let full = false;
    for (const p of pieces) {
      if (!full && p.own.length <= steps && p.d < 60) { p.own.forEach(put); steps -= p.own.length; }
      else { full = true; if (slabs-- > 0) put(p.s); }
    }
    const gates = (scene.userData.houseGates?.all || []).filter(q => Math.hypot(q.x - px, q.z - pz) < R + 9), shut = (x, z) => gates.some(q => Math.hypot(q.x - x, q.z - z) < 1.5);
    const rails = near.flatMap(([, f]) => f.rails).filter(q => !shut(q[0], q[2])).map(q => [D(q), q]).sort((a, b) => a[0] - b[0]);
    for (const [, q] of rails.slice(0, RAILS)) put(q);
    stats.flights = near.length; stats.boxes = n; stats.all = near.map(q => q[1]);
    if (n || pool) (pool ||= boxPool(THREE, scene)).set('hill-stairs', PM, PC, n);
    const on = near.filter(q => q[0] < SOLID).map(q => q[1]), sk = on.map(f => f.x + ',' + f.z).sort().join() + '|' + gates.length;
    if (sk !== solidKey) {
      const reg = solidsOf();
      solids.forEach(reg.remove);
      solidKey = sk;
      solids = on.flatMap(f => f.solid).filter(b => !b.rail || !shut(b.x, b.z)).map(q => {
        const b = reg.add([{ low: q.low, top: q.top, rise: [-q.hl, q.y0, q.hl, q.y1], see: true, air: q.rail, pts: [[-q.hw, -q.hl], [q.hw, -q.hl], [q.hw, q.hl], [-q.hw, q.hl]] }], 'stairs');
        reg.move(b, q.x, 0, q.z, q.ux, q.uz);
        return b;
      });
    }
  }

  function pump() {
    raf = 0;
    const g = G(), st = g?.streamer, P = g?.st?.pos;
    if (dead || !P || !st?.collider?.byChunk || !g.heightAt || !st.roadsOfChunk) return;
    const t0 = performance.now();
    let changed = false;
    const X0 = Math.floor((P.x - FAR) / 500), X1 = Math.floor((P.x + FAR) / 500), Z0 = Math.floor((P.z - FAR) / 500), Z1 = Math.floor((P.z + FAR) / 500);
    for (const [k, t] of tiles) if (t.tx < X0 || t.tx > X1 || t.tz < Z0 || t.tz > Z1 || st.roadsOfChunk(t.tx, t.tz) !== t.roads) { tiles.delete(k); changed = true; }
    for (let tx = X0; tx <= X1; tx++) for (let tz = Z0; tz <= Z1; tz++) {
      const k = tx + ',' + tz, roads = st.roadsOfChunk(tx, tz);
      if (roads.length && !tiles.has(k) && st.collider.byChunk.get(k) && st.hasTerrainAt?.(tx * 500 + 250, tz * 500 + 250) !== false) tiles.set(k, { tx, tz, roads, job: compute(tx, tz, roads), list: null });
    }
    work: for (const t of tiles.values()) while (t.job) {
      const r = t.job.next();
      if (r.done) { t.job = null; t.list = r.value; changed = true; }
      if (r.value === 1 && !r.done) break; // back in half a second
      if (performance.now() - t0 > 2) { if (t.job) raf = nextTurn(pump); break work; }
    }
    const next = Math.round(P.x / 4) + ',' + Math.round(P.z / 4);
    if (changed || next !== key) { key = next; draw(P.x, P.z); }
    stats.ms = Math.max(stats.ms, performance.now() - t0);
  }
  const timer = setInterval(() => { if (!raf && !dead) raf = nextTurn(pump); }, 500);
  return {
    dispose() {
      dead = true; clearInterval(timer); dropTurn(raf); tiles.clear();
      if (solids.length) solids.forEach(solidsOf()?.remove);
      if (pool) { pool.clear('hill-stairs'); pool.release(); pool = null; }
      delete scene.userData.hillStairs;
    },
  };
}
