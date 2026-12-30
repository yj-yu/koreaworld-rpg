// 오일장 장날 판정과 노점 배치 (DOM, three 없음, node 테스트 가능)
// 장날: KST 날짜의 끝자리(날짜 % 10)가 그 장의 두 끝자리 중 하나 (뉴스 앱 public/news/news.js 와 같은 규칙: 10,20,30일은 0, 31일은 1)
// 노점: 장 자리에서 가장 가까운 도로(G.streamer.nearestRoad) 양쪽 가장자리 안쪽(차로 끝, 건물에 안 닿게)에 도로 방향으로 줄지어
export const TOAST_R = 1200, PROP_R = 700, DROP_R = 1000, STALLS_PER_SIDE = 5, STALL_GAP = 4.6;
// 장 길 고르기(pickRoad): 장 자리 PICK_R 안에서 노점 두 줄이 차로 안에 들어가는 넓은 길(폭 WIDE_W 이상, 길이 MIN_LEN 이상) 가운데 가장 가까운 것.
// 가장 가까운 길만 쓰면 정선처럼 3.4 m 골목이 잡혀 노점이 길 밖(건물 쪽)으로 나감(shots-1211-j 3번)
// WIDE_W 7.2 m: layout 의 노점 가운데가 길 가운데에서 max(2.2, 폭/2 - 1.4) 라 깊이 2.8 m 노점 두 줄이 차로 안에 들려면 폭 7.2 m 이상
export const PICK_R = 120, WIDE_W = 7.2, MIN_LEN = 12, MIN_SEGS = 8;

export const kstDay = (now = Date.now()) => { const d = new Date(now + 9 * 36e5); return { d: d.getUTCDate(), h: d.getUTCHours() + d.getUTCMinutes() / 60, key: d.toISOString().slice(0, 10) }; };

// SEMAS directory and countryside stall names. The eight old save keys
// are unique in the stall catalogue and are not themselves directory keys.
const oldVisits = new Map([
  ['간성전통시장', '간성시장'], ['양구중앙시장', '양구 중앙시장'],
  ['동송전통시장', '동송시장'], ['의령시장', '의령전통시장'],
  ['강진읍시장', '강진시장'], ['영암5일시장', '영암장'],
  ['완도남양시장', '완도장'], ['무주시장', '무주반딧불시장'],
]);
const sharedStall = new Map([...oldVisits].map(([key, name]) => [name, key]));
// Two independent directory entries in Eonyang share the same stalls.
// An old stamp at the public market cannot prove a visit to the other entry.
sharedStall.set('언양공설시장', '언양시장');

export function marketVisitKey(anchor, stall) {
  const key = sharedStall.get(stall.name);
  if (!key || stall.name === anchor?.name) return stall.name;
  if (key !== anchor?.name || stall.sido !== anchor.sd ||
      stall.days.length !== anchor.ds.length || !anchor.ds.every(d => stall.days.includes(d)) ||
      Math.hypot(stall.x - anchor.x, stall.z - anchor.z) >= 300) return null;
  return key;
}

export function marketVisited(visits, key) {
  return !!visits[key] || (oldVisits.has(key) && !!visits[oldVisits.get(key)]);
}

export function weeklyMarketKey(keys, key) {
  const old = oldVisits.get(key);
  return old && keys?.includes(old) ? old : key;
}

export function createMarketCore(data, toXZ) {
  const markets = data.markets.map(([name, sd, la, lo, ds], i) => { const [x, z] = toXZ(la, lo); return { i, name, sd, x, z, ds }; });
  // Do not build a Date and ISO string for each market on each proximity check.
  const byDigit = Array.from({ length: 10 }, () => []);
  for (const m of markets) for (const digit of m.ds) byDigit[digit].push(m);
  // One cached day per journey. The guide can ask about dates out of
  // order, so always key by the actual KST day, including month rollover.
  let lastDay, lastDigit;
  function digitAt(now = Date.now()) {
    const local = now + 9 * 36e5;
    const day = Math.floor(local / 864e5);
    if (lastDay !== day) {
      lastDay = day;
      lastDigit = new Date(local).getUTCDate() % 10;
    }
    return lastDigit;
  }
  const isDay = (m, now) => m.ds.includes(digitAt(now));
  function open(now = Date.now()) {
    // Hour checks for stalls and haggling need no formatted date string.
    const local = now + 9 * 36e5;
    const minute = Math.floor((local - Math.floor(local / 864e5) * 864e5) / 60000);
    return minute >= data.hours[0] * 60 && minute < data.hours[1] * 60;
  }
  const today = now => byDigit[digitAt(now)].slice();
  // r 안의 오늘 장(가장 가까운 것)
  // The city guide also needs the home district at a market between dates.
  const nearToday = (x, z, now, r = TOAST_R) => nearest(byDigit[digitAt(now)], x, z, r);
  const nearSite = (x, z, r) => nearest(markets, x, z, r);
  function nearest(candidates, x, z, r) {
    if (!(r > 0)) return null;
    let b = null, bd = r * r;
    for (const m of candidates) {
      const dx = m.x - x, dz = m.z - z, d = dx * dx + dz * dz;
      if (d < bd) { bd = d; b = m; }
    }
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
  // segs: streamer.roadSegsAround 의 { c, w, ax, az, bx, bz }. 돌려줌 { x, z, dx, dz, w } 또는 null.
  // 노점 줄(가운데에서 앞뒤로 9.2 m)이 그 마디 안에 들도록 가운데 점을 마디 안쪽으로 당김
  function pickRoad(segs, x, z, r = PICK_R) {
    const half = (STALLS_PER_SIDE - 1) / 2 * STALL_GAP;
    let b = null, bd = r;
    for (const s of segs || []) {
      if (!(s.w >= WIDE_W) || s.c > 5) continue;
      const vx = s.bx - s.ax, vz = s.bz - s.az, L = Math.hypot(vx, vz);
      if (L < MIN_LEN) continue;
      let t = Math.max(0, Math.min(1, ((x - s.ax) * vx + (z - s.az) * vz) / (L * L)));
      const d = Math.hypot(x - s.ax - vx * t, z - s.az - vz * t);
      if (d >= bd) continue;
      const m = Math.min(0.5, half / L); t = Math.max(m, Math.min(1 - m, t));
      bd = d; b = { x: s.ax + vx * t, z: s.az + vz * t, dx: vx / L, dz: vz / L, w: s.w, c: s.c, d };
    }
    return b;
  }
  // 길 폭에 맞춘 배치: 넓으면 양쪽 두 줄(layout), 좁으면(장날 골목을 막는 장) 길 가운데 한 줄 5칸이라 노점이 길 밖으로 안 나감
  const layoutFit = road => (road.w >= WIDE_W ? layout(road) : Array.from({ length: STALLS_PER_SIDE }, (_, k) => {
    const a = (k - (STALLS_PER_SIDE - 1) / 2) * STALL_GAP; return [road.x + road.dx * a, road.z + road.dz * a, Math.atan2(road.dx, road.dz)];
  }));
  return { markets, isDay, open, today, nearToday, nearSite, layout, layoutFit, pickRoad, hours: data.hours };
}
