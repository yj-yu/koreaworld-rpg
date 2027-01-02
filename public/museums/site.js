// One museum while the player is near its door: the board with the hours, the way in, what a visitor can read inside, and closing time. Entry is free.
import { visitor } from '../lib/visitor.js';
import { makeKit } from '../visit/kit.js';
import { pause } from '../visit/pause.js';
import { createVisitDay } from '../visit/visit-day.js';
import { createPorch } from './porch.js';
import { hoursOn, stateOf } from './rules.js';
import { boardLines, closedText, deskLines, hallLines, pieceLines } from './text.js';
import { createYard } from './yard.js';
const { hypot } = Math;
const REACH = 6, TICK = .5, READ = 2600, WARN = 1 / 6; // seconds between two looks at the clock; ms for a line; hours before closing time

export function createSite({ THREE, scene }, museum) {
  const K = makeKit({ THREE, scene, place: { id: 'museum-' + museum.id } }), { gate: at } = museum, clock = createVisitDay(), built = [at.portal && createPorch(K, at), createYard(K, museum.yard || [])].filter(Boolean);
  let day, state, left = 0, room = null, entering = false, reading = null, warned = false, dead = false;
  function look() { day = clock.step(K.hour(), Date.now()); state = stateOf(museum, day); }
  look();
  const hours = () => hoursOn(museum, day);

  /** a new reading takes the place of the one before */
  async function read(lines, valid) {
    const mine = reading = {};
    for (const [text, slots] of lines) { if (K.signal.aborted || reading !== mine || valid && !valid()) return; K.say(text, slots); await pause(K.signal, READ); }
  }
  function atGate() {
    const same = visitor(K), trip = K.G().st.activityTrip, date = day.n;
    return () => {
      if (dead || !same() || !K.onFoot()) return false;
      look();
      const { pos, activityTrip } = K.G().st;
      // Keep the admission granted before last entry, but never past closing.
      return (state === 'open' || (entering && state === 'late')) &&
        date === day.n && trip === activityTrip && hypot(at.x - pos.x, at.z - pos.z) <= REACH;
    };
  }
  async function enter(here = atGate()) {
    if (room || entering || !here()) return;
    reading = null;
    entering = true;
    try {
      const { enterMuseum } = await import('./room.js');
      if (!here()) return;
      const g = K.G(), low = !!g.mobile?.lowSpecActive || g.env?.quality === 'low';
      room = await enterMuseum({ K, museum, at, low, canEnter: here, onStep, near: inside, onLeave });
      if (dead) room?.leave(true);
      if (!room || room.over) { room = null; return; }
      warned = false;
      read([[museum.welcome || '🏛️ {name}에 들어왔습니다. 왼쪽 문부터 한 바퀴 돌면 다시 로비입니다', { name: K.L(museum.ko) }]]);
    } catch (e) { console.warn('[museums]', museum.id, e); room = null; } finally { entering = false; }
  }
  function onLeave(r) { if (room === r) room = null; reading = null; }
  /** each frame inside: closing time */
  function onStep(r, dt) {
    if ((left -= dt) > 0) return;
    left = TICK; look();
    if (state !== 'open' && state !== 'late') { K.say('🏛️ 관람 시간이 끝나 밖으로 나왔습니다'); r.leave(); return; }
    if (!warned && day.h > hours()[1] - WARN) { warned = true; K.say('🏛️ 곧 문을 닫습니다. 출구로 나가 주세요'); }
  }
  /** E key inside */
  function inside(r, out) {
    const { x, z } = r.walker, P = r.plan, add = (px, pz, far, icon, label, run, slots) => { const d = hypot(px - x, pz - z); if (d < far) out.push({ kind: 'visit', d, r: far, icon, label: K.L(label, slots), run }); };
    if (!r.walker.y) add(0, 0, 2.6, '🚪', '밖으로 나가기', () => r.leave());
    for (const s of P.shows) if (Math.abs((s.y || 0) - (r.walker.y || 0)) < 1) add(...s.front, 1.7, '🔍', '{name} 살펴보기', () => study(s.q), { name: K.L(s.q.ko) });
    for (const c of P.cases || []) if (c.y === (r.walker.y || 0) && c.front) {
      add(...c.front, 1.46, '🔍', '{name} 살펴보기', () => read([
        ['{room} / {name}', { room: K.L(c.room), name: K.L(c.ko) }],
        [c.note],
      ]), { name: K.L(c.ko) });
    }
    P.panels.forEach((p, i) => Math.abs((p.y || 0) - (r.walker.y || 0)) < 1 && add(p.x, p.z, 1.9, '📖', '{name} 안내판 읽기', () => read(hallLines(museum.halls[i])), { name: K.L(museum.halls[i].ko) }));
    if (r.walker.y) return;
    add(P.board.x, P.board.z, 2.4, '🗺️', '전시실 배치도 보기', () => read(deskLines(museum, K.L)));
    add(P.desk.x, P.desk.z, 2.3, '💁', '안내 데스크에서 관람 안내 듣기', () => read(boardLines(museum, hours(), K.L)));
  }
  function study(q) {
    read(pieceLines(q, K.L));
    const seen = K.kept.seen ||= {}, all = museum.halls.flatMap(h => h.show);
    if (seen[q.ko]) return;
    seen[q.ko] = 1; K.save(); K.fun(); K.reward(5);
    if (all.every(p => seen[p.ko])) K.reward(30);
  }

  return {
    museum, K, enter, at, get room() { return room; }, get state() { return state; }, get day() { return day; },
    step(dt) {
      if (room) return;
      for (const b of built) b.step();
      if ((left -= dt) > 0) return;
      left = TICK; look(); for (const b of built) b.settle();
    },
    near(x, z, out) {
      if (room || entering || !K.onFoot()) return;
      for (const q of museum.yard || []) { const far = hypot(q.x - x, q.z - z); if (far < q.reach) out.push({ kind: 'visit', x: q.x, z: q.z, d: far, r: q.reach, low: -4, icon: '🔍', label: K.L('{name} 살펴보기', { name: K.L(q.ko) }), run: () => read(pieceLines(q, K.L)) }); }
      const d = hypot(at.x - x, at.z - z), r = REACH, name = { name: K.L(museum.ko) };
      if (d > r) return;
      const board = { name: museum.ko, label: K.L('{name} 이용 안내 보기', name),
        run: valid => read(boardLines(museum, hours(), K.L), valid) };
      const add = (icon, label, run) => out.push({ kind: 'visit', x: at.x, z: at.z, d, r, low: -4, icon, label: K.L(label, name), run, board });
      if (state === 'open') {
        const here = atGate();
        add('🏛️', '{name} 들어가기 (무료)', () => enter(here));
      } else add('🚧', '{name}: 닫힌 까닭 보기', () => K.say(...closedText(state, hours())));
    },
    dispose() { dead = true; room?.leave(true); for (const b of built) b.dispose(); K.clear(); },
  };
}
