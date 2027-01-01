// A badge combines evidence from several activities in one province.
// Reconstruct the trail from the existing notebook instead of maintaining
// a second, potentially inconsistent, collection of unlocked rewards.
import {prepare, sequence} from './itinerary.js';

export const missions = [
  {
    id: 'exhibit',
    title: ['사라진 전시 안내서', 'The missing exhibition guide'],
    story: ['전시 안내서가 비에 젖었어요. 유산의 연대를 조사하고 전시실과 자료실을 돌며 관람 계획을 다시 짜세요.',
      'Rain ruined the guide. Date the heritage records, inspect the gallery and use the library to rebuild the visit plan.'],
    kinds: ['heritage', 'museum', 'library'],
  },
  {
    id: 'supper',
    title: ['마을 잔칫날', 'A village feast'],
    story: ['수확부터 식탁까지 한 끼를 책임져요. 제철 작물을 고르고 시장을 거쳐 마을 부엌에 도착하세요.',
      'Follow a meal from field to table. Pick a seasonal crop, visit the market and help in the village kitchen.'],
    kinds: ['harvest', 'market', 'canteen'],
  },
  {
    id: 'walk',
    title: ['답사대의 첫 지도', 'The survey team’s first map'],
    story: ['초행길에 나선 답사대가 기다려요. 지도를 읽고 순환 코스를 정한 뒤 일행의 짐을 보내세요.',
      'The team needs a guide. Read the map, work out the circuit and relay the luggage.'],
    kinds: ['map', 'tour', 'relay'],
  },
  {
    id: 'dark',
    title: ['불 꺼진 관측소', 'Lights out at the observatory'],
    story: ['해가 지기 전에 관측을 준비하세요. 어두워지는 시각을 계산하고 별로 방향을 찾아 망원경을 맞춰요.',
      'Prepare the night shift. Find when darkness falls, get a bearing from the stars and set up the telescope.'],
    kinds: ['twilight', 'starfix', 'optics'],
  },
  {
    id: 'green',
    title: ['숲에서 열리는 축제', 'Festival in the woods'],
    story: ['마을 축제를 숲으로 옮겨요. 숲의 여건을 살피고 야외 공간과 축제 운영 계획을 세우세요.',
      'Take the festival into the woods. Check the forest, plan an outdoor venue and run the event.'],
    kinds: ['forest', 'steward', 'festival'],
  },
  {
    id: 'platform',
    title: ['첫차를 타고 온 손님', 'Visitors on the first train'],
    story: ['역 이용 기록을 살펴보고 환승 경로와 도착 후 돌아볼 코스를 안내하세요.',
      'Study station records, plan a transfer and lead visitors around a local circuit.'],
    kinds: ['ledger', 'rail', 'tour'],
  },
];

// The threshold is the same for activities of three to five questions.
// Use integer comparison to keep two out of three sufficient.
export function mastered(stamp) {
  return stamp.correct * 3 >= stamp.total * 2;
}

export function progress(mission, stamps, region) {
  const passed = new Set();
  for (const entry of stamps) {
    if (entry.region === region && mastered(entry)) passed.add(entry.kind);
  }
  const missing = mission.kinds.filter(k => !passed.has(k));
  return {missing, done: mission.kinds.length - missing.length};
}

// Select one stop per requested discipline. Prefer another district,
// then an unseen source. A partially available trail isn't presented
// as complete even when the player has visited all its available stops.
export function assignment(kinds, index, builders, rows, seed, en, stamps) {
  const seen = new Set(stamps.map(s => s.key));
  const towns = new Set();
  const random = sequence('campaign/' + seed);
  const stops = [];
  for (const kind of kinds) {
    const options = [];
    for (const places of index.values()) {
      for (const place of places) {
        if (place.kind !== kind) continue;
        const cost = Number(towns.has(place.cityId)) * 2 + Number(seen.has(place.key));
        options.push({place, rank: cost + random()});
      }
    }
    options.sort((a, b) => a.rank - b.rank);
    let stop;
    for (const option of options) {
      stop = prepare(option.place, builders, rows, seed, en);
      if (stop) break;
    }
    if (!stop) return [];
    stops.push(stop);
    towns.add(stop.cityId);
  }
  return stops;
}

// Return to weak locations, with newly generated prompts. Prioritise a
// lower best score, then the oldest visit. Skip retired sources entirely.
export function retryRoute(index, builders, rows, seed, en, stamps) {
  const candidates = new Map();
  for (const places of index.values()) {
    for (const place of places) candidates.set(place.key, place);
  }
  const ranked = stamps.filter(s => !mastered(s) && candidates.has(s.key));
  ranked.sort((a, b) => a.correct * b.total - b.correct * a.total || a.day.localeCompare(b.day));
  const stops = [];
  for (const entry of ranked) {
    const place = candidates.get(entry.key);
    const stop = prepare(place, builders, rows, seed, en);
    if (stop) stops.push(stop);
    if (stops.length === 3) break;
  }
  return stops;
}
