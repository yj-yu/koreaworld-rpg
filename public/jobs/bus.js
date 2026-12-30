// 버스 기사 근무(번들 밖, jobs/duty.js가 부른다): 실제 노선의 정류장을 차례로 돌며 손님을 태우고 내려 준다.
// 정류장의 자리와 차례는 교통이 쓰는 실제 노선 자료(traffic-ext/bus-service.js)에서 온다. 노선 자료가 없는 곳에서는 가까운 정류소를 이어 돈다(추정).
// 기다리는 사람 수, 타고 내리는 시간은 놀이를 위한 추정이다. 손님은 차 안에 따로 보이지 않는다(단순화).
import { createCrew } from '../traffic-ext/emergency-crew.js';
import { citizenWear } from '../npc/citizen-double.js';
import { crew as uniform } from './wear.js';
import { rng } from './roles.js';
import { worth, SEC } from './pay.js';

const { sin, cos, hypot, max, abs } = Math, G = () => globalThis.__game;
export const RUN = 5, REACH = 17, SLOW = .6, FAR = 1800; // 한 번 운행의 정류장 수, 서야 하는 거리(m), 멈춘 속도(m/s), 다음 정류장까지의 가장 먼 거리(m)
// Like the passenger announcement in bus-service.js, require two named
// platforms in source order, at least 100 m apart and away from a turn.
// Keep this job independent of the live timetable and its downloads.
function separatePlatform(a, b, turn) {
  if (!a.name?.trim() || a.name === '공공시설' || a.name !== b.name || a.via || b.via ||
      !Number.isInteger(a.i) || a.i < 0 || b.i !== a.i + 1 ||
      (turn > 0 && (a.i === turn || b.i === turn))) return false;
  const d = hypot(a.x - b.x, a.z - b.z);
  return d >= 100 && d <= FAR;
}

function following(stops, start, n, turn, separate = false) {
  const out = [stops[start]];
  for (let i = start + 1; i < stops.length && out.length < n; i++) {
    const a = out.at(-1), b = stops[i];
    if (b.i !== stops[i - 1].i + 1) break;
    if (turn !== undefined) {
      if (b.via || !b.name?.trim()) break;
      if (stops[start].i < turn && b.i > turn) break;
    }
    const distance = hypot(a.x - b.x, a.z - b.z);
    if (!(distance <= FAR)) break;
    if (distance <= 60) continue;
    // Compare consecutive survey points as well as accepted calls: a
    // duplicate pin between two stops must not turn into another visit.
    if (b.name !== a.name || (separate && distance >= 100 &&
        separatePlatform(stops[i - 1], b, turn))) out.push(b);
  }
  return out;
}

function selectRun(S, x, z, n, turn, sorted = false) {
  // Traffic normally supplies ordered calls. Only copy on disorder;
  // the traffic simulation still owns the original list.
  let k = -1, d = Infinity;
  for (let i = 0; i < S.length; i++) {
    if (!sorted && i && S[i].i < S[i - 1].i) {
      return selectRun([...S].sort((a, b) => a.i - b.i), x, z, n, turn, true);
    }
    const q = hypot(S[i].x - x, S[i].z - z);
    if (q < d) { d = q; k = i; }
  }
  if (k < 0) return null;
  const first = { d, list: following(S, k, n) };
  if (turn === undefined || first.list.length >= 3 || n < 3 || d >= 900) return first;

  // A terminal's inbound bay can be closer than its outbound bay. Match
  // only a second occurrence on this same route. Never concatenate lists
  // around a missing tile or assume that the last stop wraps to the first.
  const terminal = S[k];
  if (terminal.via || !terminal.name?.trim()) return first;
  let best;
  for (let i = 0; i + 2 < S.length; i++) {
    const stop = S[i];
    if (stop.i === terminal.i || stop.via || stop.name !== terminal.name) continue;
    if (hypot(stop.x - terminal.x, stop.z - terminal.z) > 60) continue;
    const distance = hypot(stop.x - x, stop.z - z);
    if (!(distance < (best?.d ?? 900))) continue;
    const list = following(S, i, n, turn);
    if (list.length >= 3) best = { d: distance, list, recovered: true };
  }
  if (best) return best;
  if (k + 2 >= S.length) return first;

  // Never replace a complete duty or a viable departure on a loop.
  // Only retry the nearest platform when both usual choices failed.
  const list = following(S, k, n, turn, true);
  if (list.length < 3) return first;
  // A small loop can pass the same bay again. Do not make a new job
  // by paying twice for a visit to that bay.
  for (let i = 2; i < list.length; i++) for (let j = 0; j < i - 1; j++) {
    if (hypot(list[i].x - list[j].x, list[i].z - list[j].z) <= 60) return first;
  }
  return { d, list, separate: true };
}

/** 노선 하나에서 여기부터 이어서 설 정류장들. stops [{ name, x, z, i }] */
export function nextStops(stops, x, z, n = RUN) {
  return selectRun(stops, x, z, n);
}

export function regionalRun(stops, x, z, n = RUN, turn = 0) {
  return selectRun(stops, x, z, n, turn);
}

export function create(c, D) {
  const { st } = c, crew = createCrew(c), leavers = []; let L = null, told = '', serial = 0, look = 0, first = true;
  const bus = () => st.mode === 'drive' && G()?.fleet?.currentId === 'shuttle' ? st.car : null, at = () => D.me();
  function routes() {
    const out = []; for (const r of c.routes?.() || []) {
      const S = r.r?.stops || (r.seq || []).filter(e => e.stopS > 0 && e.sn).map((e, i) => { const o = [0, 0, 0, 0]; c.sample(e, [e.stopS], o); return { name: e.sn, x: o[0], z: o[1], i }; });
      if (S.length < 3) continue;
      const id = r.r?.id ?? r.id;
      const kind = r.r?.kind ?? r.kind;
      const regional = r.r?.stops && !r.coach && !r.r.coach &&
        kind !== 'airport' && kind !== 'intercity' && kind !== 'highway' &&
        typeof id === 'string' && id.includes(':') && !id.startsWith('seoul:');
      out.push({ no: r.showNo ?? (r.est ? '' : r.no) ?? '', name: r.showName || r.name || '', key: `${r.id ?? r.no}|${r.name}`, S, turn: regional ? r.r.turn || 0 : undefined });
    }
    return out;
  }
  function plan(after = null, skip = '') { // after: 막 마친 노선의 마지막 정류장. 이어서 돈다. skip: 다른 노선을 고를 때 빼는 노선
    const p = after || at(), all = [];
    // Use the same Seoul service window as traffic-ext/bus-service.js.
    const outsideSeoul = abs(p.x) >= 26000 || abs(p.z) >= 26000;
    // The service can expose several passes over the same stop array.
    // Reuse the last scan within this planning call only. Keep the
    // individual route labels and ranking for each pass.
    let previous, q;
    for (const r of routes()) {
      if (!outsideSeoul || r.turn === undefined) q = nextStops(r.S, p.x, p.z);
      else if (r.S !== previous?.S || r.turn !== previous.turn) q = regionalRun(r.S, p.x, p.z, RUN, r.turn);
      previous = r;
      if (q && q.list.length >= 3 && q.d < 900) all.push({ ...r, ...q, w: q.d + (after?.key === r.key ? -1e4 : 0) + (skip === r.key ? 1e4 : 0) + 40 * ((r.key.length * 7 + serial * 13) % 5) });
    }
    // Keep a previously available assignment first. The player may
    // still select a newly available run via the other-route action.
    const rank = a => a.separate && !skip ? 1 : 0;
    all.sort((a, b) => rank(a) - rank(b) || a.w - b.w); let r = all[0];
    if (!r) { const S = (G()?.traffic?.graph?.busStops || []).filter(s => hypot(s.x - p.x, s.z - p.z) < 6000), list = []; let q = p; while (list.length < RUN && S.length) { S.sort((a, b) => hypot(a.x - q.x, a.z - q.z) - hypot(b.x - q.x, b.z - q.z)); q = S.shift(); list.push(q); } if (list.length > 1) r = { no: '', name: '', key: '', list }; }
    if (!r) return null;
    let list = r.list;
    if (after) {
      // Do not award this stop twice. A separate outbound bay outside
      // boarding reach still needs a visit even at the same terminal.
      const distance = hypot(list[0].x - after.x, list[0].z - after.z);
      if ((r.recovered || r.separate) ? distance < REACH : list.length > 3 && distance < 60) list = list.slice(1);
    }
    return { key: r.key, no: r.no, name: r.name, list, k: 0, got: 0, sec: 0, miss: 0, on: 0, t: 0, near: Infinity, pass: null, roll: rng(`bus${++serial}|${r.key}`) };
  }
  const title = () => L.no ? `${L.no}번 ${L.name}` : L.name || '버스 운행';
  // 정류장에 서서 기다리는 사람들
  function waiting(s) {
    const n = 1 + (L.roll() * 3 | 0), r = G()?.streamer?.nearestRoad?.(s.x, s.z, 60), tx = r?.dx ?? 1, tz = r?.dz ?? 0, side = r && (s.x - r.x) * -tz + (s.z - r.z) * tx < 0 ? -1 : 1, edge = r ? max(hypot(s.x - r.x, s.z - r.z), (r.w || 8) / 2 + 1.1) : 0;
    const X = r ? r.x - tz * side * edge : s.x, Z = r ? r.z + tx * side * edge : s.z;
    return Array.from({ length: n }, (_, i) => { const id = `bus-rider-${serial}-${L.k}-${i}`, x = X + tx * (i - 1) * 1.1, z = Z + tz * (i - 1) * 1.1; return crew.add({ id, dress: citizenWear(id), x, z, y: c.surf(x, z, c.ground(x, z) + 1.5), yaw: Math.atan2(r ? r.x - x : 0, r ? r.z - z : 1), color: 0x5a6675 }); });
  }
  const door = (C, f) => { const s = sin(C.yaw), k = cos(C.yaw); return [C.pos.x - s * f + k * 1.75, C.pos.z - k * f - s * 1.75]; }; // f: 앞으로 m, 오른쪽 문 곁
  const clear = () => { for (const m of L?.pass || []) m.remove(); if (L) L.pass = null; };
  function leave(C, s) { for (let i = 0, n = Math.min(L.on, L.roll() * 3 | 0); i < n; i++) { const [x, z] = door(C, -.5 - i * .7), id = `bus-off-${serial}-${L.k}-${i}`, m = crew.add({ id, dress: citizenWear(id), x, z, y: c.surf(x, z, C.pos.y + 1), yaw: C.yaw, color: 0x5a6675 }), a = L.roll() * 6.28; m.go(s.x + sin(a) * 14, s.z + cos(a) * 14, { speed: 1.35 }); leavers.push({ m, t: 0 }); L.on--; } }
  function next(stopped) {
    clear(); if (stopped) { const s = L.list[L.k], b = L.list[L.k - 1]; L.got++; L.sec += SEC.bus(b ? hypot(s.x - b.x, s.z - b.z) : 0); } else { L.miss++; D.say('정류장을 그냥 지나쳤습니다'); } L.k++; L.t = 0; L.near = Infinity; L.open = false;
    if (L.k < L.list.length) return;
    const last = { ...L.list.at(-1), key: L.key }; settle(); L = plan(last);
  }
  function settle() { // 다닌 정류장만큼 받는다
    const n = L.list.length, got = L.got, base = worth('bus', L.sec), r = title(); clear(); L = null;
    if (got) D.done({ base, xp: 40 * got, tip: got === n ? 1000 : 0, text: `🚌 ${r} 정류장 ${got}곳 운행` }); else D.lost('');
  }
  function other() { if (!L) return; const { key } = L; settle(); L = plan(null, key); } // 너무 멀거나 가기 싫은 노선은 바꾼다
  function rest() {
    if (!L) return { name: '버스 기사', line: first ? '노선을 받고 있습니다' : '근처에 도는 노선이 없습니다' };
    const s = L.list[L.k]; return { name: `${L.k + 1}/${L.list.length} ${s.name}`, line: !bus() ? '버스에 타세요' : L.open ? '손님이 타고 있습니다. 그대로 기다리세요' : `${title()}, 손님 ${L.on}명`, x: s.x, z: s.z, acts: L.open ? [] : [['other', '다른 노선', other]] };
  }
  return {
    wear: uniform({ shirt: '#b9c7d6', vest: '#22324a' }), crew, rest, get run() { return L; },
    start() { L = null; look = 0; },
    step(dt) {
      if (!L) { if ((look -= dt) <= 0) { look = 2; L = plan(); if (L || serial > 3) first = false; } }
      const m = rest(), s = [m.name, m.line, m.x | 0, m.z | 0, m.acts?.length].join('|'); if (s !== told) { told = s; D.show(m); }
    },
    frame(dt, now, addOb) {
      if (!dt) return; for (const l of [...leavers]) if ((l.t += dt) > 30 || l.t > 9 && hypot(l.m.x - at().x, l.m.z - at().z) > 40) { l.m.remove(); leavers.splice(leavers.indexOf(l), 1); }
      if (L) {
        const s = L.list[L.k], C = bus(), p = at(), d = hypot(p.x - s.x, p.z - s.z); L.near = Math.min(L.near, d);
        if (!L.pass && d < 130) L.pass = waiting(s);
        if (C && d < REACH && abs(C.speed) < SLOW) {
          if (!L.open) { L.open = true; L.t = 0; globalThis.__koopSfx?.cue?.('door_open', .45, p.x, p.z); leave(C, s); }
          L.t += dt; for (const m of [...L.pass || []]) if (m.ready && m.go(...door(C, 3.7), { speed: 1.5, near: .7 })) { m.remove(); L.pass.splice(L.pass.indexOf(m), 1); L.on++; }
          if (L.t > 3 && !L.pass?.length || L.t > 14) { L.on += L.pass?.length || 0; globalThis.__koopSfx?.cue?.('door_close', .45, p.x, p.z); next(true); }
        } else if (L.open) { L.open = false; for (const m of L.pass || []) m.stop(); D.say('손님이 아직 타는 중입니다. 다시 세워 주세요'); }
        else if (L.near < 40 && d > 140) next(false);
      }
      crew.frame(dt, addOb);
    },
    stop() { clear(); L = null; leavers.length = 0; crew.dispose(); },
  };
}
