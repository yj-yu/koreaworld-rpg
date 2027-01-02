// Island-to-mainland handoff used by the return panel.
// The ferry timetable is intentionally an estimate; this module only turns
// the saved sailing into an explicit, resumable surface-transfer state.

const DAY = 1440;
const WALK_BUFFER = 15;

const PORT_LINKS = Object.freeze({
  incheon: { stop: '연안여객터미널 정류장', last: 23 * 60 },
  daebu: { stop: '방아머리선착장 정류장', last: 21 * 60 + 40 },
  gudo: { stop: '구도항 입구 정류장', last: 21 * 60 + 20 },
  sinjin: { stop: '안흥신항 정류장', last: 20 * 60 + 50 },
  daecheon: { stop: '대천항 여객터미널 정류장', last: 22 * 60 },
  hyang: { stop: '향화도항 정류장', last: 20 * 60 + 30 },
  mokpo: { stop: '목포항 여객터미널 정류장', last: 23 * 60 + 10 },
  wando: { stop: '완도항 여객터미널 정류장', last: 22 * 60 },
  paeng: { stop: '팽목항 정류장', last: 20 * 60 + 40 },
  nok: { stop: '녹동항 정류장', last: 21 * 60 },
  yeosu: { stop: '여수항 여객터미널 정류장', last: 23 * 60 },
  tong: { stop: '통영항 여객터미널 정류장', last: 22 * 60 + 30 },
  gunsan: { stop: '군산항 연안여객터미널 정류장', last: 22 * 60 },
  pohang: { stop: '포항항 여객터미널 정류장', last: 22 * 60 },
  gang: { stop: '강릉항 정류장', last: 21 * 60 + 30 },
  jeju: { stop: '제주항 여객터미널 정류장', last: 23 * 60 + 20 },
  seong: { stop: '성산항 입구 정류장', last: 21 * 60 },
  songgong: { stop: '송공항 정류장', last: 20 * 60 + 30 },
  hwaheung: { stop: '화흥포항 정류장', last: 20 * 60 + 40 },
});

const absolute = n => Number.isFinite(n) && n >= 0 ? n : null;
const nextDay = n => Number.isFinite(n) && n >= DAY;

export function portLink(port) {
  return PORT_LINKS[port] || { stop: '항구 앞 연계 정류장', last: 21 * 60 };
}

export function arrivalHandoff({ port, scheduled, actual, walk = WALK_BUFFER, now = actual } = {}) {
  const link = portLink(port);
  const planned = absolute(scheduled);
  const landed = absolute(actual);
  const at = absolute(now);
  const delay = planned == null || landed == null ? 0 : Math.max(0, landed - planned);
  const walkReady = landed == null ? null : landed + Math.max(0, walk);
  const dayBase = landed == null ? 0 : Math.floor(landed / DAY) * DAY;
  const last = dayBase + link.last;
  const missed = walkReady != null && walkReady > last;
  const day = missed || (at != null && at > last) ? 1 : 0;
  return Object.freeze({ port, stop: link.stop, scheduled: planned, landed,
    delay, walk, walkReady, last, missed, day, nextDay: !!day });
}

export function recovery(options, { port, now, cancelled = false, walk = WALK_BUFFER } = {}) {
  const handoff = arrivalHandoff({ port, scheduled: now, actual: now, now, walk });
  const list = (Array.isArray(options) ? options : [])
    .filter(item => item && Number.isFinite(item.end))
    .map(item => ({ ...item, nextDay: nextDay(item.end),
      reason: cancelled ? 'cancelled' : (handoff.missed ? 'missed-bus' : 'available') }));
  const sameDay = list.filter(item => !item.nextDay);
  const chosen = sameDay[0] || list[0] || null;
  return Object.freeze({ handoff, options: list, chosen,
    mode: chosen ? (chosen.nextDay ? 'overnight' : 'same-day') : 'unavailable' });
}

export function resumeToken({ from, to, day = 0, revision = 0 } = {}) {
  return [from, to, day, revision].map(value => String(value ?? '')).join(':');
}

export const portLinks = PORT_LINKS;
