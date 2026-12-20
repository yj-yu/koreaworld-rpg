// 광역시 거리 소리 (DOM 없음, node 테스트 가능): 녹음 없이 수로 만든 짧은 고리(LOOP_S 초) 네 겹
//   street 먼 차 소리(낮은 소음), market 시장 웅성임(말소리 대역 소음을 음절 빠르기로 켰다 껐다), gulls 갈매기 비슷한 울음(항구,해변 가까이),
//   bus 버스 바람 빠지는 소리(정류장 대신 철도역 가까이 더 자주). 모두 일반적인 거리 소리를 흉내 낸 합성음, 실제 도시 녹음이나 특정 장소 소리 아님
// 어디서 무엇이 들리나: 시장(food-data m), 철도역(city-data r, s), 항구,해변(이름에 항,부두,포구,해수욕장,어시장)은 기존 자료의 좌표만 씀.
// 도시별 차이(빠르기,높낮이,겹 세기)는 게임 추정(분위기용)
export const SND_CITIES = ['부산', '대구', '인천', '광주', '대전', '울산'];
// pitch: 웅성임 대역 배율, rate: 음절 빠르기(Hz), street/bus: 기본 세기, gull: 항구 근처 최대 세기 (게임 추정)
export const SND_PROFILE = {
  부산: { pitch: 1.06, rate: 4.6, street: .5, bus: .5, gull: 1 },
  대구: { pitch: .96, rate: 4.2, street: .55, bus: .55, gull: 0 },
  인천: { pitch: 1, rate: 4.4, street: .5, bus: .5, gull: .9 },
  광주: { pitch: .98, rate: 3.8, street: .45, bus: .45, gull: 0 },
  대전: { pitch: 1.02, rate: 4, street: .45, bus: .5, gull: 0 },
  // 울산은 자료에 항구,해변 자리가 없어 갈매기 없음(자리를 짐작해 넣지 않음)
  울산: { pitch: .94, rate: 4.1, street: .5, bus: .45, gull: 0 },
};
export const LOOP_S = 8, SND_SR = 22050, FADE_S = .4, MAX_VOL = .05;
export const MARKET_R = 450, PORT_R = 1600, STATION_R = 600;
export const LAYERS = ['street', 'market', 'gulls', 'bus'];
// 공항은 빼고(인천국제공항)
export const PORT_RE = /(?<!공)항(?![가-힣])|부두|포구|해수욕장|어시장/;

// 도시마다 같은 고리(새로 고쳐도 같은 소리): 도시 이름에서 씨앗
export const seedOf = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h >>> 0; };
export const rng = seed => { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// 자료에서 도시별 소리 자리: { 부산: { markets: [[x, z, 이름]], stations: [...], ports: [...] } }
export function buildSoundMap(cityData, foodData, toXZ) {
  const M = {};
  for (const id of SND_CITIES) M[id] = { markets: [], stations: [], ports: [] };
  for (const c of cityData?.cities || []) {
    const m = M[c.id]; if (!m) continue;
    for (const [name, kind, la, lo] of c.spots || []) {
      const [x, z] = toXZ(la, lo);
      if (kind === 'r' || kind === 's') m.stations.push([x, z, name]);
      if (PORT_RE.test(name)) m.ports.push([x, z, name]);
    }
  }
  for (const c of foodData?.cities || []) {
    const m = M[c.id]; if (!m) continue;
    for (const [name, kind, la, lo] of c.spots || []) {
      const [x, z] = toXZ(la, lo);
      if (kind === 'm') m.markets.push([x, z, name]);
      if (PORT_RE.test(name)) m.ports.push([x, z, name]);
    }
  }
  return M;
}

const near = (pts, x, z, r) => { let best = 0; for (const p of pts) { const d = Math.hypot(x - p[0], z - p[1]); if (d < r) best = Math.max(best, 1 - d / r); } return best; };
// 지금 들릴 겹 세기(0..1). city: cityAt(x, z)?.id. mode: walk, run, drive, fly. tod: noon, sunset, night, morning. wx: clear, rain, snow ...
export function mixAt(map, city, x, z, { mode = 'walk', tod = 'noon', wx = 'clear', alt = 0 } = {}) {
  const P = SND_PROFILE[city], m = map?.[city];
  const out = { city: P && m ? city : null, level: 0, gains: { street: 0, market: 0, gulls: 0, bus: 0 } };
  if (!out.city) return out;
  const g = out.gains, night = tod === 'night', wet = wx === 'rain' || wx === 'snow';
  const mk = near(m.markets, x, z, MARKET_R), st = near(m.stations, x, z, STATION_R), pt = near(m.ports, x, z, PORT_R);
  g.street = P.street * (night ? .5 : 1);
  // 시장은 밤에 거의 닫음(야시장은 nightbites 따로), 비,눈에는 줄어듦
  g.market = mk * (night ? .2 : 1) * (wet ? .6 : 1);
  g.gulls = P.gull * pt * (night ? .1 : 1) * (wet ? .3 : 1);
  g.bus = P.bus * (.45 + .55 * st) * (night ? .4 : 1);
  // 운전 중에는 차 안이라 작게, 높이 날면 거리 소리 없음(40 m 위에서 다 사라짐)
  out.level = mode === 'drive' ? .35 : mode === 'fly' ? Math.max(0, 1 - Math.max(0, alt) / 40) : 1;
  return out;
}

// RBJ 2차 필터 (대역 통과, 높은 통과, 낮은 통과) 한 줄
export function biquad(type, f, q, sr) {
  const w = 2 * Math.PI * f / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * q);
  let b0, b1, b2;
  if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; } else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; } else { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; }
  const a0 = 1 + al, a1 = -2 * cs, a2 = 1 - al, B0 = b0 / a0, B1 = b1 / a0, B2 = b2 / a0, A1 = a1 / a0, A2 = a2 / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return x => { const y = B0 * x + B1 * x1 + B2 * x2 - A1 * y1 - A2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}

// 겹 하나의 고리 표본(Float32Array, 길이 LOOP_S * sr, 최대 진폭 .9 아래로 맞춤). 끝을 앞과 FADE_S 초 겹쳐 이음매 없이 돎
export function renderLayer(kind, city, sr = SND_SR) {
  const P = SND_PROFILE[city] || SND_PROFILE['대전'], N = Math.round(LOOP_S * sr), F = Math.round(FADE_S * sr), L = N + F;
  const r = rng(seedOf(city + ':' + kind)), raw = new Float32Array(L), nz = () => r() * 2 - 1;
  if (kind === 'street') {
    // 먼 차 소리: 갈색 소음을 낮게 거르고 천천히 오르내림
    const lp = biquad('lp', 380, .7, sr); let b = 0;
    for (let i = 0; i < L; i++) { b = (b + .02 * nz()) * .995; raw[i] = lp(b) * (.75 + .25 * Math.sin(2 * Math.PI * i / L * 3 + 1)); }
  } else if (kind === 'market') {
    // 웅성임: 말소리 대역 셋(낮은 소리, 모음, 자음 쪽)에 사람마다 다른 빠르기로 음절 모양을 씌워 여럿을 합침
    const bands = [[320, 2.5], [900, 3], [2400, 4]].map(([f, q]) => biquad('bp', f * P.pitch, q, sr));
    const voices = Array.from({ length: 7 }, (_, i) => ({
      rate: P.rate * (.7 + .6 * r()), ph: r(), lv: .5 + .5 * r(), band: i % 3,
    }));
    // 음절과 쉼은 5 ms마다 계산한다. 대역마다 따로 보간해 모두 동시에 끊기지 않게 한다.
    const block = Math.max(1, Math.round(sr / 200)), level = [0, 0, 0];
    let lo = 0, mid = 0, hi = 0;
    for (let start = 0; start < L; start += block) {
      const end = Math.min(start + block, L), t = end / sr, n = end - start;
      level.fill(0);
      for (const v of voices) {
        const p = (t * v.rate + v.ph) % 1;
        if (p >= .6) continue;
        const phrase = Math.sin(2 * Math.PI * (t / (1.7 + v.lv) + v.ph));
        level[v.band] += v.lv * Math.sin(Math.PI * p / .6) ** 2 * Math.min(1, Math.max(0, (phrase + .4) * 5));
      }
      const dl = (level[0] - lo) / n, dm = (level[1] - mid) / n, dh = (level[2] - hi) / n;
      for (let i = start; i < end; i++) {
        lo += dl; mid += dm; hi += dh;
        const noise = nz();
        raw[i] = bands[0](noise) * lo + bands[1](noise) * .8 * mid + bands[2](noise) * .35 * hi;
      }
    }
  } else if (kind === 'gulls') {
    // 갈매기 비슷한 울음: 높은음에서 미끄러져 내려오는 짧은 소리 두세 번씩, 고리마다 두 무리
    const calls = [];
    for (let g = 0; g < 2; g++) { const t0 = .5 + g * LOOP_S / 2 + r() * 1.5, n = 2 + ((r() * 2) | 0), f0 = 1500 + 500 * r(); for (let k = 0; k < n; k++) calls.push({ t: t0 + k * (.32 + .1 * r()), d: .24 + .1 * r(), f0: f0 * (1 + .05 * k), f1: f0 * .62 }); }
    for (const c of calls) {
      let ph = 0; const i0 = Math.round(c.t * sr), n = Math.round(c.d * sr);
      for (let j = 0; j < n && i0 + j < L; j++) {
        const u = j / n, f = c.f0 + (c.f1 - c.f0) * u ** .6, env = Math.min(1, u * 12) * (1 - u) ** 1.5;
        ph += 2 * Math.PI * f / sr; raw[i0 + j] += env * (Math.sin(ph) + .35 * Math.sin(2 * ph) + .12 * nz());
      }
    }
  } else if (kind === 'bus') {
    // 버스 바람 빠지는 소리: 높게 거른 소음이 확 나왔다 줄어듦, 고리에 한 번, 엔진 낮은 웅웅 조금
    const hp = biquad('hp', 2500, .8, sr), lp = biquad('lp', 120, .8, sr), t0 = 1 + r() * (LOOP_S - 3), d = 1.1 + .4 * r();
    for (let i = 0; i < L; i++) {
      const t = i / sr, u = (t - t0) / d, hiss = u >= 0 && u < 1 ? Math.min(1, u * 25) * (1 - u) ** 2 : 0;
      raw[i] = hp(nz()) * hiss * .9 + lp(nz()) * 3 * (.6 + .4 * Math.sin(2 * Math.PI * t * 1.5 / LOOP_S * 2));
    }
  } else throw new Error('unknown layer ' + kind);
  return closeLoop(raw, N, F);
}

export function closeLoop(raw, N, F) {
  // 이음매: 끝 F 표본을 앞 F 표본에 겹쳐 섞음(같은 세기 교차)
  const out = new Float32Array(N);
  for (let i = 0; i < N; i++) out[i] = raw[i];
  for (let i = 0; i < F; i++) { const a = Math.sin(.5 * Math.PI * i / F); out[i] = raw[i] * a + raw[N + i] * Math.cos(.5 * Math.PI * i / F); }
  let pk = 0; for (const v of out) pk = Math.max(pk, Math.abs(v));
  const k = pk > 0 ? .9 / pk : 0; for (let i = 0; i < N; i++) out[i] *= k;
  return out;
}
