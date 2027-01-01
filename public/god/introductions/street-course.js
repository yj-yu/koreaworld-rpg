// Fictional 500 m corridor. All dimensions, offsets, sight lines and
// characters are authored estimates. A signal design rate is not a claim
// about how fast a child, an older person or a wheelchair user moves.
export const sources = [
  ['https://news.seoul.go.kr/traffic/archives/12356', '서울시 보행진입시간', 'Seoul entry allowance'],
  ['https://news.seoul.go.kr/traffic/archives/512963', '서울시 보행신호 연장', 'Seoul extended timings'],
];
export const walkers = [
  {
    name: ['여섯 살 유나와 보호자', 'Yuna, six, with a carer'],
    voice: ['키 큰 화분에 가려서 건너편이 안 보여요. 모퉁이가 잘 보이는 길로 가요.',
      'Those planters hide the other side. Let’s take the corner with a clear view.'],
    eye: 105, pace: 8, avoid: ['screen'],
  },
  {
    name: ['무릎을 쉬어 가는 동식', 'Dongsik, resting his knee'],
    voice: ['오르내리는 길 대신 평평한 길을 고를래요. 긴 횡단보도는 여유 있게 건너고 싶어요.',
      'I prefer a level path and plenty of time on long crossings.'],
    eye: 154, pace: 7, avoid: ['steps', 'slope'],
  },
  {
    name: ['휠체어로 이동하는 수빈', 'Subin, using a wheelchair'],
    voice: ['턱이 없는 길로 갈게요. 골목에 짐이 쌓여 있으면 돌아야 해요.',
      'Let’s use the flush entrances. If deliveries block the lane, I need a different route.'],
    eye: 121, pace: 10, avoid: ['steps', 'kerb', 'boxes'],
  },
];

export const nodes = [
  ['솔빛역', 'Solbit station'], ['꽃집', 'Florist'], ['책방', 'Bookshop'],
  ['마을회관', 'Community hall'], ['약국', 'Pharmacy'], ['솔빛병원', 'Solbit hospital'],
];

export const works = {
  steps: { cost: 2, title: ['두 계단 옆에 평탄한 통로', 'Level bypass beside the steps'] },
  screen: { cost: 1, title: ['화분 위치 옮기기', 'Move the planters'] },
  light: { cost: 2, title: ['큰길 보행 시간 늘리기', 'Extend the main crossing'] },
  slope: { cost: 2, title: ['경사진 마당 옆 평지 개방', 'Open the level courtyard'] },
  boxes: { cost: 1, title: ['짐 놓는 공간 따로 마련', 'Set aside a delivery bay'] },
  kerb: { cost: 1, title: ['정문 턱 낮추기', 'Make the main gate flush'] },
  second: { cost: 2, title: ['병원 앞 보행 시간 늘리기', 'Extend the hospital crossing'] },
};

export const details = {
  steps: ['돌계단 두 칸, 높이 각 14 cm 추정', 'Two steps, about 14 cm each'],
  screen: ['모퉁이 화분 높이 115 cm 추정', 'Corner planter about 115 cm high'],
  light: ['큰길 한 번에 건너기', 'Main road in one crossing'],
  slope: ['오르막이 이어지는 마당', 'Courtyard on a continuous incline'],
  boxes: ['배달 상자가 통로를 좁힘', 'Delivery crates narrow the lane'],
  kerb: ['정문 앞 턱 약 9 cm 추정', 'Main entrance lip about 9 cm high'],
  second: ['병원 앞 한 번에 건너기', 'Hospital road in one crossing'],
};

function lane(name, metres, obstacle = null, signals = [], delay = 0) {
  return { name, metres, obstacle, signals, delay };
}
// Distances include crossing lengths. The signal starts at the beginning
// of this link. A split crossing has an independent second green phase.
const signal = (width, rate, period, offset) => ({ width, rate, period, offset });
export const streets = [
  [
    lane(['역 앞 지름길', 'Station shortcut'], 82, 'steps'),
    lane(['승강기 출구', 'Lift exit'], 88, null, [], 24),
    lane(['광장 둘레길', 'Plaza path'], 113),
  ],
  [
    lane(['꽃집 모퉁이', 'Florist corner'], 92, 'screen'),
    lane(['버스 정류장 옆', 'Bus stop path'], 108),
    lane(['아케이드 안쪽', 'Inside the arcade'], 96, null, [], 9),
  ],
  [
    lane(['대로 횡단보도', 'Boulevard'], 124, 'light', [signal(32, 10, 90, 20)]),
    lane(['중앙섬 경유', 'Via the refuge'], 132, null, [signal(16, 7, 55, 11), signal(16, 7, 55, 39)]),
    lane(['공원 건널목', 'Park crossing'], 167, null, [signal(20, 7, 65, 5)]),
  ],
  [
    lane(['회관 마당', 'Hall courtyard'], 105, 'slope'),
    lane(['상가 뒷길', 'Market lane'], 109, 'boxes'),
    lane(['놀이터 산책로', 'Playground walk'], 133),
  ],
  [
    lane(['병원 정문', 'Hospital gate'], 97, 'kerb', [signal(14, 7, 60, 16)]),
    lane(['외래동 입구', 'Outpatient wing'], 102, 'second', [signal(24, 10, 85, 32)]),
    lane(['정원 연결로', 'Garden link'], 132, null, [signal(12, 7, 50, 0)]),
  ],
];

export const inspectionSeconds = 12;
export const budget = 4;
export const validSide = side => Number.isInteger(side) && side >= 0 && side < walkers.length;
export const validLane = i => Number.isInteger(i) && i >= 0 && i < 3;
export const estimate = (metres, pace) => Math.ceil(metres * 10 / pace);

export function crossing(signal, pace, at, extended = false) {
  const { width, rate, period, offset } = signal;
  const green = 7 + estimate(width, extended ? 7 : rate);
  const need = estimate(width, pace);
  const phase = ((at - offset) % period + period) % period;
  // Reserve complete crossings only. A person can enter during the
  // initial seven seconds if enough time remains. Never suggest rushing.
  if (need > green) return { width, green, need, phase, possible: false };
  const wait = phase < 7 && phase + need <= green ? 0 : period - phase;
  return { width, green, need, phase, possible: true, wait, arrival: at + wait + need };
}

export function inspect(person, street, at, built) {
  const fixed = built.has(street.obstacle);
  const blocked = !fixed && person.avoid.includes(street.obstacle);
  let time = at + street.delay, metres = street.metres, waiting = street.delay;
  const lights = [];
  for (const s of street.signals) {
    const light = crossing(s, person.pace, time, fixed);
    lights.push(light);
    if (!light.possible) return { open: false, lights, fixed, blocked };
    time = light.arrival;
    waiting += light.wait;
    metres -= s.width;
  }
  return { open: !blocked, lights, fixed, blocked, waiting, arrival: time + estimate(metres, person.pace) };
}
