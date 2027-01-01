import { titles } from './titles.js';

// One tick is 30 seconds. Stops A, B and C have arrival groups written
// as [tick, people, destination index]. Destination defaults to D.
// A fleet row is [slot, seats, ready delay, delay AB, delay BC, delay CD].
// All numbers are authored for play and do not describe a real service.
const routes = [
  {
    route: '01',
    start: [6, 0],
    stops: [
      ['새벽동', 'Dawn'], ['빵집 앞', 'Bakery'], ['은행나무', 'Ginkgo'], ['아침역', 'Daybreak']
    ],
    brief: ['두 번째 차가 일찍 와요. 종점에서 첫차와 너무 가까워지지 않도록 기다려 보세요.',
      'The second bus is early. Hold it so it does not catch the first at the terminal.'],
    base: [2, 2, 2], pad: 0, crowd: 9, tokens: 0, gap: [2, 4], wait: 4, budget: 6,
    fleet: [[0, 10], [1, 10], [5, 10], [8, 10]],
    queues: [
      [[0, 3, 2], [1, 2], [3, 3], [6, 1], [8, 2]],
      [[1, 2], [4, 2], [6, 1], [9, 3]],
      [[3, 2], [7, 1], [9, 1], [12, 2]]
    ]
  },
  {
    route: '12',
    start: [8, 30],
    stops: [
      ['버들길', 'Willow'], ['장터', 'Market'], ['햇살길', 'Sun Lane'], ['남문', 'South Gate']
    ],
    brief: ['시장에서 많이 타요. 장터에 내릴 승객이 많은 차가 언제 오는지 살펴보세요.',
      'Market queues fill quickly. Watch which buses free seats at the market.'],
    base: [2, 3, 2], pad: 1, crowd: 6, tokens: 0, gap: [2, 4], wait: 5, budget: 7,
    fleet: [[0, 9], [3, 11, 0, 1], [6, 9], [9, 10], [12, 10]],
    queues: [
      [[0, 4, 1], [1, 3], [3, 2], [5, 4, 2], [8, 3], [10, 2, 1], [12, 1]],
      [[1, 3], [3, 4, 2], [5, 2], [7, 4], [10, 2], [12, 3]],
      [[5, 2], [9, 3], [12, 1], [15, 3], [17, 2]]
    ]
  },
  {
    route: '23',
    start: [16, 10],
    stops: [
      ['서쪽문', 'West Gate'], ['운동장', 'Field'], ['구름길', 'Cloud Lane'], ['수영장', 'Pool']
    ],
    brief: ['운동장을 지난 뒤 우선 신호를 한 번 쓸 수 있어요. 마지막 차를 기다리는 사람도 확인하세요.',
      'One signal pass is available after the field. Remember the last passengers.'],
    base: [3, 2, 2], pad: 1, crowd: 6, tokens: 1, gap: [2, 4], wait: 5, budget: 7,
    fleet: [[0, 10], [3, 10], [6, 11, 0, 0, 2], [9, 12], [12, 10]],
    queues: [
      [[0, 2], [2, 3, 1], [4, 1], [6, 5, 2], [8, 2], [12, 3]],
      [[2, 2], [5, 5], [7, 2, 2], [10, 7], [14, 3]],
      [[5, 2], [8, 3], [12, 2], [15, 3], [19, 2]]
    ]
  },
  {
    route: '34',
    start: [11, 42],
    stops: [
      ['동쪽숲', 'East Wood'], ['돌다리', 'Stone Bridge'], ['나루터', 'Ferry'], ['환승역', 'Junction']
    ],
    brief: ['나루터에서 내려야 빈자리가 생겨요. 다리를 늦게 건너는 두 차의 도착 간격을 조절하세요.',
      'Seats free up at the ferry. Space the two delayed bridge crossings apart.'],
    base: [2, 4, 3], pad: 1, crowd: 7, tokens: 2, gap: [2, 4], wait: 4, budget: 7,
    fleet: [[0, 11], [3, 10, 1], [6, 12], [9, 12, 0, 0, 2], [12, 10], [15, 11]],
    queues: [
      [[0, 5, 2], [2, 2], [4, 4, 1], [6, 3], [9, 6, 2], [12, 2], [14, 4]],
      [[2, 3], [5, 4], [7, 4], [10, 3], [12, 4, 2], [16, 2]],
      [[6, 4], [8, 2], [12, 5], [15, 4], [19, 3], [22, 3]]
    ]
  },
  {
    route: '45',
    start: [22, 50],
    stops: [
      ['공방', 'Workshop'], ['창고 앞', 'Warehouse'], ['밤거리', 'Night Lane'], ['별빛역', 'Starlight']
    ],
    brief: ['교대조가 한꺼번에 나와요. 줄을 나눠 태울 때 뒷차의 혼잡 시간도 계산하세요.',
      'Workers arrive in bursts. Splitting a queue can slow down the following bus.'],
    base: [3, 3, 2], pad: 1, crowd: 6, tokens: 2, gap: [2, 4], wait: 5, budget: 8,
    fleet: [[0, 10, 0, 1], [3, 12], [6, 10], [9, 13, 1, 1], [12, 10], [15, 11]],
    queues: [
      [[0, 4, 2], [2, 7, 1], [5, 2], [8, 6, 2], [11, 5], [14, 3]],
      [[3, 4, 2], [5, 6], [9, 3], [11, 4], [14, 6, 2], [18, 4]],
      [[6, 3], [8, 3], [13, 2], [16, 3], [19, 2], [22, 3]]
    ]
  },
  {
    route: '56',
    start: [14, 55],
    stops: [
      ['참새길', 'Sparrow'], ['첫 학교', 'First School'], ['둘째 학교', 'Second School'], ['도서관', 'Library']
    ],
    brief: ['두 학교가 다른 시각에 끝나요. 만원으로 지나치면 다음 차까지 기다려야 해요.',
      'The schools finish at different times. A full bus leaves riders for the next one.'],
    base: [2, 3, 2], pad: 1, crowd: 7, tokens: 2, gap: [2, 4], wait: 5, budget: 9,
    fleet: [[0, 9], [3, 11], [6, 12, 1], [9, 12], [12, 10, 0, 1], [15, 13], [18, 11]],
    queues: [
      [[0, 2, 1], [1, 2], [4, 4], [6, 2, 1], [10, 3, 2], [13, 4], [18, 3]],
      [[2, 3], [4, 7, 2], [7, 6], [9, 3], [12, 6, 2], [15, 4], [20, 2]],
      [[6, 3], [9, 6], [12, 3], [15, 5], [18, 3], [20, 5], [24, 4]]
    ]
  },
  {
    route: '67',
    start: [20, 55],
    stops: [
      ['극장', 'Theatre'], ['악기점', 'Music Shop'], ['분수대', 'Fountain'], ['북문', 'North Gate']
    ],
    brief: ['공연 뒤에 빈 차가 먼저 도착해요. 첫 두 대를 언제 보낼지에 따라 뒷줄이 달라져요.',
      'Empty buses arrive as the show ends. The first two departures shape the remaining queue.'],
    base: [2, 2, 3], pad: 1, crowd: 6, tokens: 2, gap: [2, 4], wait: 5, budget: 9,
    fleet: [[0, 11], [2, 12, 0, 0, 1], [5, 13], [8, 10], [11, 12, 0, 1], [14, 12], [17, 12]],
    queues: [
      [[1, 8, 2], [2, 4], [4, 8, 1], [6, 4], [9, 5, 2], [12, 4], [14, 2], [18, 3]],
      [[2, 2], [5, 3], [7, 5], [9, 2, 2], [12, 3], [15, 4], [19, 2]],
      [[4, 4], [7, 4], [10, 3], [14, 4], [17, 5], [21, 4]]
    ]
  },
  {
    route: '78',
    start: [23, 51],
    stops: [
      ['강변', 'Riverside'], ['야시장', 'Night Market'], ['달빛길', 'Moon Lane'], ['작은역', 'Little Station']
    ],
    brief: ['자정이 지나도 줄은 이어져요. 강변에서 막히는 차와 야시장이 붐비는 때가 겹쳐요.',
      'Queues continue past midnight. Riverside delays coincide with the market rush.'],
    base: [3, 3, 3], pad: 1, crowd: 7, tokens: 3, gap: [2, 4], wait: 5, budget: 10,
    fleet: [
      [0, 11], [3, 11, 0, 2], [6, 12], [9, 13], [12, 12, 1, 0, 1],
      [15, 11], [18, 12], [21, 12, 0, 1]
    ],
    queues: [
      [[0, 5, 1], [1, 3], [3, 3, 2], [7, 6, 1], [9, 4], [12, 5, 2], [15, 2], [18, 6, 1], [21, 4]],
      [[3, 4], [6, 6], [9, 4], [12, 6, 2], [15, 4], [18, 5], [20, 3], [24, 4]],
      [[6, 4], [9, 2], [13, 4], [15, 3], [18, 5], [22, 3], [25, 4], [29, 4]]
    ]
  }
];

export function scenario(level, hold = false) {
  if (!Number.isInteger(level) || !routes[level]) throw new RangeError('Unknown dispatch shift');
  const card = routes[level];
  const passengers = card.queues.map(groups => groups.flatMap(([tick, count, to = 3]) =>
    Array.from({length: count}, () => ({tick, to}))));
  const total = passengers.reduce((sum, queue) => sum + queue.length, 0);
  return { ...card, passengers, total, level, hold, title: titles[level] };
}
