import { WALK } from './local-cells.js';
import { separation } from './plan.js';

const integer = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const unsafe = /[<>\p{Cc}\p{Cf}]/u, pickupBay = /\(승차전용\)$/, exitBay = /(?:\(하차전용\)| 하차장?)$/;
const safe = s => typeof s === 'string' && s.trim() && s.length <= 100 && !unsafe.test(s);
const compare = (a, b) => a.access - b.access || a.hops - b.hops || a.estimate - b.estimate;

function runs(day) {
  if (!day) return 0;
  if (!Array.isArray(day) || day.length < 3 || day.length > 1440) throw Error('Invalid daily runs');
  if (day.length === 3 && integer(day[2], 3000)) return day[2];
  let count = 0;
  for (const minute of day) if (integer(minute, 2879)) count++;
  return count;
}

// One shared list of nearby stops per search. Four tiles of at most
// 1,500 stops fit in 13 bits. Keep two sign flags below the route
// position so sorting still follows call order across tile boundaries.
// Never replace real walk distances with sentinels, even at one-way bays.
const MASK = (1 << 13) - 1, PICKUP_ONLY = 1 << 13, DROP_ONLY = 1 << 14, SHIFT = 15;

// The route tile's first and last times refer to a terminus. They cannot
// be used as arrival predictions at these intermediate stops.
class Service {
  constructor(row, points) {
    const [, no, , , , turn, estimate, wd, sat, sun] = row;
    if (!safe(no) || !integer(turn, 1000) || !integer(estimate, 7)) throw Error('Invalid route');
    this.no = no;
    this.turn = turn;
    this.estimate = estimate;
    const weekday = runs(wd), saturday = sat ? runs(sat) : weekday;
    this.counts = [weekday, saturday, sun ? runs(sun) : saturday];
    this.points = points;
    this.positions = [];
  }

  // Keep individual calls inspectable without materialising them during a search.
  get calls() {
    return this.positions.map(n => ({ index: n >>> SHIFT, point: this.points[n & MASK] }));
  }
}

// Each leg packs its calls against its own points. A one-based tile
// lookup keeps zero available for stops outside this leg's walking range.
function leg(routes, size) {
  return { routes, points: routes.values().next().value?.points ?? [], hits: new Uint16Array(size) };
}

function retain(leg, i, stop, start, end, sign) {
  if (leg.points.length > MASK) throw Error('Too many nearby stops');
  leg.hits[i] = leg.points.push({ start, end, stop }) + sign;
}

function nearby(row, a, b, c, source, left, right, i, areas) {
  if (!Array.isArray(row) || !(row.length === 5 || row.length === 6 && Array.isArray(areas) &&
      integer(row[5], areas.length - 1) && typeof areas[row[5]] === 'string') || !Number.isSafeInteger(row[0]) ||
      !Number.isSafeInteger(row[1]) || Math.abs(row[0]) > 4500000 || Math.abs(row[1]) > 5100000) {
    throw Error('Invalid bus coordinates');
  }
  const x = Math.round(row[0] / 10), z = Math.round(row[1] / 10);
  // The tile covers 8 km. Most stops are outside the 1.2 km walks.
  // Test a square first and keep the exact distance at the boundary.
  const ax = x - a[3], az = z - a[4], bx = x - b[3], bz = z - b[4];
  const cx = c ? x - c[3] : 0, cz = c ? z - c[4] : 0;
  if ((Math.abs(ax) > WALK || Math.abs(az) > WALK) &&
      (Math.abs(bx) > WALK || Math.abs(bz) > WALK) &&
      (!c || Math.abs(cx) > WALK || Math.abs(cz) > WALK)) return;
  const start = Math.hypot(ax, az), end = Math.hypot(bx, bz);
  const finish = c ? Math.hypot(cx, cz) : Infinity;
  if (Math.min(start, end, finish) > WALK || !safe(row[4])) return;
  // The same platform can serve both legs, with different walk distances.
  const label = '버스 정류장, 추정 위치';
  const stop = source ? [row[4], label, 'p', x, z, '', source] : [row[4], label, 'p', x, z];
  // Match the phone planner's signed bays, not 하차면 or 지하차도.
  const name = row[4];
  let sign = 0;
  if (name.includes('차')) {
    if (pickupBay.test(name)) sign = PICKUP_ONLY;
    else if (exitBay.test(name)) sign = DROP_ONLY;
  }
  if (Math.min(start, end) <= WALK) retain(left, i, stop, start, end, sign);
  if (right && Math.min(end, finish) <= WALK) retain(right, i, stop, end, finish, sign);
}

function service(leg, region, row) {
  const key = region + '/' + row[0];
  let route = leg.routes.get(key);
  if (!route) leg.routes.set(key, route = new Service(row, leg.points));
  if (route.no !== row[1] || route.turn !== row[5] || route.estimate !== row[6]) throw Error('Mixed tiles');
  return route;
}

// Match by region and internal route ID. Several towns can share a route
// number. Retain no references to decoded tile arrays.
export function collectTile(routes, region, tile, a, b, tileKey, next) {
  if (!Array.isArray(tile.s) || tile.s.length > 1500 ||
      !Array.isArray(tile.r) || tile.r.length > 640) throw Error('Invalid bus tile');
  // One short locator shared by the road pins. Never keep the tile itself.
  const source = tileKey && { bus: region + '/' + tileKey };
  // Only route calls on the first leg count toward the returned mask (start 1, end 2).
  let reached = 0;
  const left = leg(routes, tile.s.length);
  const right = next && leg(next.routes, tile.s.length);
  for (let i = 0; i < tile.s.length; i++) nearby(tile.s[i], a, b, next?.end, source, left, right, i, tile.a);
  let remaining = 10000;
  for (let r = 0; r < tile.r.length; r++) {
    const row = tile.r[r];
    if (!Array.isArray(row) || row.length !== 11 || !safe(row[0]) || !Array.isArray(row[10])) {
      throw Error('Invalid route record');
    }
    let route, onward;
    for (let k = 0; k < row[10].length; k++) {
      const part = row[10][k];
      if (!Array.isArray(part) || part.length < 3 || !integer(part[0], 1000) ||
          part[0] + part.length - 2 > 1000 || (remaining -= part.length - 2) < 0) throw Error('Invalid bus part');
      for (let j = 2; j < part.length; j++) {
        const index = part[j];
        if (!integer(index, tile.s.length - 1)) throw Error('Unknown stop');
        const position = (part[0] + j - 2) << SHIFT;
        if (left.hits[index]) {
          // A nearby stop with no route entry cannot complete a ride.
          if (reached !== 3) {
            const hit = left.hits[index] - 1, point = left.points[hit & MASK];
            if (point.start <= WALK && !(hit & DROP_ONLY)) reached |= 1;
            if (point.end <= WALK && !(hit & PICKUP_ONLY)) reached |= 2;
          }
          route ??= service(left, region, row);
          route.positions.push(position | (left.hits[index] - 1));
        }
        if (right && right.hits[index]) {
          onward ??= service(right, region, row);
          onward.positions.push(position | (right.hits[index] - 1));
        }
      }
    }
  }
  return reached;
}

// Different route IDs can produce the same option to the rider. Compare
// only tied scores (same walk, hops and estimate); retain distinct platforms
// and service counts. Summing frequencies could double-count departures.
export const sameStop = (a, b) => a[3] === b[3] && a[4] === b[4] && a[0] === b[0];

// In a full transfer shortlist, protect the best option for each day.
// Evaluate the insertion in rank order without allocating a thirteenth
// route record. Return the old slot to reuse, or 12 to reject the insert.
export function transferSlot(list, candidate, rank) {
  const first = list[0].counts ?? list[0].days;
  const tail = rank === 12 ? candidate : list[11];
  const last = tail.counts ?? tail.days;
  const discard = rank === 12 ? 12 : 11;
  if ((!last[0] || first[0]) && (!last[1] || first[1]) && (!last[2] || first[2])) return discard;
  let seen = 0, spare = -1;
  for (let i = 0; i <= 12; i++) {
    const slot = i === rank ? 12 : i < rank ? i : i - 1;
    const item = slot === 12 ? candidate : list[slot];
    const days = item.counts ?? item.days;
    const mask = (days[0] ? 1 : 0) | (days[1] ? 2 : 0) | (days[2] ? 4 : 0);
    if (!(mask & ~seen)) spare = slot;
    seen |= mask;
    if (seen === 7 && i < 12) return discard;
  }
  return spare;
}

function offer(result, ride, selected) {
  // One extra distinct ride beyond the twelve displayed signals truncation.
  const limit = 13;
  if (!selected && result.length === limit && compare(ride, result[limit - 1]) >= 0) return;
  let i = selected ? Math.min(12, result.length) : result.length;
  while (i && compare(ride, result[i - 1]) < 0) i--;
  for (let j = i - 1; j >= 0 && !compare(ride, result[j]); j--) {
    const r = result[j];
    if (r.no === ride.no && sameStop(r.from, ride.from) && sameStop(r.to, ride.to) &&
        r.counts[0] === ride.counts[0] && r.counts[1] === ride.counts[1] &&
        r.counts[2] === ride.counts[2]) return;
  }
  if (selected && result.length >= 12) {
    const slot = transferSlot(result, ride, i);
    result[12] = slot === 12 ? ride : result[slot];
    if (slot === 12) return;
    for (let j = slot; j < 11; j++) {
      result[j] = result[j + 1];
      selected[j] = selected[j + 1];
    }
    result.length = 12;
    selected.length = 11;
    if (slot < i) i--;
  }
  for (let j = Math.min(result.length, limit - 1); j > i; j--) result[j] = result[j - 1];
  result[i] = ride;
  return i;
}

// Within a single direction the best origin seen so far suffices. Reset
// before boarding at the turn, but allow alighting there from either end.
export function bestRides(routes, a, b, selected, fits, serviceDay) {
  const direct = separation(a, b), result = [];
  let usable;
  for (const route of routes.values()) {
    const { no, turn, estimate, counts, points } = route;
    const calls = route.positions ?? route.calls;
    // Check the calendar before ranking. A shorter service that does not
    // run today must never clear the transfer stops of an active line.
    if (calls.length < 2 || !(serviceDay == null ? counts.some(Boolean) : counts[serviceDay])) continue;
    // A single tile often delivers every call in route order. Avoid sorting
    // those short runs while still joining out-of-order fragments.
    for (let i = 1; i < calls.length; i++) if (points
      ? calls[i] < calls[i - 1] : calls[i].index < calls[i - 1].index) {
      calls.sort(points ? (x, y) => x - y : (x, y) => x.index - y.index);
      break;
    }
    // Only transfers can omit the walk to the middle pin. Keep a fallback
    // while no ordinary service qualifies, using the same bounded list.
    const fallback = selected && direct <= 2 * WALK && (!result.length || result[0].access >= direct);
    let first, boarding, startIndex, from, to, hops, access = fallback ? Infinity : direct, last = -1;
    for (let j = 0; j < calls.length; j++) {
      const call = calls[j];
      const flags = points ? call : 0;
      const index = points ? call >>> SHIFT : call.index;
      const point = points ? points[call & MASK] : call.point;
      if (last === index) throw Error('Duplicate route position');
      last = index;
      if (first && boarding < turn && index > turn) first = undefined;
      if (first && point.end <= WALK && !(flags & PICKUP_ONLY)) {
        const distance = first.start + point.end;
        // A fallback must move away from the start and towards the end.
        // No ordinary service can be displaced, even if it appears last.
        if ((distance < access || (from && distance === access && index - boarding < hops)) &&
            (distance < direct || (first.start < point.start && point.end < first.end))) {
          if (fallback && distance < direct && result.length) {
            result.length = 0;
            selected.length = 0;
          }
          from = first;
          to = point;
          startIndex = boarding;
          hops = index - boarding;
          access = distance;
        }
      }
      if (index === turn) first = undefined;
      if (point.start <= WALK && !(flags & DROP_ONLY) && (!first || point.start <= first.start)) {
        first = point;
        boarding = index;
      }
    }
    if (!from) continue;
    const ride = { no, estimate, counts, access, hops,
      from: from.stop, to: to.stop, start: from.start, end: to.end };
    const rank = offer(result, ride, selected);
    if (!selected && fits && (!usable || compare(ride, usable) < 0) && fits(ride)) usable = ride;
    if (selected && rank < 12) {
      for (let i = Math.min(11, selected.length); i > rank; i--) selected[i] = selected[i - 1];
      selected[rank] = { route, startIndex };
    }
  }
  // Keep the nearest twelve unless every one exceeds the itinerary budget.
  // Transfer searches keep their parallel route indices and original order.
  if (usable && result.length > 12) {
    const index = result.indexOf(usable);
    if (index < 0 || index >= 12) {
      result[12] = result[11];
      result[11] = usable;
    }
  }
  return result;
}

// Only inspect the twelve transfer services chosen by bestRides. Keep the
// original outer stop fixed, staying on the same side of the turnaround.
export function visitChanges(selected, ride, incoming, add) {
  const { route, startIndex } = selected;
  const endIndex = startIndex + ride.hops;
  const best = incoming ? ride.to : ride.from;
  for (const n of route.positions) {
    const index = n >>> SHIFT;
    const from = incoming ? startIndex : index, to = incoming ? index : endIndex;
    if (from >= to || (from < route.turn && to > route.turn)) continue;
    const point = route.points[n & MASK], stop = point.stop;
    if (n & (incoming ? PICKUP_ONLY : DROP_ONLY)) continue;
    if (stop === best || sameStop(stop, best)) continue;
    const distance = incoming ? point.end : point.start;
    // The middle pin only defines the search radius. Compare walking to
    // the actual interchange with taking this leg, using distances already
    // measured for each call. The passenger never walks back to the pin.
    const savesWalk = incoming ? ride.start < point.start : ride.end < point.end;
    if (distance <= WALK && savesWalk) {
      add(stop, distance, to - from);
    }
  }
}

// Search pins and road-snapped boarding points can differ by a few metres.
// Preserve an existing bus stop only when the name agrees as well.
export const SNAP = 15;
export const endpoint = (stop, pin) => pin[1].split(',')[0] === '버스 정류장' &&
  pin[0] === stop[0] && separation(pin, stop) <= SNAP ? pin : stop;
