// 봉양역을 출발점으로 열차 시간표의 정차 순서와 경유지를 보여 주는 독립 안내 모듈.
//
// 이 모듈은 rail-data.js가 검증한 rail-links 페이지를 입력으로 받는다. 봉양역
// 전용 파일이나 전역 철도 색인을 만들지 않아, 선택했을 때만 한 역의 보드를 읽는다.
// 좌표는 public/data/regional-trains.json의 게임 좌표이며, 위경도는 원자료의
// 역 식별용 메타데이터다. 실제 운행 여부는 page.trips의 요일 마스크만 따른다.

export const BONGYANG = Object.freeze({
  name: '봉양',
  en: 'Bongyang',
  x: 101694,
  z: 48441,
  latitude: 37.1299,
  longitude: 128.1305,
});

const isDay = day => Number.isInteger(day) && day >= 0 && day < 7;
const isMinute = value => Number.isInteger(value) && value >= 0 && value < 2880;
const sameStation = (place, station) => Array.isArray(place) && place[0] === station.name &&
  ((place.length >= 5 && place[3] === station.x && place[4] === station.z) ||
   (place.length >= 3 && place[1] === station.x && place[2] === station.z));

/** 봉양역 핀 또는 rail-data의 [이름, x, z] 역 행인지 확인한다. */
export function isBongyang(place) {
  return sameStation(place, BONGYANG);
}

function assertPage(page) {
  if (!page || page.v !== 1 || !isBongyang(page.from) ||
      !Array.isArray(page.places) || !Array.isArray(page.trips)) {
    throw Error('봉양역 시간표 페이지가 아닙니다');
  }
  if (page.places.length > 300 || page.trips.length > 640) throw Error('봉양역 시간표 크기 초과');
}

function readTrip(page, trip, day) {
  if (!Array.isArray(trip) || trip.length < 6 || trip.length % 2) throw Error('잘못된 봉양역 열차 행');
  const [mask, type, number, departure] = trip;
  if (!Number.isInteger(mask) || mask < 1 || mask > 127 || !(mask & (1 << day)) ||
      !Number.isInteger(type) || type < 0 || type > 5 ||
      !Number.isInteger(number) || number < 0 || number >= 100000 || !isMinute(departure)) return null;
  const stops = [];
  let last = departure;
  for (let i = 4; i < trip.length; i += 2) {
    const id = trip[i], arrival = trip[i + 1], place = page.places[id];
    if (!Number.isInteger(id) || id < 0 || id >= page.places.length ||
        !Array.isArray(place) || place.length !== 3 || !isMinute(arrival) || arrival < last) {
      throw Error('잘못된 봉양역 정차 행');
    }
    stops.push({ name: place[0], x: place[1], z: place[2], arrival });
    last = arrival;
  }
  if (!stops.length) return null;
  const destination = stops.at(-1);
  return {
    mask, type, number, departure,
    arrival: destination.arrival,
    destination: destination.name,
    // 출발지 봉양과 마지막 목적지는 제외한 실제 정차역만 경유지로 보낸다.
    via: stops.slice(0, -1),
    stops,
  };
}

/**
 * 봉양역에서 선택한 요일에 출발하는 열차를 출발 시각순으로 반환한다.
 * 각 항목의 via가 곧 게임 화면에서 보여 줄 실제 시간표 경유지 목록이다.
 */
export function bongyangDepartures(page, day) {
  assertPage(page);
  if (!isDay(day)) throw Error('잘못된 요일');
  return page.trips.map(trip => readTrip(page, trip, day)).filter(Boolean)
    .sort((a, b) => a.departure - b.departure || a.number - b.number);
}

/** 선택한 요일에 봉양역 이후로 가장 자주 등장하는 경유지를 반환한다. */
function waypointsFromDepartures(departures, limit) {
  const counts = new Map();
  for (const trip of departures) {
    for (const stop of trip.via) {
      const key = stop.name + '\\u0000' + stop.x + ',' + stop.z;
      const row = counts.get(key) || { name: stop.name, x: stop.x, z: stop.z, count: 0 };
      row.count++;
      counts.set(key, row);
    }
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ko')).slice(0, limit);
}

/** 선택한 요일에 봉양역 이후로 가장 자주 등장하는 경유지를 반환한다. */
export function bongyangWaypoints(page, day, limit = 16) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 64) throw Error('잘못된 경유지 제한');
  return waypointsFromDepartures(bongyangDepartures(page, day), limit);
}

/** 봉양 출발편에서 이름과 좌표가 모두 일치하는 목적지 호출만 반환한다. */
export function bongyangCalls(page, day, destination) {
  if (!Array.isArray(destination) || destination.length < 3 ||
      typeof destination[0] !== 'string' || !Number.isFinite(destination[1]) ||
      !Number.isFinite(destination[2])) throw Error('잘못된 봉양역 목적지');
  return bongyangDepartures(page, day).flatMap(row => {
    const stop = row.stops.find(place => place.name === destination[0] &&
      place.x === destination[1] && place.z === destination[2]);
    return stop ? [[row.type, row.number, row.departure, stop.arrival]] : [];
  });
}

/** 시간표 보드가 필요한 UI가 한 번에 사용할 수 있는 봉양역 안내 묶음. */
export function bongyangGuide(page, day, limit = 16) {
  const departures = bongyangDepartures(page, day);
  if (!Number.isInteger(limit) || limit < 1 || limit > 64) throw Error('잘못된 경유지 제한');
  return Object.freeze({
    station: BONGYANG,
    day,
    departures,
    waypoints: waypointsFromDepartures(departures, limit),
  });
}
