// 부서져 못 움직이는 차를 치우는 일 (번들 밖 모듈, dispatch.js 가 부른다)
// 1) 불이 났으면 소방차가 먼저다(fires.js). 소방차가 도착했거나 불이 없으면 순찰차가 사고 차 뒤 같은 차로에 서서 경광등을 켠다.
// 2) 경찰관 하나가 고깔을 비스듬히 놓아 차로를 막고, 하나는 신호봉으로 차들을 옆 차로로 보낸다.
// 3) 불이 꺼지고 구급차도 일을 마치면 견인차가 온다. 옆으로 지나 사고 차 앞에 후진해 대고, 팔을 내리고, 쇠줄로 당겨 앞이나 뒤 바퀴를
//    받침에 얹고, 들어 올려 끌고 간다. 화면 밖으로 나가면 차고지에 간 것으로 친다.
// 4) 곁에 부서진 차가 더 있으면 이어서 치우고, 다 치우면 고깔을 걷고 떠난다.
// 치울 수 없는 차(두 바퀴, 13 m 넘는 차, 길 없는 곳, 옆으로 지날 자리가 없는 곳)는 예전처럼 안 보일 때 치워진다(vehicle-wear.js).
// 막는 자리는 사고 차와 바로 뒤 순찰차까지만 짧게 둔다. 좁은 길이면 차들이 중앙선을 넘거나 보도를 조금 밟고 번갈아 지나간다(past-scene.js).
//   s.hold: 아무도 못 들어간다.   s.wait: 마주 오는 쪽 차례다.   s.busy: 옆을 지나는 차가 있다
// 추정과 단순화: 실제 처리는 수십 분이다. 버스처럼 큰 차도 같은 5톤급 견인차가 끈다(실제로는 대형 견인차가 온다). 옷 색은 추정이고 표장은 없다.
import { wear } from './vehicle-wear.js';
import { createCrew } from './emergency-crew.js';
import { policeWear } from '../npc/citizen-double.js';
import { openTruck, openWreck, createProps, BAR, TOP, REEL } from './tow-kit.js';
import { solidsOf } from './moving-solids.js';
import { extension, canPull, axles, followAxle } from './tow-link.js';
export { trail } from './tow-link.js';
import { HAUL } from './dispatch.js';

const { sin, cos, atan2, hypot, min, max, abs, PI } = Math;
const SEE = 380, WAIT = 4, NEXT = 32, LONG = 13;          // 플레이어 둘레 m, 터지고 신고까지 초, 이어서 치우는 거리, 끌 수 있는 가장 긴 차
const TAPER = 8, CONES = 12, TRIES = 10;                 // 고깔로 비스듬히 막는 길이, 고깔 수, 길을 찾아보는 횟수
const ease = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;

/** 견인차 기사: 짙은 작업복에 주황 조끼(추정) */
export function towWear(look, id) {
  const f = look.hashOf(id) % 12 === 0, cloth = '#2b3038', p = look.archAvatar({ uuid: id, age: 30 + look.hashOf(id) % 28 }, f ? 'kr-office-f' : 'kr-office-m');
  delete p.trim;
  Object.assign(p, f ? { top: 'f-worker-top', legs: 'f-worker-legs', feet: 'f-worker-feet' } : { hair: 'm-crop', top: 'm-worker-top', legs: 'm-worker-legs', feet: 'm-worker-feet' });
  Object.assign(p.colors, { top: cloth, bottom: cloth, shoes: '#1d1a18' });
  return { profile: p, opts: { id, age: 40, gear: { gloves: '#5a4a34', chest: ['name', ['belt', '#141518']], sleeve: cloth,
    dye: { top: { [f ? 'White' : 'LightBrown']: cloth, Worker_Vest: '#d2560f', Worker_Yellow: '#dfe5e8' }, legs: { Brown: cloth, Brown_02: cloth, Brown2: '#1d2128' } } } } };
}
export function copWear(look, id) {
  const p = look.archAvatar({ uuid: id, age: 25 + look.hashOf(id) % 28 }, look.hashOf(id) & 256 ? 'kr-office-f' : 'kr-office-m');
  return { profile: p, opts: { id, age: 34, ...policeWear(p, look) } };
}

/** 길 e에서 앞으로 이어지는 길들을 하나로 잰다. goal 을 지나 room m 더 간다. at(S, lo): 자리와 방향, proj: 가장 가까운 [S, 오른쪽으로 벗어난 m] */
export function chainOf(e, goal, edges, sample, room = 45) {
  const links = [{ e, o: 0 }], q = [0, 0, 0, 0]; let len = e.L, need = Infinity;
  const at = (S, lo = 0) => {
    let k = links[0]; for (const l of links) if (l.o <= S) k = l;
    const s = max(0, min(k.e.L, S - k.o)), over = S - k.o - s; q[0] = s; sample(k.e, q, q);
    const [x, z, tx, tz] = q; return { x: x + tx * over - tz * lo, z: z + tz * over + tx * lo, tx, tz, e: k.e, s, over };
  };
  const proj = (x, z) => {
    let b = 0, bd = Infinity; const look = (a, c, d) => { for (let S = a; S <= c; S += d) { const p = at(S), g = hypot(p.x - x, p.z - z); if (g < bd) { bd = g; b = S; } } };
    look(0, len, 1.5); look(max(0, b - 1.5), b + 1.5, .1); const p = at(b); return [b, -(x - p.x) * p.tz + (z - p.z) * p.tx, bd];
  };
  for (let n = 0; n < 12 && len < need; n++) {
    const [S, , d] = proj(goal.x, goal.z); if (d < 12 && S < len - .2) need = S + room; if (len >= need) break;
    const last = links.at(-1).e, found = need < Infinity; let best = null, bc = Infinity;
    for (const a of edges) {
      if (a.u !== last.v || a.v === last.u || a.dead || a.cf || links.some(l => l.e === a)) continue;
      const dot = last.dx1 * a.dx0 + last.dz1 * a.dz0; if (dot < .5) continue;
      let g = 0; if (!found) { g = Infinity; for (let s = 0; s <= a.L; s += max(2, a.L / 12)) { q[0] = s; sample(a, q, q); g = min(g, hypot(q[0] - goal.x, q[1] - goal.z)); } }
      const cost = g + (1 - dot) * 30; if (cost < bc) { bc = cost; best = a; }
    }
    if (!best) break; links.push({ e: best, o: len }); len += best.L;
  }
  return { links, at, proj, get len() { return len; } };
}
export function createService(c) {
  const { THREE, scene, st, dispatch, toast, G } = c, given = new Map(), orphans = [], stats = { scenes: 0, towed: 0, failed: 0, cones: 0 };
  const crew = createCrew(c, { blows: m => m.id.startsWith('tow-') ? 'citizen' : 'officer' }), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 });
  let S = null, look = 0, serial = 0, seen = new Map(), props = null, closed = false;

  // A police impound uses the same operator, hook and haul as a wreck.
  // A replacement in the player's one vehicle slot never inherits the order.
  let impound;
  const current = () => G()?.fleet?.currentId;
  const reserved = (order, p) => order.car === st.car && order.id === current() &&
    st.mode !== 'drive' && near(p, st.car.pos, 1.5) && abs(p.y - st.car.pos.y) < 2;
  const booked = () => impound && reserved(impound, impound);
  const stillMine = w => w.order ? reserved(w.order, w) : st.car?.wrecked && st.mode !== 'drive';
  dispatch.impound = (car, taken) => {
    if (closed || car !== st.car || car.boat || car.pos.y < -1000 || st.mode === 'drive') return false;
    // 'me' is a reusable fleet slot. A failed pickup of a previous car
    // must not suppress a new police order.
    given.delete('me');
    impound = { car, id: current(), x: car.pos.x, y: car.pos.y, z: car.pos.z, taken };
    look = 0;
    return true;
  };

  // ---- 부서진 차 ----
  const mineSpec = () => G()?.fleet?.currentSpec;
  function wrecks() {
    const W = wear(), out = [];
    for (const [ag, r] of W.recs) if (r.ag && r.wrecked && !ag.towed && !ag.skid && r.kind !== 'moto' && !ag.im?.riderSlots && ag.len < LONG && (ag.parked ? typeof ag.bay === 'string' : ag.active)) { const m = ag.motion; out.push({ id: ag, ag, x: m[4], y: m[5], z: m[6], yaw: m[9], len: ag.len, wid: ag.wid, base: ag.im.wB || ag.len * .58, height: r.height || 1.5 }); }
    const k = st.car, s = mineSpec();
    if ((k?.wrecked || booked()) && !hauls.some(j => j.w.me) && !k.boat && !k.smoke && st.mode !== 'drive' && k.pos.y > -1000 && !(k.agl > 1) && /car|bus|truck/.test(s?.kind || 'car') && (s?.length || 4.6) < LONG) out.push({ id: 'me', me: true, order: booked() ? impound : null, x: k.pos.x, y: k.pos.y, z: k.pos.z, yaw: k.yaw + PI, len: s?.length || 4.6, wid: s?.width || 1.85, base: s?.wheelbase || (s?.length || 4.6) * .58, height: s?.height || 1.5 });
    return out;
  }
  const near = (a, b, r) => hypot(a.x - b.x, a.z - b.z) < r;
  const burning = p => (wear().fires?.() || []).some(f => !f.aloft && near(f, p, NEXT)) || (G()?.fires || []).some(f => f.strength > 0 && near(f, p, NEXT));
  const working = (kind, p, r) => dispatch.runs.find(q => q.kind === kind && near({ x: q.ag.motion[4], z: q.ag.motion[6] }, p, r) && q.state === 'there');
  const edges = (x, z) => { const L = new Set(); c.eachNear(x, z, e => { if (!e.dead) L.add(e); }, 1); return [...L]; };
  const laneW = e => { const n = c.laneCount(e); return n > 1 ? abs(c.laneOffset(e, 1, 1.9, e.L / 2) - c.laneOffset(e, 0, 1.9, e.L / 2)) : min(3.4, (e.w || 6) / 2); };
  /** 옆으로 lo m 벗어난 자리의 차로 */
  const laneAt = (e, s, lo) => { let b = 0, bd = Infinity; for (let i = 0; i < c.laneCount(e); i++) { const d = abs(c.laneOffset(e, i, 1.9, s) - lo); if (d < bd) { bd = d; b = i; } } return b; };
  const sideOf = (e, s, w, along) => { const o = [min(e.L, max(0, s + along)), 0, 0, 0]; c.sample(e, o, o); return -(w.x - o[0]) * o[3] + (w.z - o[1]) * o[2]; };
  /** 사고 차가 이 길의 이쪽 차로에 있나. 건너편에 서면 막지도 싣지도 못한다 */
  const ours = (w, along) => (e, s) => sideOf(e, s, w, along) > min(0, c.laneOffset(e, 0, 1.9, s)) - 1;
  // 막을 쪽: 사고 차로부터 길가까지(-1: 차들이 왼쪽으로 지난다) 또는 가운데 선까지(1). 막는 차로가 적은 쪽
  const sideFor = (n, lane) => n > 1 && lane + 1 < n - lane ? 1 : -1;
  /** 막힌 자리(가운데가 c0, 열린 쪽이 side)를 지나는 길 e의 s에서 차로 l이 막혔으면 비켜 갈 차로, 아니면 -1 */
  function detour(e, s, l, c0, side) {
    const n = c.laneCount(e), shut = i => side * (c.laneOffset(e, i, 1.9, s) - c0) < 1; if (n < 2 || !shut(l)) return -1;
    for (let i = l + side; i >= 0 && i < n; i += side) if (!shut(i)) return i; return -1;
  }
  // 차의 네 모서리를 길 좌표로: [S0, S1, 왼쪽 끝, 오른쪽 끝]
  function span(ch, w) {
    const b = [Infinity, -Infinity, Infinity, -Infinity], [s0, l0] = ch.proj(w.x, w.z), p = ch.at(s0), a = w.yaw - atan2(p.tx, p.tz), h = w.len / 2, k = w.wid / 2;
    const ds = abs(cos(a)) * h + abs(sin(a)) * k, dl = abs(sin(a)) * h + abs(cos(a)) * k; b[0] = s0 - ds; b[1] = s0 + ds; b[2] = l0 - dl; b[3] = l0 + dl; return b;
  }

  // ---- 현장 ----
  function open(w, now) {
    S = { id: ++serial, w, x: w.x, y: w.y, z: w.z, t: 0, police: null, tow: null, cones: [], cops: [], scripts: [], n: 0, fails: 0, call: 0, next: 0, tries: 0, far: 0, sent: false, over: false, hold: false, side: -1, shut: null, t0: now };
    // The arresting officers already control this stop. Waiting for a
    // second patrol and cones can outlast the ride to the station.
    if (w.order) S.alone = true;
    stats.scenes++; wear().keep?.(w.id, true);
  }
  function close(why) {
    if (!S) return; const s = S; S = null;
    if (s.snow) { if (s.tow) endTow(s.tow, why); props?.dispose(); props = null; return; }
    if (s.tow) endTow(s.tow, why); for (const a of c.agents) a.shut = null;
    for (const w of wrecks()) if (near(w, s, NEXT + 10)) { wear().keep?.(w.id, false); if (why !== 'clear' && !w.order) given.set(w.id, dispatch.now + 120); }
    for (const m of s.cops) m.remove(); props?.dispose(); props = null; s.over = true;
    if (s.police && s.police.state !== 'end') s.police.release({ siren: false });
    look = 2;
  }
  const refused = s => { s.call = dispatch.now + 3; return dispatch.why === 'busy' ? false : ++s.n > TRIES; };

  const refusedTow = s => { s.next = dispatch.now + 3; return dispatch.why === 'busy' ? false : ++s.tries > TRIES; };

  // ---- 경찰 ----
  function callPolice(s) {
    const fire = dispatch.runs.some(r => r.kind === 'firetruck' && near(r, s, NEXT) && r.state !== 'haul'), along = s.far = (fire ? 25 : 11) + s.w.len / 2;
    const run = dispatch.call({ kind: 'police', x: s.x, z: s.z, y: s.y, along, min: 6, reach: 60, side: ours(s.w, along), lane: (e, q) => laneAt(e, q, sideOf(e, q, s.w, along)), onStop: r => { if (S === s) s.scripts = [settle(s, r)]; }, onEnd: () => { if (S !== s) return; s.police = null; if (!s.done) { for (const m of s.cops) m.remove(); s.cops = []; s.alone = true; } } });
    if (run) { s.police = run; s.n = 0; } else if (refused(s)) { s.alone = true; s.n = 0; }
  }
  // 차로를 옮기다 비스듬히 선 순찰차는 조금 더 굴러 제 차로 가운데에 선다. 옆 차로에 걸치면 버스가 지나가지 못한다
  function* tuck(s, run, lane, end = Infinity) {
    const ag = run.ag, m = ag.motion, job = { run, ch: chainOf(ag.edge, s, edges(s.x, s.z), c.sample) }, [q0, l0] = job.ch.proj(m[4], m[6]), p = job.ch.at(q0);
    // 건너편에서 와서 좁은 길 가운데 섰으면 제 차로도 지나가는 길이므로 사고 차 쪽 차로에 붙는다
    const [qw, lw] = job.ch.proj(s.w.x, s.w.z), over = c.laneCount(p.e) < 2 && lw < min(0, c.laneOffset(p.e, 0, 1.9, p.s)) - 1 && qw - q0 > 3 && qw - q0 < 40, goal = over ? lw : c.laneOffset(p.e, lane(p, l0), ag.wid, p.s), off = goal - l0;
    const room = min(job.ch.len - 1, end - ag.len / 2, ...wrecks().filter(w => near(w, s, NEXT)).map(w => span(job.ch, w)).filter(k => k[1] > q0).map(k => k[0] - ag.len / 2 - 3.5)) - q0, far = 2 + 3 * abs(off), go = room < far * .45 && q0 > far + 1 ? -far : min(room, far), dir = go < 0 ? -1 : 1; // 앞이 막혔으면 물러나며 옮긴다
    if (abs(off) > .3 && abs(go) > 2) for (let q = 0, t = dispatch.now, end = t + 40; q < abs(go) && t < end;) {
      yield; if (ag.skid) break; const d = min(abs(go) - q, min(2, .4 + .8 * (abs(go) - q)) * (dispatch.now - t)); t = dispatch.now; if (busy({ ...job, w: s.w, s }, dir)) continue; q += d;
      const k = q / abs(go); put(job, q0 + q * dir, l0 + off * ease(k), off * 6 * k * (1 - k) / go, d * dir);
    }
  }
  function* settle(s, run) {
    yield* tuck(s, run, (p, l0) => run.lane >= 0 && run.on === p.e ? run.lane : laneAt(p.e, p.s, l0));
    if (S === s && run.state === 'there') guard(s, run);
  }
  // 순찰차가 섰다: 막을 차로와 고깔 자리를 정하고 두 사람이 내린다
  function guard(s, run) {
    const m = run.ag.motion, L = edges(s.x, s.z), ch = s.ch = chainOf(run.ag.edge, s, L, c.sample), b = wrecks().filter(w => near(w, s, NEXT)).map(w => span(ch, w)), [sp, lp] = ch.proj(m[4], m[6]);
    const q = ch.at(sp), n = c.laneCount(q.e), lane = laneAt(q.e, q.s, lp), side = s.side = sideFor(n, lane), w = laneW(q.e);
    const c0 = c.laneOffset(q.e, lane, 1.9, q.s), kerb = side < 0 ? c.laneOffset(q.e, n - 1, 1.9, q.s) + w / 2 - .3 : c.laneOffset(q.e, 0, 1.9, q.s) - w / 2 + .3;
    let line = c0 + side * w / 2; for (const k of b) line = side < 0 ? min(line, max(k[2] - .35, line - 1)) : max(line, min(k[3] + .35, line + 1));
    const ahead = b.filter(k => k[1] > sp), end = ahead.length ? max(...ahead.map(k => k[1])) + 1.5 : sp + 6, back = sp - run.ag.len / 2 - .8, t0 = max(.5, back - TAPER);
    s.lane = lane; s.shut = { from: t0, back, end, line, c0, edge: q.e };
    s.before = L.filter(e => e.v === q.e.u && e.u !== q.e.v && !e.cf && e.dx1 * q.e.dx0 + e.dz1 * q.e.dz0 > .8).map(e => [e, -e.L]); // 바로 앞 토막에서부터 비키게 한다
    const spots = []; if (back - t0 > 4) for (let i = 0; i < 5; i++) spots.push([mix(back, t0, i / 4), mix(line, kerb, i / 4)]);
    for (let i = 0, k = min(CONES - spots.length, max(1, Math.round((end - sp) / 5))); i < k; i++) spots.push([mix(sp + 1, end, k < 2 ? 0 : i / (k - 1)), line]);
    props ||= createProps(THREE, scene, mat, CONES); props.at(s.x, s.y, s.z);
    s.cones = spots.map(([a, l]) => { const p = ch.at(a, l); return { x: p.x, z: p.z, y: c.surf(p.x, p.z, s.y), on: false }; });
    const cop = k => { const [x, z] = run.place(k * 1.5, .3), p = crew.add({ id: `crash-cop-${s.id * 37 % 991}-${k > 0 ? 'l' : 'r'}`, dress: copWear, x, z, y: m[5], yaw: m[9] }); s.cops.push(p); return p; };
    s.scripts = [layer(s, cop(1)), waver(s, cop(-1))];
    if (near(s, st.pos, 120)) toast?.('🚓 경찰이 사고 차 뒤에서 차로를 막습니다', 'tip');
  }
  const pause = function* (t) { for (const e = dispatch.now + t; dispatch.now < e;) yield; };
  const walk = function* (m, x, z, o = {}, limit = 30) { for (const e = dispatch.now + limit; dispatch.now < e;) { if (m.go(x, z, o) && !m.down) break; yield; } };
  const ready = function* (m) { const e = dispatch.now + 12; while ((!m.ready || m.down) && dispatch.now < e) yield; };
  const aboard = function* (s, m, k) { const r = s.police; if (r) { const [x, z] = r.place(k * 1.5, .3); yield* walk(m, x, z, { speed: 3.2, near: .5 }, 25); } m.remove(); const i = s.cops.indexOf(m); if (i >= 0) s.cops.splice(i, 1); };
  // 고깔을 놓고, 다 끝나면 걷는 사람
  function* layer(s, m) {
    yield* ready(m); yield* pause(.4);
    const visit = function* (i, on) {
      const q = s.cones[i], now = props.cones[i], [x, z] = on ? [q.x, q.z] : [now.x, now.z], a = atan2(m.x - x, m.z - z);
      yield* walk(m, x + sin(a) * .5, z + cos(a) * .5, { speed: 3.2, near: .3, face: [x, z] }, 14); m.face([x, z]); m.act('pick_up'); yield* pause(.6);
      globalThis.__koopSfx?.cue?.('hit_prop', .12, x, z, { late: true, rate: 1.2 });
      if (on) { props.put(i, q.x, q.y, q.z); q.on = true; stats.cones++; } else { props.take(i); q.on = false; } m.act(null); yield* pause(.1);
    };
    // 기다리는 차 밑이나 바로 코앞에는 놓지 않는다. 그 차가 꺾어 나갈 수 없게 된다
    const taken = q => c.agents.some(a => { const k = a.motion, x = q.x - k[4], z = q.z - k[6], f = x * k[7] + z * k[8]; return a.active && a.edge && !a.em && a !== s.w.ag && f > -a.len / 2 - .4 && f < a.len / 2 + 2.5 && abs(x * k[8] - z * k[7]) < a.wid / 2 + .4; });
    for (let i = 0; i < s.cones.length; i++) if (!taken(s.cones[i])) yield* visit(i, true);
    s.shutAt = dispatch.now;
    { const p = s.ch.at(s.shut.back + 3, s.shut.c0 - s.side * 1.6); yield* walk(m, p.x, p.z, { speed: 3.2, face: [s.x, s.z] }); }
    while (!s.done) { m.face([s.x, s.z]); yield; }
    for (let i = s.cones.length - 1; i >= 0; i--) if (s.cones[i].on) yield* visit(i, false);
    s.packed = true; yield* aboard(s, m, 1);
  }
  // 신호봉으로 차들을 비켜 보내는 사람. 견인차가 움직이거나 마주 오는 차가 지나갈 차례면 세운다
  function* waver(s, m) {
    yield* ready(m); yield* pause(.4);
    const g = s.shut, a = max(1, g.back - (g.back - g.from) * .45), p = s.ch.at(a, g.c0 - s.side * .3), back = s.ch.at(g.back + 5.5, g.c0 - s.side * 1.7), yaw = atan2(-p.tx, -p.tz);
    yield* walk(m, p.x, p.z, { speed: 3.2, near: .3, face: yaw });
    while (!s.packed) { if (s.pull && !m.down) { m.act(null); m.go(back.x, back.z, { speed: 3.2, near: .4, face: [p.x, p.z] }); } /* 갇힌 차가 나갈 자리를 비켜 준다 */ else if (m.at && hypot(m.x - p.x, m.z - p.z) < 1 && !m.down) { m.face(yaw); m.act(s.hold || s.wait ? 'baton_stop' : 'baton', { side: s.side < 0 ? 'R' : 'L' }); } else if (!m.down) m.go(p.x, p.z, { speed: 3.2, near: .3, face: yaw }); yield; }
    m.act(null); yield* aboard(s, m, -1);
  }
  // 막힌 차로에 이미 갇혀 선 차를 앞에서부터 하나씩 열린 차로로 빼낸다. 옆이 비지 않으면 뒤에서 오는 차를 잠깐 세운다
  function guide(s, dt) {
    const g = s.shut, ch = s.ch, row = [], nose = ch.proj(s.w.x, s.w.z)[0];
    for (const l of ch.links) for (const a of c.agents) if (a.active && a.edge === l.e) row.push([a, l.o + a.motion[0]]);
    const goal = a => { const to = detour(a.edge, a.motion[0], a.lane, g.c0, s.side); return to >= 0 ? to : a.lane; }, list = [];
    for (const [a, q] of row) {
      if (a.em || a.yard || a.condition === 0) continue; const m = a.motion, to = goal(a), off = c.laneOffset(a.edge, to, a.wid, m[0]) - a.lo;
      if (q < g.from - 25 || q > nose || m[1] > .6 || abs(off) < .4 || a.turn && a.edge.L - m[0] < 30) { a.held = 0; continue; }
      a.held = (a.held || 0) + dt; if (a.held > 3) list.push({ a, q, to, off, d: Math.sign(off) });
    }
    if (!list.length) { s.pull = null; return; }
    // 가려는 쪽 띠에 나란히 선 차(0), 뒤에서 오는 차(1), 앞을 막은 차(2)를 fn에 알린다
    const beside = ({ a, q, off, d }, fn) => {
      for (const [b, k] of row) {
        if (b === a) continue; const dl = (b.lo - a.lo) * d, gap = (a.len + b.len) / 2, w = (a.wid + b.wid) / 2, in_ = dl > .3 && dl < abs(off) + w;
        if (in_ && abs(k - q) < gap + (b.em || b.condition === 0 ? -.2 : .8)) fn(0, b); else if (in_ && k < q && k > q - gap - 14) fn(1, b, q - gap - k);
        if (k > q && k - q < gap + .5 && abs(b.lo - a.lo) < w) fn(2, b);
      }
      if (crew.list.some(p => { const [k, l] = ch.proj(p.x, p.z), n = (l - a.lo) * d; return abs(k - q) < a.len / 2 + .4 && n > 0 && n < abs(off) + a.wid / 2 + .4; })) fn(0);
    };
    // 하던 차, 옆이 빈 차 가운데 가장 앞, 그것도 없으면 가장 앞 차의 뒤를 세우고 기다린다
    const free = p => { let ok = true; beside(p, (n, b, far) => { if (!n || n === 1 && b.motion[1] > 2.5 && far < 5) ok = false; }); return ok; };
    list.sort((x, y) => (y.a === s.pull) - (x.a === s.pull) || y.q - x.q); const clear = list.find(free), pick = clear || list[0], { a, off, to, d } = pick, m = a.motion;
    let front = hypot(m[4] - s.w.x, m[6] - s.w.z) > (a.len + s.w.len) / 2 + .4; s.pull = a;
    beside(pick, (n, b) => { if (n === 1 && !b.em) b.motion[2] = max(b.motion[2], .3); else if (n === 2) front = false; });
    if (!clear) return; a.lane = to; a.shiftE = a.edge; a.lo += d * min(abs(off), .9 * dt); if (front) m[0] = min(a.edge.L - .1, m[0] + .5 * dt); m[2] = 0;
  }
  // 막힌 차로의 차는 미리 옆 차로로, 옆으로 지나는 차는 다 지날 때까지, 견인차가 움직일 때는 그 앞에 세운다
  function steer(s) {
    const g = s.shut, ch = s.ch; if (!g) return;
    const E = new Map([...s.before, ...ch.links.map(l => [l.e, l.o])]), two = c.laneCount(g.edge) < 2 && !g.edge.ow, me = s.hold && s.tow?.q || Infinity;
    for (const a of c.agents) {
      if (!a.active || a.em || a.yard || a.condition === 0) continue; const m = a.motion, o = E.get(a.edge); // yard: past-scene.js가 몰고 있는 차
      if (o !== undefined) {
        const q = o + m[0];
        if (q > g.from - 110 && q < g.end) { const to = detour(a.edge, m[0], a.lane, g.c0, s.side); if (to >= 0) { a.otE = a.shut = a.edge; a.otL = to; } } else if (a.shut) a.shut = null;
        if (a.swT > 0 && q > g.from - 6 && q < g.end + 2) a.swT = max(a.swT, .6);
        if (s.hold && q > g.from - 14 && q < min(g.from - 1, me - 5)) m[2] = max(m[2], .3);
      } else if (s.hold && two && abs(m[4] - s.x) + abs(m[6] - s.z) < 90) { const p = ch.at(g.end + 26); if (m[7] * p.tx + m[8] * p.tz < -.5 && abs((m[4] - p.x) * p.tx + (m[6] - p.z) * p.tz) < 7 && abs((m[6] - p.z) * p.tx - (m[4] - p.x) * p.tz) < 7) m[2] = max(m[2], .3); }
    }
  }

  // ---- 견인차 ----
  // Reuse the crash crew and the animated truck without calling the police.
  // Stop upstream of the obstruction to check the passing path. An aligned
  // truck approaching a spot already ahead can back straight onto the car.
  dispatch.recover = (a, dropped) => {
    if (S || closed || !a.active || a.towed || !a.edge || a.condition === 0) return null;
    const m = a.motion, w = { id: a, ag: a, spawn: a.spawnN, x: m[4], y: m[5], z: m[6],
      yaw: m[9], len: a.len, wid: a.wid, base: a.im.wB || a.len * .58 };
    const u = sin(w.yaw), v = cos(w.yaw);
    // No passing space. Route around the obstruction, pull through the
    // junction ahead and reverse down the same road with the lift facing it.
    const narrow = (a.edge.ly?.free || a.edge.w) < a.wid + 2.4 + .75;
    const nearby = edges(w.x, w.z);
    // Include the casualty's own segment even if the stop is across a
    // junction. A chain starting at the truck would clip the axle to q=0.
    const forward = chainOf(a.edge, w, nearby, c.sample, narrow ? 104 : 32);
    let blocked, stops;
    if (narrow) {
      blocked = new Set(nearby.filter(e => e === a.edge || e.u === a.edge.v && e.v === a.edge.u));
      stops = new Map();
      for (const l of forward.links.slice(1)) {
        const ahead = l.o - m[0];
        if (ahead > 90 || l.e.dead || l.e.tun) break;
        if (nearby.some(e => e.v === l.e.u && e.u !== l.e.v && !blocked.has(e) &&
            !forward.links.some(q => q.e === e))) stops.set(l.e, ahead);
      }
      if (!stops.size) return null;
    }
    const ok = (e, q, x, z, tx, tz) => {
      if (narrow) return stops.has(e) && q <= 16 && stops.get(e) + q >= 12;
      const dx = x - w.x, dz = z - w.z, along = dx * u + dz * v;
      if (e.tun || tx * u + tz * v < .72 || abs(dx * v - dz * u) > 6) return false;
      return along <= -14 && along >= -38 ||
        along >= 10 && along <= 20 && forward.links.some(l => l.e === e);
    };
    const s = { w, x: w.x, y: w.y, z: w.z, snow: true, dropped, t0: dispatch.now, alone: true, hold: false };
    const job = { s, w, dt: 0, id: ++serial };
    const run = dispatch.call({ kind: 'tow', x: w.x, y: w.y, z: w.z, along: narrow ? -14 : 21, min: 9, reach: narrow ? 108 : 40, blocked,
      ok, lane: e => min(a.lane, c.laneCount(e) - 1),
      onStop: r => {
        if (job.end) return;
        job.narrow = narrow;
        if (narrow || forward.links.slice(1).some(l => l.e === r.ag.edge) &&
            (r.ag.motion[4] - w.x) * u + (r.ag.motion[6] - w.z) * v > 0) job.back = forward;
        arrive(job);
      }, onEnd: (r, why) => endTow(job, why) });
    if (!run) return null;
    job.run = run; s.tow = job; S = s;
    props = createProps(THREE, scene, mat, 0); props.at(w.x, w.y, w.z);
    return run;
  };

  function callTow(s, w) {
    const job = { s, w, dt: 0, run: null, truck: null, body: null, man: null, script: null, end: false, loaded: false, id: ++serial };
    const p = s.police && s.shut ? s.police.ag.motion : null, along = p ? hypot(p[4] - w.x, p[6] - w.z) + 22 : s.alone ? w.len / 2 + 16 : hypot(s.w.x - w.x, s.w.z - w.z) + (s.far || 11 + w.len / 2) + 22; // 순찰차보다 먼저 와도 그 자리와 고깔을 비워 둔다
    // A stop on a crossing road can put a wall between the lift and the
    // vehicle. Use the existing bounded retry budget on other approaches.
    if (s.target !== w.id) { s.target = w.id; s.rejected = new Set(); s.fails = 0; }
    const sameSide = ours(w, along);
    const on = w.ag?.edge, outer = !!on && laneAt(on, w.ag.motion[0], w.ag.lo) === c.laneCount(on) - 1; // 막힌 차로의 순찰차 뒤에서 기다린다. 열린 차로에 서면 그 길까지 막힌다
    const run = dispatch.call({ kind: 'tow', x: w.x, z: w.z, y: w.y, along, min: 8, reach: 60, side: (e, q) => !s.rejected.has(e) && sameSide(e, q), lane: (e, q) => outer ? c.laneCount(e) - 1 : laneAt(e, q, sideOf(e, q, w, along)), onStop: () => { if (!job.end) arrive(job); }, onEnd: (r, why) => endTow(job, why) });
    if (!run) { if (refusedTow(s)) giveUp(s, w); return; }
    job.run = run; s.tow = job; s.tries = 0; if (near(w, st.pos, 150) || w.me) toast?.(w.order ? '🛻 견인차가 단속된 내 차를 옮기러 옵니다' : '🛻 견인차가 사고 차를 실으러 옵니다', w.me ? 'must' : 'tip');
  }
  function giveUp(s, w) { stats.failed++; s.tries = 0; given.set(w.id, dispatch.now + (w.order && !near(w, st.pos, SEE) ? 25 : 240)); wear().keep?.(w.id, false); }
  function arrive(job) { job.truck = openTruck(THREE, scene, job.run.ag, c.veil); job.t = dispatch.now - job.s.t0; job.script = job.s.snow || job.w.order ? work(job) : turn(job); }
  /** 먼저 온 견인차는 불이 꺼지고 차로가 막힐 때까지 뒤에서 기다린다 */
  function* turn(job) {
    const { s } = job, ch = chainOf(job.run.ag.edge, s, edges(s.x, s.z), c.sample), a = s.shut && s.ch.at(s.shut.from);
    yield* tuck(s, job.run, p => s.side > 0 ? 0 : c.laneCount(p.e) - 1, a ? ch.proj(a.x, a.z)[0] - 1 : ch.proj(s.x, s.z)[0] - s.w.len / 2 - 21); // 기다리는 동안 열린 쪽을 비운다
    while (!clearFor(s)) yield; const w = first(s); if (w) job.w = w; yield* work(job); }
  function endTow(job, why) {
    if (job.end) return; job.end = true; const s = job.s; job.man?.remove(); props?.cable(null); job.truck?.dispose(); if (job.solid) solidsOf(c.coll)?.remove(job.solid);
    if (s.snow) {
      if (S === s) { S = null; props?.dispose(); props = null; }
      if (job.held && job.w.ag.spawnN === job.w.spawn && job.w.ag.towed) detach(job);
      job.held = false;
    } else if (s.tow === job) { s.tow = null; s.hold = false; if (!job.loaded) { s.next = dispatch.now + 6; if (++s.fails > 2) { s.fails = 0; giveUp(s, job.w); } } }
    const i = hauls.indexOf(job); if (i >= 0) hauls.splice(i, 1);
    if (job.body) orphans.push(job.body); // 도중에 끊기면 그 자리에 남았다가 안 보일 때 치워진다
    if (job.held && job.w.ag?.towed && job.w.ag.spawnN === job.w.spawn) { const m = job.w.ag.motion; m[10] = m[1] = 0; m[5] = c.surf(m[4], m[6], m[5]); c.veil(job.w.ag, false); free(job.w.ag, 0); }
    if (job.held && job.w.me) wear().keep?.('me', false);
    if (job.run && job.run.state !== 'end') job.run.release();
  }
  const hauls = [], free = (ag, gone) => { ag.towed = false; wear().keep?.(ag, false); if (gone) { ag.condition = 100; wear().drop(ag); if (c.hide) c.hide(ag); else ag.active = false; } };
  // 길 좌표 (S, lo)에 견인차를 놓는다. slope: 옆으로 가는 비율
  function put(job, q, lo, slope, moved) {
    const { run: { ag } } = job, m = ag.motion, p = job.ch.at(q, lo), k = 1 / hypot(1, slope), hx = (p.tx - p.tz * slope) * k, hz = (p.tz + p.tx * slope) * k;
    m[4] = p.x; m[6] = p.z; m[7] = hx; m[8] = hz; m[9] = atan2(hx, hz); const y = c.surf(p.x, p.z, m[5]); if (abs(y - m[5]) < 1.5) m[5] = y;
    m[10] = -atan2(max(-.6, min(.6, c.surf(p.x + hx * 1.8, p.z + hz * 1.8, m[5]) - m[5])), 1.8);
    ag.edge = p.e; m[0] = p.s; ag.lo = lo; ag.lane = laneAt(p.e, p.s, lo); ag.wp = (((ag.wp || 0) + moved / (6.283 * (ag.im.wR || .5))) % 1 + 1) % 1;
    job.q = q; job.lo = lo; job.at = [p.x, p.z];
  }
  // 가려는 쪽에 차나 사람이 있나
  function busy(job, dir) {
    const m = job.run.ag.motion, test = (x, z, h, w) => { const dx = x - m[4], dz = z - m[6], a = (dx * m[7] + dz * m[8]) * dir, l = abs(dx * m[8] - dz * m[7]); return a > 0 && a < 3.8 + h + (dir > 0 ? 3.5 : 1.8) && l < 1.25 + w + .25; };
    for (const a of c.agents) if (a.active && a !== job.run.ag && a !== job.w.ag && a !== job.s.police?.ag && a.condition !== 0 && abs(a.motion[4] - m[4]) < 25 && abs(a.motion[6] - m[6]) < 25 && test(a.motion[4], a.motion[6], a.len / 2 * abs(a.motion[7] * m[7] + a.motion[8] * m[8]) + .9 * abs(a.motion[7] * m[8] - a.motion[8] * m[7]), a.wid / 2)) return true;
    const k = st.car; if (k && !job.w.me && test(k.pos.x, k.pos.z, 2.3, 1)) return true;
    return st.mode === 'walk' && test(st.pos.x, st.pos.z, .4, .3) || crew.list.some(p => p !== job.man && test(p.x, p.z, .4, .3));
  }
  // to 까지 몬다. lat(S): 옆 자리. 막히면 기다리고, 너무 오래면 false
  function* drive(job, to, top, lat) {
    const dir = to >= job.q ? 1 : -1; let v = 0, stuck = 0;
    while (abs(to - job.q) > .02) {
      const m = job.run.ag.motion; if (job.run.ag.skid) { yield; continue; }
      if (hypot(m[4] - job.at[0], m[6] - job.at[1]) > 1.2) return false; // 들이받혀 밀려났다
      const wait = busy(job, dir); if ((stuck = wait ? stuck + job.dt : max(0, stuck - job.dt)) > 45) return false;
      const want = wait ? 0 : min(top, Math.sqrt(1.6 * abs(to - job.q)) + .05); v += max(-3 * job.dt, min(1.1 * job.dt, want - v));
      const d = min(abs(to - job.q), v * job.dt) * dir; if (dir < 0) globalThis.__koopSfx?.hold?.('reverse_beep', .3, m[4], m[6], { ref: 10, far: 110 }); const q = job.q + d, lo = lat(q); put(job, q, lo, (lat(q + .3) - lat(q - .3)) / .6, d); yield;
    }
    return true;
  }
  const bumper = (job, k = 0) => { const { w } = job, n = job.nose; return [w.x + sin(w.yaw) * n * (w.len / 2 - .1) + cos(w.yaw) * k, w.z + cos(w.yaw) * n * (w.len / 2 - .1) - sin(w.yaw) * k]; };
  const reel = job => { const m = job.run.ag.motion, [s, y, a] = REEL; return [m[4] + m[7] * a + m[8] * s, m[5] + y, m[6] + m[8] * a - m[7] * s]; };
  const fail = (job, why) => { stats.why = why; job.run.release(); };

  // A truck can fit on the road while a wreck is stuck behind a corner.
  // Trace the winch stroke on a copy before attaching or taking custody.
  function clearStroke(job, x, z) {
    if (!c.coll?.push) return true;
    const w = { ...job.w }, test = { w, nose: job.nose };
    axles(test);
    const { x: x0, z: z0 } = test.N;
    const steps = Math.ceil(hypot(x - x0, z - z0) / .4);
    const radius = w.wid * .48, half = w.len / 2 - radius, point = {};
    for (let i = 1; i <= steps; i++) {
      followAxle(test, mix(x0, x, i / steps), mix(z0, z, i / steps));
      const u = sin(w.yaw), v = cos(w.yaw);
      for (let k = -1; k <= 1; k++) {
        point.x = w.x + k * u * half;
        point.z = w.z + k * v * half;
        if (c.coll.push(point, radius, w.y + .8)) return false;
      }
    }
    return true;
  }

  // In a one-car alley the mapped centre can graze opposite building
  // corners. Ease away from each pinch point, staying inside the kerbs.
  // The normal clearance pass below still rejects an obstructed path.
  function alleyLine(ch, from, to, line, ag) {
    if (!c.coll?.push) return line;
    const stops = [], point = {}, half = ag.wid / 2;
    for (let q = from; q < to; q += .5) {
      const p = ch.at(q, line(q));
      point.x = p.x; point.z = p.z;
      if (!c.coll.push(point, half, c.surf(p.x, p.z, ag.motion[5]) + .8)) continue;
      const side = Math.sign((point.z - p.z) * p.tx - (point.x - p.x) * p.tz);
      const prev = stops.at(-1);
      if (prev && prev.side === side && q - prev.hi <= 2) prev.hi = q;
      else stops.push({ lo: q, hi: q, side });
    }
    if (!stops.length) return line;
    return q => {
      let offset = line(q);
      for (const k of stops) {
        const d = max(k.lo - q, q - k.hi, 0);
        if (d >= 5) continue;
        const e = ch.at(q).e, room = min(.65, max(0, (e.ly?.free || e.w) / 2 - half - .05));
        const weight = ease(min(5 - d, q - from, to - q) / 5);
        offset = mix(offset, room * k.side, weight);
      }
      return offset;
    };
  }

  function* work(job) {
    const { s, run, truck } = job, ag = run.ag, others = () => s.snow ? [job.w] : wrecks().filter(q => near(q, s, NEXT + 6));
    function fresh() {
      if (s.snow) {
        if (!validSnow(job)) return false;
        // A siren can make a stationary car yield sideways. Winch from
        // the actual wheel centres, never snap back to the reported spot.
        const { w } = job, q = w.ag.motion;
        w.x = q[4]; w.y = q[5]; w.z = q[6]; w.yaw = q[9];
        return true;
      }
      const f = wrecks().find(q => q.id === job.w.id);
      if (f) job.w = f;
      return !!f;
    }
    if (!fresh()) return fail(job, 'gone');
    const ch = job.ch = job.back || chainOf(ag.edge, job.w, edges(job.w.x, job.w.z), c.sample), m = ag.motion, [q0, l0] = ch.proj(m[4], m[6]);
    const W = job.w, me = span(ch, W), all = others().map(q => span(ch, q)).filter(b => b[1] > q0), p = ch.at((me[0] + me[1]) / 2), n = c.laneCount(p.e), lane = laneAt(p.e, p.s, (me[2] + me[3]) / 2);
    const side = s.shut ? s.side : sideFor(n, lane), mid = c.laneOffset(p.e, lane, ag.wid, p.s), pol = s.police && s.shut ? ch.proj(s.police.ag.motion[4], s.police.ag.motion[6]) : null;
    // 사고 차의 어느 바퀴 축을 들까: 견인차 쪽(길 앞쪽)에 가까운 끝
    const along = sin(W.yaw) * p.tx + cos(W.yaw) * p.tz, skew = Math.sqrt(max(0, 1 - along * along)); job.nose = along >= 0 ? 1 : -1;
    const hang = max(.5, (W.len - W.base) / 2), out = job.out = extension(W), gap = 1.1 + 2.6 * skew;
    const axle = ch.proj(W.x + sin(W.yaw) * job.nose * W.base / 2, W.z + cos(W.yaw) * job.nose * W.base / 2), load = max(axle[0], me[1] - hang) + gap - BAR + out;
    const home = max(mid - .8, min(mid + .8, axle[1])); // 걸 축과 나란히
    // 옆으로 지나갈 자리: 부서진 차들과 고깔, 순찰차 바깥
    let pass = side < 0 ? min(mid - 2.6, ...all.map(b => b[2] - 1.75)) : max(mid + 2.6, ...all.map(b => b[3] + 1.75));
    if (s.shut) pass = side < 0 ? min(pass, s.shut.line - 1.55) : max(pass, s.shut.line + 1.55);
    const first = min(...all.map(b => b[0]), pol ? s.shut.from + 3 : Infinity), last = max(...all.map(b => b[1])) + 4.6, r0 = max(7, min(14, first - q0 - 2)), stop = max(last + 14, load + 2.5);
    const lat = q => q < last ? mix(l0, pass, ease((q - q0) / r0)) : mix(pass, home, ease((q - last) / 12));
    // When already beyond the casualty, only back along a clear approach.
    const ahead = s.snow && q0 >= load && (job.back ? q0 - load < 105 : q0 - load < 15 && abs(home - l0) < 1);
    if (job.back && (!ahead || ch.at(q0).e !== ag.edge)) return fail(job, 'approach');
    const straight = q => ahead ? mix(home, l0, ease((q - load) / max(1, q0 - load))) : home;
    if (s.snow && (along < .8 || abs(axle[1] - home) > 1 || !ahead && me[0] - q0 < 8)) return fail(job, 'alignment');
    const reverse = job.narrow ? alleyLine(ch, load, q0, straight, ag) : straight;
    // 길 끝까지 이어지는가, 벽에 걸리지 않는가
    const wall = { x: 0, z: 0 }; let ok = ahead || stop < ch.len + .5 && q0 < load;
    for (let q = ahead ? load : q0; ok && q < (ahead ? q0 : stop) + 3.5; q += job.narrow ? .5 : 1) {
      const lo = ahead ? reverse(q) : lat(q), e = ch.at(min(q, ch.len), lo);
      if (s.snow && !ahead && q >= me[0] - 3.8 && q <= me[1] + 3.8 &&
          (abs(lo) + ag.wid / 2 > e.e.w / 2 + .55 || lo + ag.wid / 2 > me[2] && lo - ag.wid / 2 < me[3])) ok = false;
      wall.x = e.x; wall.z = e.z; if (c.coll?.push?.(wall, job.narrow ? ag.wid / 2 : 1.1, c.surf(e.x, e.z, m[5]) + .8)) ok = false; }
    if (ok && !s.snow) {
      const p = ch.at(load, home);
      // Do not run a cable across a whole sidewalk or bus shelter, even
      // when the scenery has no collision polygon. Allow one lane sideways.
      ok = abs(axle[1] - home) <= max(4, laneW(p.e)) &&
        clearStroke(job, p.x + p.tx * (BAR - out), p.z + p.tz * (BAR - out));
    }
    if (!ok) {
      if (!s.snow) s.rejected.add(run.plan?.e || ag.edge);
      return fail(job, 'room');
    }
    put(job, q0, l0, 0, 0); s.hold = true; yield* pause(1.2);
    for (const t = dispatch.now + 40; s.busy && dispatch.now < t;) yield; job.moving = true; // 옆을 지나던 차들이 빠질 때까지(past-scene.js)
    if (!ahead && !(yield* drive(job, stop, 4.5, lat))) return fail(job, 'pass');
    yield* pause(.6); ag.sig = 3; if (!(yield* drive(job, load, job.back ? 2.4 : 1.5, reverse))) return fail(job, 'back'); // 똑바로 후진
    s.hold = job.moving = false; if (!fresh()) return fail(job, 'gone');

    const H = () => run.place(0, BAR - out);
    if (s.snow && !canPull(...H(), m[9], W, job.nose)) return fail(job, 'alignment');
    // 기사가 내려 팔을 내린다
    const cab = () => run.place(1.75, 2.25), panel = () => run.place(1.72, -2.5), y = m[5], man = job.man = crew.add({ id: 'tow-' + job.id * 61 % 997, dress: towWear, x: cab()[0], z: cab()[1], y, yaw: m[9] });
    yield* ready(man); yield* pause(.5);
    const lever = function* (sec, fn, rate = 1) { const [x, z] = panel(); yield* walk(man, x, z, { speed: 3.2, near: .3, face: [m[4], m[6]] }, 20); man.face(m[9] - PI / 2); man.act('valve'); for (let t = 0; t < sec; t += job.dt) { fn(t / sec); globalThis.__koopSfx?.hold?.('winch', .3, m[4], m[6], { rate, ref: 9, far: 110 }); yield; } fn(1); man.act(null); };
    yield* lever(2.4, k => truck.set(ease(k), out * ease(k)));
    if (!fresh()) return fail(job);
    // 쇠줄을 끌고 가 건다
    { const [bx, bz] = bumper(job), a = atan2(m[4] - bx, m[6] - bz), k = [1, -1].map(q => [bx + cos(a) * q * .8 + sin(a) * .35, bz - sin(a) * q * .8 + cos(a) * .35]).sort((u, v) => hypot(u[0] - man.x, u[1] - man.z) - hypot(v[0] - man.x, v[1] - man.z))[0];
      job.wire = () => [man.x + sin(man.yaw) * .35, man.y + .85, man.z + cos(man.yaw) * .35]; yield* walk(man, k[0], k[1], { speed: 2.8, near: .35, face: [bx, bz] }, 18);
      if (!fresh()) return fail(job); man.face(bumper(job)); man.act('pick_up'); yield* pause(1.0); globalThis.__koopSfx?.cue?.('chain', .5, man.x, man.z, { late: true }); job.wire = () => { const q = bumper(job); return [q[0], job.w.y + .42 + (job.lift || 0), q[1]]; }; yield* pause(1.1); man.act(null); }
    // 여기서부터 사고 차는 이 일이 움직인다
    { const [x, z] = panel(); yield* walk(man, x, z, { speed: 3.2, near: .3 }, 18); }
    if (!fresh() || job.w.ag?.skid) return fail(job, 'gone');
    if (s.snow && !canPull(...H(), m[9], job.w, job.nose)) return fail(job, 'alignment');
    seize(job);
    const N = job.N, from = [N.x, N.z], far = hypot(H()[0] - N.x, H()[1] - N.z);
    yield* lever(max(2.5, far / .42), k => { const h = H(); hang2(job, mix(from[0], h[0], k), mix(from[1], h[1], k), 0); });
    job.wire = null; yield* lever(2.6, k => { truck.set(1 - ease(k), out); job.lift = (TOP - .04) * ease(k); hang2(job, ...H(), job.lift); }, .8);
    { const [bx, bz] = bumper(job, 1.35 * (cos(job.w.yaw - m[9]) > 0 ? 1 : -1)); yield* walk(man, bx, bz, { speed: 3.2, near: .4, face: [job.N.x, job.N.z] }, 12); man.act('pick_up'); globalThis.__koopSfx?.cue?.('chain', .35, man.x, man.z, { late: true, rate: 1.15, delay: .6 }); yield* pause(1.9); man.act(null); } // 바퀴 끈
    { const [x, z] = cab(); yield* walk(man, x, z, { speed: 3.2, near: .5 }, 20); } man.remove(); job.man = null; yield* pause(1);
    // 떠난다
    s.hold = true; job.loaded = true; ag.sig = 1; yield* pause(1.4);
    if (s.snow) {
      job.start = { x: job.w.x, z: job.w.z }; job.phase = 'pull';
      run.cap = 3.2; ag.sr = false; run.haul();
      return;
    }
    stats.towed++; hauls.push(job); run.haul(); if (s.tow === job) s.tow = null; s.next = dispatch.now + 5; s.free = dispatch.now + 6;
    if (job.w.order) { if (impound === job.w.order) impound = null; job.w.order.taken?.(); }
    else if (near(job.w, st.pos, 120) || job.w.me) toast?.(job.w.me ? '🛻 견인차가 부서진 내 차를 끌고 갔습니다. 차를 다시 부르면 고쳐서 옵니다' : '🛻 견인차가 사고 차를 끌고 떠납니다', job.w.me ? 'must' : 'tip');
  }
  // 여기서부터 사고 차의 자리는 이 일이 정한다. 거리의 차는 제 칸에 그대로 그리고, 세워 둔 차는 칸이 다시 묶이므로 따로 그린다
  function seize(job) {
    const { w } = job; axles(job); job.held = true;
    if (w.me) return;
    if (!w.ag.parked) { w.spawn = w.ag.spawnN; w.ag.towed = true; return; }
    job.body = openWreck(THREE, scene, w.ag); wear().drop(w.ag);
    const h = w.wid / 2, l = w.len / 2, sol = solidsOf(c.coll); if (sol) job.solid = sol.add([{ low: .1, top: w.height * .9, pts: [[-h, -l], [h, -l], [h, l], [-h, l]] }]);
    const P = G()?.traffic?.parked, g = P && (P.gone ||= new Set()); if (P) { g.add(w.ag.bayKey); const i = P.indexOf(w.ag); if (i >= 0) P.splice(i, 1); } c.veil(w.ag, true);
  }
  // 걸린 축을 (x, z)로 옮기고 lift m 든다. 다른 축은 땅에서 따라온다
  function hang2(job, x, z, lift) {
    if (job.solid) job.solid.on = false; // 제 몸을 땅으로 재지 않게
    const { w, F } = job;
    // Let a sideways wreck turn on the winch before limiting articulation.
    followAxle(job, x, z, lift > 0 ? job.run.ag.motion[9] : undefined);
    const g = (a, b) => { const y = c.surf(a, b, w.y); return abs(y - w.y) < 2 ? y : w.y; }, yn = g(x, z) + lift, yf = g(F.x, F.z), pitch = Math.asin(max(-.5, min(.5, (yn - yf) / w.base))) * job.nose; w.y = (yn + yf) / 2; if (job.solid) job.solid.on = true;
    if (lift > 0) job.truck.lock(w, x, yn, z, w.yaw, pitch);
    else job.truck.unlock();
    if (w.me) { const k = st.car; k.pos.x = w.x; k.pos.y = w.y; k.pos.z = w.z; k.yaw = w.yaw - PI; k.speed = 0; const r = G()?.fleet?.root; if (r) { r.position.copy(k.pos); r.rotation.set(0, 0, 0); r.rotateY(k.yaw); r.rotateX(pitch); } }
    else if (!job.body) { // 교통에는 견인차 바로 뒤를 달리는 차로 보인다
      const a = w.ag, m = a.motion, t = job.run.ag; m[4] = w.x; m[5] = w.y; m[6] = w.z; m[7] = sin(w.yaw); m[8] = cos(w.yaw); m[9] = w.yaw; m[10] = -pitch; m[1] = t.motion[1]; a.edge = t.edge; m[0] = max(0, t.motion[0] + BAR - job.out - w.base / 2); a.lane = t.lane; a.lo = t.lo; c.veil(a, false);
    } else { job.body.pose(w.x, w.y, w.z, w.yaw, -pitch); if (job.solid) solidsOf(c.coll)?.move(job.solid, w.x, w.y, w.z, sin(w.yaw), cos(w.yaw)); }
  }
  function validSnow(job) {
    const { w, held, s } = job, a = w.ag;
    return a.active && a.spawnN === w.spawn && a.condition !== 0 && !a.skid && !a.em && !a.yard &&
      (held ? a.towed : !a.towed && hypot(a.motion[4] - s.x, a.motion[6] - s.z) < .8);
  }

  // Return the same car to the road at the actual drop position, including
  // when a dispatch ends with the wheel lift still raised.
  function detach(job) {
    const { w } = job, a = w.ag, m = a.motion;
    a.towed = false; job.held = false;
    if (!a.active || a.skid || !a.edge) return;
    const ch = chainOf(a.edge, w, [], c.sample), [s, lo] = ch.proj(w.x, w.z), p = ch.at(s);
    m[0] = p.s; m[1] = 0; m[2] = .6; m[5] = c.surf(w.x, w.z, w.y);
    m[10] = -atan2(c.surf(w.x + m[7], w.z + m[8], m[5]) - m[5], 1);
    a.lo = lo; a.lane = laneAt(a.edge, p.s, lo);
    a.nf = a.nx = a.n2e = a.cv = a.shiftE = a.otE = a._pE = null;
    a._hs = a.turn = a.pt = a.swT = a.stuckT = a.blockT = a.respawn = 0;
    c.veil(a, false);
  }

  // The truck drives under normal traffic control. Time alone can never
  // complete recovery: the hitched car must actually leave the icy patch.
  function pull(job, addOb) {
    const { run, w, start } = job, t = run.ag, m = t.motion;
    if (run.state !== 'haul' || t.skid || !validSnow(job)) return fail(job, 'gone');
    if (job.phase === 'pull') {
      const d = hypot(w.x - start.x, w.z - start.z);
      if (d >= 10 && m[0] > 11 && !t.cv && !t.edge.ys && !t.edge.ring) run.cap = 0;
      if (!run.cap && m[1] < .05) {
        job.phase = 'lower'; job.since = dispatch.now;
        m[1] = 0; m[2] = 5;
      }
    }
    if (job.phase === 'lower') {
      const k = ease((dispatch.now - job.since) / 2.4);
      job.lift = (TOP - .04) * (1 - k); job.truck.set(k, job.out);
      if (k === 1) { job.phase = 'unhook'; job.since = dispatch.now; }
    }
    if (job.phase === 'unhook') {
      const k = ease((dispatch.now - job.since) / 1.6);
      job.truck.set(1 - k, job.out * (1 - k));
      if (k === 1) {
        detach(job); m[2] = 0;
        job.s.dropped(w.ag);
        run.release(); return;
      }
    }
    const [x, z] = run.place(0, BAR - job.out);
    hang2(job, x, z, job.lift);
    job.truck.step(); rear(job, addOb);
  }

  // 끌고 가는 동안
  function attached(w) {
    if (w.me) return stillMine(w);
    const a = w.ag;
    return a.parked || (a.active && a.spawnN === w.spawn && a.towed && a.condition === 0);
  }
  function haul(job, addOb) {
    const { run, w } = job, ag = run.ag; if (job.end) return;
    if (!attached(w)) return fail(job, 'gone');
    ag.motion[1] = min(ag.motion[1], HAUL); const [x, z] = run.place(0, BAR - job.out); hang2(job, x, z, TOP - .04); job.truck.step(); rear(job, addOb);
    const d = hypot(w.x - st.pos.x, w.z - st.pos.z), gone = d > 60 && c.canRetire(ag, st.pos.x, st.pos.z) && c.unseen(w.x, w.z, st.pos.x, st.pos.z); job.out2 = gone ? (job.out2 || 0) + job.dt : 0;
    if (job.out2 > 1 || d > 600) { job.body?.dispose(); job.body = null; if (w.ag && !w.ag.parked) free(w.ag, 1); if (w.me) { st.car.pos.y -= 5000; G()?.fleet?.root?.position.copy(st.car.pos); } job.held = false; run.release(); ag.respawn = 1; if (w.me) wear().keep?.('me', false); }
  }
  // 뒤차가 끌려가는 차 뒤에 서게 한다
  function rear(job, addOb) { const { w } = job, s = sin(w.yaw), k = cos(w.yaw); for (const a of [-.3, .3]) addOb?.(w.x + s * a * w.len, w.y, w.z + k * a * w.len, .9, 1, job.run.ag); }

  // ---- 한 프레임 ----
  function step(s, dt, now, addOb) {
    if (s.snow) {
      const job = s.tow;
      if (!validSnow(job) || now - s.t0 > 240) return close('gone');
      if (job.run.state === 'drive') return;
      job.dt = dt;
      if (job.phase) return pull(job, addOb);
      if (!job.run.ag.skid) job.script.next();
      if (job.end) return;
      job.truck.step(); if (job.held) rear(job, addOb);
      props.cable(job.wire && reel(job), job.wire?.());
      return;
    }
    s.t += dt; const list = wrecks(), left = list.filter(w => near(w, s, NEXT) && !(given.get(w.id) > now)); for (const w of left) wear().keep?.(w.id, true);
    if (s.scripts.length) { const L = s.scripts, rest = L.filter(g => !g.next().done); if (s.scripts === L) s.scripts = rest; }
    if (s.shut) { steer(s); if (!s.packed && !s.hold) guide(s, dt); }
    if (s.shut && !s.packed) { // 미처 못 비킨 차가 고깔 앞에 선다. 열린 차로를 지나는 차에는 걸리지 않게 작게
      const e = s.shut.edge, q = s.ch.at(s.shut.back); for (let i = 0; i < c.laneCount(e); i++) if (i !== s.lane && s.side * (i - s.lane) < 0) { const p = s.ch.at(s.shut.back, c.laneOffset(e, i, 1.9, q.s)); addOb?.(p.x, s.y, p.z, .1, 1, s); }
    }
    const fire = burning(s), engine = working('firetruck', s, 70);
    if (left.length && now >= s.call && !s.police && !s.alone && (!fire || engine || s.t > 60)) callPolice(s);
    const job = s.tow; if (job) {
      if (job.run.state === 'drive') { const w = list.find(q => q.id === job.w.id); if (!w) { endTow(job, 'gone'); return; } if (!near(w, job.w, 4)) { job.w = w; job.run.aim(w.x, w.z); } }
      else if (job.held && !attached(job.w)) return fail(job, 'gone');
      else if (job.script) { job.dt = dt; if (!job.run.ag.skid) job.script.next(); if (!job.end) { job.truck.step(); if (job.held) rear(job, addOb); props?.cable(job.wire && reel(job), job.wire?.()); } }
      return;
    }
    if (s.hold && now > (s.free || 0)) s.hold = false;
    if (now < s.next) return;
    if (!left.length) { // 다 치웠다
      if (!s.done) { s.done = true; s.doneAt = now; } if (!s.cops.length || now > s.doneAt + 90) close('clear'); return;
    }
    if (s.w !== left[0] && !left.some(w => w.id === s.w.id)) s.w = left[0];
    s.far ||= (fire ? 25 : 11) + s.w.len / 2; props ||= createProps(THREE, scene, mat, CONES); if (!s.shut) props.at(s.x, s.y, s.z);
    callTow(s, first(s, left)); // 사고가 나자마자 부른다: 오는 동안 경찰이 차로를 막고 소방차가 불을 끈다
  }
  /** 길 앞쪽에 있는 차부터 치운다 */
  const first = (s, left = wrecks().filter(w => near(w, s, NEXT))) => s.ch ? left.map(w => [s.ch.proj(w.x, w.z)[0], w]).sort((a, b) => b[0] - a[0])[0]?.[1] : left[0];
  /** 견인차가 일을 시작해도 되나: 경찰이 차로를 막았고, 불이 꺼졌고, 소방차와 구급차가 일을 마쳤다 */
  const clearFor = s => (s.alone || s.shutAt || s.police?.state !== 'drive' && s.t >= 150) && !burning(s) && !working('firetruck', s, 70) && !working('ambulance', s, 40) && !dispatch.runs.some(r => r.kind === 'firetruck' && r.state === 'drive' && near(r, s, NEXT));
  function watch(now) {
    const P = st.pos, was = seen; seen = new Map(); let best = null, bd = SEE;
    for (const w of wrecks()) { const t = was.get(w.id) ?? now, d = hypot(w.x - P.x, w.z - P.z); seen.set(w.id, t); if ((w.order || now - t >= WAIT) && d < bd && !(given.get(w.id) > now)) { best = w; bd = d; } }
    if (best) open(best, now);
  }
  function playerCar() { const k = st.car, s = mineSpec(); return st.mode === 'drive' && k && !(k.agl > 1) ? { x: k.pos.x, z: k.pos.z, fx: -sin(k.yaw), fz: -cos(k.yaw), half: (s?.length || 4.6) / 2, wide: (s?.width || 1.85) / 2, v: k.speed || 0 } : null; }
  return {
    stats, crew, hauls, wrecks, get scene() { return S; }, get props() { return props; },
    frame(dt, now, addOb) {
      if (closed || !(dt > 0)) return;
      if (impound && !booked() && !S?.tow?.held) impound = null;
      if ((look -= dt) <= 0) { look = 1; if (!S) watch(now); mat.emissive.setRGB(1, .9, .8); mat.emissiveIntensity = .12 * (c.night?.() || 0); for (const [k, t] of given) if (t < now) given.delete(k);
        for (let i = orphans.length - 1; i >= 0; i--) { const e = orphans[i].o.matrix.elements; if (c.unseen(e[12], e[14], st.pos.x, st.pos.z)) { orphans[i].dispose(); orphans.splice(i, 1); } } }
      if (S) { if (hypot(S.x - st.pos.x, S.z - st.pos.z) > 650) close('far'); else try { step(S, dt, now, addOb); } catch (e) { console.warn('[wrecks]', e); close('error'); } }
      for (const job of [...hauls]) { job.dt = dt; haul(job, addOb); }
      props?.step(dt, playerCar()); crew.frame(dt, addOb);
    },
    dispose() { closed = true; impound = null; close('cancel'); for (const j of [...hauls]) endTow(j, 'cancel'); for (const b of orphans) b.dispose(); crew.dispose(); mat.dispose(); },
  };
}
