// 지역 축제 달력 판정과 등불 줄 배치 (DOM, three 없음, node 테스트 가능)
// 기간 규칙은 뉴스 앱(public/news/news.js koreaDay)과 같음: KST MMDD 가 [시작, 끝] 안(해를 넘기는 기간 포함), 또는 그 달 몇째 주 그 요일
// 등불 줄: 축제 자리에서 가장 가까운 도로를 가로질러 기둥 4쌍, 쌍마다 처진 줄에 등 9개
// 축제 노점(stallSites): 차도 밖(보도, 광장, 물가 땅)에만. 청크 도로(차도 등급 c <= CARRIAGE_C) 중심선에서 반폭 + ROAD_CLEAR 밖,
// 충돌체 차도 판(kindAt 1) 아님, 물(cover 3) 아님, 건물 아님, 등불 기둥,서로 떨어짐. 먼저 등불 길 양옆을 길 따라, 모자라면 자리 둘레 SITE_R 안 빈 땅.
// 노점 상자는 길 따라 STALL_W, 깊이 STALL_D(night-market 노점과 같은 크기), 앞(계산대)이 길 쪽. 미니맵 핀: 기간 중 PIN_R 안 축제.
// NEAR_FEST_M: 도장 도시 밖 축제를 오늘의 도시 카드에 '가까운 곳'으로 보일 도시 중심 거리(태백에서 가장 가까운 영주가 41.6 km)
export const STALL_W = 2.8, STALL_D = 2.2, PIN_R = 20000, NEAR_FEST_M = 45000;
export const CARRIAGE_C = 5, ROAD_CLEAR = 0.8, STALL_PAD = 0.3, STALL_MAX = 12, STALL_MIN = 4, STALL_SEP = 3.8, POLE_CLEAR = 2.3, SITE_R = 70, ALONG_STEP = 3.6, STALL_SLOPE = 0.8;
export const TOAST_R = 4000, DECO_R = 900, DROP_R = 1300, PAIRS = 4, PAIR_GAP = 12, PER_STRING = 9, POLE_H = 6.2, SAG = 1.1;

export function kstNow(now = Date.now()) {
  const d = new Date(now + 9 * 36e5), m = d.getUTCMonth() + 1, dd = d.getUTCDate();
  return { m, d: dd, dow: d.getUTCDay(), md: String(m).padStart(2, '0') + String(dd).padStart(2, '0'), key: d.toISOString().slice(0, 10) };
}
const part = d => (d <= 10 ? '초' : d <= 20 ? '중순' : '말');
const NTH = ['', '첫째', '둘째', '셋째', '넷째', '다섯째'], DOW = ['일', '월', '화', '수', '목', '금', '토'];
// 기간을 '4월 초', '3월 말~4월 초', '11월 둘째 토요일' 처럼
export function seasonText(f) {
  if (f.d) {
    const [a, b] = f.d.map(s => [+s.slice(0, 2), +s.slice(2)]), sa = `${a[0]}월 ${part(a[1])}`, sb = `${b[0]}월 ${part(b[1])}`;
    return sa === sb ? sa : a[0] === b[0] ? `${a[0]}월 ${part(a[1])}~${part(b[1])}` : `${sa}~${sb}`;
  }
  return `${+f.rule[1][1]}월 ${NTH[f.rule[1][0]]} ${f.rule[0].map(d => DOW[d]).join(',')}요일`;
}

// 점과 선분 거리
export function segDist(x, z, ax, az, bx, bz) {
  const ex = bx - ax, ez = bz - az, L = ex * ex + ez * ez, t = L ? Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L)) : 0;
  return Math.hypot(x - ax - ex * t, z - az - ez * t);
}

export function createFestivalCore(data, toXZ) {
  const fests = data.fests.map(([id, name, icon, la, lo, d, rule, byYear]) => { const [x, z] = toXZ(la, lo); const f = { id, name, icon, x, z, d, rule, byYear: byYear || null }; f.season = seasonText(f); return f; });
  function activeOn(f, K) {
    const ov = f.byYear?.[K.key.slice(0, 4)];
    if (ov) return ov[0] <= ov[1] ? K.md >= ov[0] && K.md <= ov[1] : K.md >= ov[0] || K.md <= ov[1];
    if (f.d) return f.d[0] <= f.d[1] ? K.md >= f.d[0] && K.md <= f.d[1] : K.md >= f.d[0] || K.md <= f.d[1];
    const [dows, [nth, mm]] = f.rule;
    return dows.includes(K.dow) && String(K.m).padStart(2, '0') === mm && Math.floor((K.d - 1) / 7) + 1 === nth;
  }
  const active = (f, now) => activeOn(f, kstNow(now));
  function activeList(now) {
    const K = kstNow(now);
    return fests.filter(f => activeOn(f, K));
  }
  // Reject distant coordinates before converting the calendar. Share one KST
  // date per scan, without retaining a day across midnight or clock changes.
  function nearActive(x, z, now, r = TOAST_R) {
    let b = null, bd = r, day;
    for (const f of fests) {
      const dx = f.x - x, dz = f.z - z;
      if (Math.abs(dx) >= bd || Math.abs(dz) >= bd) continue;
      const dd = Math.hypot(dx, dz);
      if (dd < bd && activeOn(f, day ??= kstNow(now))) { bd = dd; b = f; }
    }
    return b;
  }
  function nearbyPins(x, z, now, r = PIN_R) {
    const pins = [];
    let day;
    for (const f of fests) {
      const dx = f.x - x, dz = f.z - z;
      if (Math.abs(dx) >= r || Math.abs(dz) >= r) continue;
      if (Math.hypot(dx, dz) < r && activeOn(f, day ??= kstNow(now))) {
        pins.push({ id: f.id, x: f.x, z: f.z, icon: f.icon, name: f.name });
      }
    }
    return pins;
  }
  // 도로(중심 x, z, 방향 dx, dz, 폭 w)를 가로지르는 등불 줄. 기둥은 도로 가장자리 0.4 m 안쪽
  function layout(road) {
    const half = Math.max(2.5, (road.w || 6) / 2 - 0.4), nx = -road.dz, nz = road.dx, poles = [], lanterns = [], ropes = [];
    const yaw = Math.atan2(nx, nz);
    for (let k = 0; k < PAIRS; k++) {
      const a = (k - (PAIRS - 1) / 2) * PAIR_GAP, cx = road.x + road.dx * a, cz = road.z + road.dz * a;
      poles.push([cx + nx * half, cz + nz * half], [cx - nx * half, cz - nz * half]);
      // 줄 위 점: t 0..1 (한쪽 기둥 꼭대기에서 반대쪽까지), 높이 = 기둥 높이 - 처짐(포물선)
      const at = t => { const s = (t * 2 - 1) * half; return [cx + nx * s, cz + nz * s, POLE_H - SAG * 4 * t * (1 - t)]; };
      for (let i = 1; i <= PER_STRING; i++) { const [x, z, y] = at(i / (PER_STRING + 1)); lanterns.push([x, z, y - 0.35]); }
      for (let i = 0; i <= PER_STRING; i++) {
        const [x0, z0, y0] = at(i / (PER_STRING + 1)), [x1, z1, y1] = at((i + 1) / (PER_STRING + 1));
        ropes.push([(x0 + x1) / 2, (z0 + z1) / 2, (y0 + y1) / 2, Math.hypot(x1 - x0, z1 - z0), yaw]);
      }
    }
    return { poles, lanterns, ropes, half };
  }
  // 차도 밖 노점 [x, z, yaw](yaw: 노점 가로(STALL_W)가 길 따라, 앞이 길 쪽). road: 등불 길, env: { ways: [{ c, w, pts: [[x, z]] }], kindAt(x, z): 1 차도,
  // water(x, z), blocked(x, z)(건물), ground(x, z)(땅 높이: 네 귀 차 STALL_SLOPE 넘으면 둑,비탈), center: [x, z] 자리 }. 차도 조각은 ways 의 c <= CARRIAGE_C 와 등불 길 자체(앞뒤 60 m)
  function stallSites(road, env = {}) {
    const { ways = [], kindAt, water, blocked, ground } = env, segs = [], out = [];
    // 찾는 범위(등불 길 앞뒤 45 m 양옆 14 m, 자리 둘레 SITE_R) 상자 + 반폭 밖 조각은 뺌
    const [ox0, oz0] = env.center || [road.x, road.z], M = 60;
    const bx0 = Math.min(ox0, road.x) - SITE_R - M, bx1 = Math.max(ox0, road.x) + SITE_R + M, bz0 = Math.min(oz0, road.z) - SITE_R - M, bz1 = Math.max(oz0, road.z) + SITE_R + M;
    for (const r of ways) if (r.c <= CARRIAGE_C) for (let i = 0; i + 1 < r.pts.length; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], hw = (r.w || 6) / 2;
      if (Math.max(ax, bx) + hw < bx0 || Math.min(ax, bx) - hw > bx1 || Math.max(az, bz) + hw < bz0 || Math.min(az, bz) - hw > bz1) continue;
      segs.push([ax, az, bx, bz, hw]);
    }
    const rhw = (road.w || 6) / 2, dx = road.dx, dz = road.dz, nx = -dz, nz = dx;
    segs.push([road.x - dx * 60, road.z - dz * 60, road.x + dx * 60, road.z + dz * 60, rhw]);
    const poles = layout(road).poles;
    const okPt = (x, z) => {
      for (const [ax, az, bx, bz, hw] of segs) if (segDist(x, z, ax, az, bx, bz) < hw + ROAD_CLEAR) return false;
      return !(kindAt && kindAt(x, z) === 1) && !(water && water(x, z)) && !(blocked && blocked(x, z));
    };
    // 노점 상자(가로 u, 깊이 n) 9점 + 여유 STALL_PAD
    const fits = (cx, cz, ux, uz) => {
      const ha = STALL_W / 2 + STALL_PAD, hb = STALL_D / 2 + STALL_PAD;
      for (const a of [-ha, 0, ha]) for (const b of [-hb, 0, hb]) if (!okPt(cx + ux * a - uz * b, cz + uz * a + ux * b)) return false;
      if (ground) { const h = [-ha, ha].flatMap(a => [-hb, hb].map(b => ground(cx + ux * a - uz * b, cz + uz * a + ux * b))); if (Math.max(...h) - Math.min(...h) > STALL_SLOPE) return false; }
      return out.every(o => Math.hypot(o[0] - cx, o[1] - cz) >= STALL_SEP) && poles.every(([px, pz]) => Math.hypot(px - cx, pz - cz) >= POLE_CLEAR);
    };
    // s: 길 어느 쪽(n 방향 +1/-1). 앞(지역 +z)이 길 쪽 = -s n
    const put = (cx, cz, s) => out.push([cx, cz, Math.atan2(-s * nx, -s * nz)]);
    const n0 = rhw + ROAD_CLEAR + STALL_D / 2 + STALL_PAD;
    for (let k = 0; k <= 12 && out.length < STALL_MAX; k++) for (const sg of k ? [1, -1] : [1]) for (const s of [1, -1]) {
      if (out.length >= STALL_MAX) break;
      const a = sg * k * ALONG_STEP, bx = road.x + dx * a, bz = road.z + dz * a;
      for (let off = n0; off <= rhw + 12; off += 0.5) { const cx = bx + nx * s * off, cz = bz + nz * s * off; if (fits(cx, cz, dx, dz)) { put(cx, cz, s); break; } }
    }
    // 모자라면 자리 둘레 빈 땅(광장, 물가): 4 m 칸, 가까운 순
    if (out.length < STALL_MAX) {
      const [ox, oz] = env.center || [road.x, road.z], cand = [];
      for (let i = -SITE_R; i <= SITE_R; i += 4) for (let j = -SITE_R; j <= SITE_R; j += 4) if (Math.hypot(i, j) <= SITE_R) cand.push([ox + i, oz + j, Math.hypot(i, j)]);
      cand.sort((p, q) => p[2] - q[2]);
      for (const [cx, cz] of cand) { if (out.length >= STALL_MAX) break; if (fits(cx, cz, dx, dz)) put(cx, cz, (cx - road.x) * nx + (cz - road.z) * nz >= 0 ? 1 : -1); }
    }
    return out;
  }
  return { fests, active, activeList, nearActive, nearbyPins, layout, stallSites };
}
