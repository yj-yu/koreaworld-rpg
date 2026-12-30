// 상금 레이스의 상대 차. 코스의 줄(data/racing-lines.json)을 따라 저마다 다른 솜씨로 달린다.
//   힘, 붙잡는 힘, 부스트는 플레이어의 차와 같은 표(app-ext/fleet-drive.js tune, 경기 배율)에서 나온다. 플레이어가 뒤처지거나 앞서도 빨라지거나 느려지지 않는다.
//   차체는 거리 교통의 차를 빌린다(ag.yard, 보복 운전 road-rage.js와 같은 자리): 같은 메시의 한 칸이라 그리기가 늘지 않고, 부딪힘, 찌그러짐, 그림자, 바퀴도 교통의 것 그대로다.
//   거리에 없는 로드스터만 메시 하나를 따로 그린다(field.mesh). 솜씨와 자리 지키기의 숫자는 추정이다. 시험: tests/race-rivals.mjs
import { tune, DRY } from '../app-ext/fleet-drive.js';
import { at, project, paces } from './line-math.js';
const { max, min, abs, sign, hypot, atan2, sin, cos, sqrt, round } = Math;

const GRIP = 1.35, POWER = 2.3, NITRO = .3, FAST = .75, BEND = .74;        // 경기 차의 배율(fleet-drive.js step race). NITRO: 부스트를 쓰는 시간의 몫. 다 쓰고 채우는 데 걸리는 시간으로는 37 %까지다. FAST: 부스트가 끝나고도 한동안 빠르므로 긴 직선의 빠르기는 이만큼 부스트 쪽에 가깝다. BEND: 줄을 그대로 따라가는 셈은 사람이 모는 것보다 굽은 데가 빠르므로 옆 힘을 이만큼만 쓴다(시험의 운전 모형과 견줘 맞춤)
export const SKILL = [.965, .945, .925, .905, .885]; // 낼 수 있는 빠르기에서 쓰는 몫, 빠른 상대부터
const GAP = 8, LANE = .27;                         // 출발 격자의 줄 간격(m), 옆자리(도로 폭의 몫)
export const HEAD = 24, NEAR = 12;                 // 출발선 앞 여유, 결승선에 닿았다고 치는 거리 (racing.js의 체크포인트 판정과 같다)

/** 이 차가 줄에서 낼 수 있는 힘 */
export function limits(spec) {
  const T = tune(spec), mu = DRY * 1.02 * T.mu * GRIP, boost = 1 + NITRO * .75;
  return { T, lat: mu * T.lat * BEND, brake: mu * .68, grip: mu * (T.drive === 'A' ? .92 : T.drive === 'F' ? .55 : .62), power: T.power * POWER * boost * (T.gears ? .86 : 1), pull: T.pull ? T.pull * POWER * boost : Infinity,
    top: spec.maxSpeed + FAST * (spec.boostSpeed * 1.08 - spec.maxSpeed), drag: T.drag };
}
/** 출발 격자의 자리 [줄 위의 m, 옆으로 m]. 0이 맨 앞, 플레이어는 맨 뒤 */
export const slot = (i, w) => [HEAD - (i >> 1) * GAP, (i % 2 ? 1 : -1) * min(3, w * LANE)];

/** 상대 차가 n대뿐일 때의 솜씨: 빠른 차부터 느린 차까지 고르게 */
export const skills = n => Array.from({ length: n }, (_, i) => SKILL[n > 1 ? round(i * (SKILL.length - 1) / (n - 1)) : 1]);

/** 화면 없이 도는 경주. T: line-math.js readLine, w: 출발 자리의 도로 폭, me: 플레이어 { s, lo, v } (여럿이면 배열)
 *  plan: 여럿이 함께할 때 모두의 화면에서 똑같이 도는 같은 경주. 사람을 피하느라 어긋난 차가 제 자리를 되찾는다 */
export function createField(T, spec, { w = 14, seed = 1, skill = SKILL, finish = T.L - 90, plan = null } = {}) {
  const q = {}, F = finish - NEAR, A = limits(spec), rnd = i => { const x = sin(seed * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x); };
  // 솜씨는 굽은 데의 빠르기, 제동, 가속에 모두 든다. 자리는 섞는다: 늘 같은 차가 앞에서 출발하지 않는다
  const order = skill.map((_, i) => i).sort((a, b) => rnd(a + 9) - rnd(b + 9));
  const cars = order.map((k, i) => {
    const [s, lo] = slot(i, w), f = skill[k] + (rnd(i) - .5) * .012, V = paces(T, { lat: A.lat * f * f, brake: A.brake * f, top: A.top * f });
    return { i, no: 0, f, V, s, lo, v: 0, want: lo, home: (rnd(i + 20) - .5) * 1.4, hint: 0, react: .15 + rnd(i + 3) * .3, time: null, x: 0, z: 0, tx: 0, tz: 1, k: 0, off: 0, dodge: 0, held: false };
  });
  { const used = new Set(); for (const c of cars) { let n = 2 + Math.floor(rnd(c.i + 40) * 97); while (used.has(n)) n = n % 98 + 2; used.add(n); c.no = n; } }
  const place = c => { at(T, c.s, q, c.hint); c.hint = q.i; c.x = q.x - q.tz * c.lo; c.z = q.z + q.tx * c.lo; c.tx = q.tx; c.tz = q.tz; c.k = q.k; c.room = q.r; };
  cars.forEach(place);
  /** 앞에 있는 차: 옆으로 비켜 지나거나, 자리가 없으면 뒤를 따른다 */
  function ahead(c, me) {
    let lim = Infinity, want = c.s < HEAD + 90 ? c.lo + (c.home - c.lo) * max(0, (c.s - HEAD) / 90) * .3 : c.home;
    const look = 9 + c.v * .75, all = me ? cars.concat(me) : cars;
    for (const o of all) {
      if (o === c || o.gone) continue; const d = o.s - c.s; if (d <= 0 || d > look || o.v > c.v + 1 && d > 9) continue;
      const side = o.lo - c.lo; if (abs(side) > 2.5) continue;
      const go = side > 0 ? -1 : 1, one = o.lo + go * 2.7, two = o.lo - go * 2.7, room = c.room + 1.2;
      if (abs(one) <= room) want = one; else if (abs(two) <= room) want = two;
      if (abs(side) < 2.15 && d < 6 + max(0, c.v - o.v) * 1.1) lim = min(lim, max(0, o.v + (d - 6.5) * 1.6)); // 아직 겹친다: 들이받지 않는다
    }
    // 나란히 달리는 차 쪽으로는 붙지 않는다. 길이 곧 좁아져 둘이 설 폭이 없으면 뒤의 차가 물러선다
    const tight = min(c.room, T.R[min(T.n - 1, c.hint + 4)], T.R[min(T.n - 1, c.hint + 8)]) < .3;
    for (const o of all) if (o !== c && !o.gone && abs(o.s - c.s) < 7) { const side = o.lo - c.lo; if (side > 0 || side === 0 && o.i > c.i) want = min(want, o.lo - 2.5); else want = max(want, o.lo + 2.5); if (tight && abs(side) < 2.6 && (o.s > c.s || o.s === c.s && o.i > c.i)) lim = min(lim, max(3, o.v - 5)); }
    return [lim, want];
  }
  let done = 0;
  /** dt초. t: 출발하고 지난 시간. 들이받혀 미끄러지는 차(held)는 멈춰 둔다 */
  function step(dt, t, me) {
    for (const c of cars) {
      if (c.held) continue;
      let [lim, want] = ahead(c, me); if (c.block) { lim = min(lim, c.block.v); want = c.block.lo ?? want; }
      const i = c.hint, V = c.V[i] + (c.V[min(T.n - 1, i + 1)] - c.V[i]) * max(0, min(1, (c.s - T.S[i]) / (T.S[min(T.n - 1, i + 1)] - T.S[i] || 1)));
      let goal = min(plan ? V * max(.85, min(1.18, 1 + (plan.cars[c.i].s - c.s) / 60)) : V, lim); if (t < c.react) goal = 0; if (c.out) { goal = 0; want = c.room * .9; }
      if (c.time != null) goal = min(goal, sqrt(max(0, 2 * c.stop * (T.L - 6 - c.slot * 11 - c.s)))); // 결승을 지나면 줄지어 선다
      const v = c.v, push = min(A.grip * c.f, A.pull, A.power / max(1, v)) * c.f - A.drag * v * v - .15;
      c.v = max(0, goal > v ? min(goal, v + push * dt) : max(goal, v - max(A.brake, (c.stop || 0) * 1.1) * dt));
      if (c.time != null) want = (c.slot % 2 ? 1 : -1) * c.room * .8;
      want = max(-c.room - 1.2, min(c.room + 1.2, want));
      const e = want - c.lo, side = min(2.6, c.v * .12); c.off += (max(-side, min(side, e * 1.4)) - c.off) * min(1, dt * 5); c.lo += c.off * dt;
      const s0 = c.s; c.s = min(T.L - .5, c.s + c.v * dt / max(.6, 1 - c.k * c.lo)); place(c);
      if (c.time == null && c.s >= F) { c.time = t - dt + dt * (F - s0) / max(1e-6, c.s - s0); c.slot = done++; c.stop = max(A.brake * .7, c.v * c.v / 2 / max(5, T.L - 8 - c.slot * 11 - c.s)); }
    }
  }
  return {
    cars, T, F, step, place, limits: A,
    /** 다른 데로 밀려난 차가 서 있는 자리에서 다시 달린다 */
    rejoin(c, x, z) { const p = project(T, x, z, c.hint); at(T, p.s, q, p.i); c.s = max(p.s, c.s - 30); c.hint = p.i; c.lo = max(-8, min(8, (x - q.x) * -q.tz + (z - q.z) * q.tx)); c.v = c.off = 0; place(c); },
    /** 플레이어의 자리를 줄 위의 값으로 */
    locate(me, x, z, v) { const p = project(T, x, z, me.hint || 0); at(T, p.s, q, p.i); me.hint = p.i; me.s = p.s; me.v = v; me.lo = (x - q.x) * -q.tz + (z - q.z) * q.tx; me.far = p.d; return me; },
    /** 플레이어의 등수: 1부터 */
    rank: s => 1 + cars.filter(c => c.time != null || c.s > s).length,
    /** 결승선을 아직 넘지 않은 차의 예상 기록: 남은 길을 제 솜씨로 */
    guess(c, t) { if (c.time != null) return c.time; let r = t, i = c.hint; for (let s = c.s; s < F && i < T.n - 1; i++) { const d = min(F, T.S[i + 1]) - s; r += d / max(8, c.V[i]); s += max(0, d); } return r; },
  };
}

/** 거리 교통에서 차체를 빌려 상대 차에 입힌다. c: dispatch.js street, kinds: 빌릴 차종, mesh: 따로 그리는 차 */
export function createBodies(c, field, kinds, mesh) {
  const own = new Map(), lent = []; let clock = 0, over = false, closed = null;
  const fits = a => kinds.includes(a.kind) && !a.em && !a.yard && !a.hl && !a.towed && !a.skid && !a.pursuit && !a.sch && !a.parked && !a.home && !a.unseated && a !== c.rider?.();
  const free = (ag, b) => { if (ag.yard === b) { ag.yard = null; ag.fr = 0; } ag.racing = false; ag.way = null; ag.sa = 0; if (ag.veil && mesh) c.veil(ag, false); };
  function drop(b, hide) { own.delete(b.car); const i = lent.indexOf(b); if (i >= 0) lent.splice(i, 1); const live = b.ag.spawnN === b.spawn; if (live) { free(b.ag, b); if (hide) c.hide(b.ag); } else { b.ag.racing = false; b.ag.way = null; if (b.ag.yard === b) b.ag.yard = null; } b.car.held = false; }
  /** 차 한 대에 차체를 준다. 교통이 그 길에 새로 놓은 차를 출발 자리로 옮긴다 */
  function borrow(car, px, pz) {
    const pool = c.agents.filter(fits).sort((a, b) => a.active - b.active || (b.active ? hypot(b.motion[4] - px, b.motion[6] - pz) - hypot(a.motion[4] - px, a.motion[6] - pz) : 0));
    const ag = pool.find(a => !a.active || c.canRetire(a, px, pz) || field.fresh); if (!ag) return false;
    const E = []; c.eachNear(car.x, car.z, e => { if (!e.dead && !e.ys && e.L > 12) E.push(e); }, 1);
    for (let k = 0; k < min(E.length, 24); k++) {
      const e = E[(k * 7 + car.i * 5) % E.length]; if (c.spawnAgent(ag, px, pz, 1, null, 0, [e, e.L * .5]) === false || !ag.active) continue;
      const b = { car, ag, spawn: ag.spawnN, y: NaN, look: 0, drive: null }; b.drive = (_, m, dt) => drive(b, m, dt);
      ag.yard = b; ag.fr = 1; ag.racing = true; ag.way = new Map(); ag.hl = null; ag.motion[2] = 0; ag.off = false; if (mesh) c.veil(ag, true);
      own.set(car, b); lent.push(b); put(b, ag.motion, 0); return true;
    }
    return false;
  }
  function put(b, m, dt) {
    const { car, ag } = b, y0 = Number.isFinite(b.y) ? b.y : c.ground(car.x, car.z) + 1, h = ag.len * .36, lean = car.off * .06;
    const tx = car.tx - car.tz * lean, tz = car.tz + car.tx * lean, l = hypot(tx, tz) || 1, ux = tx / l, uz = tz / l;
    const f = c.surf(car.x + ux * h, car.z + uz * h, y0), r = c.surf(car.x - ux * h, car.z - uz * h, y0), y = (f + r) / 2;
    b.y = dt && Number.isFinite(b.y) && abs(y - b.y) < 1.5 ? b.y + (y - b.y) * min(1, dt * 14) : y;
    m[1] = car.v; m[4] = car.x; m[5] = b.y; m[6] = car.z; m[7] = ux; m[8] = uz; m[9] = atan2(ux, uz); m[10] = -atan2(f - r, 2 * h); m[3] = 5;
    ag.sa = max(-.45, min(.45, car.k * -2.7)); ag.brk = car.v < (b.v ?? 0) - 4 * dt; b.v = car.v; c.draw(ag);
  }
  function drive(b, m, dt) {
    if (b.ag.spawnN !== b.spawn) { drop(b); return; } // 교통이 다른 데 다시 쓴 차
    if (!dt) return;
    if (b.over) { m[1] = max(0, m[1] - 6 * dt); m[4] += m[7] * m[1] * dt; m[6] += m[8] * m[1] * dt; c.draw(b.ag); return; }
    if (b.car.held) { b.car.held = false; b.y = m[5]; field.rejoin(b.car, m[4], m[6]); }
    put(b, m, dt);
  }
  return {
    lent,
    /** 매 프레임, 교통이 움직인 다음. P: 플레이어 자리 */
    update(P, dt) {
      clock -= dt;
      for (const b of [...lent]) {
        if (b.ag.spawnN !== b.spawn || !b.ag.active) { drop(b); continue; }
        if (b.ag.skid || b.ag.condition === 0) { b.car.held = true; if (b.ag.condition === 0) b.car.gone = true; }
        if ((b.look -= dt) <= 0 && !b.car.held) { b.look = .1; b.car.block = watch(b); }
      }
      if (over) { for (const b of [...lent]) { const m = b.ag.motion, d = hypot(m[4] - P.x, m[6] - P.z); if (d > 40 && c.canRetire(b.ag, P.x, P.z)) drop(b, true); } }
      else if (clock <= 0) { clock = .6; close(P); if (lent.length < field.cars.length) for (const car of field.cars) if (!own.has(car) && !car.gone && hypot(car.x - P.x, car.z - P.z) < 420 && (field.fresh || hypot(car.x - P.x, car.z - P.z) > 150)) borrow(car, P.x, P.z); }
      mesh?.draw(lent.filter(b => b.ag.active && b.ag.spawnN === b.spawn), field);
    },
    /** 경주가 끝났다. now: 바로 치운다(다시 시작, 나가기 직후의 순간이동) */
    end(now) { over = true; for (const b of [...lent]) if (now) drop(b, true); else b.over = true; if (closed) for (const [e, v] of closed) e.cf = v; closed = null; if (now) mesh?.dispose(); return !lent.length; },
    get empty() { return !lent.length; }, get closed() { return closed?.size || 0; },
  };
  /** 길에 남은 다른 차와 사람: 비켜 가거나 선다 */
  function watch(b) {
    const { car, ag } = b, look = 8 + car.v * .8; let best = null;
    c.obs(car.x + car.tx * look * .5, car.z + car.tz * look * .5, look * .5 + 3, o => {
      if (o.ref === ag || o.kind === 3 || o.ref?.racing || abs(o.y - b.y) > 2.5) return;
      const dx = o.x - car.x, dz = o.z - car.z, a = dx * car.tx + dz * car.tz, l = dx * -car.tz + dz * car.tx, w = (o.kind === 0 ? (o.ref?.wid || 1.9) * .5 : .5) + ag.wid * .5 + .4;
      if (a <= 1 || a > look || abs(l) > w + .6) return;
      const om = o.kind === 0 ? o.ref?.motion : null, v = om ? om[1] * (om[7] * car.tx + om[8] * car.tz) : 0, go = l > 0 ? -1 : 1, lo = car.lo + l + go * (w + .5);
      const pass = abs(lo) <= car.room + 1.4 ? lo : car.lo + l - go * (w + .5), stop = abs(l) < w - .3 ? sqrt(max(0, max(0, v) ** 2 + 2 * 9 * (a - 6))) : Infinity;
      if (!best || a < best.a) best = { a, lo: pass, v: max(abs(l) < w - .3 ? 3 : 8, stop) };
    });
    return best;
  }
  /** 대회 구간은 막는다: 코스와 코스에 닿는 길에 차가 새로 들어오지 않고, 있던 차는 보이지 않을 때 뺀다 */
  function close(P) {
    closed ||= new Map(); const T = field.T;
    if (!field.cells) { field.cells = new Map(); for (let i = 0; i < T.n; i++) { const k = round(T.X[i] / 20) + ',' + round(T.Z[i] / 20); if (!field.cells.has(k)) field.cells.set(k, i); } }
    const on = (x, z) => { const a = round(x / 20), b = round(z / 20); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = field.cells.get((a + i) + ',' + (b + j)); if (k != null && hypot(T.X[k] - x, T.Z[k] - z) < 24) return true; } return false; };
    c.eachNear(P.x, P.z, e => { if (e.dead || e.ys || closed.has(e) || !e.pts) return; const p = e.pts, n = p.length; let hit = on(p[0], p[1]) || on(p[n - 2], p[n - 1]) || on(e.mx, e.mz); if (!hit) for (let i = 2; i < n - 2 && !hit; i += 4) hit = on(p[i], p[i + 1]); if (hit) { closed.set(e, e.cf); e.cf = 1; } }, 3);
    for (const a of c.agents) if (a.active && !a.racing && a.edge && closed.has(a.edge) && !a.em && !a.pursuit && !a.yard && a !== c.rider?.() && (field.fresh || c.canRetire(a, P.x, P.z) || hypot(a.motion[4] - P.x, a.motion[6] - P.z) > 260)) c.hide(a);
  }
}

/** 거리에 없는 차(로드스터)의 몸: 한 번에 그리는 메시 하나. parts: fleet.light(id)의 멀리 형상. 모는 차의 형상은 앞이 -z라서 교통의 방향(앞이 +z)에서 돌려 세운다 */
export function rivalMesh(THREE, scene, parts, count, spec) {
  const pos = [], nor = [], col = []; let idx = []; const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3(), C = new THREE.Color();
  parts.updateMatrixWorld(true);
  parts.traverse(o => {
    if (!o.isMesh || !o.visible) return; const g = o.geometry, p = g.attributes.position, q = g.attributes.normal, k = g.attributes.color, base = pos.length / 3; if (!p || !q) return;
    nm.getNormalMatrix(o.matrixWorld); C.set(0xffffff); if (!k && o.material.color) C.copy(o.material.color); if (o.material.transparent) C.setRGB(.012, .016, .02);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); if (k && !o.material.transparent) col.push(k.getX(i), k.getY(i), k.getZ(i)); else col.push(C.r, C.g, C.b); }
    const I = g.index; for (let i = 0, m = I ? I.count : p.count; i < m; i++) idx.push(base + (I ? I.getX(i) : i));
  });
  { // 전조등과 미등: 어두울 때도 상대 차가 보인다. 색이 1.5를 넘는 면은 스스로 빛나고, 몸은 가로등이 없는 데서도 색이 조금 보인다
    const w = spec.width * .5, h = spec.height * .56, L = spec.length * .5 + .02;
    for (const [z, c, x0, x1, hh] of [[L, [3, .1, .07], .42, .9, .035], [-L, [3, 2.9, 2.6], .5, .86, .05]]) for (const s of [-1, 1]) {
      const b = pos.length / 3, y = z > 0 ? h : h * .86; for (const [x, dy] of [[x0, -hh], [x1, -hh], [x1, hh], [x0, hh]]) { pos.push(s * x * w, y + dy, z * (x > x0 ? .985 : 1)); nor.push(0, 0, sign(z)); col.push(...c); }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  }
  const g = new THREE.BufferGeometry(), f = (a, s) => new THREE.BufferAttribute(new Float32Array(a), s);
  g.setAttribute('position', f(pos, 3)); g.setAttribute('normal', f(nor, 3)); g.setAttribute('color', f(col, 3)); g.setIndex(new THREE.BufferAttribute(pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); idx = null;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .45, roughness: .34, side: THREE.DoubleSide }), im = new THREE.InstancedMesh(g, mat, count), M = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ');
  mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*step(1.5,vColor.r)+diffuseColor.rgb*.06;'); };
  im.name = 'race-rivals'; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.count = 0; im.visible = false;
  [0xffffff, 0xffd9a0, 0x9fc4ff, 0xff9d94, 0xb7f0c8].forEach((h, i) => { if (i < count) im.setColorAt(i, C.set(h)); }); scene.add(im);
  return {
    im,
    draw(bodies, field) { let k = 0; for (const b of bodies) { const m = b.ag.motion, p = b.ag.skid; E.set(-m[10], m[9] + Math.PI, p?.tip ? -p.roll * p.tip : 0); M.makeRotationFromEuler(E).setPosition(m[4], m[5], m[6]); im.setColorAt(k, C.set([0xffffff, 0xffd9a0, 0x9fc4ff, 0xff9d94, 0xb7f0c8][b.car.i % 5])); im.setMatrixAt(k++, M); } im.count = k; im.visible = k > 0; if (k) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } },
    dispose() { im.removeFromParent(); im.dispose(); g.dispose(); mat.dispose(); },
  };
}
