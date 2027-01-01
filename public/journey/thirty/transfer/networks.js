// Fictional timetables, not live route advice. Every time is an integer
// offset from the bus's undelayed arrival at the first transfer stop.
// A drawing coordinate never determines a distance or travel time.
const stop = (name, x, y, below = false) => ({ name, x, y, below });
const ride = (from, to, line, departures, duration, access, options = {}) =>
  ({ from, to, line, departures, duration, access, ...options });
const walk = (from, to, metres, duration, stairs = false) =>
  ({ from, to, line: 'W', departures: [], duration, metres, stairs, access: 0 });
const person = (start, goal, deadline, metres, rides, options = {}) =>
  ({ start, goal, deadline, metres, rides, delay: true, offset: 0, ...options });

const boards = [
  {
    origin: '06:40:00',
    story: ['온실 문이 열리기 전에 묘목을 가져다주세요. 새벽길 정류장에서는 급행이 곧 떠나요.',
      'Bring the seedlings before the greenhouse opens. An express is about to leave Dawn.'],
    tip: ['승강장까지 가는 시간도 필요해요. 출발 시각에 도착해도 탈 수 있어요.',
      'Include the time to reach the platform. Reaching it at departure is enough.'],
    riders: [person(0, 6, 445, 180, 3)],
    stops: [
      stop(['새벽길', 'Dawn'], 55, 147),
      stop(['시장', 'Market'], 172, 67),
      stop(['들꽃', 'Bloom'], 176, 225, true),
      stop(['물문', 'Lock'], 273, 147, true),
      stop(['솔밭', 'Pines'], 378, 67),
      stop(['성문', 'Gate'], 380, 225, true),
      stop(['온실', 'Glass'], 491, 147)
    ],
    links: [
      ride(0, 1, 'B1', [25, 215], 95, 15),
      walk(0, 2, 120, 100),
      ride(0, 3, 'B4', [70, 260], 195, 35),
      ride(1, 4, 'R2', [140, 310], 105, 20),
      walk(1, 3, 90, 75),
      ride(2, 3, 'B8', [130, 178], 85, 20),
      ride(2, 5, 'B6', [153, 255], 138, 18),
      ride(3, 6, 'B5', [242, 311], 128, 22),
      walk(4, 6, 120, 103),
      ride(5, 6, 'B3', [327, 412], 92, 20)
    ]
  },
  {
    origin: '08:12:30',
    story: ['비가 거세졌어요. 우산 없이 바깥으로 걷는 거리를 줄이며 강 건너 공연장에 도착하세요.',
      'Rain is getting heavier. Limit the walk outdoors and reach the hall across the river.'],
    tip: ['지붕 없는 길만 도보 한도에 들어가요. 승강장 이동은 시간에만 더해요.',
      'Only uncovered paths use the walking allowance. Platform access costs time only.'],
    riders: [person(0, 7, 568, 155, 3)],
    stops: [
      stop(['우산길', 'Rain'], 53, 220, true),
      stop(['은행', 'Bank'], 58, 67),
      stop(['둑길', 'Dike'], 189, 142),
      stop(['나루', 'Pier'], 257, 220, true),
      stop(['섬', 'Isle'], 310, 67),
      stop(['화랑', 'Art'], 386, 145, true),
      stop(['동문', 'East'], 472, 225, true),
      stop(['공연장', 'Hall'], 484, 67)
    ],
    links: [
      walk(0, 1, 105, 90),
      ride(0, 2, 'B7', [36, 197], 98, 22),
      ride(0, 3, 'B2', [68, 240], 136, 18),
      ride(1, 4, 'R1', [132, 251], 121, 20),
      walk(2, 3, 93, 90),
      ride(2, 4, 'R4', [155, 345], 105, 18),
      walk(3, 5, 123, 120),
      ride(3, 6, 'B9', [226, 321], 145, 28),
      walk(4, 7, 110, 105),
      ride(4, 5, 'B3', [292, 440], 91, 25),
      ride(5, 7, 'B8', [361, 448], 102, 27),
      walk(6, 7, 145, 126)
    ]
  },
  {
    origin: '10:04:15',
    story: ['유모차를 밀고 어린이 도서관으로 가요. 계단이 있는 길이나 승강장은 이용할 수 없어요.',
      'Take a stroller to the library. Paths and platforms with stairs are unavailable.'],
    tip: ['승강기까지 돌아가는 시간도 표에 포함했어요. 지하철과 마을버스를 비교해 보세요.',
      'Access times include the way to the lift. Compare the train with the local bus.'],
    riders: [person(0, 7, 575, 255, 3, { stepFree: true })],
    stops: [
      stop(['정원', 'Yard'], 55, 145),
      stop(['호수', 'Lake'], 164, 64),
      stop(['정문', 'Front'], 164, 223, true),
      stop(['금빛', 'Gold'], 271, 145),
      stop(['느티', 'Elm'], 326, 223, true),
      stop(['새터', 'Field'], 379, 64),
      stop(['돌담', 'Wall'], 475, 223, true),
      stop(['도서관', 'Books'], 485, 145)
    ],
    links: [
      ride(0, 1, 'R2', [41, 210], 111, 33),
      walk(0, 2, 103, 110),
      ride(0, 3, 'B3', [65, 265], 93, 22, { stairs: true }),
      walk(1, 3, 95, 92, true),
      ride(1, 5, 'B6', [216, 378], 121, 57),
      ride(2, 3, 'B4', [163, 242], 88, 20),
      walk(2, 4, 119, 123),
      ride(3, 7, 'R1', [310, 481], 93, 35, { stairs: true }),
      ride(3, 5, 'B1', [299, 419], 95, 36),
      ride(4, 6, 'B2', [301, 432], 113, 41),
      walk(5, 7, 131, 138),
      ride(6, 7, 'B8', [465, 589], 81, 31)
    ]
  },
  {
    origin: '15:20:05',
    story: ['우체국에서 편지를 맡기고 기차역으로 가세요. 접수에 45초가 걸려요.',
      'Post a letter on the way to the station. Allow 45 seconds at the counter.'],
    tip: ['우체국을 지나치는 지름길은 목적지에 빨리 닿아도 조건을 채우지 못해요.',
      'A shortcut that skips the post office does not count, even if it arrives early.'],
    riders: [person(0, 8, 672, 232, 4, { via: 4, task: 45 })],
    stops: [
      stop(['서재', 'Study'], 52, 148),
      stop(['찻길', 'Tea'], 162, 56),
      stop(['장터', 'Fair'], 160, 226, true),
      stop(['양지', 'Sun'], 244, 107, true),
      stop(['우체국', 'Post'], 294, 188, true),
      stop(['종각', 'Bell'], 351, 56),
      stop(['마루', 'Hill'], 399, 146),
      stop(['남문', 'South'], 466, 230, true),
      stop(['기차역', 'Rail'], 489, 62)
    ],
    links: [
      ride(0, 1, 'B4', [44, 159], 111, 20),
      ride(0, 2, 'B5', [79, 264], 117, 16),
      walk(0, 3, 195, 174),
      ride(1, 5, 'R1', [200, 329], 98, 27),
      walk(1, 3, 73, 66),
      walk(2, 4, 120, 113),
      ride(2, 7, 'R3', [222, 476], 147, 16),
      ride(3, 4, 'B2', [236, 352], 72, 15),
      ride(4, 6, 'B7', [381, 477], 86, 27),
      walk(4, 7, 111, 104),
      ride(4, 5, 'B8', [369, 473], 77, 16),
      ride(5, 8, 'R2', [489, 596], 81, 26),
      walk(6, 8, 127, 121),
      ride(7, 8, 'B1', [480, 592], 112, 20)
    ]
  },
  {
    origin: '23:53:50',
    story: ['야간 근무를 마쳤어요. 마지막 열차와 심야버스가 끊기기 전에 산동네 정류장까지 가세요.',
      'Your night shift is over. Reach the hillside before the last train and night buses stop.'],
    tip: ['자정 뒤 시각에는 +1을 표시해요. 마지막 출발편을 놓치면 이전 정류장부터 다시 계획하세요.',
      'Times after midnight show +1. If the last departure is gone, undo to the previous stop.'],
    riders: [person(0, 7, 660, 215, 3)],
    stops: [
      stop(['차고', 'Depot'], 57, 227, true),
      stop(['부두', 'Dock'], 59, 58),
      stop(['등불', 'Glow'], 176, 146),
      stop(['돌길', 'Stone'], 250, 224, true),
      stop(['북항', 'Port'], 281, 58),
      stop(['샛길', 'Lane'], 381, 146),
      stop(['언덕', 'Slope'], 476, 225, true),
      stop(['산마을', 'Ridge'], 475, 58)
    ],
    links: [
      ride(0, 1, 'N2', [39], 130, 12),
      walk(0, 2, 166, 155),
      ride(0, 3, 'N3', [101], 156, 34),
      ride(1, 4, 'R3', [208], 127, 39),
      ride(2, 4, 'R4', [218], 132, 30),
      walk(2, 3, 59, 53),
      ride(3, 5, 'N6', [313], 115, 50),
      walk(3, 6, 171, 177),
      walk(4, 7, 189, 185),
      ride(4, 5, 'N8', [386], 82, 22),
      ride(5, 7, 'R7', [516], 120, 52),
      ride(6, 7, 'N5', [455], 158, 19)
    ]
  },
  {
    origin: '17:08:10',
    story: ['두 사람이 다른 곳에서 출발해 같은 연극을 보러 가요. 두 번째 관객은 계단을 피해야 해요.',
      'Two people are heading to one play from different stops. The second needs step-free access.'],
    tip: ['첫 번째 경로를 마치면 두 번째 관객의 시계로 바뀌어요. 시간은 서로 독립적으로 흘러요.',
      'After the first route you plan the second on a separate clock. Their trips run in parallel.'],
    riders: [
      person(0, 8, 555, 260, 3),
      person(1, 8, 555, 201, 3, { stepFree: true, delay: false, offset: 53 })
    ],
    stops: [
      stop(['꽃집', 'Flora'], 55, 60),
      stop(['악기점', 'Music'], 52, 226, true),
      stop(['서문', 'West'], 162, 143),
      stop(['극장길', 'Stage'], 246, 60),
      stop(['동산', 'Park'], 238, 224, true),
      stop(['회관', 'Club'], 298, 148, true),
      stop(['광장', 'Plaza'], 396, 60),
      stop(['성곽길', 'Fort Walk'], 397, 225, true),
      stop(['소극장', 'Play'], 489, 144)
    ],
    links: [
      ride(0, 3, 'R1', [26, 215], 125, 18),
      walk(0, 2, 125, 115),
      ride(1, 2, 'B9', [89, 203], 89, 24),
      ride(1, 4, 'R3', [102, 215], 121, 31, { stairs: true }),
      ride(2, 3, 'B1', [179, 250], 82, 23),
      walk(2, 5, 116, 101),
      ride(2, 4, 'B7', [205, 302], 101, 18),
      ride(3, 6, 'R5', [181, 306], 89, 29),
      walk(3, 5, 72, 67),
      ride(4, 7, 'B6', [348, 441], 91, 27),
      ride(5, 8, 'B4', [280, 333], 149, 38),
      walk(6, 8, 131, 124),
      walk(7, 8, 106, 110)
    ]
  },
  {
    origin: '18:32:45',
    story: ['두 사람이 다리를 건너야 해요. 강 건너는 소형 버스에는 한 대마다 한 자리만 남았어요.',
      'Two travellers need to cross the river. Each bridge shuttle has only one spare seat.'],
    tip: ['먼저 계획하는 사람이 다음 차를 고르면 첫 차를 두 번째 사람에게 남길 수 있어요.',
      'Plan a later departure for the first traveller to leave the early seat for the second.'],
    riders: [
      person(0, 8, 670, 195, 3),
      person(1, 8, 512, 138, 3, { delay: false, offset: 28 })
    ],
    stops: [
      stop(['등대길', 'Beam'], 55, 62),
      stop(['바닷길', 'Tide'], 53, 223, true),
      stop(['서쪽 둑', 'West Bank'], 171, 136),
      stop(['강둑', 'Bank'], 235, 228, true),
      stop(['철교', 'Span'], 271, 60),
      stop(['동쪽 둑', 'East Bank'], 324, 136, true),
      stop(['나무길', 'Grove'], 405, 62),
      stop(['갈대', 'Reed'], 391, 225, true),
      stop(['수변', 'Bay'], 492, 145)
    ],
    links: [
      ride(0, 2, 'B3', [35, 108], 104, 15),
      walk(0, 4, 184, 179),
      ride(1, 2, 'B6', [56, 186], 98, 21),
      walk(1, 3, 149, 141),
      ride(2, 5, 'S1', [183, 251, 359], 128, 24, { seat: true }),
      ride(2, 3, 'B1', [173, 248], 86, 20),
      ride(3, 7, 'S2', [333, 452], 139, 23, { seat: true }),
      ride(4, 6, 'R3', [214, 329], 171, 43),
      walk(5, 6, 89, 86),
      ride(5, 8, 'B9', [345, 439, 553], 144, 28),
      walk(6, 8, 109, 104),
      walk(7, 8, 135, 132)
    ]
  },
  {
    origin: '19:47:20',
    story: ['두 사람이 등대 앞에서 만나기로 했어요. 한 사람은 매표소에 들르고, 한 사람은 계단을 피해야 해요.',
      'Meet at the lighthouse. One traveller needs the ticket office and the other needs a step-free route.'],
    tip: ['매표에 35초가 걸려요. 셔틀을 나눠 타거나 바깥길로 돌아갈 수 있어요.',
      'Allow 35 seconds for tickets. Split the shuttle trips or take the outside path.'],
    riders: [
      person(0, 9, 805, 240, 4, { via: 4, task: 35 }),
      person(1, 9, 679, 165, 4, { stepFree: true, delay: false, offset: 88 })
    ],
    stops: [
      stop(['영화관', 'Film'], 52, 60),
      stop(['책방', 'Page'], 52, 226, true),
      stop(['큰길', 'Main'], 151, 146),
      stop(['창고', 'Loft'], 231, 224, true),
      stop(['매표소', 'Ticket'], 246, 59),
      stop(['부두', 'Dock'], 287, 145, true),
      stop(['파도', 'Wave'], 366, 64),
      stop(['솔섬', 'Isle'], 392, 221, true),
      stop(['바위', 'Rock'], 490, 222, true),
      stop(['등대', 'Light'], 486, 66)
    ],
    links: [
      ride(0, 4, 'B4', [35, 143], 115, 16),
      walk(0, 2, 120, 108),
      ride(1, 2, 'B2', [118, 227], 107, 26),
      walk(1, 3, 148, 139),
      ride(2, 4, 'R4', [192, 266], 80, 33),
      ride(2, 5, 'B1', [261, 400], 105, 26),
      walk(3, 5, 84, 79),
      ride(3, 7, 'R9', [265, 391], 130, 20, { stairs: true }),
      ride(4, 6, 'S1', [221, 368, 480], 153, 30, { seat: true }),
      walk(4, 5, 115, 111),
      ride(5, 6, 'B6', [325, 458], 94, 28, { stairs: true }),
      ride(5, 7, 'S2', [405, 531], 119, 37, { seat: true }),
      ride(6, 9, 'N2', [445, 588, 669], 128, 45),
      walk(7, 8, 107, 96),
      ride(7, 9, 'B8', [554, 686], 114, 28),
      ride(8, 9, 'B7', [601, 739], 97, 30)
    ]
  }
];

export const count = boards.length;
export function network(level) {
  if (!Number.isInteger(level) || level < 0 || level >= count) throw new RangeError('Unknown transit board');
  const raw = boards[level];
  const [h, m, s] = raw.origin.split(':').map(Number);
  const links = raw.links.map((edge, index) => ({ ...edge, index }));
  const outgoing = raw.stops.map((_, i) => links.filter(edge => edge.from === i));
  return { ...raw, level, base: h * 3600 + m * 60 + s, links, outgoing };
}
