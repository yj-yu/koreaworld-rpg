// 지역 숨은 명소 핀 (DOM 없음, node 테스트 가능): legend-data.js(scripts/bake-local-legends.mjs, 저장소 자료에서 구운 자리)의 광역시별 3~5곳.
// 날지 않고 핀 반경 안에 들면 발견(작은 XP), 그 도시 핀을 다 찾으면 도시 보너스. 미니맵에는 지금 도시의 핀만(찾은 것은 회색)
import { LEGEND_DATA } from './legend-data.js';

export const LEGEND_REWARD = { pin: [15, 150], city: [80, 800] };

export function createLegends(saved, data = LEGEND_DATA) {
  if (!saved.legend || typeof saved.legend !== 'object' || Array.isArray(saved.legend)) saved.legend = {};
  const S = saved.legend;
  const pins = data.pins.map(([id, city, icon, name, hint, kind, x, z, r]) => ({ id, city, icon, name, hint, kind, x, z, r }));
  const cities = [...new Set(pins.map(p => p.city))];
  const ofCity = c => pins.filter(p => p.city === c);
  const progress = c => { const l = c ? ofCity(c) : pins; return { got: l.filter(p => S[p.id]).length, n: l.length }; };
  // p: { x, z, ok(나는 중이 아님) }. 돌려줌 null 또는 { found, cityDone, got, n }
  function step(p, now = Date.now()) {
    if (!p.ok) return null;
    for (const q of pins) {
      if (S[q.id] || Math.hypot(q.x - p.x, q.z - p.z) > q.r) continue;
      S[q.id] = now;
      const { got, n } = progress(q.city);
      return { found: q, got, n, cityDone: got === n };
    }
    return null;
  }
  const next = (x, z, city = null) => {
    let b = null, bd = Infinity;
    for (const q of pins) { if (S[q.id] || (city && q.city !== city)) continue; const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; b = q; } }
    return b && { pin: b, d: bd };
  };
  return { pins, cities, ofCity, progress, step, next, get saved() { return S; } };
}

// 미니맵 투영(src/map.js drawMini 와 같음): 반경 밖 핀은 테두리에 작은 점으로
export function miniPoints(pinsIn, st, Rw) {
  const hR = Rw * 0.5, radM = st.mode === 'fly' ? 680 : st.mode === 'drive' ? 320 : 185, ppm = hR / radM;
  const ang = st.miniUp ? 0 : st.camYaw, oy = !st.miniUp && st.mode === 'drive' ? hR * 0.32 : 0, ca = Math.cos(ang), sa = Math.sin(ang);
  return pinsIn.map(q => {
    const dx = (q.x - st.pos.x) * ppm, dz = (q.z - st.pos.z) * ppm;
    let px = hR + dx * ca - dz * sa, py = hR + oy + dx * sa + dz * ca;
    const ex = px - hR, ey = py - hR, d = Math.hypot(ex, ey), lim = hR - 10, edge = d > lim;
    if (edge) { px = hR + ex / d * lim; py = hR + ey / d * lim; }
    return { pin: q, x: px, y: py, edge };
  });
}
