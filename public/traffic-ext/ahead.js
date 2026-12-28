// 화면 앞쪽 큰길을 채운다 (번들 밖 모듈, src/traffic/index.js가 부른다. 서울만).
// 예전에는 차가 화면 밖에서만 다시 나타나, 앞쪽 큰길은 들어온 차가 빠져나가면 비었다: 강남대로에서 230대가 달려도 화면 안 420 m에는 15대쯤이었다.
// 이제 앞쪽 길과 나머지 길의 차로 길이에 맞춰 차를 나눈다. 모자라면 새로 나타날 차를 화면 안의 아주 먼 곳, 차 높이가 TINY 픽셀도 안 되는 거리에 둔다.
// 그래도 모자라면 화면 뒤쪽 멀리 있는 차를 천천히 되돌려 보낸다.
//
// Keeps the roads ahead of the camera as full as the others. Cars used to appear outside the picture only, so the avenue ahead drained.
//   frame(dt, px, pz, cam): twice a second, works out D (m), the distance where a car is under TINY pixels high, and how many cars are missing ahead
//   pick(salt) -> a road link to start on, D to D + BAND m ahead, or null when none is missing
//   fits(x, z): may a car appear here although it is in the picture?   gone(d2, a): may it leave although it is in the picture?
//   recall(): a car behind the camera that may be sent ahead now, or null
//   fill: share of the extra cars in service, never under `least`, so there are never fewer cars than before
const CAR_H = 1.5, TINY = 3.2, NEAR = 380, MOST = 620, BAND = 140, KEEP = 40;
const EVERY = .5, RATE = .35, COS = Math.cos(.7), LIGHT = .35; // LIGHT: 이면도로 한 차로에 다니는 차는 큰길의 이만큼으로 본다 (추정)
// 차가 많을수록 느려진다. 둘레의 평균 속도가 REAL (km/h)보다 느리면 추가 차를 줄이고, 빠르면 늘린다.
// 서울 도심의 평일 평균은 17.1, 서울 전체는 21.7 km/h다 (서울시 2025년 교통량, 통행속도 조사)
// Extra cars come and go so that the mean speed round the player stays near the surveyed one. SLOW: no more cars ahead when they crawl there.
const REAL = 17.1, SLOW = 12, GAIN = .02, V_EMA = .06;
const { min, max, hypot, floor, ceil } = Math;

export function createAhead({ agents, near, laneCount, pose, seed, roomy, shown, coverAt, least = 0 }) {
  const band = [], q = [0, 0, 0, 0];
  let D = Infinity, t = 0, rest = 0, lack = 0, hx = 0, hz = 0, x0 = 0, z0 = 0, turn = 0, share = 0, fill = 1, v = NaN;
  const ahead = (dx, dz) => dx * hx + dz * hz > COS * hypot(dx, dz);
  const mine = a => a.active && a.edge && !a.isBus && !a.hw && !a.fz && !a.emg && !a.police;
  function frame(dt, px, pz, cam) {
    rest -= dt;
    if ((t -= dt) > 0) return;
    t = EVERY; x0 = px; z0 = pz; band.length = 0; lack = 0;
    if (!cam) return void (D = Infinity);
    const m = cam.matrixWorld.elements, l = hypot(m[8], m[10]);
    // 차가 TINY 픽셀보다 작아 보이는 거리. 화면이 아주 크거나 당겨 찍어 MOST보다 멀면 쓰지 않는다
    D = max(NEAR, cam.projectionMatrix.elements[5] * (globalThis.innerHeight || 720) * .5 * CAR_H / TINY);
    if (D > MOST || l < .3) return void (D = Infinity);
    hx = -m[8] / l; hz = -m[10] / l;
    const R = D + BAND; let all = 0, front = 0;
    near(px, pz, R, e => {
      if (e.dead || e.cf || e.L < 22) return;
      const n = ceil(e.L / 60), k = e.L / n * laneCount(e) * (e.c <= 2 ? 1 : LIGHT); let far = 0;
      for (let i = 0; i < n; i++) {
        q[0] = (i + .5) * e.L / n; pose(e, q, q);
        const dx = q[0] - px, dz = q[1] - pz, d = hypot(dx, dz);
        if (d > R) continue;
        all += k;
        if (!ahead(dx, dz)) continue;
        front += k;
        if (d > D - 30) far += k * (dx * q[2] + dz * q[3] < 0 ? 4 : 1); // 이쪽으로 오는 길을 네 배로
      }
      if (far && (e.bridge || coverAt?.(e.mx, e.mz) !== 3)) band.push(e, far);
    });
    share = all ? front / all : 0;
    let n = 0, f = 0, vn = 0, vf = 0;
    for (const a of agents) if (mine(a)) {
      const dx = a.motion[4] - px, dz = a.motion[6] - pz;
      if (dx * dx + dz * dz < R * R) { n++; vn += a.motion[1]; if (ahead(dx, dz)) { f++; vf += a.motion[1]; } }
    }
    if (n > 20) { const k = vn / n * 3.6; v += (k - v) * V_EMA; if (!(v === v)) v = k; fill = max(least, min(1, fill + max(-.4, min(.4, v / REAL - 1)) * GAIN * EVERY)); }
    lack = band.length && !(f > 12 && vf / f * 3.6 < SLOW) ? floor(n * share) - f : 0;
  }
  function pick(salt) {
    if (lack <= 0 || !band.length) return null;
    let sum = 0; for (let i = 1; i < band.length; i += 2) sum += band[i];
    let u = sum * seed(salt, 61);
    for (let i = 0; i < band.length; i += 2) if ((u -= band[i + 1]) < 0) return band[i];
    return null;
  }
  const fits = (x, z) => { const d = hypot(x - x0, z - z0); return d > D && d < D + BAND; };
  /** 나타날 자리: 길 e 위에서 D와 D + BAND 사이 (없으면 -1) */
  function place(e, salt) {
    const n = ceil(e.L / 12), i0 = floor(seed(salt, 67) * n);
    for (let i = 0; i < n; i++) {
      const s = ((i0 + i) % n + .5) * e.L / n;
      q[0] = s; pose(e, q, q);
      if (fits(q[0], q[1]) && ahead(q[0] - x0, q[1] - z0)) return s;
    }
    return -1;
  }
  function recall() {
    if (lack < 3 || rest > 0) return null;
    rest = RATE;
    for (let i = 0; i < agents.length; i++) {
      const a = agents[turn = (turn + 1) % agents.length];
      if (!mine(a) || a.hl || a.run || a.sch || a.em || a.sr || a.yard || a.towed || a.skid) continue;
      const dx = a.motion[4] - x0, dz = a.motion[6] - z0;
      if (dx * dx + dz * dz > 22500 && dx * hx + dz * hz < 0 && !shown(a) && roomy(a, x0, z0)) return a;
    }
    return null;
  }
  // The camera may discard distant passing cars. Keep an assigned vehicle
  // until dispatch releases it or the traffic manager's outer limit applies.
  // Its siren can be off. The run handle can also outlive the assignment.
  const gone = (d2, a) => d2 > (D + BAND + KEEP) ** 2 && !a?.em && !a?.home;
  return { frame, pick, place, fits, recall, took() { lack--; }, gone, get fill() { return fill; }, stats: () => ({ D, lack, share, fill, v }) };
}
