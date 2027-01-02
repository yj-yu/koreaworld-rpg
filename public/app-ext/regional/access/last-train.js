// Shared last-train planner for regional station boards.
// Service-day minutes remain absolute (0..2879), so a train after midnight
// is never confused with the previous calendar day. The returned plan is
// JSON-safe and can be carried by the access guide across page turns/save data.

const DAY = 1440;
const MAX_MINUTE = DAY * 2 - 1;
const MAX_OPTIONS = 12;

const validDay = day => Number.isInteger(day) && day >= 0 && day < 7;
const validMinute = value => Number.isInteger(value) && value >= 0 && value <= MAX_MINUTE;
const keyOf = ([name, x, z]) => name + '\\u0000' + x + ',' + z;
const samePlace = (a, b) => Array.isArray(b) && a &&
  (a.name ?? a[0]) === b[0] && (a.x ?? a[1]) === b[1] && (a.z ?? a[2]) === b[2];

function checkPage(page) {
  if (!page || page.v !== 1 || !Array.isArray(page.from) ||
      !Array.isArray(page.places) || !Array.isArray(page.trips) ||
      page.places.length > 300 || page.trips.length > 640) {
    throw Error('Invalid last-train board');
  }
}

function readTrip(page, trip, day, destination, via) {
  if (!Array.isArray(trip) || trip.length < 6 || trip.length % 2) return null;
  const [mask, type, number, departure] = trip;
  if (!Number.isInteger(mask) || !(mask & (1 << day)) ||
      !Number.isInteger(type) || !Number.isInteger(number) || !validMinute(departure)) return null;
  const stops = [];
  let last = departure;
  for (let i = 4; i < trip.length; i += 2) {
    const place = page.places[trip[i]], arrival = trip[i + 1];
    if (!Array.isArray(place) || !validMinute(arrival) || arrival < last) return null;
    stops.push({ name: place[0], x: place[1], z: place[2], arrival });
    last = arrival;
  }
  const end = stops.find(stop => samePlace(stop, destination));
  if (!end) return null;
  const before = stops.slice(0, stops.indexOf(end));
  if (via?.length && !via.every(name => before.some(stop => stop.name === name))) return null;
  return {
    mask, type, number, departure, arrival: end.arrival,
    destination: end.name, via: before,
    stops,
  };
}

const copyOption = (row, offset) => Object.freeze({
  ...row,
  departure: row.departure + offset,
  arrival: row.arrival + offset,
  nextDay: offset > 0,
  via: row.via.map(stop => ({ ...stop })),
  stops: row.stops.map(stop => ({ ...stop, arrival: stop.arrival + offset })),
});

/**
 * Make a last-train board for one destination.
 *
 * now is an absolute service-day minute. transferMinutes is added before
 * filtering, which models walking/platform transfer slack. If today's last
 * train was missed, the next valid service day is searched and marked (+1).
 */
export function lastTrainOptions(page, day, {
  destination,
  now = 0,
  transferMinutes = 10,
  via = [],
  limit = 8,
} = {}) {
  checkPage(page);
  if (!validDay(day) || !Array.isArray(destination) || destination.length !== 3 ||
      !validMinute(now) || !Number.isInteger(transferMinutes) ||
      transferMinutes < 0 || transferMinutes > 120 ||
      !Array.isArray(via) || via.length > 8 ||
      !Number.isInteger(limit) || limit < 1 || limit > MAX_OPTIONS) {
    throw Error('Invalid last-train request');
  }
  const threshold = now + transferMinutes;
  const today = page.trips.map(trip => readTrip(page, trip, day, destination, via)).filter(Boolean);
  // After the evening cutoff, a small clock value is the following
  // service-day's after-midnight train. Keep it out of "missed" rows.
  const wrapsMidnight = now >= DAY / 2;
  const wrapped = wrapsMidnight ? today.filter(row => row.departure < DAY / 2) : [];
  const missed = today.filter(row => row.departure < threshold &&
      !(wrapsMidnight && row.departure < DAY / 2))
    .sort((a, b) => b.departure - a.departure || a.number - b.number)
    .map(row => copyOption(row, 0));
  const todayOptions = today.filter(row => row.departure >= threshold)
    .sort((a, b) => a.departure - b.departure || a.arrival - b.arrival || a.number - b.number)
    .map(row => copyOption(row, 0));

  let offset = DAY;
  let nextDay = null;
  for (let step = 1; step <= 7 && !nextDay; step++) {
    const candidateDay = (day + step) % 7;
    const rows = page.trips.map(trip => readTrip(page, trip, candidateDay, destination, via))
      .filter(Boolean);
    const combined = [...wrapped, ...rows].filter((row, index, all) =>
      all.findIndex(item => item.number === row.number && item.departure === row.departure) === index)
      .sort((a, b) => a.departure - b.departure || a.arrival - b.arrival || a.number - b.number);
    if (combined.length) {
      nextDay = {
        day: candidateDay,
        options: combined.map(row => copyOption(row, offset)),
      };
    }
  }
  const alternatives = [...todayOptions, ...(nextDay?.options || [])].slice(0, limit);
  return Object.freeze({
    v: 1,
    station: page.from.slice(0, 3),
    destination: destination.slice(),
    day,
    now,
    transferMinutes,
    via: via.slice(),
    missed,
    alternatives,
    nextDay: nextDay ? nextDay.day : null,
    selected: null,
  });
}

export function selectLastTrain(plan, index) {
  const checked = restoreLastTrainPlan(plan);
  if (!Number.isInteger(index) || index < 0 || index >= checked.alternatives.length) {
    throw Error('Unknown last-train option');
  }
  return Object.freeze({ ...checked, selected: checked.alternatives[index] });
}

export function serializeLastTrainPlan(plan) {
  return JSON.stringify(restoreLastTrainPlan(plan));
}

export function restoreLastTrainPlan(value) {
  let plan = value;
  if (typeof value === 'string') {
    try { plan = JSON.parse(value); } catch { throw Error('Invalid saved last-train plan'); }
  }
  if (!plan || plan.v !== 1 || !Array.isArray(plan.station) ||
      !Array.isArray(plan.destination) || !Array.isArray(plan.alternatives) ||
      !Array.isArray(plan.missed) || !Array.isArray(plan.via) ||
      !validDay(plan.day) || !validMinute(plan.now) ||
      !Number.isInteger(plan.transferMinutes) || plan.transferMinutes < 0 ||
      plan.transferMinutes > 120 || plan.alternatives.length > MAX_OPTIONS) {
    throw Error('Invalid saved last-train plan');
  }
  const copy = JSON.parse(JSON.stringify(plan));
  if (copy.selected && !copy.alternatives.some(item =>
    item.number === copy.selected.number && item.departure === copy.selected.departure)) {
    throw Error('Saved last-train selection is missing');
  }
  return Object.freeze(copy);
}

export const LAST_TRAIN_DAY = DAY;
