// 스카이 슈트 자동 비행: 이륙, 경로 앞 건물,지형 위로 순항(높은 탑은 올라 넘음), 목적지 위 감속 후 착륙.
// 장애물 높이는 근거리 충돌 건물(roofAt)과 랜드마크 충돌 상자(extra), 지형(heightAt)에서 0.25초마다 찾는다.
const { min: Mn, max: Mx, hypot: Mh } = Math;
export const FLY_MAX = 1000 / 3.6; // 낮은 고도 최고 속도 1000km/h (m/s)
export const FLY_TOP = 3700 / 3.6; // 높은 고도 최고 속도, 마하 3 (약 3700km/h)
// 고도(지면 위 m)별 속도 한도: 300m 아래는 1000km/h, 위로 갈수록 늘어 1200m에서 마하 3.
// 높이 날면 근거리 상세 청크가 덜 필요하고 원거리 HLOD로 보이므로 스트리밍이 따라온다(측정은 커밋 메시지 참고).
export const capAt = agl => {
  const h = Number.isFinite(agl) ? Mx(0, agl) : 0;
  return h <= 300 ? FLY_MAX : Mn(FLY_TOP, FLY_MAX + (FLY_TOP - FLY_MAX) * (h - 300) / 900);
};

// Roof and wall queries share a 700 m range above the local surface.
// A pilot approaching a building in Hyesan can already be above 700 m.
export const withinRoofRange = (y, surface) => y < 700 + Mx(0, surface);

export function createAutoFly(coll, heightAt) {
  let dest = null, probeT = 0, obst = 0, land = 0, fixed = false;
  const hAt = (x, z) => { const h = heightAt?.(x, z); return Number.isFinite(h) ? h : 0; };
  const topAt = (x, z, pad = 18) => {
    let t = hAt(x, z), r = coll?.roofAt?.(x, z, 1e5); if (Number.isFinite(r) && r > t) t = r;
    for (const b of coll?.extra || []) if (b.top > t && x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad) t = b.top;
    return t;
  };
  return {
    get on() { return !!dest; },
    get dest() { return dest; },
    start(d) {
      if (!d || !Number.isFinite(d.x) || !Number.isFinite(d.z)) { dest = null; return; }
      dest = { ...d }; probeT = 0; fixed = false;
    },
    stop() { dest = null; },
    // P 위치에서 원하는 속도를 out에 쓴다. 도착하면 true.
    step(dt, P, out) {
      if (!dest || !P || !Number.isFinite(P.x + P.y + P.z)) { out?.set?.(0, 0, 0); return false; }
      const dt0 = Mn(.1, Mx(0, Number.isFinite(dt) ? dt : 0));
      // 목적지가 보통 건물이면 옥상에 내리고, 80m 넘는 탑,초고층이면 주변 낮은 땅(4m 이하)으로 착륙점을 옮긴다(근거리 충돌 데이터가 들어온 뒤 한 번).
      const ps = dest.pass; // 명소 투어: 내리지 않고 꼭대기 35m 위로 지나가며 500km/h로 관광
      if (!ps && !fixed && Mh(dest.x - P.x, dest.z - P.z) < 450) {
        fixed = true;
        const hi = (x, z) => topAt(x, z, 0) - hAt(x, z);
        if (hi(dest.x, dest.z) > 80) out: for (const r of [45, 75, 110, 150, 200]) for (let a = 0; a < 6.28; a += .785) {
          const x = dest.x + Math.cos(a) * r, z = dest.z + Math.sin(a) * r;
          if (hi(x, z) < 4) { dest.x = x; dest.z = z; break out; }
        }
        probeT = 0;
      }
      const dx = dest.x - P.x, dz = dest.z - P.z, d = Mh(dx, dz), ux = d > .01 ? dx / d : 0, uz = d > .01 ? dz / d : 0;
      const gNow = hAt(P.x, P.z), agl = Mx(0, P.y - gNow), far = !ps && d > 8e3, V = Mn(ps ? 140 : capAt(agl), d * .45 + Mn(d, 4) + (ps ? 25 : 0));
      if ((probeT -= dt0) <= 0) {
        probeT = .25; obst = gNow;
        const L = Mn(d - 12, V * 3 + 80);
        for (let s = 20; s <= L; s += Mx(25, L / 8)) for (const o of [-14, 0, 14]) obst = Mx(obst, topAt(P.x + ux * s - uz * o, P.z + uz * s + ux * o));
        land = topAt(dest.x, dest.z, 0);
      }
      const near = d < 140, cruise = Mx(obst + 45, gNow + (far ? 1250 : 90 + Mn(V, FLY_MAX) * .35)); // 8km 넘게 남으면 1250m로 올라 마하 3 순항
      const T = ps ? Mx(cruise * (near ? 0 : 1), land + 35, obst + 25) : near ? (d < 30 ? land : Mx(land, obst + 8)) : cruise, dy = T - P.y;
      // 장애물(한라산, 지리산 등 고지대 포함)보다 낮으면 앞으로 덜 가고 먼저 올라간다.
      const k = near ? 1 : Mn(1, Mx(.08, (P.y - obst) / 35));
      let vy = Mx(-Mx(45, agl * .15), Mn(agl > 300 || dy > 60 ? 180 : 70, dy * (near ? 1.6 : 1.1)));
      if (!near && P.y < obst + 20) vy = Mx(vy, Mn(180, (obst + 45 - P.y) * 1.5));
      if (dt0 > 0 && vy < 0) {
        const floorY = gNow + (near && d < 30 ? 0 : 15);
        if (P.y + vy * dt0 < floorY) vy = Mx(0, (floorY - P.y) / dt0);
      }
      out.set(ux * V * k, vy, uz * V * k);
      const lim = Mx(FLY_MAX, capAt(agl)); if (out.length() > lim) out.setLength(lim);
      return ps ? d < 40 : d < 3 && P.y - land < 1.6;
    },
  };
}

// Shared suit movement. One step per simulation tick. Scratch vectors and
// the result live for the flight session, independent of the display.
export function createFlightStep(st, velVec, coll, heightAt, coverAt, surfaceAt, clampW) {
  const { sin: Ms, cos: Mc, atan2: Mat } = Math;
  const P = st.pos, _fD = P.clone(), _fR = P.clone(), _fW = P.clone();
  const frame = { arrived: false, land: null, skim: null, speed: 0 };
  let flyBoost = 0;
  return (dt, [fwd, side, boost, upd], agl, autoFly) => {
    // Shift uses the same altitude limit and acceleration for manual and
    // automatic flight. Autopilot supplies its own desired velocity.
    flyBoost = boost ? Mn(capAt(agl), (flyBoost || 140) + dt * (flyBoost < FLY_MAX ? 46 : 160)) : 0;
    frame.land = frame.skim = null;
    frame.speed = 0;
    frame.arrived = false;
    if (autoFly?.on) {
      if (autoFly.step(dt, P, _fW)) { frame.arrived = true; return frame; }
    } else {
      const cp = Mc(st.camPitch), sp = flyBoost || 40;
      _fD.set(-Ms(st.camYaw) * cp, -Ms(st.camPitch), -Mc(st.camYaw) * cp); _fR.set(Mc(st.camYaw), 0, -Ms(st.camYaw));
      _fW.set(0, upd, 0).addScaledVector(_fD, fwd).addScaledVector(_fR, side);
      if (_fW.lengthSq() > 0) _fW.normalize().multiplyScalar(sp);
    }
    st.flyVel.lerp(_fW, Mn(1, dt * 3));
    _fD.copy(P);
    const pY = P.y; P.addScaledVector(st.flyVel, dt); velVec.copy(st.flyVel);
    // 바닥: 땅, 다리, 한강 수면(3.55m), 옥상. 내려가는 키(C)로 천천히 닿으면 그 자리에 착지(옥상 포함).
    let g0 = surfaceAt(P.x, P.z, pY, 1.2);
    const nearSkyline = withinRoofRange(P.y, g0);
    if (nearSkyline && coll.slideFlight?.(_fD, P, st.flyVel, dt)) {
      velVec.copy(st.flyVel);
      g0 = surfaceAt(P.x, P.z, pY, 1.2);
    }
    const wet = coverAt(P.x, P.z) === 3;
    const rf = nearSkyline ? coll.roofAt(P.x, P.z, pY, .4) : -1e9;
    const g = Mx(g0, wet ? 3.55 : g0, rf), hv0 = Mh(st.flyVel.x, st.flyVel.z);
    if (P.y < g + 1) {
      P.y = g + 1; if (st.flyVel.y < 0) st.flyVel.y = 0;
      if (upd < 0 && hv0 < 14 && !autoFly?.on && !wet) { frame.land = g - heightAt(P.x, P.z); return frame; }
    }
    frame.skim = wet && P.y - g < 7 && hv0 > 12 ? g : null;
    const cl = coll.roadCeilAt(P.x, P.z, pY - 1, P.y + .8); if (P.y + .8 > cl) { P.y = Mx(g + 1, cl - .8); if (st.flyVel.y > 0) st.flyVel.y = 0; }
    if (nearSkyline) coll.push(P, .6, P.y);
    P.y = Mn(P.y, Mx(2500, g + 500)); clampW(P);
    frame.speed = Mh(st.flyVel.x, st.flyVel.z);
    if (frame.speed > 1) st.yaw = Mat(st.flyVel.x, st.flyVel.z);
    return frame;
  };
}
