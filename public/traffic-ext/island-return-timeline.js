const DAY = 24 * 60;
const clock = value => {
  const minute = ((Number(value) % DAY) + DAY) % DAY;
  return String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0');
};
const absoluteDay = (base, at) => Number(base || 0) + Math.floor(Number(at || 0) / DAY);
const event = (type, at, day, ko, en, extra = {}) => ({
  id: type + '-' + String(at),
  type, at: Number(at), day: absoluteDay(day, at),
  clock: clock(at), label: ko, labelEn: en, ...extra,
});

export const RETURN_ACTIONS = Object.freeze({
  idle: { ko: '출발 섬과 귀환 항로를 선택하세요.', en: 'Choose an island and return route.' },
  selecting: { ko: '귀환 항로를 선택하세요.', en: 'Choose a return route.' },
  boarding: { ko: '승선 시간이 되면 여객선에 탑승하세요.', en: 'Board the ferry when boarding opens.' },
  sailing: { ko: '항구 도착 후 정류장으로 이동하세요.', en: 'Reach the port, then walk to the bus stop.' },
  'port-walk': { ko: '항구 정류장까지 걸어 연계편을 확인하세요.', en: 'Walk to the port stop and check the connection.' },
  'bus-wait': { ko: '연계버스 출발을 기다리세요.', en: 'Wait for the connecting bus.' },
  'bus-ride': { ko: '연계버스를 타고 귀환하세요.', en: 'Ride the connecting bus home.' },
  interrupted: { ko: '연결편을 다시 계산하거나 여정을 재개하세요.', en: 'Recalculate the connection or resume the journey.' },
  complete: { ko: '귀환이 완료되었습니다.', en: 'The return journey is complete.' },
});

export function nextReturnAction(status, english = false) {
  const item = RETURN_ACTIONS[status] || RETURN_ACTIONS.idle;
  return english ? item.en : item.ko;
}

/**
 * Builds a compact, deterministic timeline for the return panel.
 * Times are relative minutes from the journey's base day, matching the save format.
 * It intentionally contains no DOM or game references so mobile and 3D clients
 * can render the same ferry/port/bus sequence.
 */
export function buildReturnTimeline(snapshot = {}) {
  const p = snapshot.plan;
  if (!p) return [];
  const baseDay = Number(snapshot.day ?? p.day ?? 0);
  const result = [];
  result.push(event('departure', p.departure, baseDay, '여객선 출항', 'Ferry departure', { port: p.from }));
  if (Number(p.delayMinutes) > 0) {
    result.push(event('delay', p.scheduledArrival, baseDay, `도착 지연 +${p.delayMinutes}분`, `Arrival delay +${p.delayMinutes}m`, { minutes: p.delayMinutes }));
  }
  result.push(event('arrival', p.arrival, baseDay, '항구 도착', 'Arrive at passenger terminal', { port: p.to, delayed: Number(p.delayMinutes) > 0 }));
  const walkAt = Number(p.arrival) + Math.max(0, Number(p.walkMinutes || 0));
  result.push(event('port-walk', walkAt, baseDay, `정류장까지 도보 ${p.walkMinutes || 0}분`, `Walk ${p.walkMinutes || 0}m to bus stop`, { stop: p.busStop }));
  if (p.bus) {
    result.push(event('bus-departure', p.bus.at, baseDay, '연계버스 출발', 'Connecting bus departure', { busId: p.bus.busId, stop: p.bus.stop }));
    result.push(event('bus-arrival', p.bus.at + p.bus.rideMinutes, baseDay, '연계버스 도착', 'Connecting bus arrival', { destination: p.bus.to }));
  }
  if (snapshot.status === 'complete') {
    const at = Number(snapshot.now ?? p.bus?.at ?? p.arrival);
    result.push(event('complete', at, baseDay, '도서 귀환 완료', 'Island return complete'));
  }
  return result.sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
}

export function timelineSummary(snapshot = {}, english = false) {
  const events = buildReturnTimeline(snapshot);
  if (!events.length) return nextReturnAction(snapshot.status, english);
  const first = events[0], last = events[events.length - 1];
  const dayText = last.day > first.day ? (english ? 'next day' : '다음 날') : (english ? 'same day' : '당일');
  return english
    ? `${first.clock} departure · ${last.clock} ${dayText}`
    : `${first.clock} 출항 · ${last.clock} ${dayText}`;
}
