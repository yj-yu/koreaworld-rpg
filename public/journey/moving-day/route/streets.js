// These are puzzle streets, never driving directions. Every minute is a
// turn in the puzzle. Dots are streets, # is a construction site.
// S start, H home, K key, P parking pass, B speed bump, G periodic gate,
// C cushion shop, A workshop, T timed delivery. Arrows constrain exits.
export const streets = [
  {
    title: ['빵집 뒷길', 'The bakery lane'],
    brief: ['관리실에서 열쇠를 받아 안뜰까지 갑니다.',
      'Collect the key at the office on your way to the courtyard.'],
    map: [
      'S..#H',
      '.#.#.',
      '.K...',
      '...#.'
    ],
    period: 1, opening: 0, padding: 0
  },
  {
    title: ['암실 앞 골목', 'The darkroom lane'],
    brief: ['암실 앞은 일방통행이에요. 주차증도 챙겨 주세요.',
      'Traffic by the darkroom goes one way. Bring the parking pass too.'],
    map: [
      'S.>.P',
      '.#.#v',
      'K.<..',
      '.###.',
      '....H'
    ],
    period: 1, opening: 0, padding: 0
  },
  {
    title: ['온실 옆 비탈', 'By the greenhouse'],
    brief: ['화분이 흔들리지 않게 포장점에서 완충재를 받아요.',
      'Pick up padding so the pots stay upright over the bump.'],
    map: [
      'S..#K.',
      '.#C#..',
      '..B..#',
      '.#.#.H',
      '..P#..'
    ],
    period: 1, opening: 0, padding: 0
  },
  {
    title: ['공방 지하도', 'The pottery underpass'],
    brief: ['차단기는 세 분마다 열립니다. 찻잔은 턱을 지날 때마다 완충재를 하나 써요.',
      'The gate opens every three minutes. Each bump costs the teacups one pad.'],
    map: [
      'S.K#.P',
      '.#G#..',
      'C...B.',
      '##.#.#',
      'A..#.H'
    ],
    period: 3, opening: 0, padding: 0
  },
  {
    title: ['두 개의 현관', 'Two front doors'],
    brief: ['남매의 책상 부품을 찾으러 작업장에도 들러 주세요.',
      'Stop at the workshop for parts for the siblings’ desks.'],
    map: [
      'S..#K.',
      '.#G..v',
      '.P.##.',
      '#.B..A',
      'C.#.#.',
      '..<..H'
    ],
    period: 4, opening: 2, padding: 1
  },
  {
    title: ['단춧가게 마감', 'The button shop closes'],
    brief: ['가게가 문을 닫기 전에 단추 꾸러미부터 받아야 해요.',
      'Collect the bundle of buttons before the shop closes.'],
    map: [
      'S..#..K',
      '.#G..#.',
      '.C#T...',
      '..B.##G',
      'P.#.A.H'
    ],
    period: 3, opening: 1, padding: 1, deadline: 7
  },
  {
    title: ['골목 책 시장', 'The book market'],
    brief: ['방수 종이를 제시간에 받고, 시장 안쪽 일방통행을 살펴요.',
      'Gather waterproof paper in time and watch the market’s one-way lanes.'],
    map: [
      'S..#P..',
      'v#C#.#K',
      '.BG..#.',
      '.#.#B..',
      'T.>.A#G',
      '##...#H'
    ],
    period: 4, opening: 1, padding: 1, deadline: 8
  },
  {
    title: ['마지막 식탁', 'The last table'],
    brief: ['대가족이 모이기 전에 식탁 다리를 찾고 열쇠와 주차증까지 챙겨요.',
      'Before the family gathers, get the table legs, the key and the parking pass.'],
    map: [
      'K..#..P',
      '.#B.G#.',
      '..#.#..',
      'C.GT.BH',
      '.##.#.#',
      'S.>.#.A',
      '...#...'
    ],
    period: 5, opening: 2, padding: 1, deadline: 9
  }
];

export const signs = {
  S: ['출발지', 'Start'],
  H: ['새집', 'New home'],
  K: ['열쇠', 'Key'],
  P: ['주차증', 'Permit'],
  B: ['과속방지턱', 'Bump'],
  G: ['차단기', 'Gate'],
  C: ['완충재 두 개', 'Two pads'],
  A: ['작업장', 'Workshop'],
  T: ['마감 전 수령', 'Timed pickup'],
  '.': ['도로', 'Street'],
  '#': ['공사 중', 'Roadworks'],
  '>': ['오른쪽 일방통행', 'Right only'],
  '<': ['왼쪽 일방통행', 'Left only'],
  v: ['아래쪽 일방통행', 'Down only']
};

export const badges = {
  S:'S', H:'⌂', K:'K', P:'P', B:'∿', G:'Ⅱ', C:'+2', A:'A', T:'T',
  '.':'', '#':'▨', '>':'→', '<':'←', v:'↓'
};
