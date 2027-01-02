// Rows run north to south. Empty sockets are o. An x starts as / and
// a y as the opposite slope. Later boards use s/t for half mirrors,
// c/d for cyan reflectors and a/b for amber reflectors. The second
// source uses U, D, L or R. Receiver targets follow reading order.
const post = [
  {
    name: ['첫 소인', 'First postmark'],
    clue: ['아래쪽 달빛을 위로 꺾은 뒤 다시 오른쪽으로 보내세요.',
      'Turn the low beam upward, then send it to the right.'],
    limit: 2,
    rows: [
      '.........',
      '..o..o..*',
      '...#.....',
      '.#...2.#.',
      '.........',
      '>.1..o...',
      '.........'
    ]
  },
  {
    name: ['돌아온 편지', 'Return mail'],
    clue: ['오른쪽에서 온 빛은 빗금 거울을 만나면 아래로 가요.',
      'Light coming from the right turns down at a / mirror.'],
    limit: 2,
    rows: [
      '.........',
      '.o..y..1<',
      '......#..',
      '.o..2....',
      '..#...#..',
      '*.3.o..o.',
      '.........'
    ]
  },
  {
    name: ['아치 너머', 'Across the arch'],
    clue: ['위쪽 통로의 가운데 자리는 비워 둘 수도 있어요.',
      'The middle socket in the top passage can stay empty.'],
    limit: 3,
    rows: [
      '.........',
      '.o.2x..o.',
      '...#.#...',
      '.1..o..3.',
      '..#......',
      '...*.4.o.',
      '.^.......'
    ]
  },
  {
    name: ['갈라진 별자리', 'Crossing constellations'],
    clue: ['두 빛줄기는 빈칸에서 만나도 서로의 방향을 바꾸지 않아요.',
      'Beams that cross in empty space keep their directions.'],
    limit: 4,
    rows: [
      '.........',
      'o.o.2.o.x',
      '....#....',
      '>...1.y..',
      '..3....#.',
      '..o.o4o.*',
      '.........'
    ]
  },
  {
    name: ['계단식 우체통', 'Stepped mailbox'],
    clue: ['도장이 있는 작은 통로에서 빛을 오른쪽 끝으로 보내세요.',
      'Use the narrow stamped passage to reach the far right.'],
    limit: 5,
    rows: [
      '.........',
      'o.o.2.o.o',
      '...#..3..',
      '..1...o4o',
      '.....#...',
      '>.y.o.o.5',
      '........*'
    ]
  },
  {
    name: ['겹봉투', 'Inside the envelope'],
    clue: ['세 번째 도장을 찍고 왼쪽에서 안으로 한 번 더 감아 보세요.',
      'After stamp three, wind back inward from the left.'],
    limit: 5,
    rows: [
      '.........',
      '>o.o1x.o.',
      '....#....',
      '.o.4.o.2.',
      '...#.5...',
      '.o.3...y.',
      '.....*...'
    ]
  },
  {
    name: ['북쪽 발송구', 'Northbound'],
    clue: ['먼저 맨 아래까지 내려가세요. 되돌아오는 길에는 두 칸을 가로질러요.',
      'Start all the way down. Cross two earlier paths on the way back.'],
    limit: 6,
    rows: [
      '...v.*...',
      '.....6...',
      '.o.x4..o.',
      '...1..#3.',
      '.o5o.y...',
      '....#....',
      '.o.o.o2o.'
    ]
  },
  {
    name: ['달의 우표첩', 'Lunar stamp album'],
    clue: ['가장자리에서 시작해 안쪽 고리를 만든 다음 왼쪽 끝으로 나가세요.',
      'Start on the rim, turn an inner loop, then leave on the left.'],
    limit: 7,
    rows: [
      'o.o.o3..o',
      '.....#...',
      'o..6..o..',
      '..4.#.5.2',
      '..o.y.o..',
      '*....#...',
      '>...1.o.x'
    ]
  }
];

const duet = [
  {
    name: ['빛을 둘로', 'Two equal parts'],
    clue: ['이중선은 빛의 절반을 통과시키고 나머지 절반을 반사해요.',
      'A double line transmits half the beam and reflects the other half.'],
    targets: [[0,8], [4,0], [4,0]],
    rows: [
      '......*..',
      '>..s....*',
      '.....#...',
      '.#.......',
      'R.....y..',
      '....#....',
      '...*.....'
    ]
  },
  {
    name: ['첫 화음', 'First chord'],
    clue: ['아래 수신기에는 두 색이 모두 필요해요. 주황빛은 오른쪽에서 와요.',
      'The lower receiver needs both colours. Amber comes from the right.'],
    targets: [[4,0], [0,4], [4,4]],
    rows: [
      '.........',
      '>...s...*',
      '..#......',
      '*.....t.L',
      '...#.....',
      '....*.y..',
      '.........'
    ]
  },
  {
    name: ['반의반', 'Quarter notes'],
    clue: ['반으로 나눈 빛을 한 번 더 나누면 처음 밝기의 네 분의 일이 돼요.',
      'Split a half beam again to get a quarter of the original power.'],
    targets: [[0,4],[2,0],[0,4],[4,0],[2,0]],
    rows: [
      '....*....',
      '>.s...s.*',
      '.......#.',
      'R...s...*',
      '.#.......',
      '....#....',
      '..*...*..'
    ]
  },
  {
    name: ['한 줄의 두 색', 'Two colours in one line'],
    clue: ['청록 거울은 청록빛만 반사해요. 주황빛은 거울을 그대로 지나가요.',
      'A cyan mirror reflects only cyan. Amber goes straight through.'],
    targets: [[4,4],[4,4]],
    rows: [
      '....D..*.',
      '..#......',
      '......#..',
      '>...c....',
      '.#.......',
      '....s..y.',
      '....*....'
    ]
  },
  {
    name: ['주황빛 합류', 'Amber joins in'],
    clue: ['주황 거울에서 위로 가는 청록빛에 주황빛을 합쳐 보세요.',
      'Use the amber mirror to join the upward cyan beam.'],
    targets: [[4,2],[4,2],[0,4]],
    rows: [
      '..*......',
      '*.t...y.*',
      '....#....',
      '.......#.',
      '.#.......',
      '..a...s.L',
      '..^......'
    ]
  },
  {
    name: ['서로 다른 세기', 'Unequal powers'],
    clue: ['한쪽에서 2, 다른 쪽에서 8이 들어오는 이중선을 찾으세요.',
      'Find the splitter receiving 2 units on one side and 8 on the other.'],
    targets: [[2,0],[1,4],[4,0],[1,4]],
    rows: [
      '.........',
      '>.s...s.*',
      '...#.....',
      '.......#.',
      '....*.t.L',
      '*.y......',
      '......*..'
    ]
  },
  {
    name: ['사중주', 'Quartet'],
    clue: ['네 수신기가 모두 같은 비율을 원해요. 두 갈래의 세기를 먼저 맞추세요.',
      'All four receivers need the same mix. Balance the two branches first.'],
    targets: [[2,2],[2,2],[2,2],[2,2]],
    rows: [
      '..*......',
      '*.t...t.<',
      '....#....',
      '...#.#...',
      '....#....',
      'R.t...s.*',
      '......*..'
    ]
  },
  {
    name: ['밤하늘의 대칭', 'Symmetry at night'],
    clue: ['바깥쪽 빛을 서로 마주 보는 두 이중선으로 보내세요. 가운데 네모는 빛을 막아요.',
      'Route the outer beams into the two facing splitters. The central block absorbs light.'],
    targets: [[2,2],[2,2],[2,2],[2,2]],
    rows: [
      '>.s.....y',
      '....#.*..',
      '....*.s.y',
      '...###...',
      'y.t.*....',
      '..*.#....',
      'x.....s.L'
    ]
  }
];

const equipment = {
  o: ['socket', 0], x: ['mirror', 1], y: ['mirror', 2],
  s: ['split', 1], t: ['split', 2], c: ['cyan', 1], d: ['cyan', 2],
  a: ['amber', 1], b: ['amber', 2]
};
const directions = '>v<^RDLU';
export const width = 9;
export const height = 7;
export const address = (x, y) => y * width + x;
export const coordinate = id => ({ x: id % width, y: Math.floor(id / width) });

export function opticalBoard(mode, level) {
  if (![0,1].includes(mode) || !Number.isInteger(level) || level < 0 || level > 7) {
    throw new RangeError('Invalid mirror board');
  }
  const source = (mode ? duet : post)[level];
  return compile(mode, level, source);
}

export function compile(mode, level, source) {
  const controls = [], emitters = [], goals = [], stamps = [];
  const cells = [...source.rows.join('')].map((token, id) => {
    const direction = directions.indexOf(token);
    if (direction !== -1) {
      emitters.push({ id, dir: direction % 4, color: direction < 4 ? 0 : 1 });
      return { kind: 'source' };
    }
    if (token === '*') {
      const index = goals.length;
      goals.push({ id, required: source.targets?.[index] || [8, 0] });
      return { kind: 'goal', index };
    }
    if (/^[1-9]$/.test(token)) {
      stamps[Number(token) - 1] = id;
      return { kind: 'stamp', number: Number(token) };
    }
    if (equipment[token]) {
      const index = controls.length;
      const [type, start] = equipment[token];
      controls.push({ id, type: mode ? type : 'socket', start, label: String.fromCharCode(65 + index) });
      return { kind: 'control', index };
    }
    return { kind: token === '#' ? 'wall' : 'empty' };
  });
  return {
    mode, level, name: source.name, clue: source.clue, limit: source.limit,
    controls, emitters, goals, stamps, cells, start: controls.map(c => c.start)
  };
}
