// 순환버스 자동 하차 예약의 단일 상태 소유자.
// UI가 다시 그려지거나 노선이 재계획되어도 예약은 현재 busTrip에 붙어 있다.
// edge 객체 자체는 저장하지 않고 raw/at/name으로만 복원해 stale stop을 선택하지 않는다.
function sameStop(a, b) {
  if (!a || !b) return false;
  if (Number.isInteger(a.index) && a.index !== b.index) return false;
  if (Number.isInteger(a.loop) && Number.isInteger(b.loop) && a.loop !== b.loop) return false;
  if (a.edge && b.edge && a.edge === b.edge) return true;
  return a.at === b.at && a.raw === b.raw && a.name === b.name &&
    (!Number.isInteger(a.index) || !Number.isInteger(b.index) || a.index === b.index);
}

function tripOf(trip) {
  return trip && typeof trip === 'object' ? trip : null;
}

export function createBusAlightReservation() {
  let active = null;

  function attach(trip, reservation) {
    if (tripOf(trip)) trip.alight = reservation;
    active = reservation;
    return reservation;
  }

  function current(trip) {
    const t = tripOf(trip);
    const candidate = t?.alight || active;
    return candidate && candidate.trip === t ? candidate : null;
  }

  function reserve(trip, stop) {
    const t = tripOf(trip);
    if (!t || !stop || stop.edge == null && !stop.next) return null;
    const reservation = {
      trip: t,
      edge: stop.edge || null,
      at: Number.isFinite(stop.at) ? stop.at : null,
      raw: stop.raw ?? stop.edge?.sn ?? null,
      name: String(stop.name || stop.edge?.sn || '다음 정류장'),
      next: !!stop.next,
      index: Number.isInteger(stop.index) ? stop.index : null,
      loop: Number.isInteger(stop.loop) ? stop.loop : null,
    };
    return attach(t, reservation);
  }

  function reserveNext(trip) {
    return reserve(trip, { next: true, name: '다음 정류장' });
  }

  // Replace a reservation without exposing a half-cleared state to the UI.
  // This is used when the passenger changes their mind before the doors open.
  function replace(trip, stop) {
    const t = tripOf(trip);
    if (!t || !stop) return null;
    const previous = current(t);
    if (previous && sameStop(previous, stop)) return previous;
    if (previous) cancel(t);
    return reserve(t, stop);
  }

  function cancel(trip) {
    const t = tripOf(trip);
    const reservation = current(t);
    if (!reservation) return false;
    if (t.alight === reservation) t.alight = null;
    if (active === reservation) active = null;
    return true;
  }

  // 도착 이벤트가 예약된 동일 방문과 일치할 때만 소비한다.
  // 같은 이름의 다음 방문이나 stale route의 stop은 소비하지 않는다.
  function consume(trip, stop = null) {
    const t = tripOf(trip);
    const reservation = current(t);
    if (!reservation || (stop && !reservation.next && !sameStop(reservation, stop))) return null;
    cancel(t);
    return { ...reservation, trip: undefined };
  }

  function snapshot(trip) {
    const r = current(trip);
    if (!r) return null;
    return { name: r.name, raw: r.raw, at: r.at, next: r.next, index: r.index, loop: r.loop };
  }

  // 저장 후 새 busTrip이 생겼을 때 현재 노선의 정류장 배열로 안전하게 재연결한다.
  function restore(trip, stops, saved) {
    const t = tripOf(trip);
    if (!t || !saved || !Array.isArray(stops)) return null;
    if (saved.next) return reserveNext(t);
    const matches = stops.filter(s => s && s.raw === saved.raw && s.at === saved.at && s.name === saved.name &&
      (!Number.isInteger(saved.index) || s.index === saved.index) &&
      (!Number.isInteger(saved.loop) || !Number.isInteger(s.loop) || s.loop === saved.loop));
    return matches.length === 1 ? reserve(t, matches[0]) : null;
  }

  function clear() {
    if (active?.trip?.alight === active) active.trip.alight = null;
    active = null;
  }

  return { reserve, replace, reserveNext, current, cancel, consume, snapshot, restore, clear };
}
