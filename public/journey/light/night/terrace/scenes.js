// Artwork is read from top to bottom. A # denotes opaque paper. The
// center of each bottom row is attached to a transparent mount.
export const pieces = {
  shop: {
    name: ['꽃 가게', 'Flower shop'],
    rows: ['.#...', '.###.', '#####', '##..#', '#####']
  },
  arch: {
    name: ['돌문', 'Stone gate'],
    rows: ['.###.', '#####', '##.##', '#...#', '#...#']
  },
  pine: {
    name: ['소나무', 'Pine'],
    rows: ['..#..', '.###.', '..##.', '#####', '..#..']
  },
  tower: {
    name: ['옥탑방', 'Rooftop room'],
    rows: ['...#.', '.###.', '.#.#.', '.###.', '.#.#.']
  },
  market: {
    name: ['천막 가게', 'Market tent'],
    rows: ['.###.', '#####', '.#.#.', '.###.']
  },
  sign: {
    name: ['골목 간판', 'Lane sign'],
    rows: ['.#...', '.####', '.#..#', '.####', '.#...']
  },
  tram: {
    name: ['전차', 'Tram'],
    rows: ['..##.', '####.', '#.#.#', '#####', '.#.#.']
  },
  bridge: {
    name: ['나무 다리', 'Footbridge'],
    rows: ['#...#', '#####', '.#.#.']
  },
  boat: {
    name: ['돛배', 'Sailboat'],
    rows: ['..#..', '..##.', '..###', '#####', '.###.']
  },
  bird: {
    name: ['해오라기', 'Night heron'],
    rows: ['#...#', '.###.', '..##.']
  },
  cloud: {
    name: ['조각구름', 'Cloud'],
    rows: ['.##..', '#####']
  }
};

export const scenes = [
  {
    letter: ['개관을 앞둔 서울의 가상 전시장, 노을마당. 입구에 한 장의 엽서가 도착했어요. “돌문을 지나면 꽃 가게가 보여요. 그 옆 소나무도 꼭 그려 주세요.”',
      'A postcard arrives at Sunset Yard, a fictional exhibition in Seoul. “Past the stone gate is a flower shop. Please include the pine beside it.”'],
    lesson: ['종이 하나와 걸쇠 하나를 고르세요. 미리 보기에서 빈 점이 줄면 걸어 보세요. 세 자리를 모두 채워요.',
      'Choose a cutout and a hook. Check if the preview leaves fewer hollow dots, then hang it. Fill all three hooks.'],
    ending: ['막 아래 작은 틈으로 빛이 새어 나와요. 첫 손님이 엽서에 그린 문과 똑같아요.',
      'A little light slips through the gate, just as it did on the postcard.'],
    hours: [14],
    pieces: ['shop', 'tower', 'pine', 'arch'],
    hooks: [[4, 1, .5], [9, 3, 1], [15, 4, 1.5]],
    casting: [4, 1, 3], flip: false
  },
  {
    letter: ['시장 상인들이 두 번째 엽서를 보내 왔어요. “우리 간판은 늘 지붕 왼쪽에 걸려요. 글씨를 떼고 윤곽만 남겨도 알아볼 수 있을까요?”',
      'The market traders send a second card. “Our sign always hangs to the left of the roof. Could you recognize it just by its outline?”'],
    lesson: ['뒤집으면 종이의 왼쪽과 오른쪽만 바뀌어요. 작은 틈의 위치로 종이 방향을 찾아요.',
      'Turning a sheet over exchanges its left and right edges. Use the little openings to identify which way it faces.'],
    ending: ['시장의 차양과 간판 사이로 가느다란 빛이 들어와요. 아래층에서 천막 펴는 소리가 들려요.',
      'A strip of sunlight separates the sign and awning. Downstairs someone unfolds a market tent.'],
    hours: [14.5],
    pieces: ['market', 'shop', 'tower', 'pine', 'sign', 'arch'],
    hooks: [[3, 1, .5], [8, 3, 1.5], [12, 2, 1], [17, 4, 2]],
    casting: [-5, 1, -2, 3], flip: true
  },
  {
    letter: ['강변에 살던 관람객이 전차와 배를 기억해요. “강을 건너던 동안 구름도 나를 따라왔어요.” 두 차례의 시연에서 구름이 다리를 따라가게 해 주세요.',
      'A riverside visitor remembers the tram and boat. “A cloud followed me across the bridge.” Let the cloud follow the bridge through two showings.'],
    lesson: ['막에서 멀리 걸수록 해가 움직일 때 그림자가 더 멀리 가요. 두 시각의 점과 엑스를 한 배치로 없애세요.',
      'A sheet farther from the screen shifts more as the sun moves. Clear dots and crosses at both times with one layout.'],
    ending: ['두 번째 시연이 끝나요. 구름이 다리를 먼저 건너고, 전차는 강변에 머물렀어요.',
      'The second showing ends. The cloud crosses first while the tram stays on the bank.'],
    hours: [15, 15.5],
    pieces: ['tower', 'cloud', 'bridge', 'tram', 'arch', 'boat', 'sign'],
    hooks: [[2, 1, .5], [6, 2, 1], [11, 2, 1.5], [14, 3, 2], [11, 8, 1.75]],
    casting: [1, -4, 3, -6, 2], flip: true
  },
  {
    letter: ['마지막 주문은 옥상 안내원의 것이에요. “불을 켜기 전 해오라기가 우리 지붕 위를 지나게 해 주세요.” 앞서 찍은 두 리허설과 마지막 햇살을 함께 맞춰요.',
      'The rooftop guide has one last request. “Before the lamps come on, let a night heron fly over our roofs.” Match both rehearsal images and the last sunlight.'],
    lesson: ['종이 여섯 장이 겹쳐요. 햇빛 자리의 엑스는 다른 종이로 가릴 수 없어요. 높은 걸쇠와 낮은 걸쇠를 나눠 살펴보세요.',
      'Six cutouts overlap. Another sheet cannot undo a cross in a sunlit cell. Examine the high and low hooks separately.'],
    ending: ['해오라기의 날개가 옥상 끝을 지나가요. 안내원이 막을 걷고 계단 아래로 야간 전시의 첫 불빛을 보냅니다.',
      'The wing tips pass over the roof. The guide raises the screen and sends the first light of the night exhibition down the stairwell.'],
    hours: [14.5, 15.5, 16],
    pieces: ['pine', 'tower', 'bird', 'market', 'arch', 'shop', 'tram', 'cloud'],
    hooks: [[2, 1, .5], [5, 2, 1], [10, 4, 2], [15, 2, 1], [16, 3, 1.5], [9, 9, 2]],
    casting: [-1, -6, 5, 4, -2, -3], flip: true
  }
];
