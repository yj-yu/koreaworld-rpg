// Short, fictional handcart courses. Distances and stress are game units.
// Every move advances to the next checkpoint; no wall-clock deadline.
export const courses = [
  {
    name: ['수양버들 둑길', 'Willow levee'],
    text: ['흙길을 지나 작은 다리를 건넙니다. 내리막 전에 속도를 줄이세요.',
      'Follow the dirt track across a small bridge. Slow down before the descent.'],
    sky: ['#47869a', '#eddda3'], hill: '#426c63', bank: '#36564f',
    slopes: [0, 0, 1, 1, 0, -1, -1, 0, 1, -1],
    bumps: [0, 0, 1, 0, 0, 1, 2, 0, 0, 1],
    pads: 2, energy: 6, limit: 5,
    message: ['다리 건너 정자에 새 찻잔을 놓았습니다.', 'A fresh cup waits in the far pavilion.'],
  },
  {
    name: ['벽돌 고갯길', 'Brick pass'],
    text: ['비가 그친 고개에는 패인 곳이 많습니다. 완충재를 어디에 쓸지 정하세요.',
      'Puddles fill the ruts on the hill. Decide where to spend your padding.'],
    sky: ['#454e7f', '#e88d71'], hill: '#63556b', bank: '#463e57',
    slopes: [1, 1, -1, 0, 1, 1, 0, -1, -1, -1, 0, 1],
    bumps: [1, 0, 1, 2, 0, 1, 2, 0, 2, 1, 2, 0],
    pads: 3, energy: 7, limit: 4,
    message: ['식당 불이 켜질 때 마지막 사발을 내렸습니다.', 'The last bowl arrives as the dining room lights come on.'],
  },
  {
    name: ['별빛 장터', 'Starlit fair'],
    text: ['야시장 문턱이 가까워질수록 자갈이 커집니다. 횡풍과 노면을 함께 살피세요.',
      'The stones get larger near the fair. Watch the crosswind as well as the paving.'],
    sky: ['#101e41', '#536585'], hill: '#283c59', bank: '#162c46',
    slopes: [0, -1, -1, 1, 1, 1, 0, -1, 1, 0, -1, -1, 0, 1],
    bumps: [0, 1, 0, 2, 0, 1, 2, 1, 1, 2, 1, 2, 2, 1],
    pads: 3, energy: 8, limit: 3,
    message: ['별무늬 등이 켜지고 장터에 그릇이 늘어섭니다.', 'Star lanterns shine over a stall full of pottery.'],
  },
];

export const drives = [
  { name: ['제동', 'Brake'], impulse: -1 },
  { name: ['굴리기', 'Roll'], impulse: 0 },
  { name: ['밀기', 'Push'], impulse: 1 },
  { name: ['받쳐 굴리기', 'Cushion'], impulse: 0, pad: true },
];

export function course(order, index) {
  const setting = courses[index];
  if (!setting) return null;
  let n = order.seed + 31 * index;
  const high = Number(order.form.height >= 140);
  const narrow = Number(order.form.shape[0] <= 4);
  const fragility = high + narrow;
  const stops = setting.slopes.map((grade, i) => {
    n = n * 16807 % 2147483647;
    const wind = i > 0 && i % 3 !== 0 ? n % 3 - 1 : 0;
    return { grade, wind, bump: setting.bumps[i] };
  });
  return { setting, stops, index, fragility, order };
}

export function start(road) {
  return { at: 0, speed: 1, stress: 0, energy: road.setting.energy, pads: road.setting.pads, ticks: 0 };
}

const clamp = (x, low, high) => Math.max(low, Math.min(high, x));

export function advance(road, state, move) {
  const step = road.stops[state.at];
  const drive = drives[move];
  if (!Number.isInteger(move) || !drive || !step || state.stress > road.setting.limit) return null;
  const effort = drive.impulse > 0 ? 1 + Math.max(0, step.grade) : 0;
  if (effort > state.energy || drive.pad && !state.pads) return null;
  const free = state.speed - step.grade;
  const speed = clamp(free + drive.impulse, 1, 3);
  const impact = Math.max(0, speed - 1) * (step.bump + Math.abs(step.wind)) +
    Math.max(0, Math.abs(speed - state.speed) - 1) * road.fragility;
  const roughness = impact + Number(speed === 3 && road.fragility === 2);
  const relief = drive.pad ? 6 : speed === 1 ? 2 : 0;
  const stress = Math.max(0, state.stress + roughness - relief);
  return {
    at: state.at + 1, speed, stress,
    energy: state.energy - effort,
    pads: state.pads - Number(!!drive.pad),
    ticks: state.ticks + 6 / speed,
  };
}

export function status(road, state) {
  return state.stress > road.setting.limit ? 'broken' :
    state.at === road.stops.length ? 'delivered' : 'travel';
}

export function travel(road, moves) {
  if (!Array.isArray(moves) || moves.length > road.stops.length) return null;
  let state = start(road);
  const frames = [state];
  for (const move of moves) {
    state = advance(road, state, move);
    if (!state) return null;
    frames.push(state);
  }
  return { state, frames, status: status(road, state) };
}

function better(a, b) {
  if (a.ticks !== b.ticks) return a.ticks < b.ticks;
  if (a.stress !== b.stress) return a.stress < b.stress;
  if (a.pads !== b.pads) return a.pads > b.pads;
  return a.energy > b.energy;
}

// Elapsed time is additive and cannot change future costs. Cache only
// the remaining time and resource outcome for each physical state.
export function navigator(road) {
  const cache = new Map();
  function solve(state) {
    const mode = status(road, state);
    if (mode === 'broken') return null;
    if (mode === 'delivered') return { moves: [], ticks: 0, stress: state.stress, pads: state.pads, energy: state.energy };
    const id = [state.at, state.speed, state.stress, state.energy, state.pads].join('/');
    if (cache.has(id)) return cache.get(id);
    let best = null;
    for (let move = 0; move < drives.length; move++) {
      const next = advance(road, state, move);
      if (!next) continue;
      const tail = solve(next);
      if (!tail) continue;
      const candidate = { ...tail, ticks: tail.ticks + next.ticks - state.ticks, moves: [move, ...tail.moves] };
      if (!best || better(candidate, best)) best = candidate;
    }
    cache.set(id, best);
    return best;
  }
  return { solve, best: solve(start(road)) };
}
