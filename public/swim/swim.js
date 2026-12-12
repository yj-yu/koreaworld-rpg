// 수영: 한강, 호수, 바다, 넓은 강에서는 걷지 않고 헤엄친다. walking.js가 매 프레임 st.swim(dt, 앞뒤, 좌우, 달리기)을 부르고,
// 이 함수가 true를 돌려주면 그 프레임의 걷기 처리를 건너뛴다. 아바타 자세는 public/avatar/avatar-motion.js가 st.swimP를 읽어 만든다.
//
// 물 판정 (8 Hz로 다시 잰다)
//   1) 한강 본류: hanriver.js 스파인(중심선과 폭) 안이면 수면 3.55 m. 바닥 데이터가 수면보다 0.35 m 낮게 깔려 있어(그리기용)
//      깊이로는 못 가르므로 강둑(지형이 수면 위)만 빼고 깊은 물로 본다.
//      'water' 이름의 물 메시(호수, 소하천 수면: streamer)는 위아래로 광선을 쏴 수면 높이를 얻는다.
//      호수는 바닥이 수면 - 0.95 m 이상, 소하천 수면은 지형 + 0.25 m라서 깊이 0.6 m 이상만 헤엄친다(청계천, 탄천 같은 얕은 내는 걷는다).
//   2) 메시가 없으면 지형 물(cover 3: 바다, 지방의 강)의 지형 높이가 곧 수면이다.
//   물가 판정: 반지름 5 m 8방향 중 6곳 이상이 물이어야 헤엄친다(물가 1~5 m는 걸어 들어가고 걸어 나온다).
//
// 사실 기준 (모두 추정치, 실측 아님)
//   평영 1.0 m/s, 자유형 1.7 m/s(일반 성인 생활체육 수준), 평영 한 번 1.4초, 자유형 한 주기 1.6초(분당 약 38회).
//   한강 유속 0.3 m/s 하류(서쪽) 쪽: 평수기 서울 구간 평균 유속을 낮게 잡은 단순화. 홍수기에는 몇 배 빠르다.
//   물가에서 올라올 수 있는 높이 1.7 m(계단, 사다리, 낮은 석축). 그보다 높은 벽 앞에서는 막힌다.
const { min: Mn, max: Mx, abs: Ma, hypot: Mh, sin: Ms, cos: Mc, atan2: Mat, PI } = Math;
const SPD = [0, 1.0, 1.7], RATE = [.45, 1 / 1.4, 1 / 1.6], HAN_FLOW = .3, CLIMB = 1.7;
// 발 기준 몸이 물에 잠기는 깊이: 입영(목까지), 평영(어깨가 수면), 자유형(등이 수면). avatar-motion의 몸 기울기와 짝
export const SINK = [1.42, .55, .2];

export function createSwim({ G, toast, THREE }) {
  const st = G.st, P = st.pos, ray = new THREE.Raycaster(), _o = new THREE.Vector3(), _d = new THREE.Vector3(0, -1, 0);
  ray.far = 400;
  let meshes = [], person = null, lastS = 0, meshT = 0, qT = 0, qx = 1e9, qz = 1e9, q = null, on = false, vy = 0, spd = 0, ph = 0, k = 0, climb = null, told = false;
  const coverAt = (x, z) => G.coverAt?.(x, z), hAt = (x, z) => G.heightAt(x, z);

  function refreshMeshes() {
    const out = [];
    let pl = null;
    G.scene.traverse(o => { if (o.name === 'player') pl = o; else if (o.isMesh && o.visible && o.name === 'water' && o.geometry.attributes.position?.array?.length) out.push(o); });
    meshes = out; person = pl;
  }
  // 한강 본류: 리본 메시는 업로드 뒤 CPU 사본을 버리므로 광선 대신 스파인(중심선, 폭)으로 잰다. 돌려주는 값 [거리/반폭, 하류 방향 x, z]
  const segs = () => G.hanRiver?.spine || [];
  function hanAt(x, z) {
    const S = segs(); let best = null;
    for (let i = 0; i + 1 < S.length; i++) {
      const [ax, az, aw] = S[i], [bx, bz, bw] = S[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      if (Mx(ax, bx) + 700 < x || Mn(ax, bx) - 700 > x || Mx(az, bz) + 700 < z || Mn(az, bz) - 700 > z) continue;
      const t = Mn(1, Mx(0, ((x - ax) * dx + (z - az) * dz) / L2)), d = Mh(x - ax - dx * t, z - az - dz * t), r = d / ((aw + (bw - aw) * t) * .5);
      if (!best || r < best[0]) { const L = Math.sqrt(L2), s = dx > 0 ? -1 : 1; best = [r, s * dx / L, s * dz / L]; }
    }
    return best;
  }
  // 한 점의 물: { S 수면, deep 헤엄칠 깊이, f 흐름 [x, z] } 또는 null
  function waterAt(x, z) {
    const g = hAt(x, z), h = hanAt(x, z);
    // 한강: 강둑(지형이 수면 위로 올라온 곳)만 빼고 깊은 물
    if (h && h[0] < 1) { const S = G.hanRiver.waterY ?? 3.55; return { S, deep: g < S - .1, f: [h[1] * HAN_FLOW, h[2] * HAN_FLOW] }; }
    let S = -Infinity, hit = null;
    if (meshes.length) {
      // 물 메시는 한쪽 면만 있어 감김 방향에 따라 위에서 쏜 광선이 뒷면이면 안 맞는다: 아래에서도 쏜다
      for (const dy of [-1, 1]) {
        ray.set(_o.set(x, -300 * dy, z), _d.set(0, dy, 0));
        for (const k of ray.intersectObjects(meshes, false)) if (k.point.y > S) { S = k.point.y; hit = k; }
        if (hit) break;
      }
    }
    // 호수,소하천 수면: 실제 깊이로 가른다
    if (hit) return { S, deep: S - g >= .6, f: null };
    if (coverAt(x, z) === 3) return { S: g, deep: true, f: null };
    return null;
  }
  const isW = (x, z) => { const w = waterAt(x, z); return !!(w && w.deep); };
  function open(x, z) {
    let n = 0;
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; if (isW(x + Mc(a) * 5, z + Ms(a) * 5)) n++; if (i - n > 2) return false; }
    return n >= 6;
  }
  function query(x, z, now) {
    if (now - meshT > 1) { meshT = now; refreshMeshes(); }
    if (q !== undefined && now - qT < .125 && Mh(x - qx, z - qz) < 1) return q;
    qT = now; qx = x; qz = z;
    const w = waterAt(x, z);
    q = w && w.deep && open(x, z) ? { S: w.S, f: w.f } : null;
    return q;
  }
  const stop = () => { on = false; climb = null; st.swimP = null; st.camFloor = undefined; };

  st.swim = (dt, fwd, side, run) => {
    if (st.mode !== 'walk' || G.traffic?.riding) { if (on) stop(); return false; }
    const now = performance.now() / 1e3;
    // 물가로 올라오는 중: 0.45초 동안 몸을 들어 올린다
    if (climb) {
      climb.t += dt; const u = Mn(1, climb.t / .45), e = u * u * (3 - 2 * u);
      P.x = climb.x0 + (climb.x1 - climb.x0) * e; P.z = climb.z0 + (climb.z1 - climb.z0) * e; P.y = climb.y0 + (climb.y1 - climb.y0) * e;
      if (person) { person.position.copy(P); person.rotation.set(0, st.yaw, 0); }
      st.swimP = { on: u < .6, k: 0, ph }; G.velVec?.set(0, 0, 0);
      if (u >= 1) { stop(); st.onGround = true; st.vy = 0; }
      return true;
    }
    const w = query(P.x, P.z, now);
    if (!on) {
      // 물 위 다리나 둑 위, 혹은 떨어지는 중이면 걷기(중력)에 맡기고, 수면 가까이 오면 헤엄치기 시작
      if (!w || P.y > w.S + .35) return false;
      on = true; vy = Mx(-12, Mn(0, st.vy || 0)); spd = Mn(1.2, Mh(G.velVec?.x || 0, G.velVec?.z || 0) * .3); ph = 0;
      if (!told) { told = true; toast?.('수영: 이동하면 평영, 달리기는 자유형. 물가로 가면 올라옵니다'); }
    }
    // 물이 끝났다(물살에 밀려 얕은 곳, 섬): 그 자리에서 일어선다
    if (!w) { const gy = G.surfaceAt(P.x, P.z, lastS + CLIMB, CLIMB); climb = { t: 0, x0: P.x, z0: P.z, y0: P.y, x1: P.x, z1: P.z, y1: Mx(P.y, gy) }; return true; }
    lastS = w.S;
    // 입력: 몸이 향한 쪽으로 나아간다(물에서는 옆걸음이 없다). 도는 속도도 땅보다 느리다
    const mv = !!(fwd || side);
    if (mv) { const a = st.camYaw + PI - Mat(side, fwd), d = a - st.yaw; st.yaw += Mat(Ms(d), Mc(d)) * Mn(1, dt * 3); }
    k = mv ? (run ? 2 : 1) : 0;
    ph = (ph + dt * RATE[k] * (k ? Mx(.6, spd / SPD[k]) : 1)) % 1;
    // 평영은 발차기 직후에 빨라지고 미끄러지다 느려진다(한 번의 젓기 안에서 속도가 출렁임)
    const surge = k === 1 ? .55 + .9 * Ms(PI * Mn(1, Mx(0, (ph - .62) / .38))) : 1;
    const tgt = SPD[k] * surge;
    spd += (tgt - spd) * Mn(1, dt * (tgt > spd ? 2.2 : .9));
    const fx = Ms(st.yaw), fz = Mc(st.yaw), fl = w.f || [0, 0];
    const vx = fx * spd + fl[0], vz = fz * spd + fl[1], nx = P.x + vx * dt, nz = P.z + vz * dt;
    const w2 = query(nx, nz, now);
    if (w2) { P.x = nx; P.z = nz; }
    else {
      // 물가: 올라설 수 있는 높이면 올라오고, 높은 벽이면 막힌다
      const gy = G.surfaceAt(nx + fx * .6, nz + fz * .6, w.S + CLIMB, CLIMB);
      if (mv && gy <= w.S + CLIMB) { climb = { t: 0, x0: P.x, z0: P.z, y0: P.y, x1: nx + fx * .6, z1: nz + fz * .6, y1: gy }; return true; }
      if (!mv) { P.x = nx; P.z = nz; } else spd *= .5;
    }
    G.streamer?.collider?.push?.(P, .35, P.y + .5);
    // 높이: 수면 - 잠김 깊이에 스프링으로 붙는다. 다리에서 뛰어내리면 물속으로 들어갔다가 떠오른다
    const sink = SINK[k], bob = Ms(now * 2.1) * .03 + (k === 1 ? Ms(ph * PI * 2) * .05 : 0);
    vy += ((w.S - sink + bob - P.y) * 14 - vy * 5) * dt; P.y += vy * dt;
    st.vy = 0; st.onGround = true; G.velVec?.set(vx, 0, vz);
    st.camFloor = w.S + .3;
    st.swimP = { on: true, k, ph, S: w.S };
    if (person) { person.position.copy(P); person.rotation.set(0, st.yaw, 0); }
    return true;
  };
  const api = { get on() { return on; }, waterAt, query: (x, z) => (qT = -1, query(x, z, performance.now() / 1e3)), stop };
  G.swim = api;
  return api;
}
