// The same saved seat number must refer to the same question on reload.
// Keep route order and distractor order independent of translation.
import {int} from './kit.js';

export const subjects = {
  tree: ['보호수 조사', 'Protected tree survey'],
  tides: ['조석 관측', 'Tide lab'],
  harvest: ['제철 수확단', 'Harvest crew'],
  canteen: ['향토 밥상', 'Local canteen'],
  twilight: ['해질녘 관측', 'Twilight observations'],
  starfix: ['별로 찾는 방향', 'Star navigation'],
  optics: ['망원경 실습', 'Telescope workshop'],
  rail: ['철도 환승', 'Rail connections'],
  metro: ['도시철도 여행', 'Metro journeys'],
  ledger: ['역무 일지', 'Station ledger'],
  festival: ['마을 축제', 'Village festival'],
  steward: ['야외 행사', 'Outdoor event'],
  relay: ['지역 배송', 'Regional relay'],
  market: ['시장 배송', 'Market deliveries'],
  museum: ['전시 관람', 'Museum visits'],
  library: ['도서관 운영', 'Library operations'],
  park: ['공원 계획', 'Park planning'],
  forest: ['숲 여행', 'Forest excursions'],
  attraction: ['관광지 교통', 'Visitor transport'],
  heritage: ['국가유산 조사', 'Heritage survey'],
  tour: ['순환 코스', 'Tour circuits'],
  map: ['지도 읽기', 'Map reading'],
  catchment: ['빗물 탱크', 'Rain tank'],
  irrigation: ['모종 돌보기', 'Seedling nursery'],
  metering: ['수도계 대조', 'Meter audit'],
  solar: ['옥상 발전', 'Rooftop generation'],
  battery: ['축전지 기록', 'Battery log'],
  cinema: ['마당 영화관', 'Courtyard cinema'],
  cups: ['컵 회수대', 'Cup returns'],
  pulp: ['종이 공방', 'Paper mill'],
  cloth: ['자투리천 재단', 'Scrap cutting'],
  cue: ['리허설 시계', 'Rehearsal clock'],
  seating: ['객석 배정', 'Seat allocation'],
  tickets: ['매표 마감', 'Box office'],
  layout: ['편집 회의', 'News desk'],
  printRun: ['인쇄소', 'Print shop'],
  delivery: ['배달 묶음', 'Paper route'],
  interval: ['시간차 촬영', 'Time lapse'],
  backup: ['사진 보관', 'Photo archive'],
  gallery: ['전시 벽면', 'Gallery wall'],
  fixtures: ['리그 대진', 'Round robin'],
  relayClock: ['계주 기록', 'Relay timing'],
  podium: ['시상 준비', 'Podium supplies'],
  harvestTank: ['집수 설비', 'Rain collectors'],
  seedKits: ['모종 꾸러미', 'Seedling kits'],
  gardenCrew: ['화단 분담', 'Garden crews'],
  powerStore: ['전력 저장', 'Energy storage'],
  screenPacks: ['상영용 배터리', 'Screening batteries'],
  filmBus: ['상영팀 셔틀', 'Film crew shuttle'],
  washLine: ['반납 컵 세척', 'Returned cup wash'],
  clothRoll: ['천 구매', 'Cloth supply'],
  wrapLine: ['선별과 포장', 'Sorting and packing'],
  makeup: ['분장실 배치', 'Make-up rooms'],
  costumes: ['의상 계약', 'Costume hire'],
  propLift: ['소품 운반', 'Prop lift'],
  pressTime: ['인쇄 마감', 'Press deadline'],
  binding: ['접지와 제본', 'Folding and binding'],
  paperVan: ['발송 차량', 'Dispatch van'],
  storagePlan: ['보관 요금제', 'Archive rates'],
  photoPrint: ['인화 작업대', 'Print bench'],
  frameKits: ['전시 세트', 'Exhibit sets'],
  gearCheck: ['장비 검사대', 'Gear inspection'],
  trackCrew: ['코스 설치', 'Course setup'],
  ribbons: ['기념 리본', 'Souvenir ribbons'],
};

const recorded = new Set(['market', 'museum', 'library', 'park', 'forest', 'attraction', 'heritage']);
export const synthetic = new Set(Object.keys(subjects).filter(kind => !recorded.has(kind)));

export function dayInKorea(time = Date.now()) {
  return new Date(time + 9 * 3600000).toISOString().slice(0, 10);
}

export function sequence(seed) {
  let n = 17;
  for (const ch of seed) n = (n * 131 + ch.codePointAt(0)) % 2147483647;
  if (n === 0) n = 1;
  return () => (n = n * 16807 % 2147483647) / 2147483647;
}

function shuffled(items, random) {
  const list = items.slice();
  for (let i = list.length - 1; i > 0; i--) {
    const j = int(0, i, random);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Group by city plus the source's own key. Never collapse different towns
// with identical short names, or a station circuit and a nearby museum.
export function indexPlaces(rows) {
  const index = new Map();
  const keys = new Set();
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 8 || !row.every(v => typeof v === 'string' && v.trim())) continue;
    const [cityId, kind, , , , , source, ref] = row;
    if (!recorded.has(kind)) continue;
    const key = JSON.stringify([cityId, source, ref]);
    if (keys.has(key)) continue;
    keys.add(key);
    if (!index.has(cityId)) index.set(cityId, []);
    index.get(cityId).push({cityId, kind, row, source, key});
  }
  for (const [cityId, items] of index) {
    for (const kind of synthetic) {
      const key = JSON.stringify([cityId, kind]);
      items.push({cityId, kind, key, source: 'tour', row: null});
    }
  }
  return index;
}

// Each solver supplies the right choice and plausible alternatives. Store
// the submitted option, never a caller-provided correctness flag.
function makeCard(part, random) {
  if (!part || !Array.isArray(part.wrong)) return null;
  const {question, why, correct} = part;
  const raw = [correct, ...part.wrong];
  if (![question, why, ...raw].every(v => typeof v === 'string' && v.trim())) return null;
  const seen = new Set();
  const choices = [];
  for (const text of raw) {
    const key = text.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    choices.push(text);
  }
  if (choices.length < 3) return null;
  const options = shuffled(choices.slice(0, 3), random);
  return {question, why, options, answer: options.indexOf(correct)};
}

export function prepare(place, builders, rows, seed, en) {
  const {kind, row, cityId, key} = place;
  const source = seed + '/' + key;
  const build = builders[kind];
  if (typeof build !== 'function') return null;
  const parts = build({row, rows, cityId, en, random: sequence(source)});
  if (!Array.isArray(parts) || parts.length < 3 || parts.length > 5) return null;
  const random = sequence('answers/' + source);
  const cards = parts.map(part => makeCard(part, random));
  if (cards.some(card => !card)) return null;
  return {...place, cards};
}

// A short walk around one district or a wider tour of three districts.
// Sample without replacement. Prefer both a new discipline and a new town,
// then relax just the discipline, never the player's district selection.
export function plan(index, builders, rows, {seed, en, cityId, kind, count = 3, avoid = new Set()}) {
  if (!Number.isInteger(count) || count < 1 || count > 3) return [];
  const random = sequence(seed + '/route');
  const used = new Set(), towns = new Set(), topics = new Set();
  const pool = [];
  for (const [city, items] of index) {
    if (cityId && city !== cityId) continue;
    for (const p of items) if (!kind || p.kind === kind) pool.push(p);
  }
  const ranked = shuffled(pool, random);
  const stops = [];
  for (let pass = 0; pass < 8 && stops.length < count; pass++) {
    for (const p of ranked) {
      if (used.has(p.key)) continue;
      if (pass < 4 && avoid.has(p.key)) continue;
      if (!(pass & 2) && !cityId && towns.has(p.cityId)) continue;
      if (!(pass & 1) && !kind && topics.has(p.kind)) continue;
      used.add(p.key);
      const stop = prepare(p, builders, rows, seed, en);
      if (!stop) continue;
      stops.push(stop);
      towns.add(p.cityId);
      topics.add(p.kind);
      if (stops.length >= count) break;
    }
  }
  return stops;
}

export function restoreStops(keys, index, builders, rows, seed, en) {
  const pool = new Map();
  for (const items of index.values()) for (const p of items) pool.set(p.key, p);
  const result = [];
  for (const key of keys) {
    const place = pool.get(key);
    if (!place) return null;
    const stop = prepare(place, builders, rows, seed, en);
    if (!stop) return null;
    result.push(stop);
  }
  return result;
}
