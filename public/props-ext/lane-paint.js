// 도로에 칠한 차선 수를 OSM 실제 차로 수로 (public/data/road-lanes.json, scripts/match-osm-lanes.mjs).
// 번들 밖 모듈, sign-extras.js createTowerNames가 불러온다. 도로 셰이더는 차도 폭으로 차로 수를 짐작하는데,
// 플레이어 주변 1 km 네모를 2 m 칸 표(R8 텍스처, streamer.lnU)로 만들어 청크 도로 칸마다 맞는 지도 도로의 차로 수를 적어 두면
// 셰이더 rdLn()이 그 값을 쓴다 (차로 폭이 2.8 ~ 4.6 m로 말이 될 때만, 아니면 폭 추정 그대로). 0은 모름.
// 지도 도로 값은 방향별 두 글자라 큰 쪽을 쓴다(일방통행 선은 한쪽만 있다). 표 만들기는 프레임마다 3 ms씩.
const N = 512, CELL = 2, SPAN = N * CELL, GC = 100;

export function createLanePaint({ THREE }) {
  let dead = 0, grid = null, tex = null, buf = null, ctr = null, cmt = -1, raf = 0, gen = null, last = 0;
  const R = () => globalThis.__game?.manifest?.mapRoads;
  let J = null;
  fetch(new URL('data/road-lanes.json', document.baseURI)).then(r => r.json()).then(j => { J = j; }, () => {});
  const prep = () => {
    const rs = R(), j = J; if (!rs) return; J = null;
    let h = 2166136261; for (const r of rs) for (let i = 0; i < r.length; i += 7) h = Math.imul(h ^ Math.round(r[i] * 10), 16777619);
    if (j.sig !== (h >>> 0).toString(36) + ':' + rs.length) { console.warn('[lane-paint] road-lanes.json is for other map roads, skipped'); return; }
    // 차로 값이 있는 지도 도로 선분만 100 m 칸에
    // 선분은 한 Float32Array(5칸씩, 지도 도로 점은 정수 m라 값이 그대로)에, 칸에는 선분 시작 위치만 Int32Array로 (작은 배열 수십만 개 대신, 힙 약 2.5 MB 절약)
    let ns = 0;
    rs.forEach((r, k) => { if (Math.max(+j.v[k * 2], +j.v[k * 2 + 1])) ns += Math.max(0, (r.length - 4) >> 1); });
    const SG = SEG = new Float32Array(ns * 5), g = new Map();
    let o = 0;
    rs.forEach((r, k) => {
      const v = Math.max(+j.v[k * 2], +j.v[k * 2 + 1]); if (!v) return;
      for (let i = 2; i + 3 < r.length; i += 2) {
        SG[o] = r[i]; SG[o + 1] = r[i + 1]; SG[o + 2] = r[i + 2]; SG[o + 3] = r[i + 3]; SG[o + 4] = v;
        const x0 = Math.floor(Math.min(r[i], r[i + 2]) / GC), x1 = Math.floor(Math.max(r[i], r[i + 2]) / GC), z0 = Math.floor(Math.min(r[i + 1], r[i + 3]) / GC), z1 = Math.floor(Math.max(r[i + 1], r[i + 3]) / GC);
        for (let gz = z0; gz <= z1; gz++) for (let gx = x0; gx <= x1; gx++) { const key = gx * 65536 + gz; let a = g.get(key); if (!a) g.set(key, a = []); a.push(o); }
        o += 5;
      }
    });
    grid = new Map(); for (const [key, a] of g) grid.set(key, Int32Array.from(a));
  };
  let SEG = null;
  const NO = new Int32Array(0);
  const tick = setInterval(() => {
    if (J) prep();
    const G = globalThis.__game, st = G?.st, P = st?.mode === 'drive' && st.car?.pos || st?.pos, S = G?.streamer;
    if (!grid || !P || !S?.lnU || gen) return;
    const now = performance.now(), cc = S.committedCount || 0;
    const far = !ctr || Math.max(Math.abs(P.x - ctr[0]), Math.abs(P.z - ctr[1])) > SPAN * 0.25;
    if (!far && (cc === cmt || now - last < 3000)) return;
    last = now; cmt = cc;
    gen = build(Math.round(P.x / 64) * 64, Math.round(P.z / 64) * 64, S);
    if (!raf) raf = requestAnimationFrame(pump);
  }, 1000);
  function pump() {
    raf = 0; if (dead || !gen) return;
    const t0 = performance.now(); let r;
    do r = gen.next(); while (!r.done && performance.now() - t0 < 3);
    if (r.done) gen = null; else raf = requestAnimationFrame(pump);
  }
  // 청크 도로 선분 하나에 맞는 지도 도로 차로 수: 중점에서 w/2 + 8 m 안, 방향이 거의 같은(|cos| > .9) 가장 가까운 선분
  const match = (ax, az, bx, bz, w) => {
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1;
    let best = 0, bd = w / 2 + 8;
    const gx = Math.floor(mx / GC), gz = Math.floor(mz / GC);
    for (let oz = -1; oz <= 1; oz++) for (let ox = -1; ox <= 1; ox++) for (const q of grid.get((gx + ox) * 65536 + gz + oz) || NO) {
      const S = SEG, s0 = S[q], s1 = S[q + 1], ex = S[q + 2] - s0, ez = S[q + 3] - s1, el = Math.hypot(ex, ez) || 1;
      if (Math.abs((dx * ex + dz * ez) / (l * el)) < 0.9) continue;
      const t = Math.max(0, Math.min(1, ((mx - s0) * ex + (mz - s1) * ez) / (el * el))), d = Math.hypot(s0 + ex * t - mx, s1 + ez * t - mz);
      if (d < bd) { bd = d; best = S[q + 4]; }
    }
    return best;
  };
  function* build(cx, cz, S) {
    const nb = new Uint8Array(N * N), ox = cx - SPAN / 2, oz = cz - SPAN / 2;
    let n = 0, m = 0;
    for (const s of S.roadWaysAround(cx, cz, SPAN / 2)) {
      if (dead) return;
      if (s.c > 4 || s.w < 5) continue;
      const P = s.pts, hw = s.w / 2;
      for (let i = 0; i + 1 < P.length; i++) {
        const [ax, az] = P[i], [bx, bz] = P[i + 1];
        if (Math.max(ax, bx) < ox || Math.min(ax, bx) > ox + SPAN || Math.max(az, bz) < oz || Math.min(az, bz) > oz + SPAN) continue;
        n++;
        const v = match(ax, az, bx, bz, s.w); if (!v) continue;
        m++;
        const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
        const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - hw - ox) / CELL)), i1 = Math.min(N - 1, Math.floor((Math.max(ax, bx) + hw - ox) / CELL));
        const j0 = Math.max(0, Math.floor((Math.min(az, bz) - hw - oz) / CELL)), j1 = Math.min(N - 1, Math.floor((Math.max(az, bz) + hw - oz) / CELL));
        for (let jz = j0; jz <= j1; jz++) for (let ix = i0; ix <= i1; ix++) {
          const x = ox + (ix + 0.5) * CELL, z = oz + (jz + 0.5) * CELL, t = ((x - ax) * dx + (z - az) * dz) / L2;
          if (t < -0.02 || t > 1.02) continue;
          const ex = ax + dx * t - x, ez = az + dz * t - z;
          if (ex * ex + ez * ez <= (hw + 1) * (hw + 1)) { const k = jz * N + ix; if (nb[k] < v) nb[k] = v; }
        }
      }
      yield;
    }
    const [uT, uO] = S.lnU;
    if (!tex) { buf = nb; tex = new THREE.DataTexture(buf, N, N, THREE.RedFormat); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; }
    else buf.set(nb);
    tex.needsUpdate = true; uT.value = tex; uO.value.set([ox, oz, SPAN, 1]);
    ctr = [cx, cz]; api.stats = { segs: n, matched: m, at: [cx, cz] };
  }
  const api = {
    stats: null,
    update() {},
    dispose() { dead = 1; clearInterval(tick); cancelAnimationFrame(raf); const S = globalThis.__game?.streamer; if (S?.lnU) { S.lnU[0].value = null; S.lnU[1].value[3] = 0; } tex?.dispose(); },
  };
  globalThis.__game && (globalThis.__game.lanePaint = api);
  return api;
}
