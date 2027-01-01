import { recipeBook } from './workshop.js';

const shifts = [
  {
    title: ['빵 나눔 준비', 'Bread drive'],
    brief: ['가림막에서 천을 얻어 보온 가방을 고치고 남은 천으로 방석을 만드세요.',
      'Take cloth from the screen, repair the lunch bag and use the spare cloth for a cushion.'],
    donors: ['crate', 'bag', 'board', 'screen'],
    stock: { metal: 1 }, power: 2, capacity: 8, limit: 16,
    orders: [
      { destination: ['나눔 식탁', 'Community table'], items: { bag: 1, cushion: 1 }, due: 8 },
      { destination: ['공동 부엌', 'Kitchen'], items: { crate: 1 }, due: 12 }
    ]
  },
  {
    title: ['사진전 개막', 'Exhibition opening'],
    brief: ['유리 한 장이 준비돼 있어요. 전시용 진열함과 촬영용 가림막도 필요해요.',
      'One glass pane is ready. Make a display case and a photography screen.'],
    donors: ['lamp', 'table', 'sign', 'cushion', 'board', 'rack'],
    stock: { glass: 1 }, power: 3, capacity: 10, limit: 22,
    orders: [
      { destination: ['전시실', 'Gallery'], items: { lamp: 1, case: 1 }, due: 8 },
      { destination: ['촬영실', 'Photo studio'], items: { table: 1, screen: 1 }, due: 18 }
    ]
  },
  {
    title: ['옥상 정원', 'Rooftop garden'],
    brief: ['화분 받침은 두 개가 필요해요. 낡은 물건은 하나뿐이니 나머지는 새로 만드세요.',
      'Only one damaged plant stand came in. Build the second one from parts.'],
    donors: ['planter', 'crate', 'rack', 'table', 'sign', 'board', 'stool', 'bag'],
    stock: { metal: 1 }, power: 4, capacity: 11, limit: 24,
    orders: [
      { destination: ['옥상', 'Roof'], items: { planter: 2 }, due: 9 },
      { destination: ['쉼터', 'Rest area'], items: { lamp: 1, stool: 1 }, due: 16 },
      { destination: ['창고', 'Shed'], items: { crate: 1 }, due: 21 }
    ]
  },
  {
    title: ['도자기 장터', 'Pottery market'],
    brief: ['처음에는 전력이 한 칸뿐이에요. 먼저 전달할 물건에 전력을 쓰면 배터리를 아낄 수 있어요.',
      'You start with one power unit. Save it for the first delivery to avoid a recharge.'],
    donors: ['case', 'rack', 'board', 'lamp', 'cushion', 'table', 'sign', 'planter'],
    stock: {}, power: 1, capacity: 9, limit: 22,
    orders: [
      { destination: ['도자기 부스', 'Pottery stall'], items: { case: 2 }, due: 8 },
      { destination: ['안내소', 'Information'], items: { rack: 1, board: 1 }, due: 14 },
      { destination: ['야간 매대', 'Night stall'], items: { lamp: 1 }, due: 19 }
    ]
  },
  {
    title: ['두 아이의 놀이터', 'Shared playground'],
    brief: ['같은 의자 두 개를 놓고 싶대요. 안감과 천은 방석과 가방 몫도 남겨 두세요.',
      'Two matching stools are needed. Keep enough lining and cloth for the cushion and bag.'],
    donors: ['board', 'stool', 'crate', 'screen', 'cushion', 'case', 'table', 'bag'],
    stock: { metal: 2 }, power: 3, capacity: 11, limit: 26,
    orders: [
      { destination: ['보드게임방', 'Game room'], items: { stool: 2 }, due: 10 },
      { destination: ['소풍 모임', 'Picnic club'], items: { cushion: 1, bag: 1 }, due: 17 },
      { destination: ['놀이터', 'Playground'], items: { board: 1, crate: 1 }, due: 22 }
    ]
  },
  {
    title: ['옷 교환 축제', 'Clothes swap'],
    brief: ['탈의실을 먼저 꾸며 주세요. 전선 두 묶음을 밤에 쓸 간판과 독서등에 남겨 두세요.',
      'Set up the fitting room first. Reserve two wire bundles for the evening sign and lamp.'],
    donors: ['screen', 'stool', 'sign', 'lamp', 'case', 'rack', 'board', 'bag', 'crate'],
    stock: { fabric: 1, wire: 2 }, power: 3, capacity: 10, limit: 26,
    orders: [
      { destination: ['탈의실', 'Fitting room'], items: { screen: 2 }, due: 9 },
      { destination: ['교환대', 'Swap desk'], items: { stool: 1, case: 1 }, due: 15 },
      { destination: ['입구', 'Entrance'], items: { sign: 1, lamp: 1 }, due: 21 }
    ]
  },
  {
    title: ['밤에도 열린 책방', 'Late-night bookshop'],
    brief: ['진열장 하나에는 골조가 두 개 들어가요. 완성품을 바로 전달해 창고를 비우세요.',
      'Each shelving unit needs two frames. Deliver finished sets quickly to free up space.'],
    donors: ['rack', 'crate', 'table', 'planter', 'board', 'bag', 'lamp', 'screen', 'sign'],
    stock: { metal: 2 }, power: 4, capacity: 12, limit: 30,
    orders: [
      { destination: ['책방', 'Bookshop'], items: { rack: 2 }, due: 10 },
      { destination: ['독서 모임', 'Reading club'], items: { bag: 1, lamp: 1 }, due: 17 },
      { destination: ['강연장', 'Lecture hall'], items: { board: 1, sign: 1 }, due: 28 }
    ]
  },
  {
    title: ['마을 기록관', 'Community archive'],
    brief: ['마지막 전시를 위해 세 세대가 모였어요. 창고 열 칸에 여덟 점의 물건을 차례로 완성하세요.',
      'Three generations meet for the final show. Complete eight pieces using ten storage slots.'],
    donors: ['case', 'table', 'lamp', 'sign', 'screen', 'board', 'rack', 'cushion', 'planter', 'stool'],
    stock: { wood: 1, metal: 1 }, power: 4, capacity: 10, limit: 32,
    orders: [
      { destination: ['기록관', 'Archive'], items: { case: 2 }, due: 8 },
      { destination: ['야외 전시', 'Outdoor show'], items: { planter: 1, screen: 1, rack: 1 }, due: 17 },
      { destination: ['마을 회관', 'Village hall'], items: { lamp: 1, board: 1, sign: 1 }, due: 30 }
    ]
  }
];

export const shiftCount = shifts.length;
export function shift(level) {
  if (!Number.isInteger(level) || level < 0 || level >= shifts.length) throw new RangeError('Unknown reuse shift');
  const entry = shifts[level];
  return { ...entry, level, book: recipeBook(entry.orders) };
}
