import { adjust, compare, controls, inBetween, neutral, validPose } from './rig.js';
import { actor } from './players.js';

const lessons = [
  ['물가에 첫발', 'At the river', 'heron', 'river',
    ['등불을 지나 물가 쪽으로 몸을 옮기세요.', 'Move past the lantern toward the water.'],
    { x: 3, y: -2 }],
  ['달을 보는 토끼', 'Moon watcher', 'hare', 'moon',
    ['목을 들어 달을 보며 꼬리를 올립니다.', 'Look toward the moon and raise the tail.'],
    { neck: -3, tail: 2, x: 1 }],
  ['갈대 사이', 'Through the reeds', 'fox', 'forest',
    ['꼬리로 균형을 잡고 발을 벌립니다.', 'Spread the feet and balance with the tail.'],
    { lean: 2, step: 2, tail: -2 }],
  ['바람을 펼치다', 'Unfurl the wind', 'magpie', 'winter',
    ['날개 끝을 끌면 앞 관절도 함께 움직입니다.', 'Drag the wingtip to bend both joints.'],
    { wing: 3, tip: -2, neck: 1 }],
  ['먼 산 가까운 숲', 'The approaching forest', 'hare', 'forest',
    ['등불과 가까워질수록 인형의 그림자가 커집니다.', 'The shadow grows as the puppet approaches the lamp.'],
    { depth: 3, light: -3, neck: 2, y: -1 }],
  ['얼음 위 발자국', 'On thin ice', 'heron', 'winter',
    ['얼음을 건널 때는 고개를 내리고 발을 좁힙니다.', 'Lower the head and draw the feet together.'],
    { x: -3, lean: 2, step: -1, wing: -1, neck: 3, depth: 1 }],
  ['달빛을 건너', 'Across the moon', 'magpie', 'moon',
    ['빛을 옮겨 꼬리를 맞추고 날개를 펴세요.', 'Move the lamp to align the tail, then open the wing.'],
    { x: 1, y: 2, depth: 2, light: 1, wing: 2, tip: 2, tail: 1 }],
  ['강을 넘는 여우', 'A flying leap', 'fox', 'river',
    ['몸통부터 맞추고 머리와 꼬리로 균형을 찾으세요.', 'Match the body first, then balance head and tail.'],
    { x: 2, y: 1, depth: 3, light: 2, lean: -2, wing: 3, tip: -3, neck: 2, tail: -1, step: 3 }],
];

export const acts = lessons.map(([ko, en, id, scene, note, changes], index) => ({
  index, title: [ko, en], note, model: actor(id), scene,
  enabled: controls.filter(key => Object.hasOwn(changes, key)),
  start: { ...neutral }, desired: { ...neutral, ...changes },
}));

export function same(a, b) {
  return controls.every(key => a[key] === b[key]);
}

// Explain the axis with the greatest improvement if moved to its mark.
// When two controls counteract one another, still choose an unmatched axis.
export function advice(act, pose) {
  const now = compare(pose, act.desired, act.model);
  if (now.aligned) return null;
  let best;
  for (const key of act.enabled) {
    const value = act.desired[key];
    if (pose[key] === value) continue;
    const { rms } = compare({ ...pose, [key]: value }, act.desired, act.model);
    if (!best || rms < best.rms) best = { key, value, rms };
  }
  return best;
}

export function practice(act) {
  const history = [{ ...act.start }];
  let cursor = 0, assists = 0;
  const here = () => history[cursor];
  function place(next) {
    if (!validPose(next) || same(next, here()) || cursor >= 128 ||
        controls.some(key => !act.enabled.includes(key) && act.start[key] !== next[key])) return false;
    history.splice(++cursor, Infinity, { ...next });
    return true;
  }
  function go(step) {
    if (!Number.isInteger(step) || !history[step] || cursor === step) return false;
    cursor = step;
    return true;
  }
  function score() {
    const stats = compare(here(), act.desired, act.model);
    const budget = act.enabled.length + 2;
    const stars = !stats.aligned ? 0 : assists ? 1 : cursor > budget ? 2 : 3;
    return { ...stats, stars, assists, moves: cursor, budget };
  }
  function cue() {
    const next = advice(act, here());
    if (!next) return null;
    assists++;
    return next;
  }
  function sample(time) {
    const f = Math.max(0, Math.min(cursor, time));
    const a = Math.floor(f);
    return inBetween(history[a], history[Math.min(cursor, a + 1)], f - a);
  }
  return {
    get pose() { return { ...here() }; },
    get score() { return score(); },
    get length() { return history.length; },
    get canUndo() { return cursor > 0; },
    get canRedo() { return cursor + 1 < history.length; },
    get frames() { return history.slice(0, cursor + 1).map(pose => ({ ...pose })); },
    act, cue, place, sample, go,
    move: (key, value) => place(adjust(here(), key, value)),
    undo: () => go(cursor - 1),
    redo: () => go(cursor + 1),
  };
}

// Export only the played prefix. Each move is a sorted sequence of
// control/value pairs. Check canonical form after replay, including bounds.
export function script(game) {
  const frames = game.frames;
  const rows = frames.slice(1).map((pose, i) => controls.map((key, k) =>
    frames[i][key] === pose[key] ? '' : k.toString() + (pose[key] + 6).toString(16)).join(''));
  return ['STP1', game.act.index, ...rows].join('/');
}

export function readScript(text) {
  if (typeof text !== 'string' || text.length > 2700) return null;
  const [tag, index, ...rows] = text.split('/');
  if (tag !== 'STP1' || !/^\d$/.test(index) || !acts[index] || rows.length > 128) return null;
  const game = practice(acts[index]);
  for (const row of rows) {
    if (!/^(?:\d[0-9a-c]){1,10}$/.test(row)) return null;
    const next = game.pose;
    for (let j = 0; j < row.length; j += 2) next[controls[row[j]]] = parseInt(row[j + 1], 16) - 6;
    if (!game.place(next)) return null;
  }
  return script(game) === text ? game : null;
}
