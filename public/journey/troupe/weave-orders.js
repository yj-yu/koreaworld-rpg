import { loomSpec, weaveRow } from './loom.js';

const plain = [1, 2];
const twill = [3, 6, 12, 9];
const diamond = [1, 2, 4, 8, 5, 10];
const layered = [3, 6, 12, 24, 17, 21, 10];

// The studio copy describes the full motif. The apprentice sees only
// the indicated threads. Equivalent constructions are welcome.
function draft(town, title, clue, warp, shafts, pedals, motif, cover, float, changes, spare = '', reverse = false) {
  const picks = motif.split(' ');
  const yarn = picks.map(s => s[1]).join('') + spare;
  const blank = Array(picks.length).fill('.'.repeat(warp.length));
  const source = { warp, shafts, pedals, yarn, rows: blank, float, changes, reverse };
  const template = loomSpec(source);
  if (!template) throw Error(town);
  const rows = picks.map(([p, dye], i) => {
    const row = weaveRow(template, Number(p), dye, i % 2 === 1);
    const veil = cover[i % cover.length];
    return [...row.front].map((c, j) => veil[j] === '.' ? '.' : c).join('');
  });
  return { town, title, clue, spec: loomSpec({ ...source, rows }) };
}

export const weaveOrders = [
  draft('bridge', ['강물에 비친 낮달', 'Day moon on the river'],
    ['첫 발판과 흰실로 시작하세요. 한 줄마다 발판을 바꿉니다.',
      'Start with pedal one and white thread. Alternate the pedals on every row.'],
    'bbbbbb', '121212', plain, '0w 1w 0w 1w', ['######'], 1, 0),
  draft('pine', ['솔가지 사이의 눈', 'Snow between the pines'],
    ['같은 색을 연달아 쓰면 실을 바꾸지 않아도 됩니다.', 'Keep the same colour in the shuttle to save a change.'],
    'gggggg', '121212', plain, '1w 0w 1b 0b 1w 0w', ['#....#', '.##...'], 1, 2),
  draft('ridge', ['고갯길의 발자국', 'Tracks on the ridge'],
    ['사선으로 한 칸씩 밀어 가되 두 올보다 길게 뜨지 않게 하세요.',
      'Shift diagonally one thread at a time. Keep each float to two or less.'],
    'rryyrryy', '12341234', twill, '0b 1b 2g 3g 0w 1w', ['###.#..#', '.##.##..'], 2, 2, 'r'),
  draft('island', ['바닷새의 등', 'Seabird feathers'],
    ['돌아오는 줄에는 들리는 날실이 반대입니다. 같은 발판으로 엮어 보세요.',
      'Return rows invert the lift. Try repeating a pedal.'],
    'gbgbgb', '121212', plain, '0w 0w 0y 0y 0w 0w', ['#..#..','..#..#'], 1, 2, 'b', true),
  draft('arch', ['담장에 핀 모란', 'Peony by the wall'],
    ['무늬가 비어 있는 줄도 실이 길게 뜨면 안 됩니다.', 'Watch float lengths even where the design is blank.'],
    'wwywwyww','12341234', twill, '0r 1r 2r 3g 0g 1g 2r', ['#....##.', '........', '.####...'], 2, 2),
  draft('pier', ['묶어 둔 밧줄', 'Mooring lines'],
    ['밧줄 두 가닥이 엇갈립니다. 가운데 두 올을 먼저 보세요.', 'Two ropes cross. Check the middle pair first.'],
    'ryryryry', '12344321', twill, '0b 2b 1w 3w 0b 2b', ['#.#..#.#', '...##...'], 4, 2, 'gb'),
  draft('willow', ['호수의 버들비', 'Willow rain'],
    ['발판 하나만 밟아도 양쪽 가장자리가 같이 들립니다.', 'A single pedal can lift both outer edges.'],
    'gbwgbwg', '1234321', diamond, '4y 5y 0b 1b 2b 3r 4r', ['##.##..', '.####..'], 5, 2, 'wy'),
  draft('paper', ['책갈피의 매듭', 'Bookmark knot'],
    ['흰 날실 위에 같은 흰실을 써서 다음 줄을 준비합니다.', 'White on white can set up the next row.'],
    'wwbbwwbb', '12341234', twill, '3w 0w 1r 2r 3y 0y 1w 2w', ['##.....#', '.##.#...', '.#...##.'], 2, 3, 'g'),
  draft('reed', ['갈대밭의 물길', 'Channels in the reeds'],
    ['돌아오는 줄에서도 사선이 이어져야 합니다.', 'Carry the diagonal through the inverted return picks.'],
    'ygygygyg', '12341234', twill, '0b 3b 2b 1w 0w 3w 2b 1b', ['##...#..', '..#..##.'], 2, 2, 'y', true),
  draft('cliff', ['등대가 비추는 밤', 'Lighthouse at night'],
    ['노란 불빛에는 두 올씩, 어두운 곳에는 한 올씩만 보입니다.', 'The lamp reveals pairs of threads. In the dark only single threads show.'],
    'bbbbybbb', '12341234', diamond, '4w 5w 4y 5y 4w 5w 4r 5r', ['#..#.#..', '...#...#'], 2, 3, 'yb'),
  draft('bay', ['교각에 걸린 빛', 'Light on a bridge pier'],
    ['가장자리를 보고 다섯 종광의 순서를 찾습니다.', 'Use the edges to read five shafts in sequence.'],
    'brbrbbrbrb', '1234512345', layered, '0w 1w 2y 3y 4y 0g 1g 2g', ['.###...##.', '#..##.#...'], 3, 2, 'rw'),
  draft('tiles', ['처마 그림자', 'Eave shadows'],
    ['끝에서 돌아온 실은 같은 발판을 밟아도 다른 무늬를 냅니다.', 'The returning shuttle changes the pattern even on the same pedal.'],
    'wybgwybg', '12341234', twill, '0r 0r 1y 1y 2r 2r 3w 3w', ['...##..#', '#..#.#..'], 2, 3, 'yy', true),
  draft('loom', ['두 베틀의 약속', 'A pact between looms'],
    ['한쪽은 가로, 다른 쪽은 세로로 실이 길어집니다. 둘 다 길이를 확인하세요.',
      'Check horizontal and vertical floats on both looms.'],
    'rgybwrgybw','1234512345', layered, '5b 6b 5b 6r 5r 6r 5w 6w 5w', ['.#.#..#...', '..#...#..#', '#..##.....'], 2, 2, 'yy'),
  draft('pass', ['밤길의 돌탑', 'Cairn on the night pass'],
    ['한 줄 전체가 가려져도 위아래 무늬로 실을 고를 수 있습니다.', 'Use adjacent rows to infer the hidden thread.'],
    'wyywwyyw','12341234', twill, '1b 2b 3g 0g 1g 2r 3r 0b 1b 2b', ['.##..##.', '........','##...#..'], 2, 3, 'r'),
  draft('mill', ['수차의 물보라', 'Spray from the mill wheel'],
    ['물방울이 다섯 칸마다 돌아옵니다. 돌아오는 줄의 반전도 보세요.', 'Drops recur every five threads. Watch the return inversion.'],
    'bgbwgbgbwg','1234512345', layered, '0y 0y 1y 1w 2w 2w 3b 3b 4b 4y', ['.#..#...#.', '#...#..#..'], 3, 3, 'rr', true),
  draft('sun', ['열두 줄의 인사', 'Twelve farewell rows'],
    ['순회지의 색을 차례로 꿰어 마지막 막을 올려 주세요.', 'Thread the colours of the tour into one last curtain.'],
    'rygwbrygwb','1234512345', layered, '0b 1b 2b 3y 4y 0y 1r 2r 3r 4w 0w 1w', ['#...##....', '...##...#.', '.#...#..#.'], 3, 3, 'gr'),
];
