// A fictional field trip. No real tides, trail conditions or safety advice.
// Commands are single characters so the replay fits a TRIP1 move.
export const outingMinutes = 470;
export const filmSize = 4;
export const capacity = 6;

// Each subject has a short window when the light or the tide is right.
// Coordinates belong to the paper map, not the world.
export const places = {
  A: ['해남 장터', 'Haenam market', 50, 5],
  B: ['갈대 둑', 'Reed bank', 17, 20, '갈대 사이 왜가리', 'Heron in reeds', 'ebb'],
  C: ['구릉 밭', 'Hill farm', 50, 20, '고랑의 긴 그림자', 'Furrow shadows', 'early'],
  D: ['솔숲 고개', 'Pine pass', 83, 20, '안개 낀 솔숲', 'Pines in mist', 'early'],
  E: ['나룻배 터', 'Old landing', 17, 35, '물에 비친 배', 'Boat reflection', 'flood'],
  F: ['돌담 우물', 'Stone well', 50, 35, '돌담과 항아리', 'Pottery by the wall', 'noon', true],
  G: ['바람 언덕', 'Wind hill', 83, 35, '능선을 넘는 솔개', 'Kite over the ridge', 'noon'],
  H: ['모래톱', 'Sand spit', 17, 50, '발자국과 물결', 'Tracks in sand', 'ebb'],
  I: ['빨간 지붕', 'Red roofs', 50, 50, '마을 빨랫줄', 'Village laundry', 'noon'],
  J: ['전망 바위', 'Lookout', 83, 50, '겹쳐진 섬', 'Layered islands', 'late'],
  K: ['포구 쉼터', 'Quay spring', 17, 65, '붉은 부표', 'Red buoys', 'flood', true],
  L: ['동백 샘', 'Camellia pool', 83, 65, '동백 그늘', 'Camellia shade', 'late', true],
  M: ['방파제', 'Sea wall', 30, 80, '등대에 닿은 빛', 'Light on the beacon', 'late'],
  N: ['산등성이', 'High ridge', 70, 80, '굽이치는 산길', 'Mountain bends', 'noon'],
  O: ['땅끝', 'Ttangkkeut', 50, 95, '수평선의 돛', 'Sail on the horizon', 'late'],
};

// [destination, minutes, water, requires an exposed crossing]
export const lanes = {
  A: [['B', 55, 1], ['C', 45, 1], ['D', 60, 2]],
  B: [['E', 40, 1], ['F', 65, 2]],
  C: [['E', 60, 2], ['F', 45, 1], ['G', 55, 2]],
  D: [['F', 60, 2], ['G', 40, 1]],
  E: [['H', 35, 1, true], ['I', 65, 2]],
  F: [['H', 60, 2], ['I', 45, 1], ['J', 65, 2]],
  G: [['I', 50, 1], ['J', 55, 2]],
  H: [['K', 45, 1], ['L', 70, 2]],
  I: [['K', 55, 2], ['L', 50, 1]],
  J: [['L', 45, 1]],
  K: [['M', 40, 1, true], ['N', 75, 2]],
  L: [['M', 65, 2], ['N', 60, 2]],
  M: [['O', 45, 1]],
  N: [['O', 50, 2]],
  O: [],
};

export function startWalk(depart) {
  const minute = depart % 1440;
  if (!Number.isInteger(depart) || depart < 0 || depart >= 4320 ||
      minute < 360 || minute > 600 || minute % 30 !== 0) return null;
  return {
    depart, time: depart, water: capacity, place: 'A', code: '', shots: [], score: 0,
    low: 540 + 30 * Math.floor(depart / 1440),
  };
}

export function exposure(s, time = s.time) {
  const n = time % 1440;
  const ebb = (n - s.low + 450) % 360;
  return { early: n <= 600, noon: n >= 630 && n <= 855, late: n >= 840,
    ebb: ebb <= 180, flood: ebb >= 240 && ebb <= 300 };
}

// The entire crossing has to fit in one window, including its final minute.
export function nextCrossing(s, duration) {
  // Only the two daylight windows appear on the field chart.
  for (const low of [s.low, s.low + 360]) {
    const start = Math.max(s.time, s.depart - s.depart % 1440 + low - 90);
    if (start + duration <= s.depart - s.depart % 1440 + low + 90) return start;
  }
  return null;
}

const shutter = new Set(['p', 'w']);
export function photoOptions(s) {
  const condition = places[s.place][6];
  if (!condition || s.shots.length >= filmSize || s.shots.some(p => p.place === s.place)) return [];
  const end = s.depart + outingMinutes;
  if (s.time + 10 > end) return [];
  const ideal = t => exposure(s, t)[condition];
  const options = [{ key: 'p', start: s.time, points: ideal(s.time) ? 3 : 1 }];
  if (!ideal(s.time)) {
    for (let t = s.time + 5; t + 10 <= end; t += 5) {
      if (!ideal(t)) continue;
      options.push({ key: 'w', start: t, points: 3 });
      break;
    }
  }
  return options;
}

export function walkingOptions(s) {
  return lanes[s.place].map(([to, duration, water, tidal]) => {
    const start = tidal ? nextCrossing(s, duration) : s.time;
    const arrival = start == null ? null : start + duration;
    const reason = water > s.water ? 'dry' :
      arrival == null || arrival > s.depart + outingMinutes ? 'late' : null;
    return { to, start, arrival, duration, water, tidal: !!tidal, reason };
  });
}

export function walk(s, key) {
  if (!s || typeof key !== 'string' || key.length !== 1) return null;
  const code = s.code + key;
  if (shutter.has(key)) {
    const option = photoOptions(s).find(p => p.key === key);
    if (!option) return null;
    const shot = { place: s.place, time: option.start, points: option.points };
    return { ...s, code, time: option.start + 10, shots: [...s.shots, shot], score: s.score + shot.points };
  }
  const path = walkingOptions(s).find(a => a.to === key);
  if (!path || path.reason) return null;
  return { ...s, code, place: key, time: path.arrival,
    water: places[key][7] ? capacity : s.water - path.water };
}

export function walkBook(depart, code) {
  const initial = startWalk(depart);
  if (!initial || typeof code !== 'string' || code.length > 6 + filmSize) return null;
  const book = [initial];
  for (const key of code) {
    const next = walk(book.at(-1), key);
    if (!next) return null;
    book.push(next);
  }
  return book;
}

export function walkReceipt(depart, code) {
  const end = walkBook(depart, code)?.at(-1);
  if (end?.place !== 'O') return null;
  return { code, score: end.score, shots: end.shots, finish: end.time };
}

// Past subjects cannot recur. Memoize suffixes only, preserving the
// player's own photographs when two prefixes reach the same state.
export function photoGuide(start, mode = 'album') {
  const memo = new Map();
  function better(a, b) {
    if (!b) return true;
    if (mode === 'album' && a.points !== b.points) return a.points > b.points;
    if (a.finish !== b.finish) return a.finish < b.finish;
    return a.water > b.water;
  }
  function solve(s) {
    const taken = s.shots.at(-1)?.place === s.place;
    const id = [s.place, s.time, s.water, s.shots.length, taken].join('/');
    if (memo.has(id)) return memo.get(id);
    let best = s.place === 'O' ? { code: '', points: 0, finish: s.time, water: s.water } : null;
    const keys = lanes[s.place].map(r => r[0]);
    if (mode === 'album') keys.push(...photoOptions(s).map(o => o.key));
    for (const key of keys) {
      const next = walk(s, key);
      if (!next) continue;
      const rest = solve(next);
      if (!rest) continue;
      const candidate = { ...rest, code: key + rest.code, points: next.score - s.score + rest.points };
      if (better(candidate, best)) best = candidate;
    }
    memo.set(id, best);
    return best;
  }
  return solve(start);
}
