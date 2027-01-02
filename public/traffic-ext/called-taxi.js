// 부른 택시 (번들 밖 모듈, dispatch.js가 부른다): 휴대폰으로 부르거나 길에서 손을 들어 잡은 택시가 실제로 길을 달려온다.
// 1) 부른 자리에서 가장 가까운, 설 수 있는 차도 가장자리에 비상등을 켜고 선다. 2) 플레이어가 걸어가 오른쪽 뒷문을 열고 뒷자리에 앉는다.
// 3) 목적지에서 가장 가까운 차도까지 총알택시로 달린다: 낼 수 있는 가장 빠른 속도로, 신호를 무시하고 앞차를 피해 가며(rush.js, 게임적 허용). 4) 문을 열고 내린다. 타기 전에는 호출을 취소할 수 있고, 가는 도중에 내리거나 건너뛸 수 있다.
// 돈은 모른다: 끝난 까닭과 온 만큼을 onEnd로 알리고 요금은 부른 쪽(phone/phone.js)이 받는다.
// 단순화: 차는 안 보이는 길 위에서 나타나 수백 m만 달려온다. 기다려 주는 시간 WAIT초는 추정이다.
//
//   traffic.dispatch.taxi.call({ to: { x, z }, plate, onEnd }) -> job | null        null: another one is on its way, or no road graph yet
//     onEnd(why, share)   called once. share: how much of the way was driven, 0 to 1
//       'arrived'  got out at the destination        'exit'   got out on the way (asked to, flew off, or the car was wrecked)
//       'skip'     pressed skip, or the road was blocked: the caller brings the player there
//       'none'     no taxi could come                'left'   nobody got in: called off, waited too long, or the player went far away
//   job.state   'search' | 'coming' | 'waiting' | 'boarding' | 'riding' | 'leaving'.   job.left: metres it still has to drive
//   job.cancel()   before getting in.   job.stop()   while riding: pull over at the next place and get out
import { createWalker, groundFor } from './emergency-crew.js';
import { openPatrol, SIT } from './patrol-cabin.js';
import { carry, card } from '../life/carried.js';
import { loadCitizen, releaseCitizen } from '../npc/citizen-double.js';

const { sin, cos, hypot, min, max, abs, round, PI } = Math;
export const WAIT = 180, SEARCH = 25, REACH = 4.5;       // 서서 기다려 주는 시간, 택시를 찾아보는 시간(초), 문을 열 수 있는 거리(m)
const SEAT = 3, TRIES = 3;                               // 오른쪽 뒷자리(보도 쪽), 오다가 막히면 다시 부르는 횟수
const PIN = `#taxi-pin{position:fixed;left:0;top:0;z-index:12;pointer-events:none;padding:5px 10px;border-radius:999px;background:var(--task-bg,rgb(10 17 28 / 90%));border:1px solid var(--line-hi,rgb(255 255 255 / 22%));
color:var(--task-text,#f6f9fd);font:600 13px/1.2 var(--task-font,"Pretendard Variable",system-ui,sans-serif);font-variant-numeric:tabular-nums;white-space:nowrap;will-change:transform}#taxi-pin[hidden]{display:none}`;

const CELL = 16, CLEAR = 16;
const cell = (x, z) => x * 100003 + z;

// Only the incoming edges carry the junction light. The exit kerb is
// part of the same crossing. Keep both sides clear even on a one-way
// street, and check individual crossings between junctions as well.
function awayFromCrossings(e, s, signals) {
  if (s < CLEAR && signals.has(e.u) || e.el >= 0 && s > e.L - CLEAR) return false;
  if (e.ms) for (const row of e.ms) if (abs(s - row[0]) < CLEAR) return false;
  return true;
}

/** 손님을 태우고 내릴 수 있는 자리만 고른다: 고속도로와 그 진입로(도로교통법 제64조), 교차로와 그 앞 횡단보도 둘레 10 m, 버스 정류장 10 m 안(제32조)은 뺀다.
 *  edges: 둘레의 길들. 좁은 골목 어귀는 2 m만 비운다(골목이 촘촘한 동네에서도 설 데가 있게, 추정) -> (e, s, x, z, tx, tz) => boolean */
export function placesToStop(edges, sample, at = null, reach = 300, loose = false) {
  const grid = new Map(), signals = new Set(), o = [0, 0, 0, 0];
  for (const e of edges) {
    if (e.dead || e.ys || !(e.L > 0)) continue;
    if (e.el >= 0 && e.v >= 0) signals.add(e.v);
    if (loose) continue;
    // A point on this polyline cannot lie farther than half its length
    // from the midpoint of its endpoints. Reject distant streets before
    // interpolating a sample every four metres.
    if (at && (abs(e.mx - at[0]) > reach + e.L / 2 || abs(e.mz - at[1]) > reach + e.L / 2)) continue;
    const radius = (e.w || 6) / 2 + 2.5 + (e.w >= 8 ? 12 : 2);
    const n = Math.max(1, Math.ceil(e.L / 4));
    for (let i = 0; i <= n; i++) {
      o[0] = e.L * i / n;
      sample(e, o, o);
      if (at && (o[0] - at[0]) ** 2 + (o[1] - at[1]) ** 2 > reach * reach) continue;
      const k = cell(Math.floor(o[0] / CELL), Math.floor(o[1] / CELL));
      let bucket = grid.get(k);
      if (!bucket) grid.set(k, bucket = []);
      bucket.push(o[0], o[1], o[2], o[3], radius * radius, e);
    }
  }
  return (e, s, x, z, tx, tz) => {
    if (!e.c || e.jr || !awayFromCrossings(e, s, signals)) return false;
    if (e.stopS > 0 && abs(s - e.stopS) < 14) return false;
    if (loose) return true; // Relax only the estimated setback from unsignalled side streets.
    const a = Math.floor(x / CELL), b = Math.floor(z / CELL);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const q = grid.get(cell(a + i, b + j));
      if (!q) continue;
      for (let k = 0; k < q.length; k += 6) {
        if (q[k + 5] !== e && abs(q[k + 2] * tx + q[k + 3] * tz) < .8 &&
            (q[k] - x) ** 2 + (q[k + 1] - z) ** 2 < q[k + 4]) return false;
      }
    }
    return true;
  };
}

// 택시가 어디 있는지 화면 위에 띄우는 작은 이름표. 화면 밖이면 가장자리에 붙는다
function createPin(THREE) {
  let el = null, v = null, text = '';
  return {
    show(camera, x, y, z, label) {
      const D = globalThis.document; if (!D?.body?.append || !camera) return;
      if (!el) { const s = D.createElement('style'); s.textContent = PIN; D.head.append(s); el = D.createElement('div'); el.id = 'taxi-pin'; D.body.append(el); v = new THREE.Vector3(); }
      if (text !== label) el.textContent = text = label;
      v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); const back = v.z > 0; v.applyMatrix4(camera.projectionMatrix);
      if (back) { v.x = v.x < 0 ? 1 : -1; v.y = 0; }     // 뒤에 있으면 도는 쪽 가장자리
      const w = innerWidth, h = innerHeight, px = max(52, min(w - 52, (v.x + 1) / 2 * w)), py = max(96, min(h - 150, (1 - v.y) / 2 * h));
      el.style.transform = `translate(${round(px)}px,${round(py)}px) translate(-50%,-100%)`; el.hidden = false;
    },
    hide() { if (el) el.hidden = true; },
    dispose() { el?.remove(); el = null; text = ''; },
  };
}

export function createService(c) {
  const { THREE, scene, st, dispatch, toast } = c, env = groundFor(c), pin = createPin(THREE), g = () => globalThis.__game, person = () => g()?.getPerson?.(), P = st.pos;
  let job = null;

  // ---- 타고 내리는 동안의 플레이어 몸 ----
  function hold(j, at) {
    const w = j.me = Object.assign(createWalker(env, { r: .25, turnRate: 7 }), at); let doing = null; j.act = null;
    const seat = dt => {
      if (j.end || j.seat !== seat) return false;
      if (hypot(P.x - w.x, P.z - w.z) > 25) { over(j, j.rode ? 'exit' : 'left'); return false; } // 순간이동
      const x = w.x, z = w.z, p = j.body?.(dt) || null;
      if (p) { w.x = p.x; w.y = p.y; w.z = p.z; w.yaw = p.yaw; } else w.step(dt);
      const v = p ? 0 : w.v; g().velVec?.set(dt && v > .05 ? (w.x - x) / dt : 0, 0, dt && v > .05 ? (w.z - z) / dt : 0);
      doing = p?.seated ? { sit: SIT, still: true, off: true } : j.act;
      P.set(w.x, w.y, w.z); st.yaw = w.yaw; st.vy = 0; st.onGround = true; st.walkPhase += dt * v * 1.7;
      const b = person(); if (b) { b.position.copy(P); b.rotation.set(0, st.yaw, 0, 'YXZ'); b.visible = true; }
      return true;
    };
    Object.defineProperty(seat, 'doing', { get: () => doing });
    j.seat = st.seat = seat; st.stay = j;
  }
  function letGo(j) { if (j.seat && st.seat === j.seat) st.seat = null; if (st.stay === j) st.stay = null; j.seat = j.body = j.act = null; }
  const held = j => j.seat && st.mode === 'walk' && st.seat === j.seat;

  // ---- 이야기: yield마다 한 프레임 ----
  const wait = function* (j, sec) { for (let t = 0; t < sec; t += j.dt) yield; };
  const until = function* (j, f, sec = Infinity) { for (let t = 0; t < sec; t += j.dt) { if (f()) return true; yield; } return false; };
  const swing = function* (j, to) { const from = j.car.door(SEAT), [x, z] = j.car.at(...j.car.handle(SEAT)); globalThis.__koopSfx?.cue?.(to ? 'door_open' : 'door_close', .5, x, z, { delay: to ? 0 : .5 }); for (let t = 0; t < .7; t += j.dt) { j.car.swing(SEAT, from + (to - from) * t / .7); yield; } j.car.swing(SEAT, to); };
  const door = function* (j, to) { j.act = { do: 'open_door', side: 'R', over: true }; yield* wait(j, .35); yield* swing(j, to); j.act = null; };
  const walk = (j, spot, face, near = .2, sec = 9) => { const [x, z] = j.car.at(...spot); return until(j, () => j.me.go(x, z, { speed: 1.5, near, face }), sec); };

  /** 둘레에 설 만한 자리. 아무 데도 없는 곳이면(좁은 섬 길 등) 큰길과 신호 횡단보도는 피한다 */
  function spots(x, z, loose) {
    const L = new Set(); c.eachNear(x, z, e => L.add(e), 2); const legal = placesToStop(L, c.sample, [x, z], 300, loose);
    // 문을 열고 내려설 데가 난간이나 울타리로 막힌 자리도 뺀다 (둘레의 물건을 받은 곳에서만 안다)
    const open = (x, z, tx, tz) => { const y = c.surf(x, z, c.ground?.(x, z) ?? 0), hit = env.test(y, .25, []); return !hit(x - tz * 1.7, z + tx * 1.7) && !hit(x - tz * 2.7, z + tx * 2.7); };
    return (e, s, x, z, tx, tz) => legal(e, s, x, z, tx, tz) && open(x, z, tx, tz);
  }
  function send(j) {
    const run = dispatch.call({ kind: 'taxi', x: j.x, z: j.z, along: 0, reach: 250, wide: 400, far: 60, ok: j.ok = spots(j.x, j.z, ++j.asks > 5),
      onStop: r => { j.stopped = r; }, onEnd: (r, why) => { if (j.run === r) j.run = null; j.lost = why; } });
    if (run) { j.run = run; j.ag = run.ag; j.lost = null; }
    return !!run;
  }
  const gone = j => !j.run || j.run.state === 'end' || !j.ag?.active;
  /** 지금 문을 열 수 있나: 걸어서 오른쪽 뒷문 가까이에 와 있다 */
  function near(j) {
    if (st.mode !== 'walk' || st.metro || st.seat || st.stay || !st.onGround || abs(P.y - j.ag.motion[5]) > 1.6) return false;
    const [x, z] = j.car.at(...j.car.stand(SEAT)); return hypot(P.x - x, P.z - z) < REACH;
  }

  function* story(j) {
    const weather = globalThis.__game?.weather;
    if (weather?.mode === 'snow') yield* wait(j, 1.4 + 4.2 * Math.min(1, weather.lying ?? weather.snowCover ?? 0));
    // 1. 부른다. 길 자료를 아직 받는 중이면 몇 번 더 불러 본다
    for (let n = 0; ;) {
      if (!(yield* until(j, () => { if (!((j.t -= j.dt) <= 0)) return false; j.t = 1.2; return send(j); }, SEARCH))) return over(j, 'none');
      j.state = 'coming';
      yield* until(j, () => j.stopped || gone(j));
      if (j.stopped && !gone(j)) break;
      if (j.lost === 'far') return over(j, 'left');
      if (++n >= TRIES) return over(j, 'none');
      j.state = 'search'; j.stopped = null; j.t = 1;
    }
    // 2. 선 차를 문이 열리는 모델로 바꿔 그리고 기사를 앉힌다
    const { ag } = j, col = new THREE.Color(); let paint = null;
    if (ag.im?.instanceColor) { ag.im.getColorAt(ag.slot, col); if (col.r > 1.5) col.setRGB(...col.toArray().map(v => Math.floor(v - 2) % 256 / 255)); paint = col.toArray(); }
    let opened = false; openPatrol({ THREE, scene, g: g(), ag, veil: c.veil, id: 'sedan_mid', paint }).then(k => { if (j.end) k?.dispose(); else j.car = k; }, e => console.warn('[taxi]', e)).finally(() => { opened = true; });
    yield* until(j, () => opened || gone(j), 20); if (gone(j) || !j.car) return over(j, 'none');
    const { car } = j; j.spawn = ag.spawnN;
    j.driver = { o: new THREE.Group(), own: true }; loadCitizen(j.driver, 'called-taxi-' + (j.o.plate || ag.slot)); scene.add(j.driver.o); car.board(j.driver, 0, { drives: true, seated: true });
    j.state = 'waiting'; toast?.('🚕 택시가 도착했어요. 걸어가서 오른쪽 뒷문으로 타세요', 'must');
    // 3. 기다린다. 가까이 오면 문을 열 수 있다
    // A fall clears st.bike briefly but keeps the automatic remount hook.
    const cycling = () => !!(st.bike || st.parkBike);
    for (let t = 0; ;) {
      t += j.dt; if (gone(j)) return over(j, j.lost === 'far' ? 'left' : 'none');
      const by = near(j); if (t > WAIT && !by) { toast?.('🚕 기다리던 택시가 떠났어요', 'must'); return over(j, 'left'); }
      const bike = cycling();
      if (by && j.asked?.bike !== bike) {
        const prompt = j.asked = { bike };
        card.show({ title: '택시가 기다리고 있어요', line: bike ? '자전거에서 먼저 내려 주세요' : '', button: '뒷문 열고 타기',
          onPress: bike ? null : () => { if (j.asked === prompt && !cycling()) j.go = true; } });
      } else if (!by && j.asked) { j.asked = null; if (!st.stay) card.hide(); }
      if (j.go) { j.go = false; if (by && !bike) { card.hide(); j.asked = null; if (yield* board(j)) break; } }
      yield;
    }
    // 4. 달린다
    j.state = 'riding'; const end = yield* ride(j);
    if (end !== 'there') return over(j, end);
    // 5. 내린다
    j.state = 'leaving'; yield* leave(j); over(j, j.early ? 'exit' : 'arrived');
  }

  function* board(j) {
    const { car } = j; j.state = 'boarding'; hold(j, { x: P.x, y: P.y, z: P.z, yaw: st.yaw });
    if (!(yield* walk(j, car.handle(SEAT), car.yaw + PI / 2))) { letGo(j); j.state = 'waiting'; return false; } // 문까지 갈 수 없다: 다시 서 있던 대로
    yield* door(j, 1); yield* walk(j, car.stand(SEAT), car.yaw, .18, 4);
    const { x, y, z, yaw } = j.me, from = { x, y, z, yaw }; let k = 0; j.body = dt => car.sit(SEAT, k = min(1, k + dt / 1.3), from);
    yield* until(j, () => k >= 1, 4); yield* swing(j, 0); yield* wait(j, .4);
    return true;
  }

  function* ride(j) {
    const { car, run, ag } = j, { to } = j.o, from = { x: P.x, y: P.y, z: P.z, yaw: car.yaw }, doing = { sit: SIT, still: true, off: true }; let why = null, there = false, bad = null, closer = false;
    letGo(j); j.ride = carry({ id: 'taxi', ag, title: '총알택시로 달리는 중', to, dist: 8.5, focus: 1, pose: () => ({ ...car.sit(SEAT, 1, from), doing }), onEnd: w => { why = w; } });
    if (!j.ride) return 'exit';
    j.rode = true; car.free(); toast?.('🚕 총알택시 출발! 꽉 잡으세요');
    let beep = 2, late = 0;
    const go = (x, z, o) => run.goTo({ x, z }, { along: 0, siren: false, rush: true, onStop: () => { there = true; }, onFail: (r, w) => { if (closer && (j.early || !(c.off?.(ag) > 1.2))) there = true; else bad = w; }, ...o });
    let total = 0; if (!go(to.x, to.z, { reach: 160, ok: spots(to.x, to.z) })) bad ||= 'road';
    while (!there && !bad) {
      if (gone(j) || ag.spawnN !== j.spawn) { j.ride.end('lost'); return 'exit'; }
      if (!j.ride.step(j.dt)) return why === 'skip' ? 'skip' : 'exit';
      if (run.plan && !run.job && !j.early) { total ||= run.left; j.share = max(j.share, 1 - run.left / max(1, total)); }
      if (run.plan) j.ride.left(run.left);
      const v = ag.motion[1]; if ((late -= j.dt) <= 0) { late = .25; j.ride.line(`시속 ${round(v * 3.6)}km`); }
      // 앞을 막은 차 뒤에서는 경적을 울린다
      if ((beep -= j.dt) <= 0 && ag._who === 0 && v < 9 && ag._whoV < 6) { beep = 3 + Math.random() * 3; globalThis.__koopHorn?.(ag.motion[4], ag.motion[6], { style: v < 1 ? 'long' : 'double', kind: ag }); }
      if (!closer && !j.early && run.plan && !run.job && run.left < 150) { closer = true; run.fresh = true; go(to.x, to.z, { reach: 160, ok: spots(to.x, to.z) }); } // 가까이 오면 난간 같은 것까지 보고 내릴 자리를 다시 고른다
      if (j.halt) { // 가는 도중에 세워 달라고 했다: 조금 앞 길가에
        j.halt = false; j.early = closer = true; const m = ag.motion, on = 30 + v * v / 7 + max(0, c.off?.(ag) || 0) * 8; run.fresh = true; go(m[4] + m[7] * on, m[6] + m[8] * on, { reach: 160, onward: true, ok: spots(m[4] + m[7] * on, m[6] + m[8] * on) }); card.text('가까운 길가에 세우는 중', '');
      }
      yield;
    }
    if (bad) { j.ride.end('skip'); return 'skip'; }        // 길이 막혔다: 부른 쪽이 데려다준다
    if (!j.early) j.share = 1;
    j.ride.end('there'); return 'there';
  }

  function* leave(j) {
    const { car } = j, [x, z] = car.at(...car.stand(SEAT)), y = env.height(x, z, j.ag.motion[5] + .3), p = { x, y: Number.isFinite(y) ? y : j.ag.motion[5], z, yaw: car.yaw - PI / 2 };
    let k = 1; hold(j, { ...car.sit(SEAT, 1, p) }); j.body = () => car.sit(SEAT, k, p);
    yield* until(j, () => abs(j.ag.motion[1]) < .1, 2); yield* swing(j, 1); yield* until(j, () => (k = max(0, k - j.dt / 1.3)) <= 0, 4); j.body = null;
    yield* walk(j, car.handle(SEAT), car.yaw + PI / 2, .2, 4); yield* door(j, 0);
  }

  // ---- 끝: 무슨 일이 있어도 한 번 ----
  function over(j, why) {
    if (j.end) return; j.end = why; if (job === j) job = null;
    if (j.asked && !st.stay) card.hide(); if (j.ride && !j.ride.over) j.ride.end('lost');
    letGo(j); pin.hide(); const { run } = j; j.run = null; run?.release?.({ siren: false, home: false });
    j.car?.dispose(); j.car = null; if (j.driver) { j.driver.o.removeFromParent(); releaseCitizen(j.driver); }
    try { j.o.onEnd?.(why, j.share); } catch (e) { console.warn('[taxi]', e); }
  }

  // A change of body can also interrupt opening the door or riding, after ordinary cancellation closes.
  const changed = () => { if (job) over(job, 'left'); };
  globalThis.addEventListener?.('koop:body', changed);
  const api = {
    get busy() { return !!job; }, get job() { return job; },
    call(o) {
      if (job || !dispatch.call) return null;
      const j = job = { id: 'taxi', o, x: P.x, z: P.z, state: 'search', asks: 0, t: 0, dt: 0, share: 0, end: null, car: null, run: null, ride: null,
        get left() { return j.run?.left ?? 0; }, cancel() { if (['search', 'coming', 'waiting'].includes(j.state)) over(j, 'left'); }, stop() { if (j.state === 'riding' && !j.early) j.halt = true; } };
      j.tale = story(j); return j;
    },
    frame(dt) {
      const j = job; if (!j || !dt) return; j.dt = dt;
      if (!j.rode && j.o.here && !j.o.here()) { over(j, 'left'); return; }
      if ((j.state === 'boarding' || j.state === 'leaving') && j.seat && !held(j)) { over(j, j.rode ? 'exit' : 'left'); return; } // 날아올랐거나 다른 일이 몸을 가져갔다
      try { j.tale.next(); } catch (e) { console.warn('[taxi]', e); over(j, j.rode ? 'skip' : 'none'); }
      if (j.end) return;
      j.car?.step(dt);
      const m = j.ag?.active && j.run && !j.run.away && j.ag.motion;
      if (m && (j.state === 'coming' || j.state === 'waiting' && !j.asked) && st.mode === 'walk' && !st.metro) { const d = hypot(m[4] - P.x, m[6] - P.z); pin.show(g()?.camera, m[4], m[5] + 2.1, m[6], `🚕 ${round(d)}m`); } else pin.hide();
    },
    dispose() { globalThis.removeEventListener?.('koop:body', changed); changed(); pin.dispose(); },
  };
  dispatch.taxi = api;
  return api;
}
