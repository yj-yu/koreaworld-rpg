import { rect, oval, polygon, mirror } from './shapes.js';
import { blank, apply } from './paint.js';

export const palette = [
  { ink: '#f2e4cd', name: ['바탕', 'Plaster'], mark: '' },
  { ink: '#253959', name: ['남색', 'Indigo'], mark: '●' },
  { ink: '#dc554b', name: ['다홍', 'Coral'], mark: '▲' },
  { ink: '#f6b93f', name: ['노랑', 'Gold'], mark: '✚' },
  { ink: '#257862', name: ['초록', 'Jade'], mark: '◆' },
  { ink: '#72bce4', name: ['하늘', 'Sky'], mark: '■' },
  { ink: '#fffdf2', name: ['흰색', 'Ivory'], mark: '✳' }
];

const solo = (name, mask, paint) => ({ name, mask, partner: 0n, paint, other: 0 });
const pair = (name, mask, paint, other) => ({ name, mask, partner: mirror(mask), paint, other });
const dot = (x, y) => rect(x, y, 1, 1);
const cross = (x, y) => rect(x - 1, y, 3, 1) | rect(x, y - 1, 1, 3);

function bread() {
  const loaf = oval(10, 9, 8, 5) | rect(3, 9, 14, 4);
  return [
    solo(['접시', 'Plate'], oval(10, 12, 9.5, 3.25), 1),
    solo(['빵 껍질', 'Crust'], loaf, 2),
    solo(['속살', 'Crumb'], oval(10, 8, 7, 4), 3),
    pair(['칼집', 'Scoring'], polygon([5, 7], [7, 4], [9, 4], [7, 8]), 6, 6)
  ];
}

function camera() {
  return [
    solo(['몸체', 'Body'], rect(2, 4, 16, 10) | rect(7, 2, 6, 3) | rect(4, 3, 2, 1), 1),
    solo(['가죽 띠', 'Band'], rect(2, 7, 16, 5), 2),
    solo(['렌즈 테두리', 'Lens rim'], oval(10, 9, 4.5), 6),
    solo(['렌즈', 'Lens'], oval(10, 9, 3.5), 1),
    pair(['표시등', 'Lights'], rect(3, 5, 2, 1), 3, 2),
    solo(['반사광', 'Glint'], rect(8, 7, 2, 2) | dot(11, 10), 5)
  ];
}

function plant() {
  return [
    solo(['둥근 창', 'Round window'], oval(10, 8, 8, 7.7), 5),
    pair(['큰 잎', 'Leaves'], oval(6, 6, 3.8, 2.5) | polygon([5, 6], [8, 5], [10, 11]), 4, 4),
    solo(['줄기', 'Stem'], rect(9, 3, 2, 11), 1),
    solo(['꽃잎', 'Petals'], oval(10, 3.5, 1.8, 3.3) | oval(10, 3.5, 3.2, 1.7), 2),
    solo(['꽃술', 'Pollen'], oval(10, 3.5, 1.25), 3),
    solo(['화분', 'Pot'], polygon([5, 10], [15, 10], [13, 16], [7, 16]), 2),
    solo(['화분 턱', 'Pot rim'], rect(4, 9, 12, 2), 3)
  ];
}

function teapot() {
  return [
    solo(['손잡이', 'Handle'], oval(15, 8, 4, 4) ^ oval(15, 8, 2, 2), 1),
    solo(['주둥이', 'Spout'], polygon([0, 4], [4, 4], [8, 9], [6, 13], [3, 10]), 5),
    solo(['찻주전자', 'Teapot'], oval(10, 9.5, 6.5, 5.35), 1),
    solo(['유약', 'Glaze'], oval(10, 9, 5.5, 4.6), 5),
    solo(['뚜껑', 'Lid'], rect(5, 4, 10, 2) | rect(8, 2, 4, 2), 1),
    pair(['매화', 'Plum flowers'], cross(7, 9), 6, 3),
    solo(['찻상', 'Tea table'], rect(2, 14, 16, 1), 2)
  ];
}

function kites() {
  return [
    solo(['하늘 창', 'Sky panel'], rect(1, 1, 18, 14), 5),
    pair(['구름', 'Clouds'], oval(3, 5, 3, 1.5) | oval(4, 4, 2, 2), 6, 6),
    solo(['해', 'Sun'], oval(10, 4, 3), 3),
    pair(['꼬리', 'Tails'], rect(5, 8, 1, 6) | rect(6, 13, 2, 1), 1, 1),
    pair(['연', 'Kites'], polygon([1, 6], [6, 2], [10, 6], [6, 12]), 2, 4),
    pair(['가로살', 'Crossbars'], rect(1, 6, 9, 1), 3, 6),
    pair(['세로살', 'Spars'], rect(5, 3, 1, 8), 1, 1),
    pair(['매듭', 'Knots'], cross(5, 6), 6, 3)
  ];
}

function spool() {
  return [
    solo(['천 조각', 'Fabric'], oval(10, 8, 8.7, 7.7), 4),
    pair(['바늘땀', 'Stitches'], rect(2, 6, 2, 1) | rect(2, 9, 2, 1) | rect(4, 4, 1, 1), 6, 6),
    solo(['실꼬리', 'Loose end'], rect(11, 11, 7, 1) | rect(17, 11, 1, 3), 3),
    solo(['몸통', 'Core'], rect(9, 0, 2, 16), 1),
    solo(['감은 실', 'Thread'], rect(5, 4, 10, 8), 2),
    solo(['꼬임', 'Twist'], polygon([5, 7], [15, 4], [15, 6], [5, 9]) |
      polygon([5, 11], [15, 8], [15, 10], [5, 13]), 3),
    solo(['양끝', 'Ends'], rect(4, 2, 12, 2) | rect(4, 12, 12, 2), 1),
    pair(['나사', 'Pins'], rect(5, 2, 2, 1) | rect(5, 13, 2, 1), 5, 6)
  ];
}

function library() {
  return [
    solo(['저녁 하늘', 'Twilight'], rect(1, 1, 18, 14), 1),
    pair(['별빛', 'Starlight'], cross(4, 4) | dot(7, 2) | dot(2, 6), 3, 6),
    solo(['달', 'Moon'], oval(10, 5, 3) & ~oval(11.5, 4, 2.25), 3),
    pair(['책 커버', 'Covers'], polygon([0, 6], [10, 8], [10, 16], [0, 14]), 2, 4),
    pair(['책장', 'Pages'], polygon([1, 5], [10, 7], [10, 15], [1, 13]), 6, 6),
    solo(['책등', 'Spine'], rect(9, 7, 2, 8), 5),
    pair(['첫 줄', 'First line'], rect(2, 8, 6, 1), 1, 1),
    pair(['둘째 줄', 'Second line'], rect(2, 10, 5, 1), 1, 1),
    solo(['책갈피', 'Bookmark'], rect(13, 6, 2, 7) | dot(13, 13), 2)
  ];
}

function village() {
  const roof = polygon([3, 8], [10, 1], [17, 8]);
  return [
    solo(['노을', 'Sunset'], rect(0, 0, 20, 16), 5),
    solo(['햇무리', 'Halo'], oval(10, 5, 6, 5), 3),
    pair(['먼 산', 'Hills'], polygon([0, 2], [10, 13], [0, 13]), 4, 4),
    pair(['이웃집', 'Neighbours'], rect(0, 8, 7, 7), 3, 6),
    pair(['처마', 'Eaves'], polygon([-2, 9], [3, 5], [8, 9]), 1, 2),
    pair(['불빛', 'Lights'], rect(1, 10, 3, 2), 6, 3),
    solo(['새집', 'New home'], rect(5, 7, 10, 8), 6),
    solo(['지붕', 'Roof'], roof, 2),
    pair(['창', 'Windows'], rect(6, 9, 2, 2), 5, 5),
    solo(['대문', 'Gate'], rect(9, 10, 2, 5) | oval(10, 10, 1.25), 1),
    solo(['꽃길', 'Garden path'], rect(0, 14, 20, 2), 4)
  ];
}

const designs = [
  { name: ['골목에 구운 빵', 'Bread on the wall'], make: bread, order: [2, 0, 3, 1] },
  { name: ['추억 한 컷', 'One last snapshot'], make: camera, order: [4, 3, 1, 5, 0, 2] },
  { name: ['햇살 머금은 꽃', 'A bloom in the sun'], make: plant, order: [2, 6, 1, 5, 4, 0, 3] },
  { name: ['찻상 앞 두 사람', 'A table for two'], make: teapot, order: [6, 3, 0, 2, 5, 1, 4] },
  { name: ['나란히 뜬 연', 'Kites side by side'], make: kites, order: [7, 2, 6, 3, 1, 5, 0, 4] },
  { name: ['실로 그린 길', 'A path of thread'], make: spool, order: [3, 7, 6, 1, 4, 0, 5, 2] },
  { name: ['별을 읽는 밤', 'Reading the stars'], make: library, order: [8, 5, 1, 6, 3, 0, 2, 7, 4] },
  { name: ['함께 사는 골목', 'The lane we share'], make: village, order: [10, 6, 9, 2, 8, 1, 4, 3, 5, 7, 0] }
];

export function design(level) {
  const spec = designs[level];
  if (!Number.isInteger(level) || !spec) throw new RangeError('Unknown mural');
  const layers = spec.make();
  let target = blank();
  for (const layer of layers) target = apply(target, layer, layer.paint, layer.other);
  const tools = spec.order.map(i => {
    const { name, mask, partner } = layers[i];
    return { name, mask, partner };
  });
  return { level, name: spec.name, tools, target, par: layers.length };
}
