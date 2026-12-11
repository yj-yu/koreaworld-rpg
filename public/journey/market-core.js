// 오일장 장날 판정과 노점 배치 (DOM, three 없음, node 테스트 가능)
// 장날: KST 날짜의 끝자리(날짜 % 10)가 그 장의 두 끝자리 중 하나 (뉴스 앱 public/news/news.js 와 같은 규칙: 10,20,30일은 0, 31일은 1)
// 노점: 장 자리에서 가장 가까운 도로(G.streamer.nearestRoad) 양쪽 가장자리 안쪽(차로 끝, 건물에 안 닿게)에 도로 방향으로 줄지어
export const TOAST_R = 1200, PROP_R = 700, DROP_R = 1000, STALLS_PER_SIDE = 5, STALL_GAP = 4.6;

export const kstDay = (now = Date.now()) => { const d = new Date(now + 9 * 36e5); return { d: d.getUTCDate(), h: d.getUTCHours() + d.getUTCMinutes() / 60, key: d.toISOString().slice(0, 10) }; };

export function createMarketCore(data, toXZ) {
  const markets = data.markets.map(([name, sd, la, lo, ds], i) => { const [x, z] = toXZ(la, lo); return { i, name, sd, x, z, ds }; });
  const isDay = (m, now) => m.ds.includes(kstDay(now).d % 10);
  const open = (now) => { const h = kstDay(now).h; return h >= data.hours[0] && h < data.hours[1]; };
  const today = now => markets.filter(m => isDay(m, now));
  // r 안의 오늘 장(가장 가까운 것)
  function nearToday(x, z, now, r = TOAST_R) {
    let b = null, bd = r;
    for (const m of markets) { if (!isDay(m, now)) continue; const d = Math.hypot(m.x - x, m.z - z); if (d < bd) { bd = d; b = m; } }
    return b;
  }
  // 도로(중심 x, z, 방향 dx, dz, 폭 w) 양쪽 가장자리 안쪽 1.4 m 에 노점 [x, z, yaw] 들
  function layout(road, n = STALLS_PER_SIDE) {
    const half = Math.max(2.2, (road.w || 6) / 2 - 1.4), nx = -road.dz, nz = road.dx, yaw = Math.atan2(road.dx, road.dz), out = [];
    for (const sd of [1, -1]) for (let k = 0; k < n; k++) {
      const a = (k - (n - 1) / 2) * STALL_GAP;
      out.push([road.x + road.dx * a + nx * sd * half, road.z + road.dz * a + nz * sd * half, yaw + (sd < 0 ? Math.PI : 0)]);
    }
    return out;
  }
  return { markets, isDay, open, today, nearToday, layout, hours: data.hours };
}
