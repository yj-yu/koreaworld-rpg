// One cave while the player is near its gate: board, ticket, the way in, what a visitor can do inside, and closing time.
import { makeKit } from '../visit/kit.js';
import { daySale, hasDay, rememberDay } from '../visit/day-sale.js';
import { pause } from '../visit/pause.js';
import { createVisitDay } from '../visit/visit-day.js';
import { visitor } from '../lib/visitor.js';
import { makeNotebook, noteSight } from './field-notes.js';
import { createPortal } from './portal.js';
import { asleep, hoursOn, stateOf } from './rules.js';
import { airLine, boardLines, closedText, sightLines } from './text.js';
const { abs, cos, hypot, sin } = Math;
const REACH = 5;
const TICK = .5, READ = 2600, WARN = 1 / 6; // seconds between two looks at the clock; ms for a line; hours before closing time

const RIDE = {
  monorail: ['🚝', '모노레일을 타고 동굴 안으로 들어가기', '🚝 모노레일이 610m 궤도를 올라 동굴 안에 멈췄습니다'],
  boat: ['🚣', '배를 타고 동굴 입구로 가서 들어가기', '🚣 배로 동강을 건너 절벽의 동굴 입구에 닿았습니다. 헬멧 불빛만으로 걷습니다'],
};

export function createSite({ THREE, scene }, cave) {
  const K = makeKit({ THREE, scene, place: { id: 'cave-' + cave.id } }), { gate } = cave, clock = createVisitDay();
  const at = { x: gate.x + sin(gate.yaw) * (gate.mouth ? 2.2 : 0), z: gate.z + cos(gate.yaw) * (gate.mouth ? 2.2 : 0) };
  const book = makeNotebook(cave);
  const portal = gate.mouth && createPortal(K, cave);
  let day = clock.step(K.hour(), Date.now()), state = 'open', left = 0, room = null, entering = false, reading = null, warned = false, dead = false;

  const live = () => K.G().weather?.liveData;
  function look() {
    day = clock.step(K.hour(), Date.now());
    state = stateOf(cave, day, { storm: K.G().weather?.mode === 'storm' });
  }
  look();
  const row = () => hoursOn(cave, day), paid = () => hasDay(K.kept, 'ticket', day.n);

  async function read(lines, current = null) {
    // Another inspection supersedes a delayed clue. Leaving the room,
    // restoring a save or changing characters must silence it too.
    if (reading && !current) return;
    if (reading?.notice) {
      // Never interrupt entry notices, especially no-photo restrictions.
      reading.pending = { lines, current };
      return;
    }
    const request = { notice: !current };
    reading = request;
    try {
      for (const [text, slots] of lines) {
        if (K.signal.aborted || reading !== request || (current && !current())) return;
        K.say(text, slots);
        await pause(K.signal, READ);
      }
    } finally {
      if (reading === request) {
        reading = null;
        if (request.pending) read(request.pending.lines, request.pending.current);
      }
    }
  }
  function atGate() {
    const date = day.n, trip = K.G().st.activityTrip;
    return () => {
      look();
      const { pos, activityTrip } = K.G().st;
      // A request accepted before last entry may finish loading until closing.
      return !dead && !room && date === day.n && trip === activityTrip &&
        (state === 'open' || (entering && state === 'late')) &&
        hypot(at.x - pos.x, at.z - pos.z) <= REACH;
    };
  }
  function ticket() {
    const here = atGate(), fee = cave.fee;
    return daySale(K, 'ticket', day.n, fee, () => !entering && fee === cave.fee && here(),
      K.L('🎫 {name} 입장권을 샀습니다', { name: K.L(cave.ko) }));
  }
  function entry() {
    // A restored save can have the same name, position and valid pass.
    const current = visitor(K), here = atGate(), receipt = K.kept;
    return () => enter(() => current() && K.onFoot() && here() && receipt === K.kept && paid());
  }
  async function enter(ready) {
    if (entering || !ready()) return;
    reading = null;
    entering = true;
    try {
      const { enterCave } = await import('./room.js');
      if (!ready()) return;
      const g = K.G(), low = !!g.mobile?.lowSpecActive || g.env?.quality === 'low';
      room = await enterCave({ K, cave, low, canEnter: ready, asleep: asleep(cave, day), onStep, near: inside, onLeave });
      if (dead) room?.leave(true);
      if (!room || room.over) { room = null; return; }
      warned = false;
      const air = airLine(cave, live()?.tempC);
      read([gate.ride && [RIDE[gate.ride][2], {}], air, cave.noPhoto && ['📷 이 동굴에서는 사진을 찍을 수 없습니다', {}]].filter(Boolean));
    } catch (e) { console.warn('[caves]', cave.id, e); room = null; } finally { entering = false; }
  }
  function onLeave(c, back) {
    if (room === c) { room = null; reading = null; }
    if (!back || c.walker.far <= cave.open * .9) return;
    K.fun();
    if (!hasDay(K.kept, 'seen', day.n)) { rememberDay(K.kept, 'seen', day.n); K.save(); K.say('🕯️ {name} 관람 구간 {m}m를 끝까지 걸었습니다', { name: K.L(cave.ko), m: cave.open.toLocaleString('en-US') }); K.reward(30); }
  }
  /** each frame inside: closing time */
  function onStep(c, dt) {
    if ((left -= dt) > 0) return;
    left = TICK; look();
    if (state === 'shut' || state === 'flood' || state === 'rest' || state === 'early') { K.say(state === 'flood' ? '🕯️ 물이 불어나 모두 밖으로 나왔습니다' : '🕯️ 관람 시간이 끝나 밖으로 나왔습니다'); c.leave(); return; }
    const r = row();
    if (!warned && r && day.h > r[3] - WARN) { warned = true; reading = null; K.say('🕯️ 곧 문을 닫습니다. 출구로 나가 주세요'); }
  }
  /** E key inside */
  function inside(c, out) {
    const { s } = c.walker, add = (d, r, icon, label, run, slots) => out.push({ kind: 'visit', d, r, icon, label: K.L(label, slots), run });
    if (s < 7) add(s, 7, '🚪', '밖으로 나가기', () => c.leave());
    for (const f of cave.sights) { const d = abs(f.at - s); if (d < 5) add(d, 5, '🔦', '{name} 살펴보기', inspection(c, f), { name: K.L(f.ko) }); }
    if (s > cave.open - 7) add(cave.open - s, 7, '🚪', '관람을 마치고 밖으로 나가기', () => c.leave());
  }
  function inspection(c, f) {
    const owns = visitor(K), slot = K.kept;
    const current = () => !dead && room === c && !c.over && owns() && K.kept === slot;
    return () => {
      if (!current() || !(abs(c.walker.s - f.at) < 5)) return;
      const seen = slot.sights ||= {};
      const first = !seen[f.at];
      const note = noteSight(book, slot, f, K.L);
      if (first) seen[f.at] = 1;
      if (first || note.changed) K.save();
      if (first) K.reward(5);
      read([...sightLines(f, K.L), ...note.lines], current);
    };
  }

  return {
    cave, K, portal, enter: () => entry()(), buy: () => ticket()(), get room() { return room; }, get state() { return state; }, get day() { return day; }, at,
    step(dt) {
      if (room) return;
      portal?.step(state !== 'open');
      if ((left -= dt) > 0) return;
      left = TICK; look(); portal?.settle();
    },
    near(x, z, out) {
      if (room || entering || !K.onFoot()) return;
      const d = hypot(at.x - x, at.z - z), r = REACH;
      if (d > r) return;
      const name = { name: K.L(cave.ko) };
      const board = { name: cave.ko, label: K.L('{name} 안내판 보기', name),
        run: valid => read(boardLines(cave, row(), K.L), valid) };
      const add = (icon, label, run, slots) => out.push({ kind: 'visit', x: at.x, z: at.z, d, r, low: -4, icon, label: K.L(label, slots), run, board });
      if (state !== 'open') add('🚧', '{name}: 닫힌 까닭 보기', () => K.say(...closedText(state, row())), name);
      else if (!paid()) {
        const trip = K.G().st.activityTrip, buy = ticket(), slots = { ...name, won: cave.fee.toLocaleString('en-US') };
        if (!trip?.id && trip?.name === cave.ko && trip.close?.()) {
          const go = entry();
          add('🎫', '{name} 바로 입장 ({won}원)', async () => {
            if (trip.close() && await buy() && trip.close()) await go();
          }, slots);
        } else add('🎫', '{name} 입장권 {won}원', buy, slots);
      } else if (gate.ride) add(RIDE[gate.ride][0], RIDE[gate.ride][1], entry());
      else add('🕯️', '{name}에 들어가기', entry(), name);
    },
    dispose() { dead = true; room?.leave(true); portal?.dispose(); K.clear(); },
  };
}
