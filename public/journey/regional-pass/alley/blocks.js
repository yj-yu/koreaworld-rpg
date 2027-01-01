// Five steps across a fictional alley. A perch (1) leads to a wall (2).
// Socks can drop down freely, but can only climb one level per move.
export const blocks = [
  {
    title:['세탁소 앞','Outside the laundry'],
    clue:['햇살 세 곳을 밟고 밥그릇을 찾아가세요.','Find three sunny spots and reach the bowl.'],
    plan:[
      'S.*..',
      '.##.#',
      '.#*.#',
      '....#',
      '*.#.B'
    ]
  },
  {
    title:['낮은 담장','The low wall'],
    clue:['실외기에서 담장 위로 올라가 보세요.','Climb from an outdoor unit onto the wall.'],
    plan:[
      'S#.*.',
      '.#1#.',
      '*122.',
      '.###*',
      '..#B.'
    ]
  },
  {
    title:['장독대 뒤','Behind the jars'],
    clue:['담장에서 바로 뛰어내려도 돼요. 돌아올 때는 발판이 필요해요.',
      'Drop straight down from a wall. You will need a step to get back up.'],
    plan:[
      '*1##B',
      '#22#.',
      'S121*',
      '##2#.',
      '*.1#.'
    ]
  },
  {
    title:['빨랫줄 그림자','Laundry line shadows'],
    clue:['줄무늬 햇살은 한 걸음마다 켜졌다 꺼져요. 그 자리에서 기다려도 돼요.',
      'Striped sunlight switches each step. Wait in place to catch it.'],
    plan:[
      'S.a#B',
      '#.#1.',
      '*.12.',
      '.#.#.',
      '.b...'
    ]
  },
  {
    title:['비 갠 시장','After the rain'],
    clue:['웅덩이를 밟으면 몸을 털며 한 박자 더 써요.',
      'Shake off wet paws after a puddle. That costs an extra beat.'],
    plan:[
      'a~.1S',
      '.#.##',
      '1#~.b',
      '2##~.',
      '*.1.B'
    ]
  },
  {
    title:['접이식 좌판','Folding stalls'],
    clue:['종이 상자는 떠나면 접혀요. 건너기 전에 돌아갈 길을 살펴보세요.',
      'Cardboard folds behind you. Check your way back before stepping on it.'],
    plan:[
      '*.+.S',
      '.##+.',
      '.+*.#',
      '.##1#',
      'B.21*'
    ]
  },
  {
    title:['차양 아래','Under the awning'],
    clue:['건너기 전에 빛이 드는 때를 맞춰 보세요.',
      'Time the sunlight before you cross.'],
    plan:[
      'S..#a',
      '.#+#1',
      'b#122',
      '.#.#.',
      '*.+.B'
    ]
  },
  {
    title:['계단 골목','The stepped lane'],
    clue:['높은 길과 낮은 길이 만나는 곳에서 빛을 기다리세요.',
      'Wait for the light where the high and low paths meet.'],
    plan:[
      'B.b1*',
      '.##2#',
      '~+.2.',
      '.#1#.',
      'a#.1S'
    ]
  },
  {
    title:['기와집 저녁','At the tiled house'],
    clue:['마지막 골목에는 지름길이 두 개예요. 둘 다 남겨 둘 수 있을까요?',
      'Two shortcuts in this last alley. Can you keep both intact?'],
    plan:[
      'a.1.B',
      '~#2#.',
      '.+2+b',
      '.#1#.',
      '*..~S'
    ]
  }
];
