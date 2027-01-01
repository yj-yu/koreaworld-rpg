import { orient } from './cube.js';

// @ starts the die and ! is the letter slot. A to F correspond to the
// six face marks. The last book follows the ink sequence A through F.
const families = [
  {
    title: ['첫 빵의 소인', 'First loaf postmark'],
    caption: ['따뜻한 봉투 안에 빵 냄새도 넣어 보냈어요.',
      'The warm envelope carries the scent of fresh bread.'],
    sheets: [
      ['','....!', '.....', '.....', 'AB...', '@....'],
      ['E','..C.!', '.#.#.', 'B..D.', '..#..', '@A...'],
      ['NE','E..#!', '.#D.F', 'B#.#.', '.C...', '@.#.A']
    ]
  },
  {
    title: ['한 장 남은 필름', 'One frame left'],
    caption: ['흔들린 사진 뒤에 이사 첫날의 날짜를 적었어요.',
      'The date of the move is on the back of a blurry print.'],
    sheets: [
      ['E','!..A.', '..#..', '.....', '..D..', '....@'],
      ['WS','!#..E', '...#.', '.B.D.', '.#...', '..F#@'],
      ['SEN','!.E..', '.##.C', 'F..#.', '..A.B', 'D#..@']
    ]
  },
  {
    title: ['씨앗 한 봉투', 'An envelope of seeds'],
    caption: ['봉투를 열면 베란다에 처음 피었던 꽃을 떠올려 주세요.',
      'When you open this, remember the first balcony bloom.'],
    sheets: [
      ['S','@....', '.E...', '...F.', '.#...', '....!'],
      ['NW','@..#D', '.#F..', '...#.', 'A#...', '..E.!'],
      ['WWS','@..#.', '.#B.A', 'D..#C', '.#...', 'F..E!']
    ]
  },
  {
    title: ['찻잔 둘레의 무늬', 'Around the teacup'],
    caption: ['작은 찻잔을 한 바퀴 돌리면 꽃잎이 여섯 장 보여요.',
      'Turn the cup once to see all six petals.'],
    sheets: [
      ['W','....@', '..#..', '..C..', '.D...', '!....'],
      ['NN','A...@', '.##..', '..E#.', '.B..C', '!..#.'],
      ['NEN','B.#.@', '.C..#', '#..A.', 'E#..D', '!.F..']
    ]
  },
  {
    title: ['종이비행기 두 대', 'Two paper planes'],
    caption: ['먼저 도착한 편지에 답장을 써서 동생에게 보냈어요.',
      'The first letter to arrive got a reply for the younger sibling.'],
    sheets: [
      ['NN','.....', '.C.#.', '@...!', '.#.F.', '.....'],
      ['NES','.D.#.', '.#..A', '@...!', 'B..#.', '.#.F.'],
      ['WNE','C..E.', '.##.B', '@.A.!', '.#.##', '.F.D.']
    ]
  },
  {
    title: ['봉투에 놓은 자수', 'An embroidered envelope'],
    caption: ['실 한 올로 편지 가장자리에 새집 창문을 수놓았어요.',
      'A single thread traces the new window on the envelope.'],
    sheets: [
      ['NW','..!..', '..A..', '.#.#.', '...E.', '..@..'],
      ['SEE','.A!..', '.#.#B', '..D..', 'F..#.', '.#@..'],
      ['NWW','D.!#B', '.#...', 'E..#C', '..#..', 'F.@.A']
    ]
  },
  {
    title: ['책갈피 사이로', 'Between the pages'],
    caption: ['책장을 넘기다가 누군가 남긴 짧은 안부를 발견했어요.',
      'A note from a neighbour turned up between the pages.'],
    sheets: [
      ['SE','..@..', '.B...', '..#..', '...F.', '..!..'],
      ['NWN','B.@..', '.#.#.', '..D.E', '#..#.', 'A.!.#'],
      ['ESS','B#@.D', '...#.', '.E..C', '.##..', 'A.!F.']
    ]
  },
  {
    title: ['세 세대의 손글씨', 'Three generations in ink'],
    caption: ['한 봉투 안에 서로 다른 세 사람의 안부가 담겼어요.',
      'Three distinct hands have sent greetings in one envelope.'],
    sheets: [
      ['WE','.....', '.A.#.', '!...@', '.#.C.', '.....'],
      ['SWS','C...B', '.#...', '!..#@', '.#...', 'D...E'],
      ['ENE','D.B..', '.##.C', '!.#.@', 'E.#..', '..F.A']
    ]
  }
];

export const side = 5;
export const cells = side * side;

function adjacent(cell, direction) {
  const x = cell % side + [0, 1, 0, -1][direction];
  const y = Math.floor(cell / side) + [-1, 0, 1, 0][direction];
  return x >= 0 && y >= 0 && x < side && y < side ? y * side + x : -1;
}

export function board(level, mode) {
  const family = families[level];
  if (!Number.isInteger(level) || !family || !Number.isInteger(mode) || !family.sheets[mode]) {
    throw new RangeError('Unknown stamp sheet');
  }
  const [rotation, ...rows] = family.sheets[mode];
  const grid = rows.join('');
  const targets = [];
  for (const letter of 'ABCDEF') {
    if (grid.includes(letter)) targets.push({ cell: grid.indexOf(letter), mark: letter.charCodeAt(0) - 65 });
  }
  const at = Array.from(grid, (_, i) => targets.findIndex(target => target.cell === i));
  const neighbors = Array.from(grid, (_, i) => Array.from({ length: 4 }, (_, d) => {
    const next = adjacent(i, d);
    return grid[next] === '#' ? -1 : next;
  }));
  return {
    level, mode, grid, targets, at, neighbors,
    title: family.title, caption: family.caption,
    start: grid.indexOf('@'), end: grid.indexOf('!'), pose: orient(rotation),
    ordered: mode === 2, all: (1 << targets.length) - 1
  };
}
