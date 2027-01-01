// A visit uses the same door, action list and indoor controls as a museum.
// Fees on the information board are the venue's, the virtual tour is free.
import { makeKit } from '../visit/kit.js';
import { pause } from '../visit/pause.js';
import { createDay } from '../visit/east/when.js';
import { visitor } from '../lib/visitor.js';
import { hoursOn, stateOf } from './rules.js';
import { boardLines, bookLines, closedText, keepLines, lifeLines, sceneLines } from './text.js';

export function createHouse({ THREE, scene }, house) {
  const K = makeKit({ THREE, scene, place: { id: 'lithouse-' + house.id } });
  const clock = createDay(), at = house.gate, name = K.L(house.ko);
  const today = () => clock.step(K.hour(), Date.now());
  let room, pending = false, reading = 0, left = 0;
  async function read(lines) {
    const token = ++reading;
    for (const [text, slots] of lines) {
      if (K.signal.aborted || token !== reading) return;
      K.say(text, slots);
      await pause(K.signal, 2600);
    }
  }
  function inside(r, out) {
    const { x, z } = r.walker, P = r.plan;
    function add(point, radius, icon, label, run) {
      const d = Math.hypot(point.x - x, point.z - z);
      if (d < radius) out.push({ kind: 'visit', ...point, d, r: radius, icon, label, run });
    }
    add({ x: 0, z: 0 }, 2.6, '🚪', K.L('밖으로 나가기'), () => r.leave());
    const inspect = title => K.L('{name} 살펴보기', { name: K.L(title) });
    add(P.board, 2, '📚', K.L('{name} 안내판 보기', { name }), () => read(boardLines(house, hoursOn(house, today()), K.L)));
    add({ x: P.life.x, z: Math.max(P.life.z1, Math.min(z, P.life.z0)) }, 2, '🖋️',
      K.L('{name} 안내판 읽기', { name: K.L(house.writer.ko) }), () => read(lifeLines(house, K.L)));
    add(P.keep, 1.7, '✉️', inspect(house.writer.ko), () => read(keepLines(house, K.L)));
    add(P.rail, 2, '🏡', inspect(house.room.ko), () => read(sceneLines(house.room, K.L)));
    add(P.scene, 2, '🔍', inspect(house.scene.ko), () => read(sceneLines(house.scene, K.L)));
    for (const b of P.books) add({ x: b.front[0], z: b.front[1] }, 1.2, '📕', inspect(b.q.ko), () => read(bookLines(b.q, K.L)));
  }
  function onStep(r, dt) {
    if ((left -= dt) > 0) return;
    left = .5;
    if (['rest', 'shut', 'early'].includes(stateOf(house, today()))) {
      K.say('관람 시간이 끝나서 밖으로 나왔어요');
      r.leave();
    }
  }
  async function enter() {
    if (pending || room || K.signal.aborted || !K.onFoot()) return;
    pending = true;
    const valid = visitor(K);
    try {
      const { enterHouse } = await import('./room.js');
      if (!valid() || !K.onFoot()) return;
      const day = today(), state = stateOf(house, day);
      if (state !== 'open') return K.say(...closedText(state, hoursOn(house, day)));
      const { st, mobile, env } = K.G();
      if (Math.hypot(at.x - st.pos.x, at.z - st.pos.z) > 6) return;
      reading++;
      room = await enterHouse({ K, house, at, low: mobile?.lowSpecActive || env?.quality === 'low',
        near: inside, onStep, onLeave() { room = null; reading++; } });
      if (K.signal.aborted) room?.leave(true);
    } finally { pending = false; }
  }
  return {
    step() {},
    near(x, z, out) {
      const d = Math.hypot(x - at.x, z - at.z);
      if (d > 6 || room || pending || !K.onFoot()) return;
      const add = (icon, label, run) => out.push({ kind: 'visit', x: at.x, z: at.z, d, r: 6, low: -4, icon, label: K.L(label, { name }), run });
      add('📚', '{name} 들어가기 (무료)', enter);
      add('🪧', '{name} 이용 안내 보기', () => read(boardLines(house, hoursOn(house, today()), K.L)));
    },
    dispose() { reading++; room?.leave(true); K.clear(); },
  };
}
