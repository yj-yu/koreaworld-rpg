// 지역 축제 달력 판정과 등불 줄 배치 (DOM, three 없음, node 테스트 가능)
// 기간 규칙은 뉴스 앱(public/news/news.js koreaDay)과 같음: KST MMDD 가 [시작, 끝] 안(해를 넘기는 기간 포함), 또는 그 달 몇째 주 그 요일
// 등불 줄: 축제 자리에서 가장 가까운 도로를 가로질러 기둥 4쌍, 쌍마다 처진 줄에 등 9개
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

export function createFestivalCore(data, toXZ) {
  const fests = data.fests.map(([id, name, icon, la, lo, d, rule]) => { const [x, z] = toXZ(la, lo); const f = { id, name, icon, x, z, d, rule }; f.season = seasonText(f); return f; });
  function active(f, now = Date.now()) {
    const K = kstNow(now);
    if (f.d) return f.d[0] <= f.d[1] ? K.md >= f.d[0] && K.md <= f.d[1] : K.md >= f.d[0] || K.md <= f.d[1];
    const [dows, [nth, mm]] = f.rule;
    return dows.includes(K.dow) && String(K.m).padStart(2, '0') === mm && Math.floor((K.d - 1) / 7) + 1 === nth;
  }
  const activeList = now => fests.filter(f => active(f, now));
  function nearActive(x, z, now, r = TOAST_R) {
    let b = null, bd = r;
    for (const f of fests) { if (!active(f, now)) continue; const dd = Math.hypot(f.x - x, f.z - z); if (dd < bd) { bd = dd; b = f; } }
    return b;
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
  return { fests, active, activeList, nearActive, layout };
}
