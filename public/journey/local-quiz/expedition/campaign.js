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
  {
    id: 'water',
    title: ['빗물로 가꾼 정원', 'Garden after the rain'],
    story: ['빗물을 모아 모종을 돌보고 수도계 차이를 조사하세요.', 'Catch the rain, tend the seedlings and reconcile the meters.'],
    kinds: ['catchment', 'irrigation', 'metering'],
  },
  {
    id: 'powerLab',
    title: ['해가 진 뒤의 상영회', 'Cinema after sunset'],
    story: ['태양광 발전량과 저장량을 확인하고 야외 상영 시간을 정하세요.', 'Estimate solar production, check storage and schedule a screening.'],
    kinds: ['solar', 'battery', 'cinema'],
  },
  {
    id: 'reuse',
    title: ['두 번째 쓰임', 'A second life'],
    story: ['다회용 컵을 회수하고 종이와 천을 새 물건으로 바꾸세요.', 'Recover cups and turn paper and cloth into new goods.'],
    kinds: ['cups', 'pulp', 'cloth'],
  },
  {
    id: 'stageLab',
    title: ['막이 오르기까지', 'Before the curtain'],
    story: ['리허설 시간을 맞추고 객석을 배정한 뒤 매표소를 마감하세요.', 'Time rehearsals, seat guests and close the box office.'],
    kinds: ['cue', 'seating', 'tickets'],
  },
  {
    id: 'pressLab',
    title: ['첫 호를 돌려요', 'First edition'],
    story: ['동네 신문의 지면을 짜고 인쇄한 뒤 배달 묶음을 나누세요.', 'Lay out the local paper, run the press and bundle copies.'],
    kinds: ['layout', 'printRun', 'delivery'],
  },
  {
    id: 'photoLab',
    title: ['동네 사진전', 'Neighbourhood in frames'],
    story: ['촬영부터 백업과 액자 배치까지 작은 사진전을 준비하세요.', 'Shoot a series, back up the files and hang the prints.'],
    kinds: ['interval', 'backup', 'gallery'],
  },
  {
    id: 'gamesLab',
    title: ['운동장의 하루', 'Field day'],
    story: ['대진을 짜고 계주 기록을 합산한 뒤 시상식을 준비하세요.', 'Draw fixtures, time the relay and prepare the podium.'],
    kinds: ['fixtures', 'relayClock', 'podium'],
  },
  {
    id: 'gardenOps',
    title: ['정원 운영 회의', 'Garden operations'],
    story: ['물과 일손이 부족한 날에 공급과 작업 순서를 조정하세요.', 'Balance supplies and labour on a busy day in the garden.'],
    kinds: ['harvestTank', 'seedKits', 'gardenCrew'],
  },
  {
    id: 'cinemaOps',
    title: ['이동 상영단', 'Travelling cinema'],
    story: ['전력을 모으고 배터리를 조달해 상영팀의 이동을 계획하세요.', 'Store power, rent batteries and move the screening crew.'],
    kinds: ['powerStore', 'screenPacks', 'filmBus'],
  },
  {
    id: 'reuseOps',
    title: ['순환 공방의 주문서', 'Circular workshop orders'],
    story: ['물품을 돌려 쓰는 공방에서 세척과 재단, 포장 작업을 배치하세요.', 'Schedule washing, cutting and packing for a reuse workshop.'],
    kinds: ['washLine', 'clothRoll', 'wrapLine'],
  },
  {
    id: 'stageOps',
    title: ['공연장의 뒷문', 'Backstage'],
    story: ['분장 순서와 의상 대여, 소품 반입을 조정하세요.', 'Coordinate make-up, costume hire and prop deliveries.'],
    kinds: ['makeup', 'costumes', 'propLift'],
  },
  {
    id: 'paperOps',
    title: ['호외 발행', 'Extra edition'],
    story: ['마감에 맞춰 지면을 인쇄하고 발송 경로를 선택하세요.', 'Print, bind and dispatch an extra edition before the deadline.'],
    kinds: ['pressTime', 'binding', 'paperVan'],
  },
  {
    id: 'archiveOps',
    title: ['사진 기록실', 'Photo archive shift'],
    story: ['저장 공간을 계약하고 사진을 출력해 전시 세트를 만드세요.', 'Rent space, print photographs and assemble exhibition sets.'],
    kinds: ['storagePlan', 'photoPrint', 'frameKits'],
  },
  {
    id: 'sportOps',
    title: ['대회 운영본부', 'Tournament office'],
    story: ['장비 점검부터 코스 준비와 기념품 구매까지 맡으세요.', 'Check equipment, prepare the course and buy souvenirs.'],
    kinds: ['gearCheck', 'trackCrew', 'ribbons'],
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
