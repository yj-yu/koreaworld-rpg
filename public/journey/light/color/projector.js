import { equals, validVector } from './spectra.js';

export const width = 7;
export const radius = Math.floor(width / 2);
export const codes = ['.', 'R', 'G', 'Y', 'B', 'M', 'C', 'W'];
export const axes = ['turn', 'x', 'y'];

// Every open pixel on a plate carries one primary. Slide positions
// below are [clockwise quarter turns, horizontal steps, vertical steps].
// The artwork defines a target screen, not a sequence of UI moves.
const prints = [
  {
    title: ['첫 번째 꽃', 'First bloom'],
    clue: ['초록 슬라이드를 오른쪽으로 옮겨 꽃과 줄기를 이으세요.',
      'Move the green slide right to reunite the flower and stem.'],
    art: [
      '..RRR..',
      '.RRYRR.',
      '..RRR..',
      '...G...',
      '.G.G.G.',
      '..GGG..',
      '...G...'
    ],
    aligned: [0,0,0, 0,1,0, 0,0,0],
    initial: [0,0,0, 0,-1,0, 0,0,0],
    fixed: [0,1,2,3,5,6,7,8]
  },
  {
    title: ['물 위의 돛', 'Sail on water'],
    clue: ['흰 돛은 세 빛이 모두 겹친 자리예요. W가 나타나는 곳을 기준으로 잡으세요.',
      'White sails need all three beams. Use the W pixels as anchors.'],
    art: [
      '...Y...',
      '..WW...',
      '.WWW.W.',
      '...R...',
      'RRRRRRR',
      '.BBBBB.',
      'B.C.C.B'
    ],
    aligned: [0,1,0, 0,0,0, 0,0,-1],
    initial: [0,-1,0, 0,0,0, 0,0,2],
    fixed: [0,2,3,4,5,6,7]
  },
  {
    title: ['밤길의 등불', 'A lamp at night'],
    clue: ['색마다 방향이 달라요. 90도씩 돌려 손잡이와 불빛을 맞추세요.',
      'Each colour faces a different way. Rotate in quarter turns to match the handle and flame.'],
    art: [
      '..CCC..',
      '..C.C..',
      '.RRRRR.',
      '.RYWYR.',
      '.RYYYR.',
      '.RRRRR.',
      '..BBB..'
    ],
    aligned: [1,0,0, 3,0,0, 2,0,0],
    initial: [0,0,0, 1,0,0, 0,0,0],
    fixed: [1,2,4,5,7,8]
  },
  {
    title: ['비늘이 반짝일 때', 'Shimmering scales'],
    clue: ['꼬리와 눈을 먼저 맞춰 보세요. 슬라이드를 돌릴 때 중심 위치는 그대로예요.',
      'Align the tail and eye first. Turning a plate keeps its pivot in place.'],
    art: [
      '.......',
      '..CCC.B',
      '.GCCCB.',
      'GGWYYBB',
      '.GCCCB.',
      '..CCC.B',
      '.......'
    ],
    aligned: [2,1,0, 1,0,1, 3,-1,0],
    initial: [0,-1,0, 0,1,0, 1,0,1]
  },
  {
    title: ['한강의 다리', 'Bridge of light'],
    clue: ['화면을 벗어난 빛은 보이지 않아요. 한 색씩 따로 살펴서 다리와 물결을 맞추세요.',
      'Light outside the screen is cropped. Isolate one colour at a time to line up the bridge and waves.'],
    art: [
      '.Y...R.',
      '.Y...R.',
      'MYM.MRM',
      '.Y.M.R.',
      'WWWWWWW',
      '.C.B.C.',
      'B.B.B.B'
    ],
    aligned: [3,-1,1, 1,1,0, 2,0,-1],
    initial: [0,1,-1, 2,0,2, 1,-1,1]
  },
  {
    title: ['나비의 두 날개', 'Butterfly wings'],
    clue: ['빨강과 파랑의 위아래 조절이 연결됐어요. 양쪽 날개가 함께 움직이는 모습을 보세요.',
      'Red and blue share a vertical rail. Watch both wings move together.'],
    art: [
      'R.G.G.B',
      'MR.G.BC',
      'MRRWBBC',
      '.MYWYC.',
      'RMRWBCB',
      '.R.G.B.',
      '...G...'
    ],
    aligned: [1,1,-1, 3,0,2, 3,-1,-1],
    initial: [2,0,1, 0,-1,-1, 1,1,1],
    shared: [[2,8]]
  },
  {
    title: ['유리 지붕의 별', 'Star above the roof'],
    clue: ['가로축은 R과 G, 세로축은 G와 B가 함께 써요. 한 축씩 맞추면 이전 조정이 남아요.',
      'R and G share horizontal travel. G and B share vertical travel. Match one axis at a time.'],
    art: [
      '...W...',
      '..YWY..',
      '.R.M.B.',
      'R..M..B',
      'RRWWBBB',
      '.G.Y.G.',
      '.GGGGG.'
    ],
    aligned: [2,1,-2, 3,1,1, 1,-2,1],
    initial: [3,-2,0, 1,-2,-1, 2,1,-1],
    shared: [[1,4],[5,8]]
  },
  {
    title: ['혜성의 꼬리', 'A comet trail'],
    clue: ['세 슬라이드가 좌우로 함께 움직여요. R과 B는 회전축도 공유해요. 흰 중심을 먼저 찾으세요.',
      'All three slides move sideways together. R and B also turn together. Look for the white core first.'],
    art: [
      '....YY.',
      '..B.YWY',
      '...CWYY',
      '..C.B..',
      '.GM.C..',
      'MR.B...',
      'R.G....'
    ],
    aligned: [3,2,1, 2,2,-2, 3,2,0],
    initial: [1,-2,-1, 0,-2,2, 1,-2,-2],
    shared: [[1,4,7],[0,6]]
  }
];

export function rotate(x, y, turns) {
  const n = ((turns % 4) + 4) % 4;
  if (n === 1) return [-y, x];
  if (n === 2) return [-x, -y];
  if (n === 3) return [y, -x];
  return [x, y];
}

export function plate(goal, channel, [turn, dx, dy]) {
  const dots = [];
  for (let cell = 0; cell < goal.length; cell++) {
    if (!(goal[cell] & (1 << channel))) continue;
    const x = cell % width - radius, y = Math.floor(cell / width) - radius;
    dots.push(rotate(x - dx, y - dy, -turn));
  }
  return dots;
}

export function expose(dots, [turn, dx, dy]) {
  const lit = [];
  for (const [u, v] of dots) {
    const [x, y] = rotate(u, v, turn);
    const col = x + dx + radius, row = y + dy + radius;
    if (col >= 0 && col < width && row >= 0 && row < width) lit.push(row * width + col);
  }
  return lit;
}

export function pose(state, c) {
  return state.slice(c * 3, c * 3 + 3);
}

export function output(stage, state) {
  const screen = Array(width * width).fill(0);
  for (let c = 0; c < 3; c++) {
    for (const cell of expose(stage.plates[c], pose(state, c))) screen[cell] |= 1 << c;
  }
  return screen;
}

export function setup(level) {
  const { title, clue, art, initial, aligned, shared = [], fixed = [] } = prints[level];
  const goal = [...art.join('')].map(value => codes.indexOf(value));
  const plates = [0, 1, 2].map(c => plate(goal, c, pose(aligned, c)));
  const links = initial.map((_, i) => shared.find(group => group.includes(i)) || [i]);
  return { title, clue, goal, initial, plates, fixed, links };
}

export function valid(stage, state) {
  return validVector(state, 9) && state.every((value, i) => {
    if (stage.fixed.includes(i) && value !== stage.initial[i]) return false;
    if (i % 3 === 0 ? value < 0 || value > 3 : Math.abs(value) > 2) return false;
    return stage.links[i].every(other => state[other] === value);
  });
}

export function won(stage, state) {
  return equals(output(stage, state), stage.goal);
}

export function shift(stage, state, key) {
  if (typeof key !== 'string' || !/^[0-8][+-]$/.test(key)) return null;
  const i = Number(key[0]);
  if (stage.fixed.includes(i)) return null;
  const copy = state.slice();
  const value = state[i] + (key[1] === '+' ? 1 : -1);
  for (const other of stage.links[i]) copy[other] = i % 3 ? value : (value + 4) % 4;
  return valid(stage, copy) ? copy : null;
}

function equivalentPoses(stage, c) {
  const possible = [];
  for (let turn = 0; turn < 4; turn++) {
    for (let x = -2; x <= 2; x++) {
      for (let y = -2; y <= 2; y++) {
        const config = [turn, x, y];
        const lit = expose(stage.plates[c], config);
        // Every cutout has a corresponding pixel in the complete
        // image. A cropped pose cannot light all the target cells.
        if (lit.length !== stage.plates[c].length) continue;
        if (lit.every(cell => stage.goal[cell] & (1 << c))) possible.push(config);
      }
    }
  }
  return possible;
}

function route(stage, state, target) {
  const path = [];
  for (let i = 0; i < target.length; i++) {
    if (stage.links[i][0] !== i) continue;
    let delta = target[i] - state[i];
    if (i % 3 === 0 && Math.abs(delta) > 2) delta -= Math.sign(delta) * 4;
    for (let n = 0; n < Math.abs(delta); n++) path.push(i + (delta > 0 ? '+' : '-'));
  }
  return path;
}

// Enumerate matching poses for each colour separately. Only combine
// them after considering fixed knobs and mechanically linked rails.
export function solve(stage, state) {
  const [red, green, blue] = stage.plates.map((_, i) => equivalentPoses(stage, i));
  let best = null;
  for (const r of red) for (const g of green) for (const b of blue) {
    const target = [...r, ...g, ...b];
    if (!valid(stage, target)) continue;
    const path = route(stage, state, target);
    if (!best || path.length < best.length) best = path;
  }
  return best;
}
