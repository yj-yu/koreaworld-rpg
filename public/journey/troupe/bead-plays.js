import { cabinetPuzzle, shadowPattern } from './box-rays.js';

// Each slice reads from the back row to the front. Separate the rows
// with spaces. Slices run from the floor towards the roof.
const scripts = [
  {
    name: ['나루의 불빛', 'Lights at the ford'],
    note: ['앞줄 왼쪽에 남겨 둔 등불 위로 사공이 손을 흔든다.', 'The ferryman waves above the lamp at the front left.'],
    slices: ['.. #.', '.# #.'],
    pins: [0],
  },
  {
    name: ['한 쌍의 노', 'A pair of oars'],
    note: ['두 노가 물을 건드릴 때마다 다른 쪽 노가 뜬다.', 'As one oar touches the water the other rises.'],
    slices: ['.# #.', '#. .#'],
  },
  {
    name: ['빗장을 빼면', 'Lifting the latch'],
    note: ['빈칸을 표시한 뒤 문설주가 서는 두 줄을 찾아보자.', 'Mark the empty spaces and find the two doorposts.'],
    slices: ['... #.# ...', '... #.# ...', '... ### ...'],
    style: 'shape',
  },
  {
    name: ['젖은 짚신', 'Wet straw shoes'],
    note: ['하나씩 벗어 둔 짚신에서 물이 뚝뚝 떨어진다.', 'The two shoes drip in different corners of the porch.'],
    slices: ['#.. ... ..#', '#.. #.# ..#', '... #.# ...'],
    pins: [8, 19],
  },
  {
    name: ['돌계단', 'River steps'],
    note: ['맨 위 돌에서 몸을 돌리면 지나온 나루가 보인다.', 'Turn on the top stone to see the ford behind you.'],
    slices: ['..# ..# ###', '..# ..# ...', '..# ... ...'],
    blind: [2],
  },
  {
    name: ['제비 꼬리', 'Swallowtail'],
    note: ['갈라진 두 갈래가 처마 아래에서 만난다.', 'Two forks meet under the eaves.'],
    slices: ['#.# ... ...', '... .#. ...', '... ### .#.'],
    style: 'shape',
    pins: [6, 8],
  },
  {
    name: ['비어 있는 가마', 'Empty sedan chair'],
    note: ['가마꾼들은 빈 의자에 손님 대신 빗소리를 태웠다.', 'The porters carry the sound of rain in the empty chair.'],
    slices: ['.... .##. .##. ....', '.... #..# #..# ....', '.... #..# #..# ....', '.... .##. .##. ....'],
    veil: 3,
  },
  {
    name: ['부엌 연기', 'Kitchen smoke'],
    note: ['옆집 아궁이에서 나온 연기가 지붕을 감싸 돈다.', 'A plume curls around the roof of the next house.'],
    slices: ['.... .... #... ##..', '.... .... .#.. .#..', '.... .##. .... ....', '..## ...# .... ....'],
    blind: [0],
    pins: [4, 21, 55],
  },
  {
    name: ['달 우물', 'Moon well'],
    note: ['낮인데도 우물 안에는 작은 달이 걸려 있다.', 'A little moon hangs in the well at noon.'],
    slices: ['.##. #..# #..# .##.', '.... .... ..#. ....', '.... .#.. .... ....', '.##. #..# #..# .##.'],
    style: 'shape',
    pins: [22, 37, 25],
  },
  {
    name: ['마주 보는 까치', 'Two magpies'],
    note: ['아무도 없는 마당에서 까치 두 마리가 자리를 바꾼다.', 'The birds trade places in the empty yard.'],
    slices: ['...# .... .... #...', '.... ...# #... ....', '.... ..## ##.. ....', '.... ..#. .#.. ....'],
    veil: 4,
    pins: [15, 36],
  },
  {
    name: ['엇갈린 서까래', 'Crossed rafters'],
    note: ['목수가 두 서까래 사이로 손을 넣어 둥지를 받친다.', 'A carpenter steadies a nest between the beams.'],
    slices: ['#..# .... .... #..#', '.##. .... .... .##.', '.... .##. .##. ....', '.... #..# #..# ....'],
    style: 'shape',
    blind: [1],
    pins: [0, 15, 21, 38],
  },
  {
    name: ['마당 한가운데', 'In the courtyard'],
    note: ['빗물이 그린 고리 속으로 아이가 한 발을 내딛는다.', 'A child steps into the ring drawn by the rain.'],
    slices: ['.###. #...# #...# #...# .###.', '..... ..... ..#.. ..#.. .....', '..... ..... ..#.. ..... .....', '..... ..... .###. ..... .....', '..... ..... ..#.. ..... .....'],
    veil: 3,
  },
  {
    name: ['빙글 도는 바람개비', 'Spinning pinwheel'],
    note: ['붉은 날개는 앞쪽으로 휘고 흰 날개는 뒤로 휜다.', 'The red sails curl forward, the white sails back.'],
    slices: ['..... ..... ..##. ..... .....', '..... ..... ..#.. .##.. .....', '..... ..... ##### ..... .....', '..... ..##. ..#.. ..... .....', '..... ..... .##.. ..... .....'],
    blind: [2],
    pins: [12, 14, 37, 87],
  },
  {
    name: ['저녁 종', 'Evening bell'],
    note: ['종이 멎어도 종채 끝에 여운이 매달린다.', 'The last note lingers on the tip of the striker.'],
    slices: ['.###. #...# #.#.# #...# .###.', '..... .###. .#.#. .###. .....', '..... .###. .#.#. .###. .....', '..... ..#.. .###. ..#.. .....', '..... ..... ..#.. ..... .....'],
    style: 'shape',
    veil: 5,
    pins: [12, 37, 62, 112],
  },
  {
    name: ['건너편 창가', 'Across the water'],
    note: ['강 건너 창문에 첫 장면의 등불이 다시 나타난다.', 'The lamp from the opening scene returns in a distant window.'],
    slices: ['##### ..... ..... ..... #....', '#...# ..... ..... ..... #....', '#.#.# ..... ..... ..... .....', '#...# ..... ..... ..... .....', '##### ..... ..... ..... .....'],
    blind: [0],
    style: 'shape',
    pins: [0, 25, 72, 96, 120],
  },
];

export function buildPlay(script) {
  const width = script.slices.length;
  const solid = script.slices.map(slice => slice.split(' ').reverse().join('')).join('')
    .replaceAll('#', 'o').replaceAll('.', 'x');
  const rays = shadowPattern(width, solid, script.style);
  const pattern = [...rays].map((token, i) => {
    if (script.blind?.includes(Math.floor(i / (width * width)))) return '?';
    if (script.veil && (i + 1) % script.veil === 0) return '?';
    return token;
  }).join('');
  const pins = [...solid].map((value, i) => script.pins?.includes(i) ? value : '.').join('');
  return cabinetPuzzle(width, pattern, solid.split('o').length - 1, pins);
}

export const beadPlays = scripts.map(script => ({
  name: script.name, note: script.note, box: buildPlay(script),
}));
