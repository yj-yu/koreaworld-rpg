// Stops belong to a single continuous section. All distances here use that
// section's baked metres, independent of the world renderer's local scale.
export const stopKinds = {
  guidepost: ['이정표', 'Guidepost'],
  trailhead: ['들머리', 'Trailhead'],
  map: ['안내도', 'Map board'],
  viewpoint: ['전망 지점', 'Viewpoint'],
  shelter: ['쉼터', 'Shelter'],
  toilets: ['화장실', 'Toilets'],
  drinking_water: ['급수 지점 (수질 미확인)', 'Water point (quality unverified)'],
  bicycle_repair_station: ['자전거 수리대', 'Bike repair station'],
  bicycle_parking: ['자전거 주차장', 'Bicycle parking'],
  picnic_site: ['피크닉 장소', 'Picnic site'],
  bench: ['벤치', 'Bench'],
};

export const stopGroups = {
  all: ['전체', 'All'],
  rest: ['휴식', 'Rest'],
  services: ['편의시설', 'Facilities'],
  sights: ['전망과 안내', 'Views and signs'],
};

const groups = {
  rest: new Set(['shelter', 'bench', 'picnic_site']),
  services: new Set(['toilets', 'drinking_water', 'bicycle_repair_station', 'bicycle_parking']),
  sights: new Set(['viewpoint', 'map', 'guidepost', 'trailhead']),
};

// atM is measured from the selected start, including when walking in reverse.
// Pin alongM uses the original geometry direction. An exact match counts as
// ahead so a stop remains discoverable while standing at its projected mark.
export function visibleStops(stops, {
  group = 'all', lengthM, reverse = false, atM = 0,
  limit = 8, offset = 0, aheadOnly = false,
} = {}) {
  if (!Array.isArray(stops) || !Object.hasOwn(stopGroups, group)) return [];
  if (!Number.isFinite(lengthM) || lengthM <= 0 || !Number.isFinite(atM)) return [];
  if (!Number.isSafeInteger(offset) || offset < 0 || !(limit === Infinity ||
      (Number.isSafeInteger(limit) && limit > 0))) return [];
  const cursor = Math.max(0, Math.min(lengthM, atM));
  const rows = [];
  for (const pin of stops) {
    if (!pin || !Object.hasOwn(stopKinds, pin.kind)) continue;
    if (group !== 'all' && !groups[group].has(pin.kind)) continue;
    if (!Number.isFinite(pin.alongM) || pin.alongM < 0) continue;
    // A final rounded mark can exceed the unrounded track by half a metre.
    const along = Math.min(lengthM, pin.alongM);
    const markM = reverse ? lengthM - along : along;
    const aheadM = markM - cursor;
    if (!aheadOnly || aheadM >= 0) rows.push({ ...pin, markM, aheadM });
  }
  rows.sort((a, b) => a.markM - b.markM || a.distanceM - b.distanceM);
  return rows.slice(offset, offset + limit);
}
