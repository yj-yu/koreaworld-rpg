// Design exercises. Five metres per link. Times are model parameters,
// not walking recommendations or surveyed accessibility information.
// Uppercase letters are entrances, lowercase letters the matching bays.
// Digits are unbuilt sites. A low-cost stair or step-free deck fits each.
function rider(id,label,pace,at,due,flat=false,connection=false) {
  return {id,label,pace,at,due,flat,connection};
}

export const sites = [
  {
    map:[
      'A..1..a',
      '.##.##.',
      '..#.#..',
      '.##.##.',
      'B..2..b'
    ],
    budget:3,
    riders:[
      rider('A',['아침 신문', 'Morning paper'],4,0,33),
      rider('B',['유모차', 'Pram'],5,0,39,true)
    ],
    note:['두 통로가 모두 끊겼어요. 유모차가 지나는 통로에는 평탄한 발판이 필요합니다.',
      'Both paths have a gap. The pram needs a level deck.'],
    lesson:['가운데 길을 함께 쓸 수도 있어요. 더 적은 재료로 둘 다 제시간에 닿을 수 있을까요?',
      'Both people can use the centre path. Can a smaller build get them there on time?']
  },
  {
    map:[
      'A..1..b',
      '.#.#.#.',
      '.#..^#.',
      '#.2#3.#',
      '.#...#.',
      'B..4..a'
    ],
    budget:4,
    riders:[
      rider('A',['악기 수레', 'Instrument cart'],4,0,56,true,true),
      rider('B',['반납할 책', 'Library books'],3,7,41)
    ],
    note:['두 승객의 행선지가 반대편에 있습니다. 수레를 끄는 승객의 다음 차는 기다리지 않아요.',
      'The bays are on opposite sides. The connection for the cart leaves on a fixed clock.'],
    lesson:['입구 대신 목적지 색을 따라가면 길을 공유할 곳이 보입니다.',
      'Follow the bay colours back to spot paths the travellers can share.']
  },
  {
    map:[
      'A..~1..a',
      '.##.##..',
      '..2..#..',
      '##.#3##.',
      'B..#..~b',
      '..4..#..'
    ],
    budget:4,
    signal:{cycle:24,open:10,offset:8},
    riders:[
      rider('A',['우편 가방', 'Mail bag'],4,0,29),
      rider('B',['바퀴 달린 장바구니', 'Shopping trolley'],5,2,66,true,true)
    ],
    note:['물결무늬는 횡단보도입니다. 초록불이 끝나기 전 건널 시간이 남아야 진입합니다.',
      'Waves mark crossings. A traveller enters only if there is enough green time left to cross.'],
    lesson:['걸음 수가 같은 길도 초록불을 만나는 순간에 따라 도착이 달라져요.',
      'Equal-length paths can arrive at different times because of the signal phase.']
  },
  {
    map:[
      'A..1.##b',
      '.##.#...',
      '..^.2.#.',
      '.##.#.3.',
      '.#4.#.#.',
      'B..#..5a'
    ],
    budget:5,
    riders:[
      rider('A',['소품 상자', 'Props case'],4,1,56),
      rider('B',['접이식 자전거', 'Folding bike'],4,0,62,true,true)
    ],
    note:['자전거는 평탄한 길을 따라갑니다. 끊긴 구간을 다 잇지 않아도 돼요.',
      'The bike needs a step-free path. You can leave some gaps closed.'],
    lesson:['짧은 계단이 우회로가 되는 사람과 그렇지 않은 사람의 도착을 대조해 보세요.',
      'Compare who benefits from the stair shortcut and who needs the longer path.']
  },
  {
    map:[
      'A.1.#..a',
      '.##...#.',
      'B.2.#3.b',
      '##.#.##.',
      '..4..5..',
      'C..##..c'
    ],
    budget:6,
    riders:[
      rider('A',['군밤 한 봉지', 'Chestnuts'],4,0,47),
      rider('B',['접은 좌판', 'Folded stall'],5,0,55,true,true),
      rider('C',['빈 수레', 'Empty cart'],4,6,58,true)
    ],
    note:['세 승강장에 임시 통로를 엽니다. 노점 사이 막힌 칸으로는 통과할 수 없어요.',
      'Open paths to three temporary bays. Closed stalls block the square.'],
    lesson:['사람마다 길을 따로 놓는 대신 여러 사람이 합류하는 지점을 찾아보세요.',
      'Look for a useful junction before building a separate path for each traveller.']
  },
  {
    map:[
      'A.1..=..a',
      '.##.#.##.',
      '..2.3....',
      '.##.###..',
      'B..^.4..b',
      '.##.##.#.',
      '..5..6...'
    ],
    budget:5,
    lift:{cycle:28,offset:7,ride:9},
    riders:[
      rider('A',['여행 가방', 'Suitcase'],4,1,53,true,true),
      rider('B',['수영 가방', 'Swim bag'],4,12,55)
    ],
    note:['승강기 칸에 들어가면 다음 출발까지 기다립니다. 평지로 돌아가는 편이 빠를 수도 있어요.',
      'At the lift, wait for the next cabin. A longer level path can be quicker.'],
    lesson:['승강기를 놓치기 전후의 대기 시간을 이동 기록에서 확인하세요.',
      'Check the journey log for the cost of just missing a lift.']
  },
  {
    map:[
      'A..1..#..b',
      '.##.###.#.',
      '..2.~..3..',
      '.##.#.#.#.',
      'B..4.#..5a',
      '##.#...##.',
      'C....6...c'
    ],
    budget:6,
    signal:{cycle:30,open:12,offset:14},
    riders:[
      rider('A',['퇴근 도장', 'Clock-out slip'],3,13,62,false,true),
      rider('B',['바퀴 달린 공구함', 'Tool trolley'],4,0,58,true),
      rider('C',['꽃 한 다발', 'Bouquet'],4,8,47,false,true)
    ],
    note:['입구를 바꿔 건너가는 두 사람과 곧장 가려는 한 사람의 시간을 맞춰 보세요.',
      'Two travellers need to cross over. A third has a straight connection.'],
    lesson:['신호를 거치지 않는 통로와 계단이 없는 통로가 겹치는 곳을 살펴보세요.',
      'Find a stretch that avoids both stairs and signals.']
  },
  {
    map:[
      'A.#..~#..c',
      '..1.#.4...',
      '..#...#^..',
      'B.2.#=5..b',
      '.##..##.#.',
      '..3.#.6...',
      'C.#.~.#..a'
    ],
    budget:6,
    signal:{cycle:25,open:11,offset:3},
    lift:{cycle:30,offset:6,ride:8},
    riders:[
      rider('A',['야근 도시락', 'Late shift meal'],4,4,72),
      rider('B',['카메라 수레', 'Camera cart'],4,0,52,true,true),
      rider('C',['막차 승차권', 'Last bus ticket'],3,15,60,false,true)
    ],
    note:['세 노선이 엇갈립니다. 신호와 승강기를 함께 고려해 마지막 환승을 설계하세요.',
      'The routes cross. Plan the last connection around the lift and lights.'],
    lesson:['남은 재료가 없어도 이미 놓은 통로를 거두고 다른 자리를 시험할 수 있어요.',
      'Out of material? Reclaim a link and try a different crossing.']
  }
];
