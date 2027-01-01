// Head and tail lamps of the traffic beyond the cars that the game simulates (up to about 420 m from the player). From the air or down a
// long avenue a city at night shows white streams one way and red ones the other. Each light here is one instance of the lens batch of
// headlamps.js: it runs from its own place on the lane to the place of the next one and starts over, so a lane flows without a seam and
// without any work per frame. Before a signal the clock of the lane stops at red with a queue at the stop line, and a green light
// lets it go again, in step with the drawn signal. Nobody drives these lights: how many there are, how fast they go and how long the queue
// gets is an estimate from the class of the road, its lanes and the traffic of the hour.
const REACH = 1500, MOVE = 300, STEP = 100, CELL = 250;
// By class of road (1 expressway, 2 arterial, 3 collector): cars per metre of lane at the busiest hour, metres a second.
const FLOW = [0, .034, .042, .012], SPEED = [0, 14, 9, 7];
const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

// A queue at red: this share of the cars of a lane, metres from one to the next. In a green light one car in SAT seconds crosses the line.
const QUEUE = .65, GAP = 7, SAT = 1.9;

// Where the k cars of a lane wait at red. The stop line lies `stop` metres along.
// Hop i goes from ends[i] to ends[i + 1] and passes held[i] halfway in time.
export function queue(k, L, stop, jitter) {
  const q = Math.min(k, Math.ceil(k * QUEUE)), gap = Math.min(GAP, stop / k), open = stop - gap * q, held = [], ends = [0];
  for (let i = 0; i < k; i++) {
    held.push(i < k - q ? (i + .5 + .6 * (jitter(i) - .5)) / (k - q) * open : stop - gap * (k - 1 - i + (i < k - 1 ? .3 * (jitter(i) - .5) : 0)));
    if (i) ends.push((held[i - 1] + held[i]) / 2);
  }
  ends.push(L);
  return { held, ends };
}

// road: { edges, eachNear(cell x, cell z, visit, cells), surfY, sampleEdgeAt, laneCount, laneOffset } of the traffic, and with signals
// signal(edge): null or [metres from the stop line to the end, seconds of the cycle, seconds of green, clock offset], mode(): changes when they do.
// commit(count, matrices, heads) takes a finished set over; the arrays belong to this module and are used again.
export function farLamps(road, cap, commit) {
  const M = new Float32Array(cap * 16), H = new Float32Array(cap * 4), p = [0, 0, 0, 0], a = [0, 0, 0], b = [0, 0, 0];
  let job = null, at = null, load = 0, n = 0, mode;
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
      const sig = road.signal?.(e), stop = sig ? e.L - sig[0] - 3 : 0, wait = stop > 12 && queue(k, e.L, stop, i => hash(e.id + i * 3.1, lane));
      const place = i => wait ? wait.ends[i] : i === 0 ? 0 : i === k ? e.L : (i + .7 * (hash(e.id + i * 3.1, lane) - .5)) / k * e.L;
      // With a signal: how many lights cross the line in one green. Without: seconds from one place to the next.
      const turn = wait ? Math.max(1, Math.round(Math.min(sig[2] / SAT, sig[2] * SPEED[e.c] * k / e.L))) : e.L / k / SPEED[e.c];
      put(e, lane, 0, b);
      for (let i = 0; i < k && n < cap; i++) {
        a[0] = b[0]; a[1] = b[1]; a[2] = b[2]; put(e, lane, place(i + 1), b);
        const o = n * 16, h = n++ * 4;
        M[o] = a[0]; M[o + 1] = a[1]; M[o + 2] = a[2]; M[o + 4] = b[0]; M[o + 5] = b[1]; M[o + 6] = b[2]; M[o + 10] = M[o + 15] = 1;
        M[o + 12] = wait ? sig[1] : 0; M[o + 13] = wait ? sig[3] : 0; M[o + 14] = wait ? sig[2] : 0;
        const part = wait ? (wait.held[i] - wait.ends[i]) / (wait.ends[i + 1] - wait.ends[i]) : .5;
        H[h] = turn; H[h + 1] = hash(e.id, lane + 40); H[h + 2] = -Math.log2(Math.max(.02, Math.min(.98, part))); H[h + 3] = -1;
        if (++work % STEP === 0) yield;
      }
    }
  }
  return {
    // share: the traffic of the hour, 1 at the busiest
    step(x, z, share) {
      if (job) { if (job.next().done) { job = null; commit(n, M, H); } return; }
      const d = at ? Math.hypot(x - at[0], z - at[1]) : Infinity;
      if (d > MOVE || Math.abs(share - load) > .12 || mode !== road.mode?.()) {
        if (d > REACH) commit(0, M, H); // somewhere else altogether: the old lights go at once
        at = [x, z]; load = share; mode = road.mode?.(); job = build(x, z, share);
      }
    },
  };
}
