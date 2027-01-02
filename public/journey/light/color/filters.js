import { equals, validVector } from './spectra.js';

// Each glass transmits zero, one half or all of each channel. We
// measure light per window relative to its own unobstructed beam.
// A parent slot covers all its descendant windows, like a wide gel.
export const full = 8;

export const glasses = [
  { mark: 'C', name: ['청록', 'Cyan'], pass: [0, 2, 2] },
  { mark: 'M', name: ['자홍', 'Magenta'], pass: [2, 0, 2] },
  { mark: 'Y', name: ['노랑', 'Yellow'], pass: [2, 2, 0] },
  { mark: 'C½', name: ['옅은 청록', 'Pale cyan'], pass: [1, 2, 2] },
  { mark: 'M½', name: ['옅은 자홍', 'Pale magenta'], pass: [2, 1, 2] },
  { mark: 'Y½', name: ['옅은 노랑', 'Pale yellow'], pass: [2, 2, 1] },
  { mark: 'N', name: ['회색', 'Neutral'], pass: [1, 1, 1] },
  { mark: 'O', name: ['투명', 'Clear'], pass: [2, 2, 2] },
  { mark: 'A', name: ['호박색', 'Amber'], pass: [2, 1, 0] },
  { mark: 'V', name: ['보라', 'Violet'], pass: [1, 0, 2] },
  { mark: 'T', name: ['비취색', 'Jade'], pass: [0, 2, 1] }
];

// Slot order is topological. A parent of -1 sees the source. Glasses
// after the final slot are in the tray, outside all light paths.
const blueprints = [
  {
    title: ['색유리 두 장', 'Two panes of glass'],
    clue: ['투명한 O는 모두 통과시켜요. 목표에서 0인 성분을 막는 필터를 찾으세요.',
      'Clear O passes every component. Find a filter that blocks the zero in each target.'],
    parents: [-1, -1], target: [0, 2, 7], initial: [7, 0, 2]
  },
  {
    title: ['갈라지는 길', 'A fork in the light'],
    clue: ['두 창에서 모두 사라진 성분이 있나요? 갈림길 앞 필터부터 생각해 보세요.',
      'Which component is absent from both windows? Look at the filter before the fork.'],
    parents: [-1, 0, 0], target: [2, 0, 1, 7], initial: [1, 7, 2, 0]
  },
  {
    title: ['절반만 통과', 'Half the light'],
    clue: ['C½는 R만 절반으로 줄여요. N은 모든 성분을 절반으로 줄여요.',
      'C½ halves red alone. N halves all three components.'],
    parents: [-1, 0, 0, 0], target: [3, 6, 1, 2, 0], initial: [1, 3, 2, 0, 6]
  },
  {
    title: ['양쪽 창문', 'Opposite windows'],
    clue: ['위쪽 두 창과 아래쪽 두 창이 각각 어떤 필터를 공유하는지 보세요.',
      'Look for the filter shared by the upper pair, then the one shared by the lower pair.'],
    parents: [-1, -1, 0, 0, 1, 1], target: [3, 4, 1, 2, 0, 5, 6],
    initial: [0, 1, 5, 4, 6, 2, 3]
  },
  {
    title: ['두 번 어두워진 창', 'Twice dimmed'],
    clue: ['한 성분을 두 번 절반으로 줄이면 8에서 2가 돼요. 세 번째 창의 짧은 경로도 비교하세요.',
      'Halving a component twice takes it from 8 to 2. Compare the short path of window three.'],
    parents: [-1, 0, 1, 1, 0], target: [6, 3, 5, 4, 2, 9, 7],
    initial: [9, 5, 6, 7, 3, 4, 2]
  },
  {
    title: ['남아 있는 파랑', 'Blue still shining'],
    clue: ['필터는 사라진 빛을 되살릴 수 없어요. B가 남아야 하는 길에 노란 필터를 놓지 마세요.',
      'Filters cannot restore lost light. Keep yellow out of a path that still needs blue.'],
    parents: [-1, 0, 1, 1, -1, 4, 5], target: [3, 4, 9, 10, 6, 5, 2, 8],
    initial: [2, 9, 6, 8, 10, 3, 4, 5]
  },
  {
    title: ['빛 한 눈금', 'One unit of light'],
    clue: ['8에서 1까지 줄어든 성분은 세 장을 지나는 동안 매번 절반씩 줄었어요.',
      'A component reduced from 8 to 1 was halved by each of three filters.'],
    parents: [-1, 0, 1, 1, 0, 4, 4], target: [6, 3, 9, 2, 5, 10, 4, 0],
    initial: [4, 0, 3, 9, 6, 2, 5, 10]
  },
  {
    title: ['밤의 네 창', 'Four windows at night'],
    clue: ['검은 창은 세 성분을 모두 막아야 해요. 다른 세 창이 필요로 하는 빛을 남겨 두세요.',
      'A black window must block all three components. Preserve the light required by the other windows.'],
    parents: [-1, 0, 1, 1, 0, 4, 4], target: [2, 1, 0, 3, 6, 10, 4, 5],
    initial: [10, 5, 1, 4, 0, 3, 2, 6]
  }
];

export function transmit(input, filter) {
  return input.map((value, channel) => value * filter.pass[channel] / 2);
}

const white = [full, full, full];

export function trace(stage, state) {
  const output = [];
  for (const [i, parent] of stage.parents.entries()) {
    output.push(transmit(parent < 0 ? white : output[parent], glasses[state[i]]));
  }
  return output;
}

export function output(stage, state) {
  const beams = trace(stage, state);
  return stage.leaves.map(index => beams[index]);
}

export function setup(level) {
  const { parents, initial, title, clue, target } = blueprints[level];
  const leaves = parents.map((_, i) => i).filter(i => !parents.includes(i));
  const goal = output({ parents, leaves }, target);
  const minimum = parents.map(() => [0, 0, 0]);
  for (let i = 0; i < leaves.length; i++) {
    for (let node = leaves[i]; node >= 0; node = parents[node]) {
      minimum[node] = minimum[node].map((required, channel) => Math.max(required, goal[i][channel]));
    }
  }
  return { parents, leaves, title, clue, goal, initial, minimum };
}

export function valid(stage, state) {
  return validVector(state, stage.initial.length) &&
    new Set(state).size === state.length && stage.initial.every(id => state.includes(id));
}

export function won(stage, state) {
  return output(stage, state).every((rgb, i) => equals(rgb, stage.goal[i]));
}

export function pair(a, b) {
  return [Math.min(a, b), Math.max(a, b)].join('');
}

export function shift(stage, state, key) {
  if (typeof key !== 'string' || !/^[0-7]{2}$/.test(key)) return null;
  const [a, b] = [...key].map(Number);
  if (a >= b || b >= stage.initial.length) return null;
  const next = [...state];
  next[a] = state[b];
  next[b] = state[a];
  return next;
}

function swaps(state, assignment) {
  const remaining = [...state];
  const steps = [];
  for (let i = 0; i < assignment.length; i++) {
    if (remaining[i] === assignment[i]) continue;
    const j = remaining.indexOf(assignment[i]);
    steps.push(pair(i, j));
    [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
  }
  return steps;
}

// Explore physically possible assignments. A shared filter cannot
// transmit less than any downstream window still needs. For each
// successful arrangement, count pair swaps relative to the live tray.
export function solve(stage, state) {
  const placed = [], beams = [];
  let best = null;
  function search(i, used) {
    if (i === stage.parents.length) {
      const steps = swaps(state, placed);
      if (!best || steps.length < best.length) best = steps;
      return;
    }
    const source = stage.parents[i] < 0 ? white : beams[stage.parents[i]];
    const leaf = stage.leaves.indexOf(i);
    for (const id of state) {
      if (used & (1 << id)) continue;
      const light = transmit(source, glasses[id]);
      if (leaf >= 0 && !equals(light, stage.goal[leaf])) continue;
      if (light.some((value, c) => value < stage.minimum[i][c])) continue;
      placed[i] = id;
      beams[i] = light;
      search(i + 1, used | (1 << id));
    }
  }
  search(0, 0);
  return best;
}
