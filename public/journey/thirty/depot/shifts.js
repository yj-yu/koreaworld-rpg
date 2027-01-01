import { titles } from './titles.js';

// Board-game units, not estimates of real charging speed. Five-minute
// spaces keep the clock legible. One delayed arrival can miss a space.
export const slot = 300;
export const maxSession = 3;

const settings = [
  {
    base: [6, 0],
    hint: ['첫 운행에 필요한 전력과 예비량을 더해 보세요. 두 번째 차는 충전 없이 출발할 수 있어요.',
      'Add the trip cost and the reserve. Bus B can leave without charging.'],
    stops: [['종달새길', 'Lark Lane'], ['강변', 'Riverside']],
    reserve: 1,
    buses: [[3, 7], [5, 7]],
    plugs: [[2]],
    jobs: [[1, 2, 3], [2, 2, 4], [4, 2, 2], [5, 2, 2]]
  },
  {
    base: [7, 0],
    hint: ['두 충전 예약이 겹치면 빈자리가 없어요. 앞차에 필요한 만큼만 예약해 보세요.',
      'Only one bus can plug in at a time. Try reserving just enough for the earlier bus.'],
    stops: [['솔숲', 'Pines'], ['첫 언덕', 'First Hill']],
    reserve: 1,
    buses: [[3, 8], [5, 7]],
    plugs: [[3]],
    jobs: [[1, 3, 4], [2, 3, 4], [5, 3, 3], [6, 3, 3], [9, 2, 4]]
  },
  {
    base: [9, 25],
    hint: ['장날 큰 차는 한 대뿐이에요. 넓은 좌석이 필요한 운행은 따로 표시돼요.',
      'Only one large bus is on duty. Watch for trips marked as needing the extra seats.'],
    stops: [['채소 시장', 'Market'], ['강둑', 'Embankment'], ['나무길', 'Tree Walk']],
    reserve: 1,
    buses: [[4, 8], [6, 9, true], [5, 7]],
    plugs: [[2]],
    jobs: [[1, 3, 4], [2, 4, 5, true], [3, 4, 3], [5, 3, 3], [8, 4, 4, true], [9, 3, 4]]
  },
  {
    base: [11, 15],
    hint: ['빗금이 그어진 시간은 충전기 점검 중이에요. 다른 충전기에서 한 칸씩 채울 수도 있어요.',
      'Striped spaces are maintenance windows. The other port adds one unit per space.'],
    stops: [['회관', 'Hall'], ['갈대밭', 'Reeds']],
    reserve: 2,
    buses: [[5, 9], [6, 8], [2, 8]],
    plugs: [[3, [2, 3, 7]], [1]],
    jobs: [[1, 4, 4], [2, 3, 3], [3, 4, 4], [6, 4, 3], [7, 3, 5], [9, 4, 3]]
  },
  {
    base: [15, 35],
    hint: ['언덕을 지나는 차는 전력이 많이 필요해요. 작은 배터리는 미리 채워도 한도가 있어요.',
      'Hill trips need extra energy. Small batteries have a limit even if charged early.'],
    stops: [['아랫마을', 'Low Village'], ['산마루', 'Ridge'], ['공원', 'Park']],
    reserve: 1,
    buses: [[4, 10, true], [5, 7], [6, 8]],
    plugs: [[3, [4, 8]], [2, [1, 6]]],
    jobs: [[1, 4, 5], [2, 4, 6, true], [3, 3, 4], [6, 3, 3], [8, 4, 7], [9, 4, 4], [11, 3, 5]]
  },
  {
    base: [17, 10],
    hint: ['같은 시간에 떠나는 세 대에 알맞은 차를 남겨 두세요. 큰 차의 다음 회차도 확인하세요.',
      'Leave suitable vehicles for three simultaneous departures. Check when the large bus returns.'],
    stops: [['마당', 'Square'], ['상가', 'Arcade'], ['강당', 'Auditorium']],
    reserve: 1,
    buses: [[4, 8], [5, 7], [4, 9, true]],
    plugs: [[3, [2]], [2, [0, 4]]],
    jobs: [[2, 3, 4], [2, 4, 4], [2, 3, 6, true], [6, 4, 3], [7, 3, 5], [8, 3, 4, true], [12, 3, 5]]
  },
  {
    base: [23, 35],
    hint: ['자정 전 마지막 빈칸을 쓰면 다음 회차가 달라져요. 충전할 수 없는 시간을 먼저 보세요.',
      'The last free space before midnight can change the next rotation. Check unavailable times first.'],
    stops: [['야간역', 'Night Station'], ['별길', 'Star Lane'], ['북쪽문', 'North Gate']],
    reserve: 2,
    buses: [[5, 9, true], [6, 10], [8, 10, true]],
    plugs: [[3, [1, 3, 5, 9]], [2, [1, 7]]],
    jobs: [[1, 3, 5], [2, 4, 5, true], [4, 3, 5], [6, 4, 4], [7, 4, 4, true], [9, 4, 5], [12, 3, 5], [13, 3, 5]]
  },
  {
    base: [20, 5],
    hint: ['두 정비 시간과 겹쳐요. 마지막 두 대를 함께 보낼 수 있게 배터리와 빈 충전기를 남기세요.',
      'Two maintenance windows overlap. Leave enough energy and port time for the final pair.'],
    stops: [['잎새길', 'Leaf Walk'], ['건너마을', 'Across the River'], ['다리 앞', 'Bridge']],
    reserve: 2,
    buses: [[6, 10, true], [7, 9], [8, 10, true]],
    plugs: [[4, [1, 2, 3, 8, 9]], [2, [0, 3, 6, 9]]],
    jobs: [[1, 4, 4], [2, 4, 6, true], [3, 4, 5], [6, 4, 4], [7, 4, 6, true],
      [8, 4, 4], [12, 4, 5], [13, 4, 6, true], [13, 3, 5]]
  }
];

export function shift(level, hold = false) {
  const config = settings[level];
  if (!Number.isInteger(level) || !config) throw new RangeError('Unknown depot shift');
  const fleet = config.buses.map(([energy, capacity, large = false], i) => ({
    id: i, capacity, large, energy, ready: hold && i === 0 ? 30 : 0
  }));
  const ports = config.plugs.map(([rate, closed = []], i) => ({
    id: i, rate, closed: closed.reduce((mask, n) => mask | (1 << n), 0)
  }));
  const duties = config.jobs.map(([time, length, cost, large = false], i) => ({
    id: i, depart: time * slot, returnAt: (time + length) * slot, cost, large,
    stop: config.stops[i % config.stops.length]
  }));
  return {
    level, hold, title: titles[level], hint: config.hint, reserve: config.reserve,
    start: config.base[0] * 3600 + config.base[1] * 60,
    fleet, ports, duties, horizon: Math.max(...duties.map(d => d.returnAt)) / slot
  };
}

export function clock(scene, seconds) {
  const now = scene.start + seconds;
  const pair = n => String(n).padStart(2, '0');
  return pair(Math.floor(now / 3600) % 24) + ':' +
    pair(Math.floor(now / 60) % 60) + (now % 60 ? ':' + pair(now % 60) : '');
}
