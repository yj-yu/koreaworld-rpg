import { journey, walking } from '../people/journey.js';
import { situation } from '../people/session.js';
import { programs } from './programs.js';

export const modes = [
  ['원래 약속', 'Original'],
  ['다시 약속', 'Reschedule'],
  ['이동 녹음', 'Field kit']
];

export const reasons = {
  early: ['아직 도착하지 않았어요.', 'The traveler has not arrived.'],
  bulletin: ['고정 방송과 겹쳐요.', 'This overlaps the fixed broadcast.'],
  kit: ['이동 녹음 장비가 이미 예약됐어요.', 'The single field kit is booked.'],
  overlap: ['다른 사람과 방송 시간이 겹쳐요.', 'Another conversation is on air.'],
  setup: ['다음 연결 준비 시간이 부족해요.', 'There is too little changeover time.']
};

function intersects(start, end, a, b) {
  return start < b && a < end;
}

function options(scene, show, trip, i) {
  const person = scene.people[i];
  const host = show.guests[i];
  const walk = walking(host.meters, person.speed);
  const slots = [];
  const windows = [
    [person.open, person.close],
    [host.later, host.later + 180],
    [person.open, Math.min(host.later - 30, person.close + 240)]
  ];
  // The availability window is for the start of the interview. Endpoints
  // of broadcasts are half open, so adjacent studio bookings can touch
  // the fixed bulletin. Switching guests requires additional setup.
  for (const [mode, [open, close]] of windows.entries()) {
    const portable = mode === 2;
    const extraWalk = portable ? walk : 0;
    const length = portable ? 60 : host.length;
    for (let start = Math.ceil(open / 30) * 30; start <= close; start += 30) {
      const end = start + length;
      const ready = trip.arrival + extraWalk;
      const wait = Math.max(0, start - Math.max(trip.arrival, person.open));
      const delay = Math.max(0, start - person.close);
      const issue = start < ready ? 'early' :
        intersects(start, end, ...show.blackout) ? 'bulletin' : null;
      slots.push({
        id: slots.length, who: i, mode, start, end, ready, extraWalk,
        wait, delay, seconds: wait + delay, issue
      });
    }
  }
  return { slots, windows };
}

export function studio(level, hold) {
  const scene = situation(level);
  const show = programs[level];
  const riders = scene.people.map((person, i) => {
    const trip = journey(scene, i, hold);
    const host = show.guests[i];
    return { person, host, trip, ...options(scene, show, trip, i) };
  });
  const starts = riders.flatMap(r => r.slots.map(option => option.start));
  const ends = riders.flatMap(r => r.slots.map(option => option.end));
  const start = Math.floor(Math.min(...starts, show.blackout[0], ...riders.map(r => r.trip.arrival)) / 30) * 30;
  const end = Math.max(...ends, show.blackout[1]);
  return { level, hold, scene, show, riders, start, end };
}

export function conflict(a, b, gap) {
  if (a.mode === 2 && b.mode === 2) return 'kit';
  if (intersects(a.start, a.end, b.start, b.end)) return 'overlap';
  if (intersects(a.start, a.end + gap, b.start, b.end + gap)) return 'setup';
  return null;
}

export function evaluate(station, schedule) {
  const items = schedule.map((id, i) => id === null ? null : station.riders[i].slots[id]);
  const issues = [];
  let placed = 0, seconds = 0;
  items.forEach((item, i) => {
    if (!item) return;
    placed++;
    if (item.issue) issues.push({ reason: item.issue, ids: [i] });
    seconds += item.seconds;
    for (let j = 0; j < i; j++) {
      if (!items[j]) continue;
      const reason = conflict(item, items[j], station.show.changeover);
      if (reason) issues.push({ reason, ids: [j, i] });
    }
  });
  return { items, issues, placed, seconds, complete: placed === 3 && !issues.length };
}

// Branch and bound over three host calendars. Invalid solo slots and
// pair conflicts cannot be repaired by adding another guest, and costs
// never decrease along a partial plan. Prefer fewer changes among ties.
export function solve(station, schedule, pinned = null) {
  const lists = station.riders.map(({ slots }, i) => slots
    .filter(slot => !slot.issue && (pinned?.who !== i || pinned.id === slot.id))
    .sort((a, b) => a.seconds - b.seconds));
  let best = null;
  const chosen = [];
  function visit(i, seconds, changes) {
    if (i === lists.length) {
      if (!best || seconds < best.seconds || (seconds === best.seconds && changes < best.changes)) {
        best = { seconds, changes, ids: chosen.map(slot => slot.id) };
      }
      return;
    }
    for (const slot of lists[i]) {
      const total = seconds + slot.seconds;
      if (best && total > best.seconds) break;
      if (chosen.some(other => conflict(slot, other, station.show.changeover))) continue;
      chosen.push(slot);
      visit(i + 1, total, changes + Number(schedule[i] !== slot.id));
      chosen.pop();
    }
  }
  visit(0, 0, 0);
  return best;
}

export function suggestion(station, schedule, who) {
  const best = solve(station, schedule);
  if (!best || !best.changes) return null;
  const order = [who, (who + 1) % 3, (who + 2) % 3];
  const changed = order.filter(i => schedule[i] !== best.ids[i]);
  const i = changed.find(index => schedule[index] === null) ?? changed[0];
  return { who: i, id: best.ids[i], seconds: best.seconds };
}
