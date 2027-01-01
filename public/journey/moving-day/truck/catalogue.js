import { donation } from './donations.js';

// Puzzle units are a simplified weight per crate and a load limit for
// its lid. They do not represent real vehicle or furniture ratings.
const cargo = {
  dresser: [['서랍장', 'Dresser'], 2, 1, 24, 50],
  trunk: [['나무 궤짝', 'Chest'], 2, 1, 22, 62],
  drawers: [['부품함', 'Tool drawers'], 2, 1, 26, 58],
  chest: [['옷 상자', 'Clothes chest'], 2, 1, 16, 36],
  table: [['접이식 탁자', 'Folding table'], 2, 1, 14, 32, true],
  shelves: [['책장', 'Bookshelf'], 1, 2, 18, 30, true],
  rack: [['행거', 'Garment rack'], 1, 2, 12, 20, true],
  cabinet: [['수납장', 'Cabinet'], 1, 2, 20, 38],
  ceramics: [['도자기 세트', 'Ceramics'], 2, 1, 8, 0],
  canvas: [['그림 액자', 'Framed art'], 2, 1, 6, 0, true],
  roll: [['말아 둔 러그', 'Rolled rug'], 2, 1, 8, 12, true],
  bedding: [['이불 가방', 'Bedding'], 2, 1, 6, 0],
  mat: [['놀이 매트', 'Play mat'], 2, 1, 6, 8, true],
  coats: [['겨울 외투', 'Winter coats'], 2, 1, 10, 14],
  stand: [['옷걸이', 'Coat stand'], 1, 2, 6, 0, true],
  bolts: [['공구통', 'Toolbox'], 1, 1, 15, 28],
  books: [['전공 서적', 'Textbooks'], 1, 1, 14, 30],
  flour: [['밀가루 통', 'Flour bin'], 1, 1, 12, 22],
  pans: [['냄비', 'Pots'], 1, 1, 9, 22],
  records: [['음반 상자', 'Records'], 1, 1, 8, 14],
  cloth: [['원단 꾸러미', 'Fabric'], 1, 1, 7, 10],
  lamp: [['전등', 'Lamp'], 1, 1, 3, 0],
  cups: [['찻잔', 'Cups'], 1, 1, 3, 0],
  sprouts: [['새싹 화분', 'Seedlings'], 1, 1, 4, 0],
  yarn: [['뜨개실', 'Yarn'], 1, 1, 2, 4],
  camera: [['필름 카메라', 'Camera'], 1, 1, 4, 0],
  toys: [['장난감', 'Toys'], 1, 1, 5, 7],
  shoes: [['운동화', 'Sneakers'], 1, 1, 4, 6],
  desk: [['작업대', 'Workbench'], 2, 1, 28, 64],
  press: [['제본기', 'Book press'], 1, 1, 18, 32],
  notebooks: [['수첩', 'Notebooks'], 1, 1, 9, 20],
  cushions: [['방석', 'Cushions'], 2, 1, 4, 0],
  album: [['가족 앨범', 'Family albums'], 1, 1, 7, 6],
  linen: [['침대보', 'Bed linen'], 2, 1, 8, 6],
  board: [['칠판', 'Blackboard'], 2, 1, 12, 20, true],
  slides: [['슬라이드 필름', 'Slides'], 1, 1, 3, 0],
  paints: [['물감', 'Paints'], 1, 1, 8, 18],
  frame: [['침대 프레임', 'Bed frame'], 2, 1, 16, 34, true],
  crates: [['보관함', 'Storage bins'], 2, 1, 14, 30]
};

// The floor profile is the height of the wheel boxes in each lane.
// A cargo tag ends with the order in which each room opens at arrival.
// Lower numbered rooms unload first. The staging bay is shared.
const moves = [
  {
    name: ['빵 굽는 아침', 'Morning bakery'],
    note: ['튼튼한 가구부터 놓고 가벼운 상자를 위에 올리세요.', 'Start with strong furniture and leave light boxes on top.'],
    floor: [0, 0, 0, 0, 0], height: 3, bays: 2, tolerance: 1,
    rooms: [['거실', 'Living room'], ['주방', 'Kitchen'], ['안방', 'Bedroom']],
    list: 'dresser3 books3 trunk3 pans2 flour2 cloth2 table2 lamp1 cups1 shoes1 bedding1'
  },
  {
    name: ['사진가의 서재', 'A photographer’s study'],
    note: ['돌릴 수 있는 가구는 눕혀서 좁은 틈을 메우세요.', 'Turn marked furniture to fill narrow gaps.'],
    floor: [0, 0, 0, 0, 0], height: 4, bays: 2, tolerance: 0.8,
    rooms: [['현관', 'Entry'], ['작은방', 'Small room'], ['서재', 'Study']],
    list: 'desk3 drawers3 shelves3 table3 cabinet3 books2 notebooks2 yarn2 roll2 canvas1 bedding1 camera1'
  },
  {
    name: ['두 바퀴 사이', 'Between the wheels'],
    note: ['바퀴 덮개도 바닥처럼 짐을 받칠 수 있어요.', 'Wheel boxes support cargo just like the floor.'],
    floor: [1, 0, 0, 0, 1], height: 4, bays: 1, tolerance: 0.6,
    rooms: [['베란다', 'Balcony'], ['거실', 'Living room'], ['창고', 'Storage']],
    list: 'dresser3 bolts3 books3 trunk3 chest3 crates2 records2 board2 sprouts1 cushions1 canvas1'
  },
  {
    name: ['흙을 빚는 공간', 'A pottery studio'],
    note: ['먼저 내릴 물건이 무거워요. 임시 자리에 한 상자를 내려둘 수 있어요.',
      'One early delivery is heavy. You have room to stage one box.'],
    floor: [0, 0, 0, 0, 0], height: 4, bays: 1, tolerance: 0.45,
    rooms: [['공방', 'Studio'], ['대기실', 'Waiting room'], ['자료실', 'Archive']],
    list: 'trunk3 books3 desk3 crates3 table3 records3 notebooks1 rack2 roll1 ceramics1 canvas1 lamp2'
  },
  {
    name: ['두 아이의 놀이방', 'A shared playroom'],
    note: ['짐칸이 높아졌어요. 여러 층의 무게가 아래로 더해져요.',
      'This truck is taller. The weight of each layer adds up below.'],
    floor: [0, 0, 1, 0, 0], height: 5, bays: 2, tolerance: 0.38,
    rooms: [['아이 방', 'Playroom'], ['거실', 'Living room'], ['안방', 'Bedroom']],
    list: 'dresser3 trunk3 frame3 books3 drawers3 chest2 toys2 crates2 mat2 shoes2 coats2 bedding1 cushions1 album1'
  },
  {
    name: ['옷을 짓는 방', 'A tailor’s workshop'],
    note: ['옷걸이를 세우거나 눕혀 보세요. 뚜껑이 약한 짐은 맨 위에 놓으세요.',
      'Leave the coat stand upright or turn it sideways. Leave fragile loads uncovered.'],
    floor: [0, 0, 1, 0, 0], height: 5, bays: 1, tolerance: 0.35,
    rooms: [['전시실', 'Gallery'], ['작업실', 'Workshop'], ['창고', 'Storage']],
    list: 'desk3 drawers3 bolts3 trunk3 shelves3 crates2 cloth2 table2 board2 roll2 stand1 yarn1 canvas1 lamp1'
  },
  {
    name: ['서점의 마지막 주문', 'A bookshop’s last order'],
    note: ['옆에 내려놓은 상자도 알맞은 차례에 직접 옮겨 주세요.',
      'Remember to deliver any staged box when its room opens.'],
    floor: [1, 0, 0, 0, 1], height: 5, bays: 1, tolerance: 0.3,
    rooms: [['접수대', 'Front desk'], ['제본실', 'Bindery'], ['서고', 'Stacks']],
    list: 'trunk3 press3 desk3 drawers3 books3 notebooks2 rack2 crates2 coats2 yarn1 roll2 canvas1 linen2 camera1'
  },
  {
    name: ['삼 대의 추억', 'Three generations'],
    note: ['한쪽 바닥이 높아요. 무게 중심을 가운데 표시 안에 맞춰요.',
      'The floor rises on one side. Keep the balance marker inside the center band.'],
    floor: [0, 0, 0, 1, 1], height: 5, bays: 1, tolerance: 0.28,
    rooms: [['거실', 'Living room'], ['전시실', 'Gallery'], ['자료실', 'Archive']],
    list: 'trunk3 books3 bolts3 drawers3 desk3 table2 paints2 frame2 album1 board2 coats2 canvas2 cushions1 slides1'
  }
];

export const stages = moves.length;
export function manifest(level, backhaul = false) {
  if (!Number.isInteger(level) || level < 0 || level >= moves.length) throw new RangeError('Unknown truck');
  const { list, ...move } = backhaul ? donation(level) : moves[level];
  const pieces = unpackList(list, move.straps);
  return { ...move, level, backhaul, pieces, width: move.floor.length };
}

function unpackList(list, straps) {
  return list.split(' ').map((tag, i) => {
    const [name, width, height, weight, limit, turns = false] = cargo[tag.slice(0, -1)];
    const id = String.fromCharCode(65 + i);
    return { id, strap: straps?.[id], room: Number(tag.at(-1)), name, width, height, weight, limit, turns };
  });
}

// The training bay uses the same item ratings as the full-size trucks.
export function trainingBay() {
  const pieces = unpackList('rack3 books3 cloth1 board2 lamp2 canvas1');
  return {
    width: 3, height: 3, floor: [0, 0, 0], tolerance: 0.32, bays: 1,
    rooms: [['작업실', 'Workshop'], ['거실', 'Living room'], ['서재', 'Study']],
    pieces
  };
}
