// A day's rounds between a kiln and eight stalls. Everything is measured
// in half-hours from 07:00. The ferry departs on its own timetable.
export const closing = 22;
export const maxCargo = 3;
export const places = [
  ['가마터', 'Kiln'],
  ['갈대 나루', 'Reed ferry'],
  ['개울 방앗간', 'Brook mill'],
  ['솔숲 목공소', 'Pine joinery'],
  ['고개 찻집', 'Pass teahouse'],
  ['들꽃 우물', 'Wildflower well'],
  ['돌담 흙집', 'Earth lodge'],
  ['섬 주막', 'Island inn'],
  ['새벽 장터', 'Dawn market'],
];

const patrons = [
  null,
  ['잔돈을 담아 두면 나룻배에서 금세 삯을 거슬러 줄 수 있어요.', 'A pot for small change will speed up boarding.'],
  ['갓 빻은 곡식을 담을 그릇을 주시면 고운 흙을 나눠 드릴게요.', 'Bring a grain bowl and take some fine clay home.'],
  ['나무못을 크기별로 담고 싶어요. 남은 땔감은 가져가세요.', 'Sort our pegs by size and take some offcuts for the kiln.'],
  ['고개를 다 오른 손님에게 따뜻한 첫 잔을 내고 싶어요.', 'We serve tea to walkers who have just crossed the pass.'],
  ['물 길러 온 이들이 번갈아 쓸 그릇이 필요해요.', 'We need a spare vessel for the queue at the well.'],
  ['흙빛을 비교할 견본 그릇과 찰흙을 바꿔요.', 'Trade a sample pot for clay to compare its colour.'],
  ['마지막 나룻배가 뜨기 전에 저녁상을 차려야 해요.', 'We set the supper table before the last ferry leaves.'],
  ['아침 장이 끝나면 좌판을 접어요. 서둘러 주세요.', 'Hurry over before we fold up the morning stalls.'],
];

// Each market gives either coins or materials plus a small fee. Return
// freight travels on the empty rack below the remaining covered vessels.
const rewards = [
  null, { coins: 4 }, { clay: 3, coins: 1 }, { wood: 4, coins: 1 },
  { coins: 5 }, { water: 4, coins: 1 }, { clay: 2, wood: 2 },
  { coins: 6 }, { coins: 5 },
];
const hours = [null, [2, 17], [2, 14], [3, 16], [7, 17], [3, 17], [2, 15], [9, 17], [1, 7]];
export const roads = [
  [0, 1, 2], [0, 2, 3], [0, 6, 3], [0, 8, 2],
  [1, 2, 2], [1, 7, 2, 'ferry'], [1, 8, 2], [2, 3, 2, 'hill'],
  [2, 5, 3], [3, 4, 2, 'hill'], [3, 5, 3], [4, 5, 2],
  [4, 6, 3, 'hill'], [5, 6, 2], [5, 7, 2, 'ferry'], [6, 8, 2],
  [7, 8, 3, 'ferry'],
];

export function clock(time) {
  return String(7 + Math.floor(time / 2)).padStart(2, '0') + (time % 2 ? ':30' : ':00');
}

export function district(plan, state) {
  const { month } = state;
  if (!Number.isInteger(month) || month < 0 || month >= plan.weather.length) return null;
  const weather = plan.weather[month];
  const phase = (plan.index + month + plan.offset) % 3;
  const closed = state.trades?.filter(row => row.month === month).reduce((bits, row) => bits | row.mask, 0) ?? 0;
  const stalls = places.map((name, id) => {
    if (!id) return null;
    const [start, end] = hours[id];
    const shape = (id - 1 + phase) % 3;
    const open = start + (id === 8 ? 0 : (month + id) % 2);
    const close = end + (id === 8 ? 0 : (month + id) % 2);
    return { id, name, open, close, shape, request: patrons[id], reward: rewards[id] };
  });
  const links = places.map(() => []);
  for (const [a, b, duration, kind = 'path'] of roads) {
    const delay = Number(kind === 'hill' && ['snow', 'rain'].includes(weather));
    const time = duration + delay;
    const period = kind === 'ferry' ? (weather === 'wind' ? 4 : 3) : 1;
    const first = (a + b + phase) % period;
    links[a].push({ from: a, to: b, time, period, first, kind });
    links[b].push({ from: b, to: a, time, period, first: (first + time) % period, kind });
  }
  return { month, weather, stalls, links, closed, stock: state.finished.slice() };
}

export function crossing(link, time) {
  const wait = (link.first - time % link.period + link.period) % link.period;
  return { depart: time + wait, arrival: time + wait + link.time, wait };
}

export function room(map, cargo) {
  if (!Array.isArray(cargo) || cargo.length > maxCargo) return false;
  const stock = map.stock.slice();
  for (const i of cargo) {
    if (!Number.isInteger(i) || i < 0 || i >= 3 || --stock[i] < 0) return false;
  }
  return true;
}
