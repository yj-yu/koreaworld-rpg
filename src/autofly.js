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
  let dest = null, probeT = 0, obst = 0, land = 0, fixed = false, wait = 0;
  const hAt = (x, z) => { const h = heightAt?.(x, z); return Number.isFinite(h) ? h : 0; };
  // The city keeps some 24,000 extra boxes. One look ahead asks for up to 70 places, so pick the boxes along the way first.
  let few = null;
  const around = (ax, az, bx, bz, r) => {
    const all = coll?.extra || [], x0 = Mn(ax, bx) - r, x1 = Mx(ax, bx) + r, z0 = Mn(az, bz) - r, z1 = Mx(az, bz) + r;
    few = [];
    for (let i = 0; i < all.length; i++) { const b = all[i]; if (b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1) few.push(b); }
  };
  const topAt = (x, z, pad = 18) => {
    let t = hAt(x, z);
    // Infinity also finds buildings with a cut interior, which 1e5 skips.
    for (const y of [1e5, Infinity]) { const r = coll?.roofAt?.(x, z, y); if (Number.isFinite(r) && r > t) t = r; }
    // The bounding box of a rotated hall can cover the open plaza. On
    // the final descent only, use the actual ground footprints. Keep the
    // roofs above and the padded clearance along the whole flight.
    if (!pad && dest.apron && dest.x === x && dest.z === z && coll?.hits?.(dest,.36,null) === false) return t;
    for (const b of few) if (b.top > t && x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad) t = b.top;
    return t;
  };
  return {
    get on() { return !!dest; },
    get dest() { return dest; },
    start(d) {
      if (!d || !Number.isFinite(d.x) || !Number.isFinite(d.z)) { dest = null; return; }
      dest = { ...d }; probeT = wait = 0; fixed = false;
    },
    stop() { dest = null; },
    // Over the destination, whatever is under it: water, a bridge deck or an elevated road lies above the ground that step() aims at.
    // A spot that walls keep out of reach for 15 s counts too, so the flight always ends on what is below.
    above: P => !!dest && !dest.pass && (wait > 15 || Mh(dest.x - P.x, dest.z - P.z) < 3),
    // P 위치에서 원하는 속도를 out에 쓴다. 도착하면 true.
    step(dt, P, out) {
      if (!dest || !P || !Number.isFinite(P.x + P.y + P.z)) { out?.set?.(0, 0, 0); return false; }
      const dt0 = Mn(.1, Mx(0, Number.isFinite(dt) ? dt : 0));
      // 목적지가 보통 건물이면 옥상에 내리고, 80m 넘는 탑,초고층이면 주변 낮은 땅(4m 이하)으로 착륙점을 옮긴다(근거리 충돌 데이터가 들어온 뒤 한 번).
      const ps = dest.pass; // 명소 투어: 내리지 않고 꼭대기 35m 위로 지나가며 500km/h로 관광
      if (!ps && !fixed && Mh(dest.x - P.x, dest.z - P.z) < 450) {
        fixed = true; around(dest.x, dest.z, dest.x, dest.z, 200);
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
        const L = Mn(d - 12, V * 3 + 80), reach = Mx(d < 32 ? d : 0, L);
        around(P.x, P.z, P.x + ux * reach, P.z + uz * reach, 34);
        for (let s = 20; s <= L; s += Mx(25, L / 8)) for (const o of [-14, 0, 14]) obst = Mx(obst, topAt(P.x + ux * s - uz * o, P.z + uz * s + ux * o));
        // The last 32 m: stay above every roof and wall on the way, then go straight down over the spot.
        if (d < 32) for (let s = 0; s <= d; s += 3) for (const o of [-1.5, 0, 1.5]) obst = Mx(obst, topAt(P.x + ux * s - uz * o, P.z + uz * s + ux * o, 2));
        around(dest.x, dest.z, dest.x, dest.z, 1); land = topAt(dest.x, dest.z, 0); few = null;
      }
      const near = d < 140, cruise = Mx(obst + 45, gNow + (far ? 1250 : 90 + Mn(V, FLY_MAX) * .35)); // 8km 넘게 남으면 1250m로 올라 마하 3 순항
      if (!ps && d < 30) wait += dt0;
      const T = ps ? Mx(cruise * (near ? 0 : 1), land + 35, obst + 25) : near ? (wait > 15 ? gNow : d < 1.5 ? land : d < 30 ? Mx(land, obst) + 3 : Mx(land, obst + 8)) : cruise, dy = T - P.y;
      // 장애물(한라산, 지리산 등 고지대 포함)보다 낮으면 앞으로 덜 가고 먼저 올라간다.
      const k = near ? (d < 30 && d > 1.5 && wait < 15 && P.y < obst + .5 ? .15 : 1) : Mn(1, Mx(.08, (P.y - obst) / 35));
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

// Camera pitch (rad) up to which the flight stays level, and the fastest fall of a landing with force (m/s).
export const LEVEL = .25, SLAM = 55;

// Shared suit movement. One step per simulation tick. Scratch vectors and
// the result live for the flight session, independent of the display.
// The suit has weight: thrusters can only change the velocity so fast, so it
// swings wide in a fast turn, glides on when the keys are released and needs
// room to stop. The limits (up to about 20 g) are game licence, a pilot takes
// about 9 g for a few seconds. The result also carries the attitude that
// belongs to the motion. Both clients draw it, the web one adds the camera.
export function createFlightStep(st, velVec, coll, heightAt, coverAt, surfaceAt, clampW) {
  const { sin: Ms, cos: Mc, atan2: Mat, exp: Me, abs: Ma, PI } = Math;
  const P = st.pos, _fD = P.clone(), _fR = P.clone(), _fW = P.clone(), V0 = P.clone();
  // tilt: lean from upright towards the line of flight, bank: roll to the right (rad). acc: felt acceleration (m/s2), smoothed.
  // hit also has the way the wall faces (nx, nz). shock: 1 right after a hard blow, back to 0 while the pilot regains control.
  // thrust: 0 to 1. h: metres above what is below. clear: gap the hover keeps, 0 while standing. hit, touch: speed lost this step to a wall, to the ground.
  const frame = { arrived: false, land: null, skim: null, speed: 0, tilt: 0, bank: 0, thrust: 0, steer: 0, h: 1e3, clear: 1, hit: 0, nx: 0, nz: 0, shock: 0, touch: 0, wet: false, acc: P.clone().set(0, 0, 0),
    // run: speed over the ground at the landing. wind: set by the caller, m/s towards x and z. gust: what the air does to the suit now, m/s.
    run: 0, wind: { x: 0, z: 0 }, gust: P.clone().set(0, 0, 0) };
  st.flight = frame;
  let flyBoost = 0;
  const ease = (dt, k) => 1 - Me(-dt * k);
  let clock = 0, look = 0, mean = 1, rough = .25, meanTo = 1, roughTo = .25, slowX = 0, slowZ = 0, dip = 0, calmed = false, still = false;
  let along = 0, turnFor = 0;
  const spot = P.clone(), pull = P.clone();

  // Wind between towers (estimate): calm but rough behind a tower, faster along a street with
  // walls on both sides. The suit holds itself against steady wind, so only changes push:
  // the shove on leaving the shelter of a corner, and the unrest of the air.
  function gusts(dt, skyline, hover) {
    const w = frame.wind, g = frame.gust, s = Mh(w.x, w.z);
    if (!(s > .5)) { g.set(0, 0, 0); calmed = false; return; }
    clock += dt;
    if ((look -= dt) <= 0) {
      look = .12;
      const ux = w.x / s, uz = w.z / s, keep = coll.lastRoof;
      const wall = (x, z) => skyline && [9, 24].some(r => coll.roofAt(P.x + x * r, P.z + z * r, 1e5) > P.y + 2);
      const from = wall(-ux, -uz), left = wall(uz, -ux), right = wall(-uz, ux), some = from || left || right;
      coll.lastRoof = keep;
      meanTo = from ? .2 : left && right ? 1.7 : some ? 1.3 : 1; roughTo = some ? .55 : .22;
    }
    const k = ease(dt, 4), high = 1 + .6 * Mn(1, frame.h / 150);
    mean += (meanTo - mean) * k; rough += (roughTo - rough) * k;
    const a = high * (mean + rough * (Ms(clock * 1.9) + .6 * Ms(clock * 4.3 + 1))), b = high * rough * (Ms(clock * 1.3 + 2) + .5 * Ms(clock * 3.7));
    const x = w.x * a - w.z * b, z = w.z * a + w.x * b, e = calmed ? ease(dt, .8) : 1; calmed = true;
    slowX += (x - slowX) * e; slowZ += (z - slowZ) * e;
    // The last metres above a roof are the pilot's own.
    const f = Mn(1, frame.h / 8);
    g.set((x - slowX) * f, high * s * rough * .5 * Ms(clock * 2.7 + 4) * f, (z - slowZ) * f);
    st.flyVel.addScaledVector(g, Mn(1, dt * 1.6));
    // Left alone in the air the suit returns to its place.
    if (!hover || st.flyVel.lengthSq() > 64) still = false;
    else if (!still) { still = true; spot.copy(P); }
    else st.flyVel.addScaledVector(pull.copy(spot).sub(P).clampLength(0, 6), dt * .9);
  }

  // A wall gives back a little of the speed into it (estimate) and drags on the rest.
  // A blow leaves the thrusters without grip for a moment. Meeting the wall at a slant
  // the pilot turns along it instead of staring at it. Head on, nothing turns.
  function strike(dx, dz, fwd, side) {
    const v = st.flyVel, hit = frame.hit, nx = frame.nx = dx / hit, nz = frame.nz = dz / hit, s = Mh(v.x, v.z);
    const k = s > .1 ? 1 - Mn(.5, .25 * hit / s) : 1;
    v.x *= k; v.z *= k;
    if (fwd > 0 && s > .5 * hit && s > 3) {
      const to = Mat(-(v.x / s / k + nx * .1), -(v.z / s / k + nz * .1)), d = to - st.camYaw;
      if (side * Mat(Ms(d), Mc(d)) <= 0) { along = to; turnFor = .7; }
    }
    if (hit > 4) {
      const back = Mn(9, hit * .22);
      v.x += nx * back; v.z += nz * back;
      frame.shock = Mx(frame.shock, Mn(1, hit / 45));
    }
  }

  // Attitude from the motion. dV: change of velocity in this step.
  function attitude(dt, manual, back) {
    const v = st.flyVel, A = frame.acc, s = v.length(), hv = Mh(v.x, v.z), k = ease(dt, 9), i = dt > 0 ? 1 / dt : 0;
    A.x += ((v.x - V0.x) * i - A.x) * k; A.y += ((v.y - V0.y) * i - A.y) * k; A.z += ((v.z - V0.z) * i - A.z) * k;
    const ux = hv > .5 ? v.x / hv : 0, uz = hv > .5 ? v.z / hv : 0;
    const along = A.x * ux + A.z * uz, right = A.z * ux - A.x * uz;
    // Lying flat along the line of flight at speed, upright when slow. Braking swings the feet forward.
    const flat = Mn(1, hv / 34), rise = Mat(v.y, Mx(hv, 1e-3));
    const tilt = flat * flat * (3 - 2 * flat) * Mx(.1, PI / 2 - .16 - rise * .9) + Mx(-.95, Mn(.3, along * (along < 0 ? .014 : .008))) - .45 * frame.shock;
    frame.tilt += (Mx(-.5, Mn(2.6, tilt)) - frame.tilt) * ease(dt, 5);
    const bank = Mat(right, 9.81 * 2.4) * Mn(1, hv / 20) + (frame.nz * ux - frame.nx * uz) * frame.shock * .8;
    frame.bank += (Mx(-1.2, Mn(1.2, bank)) - frame.bank) * ease(dt, 6);
    const push = .24 + .5 * Mn(1, s / FLY_MAX) + Mx(0, along) / 110 + Mx(0, A.y) / 120 + Ma(right) / 500 - Mx(0, -along) / 160;
    frame.thrust += (Mx(.08, Mn(1, push)) - frame.thrust) * ease(dt, 10);
    if (hv > 1 || back) {
      const to = back && hv < 25 ? st.camYaw + PI : hv > 1 ? Mat(v.x, v.z) : st.yaw, d = to - st.yaw;
      st.yaw = Number.isFinite(d) ? st.yaw + Mat(Ms(d), Mc(d)) * (manual ? ease(dt, 9) : 1) : to;
    }
  }
  return (dt, [fwd, side, boost, upd], agl, autoFly) => {
    // Shift uses the same altitude limit and acceleration for manual and
    // automatic flight. Autopilot supplies its own desired velocity.
    const cap = capAt(agl), ramp = flyBoost < FLY_MAX ? 46 : 160, v = st.flyVel;
    flyBoost = boost ? Mn(cap, (flyBoost || 140) + dt * ramp) : 0;
    frame.land = frame.skim = null;
    frame.speed = frame.hit = frame.touch = 0;
    frame.arrived = false; frame.run = 0;
    frame.shock = Mx(0, frame.shock - dt / .9);
    V0.copy(v);
    const manual = !autoFly?.on, s = v.length();
    if (!manual) {
      frame.steer = 0;
      if (autoFly.step(dt, P, _fW)) { frame.arrived = true; return frame; }
      v.lerp(_fW, Mn(1, dt * 3));
    } else {
      // Left and right turn the flight while going forward, and slide sideways when slow.
      const on = fwd > 0 ? Mx(0, Mn(1, (s - 12) / 25)) : 0, lat = 45 + .62 * s;
      frame.steer += (side * on - frame.steer) * ease(dt, 5);
      if (Ma(frame.steer) > 1e-3) st.camYaw -= frame.steer * Mn(1.15, .75 * lat / Mx(s, 1)) * dt;
      if (turnFor > 0) {
        turnFor -= dt;
        const d = along - st.camYaw, a = Mat(Ms(d), Mc(d));
        if (fwd > 0 && side * a <= 0) st.camYaw += a * ease(dt, 5); else turnFor = 0;
      }
      // The camera looks down a little from behind. Up to there the flight stays level, below it dives.
      const p = st.camPitch, aim = p > 0 ? Mx(0, p - LEVEL) * 1.24 : p, cp = Mc(aim), sp = flyBoost || 40;
      // A stick gives parts of full speed. Turning keeps the speed the stick asks for.
      const mag = Mn(1, Mx(Ma(upd), Mh(fwd, side))), go = fwd > 0 ? fwd + (mag - fwd) * on : fwd;
      _fD.set(-Ms(st.camYaw) * cp, -Ms(aim), -Mc(st.camYaw) * cp); _fR.set(Mc(st.camYaw), 0, -Ms(st.camYaw));
      _fW.set(0, upd, 0).addScaledVector(_fD, go).addScaledVector(_fR, side * (1 - .85 * on));
      // Pulling back at speed is an air brake first, a way backwards only when slow.
      const air = fwd < 0 && s > 14, any = !air && _fW.lengthSq() > 0;
      if (air) _fW.set(0, 0, 0);
      if (any) {
        // Height is speed: a dive gains, a climb costs.
        _fW.normalize(); _fW.multiplyScalar(Mn(cap, sp * mag * (1 - .2 * _fW.y)));
        // Forward and down close to the ground is a landing on the run.
        if (upd < 0 && fwd > 0 && !boost && frame.h < 12) { const q = Mn(1, 11 / Mx(Mh(_fW.x, _fW.z), 1)); _fW.x *= q; _fW.z *= q; _fW.y = Mx(_fW.y, -2.5 - frame.h); }
        // Going down slows with the last metres, so the feet meet the roof softly.
        // With the boost held it does not: a landing with full force.
        if (upd < 0 && !fwd) _fW.y = Mx(_fW.y, boost ? -SLAM : -2.5 - 1.3 * Mx(0, frame.h));
      }
      // Split the wanted change along the line of flight and across it.
      if (s > 1) _fD.copy(v).multiplyScalar(1 / s); else if (any) _fD.copy(_fW).normalize(); else _fD.set(0, 1, 0);
      const a = _fW.dot(_fD) - v.dot(_fD);
      _fR.copy(_fW).sub(v).addScaledVector(_fD, -a);
      const brake = Mx(40 + .35 * s, boost ? 90 : 60), glide = 18 + .2 * s;
      let k = a * (upd < 0 && a < 0 ? 8 : 3), lim = a > 0 ? (boost ? Mx(75, ramp + 40) : 48) * (v.dot(_fW) < 0 ? 1.6 : 1) : air || any && _fW.dot(_fD) <= 0 || upd < 0 || s > cap * 1.02 ? brake : glide;
      if (a < 0 && !any && !air) k = a * 2.2;
      const grip = 1 - .85 * frame.shock;
      k = Mx(-lim, Mn(lim, k)) * dt * grip;
      v.addScaledVector(_fD, a > 0 ? Mn(a, k) : Mx(a, k));
      const c = _fR.length();
      if (c > 1e-6) v.addScaledVector(_fR, Mn(1, dt * grip * Mn(3.4, lat / c)));
      if (frame.h > 3) v.y -= 7 * frame.shock * dt;
      if (!any && v.lengthSq() < 1e-4) v.set(0, 0, 0);
    }
    gusts(dt, withinRoofRange(P.y, P.y - agl), manual && !fwd && !side && !upd);
    _fD.copy(P);
    const pY = P.y; P.addScaledVector(v, dt); velVec.copy(v);
    // 바닥: 땅, 다리, 한강 수면(3.55m), 옥상. 내려가는 키(C)로 천천히 닿으면 그 자리에 착지(옥상 포함).
    let g0 = surfaceAt(P.x, P.z, pY, 1.2);
    const nearSkyline = withinRoofRange(P.y, g0);
    const vx = v.x, vz = v.z;
    if (nearSkyline && coll.slideFlight?.(_fD, P, v, dt)) {
      frame.hit = Mh(vx - v.x, vz - v.z);
      if (manual && frame.hit > .01) strike(v.x - vx, v.z - vz, fwd, side);
      velVec.copy(v);
      g0 = surfaceAt(P.x, P.z, pY, 1.2);
    }
    const wet = frame.wet = coverAt(P.x, P.z) === 3;
    const rf = nearSkyline ? coll.roofAt(P.x, P.z, pY, .4) : -1e9;
    // The water below is where the swimmer finds it (public/swim/swim.js waterAt): the Han at 3.55 m over its bed, the sea, a lake or
    // another river where the ground height says. Every water used to be the Han: over the sea the suit could not come lower than
    // 4.5 m, rose 3 m in one frame at the waterline and trailed its spray through the air. Until that module is in, the Han's level.
    const sw = wet && globalThis.__game?.swim, wl = !wet ? g0 : sw?.waterAt ? sw.waterAt(P.x, P.z)?.S ?? g0 : 3.55;
    const g = Mx(g0, wl, rf), hv0 = Mh(v.x, v.z), landing = upd < 0 && hv0 < 14 && manual && !wet;
    // Kept down on the water for a moment, the suit goes in.
    dip = wet && manual && upd < 0 && hv0 < 14 && P.y < g + 1.05 ? dip + dt : 0;
    if (dip > .8) { dip = 0; frame.touch = 3; frame.run = hv0; frame.land = 0; P.y = g; frame.h = 0; return frame; }
    frame.clear = landing ? 0 : wet || !manual ? 1 : Mn(1, frame.clear + dt * 2);
    if (P.y < g + frame.clear) {
      P.y = g + frame.clear;
      if (v.y < 0) {
        frame.touch = -v.y; v.y = 0;
        // Boots and gauntlets drag over a dry surface.
        if (manual && !wet) { const k = Me(-dt * 1.5); v.x *= k; v.z *= k; }
      }
      if (autoFly?.on && autoFly.above(P)) { frame.arrived = true; frame.h = 0; return frame; }
      if (landing) { frame.run = hv0; frame.land = g - heightAt(P.x, P.z); frame.h = 0; return frame; }
    }
    frame.skim = wet && P.y - g < 7 && hv0 > 12 ? g : null;
    const cl = coll.roadCeilAt(P.x, P.z, pY - 1, P.y + .8); if (P.y + .8 > cl) { P.y = Mx(g + 1, cl - .8); if (v.y > 0) { frame.hit = Mx(frame.hit, v.y); v.y = 0; } }
    if (nearSkyline) coll.push(P, .6, P.y);
    const top = Mx(2500, g + 500); if (P.y > top) { P.y = top; if (v.y > 0) v.y = 0; }
    clampW(P);
    frame.h = P.y - g;
    frame.speed = Mh(v.x, v.z);
    attitude(dt, manual, manual && fwd < 0);
    return frame;
  };
}
