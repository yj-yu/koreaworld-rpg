import { libraryAreas } from '../reading-areas.js';
import { pin } from './dispatch.js';
import { RECORD_LIMIT, routeFromKey } from './journal.js';
import { planner, startRun } from './run.js';

const regions = new Set(libraryAreas.map(([region]) => region));
// Keep only the optimal distance. Each planner's state graph can be
// collected immediately after scoring the route for the first time.
const distances = new Map();
function shortest(route) {
  if (!distances.has(route.key)) {
    const metres = planner(route)(startRun()).metres;
    if (distances.size >= RECORD_LIMIT) distances.delete(distances.keys().next().value);
    distances.set(route.key, metres);
  }
  return distances.get(route.key);
}

function badge(id, title, description, progress, target) {
  return { id, title, description, progress: Math.min(progress, target), target };
}

// Challenges reflect the route bests currently in the journal. Repeat
// deliveries can improve an itinerary but never multiply its book count.
export function achievements(records) {
  const seen = new Set(), areas = new Set(), types = new Set();
  const stops = new Set(), homes = new Map(), festivals = new Set();
  let books = 0, direct = 0, homeTypes = 0;
  for (const row of Array.isArray(records) ? records.slice(0, RECORD_LIMIT) : []) {
    if (!regions.has(row?.region) || seen.has(row.key) ||
        !Number.isFinite(row.metres) || row.metres <= 0 || !Number.isInteger(row.visits)) continue;
    const route = routeFromKey(row.key);
    if (!route || route.mode !== row.mode || row.visits < route.stops.length ||
        row.visits > 2 * route.orders.length + 1) continue;
    seen.add(row.key);
    areas.add(row.region);
    types.add(route.mode);
    books += route.orders.length;
    for (const stop of route.stops) stops.add(pin(stop));
    const home = pin(route.stops[0]);
    if (!homes.has(home)) homes.set(home, new Set());
    homeTypes = Math.max(homeTypes, homes.get(home).add(route.mode).size);
    if (route.mode === 'festival') festivals.add(row.region);
    if (direct < 3 && (route.mode === 'collection' || route.mode === 'circuit') &&
        Math.abs(row.metres - shortest(route)) <= 1e-6) direct++;
  }
  return [
    badge('first', ['첫 반납', 'First return'],
      ['책을 모두 전달하고 출발지로 돌아오세요.', 'Deliver every book and return to the starting library.'],
      seen.size, 1),
    badge('types', ['네 가지 배달', 'Four ways to deliver'],
      ['배달 유형 네 가지를 한 번씩 마치세요.', 'Finish one route of each of the four types.'],
      types.size, 4),
    badge('stops', ['도서관 탐방', 'Library explorer'],
      ['완주한 경로에서 서로 다른 도서관 15곳을 방문하세요.', 'Visit 15 different libraries on completed routes.'],
      stops.size, 15),
    badge('direct', ['지름길 찾기', 'Shortest paths'],
      ['도서관 3곳이나 4곳을 잇는 경로 세 개를 직선거리 합이 가장 짧은 순서로 마치세요.',
        'Finish three different routes of three or four libraries with the shortest total straight-line distance.'],
      direct, 3),
    badge('home', ['단골 도서관', 'Home branch'],
      ['한 도서관에서 출발해 배달 유형 네 가지를 모두 마치세요.', 'Finish all four types from the same starting library.'],
      homeTypes, 4),
    badge('regions', ['전국 순회', 'Across the country'],
      ['서로 다른 권역 다섯 곳에서 배달을 마치세요.', 'Complete deliveries in five different regions.'],
      areas.size, 5),
    badge('festival', ['이어지는 다섯 곳', 'Five stops at a time'],
      ['세 권역에서 도서관 다섯 곳을 잇는 경로를 하나씩 마치세요.', 'Finish a five-library route in each of three regions.'],
      festivals.size, 3),
    badge('books', ['예순 권의 여정', 'Sixty books'],
      ['서로 다른 경로에서 모두 60권을 전달하세요.', 'Deliver 60 books across distinct routes.'],
      books, 60)
  ];
}
