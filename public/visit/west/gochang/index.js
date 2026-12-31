// Gochang Eupseong: a stone on the head and three times round the wall. Rules and sources: rules.js, the wall: wall.js, the things at the gate: build.js.
// The stone sways when the player hurries and falls when they run; the wall is the real one of the map, so a round takes as long as it does there. How far
// one has come is kept. Other visitors walk ahead, many of them on the days when the custom counts most.
import * as R from './rules.js';
import { floors, createPath } from './wall.js';
import { BOARDS, build, headStone } from './build.js';
import { createStage } from '../kit/stage.js';
import { signSheet } from '../kit/signs.js';
import { createPeople } from '../kit/people.js';
import { createActs } from '../kit/act.js';
import { createSounds } from '../kit/sound.js';
import { nightOf } from '../../market-table.js';
import { GESTURES } from '../../../people/gestures.js';
import { lunarDate } from '../../../lib/kr-holidays.js';

const { hypot, atan2, sin, cos } = Math, FORT = 'fort-gochang-eupseong', MOST = 12, BESIDE = 6;
GESTURES.stone_on_head ||= { name: 'stone_on_head', seconds: 0, ease: .3, need: null, run: o => { o.hand(o.side, { at: 'crown', off: [.115, .055, .01], palm: [-1, -.15, 0], fingers: [-.1, .9, .35], pole: [1, -.2, .2], hand: 'cup' }); } };

export function create(K) {
  const { THREE, L } = K, G = K.G, P = () => G().st.pos, acts = createActs(K), people = createPeople(K), sounds = createSounds(P), balance = R.createBalance();
  let dead = false, stage = null, spots = null, path = null, lap = null, added = null, gate = null, stone = null, slow = 0, place = null, told = 0, yaw = 0, crowd = { n: 0, stones: 0 };
  const kept = () => K.kept;

  async function start() {
    const data = await fetch('visit/west/gochang/wall.json').then(r => r.json());
    while (!dead && !(gate = G().landmarks?.entries?.find(e => e.id === FORT && Number.isFinite(e.y)))) await acts.wait(1); if (dead) return;
    path = createPath(data, gate.ry, gate.x, gate.z, gate.y); lap = R.createLap(path.length, kept().lap);
    const sheet = signSheet(THREE, BOARDS); stage = createStage(K, 'gochang', sheet).centre(gate.x, gate.y, gate.z); spots = build(stage, gate, G().heightAt);
    stage.piece('mine', S => headStone(S)); for (let i = 0; i < MOST; i++) stage.piece('w' + i, S => headStone(S, i + 1)); stage.finish();
    added = [...floors(data, gate.ry), ...spots.floors]; gate.plat.push(...added); rest();
  }
  const rest = () => { stone = null; stage.put('mine', spots.pile.x, spots.pile.y + .5, spots.pile.z); };

  // ---- the stone of the player
  const lift = acts.only(async () => {
    const from = stone?.lying ? stone.at : { ...spots.pile, y: spots.pile.y + .5 }; if (!await acts.touch(from, { name: 'pick_up', hold: .5 })) return;
    sounds.stone(from.x, from.z); stone = { on: true }; balance.calm(); G().hands?.carry('stone_on_head', { side: 'R' });
    K.say(lap.way ? '돌을 다시 이었어요. {m} m를 돌았어요' : '돌을 머리에 이었어요. 문 옆 계단으로 성벽에 올라 한 바퀴 돌아 보세요. 뛰면 떨어져요', { m: Math.round(lap.gone) });
  });
  const lay = acts.only(async () => {
    if (!await acts.touch({ ...spots.pile, y: spots.pile.y + .45 }, { name: 'use_at' })) return; G().hands?.carry(null); rest(); sounds.stone(spots.pile.x, spots.pile.z, .4);
    const k = kept(), n = k.laps || 0; if (!n) { K.say('돌을 내려놓았어요. 다음에 또 돌아 보세요'); return; } k.rounds = (k.rounds || 0) + n; k.laps = 0; K.save(); K.reward(20); K.say('성을 {n}바퀴 돌고 돌을 쌓았어요. 옛날에는 이 돌로 성을 지켰대요', { n });
  });
  function drop() { const p = P(); G().hands?.carry(null); stone = { lying: false, v: 0, x: p.x + sin(G().st.yaw) * .35, z: p.z + cos(G().st.yaw) * .35, y: p.y + 1.7 }; K.say('돌이 떨어졌어요. 뛰지 말고 천천히 걸어 보세요'); }
  function falling(dt) {
    if (stone.lying) return; stone.v += 9.81 * dt; stone.y -= stone.v * dt; const floor = G().surfaceAt(stone.x, stone.z, stone.y + .3, .6); if (stone.y <= floor) { stone.y = floor; stone.lying = true; stone.at = { x: stone.x, y: floor + .05, z: stone.z }; sounds.thud(stone.x, stone.z, .35); }
    stage.put('mine', stone.x, stone.y, stone.z, stone.y * 3, stone.lying ? 0 : stone.y * 4);
  }
  const height = () => G().getPerson?.()?.getObjectByName('seoul-quaternius-avatar')?.userData.look?.height || 1.68;
  function carry(dt) {
    const st = G().st, p = P(), v = G().velVec, turn = Math.abs(atan2(sin(st.yaw - yaw), cos(st.yaw - yaw))) / Math.max(dt, .004); yaw = st.yaw;
    if (st.mode !== 'walk') { G().hands?.carry(null); rest(); return; }
    if (balance.step(dt, { speed: hypot(v?.x || 0, v?.z || 0), air: !st.onGround && Math.abs(st.vy) > 1.5, turn })) { drop(); return; }
    const [a, b] = balance.lean(); stage.put('mine', p.x + sin(st.yaw) * a * .05, p.y + height() + .005, p.z + cos(st.yaw) * a * .05, st.yaw, a, b);
  }

  // ---- the round
  function round() {
    const p = P(), at = path.find(p.x, p.z); place = at.d < 40 ? at : null; if (!stone?.on || at.d > BESIDE) return;
    const got = lap.step(at.s), k = kept(), quarter = Math.floor(lap.gone / path.length * 4);
    if (got === 'start') { told = 0; K.say('답성놀이를 시작했어요. 성벽을 따라 문 반대쪽까지 돌아요'); }
    else if (got === 'lap') { K.fun?.(); k.laps = Math.min(3, (k.laps || 0) + 1); K.reward(R.REWARD[k.laps - 1]); sounds.bell(p.x, p.z); K.say(R.BLESSINGS[k.laps - 1]); told = 0; }
    else if (got === 'on' && quarter > told) { told = quarter; K.say(['', '성벽 사분의 일을 돌았어요', '성벽 절반을 돌았어요. 고을이 내려다보여요', '조금만 더 가면 한 바퀴예요'][quarter]); }
    if (got) { k.lap = lap.state(); K.save(); }
  }

  // ---- the others on the wall: always a few ahead of or behind the player, all the same way round
  function visitors() {
    crowd = R.walkers(R.kindOf(lunarDate()), K.hour()); const want = place ? crowd.n : 0;
    while (people.list.length > want) people.remove(people.list.at(-1));
    for (let i = 0; i < want; i++) {
      const q = people.list[i]; if (q && Math.abs(q.s - place.s) < 95 && q.way) continue; if (q) people.remove(q);
      const s = Math.max(4, Math.min(path.length - 30, place.s + (i % 2 ? -1 : 1) * (22 + i * 9 % 60))), at = path.at(s), old = crowd.stones > 4;
      const who = people.add({ id: 'gochang-' + i + '-' + Math.round(s), x: at.x, z: at.z, yaw: atan2(at.ux, at.uz), age: old ? 48 + i * 7 % 30 : 24 + i * 13 % 45, sex: old || i % 3 ? '여자' : '남자', speed: .95 + i % 4 * .09, level: (x, z) => path.at(path.find(x, z).s).y, ...(old && { col: [0xb8475f, 0x3f6fae, 0xe0b34c, 0x5c8a5a][i % 4] }) });
      who.s = s; const way = []; for (let t = s + 8; t < path.length; t += 8) { const w = path.at(t), side = (i % 3 - 1) * .7; way.push([w.x - w.uz * side, w.z + w.ux * side]); } people.walk(who, way);
    }
  }
  function stones() { for (let i = 0; i < MOST; i++) { const q = people.list[i]; if (!q || i >= crowd.stones || q.shown === false || q.y < -1e3) { stage.hide('w' + i); continue; } q.gest = 'none'; stage.put('w' + i, q.x, q.y + (q.sex === '여자' ? 1.625 : 1.755), q.z, q.yaw); } }

  start().catch(e => console.warn('[gochang]', e));
  const visit = {
    destination() {
      if (dead || !spots || stone && !stone.lying && !(stone.on && kept().laps)) return null;
      return acts.destination(visit.near, stone?.lying ? stone.at : spots.pile);
    },
    get state() { return { stone, place, lap: lap?.state(), crowd, spots, path, gate, shake: balance.shake }; }, get mesh() { return stage?.mesh; }, people,
    near(x, z, out) {
      if (!spots || !K.onFoot()) return; const shut = !R.isOpen(K.hour());
      if (stone?.lying) acts.offer(out, x, z, 'again', stone.at, '🪨', '돌 다시 이기', lift);
      else if (stone?.on) acts.offer(out, x, z, 'lay', spots.pile, '🪨', '돌 쌓아 두기', lay, { r: 2.4 });
      else acts.offer(out, x, z, 'lift', spots.pile, '🪨', shut ? '답성놀이: 05시부터 22시까지' : '답성놀이: 돌 머리에 이기', shut ? () => K.say('고창읍성은 밤 10시에 문을 닫아요') : lift, { r: 2.4 });
    },
    step(dt) {
      if (!stage?.mesh) return; if ((slow -= dt) <= 0) { slow = .3; round(); visitors(); }
      if (stone?.on) carry(dt); else if (stone) falling(dt); for (const q of people.list) if (q.way) q.s = path.find(q.x, q.z).s; people.step(dt); stones(); stage.step(nightOf());
    },
    dispose() { dead = true; if (stone?.on) G().hands?.carry(null); if (added) gate.plat = gate.plat.filter(p => !added.includes(p)); people.dispose(); acts.dispose(); stage?.dispose(); K.clear(); },
  };
  return visit;
}
