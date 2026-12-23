// Head and tail lamps of the traffic beyond the cars that the game simulates (up to about 420 m from the player). From the air or down a
// long avenue a city at night shows white streams one way and red ones the other. Each light here is one instance of the lens batch of
// headlamps.js: it runs from its own place on the lane to the place of the next one and starts over, so a lane flows without a seam and
// without any work per frame. Nobody drives these lights: how many there are and how fast they go is an estimate from the class of the
// road, its lanes and the traffic of the hour.
const REACH = 1500, MOVE = 300, STEP = 100, CELL = 250;
// By class of road (1 expressway, 2 arterial, 3 collector): cars per metre of lane at the busiest hour, metres a second.
const FLOW = [0, .034, .042, .012], SPEED = [0, 14, 9, 7];
const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

// road: { edges, eachNear(cell x, cell z, visit, cells), surfY, sampleEdgeAt, laneCount, laneOffset } of the traffic.
// commit(count, matrices, heads) takes a finished set over; the arrays belong to this module and are used again.
export function farLamps(road, cap, commit) {
  const M = new Float32Array(cap * 16), H = new Float32Array(cap * 4), p = [0, 0, 0, 0], a = [0, 0, 0], b = [0, 0, 0];
  let job = null, at = null, load = 0, n = 0;
  function put(e, lane, s, out) {
    p[0] = s; road.sampleEdgeAt(e, p, p);
    const l = road.laneOffset(e, lane, 1.9, s), x = out[0] = p[0] - p[3] * l, z = out[2] = p[1] + p[2] * l, Y = e.ys;
    if (!Y) { out[1] = road.surfY(e, x, z) + .75; return; }
    let i = 1; while (i < Y.length - 1 && e.cumLen[i] < s) i++;
    const c = e.cumLen[i - 1], t = Math.max(0, Math.min(1, (s - c) / Math.max(.01, e.cumLen[i] - c)));
    out[1] = Y[i - 1] + (Y[i] - Y[i - 1]) * t + .75;
  }
  function* build(x, z, share) {
    const list = []; let total = 0, seen = new Set(); n = 0;
    const R = Math.ceil(REACH / CELL), gx = Math.floor(x / CELL), gz = Math.floor(z / CELL);
    for (let i = -R; i <= R; i++) {
      for (let j = -R; j <= R; j++) road.eachNear(gx + i, gz + j, id => {
        const e = road.edges[id];
        if (!e || seen.has(id) || e.dead || e.tun || !(FLOW[e.c] > 0) || e.L < 30 || Math.hypot(e.mx - x, e.mz - z) > REACH) return;
        seen.add(id); list.push(e); total += e.L * FLOW[e.c] * road.laneCount(e) * share;
      }, 0);
      yield;
    }
    seen = null;
    const thin = Math.min(1, cap * .95 / Math.max(1, total)); let work = 0;
    for (const e of list) for (let lane = 0, L = road.laneCount(e); lane < L; lane++) {
      const k = Math.floor(e.L * FLOW[e.c] * share * thin + hash(e.id, lane)); if (!k) continue;
      const place = i => (i === 0 ? 0 : i === k ? e.L : (i + .7 * (hash(e.id + i * 3.1, lane) - .5)) / k * e.L), turn = e.L / k / SPEED[e.c];
      put(e, lane, 0, b);
      for (let i = 0; i < k && n < cap; i++) {
        a[0] = b[0]; a[1] = b[1]; a[2] = b[2]; put(e, lane, place(i + 1), b);
        const o = n * 16, h = n++ * 4;
        M[o] = a[0]; M[o + 1] = a[1]; M[o + 2] = a[2]; M[o + 4] = b[0]; M[o + 5] = b[1]; M[o + 6] = b[2]; M[o + 10] = M[o + 15] = 1;
        H[h] = turn; H[h + 1] = hash(e.id, lane + 40); H[h + 2] = 0; H[h + 3] = -1;
        if (++work % STEP === 0) yield;
      }
    }
  }
  return {
    // share: the traffic of the hour, 1 at the busiest
    step(x, z, share) {
      if (job) { if (job.next().done) { job = null; commit(n, M, H); } return; }
      const d = at ? Math.hypot(x - at[0], z - at[1]) : Infinity;
      if (d > MOVE || Math.abs(share - load) > .12) {
        if (d > REACH) commit(0, M, H); // somewhere else altogether: the old lights go at once
        at = [x, z]; load = share; job = build(x, z, share);
      }
    },
  };
}
