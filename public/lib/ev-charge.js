// 전기차 충전 자리 찾기(번들 밖, interact/city-interact.js 충전 안내와 phone 지도 앱이 같이 씀)
//   지방 충전소 칸: traffic-ext/fuel-stations.js evNear(그려진 것만, 1.5 km 안 40곳), bays 2 = 2칸(50 kW), 3 = 4칸 지붕형(100 kW)
//   고속도로 휴게소 주차장(props/rest-areas.js scene.userData.restLots: 틀 o, u, n, 승용 칸 nA + 20부터)에도 급속충전기: 휴게소마다 있음(한국도로공사, 추정 배치).
//   주차장 가운데에서 반폭 + 10 m(적어도 25 m) 안이면 4칸 지붕형(100 kW)으로 본다
export const restEv = (lots, x, z, r = 0) => {
  let b = null;
  for (const L of lots?.values?.() || []) {
    // 실측 휴게소, 졸음쉼터(props/rest-survey)는 충전기가 있다고 조사된 곳만, 충전 칸 자리에서
    if (L.survey) { if (!L.evAt) continue; const [cx, cz, n] = L.evAt, d = Math.hypot(cx - x, cz - z); if (d < Math.max(12, r) && (!b || d < b.d)) b = { x: cx, z: cz, d, bays: n > 2 ? 3 : 2, rest: true }; continue; }
    const u = (L.lu0 + L.lu1) / 2, n = L.nA + 15, cx = L.ox + L.ux * u + L.nx * n, cz = L.oz + L.uz * u + L.nz * n, d = Math.hypot(cx - x, cz - z);
    if (d < Math.max(25, (L.lu1 - L.lu0) / 2 + 10, r) && (!b || d < b.d)) b = { x: cx, z: cz, d, bays: 3, rest: true };
  }
  return b;
};
// Only rendered grounds from this scene. No grounds import, stream
// request or fallback to a phone-only direction pin when charging.
export const groundStations = new WeakMap();
export function groundEv(G, x, z, r, y) {
  const built = G?.scene?.userData?.nature?.built;
  const stations = built && groundStations.get(built);
  if (!stations || !(r > 0)) return null;
  let pad = null, limit = r * r;
  for (const station of stations.values()) {
    if (!station.visible || built.get(station.id)?.coll !== station.coll) continue;
    for (const p of station.pads) {
      const dx = p.x - x, dz = p.z - z, d2 = dx * dx + dz * dz;
      if (d2 < limit && (y == null || Math.abs(y - p.y) <= 3)) { pad = p; limit = d2; }
    }
  }
  // Ground sites have no measured power. Keep the standard rate even
  // for a row of four posts, which is not a roofed fast station.
  return pad && { x: pad.x, z: pad.z, d: Math.sqrt(limit), pad, estimated: true };
}

/** r m 안 가장 가까운 충전 자리 { x, z, d, bays, rest? } 또는 null. G는 __game */
export function evNearest(G, x, z, r) {
  const a = G?.fuelStationsOsm?.evNear?.(x, z, r) || null, b = restEv(G?.scene?.userData?.restLots, x, z, r);
  const c = b && b.d <= Math.max(r, 25) ? b : null;
  const site = a && c ? (a.d <= c.d ? a : c) : a || c;
  return groundEv(G, x, z, site ? Math.min(site.d, r) : r) || site;
}

// Only for the phone's map. The interaction check must still require a
// rendered charger. A nearer rest-area charger wins over a remote pin.
export function evDirection(G, x, z) {
  const stations = G?.fuelStationsOsm;
  if (!stations?.direction) return evNearest(G, x, z, 3000);
  const site = stations.direction(x, z, true);
  const rest = restEv(G?.scene?.userData?.restLots, x, z, 3000);
  const target = rest && rest.d < 3000 && (!site || rest.d < site.d) ? rest : site;
  return groundEv(G, x, z, target ? Math.min(target.d, 3000) : 3000) || target;
}
/** 휴게소 건물 앞 차양 아래(lot.fu, fn, fw: props/rest-areas.js)에 걸어서 서 있으면 { x, z, d } 또는 null. 먹거리 매장(interact/city-interact.js) */
export const restFront = (lots, x, z) => {
  let b = null;
  for (const L of lots?.values?.() || []) {
    if (!Number.isFinite(L.fu)) continue;
    const dx = x - L.ox, dz = z - L.oz, u = dx * L.ux + dz * L.uz, n = dx * L.nx + dz * L.nz;
    if (Math.abs(u - L.fu) > L.fw / 2 + 3 || Math.abs(n - L.fn) > 8) continue;
    const cx = L.ox + L.ux * u + L.nx * L.fn, cz = L.oz + L.uz * u + L.nz * L.fn, d = Math.abs(n - L.fn);
    if (!b || d < b.d) b = { x: cx, z: cz, d };
  }
  return b;
};
// 고속도로 휴게소 자리(props/rest-areas.json 전체, 그려졌는지와 상관없이 전국): 묶음 점 c = o + n x d. 처음 부를 때 한 번 받아 오고, 오기 전에는 빈 배열
let RS = null;
export const restSites = () => {
  if (RS) return RS;
  RS = [];
  if (typeof fetch === 'function') fetch(new URL('../props/rest-areas.json', import.meta.url).href).then(r => (r.ok ? r.json() : null)).then(j => { for (const s of j?.sites || []) RS.push({ id: s.id, x: s.o[0] + s.n[0] * s.d, z: s.o[1] + s.n[1] * s.d }); }).catch(() => {});
  return RS;
};
/** r m 안 가장 가까운 휴게소 { id, x, z, d } 또는 null. 상행, 하행 휴게소가 따로 있는 곳은 건너편이 잡힐 수 있다(단순화: 진행 방향은 따지지 않음) */
export const restNearest = (S, x, z, r) => {
  let b = null;
  for (const s of S || []) { const d = Math.hypot(s.x - x, s.z - z); if (d < r && (!b || d < b.d)) b = { ...s, d }; }
  return b;
};
