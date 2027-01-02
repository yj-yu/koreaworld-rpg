import { dial } from './mechanism.js';

export const wall = 12;
export const sensors = Array.from({ length: 17 }, (_, i) => i - 8);
export const colorNames = [
  ['본그림자', 'Full shadow'],
  ['빨강만', 'Red only'],
  ['청록만', 'Cyan only'],
  ['두 빛', 'Both lights']
];
export const paint = ['#182034', '#ff7f81', '#70e5f4', '#fff3ce'];

// Integer coordinates, with half-widths specified in quarter units. The
// sources are idealized points. Detectors sample the center of each tile.
// A grazing ray tangent to a shutter edge is counted as blocked.
export function passes(lamp, detector, shutter) {
  const { depth, x, width } = shutter;
  const crossing = lamp * (wall - depth) + detector * depth;
  return Math.abs(crossing - x * wall) * 4 > width * wall;
}

export function shadow(lamp, { depth, x, width }) {
  if (!Number.isFinite(lamp) || !Number.isFinite(depth) || depth <= 0 || depth >= wall ||
      !Number.isFinite(x) || !Number.isFinite(width) || width <= 0) throw new RangeError('Invalid shutter');
  const scale = wall / depth;
  const center = lamp + (x - lamp) * scale;
  return [center - width * scale / 4, center + width * scale / 4];
}

export function beam(lamp, detector, shutters) {
  let first = null;
  for (const shutter of shutters) {
    if (passes(lamp, detector, shutter)) continue;
    if (!first || shutter.depth < first.depth) first = shutter;
  }
  const depth = first?.depth ?? wall;
  return { depth, x: lamp + (detector - lamp) * depth / wall, stopped: first };
}

export function sample(lamps, shutters) {
  return sensors.map(detector => {
    const red = shutters.every(shutter => passes(lamps[0], detector, shutter));
    const cyan = shutters.every(shutter => passes(lamps[1], detector, shutter));
    return Number(red) | (Number(cyan) << 1);
  });
}

function card(title, lesson, lamps, shutters, controls, target) {
  return { title, lesson, lamps, shutters, controls, target };
}

const stop = (depth, x, width) => ({ depth, x, width });
const rails = {
  red: { name: ['빨강 등', 'Red lamp'], min: -6, max: -1 },
  cyan: { name: ['청록 등', 'Cyan lamp'], min: 1, max: 6 },
  first: { name: ['가림판 A', 'Shutter A'], min: -4, max: 4 },
  second: { name: ['가림판 B', 'Shutter B'], min: -4, max: 4 },
  depth: { name: ['A의 거리', 'Depth of A'], min: 3, max: 7 }
};

export const bands = [
  card(['하나만 가리면', 'One light hidden'],
    ['빨강 등을 움직여 보세요. 빨강만 막히는 칸에는 청록빛이 남아요.',
      'Move the red lamp. Wherever only red is blocked, cyan remains.'],
    [-6, 3], [stop(6, 0, 5)], ['red'], [-2]),
  card(['두 색 사이', 'Between colors'],
    ['두 등을 가까이 모아 보세요. 가운데 어두운 칸에는 어느 빛도 닿지 않아요.',
      'Bring the lamps closer. Neither light reaches the dark cells in the middle.'],
    [-5, 6], [stop(6, 0, 7)], ['red', 'cyan'], [-2, 1]),
  card(['한 칸씩 옮기기', 'Sliding a shadow'],
    ['가림판을 옮기면 두 그림자가 같은 쪽으로 움직여요. 목표의 양끝을 살펴보세요.',
      'A moving shutter shifts both shadows in the same direction. Watch both ends of the target.'],
    [-2, 4], [stop(6, 2, 4)], ['red', 'first'], [-6, -1]),
  card(['넓어지는 어둠', 'Widening darkness'],
    ['가림판을 등 쪽으로 당기면 그림자가 넓어져요. 두 등이 만드는 그림자의 간격도 바뀌어요.',
      'Bringing the shutter toward the lamps widens its shadows and changes the gap between them.'],
    [-2, 5], [stop(7, -1, 4)], ['cyan', 'first', 'depth'], [2, 0, 4]),
  card(['두 장의 가림판', 'Two shutters'],
    ['처음 막히는 지점에서 광선이 끝나요. 한 장만 움직여도 가려진 빛이 그대로일 수 있어요.',
      'A ray ends at the first obstacle. Moving only one shutter may leave a light blocked.'],
    [-2, 2], [stop(5, -2, 3), stop(9, 1, 5)], ['cyan', 'first', 'second'], [5, 1, -3]),
  card(['강 위의 등불', 'Lights over the river'],
    ['가까운 판은 큰 그림자를, 먼 판은 작은 그림자를 만들어요. 두 판으로 색 띠를 나눠 보세요.',
      'The nearer shutter casts the larger shadow. Split the color bands between both shutters.'],
    [-1, 5], [stop(5, 2, 4), stop(9, -2, 4)], ['red', 'cyan', 'first', 'second'], [-5, 2, -1, 3]),
  card(['서로를 가리는 빛', 'Overlapping shadows'],
    ['목표에서 본그림자와 반그림자가 만나는 칸을 골라 두 광선이 어디서 막히는지 따라가세요.',
      'Inspect the border between full and partial shadow. Follow both rays to the surfaces blocking them.'],
    [-6, 1], [stop(7, -2, 5), stop(9, 0, 6)], ['red', 'cyan', 'first', 'depth', 'second'], [-2, 4, 1, 4, -2]),
  card(['세 겹의 밤', 'Three layers of night'],
    ['마지막 작은 판은 고정이에요. 두 색이 모두 남는 칸부터 길을 열어 보세요.',
      'The little third shutter is fixed. Begin by clearing paths to the cells that need both colors.'],
    [-1, 6], [stop(3, 2, 3), stop(8, -3, 5), stop(10, 0, 2)],
    ['red', 'cyan', 'first', 'depth', 'second'], [-4, 2, -1, 6, 3])
];

function value(band, type) {
  switch (type) {
    case 'red': return band.lamps[0];
    case 'cyan': return band.lamps[1];
    case 'first': return band.shutters[0].x;
    case 'second': return band.shutters[1].x;
    case 'depth': return band.shutters[0].depth;
    default: throw new Error('Unknown rail');
  }
}

function equipment(band, state) {
  const lamps = band.lamps.slice();
  const shutters = band.shutters.map(item => ({ ...item }));
  band.controls.forEach((type, i) => {
    const pos = rails[type].min + state[i];
    if (type === 'red') lamps[0] = pos;
    if (type === 'cyan') lamps[1] = pos;
    if (type === 'first') shutters[0].x = pos;
    if (type === 'second') shutters[1].x = pos;
    if (type === 'depth') shutters[0].depth = pos;
  });
  return { lamps, shutters };
}

// For fixed shutters, each light supplies one independent bit plane.
// Solve these smaller 1D patterns separately, then join both sets of
// valid lamp positions. This avoids a full Cartesian product of rails.
function resolve(band, controls, target) {
  const aligned = [];
  const settings = controls.map(control => control.start);
  const lampIndex = [band.controls.indexOf('red'), band.controls.indexOf('cyan')];
  function solveShutters(i) {
    if (i < controls.length) {
      if (lampIndex.includes(i)) {
        solveShutters(i + 1);
        return;
      }
      for (let n = 0; n < controls[i].length; n++) {
        settings[i] = n;
        solveShutters(i + 1);
      }
      return;
    }
    const { shutters } = equipment(band, settings);
    const candidates = lampIndex.map((id, light) => {
      const positions = id < 0 ? [band.lamps[light]] :
        Array.from({ length: controls[id].length }, (_, j) => j + controls[id].min);
      return positions.filter(lamp => sensors.every((detector, k) =>
        Boolean(target[k] & (1 << light)) === shutters.every(shutter => passes(lamp, detector, shutter))));
    });
    for (const red of candidates[0]) {
      if (lampIndex[0] >= 0) settings[lampIndex[0]] = red - rails.red.min;
      for (const cyan of candidates[1]) {
        if (lampIndex[1] >= 0) settings[lampIndex[1]] = cyan - rails.cyan.min;
        aligned.push(settings.slice());
      }
    }
  }
  solveShutters(0);
  return aligned;
}

export function penumbra(level) {
  const band = bands[level];
  const controls = band.controls.map(type => {
    const { name, min, max } = rails[type];
    return { ...dial(name, max - min + 1, value(band, type) - min, type), min };
  });
  const goal = equipment(band, band.target.map((k, i) => k - controls[i].min));
  const target = sample(goal.lamps, goal.shutters);
  function read(state) {
    const { lamps, shutters } = equipment(band, state);
    const light = sample(lamps, shutters);
    const count = target.filter((mask, i) => light[i] === mask).length;
    return { lamps, shutters, light, count, total: target.length, solved: count === target.length };
  }
  return {
    title: band.title, lesson: band.lesson, controls, read, target,
    solutions: resolve(band, controls, target)
  };
}
