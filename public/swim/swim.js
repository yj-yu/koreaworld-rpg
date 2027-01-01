import { bankGuide } from './shore.js';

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
// 해수욕장 안전요원(해수욕장의 이용 및 관리에 관한 법률, 개장 기간과 이용 시간은 시군 고시): 대개 7월 1일~8월 31일, 9~18시(어림, 해운대는 6월부터).
//   그 밖의 때 바다에 들어가면 한 번 알림. 실황 파고 3 m 넘으면(풍랑주의보 기준) 입수 통제 알림. 바다만(classifyWaterBody가 river가 아닌 곳)
export const BEACH_SEASON = { m: [7, 8], h: [9, 18] };
export function beachGuard(month, h) { return month >= BEACH_SEASON.m[0] && month <= BEACH_SEASON.m[1] && h >= BEACH_SEASON.h[0] && h < BEACH_SEASON.h[1]; }

// 한국 해역,하천 분류 (모형 추정용): 제주, 남해, 동해, 서해, 내륙 하천
export function classifyWaterBody({ lat = 37.56, lon = 126.98, isHanRiver = false, kind = '' } = {}) {
  if (kind) return kind;
  if (isHanRiver) return 'river';
  const la = Number.isFinite(lat) ? lat : 37.56, lo = Number.isFinite(lon) ? lon : 126.98;
  if (la < 34.0) return 'jeju';
  if (la < 35.6 && lo >= 127.4) return 'south_sea';
  if (lo >= 128.6 && la >= 35.6) return 'east_sea';
  if (lo < 126.85 && la >= 34.3) return 'west_sea';
  return 'river';
}

// 월별 수온(섭씨) 추정 곡선 (실측 아님, 국립수산과학원 연안 정지관측 및 한강 수온 경향 근사)
const TEMP_RANGE = {
  jeju: [14.5, 27.0],
  south_sea: [11.5, 25.8],
  east_sea: [7.5, 23.2],
  west_sea: [4.8, 25.8],
  river: [2.5, 25.0],
};

// 강, 호수는 그 자리 평년 기온을 쓸 수 있으면 그쪽(airMean: 보름 전 평년 하루 평균, 민물 수온은 기온을 2주쯤 늦게 따라감):
//   수온 = 0.9 x airMean + 2, 1도 아래로 안 내려감, 얼음(iced) 밑은 0.5도. 서울 8월 약 25, 1월 약 1~2, 춘천은 더 찬 쪽(추정)
export const RIVER_K = .9, RIVER_B = 2, RIVER_LAG_D = 15;
// 바다는 실황 바다 수온(sst, Open-Meteo Marine, 플레이어 자리 격자)이 있으면 그 값(estimated: false)
export function estimateWaterTempC({ lat = 37.56, lon = 126.98, month = 7, isHanRiver = false, kind = '', airMean = NaN, iced = false, sst = NaN } = {}) {
  const body = classifyWaterBody({ lat, lon, isHanRiver, kind });
  if (body !== 'river' && Number.isFinite(sst)) return { body, month, tempC: Math.round(sst * 10) / 10, estimated: false };
  if (body === 'river' && iced) return { body, month, tempC: .5, estimated: true };
  if (body === 'river' && Number.isFinite(airMean)) return { body, month, tempC: Math.round(Mx(1, RIVER_K * airMean + RIVER_B) * 10) / 10, estimated: true };
  const [loT, hiT] = TEMP_RANGE[body] || TEMP_RANGE.river;
  const m = Number.isFinite(month) ? (((Math.floor(month) - 1) % 12) + 12) % 12 + 1 : 7;
  // 한국 연안,하천 최저 수온은 2월, 최고 수온은 8월 부근
  const wave = 0.5 - 0.5 * Mc(((m - 2) / 12) * PI * 2);
  const tempC = Math.round((loT + (hiT - loT) * wave) * 10) / 10;
  return { body, month: m, tempC, estimated: true };
}

export function swimTempFactor(tempC) {
  if (!Number.isFinite(tempC)) return 1;
  if (tempC < 8) return 0.72;
  if (tempC < 14) return 0.85;
  if (tempC < 19) return 0.94;
  return 1;
}

export function swimTempAdvisory(tempC) {
  if (!Number.isFinite(tempC)) return null;
  if (tempC < 10) return { level: 'cold', ko: '겨울 수온이 매우 낮아 오래 헤엄치기 어렵습니다 (추정)', en: 'Water is very cold for long swimming (estimated)' };
  if (tempC < 17) return { level: 'cool', ko: '수온이 서늘한 편입니다 (추정)', en: 'Water is cool (estimated)' };
  return { level: 'mild', ko: '수영하기 무난한 수온입니다 (추정)', en: 'Water temperature is mild for swimming (estimated)' };
}

export function createSwim({ G, toast, THREE }) {
  const st = G.st, P = st.pos, ray = new THREE.Raycaster(), _o = new THREE.Vector3(), _d = new THREE.Vector3(0, -1, 0);
  ray.far = 400;
  let meshes = [], person = null, lastS = 0, meshT = 0, qT = 0, qx = 1e9, qz = 1e9, q = null, on = false, vy = 0, spd = 0, ph = 0, k = 0, climb = null, told = false, seaTold = false, coldTold = false, disposed = false;
  const coverAt = (x, z) => G.coverAt?.(x, z), hAt = (x, z) => G.heightAt?.(x, z) ?? 0;
  const surfaceAt = (x, z, top, lim) => (typeof G.surfaceAt === 'function' ? G.surfaceAt(x, z, top, lim) : hAt(x, z));

  function refreshMeshes() {
    const out = [];
    let pl = null;
    // Whether a water has vertices is asked without reading them: a still shape gives its numbers to the card a few seconds after
    // its upload (public/lib/geometry-rest.js), and reading `array` here had the card hand back every water in sight, once a second.
    // Only the water under the swimmer is read, by the ray below.
    const filled = a => !!a && (globalThis.__koopRest ? globalThis.__koopRest.hasData(a) : a.array?.length > 0);
    G.scene?.traverse?.(o => { if (o.name === 'player') pl = o; else if (o.isMesh && o.visible && o.name === 'water' && filled(o.geometry?.attributes?.position)) out.push(o); });
    meshes = out; person = pl;
  }
  // 한강 본류: 리본 메시는 업로드 뒤 CPU 사본을 버리므로 광선 대신 스파인(중심선, 폭)으로 잰다. 돌려주는 값 [거리/반폭, 하류 방향 x, z]
  const SHORE = 80; // 강물 면은 물가에서 이만큼 더 이어진다 (src/hanriver.js shoreReach)
  const segs = () => G.hanRiver?.spine || [];
  function hanAt(x, z) {
    const S = segs(); let best = null;
    for (let i = 0; i + 1 < S.length; i++) {
      const [ax, az, aw] = S[i], [bx, bz, bw] = S[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const reach = Mx(aw, bw) * .5 + SHORE;
      if (Mx(ax, bx) + reach < x || Mn(ax, bx) - reach > x || Mx(az, bz) + reach < z || Mn(az, bz) - reach > z) continue;
      const t = Mn(1, Mx(0, ((x - ax) * dx + (z - az) * dz) / L2)), d = Mh(x - ax - dx * t, z - az - dz * t), half = (aw + (bw - aw) * t) * .5, r = d / half;
      if (!best || r < best[0]) { const L = Math.sqrt(L2), s = dx > 0 ? -1 : 1; best = [r, s * dx / L, s * dz / L, d - half]; }
    }
    return best;
  }
  // 한 점의 물: { S 수면, deep 헤엄칠 깊이, f 흐름 [x, z], han 한강 여부 } 또는 null
  function waterAt(x, z) {
    const g = hAt(x, z), h = hanAt(x, z);
    // 한강: 강둑(지형이 수면 위로 올라온 곳)만 빼고 깊은 물
    if (h && (h[0] < 1 || h[3] < SHORE && coverAt(x, z) === 3)) { const S = G.hanRiver.waterY ?? 3.55; return { S, deep: g < S - .1, f: [h[1] * HAN_FLOW, h[2] * HAN_FLOW], han: true }; }
    // Keep the existing current where the main channel already reaches.
    // The old 10 m cover still marks parts of the dry bank as water.
    // Stop here so it cannot start a swim above the sheltered channel.
    if (G.hanRiver?.inletAt?.(x, z)) {
      const S = G.hanRiver.waterY ?? 3.55;
      return g < S ? { S, deep: g < S - .1, f: null, han: true } : null;
    }
    let S = -Infinity, hit = null;
    if (meshes.length) {
      // 물 메시는 한쪽 면만 있어 감김 방향에 따라 위에서 쏜 광선이 뒷면이면 안 맞는다: 아래에서도 쏜다
      for (const dy of [-1, 1]) {
        ray.set(_o.set(x, -300 * dy, z), _d.set(0, dy, 0));
        for (const k0 of ray.intersectObjects(meshes, false)) if (k0.point.y > S) { S = k0.point.y; hit = k0; }
        if (hit) break;
      }
    }
    // 호수,소하천 수면: 실제 깊이로 가른다. 서울 호수는 바닥을 그릴 때만 파고 heightAt은 수면 높이에 남아 있어(streamer.js extractSeoulLakes)
    // 그린 바닥의 깊이(uv = [깊이, 1], 소하천은 [0, 0])도 본다. lake: 땅 높이를 바닥으로 쓸 수 없는 물
    if (hit) { const lake = hit.uv?.y > .5 && hit.uv.x >= .6; return { S, deep: lake || S - g >= .6, f: null, han: false, lake }; }
    // the Cheonggyecheon is 40 cm deep at most: people wade there
    // on a flat at low water one walks (public/nature/flat-walk.js), and on ice that carries (public/nature/lake-ice.js)
    if (coverAt(x, z) === 3 && !G.shoal?.(x, z) && !(G.iceAt?.(x, z) >= 10) && (G.wadeAt?.(x, z, true) ?? null) === null) return { S: g, deep: true, f: null, han: false };
    return null;
  }
  // 물가의 벽인가. 물 칸은 벽이 아니다: 땅 높이가 남은 호수, 지형 타일 사이에서 강 수면이 어긋난 곳(korea-stream.js carveStreams)도 헤엄쳐 지난다
  const high = (x, z, S) => hAt(x, z) > S + CLIMB && !waterAt(x, z)?.deep;
  // 호수 위 길, 다리, 정자 바닥에 서 있으면 물에 든 것이 아니다. 그 밖에는 수면보다 높게 남은 땅에서도 물에 든다
  const dry = w => (w.lake ? P.y > Mx(w.S, hAt(P.x, P.z)) + .35 || surfaceAt(P.x, P.z, P.y + .5, 1.2) > hAt(P.x, P.z) + .03 : P.y > w.S + .35);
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
    q = w && w.deep && open(x, z) ? { S: w.S, f: w.f, han: !!w.han, lake: w.lake } : null;
    return q;
  }
  const tempAt = (x, z, han) => {
    const O = G.origin || G.manifest?.origin;
    const lat = O ? O.lat - z / O.kz : 37.5665, lon = O ? O.lon + x / O.kx : 126.978;
    const month = G.season?.month || (new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1);
    const W = G.weather ?? globalThis.__game?.weather, nd = W?.normalDays?.(Date.now() - RIVER_LAG_D * 864e5, 1, lat, lon)?.[0];
    return estimateWaterTempC({ lat, lon, month, isHanRiver: han, airMean: nd ? (nd.lo + nd.hi) / 2 + (W.anomAvg?.(RIVER_LAG_D) || 0) : NaN, /* 평년 날씨면 그동안 치우침 평균도 */ iced: !han && W?.lakeIce >= .3, sst: W?.liveData?.live && typeof W.liveData.sst === 'number' ? W.liveData.sst : NaN });
  };
  let byWall = false;
  // The open-water test stops several metres before the water ends. Keep
  // swimming along a high quay until a low landing or open water is reached.
  function swimWater(x, z, now) {
    const wide = query(x, z, now);
    if (wide) { byWall = false; return wide; }
    const edge = waterAt(x, z);
    if (!edge?.deep) return null;
    if (byWall) return edge;
    const dx = Ms(st.yaw), dz = Mc(st.yaw);
    for (let d = 1; d <= 5; d++) {
      const a = x + dx * d, b = z + dz * d;
      if (high(a, b, edge.S)) { byWall = true; return edge; }
      if (!isW(a, b)) break;
    }
    return null;
  }
  let swum = 0;
  const bank = bankGuide(waterAt, surfaceAt, CLIMB, toast);
  const stop = () => { byWall = false; bank.cancel(); on = false; climb = null; st.swimP = null; st.camFloor = undefined; };
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    stop();
    meshes = []; person = null; q = null;
    if (st.swim === stepSwim) st.swim = null;
    if (G.swim === api) G.swim = null;
  };

  function stepSwim(dt, fwd, side, run) {
    if (disposed || st.mode !== 'walk' || G.traffic?.riding) { if (on) stop(); return false; }
    const dt0 = Mn(.1, Mx(0, Number.isFinite(dt) ? dt : 0));
    const now = performance.now() / 1e3;
    // 올라오는 사이에 순간이동했으면 그만둔다(옛 물가로 끌려가지 않게)
    if (climb && Mh(P.x - climb.x, P.z - climb.z) > 2) stop();
    // 물가로 올라오는 중: 0.45초 동안 몸을 들어 올린다
    if (climb) {
      climb.t += dt0; const u = Mn(1, climb.t / .45), e = u * u * (3 - 2 * u);
      P.x = climb.x0 + (climb.x1 - climb.x0) * e; P.z = climb.z0 + (climb.z1 - climb.z0) * e; climb.x = P.x; climb.z = P.z; P.y = climb.y0 + (climb.y1 - climb.y0) * e;
      if (person) { person.position.copy(P); person.rotation.set(0, st.yaw, 0); }
      st.swimP = { on: u < .6, k: 0, ph, climb: u }; G.velVec?.set(0, 0, 0);
      if (u >= 1) { stop(); st.onGround = true; st.vy = 0; }
      return true;
    }
    // 배의 갑판은 고물이 물에 가깝게 내려앉아도 바닥이다. 헤엄치다 배에 오른 뒤에도 갑판에서는 걷는다
    if (G.streamer?.collider?.solids?.under(P)) { if (on) stop(); return false; }
    let w = on ? swimWater(P.x, P.z, now) : query(P.x, P.z, now);
    // moved out of the water to a floor above it (travel to an island in a lake): walk there instead of sinking through it
    if (on && w && P.y > w.S + 1.5) { stop(); w = null; }
    if (!on) {
      // 물 위 다리나 둑 위, 혹은 떨어지는 중이면 걷기(중력)에 맡기고, 수면 가까이 오면 헤엄치기 시작
      if (!w || dry(w)) return false;
      swum = 0; on = true; vy = Mx(-12, Mn(0, st.vy || 0)); spd = Mn(1.2, Mh(G.velVec?.x || 0, G.velVec?.z || 0) * .3); ph = 0;
      if (!told) { told = true; toast?.('수영: 이동하면 평영, 달리기는 자유형. 물가로 가면 올라옵니다'); }
      if (!w.han && !seaTold) { const O = G.origin || G.manifest?.origin, la = O ? O.lat - P.z / O.kz : 37.5665, lo = O ? O.lon + P.x / O.kx : 126.978; /* 바다 안전 알림(세션에 한 번) */
        if (classifyWaterBody({ lat: la, lon: lo }) !== 'river') { const W = G.weather ?? globalThis.__game?.weather, k9 = new Date(Date.now() + 9 * 36e5), gh = globalThis.__game?.clockH?.(), hh = gh >= 0 ? gh : k9.getUTCHours() + k9.getUTCMinutes() / 60;
          if (W?.liveData?.live && W.liveData.waveM > 3 || W?.climOn && W.liveData?.windSpeedMs >= 14) { seaTold = true; /* 실황 파고 3 m(풍랑주의보) 또는 평년 날씨의 태풍 바람(강풍주의보 육상 14 m/s, 파고 값 없음) */ toast?.('파도가 높아 바다 입수가 통제되는 날이에요. 물가로 나오세요'); } else if (!(G.scene?.userData?.beach?.guarded() ?? /* 그 해수욕장의 실제 개장 기간과 시간(public/beaches), 없으면 어림 */ beachGuard(k9.getUTCMonth() + 1, hh))) { seaTold = true; toast?.('지금은 해수욕장 안전요원이 없는 때예요(보통 7~8월 9~18시). 조심하세요'); } } }
    }
    // 물이 끝났다(물살에 밀려 얕은 곳, 섬): 그 자리에서 일어선다
    if (!w) {
      const gy = surfaceAt(P.x, P.z, lastS + CLIMB, CLIMB);
      bank.cancel();
      climb = { t: 0, x: P.x, z: P.z, x0: P.x, z0: P.z, y0: P.y, x1: P.x, z1: P.z, y1: Mx(P.y, gy) };
      return true;
    }
    lastS = w.S;
    const wt = tempAt(P.x, P.z, w.han), tf = swimTempFactor(wt.tempC);
    // 30차 비평: 12월 한강(4.7도)에 들어가도 아무 말이 없었다 (swimTempAdvisory를 쓰는 곳이 없었음). 아주 찬 물이면 세션에 한 번 부드럽게
    if (!coldTold && swimTempAdvisory(wt.tempC)?.level === 'cold') { coldTold = true; toast?.(`🥶 수온 약 ${Math.round(wt.tempC)}도: 겨울 수온이 매우 낮아 오래 헤엄치기 어렵습니다 (추정)`); }
    // 입력: 몸이 향한 쪽으로 나아간다(물에서는 옆걸음이 없다). 도는 속도도 땅보다 느리다
    const mv = !!(fwd || side);
    if (mv) { const a = st.camYaw + PI - Mat(side, fwd), d = a - st.yaw; st.yaw += Mat(Ms(d), Mc(d)) * Mn(1, dt0 * 3); }
    k = mv ? (run ? 2 : 1) : 0;
    ph = (ph + dt0 * RATE[k] * (k ? Mx(.6, spd / (SPD[k] * tf)) : 1)) % 1;
    // 평영은 발차기 직후에 빨라지고 미끄러지다 느려진다(한 번의 젓기 안에서 속도가 출렁임)
    const surge = k === 1 ? .55 + .9 * Ms(PI * Mn(1, Mx(0, (ph - .62) / .38))) : 1;
    const tgt = SPD[k] * tf * surge;
    spd += (tgt - spd) * Mn(1, dt0 * (tgt > spd ? 2.2 : .9));
    const fx = Ms(st.yaw), fz = Mc(st.yaw), fl = w.f || [0, 0];
    const vx = fx * spd + fl[0], vz = fz * spd + fl[1], nx = P.x + vx * dt0, nz = P.z + vz * dt0;
    const x0 = P.x, z0 = P.z, w2 = swimWater(nx, nz, now);
    // query() can still describe the previous metre. Do not swim into steep terrain.
    const wall = high(nx, nz, w.S);
    if (w2 && !wall) { P.x = nx; P.z = nz; }
    else {
      // 물가: 올라설 수 있는 높이면 올라오고, 높은 벽이면 막힌다
      const gy = surfaceAt(nx + fx * .6, nz + fz * .6, w.S + CLIMB, CLIMB);
      if (mv && !wall && gy <= w.S + CLIMB) { bank.cancel(); climb = { t: 0, x: P.x, z: P.z, x0: P.x, z0: P.z, y0: P.y, x1: nx + fx * .6, z1: nz + fz * .6, y1: gy }; return true; }
      if (!mv && !wall) { P.x = nx; P.z = nz; }
      else {
        // Keep the tangential part of a turn instead of pinning the swimmer.
        if (mv && wall) {
          if (Math.abs(vz) > .01 && !high(P.x, nz, w.S) && isW(P.x, nz)) P.z = nz;
          else if (Math.abs(vx) > .01 && !high(nx, P.z, w.S) && isW(nx, P.z)) P.x = nx;
        }
        spd *= .5;
      }
    }
    bank.update(P, w.S, mv && (!w2 || wall), now, st.yaw);
    G.streamer?.collider?.push?.(P, .35, P.y + .5);
    // One pool length. Neither drifting nor swimming into a wall counts.
    if (mv) {
      swum += Mn(spd * dt0, Mh(P.x - x0, P.z - z0));
      if (swum >= 25) { swum -= 25; G.life?.act?.('fun'); }
    }
    // 높이: 수면 - 잠김 깊이에 스프링으로 붙는다. 다리에서 뛰어내리면 물속으로 들어갔다가 떠오른다
    const sink = SINK[k], bob = Ms(now * 2.1) * .03 + (k === 1 ? Ms(ph * PI * 2) * .05 : 0);
    vy += ((w.S - sink + bob - P.y) * 14 - vy * 5) * dt0; P.y += vy * dt0;
    st.vy = 0; st.onGround = true; G.velVec?.set(vx, 0, vz);
    st.camFloor = w.S + .3;
    st.swimP = { on: true, k, ph, S: w.S, tempC: wt.tempC, body: wt.body };
    if (person) { person.position.copy(P); person.rotation.set(0, st.yaw, 0); }
    return true;
  }
  st.swim = stepSwim;
  const api = { get on() { return on; }, get disposed() { return disposed; }, waterAt, query: (x, z) => (qT = -1, query(x, z, performance.now() / 1e3)), stop, dispose };
  G.swim = api;
  return api;
}
