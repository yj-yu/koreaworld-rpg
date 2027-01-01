// A fictional board set around the Han. Times are elapsed minutes from midnight,
// including station access. These are not directions or passenger schedules.
export const places = {
  hongdae: ['홍대입구', 'Hongdae'],
  yeonnam: ['연남동', 'Yeonnam-dong'],
  sinchon: ['신촌', 'Sinchon'],
  market: ['망원시장', 'Mangwon Market'],
  hapjeong: ['합정', 'Hapjeong'],
  sangsu: ['상수', 'Sangsu'],
  mapo: ['마포', 'Mapo'],
  park: ['여의도공원', 'Yeouido Park'],
  hall: ['국회의사당', 'National Assembly'],
  dangsan: ['당산', 'Dangsan'],
  station: ['영등포역', 'Yeongdeungpo Station'],
  home: ['문래동 집', 'Home in Mullae']
};

// Walks are bidirectional. The two bridges are more exposed in a shower.
const streets = [
  ['hongdae', 'yeonnam', 12],
  ['hongdae', 'sinchon', 24],
  ['hongdae', 'hapjeong', 19],
  ['hongdae', 'sangsu', 21],
  ['yeonnam', 'market', 33],
  ['yeonnam', 'sinchon', 25],
  ['market', 'hapjeong', 23],
  ['hapjeong', 'sangsu', 13],
  ['sinchon', 'mapo', 41],
  ['sangsu', 'mapo', 35],
  ['hapjeong', 'dangsan', 49, 'yanghwa'],
  ['mapo', 'park', 38, 'mapo'],
  ['hall', 'park', 18],
  ['hall', 'dangsan', 36],
  ['park', 'station', 37],
  ['dangsan', 'station', 30],
  ['dangsan', 'home', 29],
  ['station', 'home', 21]
];

export function walks(at) {
  const options = [];
  for (const [a, b, minutes, bridge] of streets) {
    if (a !== at && b !== at) continue;
    options.push({ to: a === at ? b : a, minutes, bridge });
  }
  return options;
}

// Bases are dispatch times at the first stop. A vehicle leaving the
// terminus before a player arrives can still be caught downstream.
export const lines = [
  {
    id: 'owl', type: 'bus', cost: 2500,
    name: ['부엉이 버스', 'Owl bus'],
    calls: [['yeonnam', 0], ['hongdae', 6], ['hapjeong', 13],
      ['hall', 27], ['dangsan', 39]],
    starts: [14, 52, 94, 139, 190, 242, 286]
  },
  {
    id: 'river', type: 'bus', cost: 2300,
    name: ['강바람 버스', 'River bus'],
    calls: [['market', 0], ['hapjeong', 9], ['sangsu', 16],
      ['mapo', 28], ['park', 41], ['station', 54]],
    starts: [2, 49, 101, 147, 186, 221, 263]
  },
  {
    id: 'press', type: 'bus', cost: 2100,
    name: ['인쇄소 버스', 'Printworks bus'],
    calls: [['sinchon', 0], ['hongdae', 10], ['hapjeong', 19],
      ['dangsan', 43], ['home', 57]],
    starts: [38, 113, 203, 273]
  },
  {
    id: 'dawn', type: 'bus', cost: 1600,
    name: ['아침시장 버스', 'Morning market bus'],
    calls: [['hall', 0], ['park', 9], ['station', 23], ['home', 34]],
    starts: [257, 283, 310, 342, 364]
  },
  {
    id: 'first', type: 'train', cost: 1600,
    name: ['첫 전철', 'First train'],
    calls: [['sinchon', 0], ['hongdae', 4], ['hapjeong', 8],
      ['dangsan', 13], ['home', 20]],
    starts: [330, 344, 358, 372]
  }
];

export const baths = new Set(['hongdae', 'market', 'sinchon', 'station']);

const shares = {
  hongdae: ['dangsan', 8200, 25],
  market: ['hall', 7500, 24],
  hapjeong: ['home', 9200, 27],
  sinchon: ['park', 8400, 28],
  mapo: ['station', 6200, 19],
  park: ['home', 5600, 18]
};

export function sharedRide(at, minute) {
  const offer = shares[at];
  if (!offer || minute >= 300) return null;
  const [to, cost, ride] = offer;
  const wait = 5 + (30 - minute % 30) % 30;
  if (minute + wait >= 300) return null;
  return { to, cost, wait, ride };
}

export function nextServices(at, minute, delay = 0) {
  const services = [];
  for (const line of lines) {
    const index = line.calls.findIndex(([id]) => id === at);
    if (index < 0 || index === line.calls.length - 1) continue;
    const offset = line.calls[index][1];
    const shift = line.type === 'bus' ? delay : 0;
    const start = line.starts.find(t => t + offset + shift >= minute);
    if (start === undefined) continue;
    const departure = start + offset + shift;
    for (const [to, end] of line.calls.slice(index + 1)) {
      services.push({
        line, departure, to, wait: departure - minute, ride: end - offset
      });
    }
  }
  return services.sort((a, b) => a.departure - b.departure || a.ride - b.ride);
}
