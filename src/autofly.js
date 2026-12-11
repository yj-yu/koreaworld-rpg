// 스카이 슈트 자동 비행: 이륙, 경로 앞 건물,지형 위로 순항(높은 탑은 올라 넘음), 목적지 위 감속 후 착륙.
// 장애물 높이는 근거리 충돌 건물(roofAt)과 랜드마크 충돌 상자(extra), 지형(heightAt)에서 0.25초마다 찾는다.
const { min: Mn, max: Mx, hypot: Mh } = Math;
export const FLY_MAX = 1000 / 3.6; // 낮은 고도 최고 속도 1000km/h (m/s)
export const FLY_TOP = 3700 / 3.6; // 높은 고도 최고 속도, 마하 3 (약 3700km/h)
// 고도(지면 위 m)별 속도 한도: 300m 아래는 1000km/h, 위로 갈수록 늘어 1200m에서 마하 3.
// 높이 날면 근거리 상세 청크가 덜 필요하고 원거리 HLOD로 보이므로 스트리밍이 따라온다(측정은 커밋 메시지 참고).
export const capAt = agl => agl <= 300 ? FLY_MAX : Math.min(FLY_TOP, FLY_MAX + (FLY_TOP - FLY_MAX) * (agl - 300) / 900);

export function createAutoFly(coll, heightAt) {
  let dest = null, probeT = 0, obst = 0, land = 0, fixed = false;
  const topAt = (x, z, pad = 18) => {
    let t = heightAt(x, z), r = coll.roofAt?.(x, z, 1e5); if (r > t) t = r;
    for (const b of coll.extra) if (b.top > t && x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad) t = b.top;
    return t;
  };
  return {
    get on() { return !!dest; },
    get dest() { return dest; },
    start(d) { dest = { ...d }; probeT = 0; fixed = false; },
    stop() { dest = null; },
    // P 위치에서 원하는 속도를 out에 쓴다. 도착하면 true.
    step(dt, P, out) {
      // 목적지가 보통 건물이면 옥상에 내리고, 80m 넘는 탑,초고층이면 주변 낮은 땅(4m 이하)으로 착륙점을 옮긴다(근거리 충돌 데이터가 들어온 뒤 한 번).
      const ps = dest.pass; // 명소 투어: 내리지 않고 꼭대기 35m 위로 지나가며 500km/h로 관광
      if (!ps && !fixed && Mh(dest.x - P.x, dest.z - P.z) < 450) {
        fixed = true;
        const hi = (x, z) => topAt(x, z, 0) - heightAt(x, z);
        if (hi(dest.x, dest.z) > 80) out: for (const r of [45, 75, 110, 150, 200]) for (let a = 0; a < 6.28; a += .785) {
          const x = dest.x + Math.cos(a) * r, z = dest.z + Math.sin(a) * r;
          if (hi(x, z) < 4) { dest.x = x; dest.z = z; break out; }
        }
        probeT = 0;
      }
      const dx = dest.x - P.x, dz = dest.z - P.z, d = Mh(dx, dz), ux = d > .01 ? dx / d : 0, uz = d > .01 ? dz / d : 0;
      const agl = P.y - heightAt(P.x, P.z), far = !ps && d > 8e3, V = Mn(ps ? 140 : capAt(agl), d * .45 + Mn(d, 4) + (ps ? 25 : 0));
      if ((probeT -= dt) <= 0) {
        probeT = .25; obst = heightAt(P.x, P.z);
        const L = Mn(d - 12, V * 3 + 80);
        for (let s = 20; s <= L; s += Mx(25, L / 8)) for (const o of [-14, 0, 14]) obst = Mx(obst, topAt(P.x + ux * s - uz * o, P.z + uz * s + ux * o));
        land = topAt(dest.x, dest.z, 0);
      }
      const near = d < 140, cruise = Mx(obst + 45, heightAt(P.x, P.z) + (far ? 1250 : 90 + Mn(V, FLY_MAX) * .35)); // 8km 넘게 남으면 1250m로 올라 마하 3 순항
      const T = ps ? Mx(cruise * (near ? 0 : 1), land + 35, obst + 25) : near ? (d < 30 ? land : Mx(land, obst + 8)) : cruise, dy = T - P.y;
      // 장애물보다 낮으면 앞으로 덜 가고 먼저 올라간다(이륙 포함).
      const k = near ? 1 : Mn(1, Mx(.08, (P.y - obst) / 35));
      out.set(ux * V * k, Mx(-Mx(45, agl * .15), Mn(agl > 300 ? 160 : 70, dy * (near ? 1.6 : 1.1))), uz * V * k);
      const lim = Mx(FLY_MAX, capAt(agl)); if (out.length() > lim) out.setLength(lim);
      return ps ? d < 40 : d < 3 && P.y - land < 1.6;
    },
  };
}
