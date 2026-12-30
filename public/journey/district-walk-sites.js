// Interleave the tree, heritage and album indices. Check a signature too:
// a reordered pack must never silently send players to the wrong point.
export function readWalkSite(id, ref, packs) {
  const i = Math.floor(ref / 3), district = id.split(' ')[1];
  if (!Number.isSafeInteger(ref) || ref < 0 || !district) return null;
  if (ref % 3 === 0) {
    const [county, village, species, , age, height, , lat, lon] = packs.trees?.[i] || [];
    if (county !== district || !village || !species || !(age > 0 && height > 0)) return null;
    return { name: [county, village, species].join(' '), kind: 'tree', icon: '🌳', species, age, height, lat, lon };
  }
  if (ref % 3 === 1) {
    const [, county, name, type, lat, lon] = packs.heritage?.[i] || [];
    if (county !== district || !type || type === 'tomb') return null;
    return { name, kind: 'h', icon: '🏛️', type, lat, lon };
  }
  if (i >= SCENE_BASE) {
    const [city, name, lat, lon] = scenes[i - SCENE_BASE] || [];
    return city === id ? { name, kind: 'p', icon: '📸', lat, lon } : null;
  }
  const [city, , name, , lat, lon] = packs.photos?.[i] || [];
  if (city !== id) return null;
  return { name, kind: 'p', icon: '📸', lat, lon };
}

export function signature(sites) {
  let sum = 0;
  for (const s of sites) {
    const key = [s.name, s.kind, s.lat, s.lon].join('|');
    for (let i = 0; i < key.length; ++i) sum = Math.imul(sum, 31) + key.charCodeAt(i) | 0;
  }
  return sum >>> 0;
}

export const walkId = city => 'district:walk:' + city;
export const visitedCity = (id, done) => Object.hasOwn(done, id) || Object.hasOwn(done, 'district:' + id);

// Additional game photo stops for districts without a second circuit.
// Names and coordinates from 전국도시공원정보표준데이터, 전국박물관미술관정보표준데이터
// and 전국관광지정보표준데이터 (data/places/portal-leisure.json and
// portal-attractions.json). The park or venue point is not an entrance.
// Keep the album indices stable across catalogue updates.
export const SCENE_BASE = 10000;
export const scenes = [
  ["경기 광명시","소하동역사공원",37.435028,126.8745],
  ["경기 광명시","충현역사공원",37.432106,126.8783],
  ["경기 광명시","기형도문화공원",37.426066,126.8825],
  ["경기 군포시","철쭉동산",37.355434,126.924967],
  ["경기 군포시","둔전공원",37.358137,126.921618],
  ["경기 군포시","초막골공원",37.354499,126.919195],
  ["경기 안양시","병목안시민공원(5호)",37.385288,126.907674],
  ["경기 안양시","창박골체육공원(6호)",37.382725,126.902587],
  ["경기 안양시","돌석도예박물관",37.379008,126.904593],
  ["경기 오산시","꽃다리공원",37.179871,127.047792],
  ["경기 오산시","죽미근린공원",37.1826,127.046047],
  ["경기 오산시","유엔군 초전기념관",37.184376,127.048955],
  ["경기 의왕시","한직공원",37.389539,126.999954],
  ["경기 의왕시","맑은내공원",37.392068,127.001527],
  ["경기 의왕시","소담공원",37.391094,126.996942],
  ["강원 양구군","상리공원",38.105771,127.985928],
  ["강원 양구군","동수리문화공원",38.121957,127.981278],
  ["강원 양구군","하리수변공원",38.126951,127.991711],
  ["강원 태백시","황부자며느리공원",37.17388,128.984818],
  ["강원 태백시","솔바람공원",37.177003,128.986394],
  ["강원 태백시","황지천생태하천공원",37.171467,128.992495],
  ["강원 홍천군","활터녹색나눔숲",37.693623,127.881588],
  ["강원 홍천군","꽃뫼공원",37.691894,127.886114],
  ["강원 홍천군","송학공원",37.689169,127.867246],
  ["강원 횡성군","둔내근린공원8호",37.515681,128.209956],
  ["강원 횡성군","웰리힐리파크 관광단지",37.490126,128.250139],
  ["전남 목포시","동목포공원",34.808798,126.389051],
  ["전남 목포시","송림공원",34.810201,126.399909],
  ["전남 신안군","두모체육공원",34.909328,126.053438],
  ["전남 신안군","둔장마을미술관",34.913781,126.062714],
  ["경북 울릉군","사동근린공원",37.463824,130.875903],
  ["경북 울릉군","통구미수변공원",37.460643,130.857851],
];
