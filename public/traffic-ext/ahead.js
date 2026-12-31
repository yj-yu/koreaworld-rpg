// 화면 앞쪽 큰길을 채운다 (번들 밖 모듈, src/traffic/index.js가 부른다. 서울만).
// 예전에는 차가 화면 밖에서만 다시 나타나, 앞쪽 큰길은 들어온 차가 빠져나가면 비었다: 강남대로에서 230대가 달려도 화면 안 420 m에는 15대쯤이었다.
// 이제 앞쪽 길과 나머지 길의 차로 길이에 맞춰 차를 나눈다. 모자라면 새로 나타날 차를 화면 안의 아주 먼 곳, 차 높이가 TINY 픽셀도 안 되는 거리에 둔다.
// 그래도 모자라면 화면 뒤쪽 멀리 있는 차를 천천히 되돌려 보낸다.
//
// Keeps the roads ahead of the camera as full as the others. Cars used to appear outside the picture only, so the avenue ahead drained.
//   frame(dt, px, pz, cam): twice a second, works out D (m), the distance where a car is under TINY pixels high, and which roads lack cars
//   pick(salt) -> a road link to start on (D to D + BAND m ahead, or out of the picture), or null for the usual choice
//   fits(x, z): may the car just picked appear here?   gone(d2, a): may a car leave although it is in the picture?
//   recall(): a car out of the picture that may be sent elsewhere now, or null
//   fill: share of the extra cars in service, never under `least`, so there are never fewer cars than before
const CAR_H = 1.5, TINY = 3.2, NEAR = 380, MOST = 620, BAND = 140, KEEP = 40;
const EVERY = .5, RATE = .35, COS = Math.cos(.7), LIGHT = .35; // LIGHT: 이면도로 한 차로에 다니는 차는 큰길의 이만큼으로 본다 (추정)
// 차가 많을수록 느려진다. 둘레의 평균 속도가 REAL (km/h)보다 느리면 추가 차를 줄이고, 빠르면 늘린다.
// 서울 도심의 평일 평균은 17.1, 서울 전체는 21.7 km/h다 (서울시 2025년 교통량, 통행속도 조사)
// Extra cars come and go so that the mean speed round the player stays near the surveyed one. SLOW: no more cars ahead when they crawl there.
const REAL = 17.1, SLOW = 12, GAIN = .02, V_EMA = .06;
const { min, max, hypot, floor, ceil, abs } = Math;

// 줄 끝 나누기: 차가 신호 대기 줄에 몰리면 그 뒤와 앞의 큰길이 빈다 (강남역: 둘레 420 m에 230대, 앞쪽 300 m에는 그 9분의 1).
// 길을 CELL m씩 나눠 차로 길이당 차 수를 세고, 화면 밖 긴 줄의 맨 끝 차를 화면 밖의 빈 칸으로 옮긴다. 차 수는 그대로다.
// Queues: cars pile up behind lights while the avenue beyond stays empty. Roads are counted in cells of CELL m. The last car of an
// overlong queue goes to an emptier cell, both out of the picture, above all to one whose cars drive into the view. The number of cars stays.
// QUEUE: metres of queue a light may hold, CAR: metres a standing car takes, OVER: how many times the mean a road may hold beyond that (estimates)
const CELL = 60, QUEUE = 60, CAR = 7.5, OVER = 1.5, IN = 65, OUT = 410, BLOCK = 180, CONE = 220, FEED = 5, ALLEY = .3;

export function createAhead({ agents, near, laneCount, pose, seed, roomy, shown, coverAt, least = 0 }) {
  const band = [], q = [0, 0, 0, 0], cells = [], spare = [], links = new Map(), blocks = new Map(), ghost = { len: 5, motion: new Float64Array(8) };
  let D = Infinity, t = 0, rest = 0, lack = 0, few = 0, coming = 0, hx = 0, hz = 0, x0 = 0, z0 = 0, turn = 0, share = 0, fill = 1, v = NaN, open = 0, spot = null;
  const ahead = (dx, dz) => dx * hx + dz * hz > COS * hypot(dx, dz);
  const mine = a => a.active && a.edge && !a.isBus && !a.hw && !a.fz && !a.emg && !a.police;
  const busy = a => a.hl || a.run || a.sch || a.em || a.home || a.sr || a.yard || a.towed || a.skid || a.respawn;
  // may a car appear at x, z? Out of the picture, and near the player only behind the camera
  const clear = (x, z) => {
    const dx = x - x0, dz = z - z0, d = hypot(dx, dz), m = ghost.motion;
    if (d < IN || d > OUT || d < CONE && dx * hx + dz * hz > .35 * d) return false;
    m[4] = x; m[5] = y0; m[6] = z; return !shown(ghost);
  };
  let y0 = 0;
  // 둘레 BLOCK m 칸의 붐빔: [차로 길이, 차 수, 속도 합]. 이미 막힌 곳 옆의 빈 길에 차를 더 넣지 않는다
  const block = (x, z) => { const k = floor(x / BLOCK) * 8192 + floor(z / BLOCK); let b = blocks.get(k); if (!b) blocks.set(k, b = [0, 0, 0]); return b; };
  const calm = (c, mean) => { const b = block(c.x, c.z), r = b[1] / (b[0] * mean + .5); return (b[1] > 5 && b[2] / b[1] * 3.6 < SLOW ? .15 : 1) * max(.1, min(1, 1.8 - r)); };
  function frame(dt, px, pz, cam) {
    rest -= dt;
    if ((t -= dt) > 0) return;
    t = EVERY; x0 = px; z0 = pz; band.length = 0; while (cells.length) spare.push(cells.pop()); links.clear(); blocks.clear(); lack = few = coming = open = 0; spot = null;
    if (!cam) return void (D = Infinity);
    const m = cam.matrixWorld.elements, l = hypot(m[8], m[10]);
    // 차가 TINY 픽셀보다 작아 보이는 거리. 화면이 아주 크거나 당겨 찍어 MOST보다 멀면 쓰지 않는다
    D = max(NEAR, cam.projectionMatrix.elements[5] * (globalThis.innerHeight || 720) * .5 * CAR_H / TINY);
    if (D > MOST || l < .3) return void (D = Infinity);
    hx = -m[8] / l; hz = -m[10] / l; y0 = m[13] - 1.5;
    const R = D + BAND; let all = 0, front = 0; const road = [0, 0], cars = [0, 0], pace = [0, 0]; let town = false; // 앞쪽 길: [오는 쪽, 가는 쪽]
    near(px, pz, R, e => {
      if (e.dead || e.cf || e.L < 22) return;
      const n = ceil(e.L / 60), w = e.c <= 2 ? 1 : LIGHT, k = e.L / n * laneCount(e) * w; let far = 0, i0 = cells.length, in_ = 0;
      const covered = !e.bridge && coverAt?.(e.mx, e.mz) === 3; town ||= e.kr;
      for (let i = 0; i < n; i++) {
        q[0] = (i + .5) * e.L / n; pose(e, q, q);
        const dx = q[0] - px, dz = q[1] - pz, d = hypot(dx, dz), to = q[2] * hx + q[3] * hz;
        const c = spare.pop() || {}; cells.push(c);
        c.e = e; c.s = (i + .5) * e.L / n; c.x = q[0]; c.z = q[1]; c.k = k; c.to = to; c.n = c.w = c.far = 0; c.off = d > R || covered; c.side = -1;
        if (d > R) continue;
        all += k; in_++; block(q[0], q[1])[0] += k;
        if (!ahead(dx, dz)) continue;
        front += k;
        if (d < 300 && e.c <= 2 && abs(to) > .5) road[c.side = to > 0 ? 1 : 0] += k;
        if (d > D - 10 && e.c <= 2 && to < -.5) c.far = 1;
        if (d > D - 30) far += k * (dx * q[2] + dz * q[3] < 0 ? 4 : 1); // 이쪽으로 오는 길을 네 배로
      }
      if (in_) links.set(e, { e, i: i0, c: n, n: 0, last: null }); else while (cells.length > i0) spare.push(cells.pop());
      if (far && !covered) band.push(e, far);
    });
    share = all ? front / all : 0;
    let n = 0, f = 0, vn = 0, vf = 0;
    for (const a of agents) if (mine(a)) {
      const dx = a.motion[4] - px, dz = a.motion[6] - pz;
      if (dx * dx + dz * dz < R * R) { n++; vn += a.motion[1]; if (ahead(dx, dz)) { f++; vf += a.motion[1]; } }
      const L = links.get(a.edge); if (!L) continue;
      const c = cells[L.i + max(0, min(L.c - 1, floor(a.motion[0] / a.edge.L * L.c)))];
      const b = block(a.motion[4], a.motion[6]); b[1]++; b[2] += a.motion[1]; L.n++; c.n++; if (c.side >= 0) { cars[c.side]++; pace[c.side] += a.motion[1]; }
      if (a.motion[1] < 1 && !busy(a) && !(L.last?.motion[0] <= a.motion[0])) L.last = a;
    }
    if (n > 20) { const k = vn / n * 3.6; v += (k - v) * V_EMA; if (!(v === v)) v = k; fill = max(least, min(1, fill + max(-.4, min(.4, v / REAL - 1)) * GAIN * EVERY)); }
    lack = band.length && !(f > 12 && vf / f * 3.6 < SLOW) ? floor(n * share) - f : 0;
    if (town || !all || n < 20) return; // 지방은 예전 그대로: 앞쪽 큰길이 오히려 비었다 (구월동 46대에서 24대)
    // 빈 칸의 무게: 평균보다 모자란 차 수. 플레이어 쪽으로 달려 들어올 길은 앞쪽이 빈 만큼 무겁게
    const mean = n / all, thin = [0, 1].map(i => {
      const u = road[i] ? 1 - cars[i] / (road[i] * mean) : 0; // 음수면 앞쪽이 이미 평균보다 붐빈다
      return u < .6 && cars[i] > 8 && pace[i] / cars[i] * 3.6 < SLOW ? min(u, -.3) : u; // 줄이 밀리는 쪽에는 덜 보낸다
    });
    // 오는 쪽만 비었으면 화면 끝에서 오는 길에 넣는다 (가는 쪽 줄이 앞쪽의 차 수를 채워 lack으로는 보이지 않는다)
    few = max(0, floor(road[0] * mean * thin[0]));
    for (const c of cells) if (!c.off) {
      if (c.far) { const miss = c.k * mean - c.n; if (few > 0 && miss > 0) coming += c.w = miss * calm(c, mean); continue; }
      const dx = x0 - c.x, dz = z0 - c.z, comes = (dx * hx + dz * hz) * c.to > 0 && abs(c.to) > .5 && c.e.c <= 2;
      const miss = c.k * mean - c.n; if (miss <= 0 || !clear(c.x, c.z)) continue;
      const h = comes ? thin[c.to > 0 ? 1 : 0] : 0;
      open += c.w = miss * calm(c, mean) * (h < 0 ? max(.1, 1 + 3 * h) : 1 + FEED * h);
    }
    for (const L of links.values()) { const e = L.e, k = laneCount(e), h = e.el >= 0 ? min(e.L, QUEUE) : 0; L.over = L.n - k * h / CAR - k * (e.L - h) * mean * OVER - 1; }
  }
  function pick(salt) {
    spot = null;
    if (lack > 0 && band.length) {
      let sum = 0; for (let i = 1; i < band.length; i += 2) sum += band[i];
      let u = sum * seed(salt, 61);
      for (let i = 0; i < band.length; i += 2) if ((u -= band[i + 1]) < 0) return band[i];
    }
    if (few > 0 && coming > 0) {
      let u = coming * seed(salt, 83);
      for (const c of cells) if (c.far && c.w > 0 && (u -= c.w) < 0) return (spot = c).e;
    }
    if (open <= 0 || seed(salt, 71) < ALLEY) return null; // alleys.js spawn takes its share from this same draw
    let u = open * seed(salt, 73);
    for (const c of cells) if (!c.far && c.w > 0 && (u -= c.w) < 0) return (spot = c).e;
    return null;
  }
  const fits = (x, z) => { if (spot && !spot.far) return clear(x, z); const d = hypot(x - x0, z - z0); return d > D && d < D + BAND; };
  /** 나타날 자리: 고른 칸, 아니면 길 e 위에서 D와 D + BAND 사이 (없으면 -1) */
  function place(e, salt) {
    if (spot?.e === e) return spot.s + (seed(salt, 79) - .5) * min(CELL, e.L) * .45;
    const n = ceil(e.L / 12), i0 = floor(seed(salt, 67) * n);
    for (let i = 0; i < n; i++) {
      const s = ((i0 + i) % n + .5) * e.L / n;
      q[0] = s; pose(e, q, q);
      if (fits(q[0], q[1]) && ahead(q[0] - x0, q[1] - z0)) return s;
    }
    return -1;
  }
  function recall() {
    if (rest > 0) return null;
    rest = RATE;
    if (lack >= 3) for (let i = 0; i < agents.length; i++) {
      const a = agents[turn = (turn + 1) % agents.length];
      if (!mine(a) || busy(a)) continue;
      const dx = a.motion[4] - x0, dz = a.motion[6] - z0;
      if (dx * dx + dz * dz > 22500 && dx * hx + dz * hz < 0 && !shown(a) && roomy(a, x0, z0)) return a;
    }
    if (open < 3 && few < 1) return null;
    // Dispatch can take a car after the last traffic sample.
    let best = null;
    for (const L of links.values()) if (L.last && L.over > (best?.over || 0) && mine(L.last) && !busy(L.last) && L.last.edge === L.e && hypot(L.last.motion[4] - x0, L.last.motion[6] - z0) > 90 && roomy(L.last, x0, z0)) best = L;
    if (!best) return null;
    const a = best.last; best.last = null; best.over--; return a;
  }
  // The camera may discard distant passing cars. Keep an assigned vehicle
  // until dispatch releases it or the traffic manager's outer limit applies.
  // Its siren can be off. The run handle can also outlive the assignment.
  const gone = (d2, a) => d2 > (D + BAND + KEEP) ** 2 && !a?.em && !a?.home;
  const took = () => { if (!spot) return void lack--;
    const w = spot.w; spot.w = max(0, w - 1); if (spot.far) few--, coming -= w - spot.w; else open -= w - spot.w; };
  return { frame, pick, place, fits, recall, took, gone, get fill() { return fill; }, stats: () => ({ cells: cells.length, D, lack, share, fill, v, open, few }) };
}
