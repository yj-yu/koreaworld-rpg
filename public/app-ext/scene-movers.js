// 움직이는 것들의 자리와 속도를 한곳에서 읽는다: 내가 모는(또는 탄) 항공기, 열차, 건널목, 배, 농기계, 부두 장비, 서 있는 여객기.
// 소리(sfx/world-sounds.js)와 시각 효과(app-ext/vehicle-fx.js)가 같은 값을 쓴다. 아무것도 움직이지 않고 읽기만 한다.
// 앞 방향은 모두 (fx, fz) 단위 벡터다(모는 비행기와 승객 비행기는 yaw 약속이 서로 반대라 여기서 맞춘다).
const { hypot, sin, cos, min, max } = Math, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

// 배: 묶음 이름, 길이와 폭(m), 뱃머리 축(0 이면 로컬 +x, 1 이면 +z), 앞뒤가 같은 배. 치수는 traffic-ext/boat-models.js
export const BOATS = {
  'hangang-boats': { kind: 'riverBus', len: 35, wid: 9.5 }, 'hangang-bus-aboard': { kind: 'riverBus', len: 35, wid: 9.5 }, 'hangang-cruiser': { kind: 'cruiser', len: 66, wid: 13.8 }, 'hangang-cruiser-aboard': { kind: 'cruiser', len: 66, wid: 13.8 },
  'regional-car-ferries': { kind: 'ferry', len: 40, wid: 11 },
};
const WORK = { 'farm-vehicles': 'tractor', 'harbour-yard-vehicles': 'yard' };
const JUMP = 60; // 한 번에 이보다 멀리 옮겨지면 순간이동으로 보고 속도를 0으로

// 추력 0..1 (추정): 가속하면 크게, 순항은 중간, 땅에서 굴러가면 공회전, 착륙해서 빠르게 줄이는 동안은 역추진
export function jetThrust({ speed = 0, acc = 0, air = false, climb = 0 } = {}) {
  if (!air) return acc > .5 ? 1 : acc < -3 && speed > 25 ? .6 : speed > 1 ? .12 : .04;
  return clamp(.45 + acc * .07 + climb * .03, .2, 1);
}
// 승객으로 탄 비행기의 단계별 추력(service.js 의 stage). 조종사가 모는 동안(manual)은 위 식
export const STAGE_THRUST = { release: .04, push: .04, taxi: .14, roll: 1, climb: .95, cruise: .5, approach: .38, land: .55, arrive: .12, dock: .04 };

export function createMovers(G = () => globalThis.__game) {
  const out = { craft: null, trains: [], crossings: [], boats: [], ships: [], work: [], jets: [] };
  let last = NaN, found = new Map(), lookAt = -1e9, prev = null, touch = 0;
  const seen = new Map(); // 묶음 이름 → 지난 자리들

  function craft(g, dt) {
    const st = g.st, ride = st.airRide, drv = st.mode === 'drive' && g.fleet?.isAircraft && st.car, spec = drv && g.fleet.currentSpec;
    if (!ride && !drv) { prev = null; return null; }
    const P = drv ? st.car.pos : st.pos, yaw = drv ? st.car.yaw : st.yaw, s = drv ? -1 : 1, V = g.velVec || { x: 0, y: 0, z: 0 };
    const id = ride ? 'airliner' : g.fleet.currentId, ground = g.heightAt?.(P.x, P.z) ?? P.y, agl = P.y - ground, air = agl > .35;
    const speed = drv ? st.car.speed || 0 : hypot(V.x, V.z), same = prev && prev.id === id && hypot(P.x - prev.x, P.z - prev.z) < JUMP;
    const acc = same && dt > 0 ? prev.acc + ((speed - prev.speed) / dt - prev.acc) * min(1, dt * 5) : 0;
    const top = same && air ? max(prev.top, agl) : air ? agl : same ? prev.top : 0; // 이번에 떠 있는 동안의 최고 높이
    const gear = ride ? !/cruise/.test(ride.stage) && agl < 32 : agl < 25;
    const c = { id, kind: id === 'airliner' ? 'jet' : spec?.kind === 'heli' ? 'heli' : 'plane', ride: !!ride, stage: ride?.stage, x: P.x, y: P.y, z: P.z, fx: s * sin(yaw), fz: s * cos(yaw), speed, acc, agl, air, top,
      climb: V.y || 0, pitch: (drv ? st.car.pitch : 0) || 0, roll: (drv ? st.car.roll : 0) || 0, gear,
      // 이 화면에 일어난 일: 바퀴가 닿음(2 m 넘게 떴다가), 착륙 장치가 움직임
      landed: !!(same && !air && prev.air && prev.top > 2), gearMove: !!(same && prev.gear !== gear), touch };
    c.thrust = ride && ride.stage in STAGE_THRUST ? STAGE_THRUST[ride.stage] : jetThrust({ speed: Math.abs(speed), acc, air, climb: c.climb });
    if (c.landed) { c.touch = ++touch; c.top = 0; }
    return (prev = c);
  }

  // 열차: 앞머리와 가장 가까운 칸
  const at = (r, s) => {
    const D = r.D, n = D.length; s = max(0, min(r.L, s)); let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (D[m] <= s) lo = m; else hi = m; }
    const a = r.pts[lo], b = r.pts[hi], f = (s - D[lo]) / ((D[hi] - D[lo]) || 1);
    return [a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f, a[1] + (b[1] - a[1]) * f];
  };
  const trainAt = (t, L) => {
    const pos = u => at(t.r, t.dir > 0 ? u : t.r.L - u), on = u => u >= 0 && u <= t.r.L, h = pos(t.u);
    let d = 1e9;
    for (let o = 0; o <= t.len; o += 20) if (on(t.u - o)) { const p = pos(t.u - o); d = min(d, hypot(p[0] - L.x, p[2] - L.z)); }
    const b = pos(t.u - 8), l = hypot(h[0] - b[0], h[2] - b[2]) || 1;
    // 기관차 굴뚝은 앞머리에서 9 m 뒤
    const e = pos(t.u - 9), T = { ref: t, kind: t.kind, diesel: t.kind === 'mugunghwa' || t.kind === 'freight', v: t.v, vmax: t.vmax, dwell: t.dwell > 0, stopping: false, d, x: e[0], y: e[1], z: e[2], fx: (h[0] - b[0]) / l, fz: (h[2] - b[2]) / l, headOn: on(t.u - 9), hd: hypot(h[0] - L.x, h[2] - L.z) };
    return T;
  };

  // 인스턴스 묶음의 자리(행렬의 이동 성분)와, 지난번 같은 번호와의 차이로 낸 속도
  const e = i => 16 * i;
  function instances(name, m, from, to, dt, put) {
    let old = seen.get(name); if (!old) seen.set(name, old = []);
    const A = m.instanceMatrix.array;
    for (let i = from; i < to; i++) {
      const o = e(i), x = A[o + 12], y = A[o + 13], z = A[o + 14], p = old[i], dx = p ? x - p.x : 0, dz = p ? z - p.z : 0, l = hypot(dx, dz), ok = p && dt > 0 && l < JUMP && l / dt < 60;
      const v = ok ? p.v + (l / dt - p.v) * min(1, dt * 6) : 0, q = { x, y, z, v, fx: p?.fx || 0, fz: p?.fz || 0, moved: !!p && l < JUMP };
      if (ok && l > 1e-4) { q.fx = dx / l; q.fz = dz / l; }
      old[i] = q; put(q, i);
    }
    old.length = to;
  }

  // 항구의 정기선과 큰 유람선(harbours/runtime.js가 움직인다). 물보라는 제 모듈이 그리므로 boats와 따로 둔다
  const sailed = new Map();
  function ships(g, dt, L) {
    const list = g.portBoats?.sailing?.().map(o => ({ ...o, kind: 'coastal' })) || [], C = g.cruise; if (C?.shown) list.push({ id: 'cruise', kind: 'cruise', x: C.at.x, y: 0, z: C.at.z });
    out.ships = list.filter(o => hypot(o.x - L.x, o.z - L.z) < 1500); for (const o of out.ships) { const p = sailed.get(o.id), l = p ? hypot(o.x - p.x, o.z - p.z) : 0; o.v = p && dt > 0 && l < JUMP ? p.v + (l / dt - p.v) * min(1, dt * 2) : 0; }
    sailed.clear(); for (const o of out.ships) sailed.set(o.id, o);
  }

  // now 밀리초. 같은 화면에서 두 번 부르면 처음 값을 그대로 돌려준다
  function update(now, L) {
    const g = G(); if (!g?.st) return out;
    if (now - last < 4) return out;
    const dt = Number.isFinite(last) ? min(.25, (now - last) / 1e3) : 0; last = now;
    L ||= g.st.mode === 'drive' && g.st.car?.pos ? g.st.car.pos : g.st.pos;
    if (!L) return out;
    if (now - lookAt > 2000) { // 묶음은 장면 바로 아래에 있다. 2초에 한 번만 찾는다
      lookAt = now; found = new Map();
      for (const o of g.scene?.children || []) if (o.isInstancedMesh && (BOATS[o.name] || WORK[o.name])) found.set(o.name, o);
      for (const o of g.hanWater?.boats?.groups || []) found.set(o.name, o); // one mesh for all of them, so their places come as lists
      out.jets = g.streamer?.collider?.airport?.parked || [];
    }
    out.craft = craft(g, dt);
    const api = g.scene?.userData?.trainsApi?.();
    out.trains = (api?.all || api?.trains || []).map(t => trainAt(t, L));
    out.crossings = (api?.crossings?.list || []).filter(c => c.on);
    out.boats = []; out.work = []; ships(g, dt, L);
    if ((g.st.mode === 'drive' || g.fleet?.sea?.crew) && g.fleet?.isBoat && !g.st.car.wrecked) { // 내가 몰거나 선원이 모는 어선(fleet-boat.js)
      const c = g.st.car; out.boats.push({ id: 'mine', kind: 'fishing', len: 11.4, wid: 3.56, x: c.pos.x, y: c.pos.y, z: c.pos.z, v: Math.abs(c.speed || 0), fx: -sin(c.yaw), fz: -cos(c.yaw), moved: true });
    }
    for (const [name, m] of found) {
      const B = BOATS[name];
      if (B) instances(name, m, 0, m.count, dt, (q, i) => out.boats.push(Object.assign(q, B, { id: name + i })));
      else {
        // 농기계는 세워 둔 것이 앞, 움직이는 트랙터가 뒤에 놓인다(farm-vehicles.js shown[2])
        const from = name === 'farm-vehicles' ? max(0, m.count - (g.farmVehicles?.shown?.[2] || 0)) : 0;
        instances(name, m, from, m.count, dt, (q, i) => { if (hypot(q.x - L.x, q.z - L.z) < 400) out.work.push(Object.assign(q, { kind: WORK[name], id: name + i })); });
      }
    }
    return out;
  }
  return { update, out };
}
// 소리와 효과가 같이 쓰는 하나
export const movers = () => (globalThis.__koopMovers ||= createMovers());
