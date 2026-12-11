// 지방 화물 교통 구역(Vite 번들 밖, src/traffic/index.js가 지방 도로망이 있을 때 불러 씀). 차종은 public/data/traffic-meta.json agentSpec 9번째 칸 { z }:
//   'port': 컨테이너 트럭. 부산 신항,북항,감만,신선대와 그곳에서 경부고속도로(구서IC~양산~통도사)로 가는 길목(추정 길목 점과 반경, estimated) 안에서만 달리고,
//     그 구역의 지방 고속도로,간선(c 0~2) 간선에서만 나타난다.
//   'site': 레미콘, 덤프트럭. 지방 공사장(public/data/site-veh 덤프트럭 자리 = OSM landuse=construction, scripts/bake-site-vehicles.mjs) 1.5 km 안에서만 달리고,
//     공사장 800 m 안 지방 c2~c4 간선에서만, 낮(7~19시)에만 나타난다.
//   'rural' (2026-12-12): 오래된 125cc 출퇴근,농사용 오토바이(moto 종류, 뒤 짐받이 상자). 플레이어가 군(郡) 지역(korea 스트리머 detectRegion 시군구 이름이 '군'으로
//     끝남)에 있을 때 낮(7~19시)에만 달리고, 지방 c4 이상 도로(마을길, 지방 도로망은 c4까지)에서만 나타난다. 비율은 교통 밀도 곡선을 따르는 6대(추정).
// 위치,반경,경로는 추정(estimated)이며 실제 물동량 자료가 아니다.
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
      const R = region?.(O.lat - z / O.kz, O.lon + x / O.kx); rural = !!R && /군$/.test(R.sigungu || ''); stats.rural = rural; stats.sigungu = R?.sigungu || '';
      const X = Math.floor(x / T), Z = Math.floor(z / T);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) load(X + a, Z + b);
      for (const k of tiles.keys()) { const [a, b] = k.split(',').map(Number); if (Math.abs(a - X) > 2 || Math.abs(b - Z) > 2) tiles.delete(k); }
    },
    // 이 구역 차종이 지금 플레이어 근처에서 달릴 수 있는가. 항만은 24시간, 레미콘은 공사 시간(7~19시, 소음 규제에 따른 추정)에만
    on(z, x, y, h = 12) { return z === 'port' ? inPort(x, y) : z === 'site' ? h >= 7 && h < 19 && nearSite(x, y, 1500) : z === 'rural' ? rural && h >= 7 && h < 19 : true; },
    // 이 간선에서 나타날 수 있는가
    edgeOk(z, e) { return !!e.kr && (z === 'port' ? e.c <= 2 && inPort(e.mx, e.mz, 1000) : z === 'site' ? e.c >= 2 && e.c <= 4 && nearSite(e.mx, e.mz, 800) : z === 'rural' ? e.c >= 4 && rural : true); },
    inPort, nearSite, get sites() { return sites; }, get rural() { return rural; },
  };
}
