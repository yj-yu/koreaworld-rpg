// Fictional yards at the ends of the three cart roads. A signal controls
// entry, never departure. Waiting is safe even while straddling a crossing.
export const size = 8;
export const streets = [
  {
    title: ['버드나무 찻집', 'Willow tea house'],
    story: ['정자에서 찻집까지는 손수레만 들어갑니다. 찻물을 내기 전에 잔을 나눠 주세요.',
      'Only handcarts fit between the pavilion and the tea house. Set out the cups before the first pour.'],
    ending: ['버들잎이 물에 닿자 정자에서 찻집까지 잔을 돌리는 손이 이어졌습니다.',
      'Willow leaves touch the stream. Hands pass the cups from the pavilion to the tea room.'],
    map: [
      '..##....',
      '.a....b.',
      '...##...',
      '.#....#.',
      '.#......',
      '....##..',
      '.S....c.',
      '...#....',
    ],
    count: 2,
  },
  {
    title: ['벽돌집 뒷문', 'The brick back doors'],
    story: ['저녁상이 차려집니다. 두 골목의 통행 신호를 살피며 식당마다 사발을 내려 주세요.',
      'Dinner is almost ready. Watch the two signals and leave bowls at each kitchen door.'],
    ending: ['마지막 그릇에 국물이 담겼습니다. 벽돌 담 너머에서 저녁 종이 울립니다.',
      'Soup fills the last bowl. A dinner bell rings beyond the brick wall.'],
    map: [
      '...#....',
      '.a.0..b.',
      '...#....',
      '##.#.##.',
      '...#....',
      '...1....',
      '.S.#..c.',
      '...#....',
    ],
    count: 3,
  },
  {
    title: ['별등이 켜진 골목', 'Star lantern lane'],
    story: ['장터가 닫히기 전 네 집을 잇습니다. 가운데 길의 신호가 바뀔 때 돌아갈 길도 살펴보세요.',
      'Visit four stalls before closing. Plan the return through the changing signals in the middle.'],
    ending: ['네 집 처마에 같은 빛이 번졌습니다. 빈 수레에는 주인들이 놓고 간 별등이 매달려 있습니다.',
      'Four eaves glow together. A star lantern from the stallholders hangs on the empty cart.'],
    map: [
      '...##...',
      '.a.0..b.',
      '...##...',
      '#2.##.1#',
      '#..##..#',
      '...3....',
      '.d....c.',
      '...S....',
    ],
    count: 4,
  },
];

export const commands = [
  ['앞으로 한 칸', 'Forward one square'],
  ['뒤로 한 칸', 'Back one square'],
  ['손잡이 왼쪽', 'Swing handle left'],
  ['손잡이 오른쪽', 'Swing handle right'],
  ['신호 기다리기', 'Wait for the signal'],
];

export const xy = cell => [cell % size, Math.floor(cell / size)];
export const address = cell => 'ABCDEFGH'[cell % size] + (1 + Math.floor(cell / size));
const vectors = [[0,-1],[1,0],[0,1],[-1,0]];
export function neighbour(cell, dir) {
  const [x, y] = xy(cell), [dx, dy] = vectors[dir];
  const u = x + dx, v = y + dy;
  return u < 0 || v < 0 || u >= size || v >= size ? -1 : u + v * size;
}

function transform(cell, variant) {
  let [x, y] = xy(cell);
  if (variant & 4) x = size - 1 - x;
  for (let i = 0; i < variant % 4; i++) [x, y] = [size - 1 - y, x];
  return x + size * y;
}

export function yard(order, index) {
  const street = streets[index];
  const variant = order.seed % 8;
  const original = street.map.join('');
  const tiles = [];
  const locate = c => transform(original.indexOf(c), variant);
  for (const [id, symbol] of [...original].entries()) {
    tiles[transform(id, variant)] = symbol;
  }
  let seed = order.seed + 1;
  const stops = [...'abcd'].filter(c => original.includes(c)).map(locate);
  for (let i = stops.length - 1; i > 0; i--) {
    seed = seed * 16807 % 2147483647;
    const j = seed % (i + 1);
    [stops[i], stops[j]] = [stops[j], stops[i]];
  }
  stops.length = street.count;
  const cart = locate('S');
  const handle = transform(original.indexOf('S') + 1, variant);
  const dir = vectors.findIndex((_, i) => neighbour(cart, i) === handle);
  const initial = { cart, dir, phase: (order.seed >> 3) % 4, served: 0 };
  return { street, tiles, stops, initial, index };
}

export function green(tile, phase) {
  return !/^[0-3]$/.test(tile) || (Number(tile) + phase) % 4 < 2;
}

export function probe(map, state, move) {
  if (!Number.isInteger(move) || !commands[move] || state.served === map.stops.length) return { reason: 'end' };
  let { cart, dir, phase, served } = state;
  const handle = neighbour(cart, dir);
  const entering = [];
  if (move === 0) {
    entering.push(neighbour(handle, dir));
    cart = handle;
  } else if (move === 1) {
    cart = neighbour(cart, (dir + 2) % 4);
    entering.push(cart);
  } else if (move < 4) {
    dir = (dir + (move === 2 ? 3 : 1)) % 4;
    // The handle sweeps a quarter circle. Both the outside corner and
    // its destination must be free even though only the latter is occupied.
    entering.push(neighbour(handle, dir), neighbour(cart, dir));
  } else if (map.index === 0) return { reason: 'quiet' };
  for (const cell of entering) {
    if (cell < 0) return { reason: 'edge' };
    if (map.tiles[cell] === '#') return { reason: 'wall', cell };
    if (!green(map.tiles[cell], phase)) return { reason: 'red', cell };
  }
  if (cart === map.stops[served]) served++;
  return { next: { cart, dir, phase: map.index === 0 ? phase : (phase + 1) % 4, served } };
}
