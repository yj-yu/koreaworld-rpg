// 같은 버스에 함께 타기 (번들 밖 모듈, bus-boarding.js가 만들고 online/univ-online.js가 알려 준다).
// 버스는 기기마다 따로 달린다. 다른 플레이어가 탄 버스만은 그 사람 기기가 알려 주는 자리로 움직여 모두 같은 버스를 본다.
// 문, 실내, 요금, 타고 내리기는 보통 버스와 똑같다(교통의 버스 한 대를 그대로 쓴다).
//
// The bus of another player is one of this device's own street buses, moved to where that player's device says it is. One device leads:
// the one of whoever got on first, and when they get off the lowest id among those still on board. The bus then drives on by itself there.
//   token()              what the player tells the others while on a bus: { token, pose, speed }, or null
//   update(dt, riders)   riders: the others on buses [{ id, bus: read(token), x, y, z, yaw, v, spot }], ids and `me` as the server gives them
//   place(tag, spot)     where somebody on board stands in the world, for drawing. null while that bus is not here
import { doorPoint, onBus, FLOOR } from './bus-doors.js';
const { max, min, abs, hypot, atan2, sin, cos, round, floor, PI } = Math;

export const KINDS = ['bus', 'greenBus', 'coach', 'blueBus'];
const HOLD = 12, DOOR = 7, SEE = 520, TWIN = 45;          // 다가오는 사람을 기다려 주는 시간(초), 문까지 거리(m), 놓는 거리, 이미 있는 같은 버스로 보는 거리
const pad = (s, n) => String(s).padStart(n, '0').slice(-n);
export const lineOf = (no, name) => { let h = 2166136261; for (const c of `${no || ''}|${name || ''}`) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return pad((h >>> 0).toString(36), 5); };
/** 14 letters: the kind of bus, whose ride it is (the first rider, and which of their rides), the line */
export const write = b => max(0, KINDS.indexOf(b.kind)) + pad(b.owner, 7) + b.nth + b.line;
export function read(t) { return /^[0-3][0-9a-z]{13}$/.test(t || '') ? { kind: KINDS[+t[0]], tag: t.slice(1, 9), owner: t.slice(1, 8), line: t.slice(9) } : null; }

// ---- where somebody is inside, in one number the server passes on (`speed`, below zero) ----
const STEP = 1e-5, UP = [0, .12, .24, .36, .48, .6, .75, 1.7, 1.95];
/** s: { x, z, y, turn, seated }, doors: open or not. Bus axes: x to the left, z ahead, y above the floor */
export function packSpot(s, doors) {
  const x = max(0, min(99, round((s.x + 1.5) / .03))), z = max(0, min(299, round((s.z + 7.4) / .05))), y = UP.reduce((b, v, i) => (abs(v - (s.y || 0)) < abs(UP[b] - (s.y || 0)) ? i : b), 0);
  const turn = s.seated ? 16 : ((round((s.turn || 0) / PI * 8) % 16) + 16) % 16;
  return -(1 + (((x * 300 + z) * 17 + turn) * 2 + (doors ? 1 : 0)) * 9 + y) * STEP;
}
export function unpackSpot(v) {
  if (!(v < 0)) return null; let n = round(-v / STEP) - 1; if (n < 0 || n >= 100 * 300 * 34 * 9) return null;
  const y = n % 9; n = (n - y) / 9; const doors = n % 2 === 1; n = floor(n / 2); const turn = n % 17; n = (n - turn) / 17; const z = n % 300;
  return { x: (n - z) / 300 * .03 - 1.5, z: z * .05 - 7.4, y: UP[y], turn: turn === 16 ? 0 : turn / 8 * PI, seated: turn === 16, doors };
}

export function createSharedBus(c) {
  const buses = new Map(), P = c.st.pos, now = c.now, NOBODY = []; let nth = 0, clock = 0, self = '';
  const D = () => globalThis.__game?.traffic?.dispatch;                                // draws a bus that the traffic itself does not move
  const alive = b => b.ag?.active && b.ag.spawnN === b.spawn;
  const of = ag => { for (const b of buses.values()) if (b.ag === ag && b.spawn === ag.spawnN) return b; return null; };

  // ---- the street under it ----
  /** The road the bus is on, so that stops, doors and the drive after the handover know it */
  function onRoad(ag, x, z, yaw) {
    const dx = sin(yaw), dz = cos(yaw); let best = null, bd = 14; const o = [0, 0, 0, 0];
    c.eachNear(x, z, e => {
      if (e.dead || !e.pts || !(e.L > 0)) return; const Q = e.pts, C = e.cumLen;
      for (let i = 0; i + 3 < Q.length; i += 2) {
        const ax = Q[i + 2] - Q[i], az = Q[i + 3] - Q[i + 1], l = hypot(ax, az); if (!l || (ax * dx + az * dz) / l < .6) continue;
        const f = max(0, min(1, ((x - Q[i]) * ax + (z - Q[i + 1]) * az) / (l * l))), d = hypot(Q[i] + ax * f - x, Q[i + 1] + az * f - z) - (e === ag.edge ? 2 : 0) - (e.b ? 1 : 0);
        if (d < bd) { bd = d; best = [e, C ? C[i / 2] + (C[i / 2 + 1] - C[i / 2]) * f : l * f]; }
      }
    }, 1);
    if (!best) return null; const [e, s0] = best, s = max(0, min(e.L - .1, s0)); c.sample(e, [s], o);
    return { e, s, lo: (z - o[1]) * o[2] - (x - o[0]) * o[3] };
  }
  const route = line => { const R = c.routes() || []; for (let k = 0; k < R.length; k++) if (R[k] && lineOf(R[k].showNo ?? R[k].no, R[k].showName ?? R[k].name) === line) return k; return -1; };

  /** Finds a street bus to stand for it: the same bus as this device had it nearby, or one nobody sees */
  function find(b, r) {
    const L = c.fleet().filter(a => a.kind === b.bus.kind && a !== c.rider() && !a.c0 && a.condition !== 0 && !of(a)), far = a => a.active ? hypot(a.motion[4] - r.x, a.motion[6] - r.z) : 1e6;
    const own = a => c.no(a) != null && lineOf(c.no(a), c.name(a)) === b.bus.line, same = a => a.active && own(a);
    const twin = L.filter(a => a.active && a.edge && far(a) < TWIN && !a.off).sort((p, q) => same(q) - same(p) || far(p) - far(q))[0]; if (twin) return take(b, twin, r);
    const spare = L.filter(a => !a.active || c.unseen(a.motion[4], a.motion[6], P.x, P.z) && !c.inShot(a)).sort((p, q) => own(q) - own(p) || far(q) - far(p))[0]; if (!spare) return false;
    const at = onRoad(spare, r.x, r.z, r.yaw); if (!at) return false;
    const k = route(b.bus.line); if (k >= 0) spare.krt = k;                       // before it is placed: the line decides the body and the paint
    if (c.spawnAgent(spare, P.x, P.z, 1, null, 0, [at.e, at.s]) === false || !spare.active) return false;
    if (k >= 0) { spare.krt = k; spare.kri = c.routes()[k].seq?.indexOf(at.e) ?? -1; c.busLine(spare, at.e); }
    return take(b, spare, r);
  }
  function take(b, ag, r) { b.ag = ag; b.spawn = ag.spawnN; b.roadT = 0; ag.respawn = 0; ag.off = false; lead(b, r); return true; }

  // ---- moved from outside ----
  function lead(b, r) {
    const { ag } = b, m = ag.motion; b.from = r; ag.way ||= new Map();                              // way: the timetable leaves it alone
    if (ag.yard !== b) { ag.yard = b; b.x = m[4]; b.z = m[6]; }
    // the doors follow those of the bus over there. A stopped bus is not moved by the traffic: its place is set here
    if (r.spot?.doors && r.v < 1) {
      if (!(m[2] > 0) || ag.doorAt == null) { ag.doorAt = now(); ag._dw = m[2] = 60; const t = ag === c.rider() && c.trip(); if (t) t.stops++; } else if (m[2] < 5) { ag._dw += 50; m[2] += 50; }
    } else if (m[2] > .7) { ag._dw = max(ag._dw - m[2], 0) + .7; m[2] = .7; }
    if (r.v > 1.5 && m[2] > 0) { m[2] = 0; ag.doorAt = null; ag.waitUntil = 0; }
    if (m[2] > 0) move(b, 0);
  }
  function move(b, dt) {
    const { ag, from: r } = b, m = ag.motion, yaw = r.yaw;
    m[4] = r.x; m[5] = r.y; m[6] = r.z; m[7] = sin(yaw); m[8] = cos(yaw); m[9] = yaw; m[1] = r.v < .3 ? 0 : r.v;
    if (dt > 0) { const y = k => D()?.surf?.(r.x + m[7] * k, r.z + m[8] * k, r.y) ?? r.y, up = y(4) - y(-4); m[10] = abs(up) < 2.5 ? m[10] + (-atan2(up, 8) - m[10]) * min(1, dt * 5) : 0; }
    if ((b.roadT -= dt) <= 0) { b.roadT = .3; const at = onRoad(ag, r.x, r.z, yaw); if (at) { if (ag.edge !== at.e) { ag.servedStop = false; const s = c.routes()?.[ag.krt]?.seq, i = s ? s.indexOf(at.e, max(0, ag.kri ?? 0)) : -1; if (i >= 0) ag.kri = i; } ag.edge = at.e; m[0] = at.s; ag.lo = at.lo; } }
    D()?.draw?.(ag);
  }
  // traffic hands a bus with `yard` over to dispatch.js, which calls this
  const drive = b => (_, m, dt) => { if (!b.from || b.spawn !== b.ag.spawnN) { b.ag.yard = null; return; } move(b, dt); };
  /** From here on it drives by itself again */
  function free(b) {
    const { ag } = b; b.from = null; if (!ag || ag.yard !== b) return; ag.yard = null; if (!alive(b)) return;
    const m = ag.motion, at = onRoad(ag, m[4], m[6], m[9]); if (at) { ag.edge = at.e; m[0] = at.s; ag.lo = at.lo; ag.servedStop = at.e.stopS > 0 && at.s > at.e.stopS - 2; }
    ag.nf = ag.n2e = ag.nx = ag.hl = ag.cv = null; m[11] = NaN; m[3] = max(m[3], ag.servedStop ? 6 : 0); if (m[2] > 4) { ag._dw = ag._dw - m[2] + 4; m[2] = 4; }
    if (ag !== c.rider()) ag.way = null;
  }

  /** The shared ride of the bus this player is on. A new one belongs to this player */
  function begin(ag) {
    let b = of(ag); if (b || !ag || !self) return b;
    nth = (nth + 1) % 36; const n = nth.toString(36), owner = pad(self, 7);
    b = { ag, spawn: ag.spawnN, tag: owner + n, bus: { kind: ag.kind, tag: owner + n, owner, line: lineOf(c.no(ag), c.name(ag)) }, seen: clock, roadT: 0, tryT: 0, leads: true };
    b.drive = drive(b); buses.set(b.tag, b); return b;
  }

  return {
    get buses() { return buses; }, of, begin,
    token(me) {
      self = me || self; const ag = c.rider(), t = c.trip(), b = ag && begin(ag); if (!b) return null;
      const m = ag.motion, s = t?.spot;
      return { token: write({ ...b.bus, nth: b.tag[7] }), pose: { x: m[4], y: m[5], z: m[6], yaw: m[9] }, speed: packSpot(s ? { ...s, turn: c.st.yaw - m[9] } : { x: -.75, z: 4.28 }, m[2] > .7 && ag.doorAt != null) };
    },
    /** me: this player as others know it (tagOf). near: players on foot [{ x, y, z }] */
    update(dt, riders, me, onFoot = NOBODY) {
      clock += dt; self = me || self; const ag = c.rider(), at = ag && of(ag), groups = new Map();
      for (const r of riders) if (r.bus) (groups.get(r.bus.tag) || groups.set(r.bus.tag, []).get(r.bus.tag)).push(r);
      for (const [tag, L] of groups) {
        let b = buses.get(tag); if (!b) { b = { tag, bus: L[0].bus, ag: null, seen: clock, roadT: 0, tryT: 0 }; b.drive = drive(b); buses.set(tag, b); } b.seen = clock;
        const aboard = at === b, first = L.find(r => pad(r.key, 7) === b.bus.owner) || L.reduce((p, q) => (String(q.key) < String(p.key) ? q : p)), I = aboard && (pad(me, 7) === b.bus.owner || pad(first.key, 7) !== b.bus.owner && String(me) < String(first.key));
        b.leads = I;
        if (I) { if (b.from) free(b); continue; }
        if (b.ag && !alive(b)) { b.ag = null; b.from = null; }
        if (!b.ag) { if (hypot(first.x - P.x, first.z - P.z) > SEE || (b.tryT -= dt) > 0) continue; b.tryT = .7; if (!find(b, first)) continue; }
        lead(b, first);
      }
      for (const [tag, b] of buses) if (!groups.has(tag)) { if (b.from) free(b); b.leads = b === at; if (b !== at) buses.delete(tag); }
      // somebody of the channel comes to the open door of the bus I lead: it waits for them
      if (ag && (!at || at.leads)) {
        const m = ag.motion; if (!(m[2] > 0) || ag.doorAt == null) { if (at) at.held = 0; return; }
        const [x, z] = doorPoint(ag, 0, 1.6); if (at && m[2] < 1.5 && (at.held || 0) < HOLD && onFoot.some(p => hypot(p.x - x, p.z - z) < DOOR && abs(p.y - m[5]) < 2 && onBus(ag, p.x, p.z)[0] > .2)) { at.held = (at.held || 0) + dt; m[2] = max(m[2], 1.5); ag._dw = max(ag._dw, 2.5); m[3] = max(m[3], 5); }
      }
    },
    place(tag, s) {
      const b = buses.get(tag); if (!b?.ag || !alive(b)) return null;
      const room = b.ag === c.rider() ? c.trip()?.room : null; if (room) return { room, x: s.x, y: s.y, z: s.z, yaw: s.turn, at: b.ag.motion };     // in the cabin round the player: in its own metres
      const { ag } = b, M = ag.im.instanceMatrix.array, o = ag.slot * 16, y = FLOOR + s.y, at = k => M[o + k] * s.x + M[o + 4 + k] * y + M[o + 8 + k] * s.z + M[o + 12 + k];
      return { room: null, x: at(0), y: at(1), z: at(2), yaw: ag.motion[9] + s.turn, at: ag.motion };
    },
    dispose() { for (const b of buses.values()) if (b.from) free(b); buses.clear(); },
  };
}
