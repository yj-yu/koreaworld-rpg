// 지방 화물 교통 구역(Vite 번들 밖, src/traffic/index.js가 지방 도로망이 있을 때 불러 씀). 차종은 public/data/traffic-meta.json agentSpec 9번째 칸 { z }:
//   'port': 컨테이너 트럭. 부산 신항,북항,감만,신선대와 그곳에서 경부고속도로(구서IC~양산~통도사)로 가는 길목(추정 길목 점과 반경, estimated) 안에서만 달리고,
//     그 구역의 지방 고속도로,간선(c 0~2) 간선에서만 나타난다.
//   'site': 레미콘, 덤프트럭. 지방 공사장(public/data/site-veh 덤프트럭 자리 = OSM landuse=construction, scripts/bake-site-vehicles.mjs) 1.5 km 안에서만 달리고,
//     공사장 800 m 안 지방 c2~c4 간선에서만, 낮(7~19시)에만 나타난다.
//   'rural' (2026-12-12): 오래된 125cc 출퇴근,농사용 오토바이(moto 종류, 뒤 짐받이 상자). 플레이어가 군(郡) 지역(korea 스트리머 detectRegion 시군구 이름이 '군'으로
//     끝남)에 있을 때 낮(7~19시)에만 달리고, 지방 c4 이상 도로(마을길, 지방 도로망은 c4까지)에서만 나타난다. 비율은 교통 밀도 곡선을 따르는 6대(추정).
//   'meal' (2026-12-12, V31): 점심,저녁 배달 오토바이(meal 종류, scooter_125 "dlv" 일반 배달통, 상표 없음). 지방 식당가(public/data/meal-hubs.bin,
//     scripts/bake-meal-hubs.mjs: Overture 음식점 간판이 250 m 칸에 20개 이상인 칸) 가까이에서 점심(11~12:30시, 앞뒤 30분 오르내림)과
//     저녁(17:30~20:30시) 배달 시간에만, 플레이어 800 m 안 음식 간판 수(300개면 다)와 시간 무게를 곱한 비율만큼 달리고,
//     식당가 250 m 안 지방 c2~c4 길에서 나타난다. 시간,비율은 추정(배달 주문 자료 없음).
//   'down' (2026-12-12, V42): 견인차(tow), 주정차 단속차(enforce). 지방 시(군 아님) 도심(플레이어 800 m 안 식당가 음식 간판 DOWN_FOOD개 이상, 식당가 자료를
//     도심 밀도로 씀: 서면 467, 대구 348, 춘천 185, 전주 169, 안동 150, 해남(군) 135, 일산 45) 낮(9~19시, 단속,견인 근무 시간 추정)에만 달리고, 식당가 300 m 안 지방 c2~c4 길에서 나타난다. 대수,시간은 추정(단속,견인 기록 없음).
// 위치,반경,경로는 추정(estimated)이며 실제 물동량 자료가 아니다.
const DOWN_FOOD = 140;
const PORT_LL = [
  // [위도, 경도, 반경 m]: 항만
  [35.075, 128.805, 5000], [35.110, 129.045, 3500], [35.115, 129.085, 3000],
  // 신항 -> 경부(부산외곽,남해2지선 쪽 길목)
  [35.130, 128.880, 3500], [35.200, 128.950, 3500], [35.250, 129.010, 3500],
  // 북항 -> 도시고속도로(수영강 쪽, 서면 도심은 지나지 않음) -> 구서IC -> 경부고속도로 북쪽(양산, 통도사)
  [35.150, 129.110, 2500], [35.200, 129.105, 2500], [35.245, 129.092, 2500], [35.300, 129.060, 3000], [35.340, 129.040, 3000], [35.420, 129.050, 3000], [35.480, 129.070, 3000],
];

export function createFreight({ assetUrl, origin: O, region }) {
  const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
  const PORT = PORT_LL.map(([la, lo, r]) => [...toXZ(la, lo), r]);
  const tiles = new Map(), T = 6000, stats = { siteTiles: 0, sites: 0 };
  let sites = [], px = NaN, pz = NaN, rural = false;
  // 식당가: 1 km 격자 [x, z, n], 처음 쓸 때 한 번 받음
  const MG = new Map(); let mealP = null;
  const loadMeal = () => mealP ??= fetch(assetUrl('data/meal-hubs.bin')).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => {
    if (!b || b.byteLength < 8) return; const v = new DataView(b); if (v.getUint32(0, true) !== 0x4c41454d) return;
    for (let i = 0, n = v.getUint32(4, true); i < n; i++) { const o = 8 + i * 9, x = v.getInt32(o, true), z = v.getInt32(o + 4, true), k = Math.floor(x / 1000) + ',' + Math.floor(z / 1000); (MG.get(k) || MG.set(k, []).get(k)).push([x, z, v.getUint8(o + 8)]); }
    stats.mealHubs = n0(); if (Number.isFinite(px)) stats.mealFood = foodNear(px, pz, 800); }).catch(() => {});
  const n0 = () => { let c = 0; for (const a of MG.values()) c += a.length; return c; };
  const eachHub = (x, z, r, f) => { const g = Math.ceil(r / 1000), X = Math.floor(x / 1000), Z = Math.floor(z / 1000); for (let a = -g; a <= g; a++) for (let b = -g; b <= g; b++) for (const h of MG.get((X + a) + ',' + (Z + b)) || []) if ((h[0] - x) ** 2 + (h[1] - z) ** 2 < r * r) f(h); };
  const foodNear = (x, z, r) => { let n = 0; eachHub(x, z, r, h => { n += h[2]; }); return n; };
  const nearHub = (x, z, r) => { let y = false; eachHub(x, z, r, () => { y = true; }); return y; };
  // 배달 시간 무게 0..1: 점심 11:00~12:30, 저녁 17:30~20:30에 1, 앞뒤 30분 오르내림(점심 주문은 11:30~12:30에 몰림, 추정).
  //   13시 이후 점심 배달이 없으니 지방 시간대 교통량(korea-rush-hours: 아침,저녁 > 13시)도 그대로
  const ramp = (h, a, b) => Math.max(0, Math.min(1, (h - a + 0.5) / 0.5, (b + 0.5 - h) / 0.5));
  const mealW = h => Number.isFinite(h) ? Math.max(ramp(h, 11, 12.5), ramp(h, 17.5, 20.5)) : 0;
  let mealI = 0;
  const inPort = (x, z, pad = 0) => PORT.some(([cx, cz, r]) => (x - cx) ** 2 + (z - cz) ** 2 < (r + pad) ** 2);
  const nearSite = (x, z, r) => { for (const s of sites) if ((s[0] - x) ** 2 + (s[1] - z) ** 2 < r * r) return true; return false; };
  // 공사장 자리: site-veh 6 km 타일의 덤프트럭(차종 7), 100 m 안은 하나로
  const load = (X, Z) => {
    const k = X + ',' + Z; if (tiles.has(k)) return; tiles.set(k, null);
    fetch(assetUrl(`data/site-veh/p_${X}_${Z}.bin`)).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => {
      const out = [];
      if (b) { const v = new DataView(b), n = v.getUint32(4, true), q = T / 4e4; for (let i = 0; i < n; i++) { const o = 8 + i * 6; if (v.getUint8(o + 5) !== 7) continue; const x = X * T + v.getUint16(o, true) * q, z = Z * T + v.getUint16(o + 2, true) * q; if (!out.some(s => (s[0] - x) ** 2 + (s[1] - z) ** 2 < 1e4)) out.push([x, z]); } }
      tiles.set(k, out); sites = [...tiles.values()].filter(Boolean).flat(); stats.siteTiles = [...tiles.values()].filter(Boolean).length; stats.sites = sites.length;
    }).catch(() => tiles.delete(k));
  };
  return {
    stats,
    update(x, z) {
      if (Math.hypot(x - px, z - pz) < 500) return; px = x; pz = z;
      loadMeal(); stats.mealFood = foodNear(x, z, 800);
      const R = region?.(O.lat - z / O.kz, O.lon + x / O.kx); rural = !!R && /군$/.test(R.sigungu || ''); stats.rural = rural; stats.sigungu = R?.sigungu || '';
      const X = Math.floor(x / T), Z = Math.floor(z / T);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) load(X + a, Z + b);
      for (const k of tiles.keys()) { const [a, b] = k.split(',').map(Number); if (Math.abs(a - X) > 2 || Math.abs(b - Z) > 2) tiles.delete(k); }
    },
    // 이 구역 차종이 지금 플레이어 근처에서 달릴 수 있는가. 항만은 24시간, 레미콘은 공사 시간(7~19시, 소음 규제에 따른 추정)에만
    // 'meal': 칸(slot)마다 고정 순번이 (시간 무게 x 주변 음식 간판 수/300)보다 작은 오토바이만
    on(z, x, y, h = 12, slot = 0) { return z === 'port' ? inPort(x, y) : z === 'site' ? h >= 7 && h < 19 && nearSite(x, y, 1500) : z === 'rural' ? rural && h >= 7 && h < 19 : z === 'meal' ? (slot * 0.381966 + 0.1) % 1 < (mealI = mealW(h) * Math.min(1, (stats.mealFood || 0) / 300)) : z === 'down' ? !rural && h >= 9 && h < 19 && (stats.mealFood || 0) >= DOWN_FOOD : true; },
    // 이 간선에서 나타날 수 있는가
    edgeOk(z, e) { return !!e.kr && (z === 'port' ? e.c <= 2 && inPort(e.mx, e.mz, 1000) : z === 'site' ? e.c >= 2 && e.c <= 4 && nearSite(e.mx, e.mz, 800) : z === 'rural' ? e.c >= 4 && rural : z === 'meal' ? e.c >= 2 && e.c <= 4 && nearHub(e.mx, e.mz, 250) : z === 'down' ? e.c >= 2 && e.c <= 4 && nearHub(e.mx, e.mz, 300) : true); },
    inPort, nearSite, nearHub, foodNear, mealW, get mealI() { return mealI; }, get sites() { return sites; }, get rural() { return rural; },
  };
}
