// 서울 밖 기차역 승강장의 사람들. 시각표(timetable/service.js)의 다음 열차에 맞춰 모이고, 실제로 선 열차의 문으로 타고, 내린 사람은 나간다.
//   layout 자리, demand 사람 수, walkers 움직임, stage 그리기. 열차와 시각표가 없는 승강장은 비어 있다. 수와 드나드는 곳은 추정이다.
//   사는 자리 NEAR m 안의 승강장만 다루고 한 번에 CAP명(휴대폰 CAP_PHONE명)까지라 시민 그리기의 한도 안에 든다.
import { doorsOf, exitAt, inside, sideOf, toPlat, toWorld, waitSpots } from './layout.js';
import { peopleFor, share, steadyFor, waitingFor, whole } from './demand.js';
import { createWalker, FIRST, sendToDoors, STEP_IN, stepWalker } from './walkers.js';
import { createStage } from './stage.js';
import { TYPES } from '../timetable/stock.js';
import { BESIDE } from '../timetable/platform-track.js';
import { isRestDay } from '../../lib/kr-holidays.js';

export const NEAR = 130, CAP = 16, CAP_PHONE = 10, PLAN = 1, JOIN = 1.8;
const mix = (a, b) => { let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca77) ^ 0x2545f491) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

// 내리는 사람은 차 안(선로 쪽 끝에서 step m 바깥)에서 시작한다
const doorO = (b, t) => (inside(b.p, b.side, t, 0) ?? 0) + b.side * b.step;

export function createPlatformPeople({ service, stage = createStage(), rest = isRestDay, phone = () => !!globalThis.__game?.mobile?.lowSpecActive } = {}) {
  const people = [];
  let berths = [], t = PLAN, serial = 0, met;
  const stats = { boarded: 0, alighted: 0, waiting: 0 };
  // 승강장 한쪽: { p 승강장, side, runs 그쪽에 붙은 run들(분기에서 갈라져 여럿일 수 있다), station, step 차까지 걸음, exit }
  function layout(plats, runs, px, pz) {
    const out = [];
    for (const r of runs) for (const q of r.calls || []) {
      const p = plats.find(a => a[6] && a[0] === q.x && a[1] === q.z); if (!p || q.station < 0 || !(q.gap <= BESIDE)) continue;
      const [a] = toPlat(p, px, pz), [nx, nz] = toWorld(p, Math.max(-p[4] / 2, Math.min(p[4] / 2, a)), 0); if (Math.hypot(nx - px, nz - pz) > NEAR) continue;
      const st = service.store.index.stations[q.station], side = sideOf(p, r, q.s), id = `${Math.round(q.x)},${Math.round(q.z)},${side}`, same = out.find(b => b.id === id); if (same) { same.runs.push(r); continue; }
      out.push({ id, p, side, day: 0, fresh: true, join: 0, player: null, runs: [r], station: q.station, step: Math.max(STEP_IN, q.gap - .9), exit: exitAt(p, st[1], st[2]) });
    }
    // Rebind walkers when the same berth streams back at a corrected height.
    berths = out.map(b => {
      const old = berths.find(a => a.id === b.id);
      b.fresh = !old;
      b.join = old?.join || 0;
      return b;
    });
    let n = 0;
    for (const w of people) {
      const b = berths.find(a => a.id === w.berth);
      if (!b) continue;
      w.p = b.p;
      w.step = b.step;
      people[n++] = w;
    }
    people.length = n;
  }

  const row = i => service.store.index.trains[i];
  // 이 선로에 서는 다음 열차들 [{ in 분, people, train }]
  function upcoming(b, h, off) {
    let day = 0;
    const next = [];
    for (const a of service.list) {
      if (!service.calls.get(a.train)?.has(b.station)) continue;
      day++;
      const due = a.t + (a.late || 0) - service.min;
      if (due <= -8 || !b.runs.includes(a.r) || row(a.train)[7] === b.station) continue;
      next.push({ in: due, train: a.train });
    }
    b.day = day;
    for (const q of next) q.people = peopleFor(TYPES[row(q.train)[0]], day, h, off);
    return next.sort((a, c) => a.in - c.in);
  }
  const spawn = (b, state, at, o, extra) => { const id = ++serial, u = mix(id, 7), w = createWalker(id, b.p, b.side, state, at, o, { u, berth: b.id, step: b.step, ...extra }); people.push(w); return w; };
  function plan(cap, trains) {
    const h = service.min / 60 % 24, off = rest();
    const wants = berths.map(b => {
      const next = upcoming(b, h, off);
      // The berth's final departure and late boarding window have
      // passed. Walk out instead of waiting here until service resets.
      // A train still dwelling at this platform gets to finish boarding.
      if (!next.length && !trains.some(tr => tr.dwell > 0 && b.runs.includes(tr.r))) {
        for (const w of people) {
          if (w.berth === b.id && (w.state === 'wait' || w.state === 'in')) w.state = 'out';
        }
      }
      return whole(service.clock.fast ? steadyFor(next) : waitingFor(next), mix(next[0]?.train ?? 0, 3));
    });
    const room = Math.round(cap * .7), give = share(wants, room);
    berths.forEach((b, i) => {
      const all = people.filter(w => w.state === 'wait' || w.state === 'in').length; if (all >= room || people.length >= cap) return;
      const mine = people.filter(w => w.berth === b.id && (w.state === 'wait' || w.state === 'in')); if (mine.length >= give[i]) return;
      const spots = waitSpots(b.p, b.side, give[i] + 6, k => mix(k, b.station * 2 + (b.side > 0 ? 1 : 0))), open = spots.filter(s => mine.every(w => Math.hypot(w.spot.t - s.t, w.spot.o - s.o) > .6)); if (!open.length) return;
      // 처음 다가갈 때(멀리서)는 이미 와 있던 사람들로 채우고, 그 뒤에는 한 사람씩 걸어 들어온다
      if (b.fresh) { for (const s of open.slice(0, Math.min(give[i] - mine.length, room - all, cap - people.length))) spawn(b, 'wait', s.t, s.o, { spot: s }); }
      else if ((b.join = (b.join || 0) - PLAN) <= 0) { b.join = JOIN; const s = open[0]; spawn(b, 'in', b.exit, s.o, { spot: s }); }
    });
    for (const b of berths) b.fresh = false;
  }
  function arrive(b, train, cap) {
    const doors = doorsOf(train, b.p); if (!doors.length) return;
    const R = row(train.order.train), n = peopleFor(train.order.type, b.day || 40, service.min / 60 % 24, rest()), last = R[7] === b.station, first = R[6] === b.station;
    if (!last) stats.boarded += sendToDoors(people.filter(w => w.berth === b.id && w.state === 'wait'), doors, first ? 1 : FIRST);
    const off = first ? 0 : Math.min(cap - people.length, whole(n * (last ? 1.6 : 1), mix(train.order.train, 5)));
    for (let i = 0; i < off; i++) { const d = doors[Math.floor(mix(serial, 11) * doors.length)]; spawn(b, 'alight', d.t, doorO(b, d.t), { door: d.t, delay: .8 + (i % 6) * .9 }); stats.alighted++; }
  }
  function clear() {
    people.length = 0;
    berths.length = 0;
    stats.waiting = 0;
    t = PLAN;
    stage.clear();
  }
  return {
    stats, get people() { return people; }, get berths() { return berths; },
    update(dt, px, pz, plats, runs, trains) {
      if (!service.store.index || !Number.isFinite(service.min) || !service.list.length || !stage.free) { if (people.length || berths.length) clear(); return; }
      const cap = phone() ? CAP_PHONE : CAP;
      if ((t += dt) >= PLAN) {
        t = 0;
        layout(plats, runs, px, pz);
        if (berths.length) plan(cap, trains);
      }
      for (const tr of trains) {
        if (!tr.order || !(tr.dwell > 0)) continue; const at = tr.plan[tr.pi], b = at && berths.find(a => a.runs.includes(tr.r) && a.p[0] === at.q.x && a.p[1] === at.q.z); if (!b) continue;
        if (met?.get(tr) !== at) { (met ??= new WeakMap()).set(tr, at); arrive(b, tr, cap); }
        // 문이 닫히기 직전까지 못 탄 사람은 다음 열차를 기다린다
        if (tr.dwell < 1.5) for (const w of people) if (w.berth === b.id && w.state === 'board' && !w.atDoor) { w.state = 'in'; w.delay = 0; stats.boarded--; }
      }
      if (people.length) walk(people, berths, stats, dt, px, pz);
      else stats.waiting = 0;
      if (people.length) stage.show(people); else stage.clear();
    },
    dispose: clear,
  };
}

function walk(people, berths, stats, dt, px, pz) {
  // Only walkers leaving the platform need the player position.
  // Share it among everyone leaving on the same side this frame.
  for (const b of berths) b.player = null;
  let n = 0, waiting = 0;
  for (const w of people) {
    let i = 0;
    while (i < berths.length && berths[i].id !== w.berth) i++;
    if (i === berths.length) continue;
    const b = berths[i];
    if (w.state === 'out' && !b.player) b.player = toPlat(b.p, px, pz);
    stepWalker(w, dt, b);
    if (w.gone) continue;
    if (w.state === 'wait') waiting++;
    const p = w.p;
    w.x = p[0] + p[2] * w.t - p[3] * w.o;
    w.z = p[1] + p[3] * w.t + p[2] * w.o;
    w.y = p[5];
    people[n++] = w;
  }
  people.length = n;
  stats.waiting = waiting;
}
