import { atNight } from './night.js';
// Fictional turn puzzle. The roofline is row zero, the street is below row three.
// A window's position in the manifest determines its truck handover number.
export const width = 4;
export const floors = 4;
export const street = width * floors;
export const bayColumns = [0, 3];

const goods = {
  flour: ['밀가루', 'Flour'],
  pan: ['빵틀', 'Bread pans'],
  scales: ['저울', 'Scales'],
  apron: ['앞치마', 'Aprons'],
  cloth: ['면보', 'Cotton cloths'],
  tray: ['쟁반', 'Trays'],
  recipe: ['조리 수첩', 'Recipe journal'],
  jars: ['잼 병', 'Jam jars'],
  mitts: ['오븐 장갑', 'Oven mitts'],
  basket: ['빵 바구니', 'Bread basket'],
  tripod: ['삼각대', 'Tripod'],
  lens: ['렌즈', 'Lenses'],
  camera: ['필름 카메라', 'Film camera'],
  album: ['사진첩', 'Photo albums'],
  frames: ['액자', 'Frames'],
  lamp: ['스탠드', 'Desk lamp'],
  prints: ['인화 사진', 'Prints'],
  film: ['필름', 'Film rolls'],
  clothespins: ['사진 집게', 'Photo clips'],
  case: ['가방', 'Case'],
  pots: ['화분', 'Plant pots'],
  fern: ['고사리', 'Fern'],
  seeds: ['꽃씨', 'Flower seeds'],
  soil: ['흙', 'Potting mix'],
  cuttings: ['꺾꽂이 묘목', 'Cuttings'],
  can: ['물뿌리개', 'Watering can'],
  gloves: ['원예 장갑', 'Garden gloves'],
  herbs: ['허브', 'Herbs'],
  markers: ['이름표', 'Plant labels'],
  clay: ['점토', 'Clay'],
  bowls: ['사발', 'Bowls'],
  tiles: ['타일', 'Tiles'],
  teapot: ['다관', 'Teapot'],
  cups: ['찻잔', 'Tea cups'],
  brushes: ['붓', 'Brushes'],
  vase: ['꽃병', 'Vase'],
  blocks: ['나무 블록', 'Wooden blocks'],
  toys: ['인형', 'Dolls'],
  games: ['보드게임', 'Board games'],
  books: ['책', 'Books'],
  shoes: ['운동화', 'Sneakers'],
  crayons: ['색연필', 'Pencils'],
  ribbons: ['리본', 'Ribbons'],
  ball: ['공', 'Ball'],
  papers: ['색종이', 'Coloured paper'],
  blanket: ['담요', 'Blankets'],
  linen: ['리넨 원단', 'Linen'],
  denim: ['청 원단', 'Denim'],
  thread: ['실 꾸러미', 'Spools'],
  patterns: ['옷본', 'Patterns'],
  buttons: ['단추', 'Buttons'],
  ruler: ['곡자', 'Curve ruler'],
  machine: ['재봉틀', 'Sewing machine'],
  hat: ['모자', 'Hat'],
  pins: ['핀 쿠션', 'Pincushion'],
  poetry: ['시집', 'Poetry'],
  atlas: ['지도책', 'Atlas'],
  signs: ['간판', 'Signs'],
  labels: ['책갈피', 'Bookmarks'],
  stamps: ['고무 도장', 'Rubber stamps'],
  comics: ['만화책', 'Comics'],
  clock: ['벽시계', 'Wall clock'],
  quilts: ['이불', 'Quilts'],
  radio: ['라디오', 'Radio'],
  board: ['바둑판', 'Go board'],
  kettle: ['주전자', 'Kettle'],
  pillow: ['베개', 'Pillows']
};

// Each item is [window cell, item, platform slots]. A shutter occupies
// its cell for just the given phase in each repeating four-beat cycle.
const scenes = [
  {
    title: ['골목 빵집의 아침', 'Morning at the bakery'],
    tip: ['먼저 1번과 2번을 함께 실어 보세요. 번호순으로 내리면 마당이 비어요.',
      'Try collecting 1 and 2 together. Unload in order to keep the yard clear.'],
    range: 3, slots: 4, yard: 3, target: 56,
    walls: [], gates: [],
    boxes: [
      [12, 'flour', 2], [13, 'pan', 2], [9, 'scales', 2],
      [8, 'apron', 1], [4, 'cloth', 1], [14, 'tray', 2],
      [15, 'recipe', 1], [11, 'jars', 2], [7, 'mitts', 1], [6, 'basket', 1]
    ]
  },
  {
    title: ['두 창에 걸린 필름', 'Film between windows'],
    tip: ['간판을 피해 돌아가세요. 오른쪽에 차를 대면 오른쪽 창으로 더 빨리 가요.',
      'Route around the sign. Parking on the right shortens the trip to the right windows.'],
    range: 3, slots: 4, yard: 2, target: 58,
    walls: [10], gates: [],
    boxes: [
      [15, 'tripod', 2], [11, 'case', 1], [7, 'lens', 1],
      [12, 'album', 2], [8, 'frames', 2], [4, 'prints', 1],
      [5, 'film', 1], [6, 'clothespins', 1], [14, 'lamp', 2], [13, 'camera', 2]
    ]
  },
  {
    title: ['햇살을 따라 자란 잎', 'Leaves in the sun'],
    tip: ['승강대는 주차한 곳에서 옆으로 두 칸까지 닿아요. 반대편을 가려면 먼저 내려오세요.',
      'The lift reaches two columns from its bay. Come down before switching sides.'],
    range: 2, slots: 4, yard: 2, target: 56,
    walls: [5, 10], gates: [],
    boxes: [
      [8, 'soil', 3], [4, 'gloves', 1], [7, 'pots', 2],
      [3, 'fern', 2], [12, 'can', 2], [9, 'seeds', 1],
      [1, 'markers', 1], [11, 'herbs', 1], [6, 'cuttings', 2], [15, 'tray', 1]
    ]
  },
  {
    title: ['도자기 공방의 차양', 'Awning over the pottery'],
    tip: ['줄무늬 차양은 네 박자마다 한 번 펴져요. 지나갈 때 막히면 승강대가 기다려요.',
      'The striped awning extends once every four beats. The lift waits if the way is blocked.'],
    range: 2, slots: 4, yard: 2, target: 60,
    walls: [6], gates: [[8, 1]],
    boxes: [
      [12, 'clay', 3], [4, 'brushes', 1], [0, 'vase', 2],
      [5, 'bowls', 2], [11, 'teapot', 2], [7, 'cups', 1],
      [3, 'cloth', 1], [13, 'tiles', 3], [14, 'apron', 1], [15, 'tray', 2]
    ]
  },
  {
    title: ['둘이 나눠 쓰던 방', 'The shared room'],
    tip: ['왼쪽과 오른쪽 짐이 번갈아 나와요. 다음 번호를 위해 마당 한 칸을 남겨 보세요.',
      'The siblings packed on alternate sides. Leave a yard space for the next number.'],
    range: 2, slots: 4, yard: 2, target: 68,
    walls: [5, 6], gates: [[13, 2]],
    boxes: [
      [4, 'blocks', 2], [7, 'toys', 1], [0, 'books', 2],
      [3, 'games', 2], [11, 'shoes', 1], [8, 'crayons', 1],
      [9, 'ribbons', 1], [10, 'papers', 1], [15, 'ball', 1], [12, 'blanket', 2]
    ]
  },
  {
    title: ['재단실 끝 두 창', 'At the ends of the workshop'],
    tip: ['이번에는 주차한 쪽 두 열만 닿아요. 세 칸을 차지하는 재봉틀은 작은 짐과 짝지으세요.',
      'Only two columns on your side are reachable. Pair the three-slot machine with a small item.'],
    range: 1, slots: 4, yard: 2, target: 71,
    walls: [4, 11], gates: [[9, 0], [6, 1]],
    boxes: [
      [1, 'machine', 3], [0, 'pins', 1], [2, 'linen', 2],
      [3, 'denim', 2], [5, 'patterns', 1], [8, 'ruler', 1],
      [10, 'buttons', 1], [7, 'thread', 1], [14, 'ribbons', 1], [12, 'hat', 2]
    ]
  },
  {
    title: ['책방의 마지막 주문', 'Last order at the bookshop'],
    tip: ['마당에 한 상자만 남길 수 있어요. 책방 간판 뒤의 짐은 양쪽 경로를 비교하세요.',
      'Only one box can wait in the yard. Compare both routes around the shop sign.'],
    range: 2, slots: 5, yard: 1, target: 58,
    walls: [5, 10], gates: [[4, 0], [7, 2]],
    boxes: [
      [9, 'atlas', 3], [8, 'poetry', 2], [11, 'comics', 2],
      [3, 'signs', 3], [2, 'stamps', 1], [1, 'papers', 1],
      [0, 'books', 3], [12, 'labels', 1], [14, 'case', 2], [15, 'lamp', 2]
    ]
  },
  {
    title: ['세 세대의 마지막 상자', 'Three generations of keepsakes'],
    tip: ['차양 세 곳과 좁은 마당이 있어요. 높은 창과 낮은 창을 한 번에 들러 보세요.',
      'Three awnings and a small yard. Try linking a high window with a low one.'],
    range: 2, slots: 5, yard: 1, target: 62,
    walls: [6, 9], gates: [[4, 2], [11, 1], [14, 3]],
    boxes: [
      [0, 'board', 3], [12, 'radio', 2], [3, 'quilts', 3],
      [7, 'kettle', 2], [1, 'album', 2], [5, 'clock', 2],
      [2, 'frames', 2], [10, 'pillow', 1], [8, 'cups', 1], [15, 'toys', 1]
    ]
  }
];

export function stage(level, night = false) {
  if (!Number.isInteger(level) || !scenes[level]) throw new RangeError('Unknown lift level');
  const s = scenes[level];
  const scene = { night: false, gusts: [],
    ...s,
    level,
    boxes: s.boxes.map(([cell, key, size], id) => ({ id, cell, name: goods[key], size }))
  };
  return night ? atNight(scene) : scene;
}
