// 출동 대원 공용 부분 (번들 밖 모듈): 구급대원(ambulance.js)과 소방대원이 함께 쓴다.
// 거리 시민과 같은 아바타(npc/citizen-double.js)에 옷을 입혀 차에서 내리고, 벽과 선 차를 돌아 걸어가고, 일하고, 돌아와 탄다.
//
// Shared crew helper for emergency services.
//   const crew = createCrew(ctx);            // ctx: what createService() gets from dispatch.js
//   const m = crew.add({ id, dress, x, z, y, yaw });
//        dress(look, id) -> { profile, opts } as in npc/role-people.js WEAR. m.ready: the body has loaded, or is late and appears when it has
//   m.go(x, z, { speed = 1.5, near = .35, face })   walk there; true once it stands there (call it every frame or once; face: a yaw or [x, z])
//   m.at                                      it has arrived. m.lost: no way found, it walks straight for the place instead
//   m.avoid = (x, z) => boolean              more ground to walk round, such as where a stretcher comes out
//   m.stop(); m.face(yawOr[x, z])
//   m.act(name, options)                      a gesture of people/gestures.js that goes on until act(null). Hands: options.arg
//   m.local(x, y, z) -> [x, y, z]             a point of the world in this person's own space, for hold_at, touch, tend
//   m.hold = { x, z, y, yaw, v }              carried along by something else (behind a stretcher): no walking of its own. null ends it
//   m.down                                    hit by the player's car. It gets up by itself; wait for it
//   m.mortal = 'driver'                       how casualties.js names this person: hit hard enough, they stay down until paramedics come
//   m.away                                    taken to hospital: the body is gone, call remove()
//   m.carry(on)                               a bag hangs from the right hand. m.grip(out) -> where its handle is now, [x, y, z]; null while there is no body to be seen
//   m.remove()                                aboard again, or gone
//   crew.adopt({ o, d, pose }, { id, x, y, z, yaw })   somebody who already stands there joins with the body they have
//   crew.give(m) -> { o, d, pose }            leaves the crew but keeps the body, for whoever moves it from now on
//   crew.frame(dt, addOb)                     once a frame: moves everybody and makes traffic wait for them
//   crew.dispose()
// createWalker(env, o) is the walking alone (a stretcher uses it): { x, y, z, yaw, v, go, step }. o.wide: room it likes to have on its way (m).
//   o.sweep = turn => turn: which way round it turns. o.turnMax: rad/s
import { drivingBody, touch, strikePerson } from './street-contact.js';
import { casualties as CA, harmOf, feetOf, STREET } from '../life/casualties.js';
import { loadPerson, releaseCitizen, keepDoing } from '../npc/citizen-double.js';
import { createBubble } from '../npc/speech-bubble.js';
import { RUN } from '../npc/street-reacts.js';
import { reachable, stagger } from '../life/blow.js';

const { sin, cos, atan2, hypot, min, max, abs, round, ceil } = Math;
const LATE = 6; // 몸을 기다리는 시간(초)
const CELL = .6, MARGIN = 14, NODES = 9000, SLICE = 260;
const FAR = 40, MANY = 20000; // 가까이에 길이 없으면(긴 울타리) 이만큼(m, 칸)까지 넓혀 다시 찾는다
const turn = (a, b) => atan2(sin(b - a), cos(b - a));

/** 두 점 사이 직선에 막힌 데가 없나 */
export function clear(a, b, blocked, step = .4) {
  const n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / step));
  for (let i = 1; i <= n; i++) if (blocked(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false;
  return true;
}

/** 격자 위의 A*. 한 번에 SLICE 칸씩 나눠 찾는 생성기: 끝나면 [[x, z], ...] 또는 null. 목표가 막혔으면 닿을 수 있는 가장 가까운 데까지 */
export function* pathSteps(from, to, blocked, { cell = CELL, margin = MARGIN, limit = NODES, slice = SLICE } = {}) {
  const x0 = min(from[0], to[0]) - margin, z0 = min(from[1], to[1]) - margin;
  const W = ceil((max(from[0], to[0]) + margin - x0) / cell) + 1, H = ceil((max(from[1], to[1]) + margin - z0) / cell) + 1;
  const at = i => [x0 + (i % W) * cell, z0 + (i / W | 0) * cell], id = p => round((p[1] - z0) / cell) * W + round((p[0] - x0) / cell);
  const g = new Map(), prev = new Map(), shut = new Map(), open = [], end = to, h = i => { const p = at(i); return hypot(p[0] - end[0], p[1] - end[1]); };
  const push = (c, v) => { let i = open.length; open.push([c, v]); while (i) { const p = (i - 1) >> 1; if (open[p][0] <= open[i][0]) break; [open[p], open[i]] = [open[i], open[p]]; i = p; } };
  const pop = () => { const t = open[0], l = open.pop(); if (open.length) { open[0] = l; for (let i = 0; ;) { let k = i * 2 + 1; if (k >= open.length) break; if (k + 1 < open.length && open[k + 1][0] < open[k][0]) k++; if (open[i][0] <= open[k][0]) break; [open[k], open[i]] = [open[i], open[k]]; i = k; } } return t; };
  const wall = i => { let b = shut.get(i); if (b === undefined) { const p = at(i); shut.set(i, b = !!blocked(p[0], p[1])); } return b; };
  const start = id(from), goal = id(to);
  g.set(start, 0); push(h(start), start);
  let best = start, bh = h(start), done = new Set(), n = 0;
  while (open.length && n < limit) {
    const i = pop()[1];
    if (done.has(i)) continue;
    done.add(i); if (++n % slice === 0) yield null;
    const d = h(i); if (d < bh) { bh = d; best = i; }
    if (i === goal) break;
    const cx = i % W, cz = i / W | 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (!a && !b || cx + a < 0 || cz + b < 0 || cx + a >= W || cz + b >= H) continue;
      const j = (cz + b) * W + cx + a;
      if (done.has(j) || wall(j) || a && b && (wall(cz * W + cx + a) || wall((cz + b) * W + cx))) continue;
      if (i === start && !clear(from, at(j), blocked, .15)) continue; // 반올림한 첫 칸이 얇은 울타리 속이어도 건너편으로 나가지 않게
      const c = g.get(i) + (a && b ? 1.414 : 1) * cell;
      if (c < (g.get(j) ?? Infinity)) { g.set(j, c); prev.set(j, i); push(c + h(j), j); }
    }
  }
  if (bh > hypot(from[0] - to[0], from[1] - to[1]) - cell) return null;
  const raw = [at(best)]; for (let i = best; prev.has(i);) { i = prev.get(i); raw.push(at(i)); }
  raw.reverse(); raw[0] = from; if (bh < cell * 1.5 && !blocked(to[0], to[1]) && clear(raw.at(-1), to, blocked, .15)) raw.push(to); // 울타리 바로 건너편에서 멈췄으면 뚫고 잇지 않는다
  // 곧게 갈 수 있는 데까지 잇는다
  const out = [raw[0]];
  for (let i = 0; i < raw.length - 1;) { let k = raw.length - 1; while (k > i + 1 && !clear(raw[i], raw[k], blocked)) k--; out.push(raw[k]); i = k; }
  return out.slice(1);
}
export function findPath(from, to, blocked, o) { const it = pathSteps(from, to, blocked, o); for (; ;) { const r = it.next(); if (r.done) return r.value; } }

/** 벽(coll.push)과 서 있는 차를 피하는 자리 검사 */
export function groundFor(c) {
  const probe = { x: 0, z: 0 };
  return {
    // 둘레의 선 차 목록. 길을 찾을 때만 새로 모은다
    cars(x, z, r = 40) {
      const L = [];
      for (const a of c.agents || []) if (a.active && a.motion[1] < .8 && abs(a.motion[4] - x) < r && abs(a.motion[6] - z) < r) L.push([a.motion[4], a.motion[6], a.motion[7], a.motion[8], (a.len || 4.6) / 2, (a.wid || 1.85) / 2]);
      const me = globalThis.__game?.st?.car; if (me && abs(me.speed || 0) < .5) L.push([me.pos.x, me.pos.z, sin(me.yaw), cos(me.yaw), 2.4, .95]);
      return L;
    },
    test(y, r, cars) {
      return (x, z) => {
        for (const q of cars) { const dx = x - q[0], dz = z - q[1]; if (abs(dx * q[2] + dz * q[3]) < q[4] + r && abs(dx * q[3] - dz * q[2]) < q[5] + r) return true; }
        probe.x = x; probe.z = z;
        return !!c.coll?.push?.(probe, r, y + .6);
      };
    },
    push(p, r, y) { return !!c.coll?.push?.(p, r, y + .6); },
    /** 두 점 사이에 벽이나 울타리가 없나. 벽에 바짝 붙은 자리도 된다 */
    open(a, b, y) { return clear(a, b, (x, z) => { probe.x = x; probe.z = z; return !!c.coll?.push?.(probe, .04, y + .6); }, .08); },
    height: (x, z, y) => c.surf(x, z, y + .5),
  };
}

/** 걸어갈 길을 여러 프레임에 나눠 찾는다. 몸이 넓은 것(w.wide)은 넉넉한 길을 먼저 찾고, 돌아갈 길이 가까이 없으면 더 멀리까지 본다. 끝나면 [[x, z], ...] 또는 null */
function* wayFor(env, w, from, goal) {
  const cars = env.cars((from[0] + goal[0]) / 2, (from[1] + goal[1]) / 2, 24 + hypot(goal[0] - from[0], goal[1] - from[1]) / 2), y = w.y;
  let best = null, left = Infinity;
  for (const [r, margin, limit] of [...(w.wide > w.r ? [[w.wide, MARGIN, NODES]] : []), [w.r, MARGIN, NODES], [w.r, FAR, MANY]]) {
    const wall = env.test(y, r, cars), solid = env.test(y, r, []);
    // 벽이나 울타리에 바짝 붙은 자리는 그쪽 면으로 조금 물러난 자리에서 잰다. 선 자리 둘레라고 울타리를 없는 것으로 치면 뚫고 가려다 낀다
    const off = p => { if (!solid(...p)) return p; const q = { x: p[0], z: p[1] }; env.push(q, r, y); return hypot(q.x - p[0], q.z - p[1]) < r + .5 && !solid(q.x, q.z) ? [q.x, q.z] : p; };
    const a = off(from), b = off(goal), jammed = solid(...a);
    const shut = (x, z) => w.avoid?.(x, z) || (hypot(x - a[0], z - a[1]) > .7 ? wall(x, z) : !jammed && solid(x, z)); // 선 차에 걸친 자리와 빠져나올 데 없는 자리에서는 나갈 수 있게
    const L = clear(a, b, shut) ? [b] : yield* pathSteps(a, b, shut, { margin, limit });
    if (!L) continue;
    const e = L.at(-1), d = hypot(e[0] - b[0], e[1] - b[1]), there = d < .01;
    if (there && b !== goal && r > w.r && !env.test(y, w.r, cars)(...goal) && clear(b, goal, env.test(y, w.r, cars), .15)) L.push(goal);
    if (d < left - .3) { best = L; left = d; }
    if (there || r === w.r && d < 2.5 && wall(...b)) break; // 닿았다. 목표가 차 같은 것 속이면 그 곁까지면 된다
  }
  return best;
}

/** 걷는 일만: 목표까지 곧게, 막히면 돌아서 */
export function createWalker(env, o = {}) {
  const w = {
    x: 0, y: 0, z: 0, yaw: 0, v: 0, r: .3, at: true, lost: false, goal: null, look: null, path: null, job: null, turnRate: 9, turnMax: 1e6, ...o,
    go(x, z, { speed = 1.5, near = .35, face = null } = {}) {
      const g = w.goal;
      const d = g ? hypot(g.x - x, g.z - z) : Infinity;
      if (d > .25) {
        w.goal = { x, z, speed, near }; w.at = false; w.lost = false; w.plan = 0; w.t = 0;
        // 조금씩 움직이는 목표(밀고 가는 들것 곁)는 가던 길을 가면서 새 길을 찾는다. 매번 처음부터 찾으면 끝나지 않아 서 버린다
        if (d < 2 && (w.path || w.job)) w.again = true; else { w.path = w.job = null; w.again = false; }
      } else { g.speed = speed; g.near = near; }
      w.look = face;
      return w.at;
    },
    stop() { w.goal = null; w.path = w.job = null; w.at = true; },
    face(f) { w.look = f; },
    route() { const g = w.goal; w.again = false; w.job = wayFor(env, w, [w.x, w.z], [g.x, g.z]); },
    step(dt) {
      const g = w.goal; let want = 0, yaw = w.look == null ? w.yaw : Array.isArray(w.look) ? atan2(w.look[0] - w.x, w.look[1] - w.z) : w.look;
      if (g && !w.at) {
        w.t += dt;
        if ((!w.path || w.again) && !w.job) w.route();
        if (w.job) { const r = w.job.next(); if (r.done) { w.job = null; w.path = r.value || [[g.x, g.z]]; w.lost = !r.value; } }
        const p = w.path;
        if (p) {
          while (p.length > 1 && hypot(p[0][0] - w.x, p[0][1] - w.z) < .3) p.shift();
          const dx = p[0][0] - w.x, dz = p[0][1] - w.z, d = hypot(dx, dz), full = hypot(g.x - w.x, g.z - w.z);
          if (full >= g.near && p.length < 2 && d < .3 && (w.job || w.again)) yaw = w.yaw; // 새 길을 기다린다
          else if (full < g.near || p.length < 2 && d < .3) { w.at = true; w.lost = full > g.near + 1.2; w.path = null; }
          else {
            yaw = atan2(dx, dz);
            const off = abs(turn(w.yaw, yaw)); want = off > 1.4 ? 0 : min(g.speed, (p.length < 2 ? .35 + d * 1.6 : g.speed)) * (1 - off * .5);
            // 제자리에 막혔다: 다시 찾고, 그래도 안 되면 거기까지로 친다
            const moved = hypot(w.x - (w.px ?? w.x), w.z - (w.pz ?? w.z)); w.stuck = moved < .15 * dt && off < .5 ? (w.stuck || 0) + dt : 0;
            if (w.stuck > 1.2) { w.stuck = 0; w.path = null; if (++w.plan > 3) { w.at = true; w.lost = true; } }
          }
        }
      }
      w.px = w.x; w.pz = w.z;
      { let d = turn(w.yaw, yaw); if (w.sweep) d = w.sweep(d); d *= min(1, dt * w.turnRate); w.yaw += max(-w.turnMax * dt, min(w.turnMax * dt, d)); }
      w.v += max(-6 * dt, min(4 * dt, want - w.v)); if (w.at || !g) w.v = max(0, w.v - 5 * dt);
      const n = { x: w.x, z: w.z }, k = max(1, ceil(w.v * dt / .15)); // 느린 화면에서 한 번에 얇은 울타리를 넘지 않게 나눠 걷는다
      for (let i = 0; i < k; i++) { n.x += sin(w.yaw) * w.v * dt / k; n.z += cos(w.yaw) * w.v * dt / k; if (w.v > .02) env.push(n, w.r * .9, w.y); }
      w.x = n.x; w.z = n.z; w.settle(dt);
      return w.at;
    },
    settle(dt) { const y = env.height(w.x, w.z, w.y); if (Number.isFinite(y)) { const d = y - w.y; w.y += abs(d) > 3 ? 0 : d * min(1, dt * 12); } },
  };
  return w;
}

/** blows(m): whether the player's fists reach member m (life/blow.js): 'citizen', 'driver', 'officer' (obstruction of duty) or ''. Without it they are hit like anybody else (npc/anybody.js), and this module knows nothing of it. own: a module that answers for its people in its own way */
export function createCrew(c, { blows = null, own = false } = {}) {
  const { THREE, scene } = c, env = groundFor(c), list = [], bubble = createBubble(); let assaults = 0;
  const unlist = blows ? reachable((add, P) => { for (const m of list) { const kind = m.ready && !m.down && m.n.d && m.o.visible && hypot(m.x - P.x, m.z - P.z) < 4 && blows(m); if (kind) add({ ref: m, kind, x: m.x, y: m.y, z: m.z, hit: (h, x, z) => punched(m, kind, h, x, z) }); } }) : null;
  function add({ id, dress, x, z, y = 0, yaw = 0, r = .28 }) {
    const o = new THREE.Group(), n = { o, keep: true, own: !!blows || own, pose: { gesture: 'none', yaw } };
    o.name = 'emergency-crew'; o.position.set(x, y, z); o.rotation.y = yaw;
    const m = member(id, n, { x, y, z, yaw, r });
    // 몸을 못 받아도 인형을 대신 세우지 않는다. 일은 LATE초 안에 시작하고, 몸은 받는 대로 그 자리에 나타난다(n.keep)
    const go = () => { if (m.gone || m.ready) return; stopWait(m); m.ready = true; scene.add(o); };
    m.late = setTimeout(go, LATE * 1000); m.late?.unref?.();
    loadPerson(n, look => dress(look, id)).then(go);
    return m;
  }
  function stopWait(m) { if (m.late != null) { clearTimeout(m.late); m.late = null; } }
  function member(id, n, at) {
    const o = n.o, m = createWalker(env, at);
    Object.assign(m, {
      id, n, o, ready: false, down: null, hold: null, gone: false,
      act(name, options) { return keepDoing(n, name, options); },
      local(px, py, pz) { const dx = px - m.x, dz = pz - m.z, s = sin(m.yaw), k = cos(m.yaw), b = 1 / (n.d?.body?.size || 1); return [(dx * k - dz * s) * b, (py - m.y) * b, (dx * s + dz * k) * b]; },
      carry(on) { const acts = n.d?.acts; if (on) acts?.start('carry_bag', { side: 'R' }); else acts?.stop?.('carry_bag'); },
      grip(out = []) {
        const d = n.d, size = d?.body?.size || 1; if (!d || d.body?.level < 0) return null; // 몸은 받았어도 가까운 모습이 준비될 때까지 안 그려진다(people/levels.js)
        // 가까운 몸은 굽힌 손가락 한가운데. 먼 몸은 관절이 멈춰 있어 팔을 내린 자리로 친다
        if (!d.body || d.body.row >= 0) {
          if (m.fingersOf !== d) { m.fingersOf = d; m.fingers = ['Middle2R', 'Middle4R'].map(k => d.obj.getObjectByName(k)); }
          const [a, b] = m.fingers; if (a && b) { a.updateWorldMatrix(true, false); b.updateWorldMatrix(true, false); const p = a.matrixWorld.elements, q = b.matrixWorld.elements; for (let i = 0; i < 3; i++) out[i] = (p[12 + i] + q[12 + i]) / 2; return out; }
        }
        out[0] = m.x - cos(m.yaw) * .27 * size; out[1] = m.y + .72 * size; out[2] = m.z + sin(m.yaw) * .27 * size; return out;
      },
      remove() { if (m.gone) return; m.gone = true; stopWait(m); hush(m); const i = list.indexOf(m); if (i >= 0) list.splice(i, 1); if (m.ca) { m.ca = null; CA.drop(m.key); } o.removeFromParent(); releaseCitizen(n); },
    });
    list.push(m);
    return m;
  }
  /** 이미 서 있는 사람(쫓던 경찰관)을 그 몸 그대로 이어받는다. n: { o, d, pose } */
  function adopt(n, { id = '', x = n.o.position.x, y = n.o.position.y, z = n.o.position.z, yaw = n.o.rotation.y, r = .28 } = {}) {
    n.own = !!blows || own; n.pose = { gesture: 'none', yaw }; const m = member(id, n, { x, y, z, yaw, r }); m.ready = true; if (!n.o.parent) scene.add(n.o); return m;
  }
  /** 몸은 남기고 명단에서만 뺀다(차에 앉은 사람은 차가 움직인다). 돌려받은 n은 부른 쪽이 releaseCitizen으로 치운다 */
  function give(m) { const i = list.indexOf(m); if (i >= 0) list.splice(i, 1); m.gone = true; stopWait(m); m.act(null); return m.n; }
  function struck(m, dt, car, PC) {
    const hit = touch(PC, m, .32, dt);
    if (!(hit?.speed > 2.2)) return;
    const k = strikePerson(car, PC, hit);
    m.down = { vx: k.vx, vy: k.vy, vz: k.vz, spin: k.spin, t: 0 };
    if (m.mortal && CA.hurt(m.key ??= 'crew-' + m.id, harmOf(hit.speed, 40, STREET)) <= 0) layDown(m);
    globalThis.__game?.traffic?.wanted?.add?.(hit.speed > 9 ? 2 : 1, c.said?.('hitCrew', m) || '출동 대원을 차로 침');
  }
  // A fist: they reel and shout. Out of health they fall like somebody run over: who is mortal waits for the paramedics, the others get up again
  function punched(m, kind, harm, nx, nz) {
    const add = why => kind === 'officer' && globalThis.__game?.traffic?.wanted?.add?.(1, globalThis.__koopLib?.lifeText?.(why)); m.key ??= 'crew-' + m.id; if (!assaults++) add('rObstruct');
    if (CA.hurt(m.key, harm) <= 0) {
      m.down = { vx: nx * 1.6, vy: .8, vz: nz * 1.6, spin: .5, t: 0 }; if (m.mortal) layDown(m); else CA.setHp(m.key, 40); add('rCopFight'); hush(m); return 'down';
    }
    stagger(m.n.d.acts, m.yaw, harm, nx, nz); m.v = 0; const p = { x: m.x + nx * .12, z: m.z + nz * .12 }; env.push(p, m.r, m.y); m.x = p.x; m.z = p.z;
    if (!(m.sayT > 0)) { m.say = RUN[(m.shouts = (m.shouts || 0) + 1) % RUN.length]; m.sayT = 2.2; } return 'hit';
  }
  function layDown(m) { m.ca = CA.collapse({ who: m.mortal, key: m.key, pos: m, feet: () => !m.n.d?.acts, // 실제 시민 몸은 허리를 축으로 눕는다
    onUp: () => { m.ca = null; }, onAway: () => { m.ca = null; m.away = true; } }); }
  const hush = m => { m.sayT = 0; bubble(m, null); };
  function fly(m, dt) {
    const d = m.down, bed = m.ca?.bed && (m.n.d?.acts ? m.ca.bed : feetOf(m.ca.bed)); d.t = m.ca ? min(3, d.t + dt) : d.t + dt;
    if (bed) { m.x = bed.x; m.y = bed.y; m.z = bed.z; m.yaw = bed.yaw; d.vx = d.vy = d.vz = d.spin = 0; }
    else if (d.vy || m.y > env.height(m.x, m.z, m.y) + .02) {
      m.x += d.vx * dt; m.z += d.vz * dt; d.vy -= 9.8 * dt; m.y += d.vy * dt;
      const gy = env.height(m.x, m.z, m.y); if (m.y <= gy) { m.y = gy; d.vy = 0; d.vx *= .4; d.vz *= .4; }
    } else { d.vx *= .9; d.vz *= .9; }
    const falls = m.act(bed ? 'on_stretcher' : d.t < 3.6 ? 'knocked_down' : null);
    m.o.position.set(m.x, m.y + (falls ? 0 : .11), m.z); m.o.rotation.set(falls ? 0 : -min(1.5, d.t * 4 + .6), m.yaw + d.spin * min(.6, d.t), 0, 'YXZ');
    m.n.pose.yaw = m.yaw; m.n.d?.step(dt, 0, undefined, m.n.pose);
    if (d.t > 4.6) { m.down = null; if (falls) m.yaw += d.spin * .6; m.path = null; m.v = 0; }
  }
  function frame(dt, addOb) {
    if (!dt) return;
    const g = globalThis.__game, st = g?.st, car = st?.mode === 'drive' && st.car, sp = car && g.fleet?.currentSpec;
    const PC = sp && /car|bus|moto/.test(sp.kind || 'car') && hypot(car.speed || 0, car.kickX || 0, car.kickZ || 0) > 1.2 ? drivingBody(car, { length: +sp.length || 4.6, width: +sp.width || 1.85, mass: +sp.mass || 1.5 }) : null;
    for (const m of [...list]) {
      if (!m.ready) continue;
      if (PC && !m.down) struck(m, dt, car, PC);
      if (m.sayT > 0) { m.sayT -= dt; if (m.sayT > 0) bubble(m, { x: m.x, y: m.y + 1.95, z: m.z }); else hush(m); }
      if (m.down) { fly(m, dt); addOb?.(m.x, m.y, m.z, .6, 1, m); continue; }
      const h = m.hold;
      if (h) { m.x = h.x; m.z = h.z; m.v = h.v || 0; m.yaw += turn(m.yaw, h.yaw) * min(1, dt * 10); if (h.y != null) m.y = h.y; else m.settle(dt); m.at = true; m.goal = null; }
      else {
        m.step(dt);
        for (const q of list) if (q !== m && q.ready && !q.down && !(m.at && q.at)) { const ex = m.x - q.x, ez = m.z - q.z, e = hypot(ex, ez); if (e < .55 && e > 1e-3) { m.x += ex / e * (.55 - e) * .5; m.z += ez / e * (.55 - e) * .5; } }
      }
      m.o.position.set(m.x, m.y, m.z); m.o.rotation.set(0, m.yaw, 0);
      m.n.pose.yaw = m.yaw; m.n.d?.step(dt, m.v, undefined, m.n.pose);
      addOb?.(m.x, m.y, m.z, .5, 1, m);
    }
  }
  return { list, env, add, adopt, give, frame, dispose() { unlist?.(); for (const m of [...list]) m.remove(); } };
}
