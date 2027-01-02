// The round of a day in a mountain temple: what goes on at an hour. Pure rules, tested by tests/temples-day.mjs. Hours and their sources: data/temples/temples.json;
// what a temple does not publish follows the usual hours there, `said` names those that it does.
// Sources of the order: the round of the dawn, the song at the small bell, the four instruments, the service; the monks go back to their quarters in file
//   (안행), eat, clean, hold the offering of the late morning, eat at half past eleven, work together in the afternoon, and end about nine (Unmunsa, Kyunghyang
//   Shinmun 2026-07-21; Encyclopedia of Korean Culture; Dongguk University). A meal takes about half an hour (Songgwangsa, 2015), the evening service
//   about 25 minutes (Woljeongsa, a visitor), the instruments sound 20 to 30 minutes before a service (National Gugak Center).
// ESTIMATED: how long the dawn service, the cleaning and the work of the afternoon take.
const MEAL = .5;
const SERVICE = { dawn: .6, late: 1, evening: 25 / 60 };
const LEAD = 25 / 60; // the first of the four instruments sounds this long before a service
const ROUND = .2; // the round of the dawn takes at least this
const CLEAN = 1.25;
const TOGETHER = [13.5, 15.75]; // work together

/** The parts of the day in order: [{ id, from, to }] hours, from the round of the dawn to the end of the night. What is not covered is free time */
export function timetable(day) {
  const drums = day.drums ?? day.evening - LEAD;
  const first = Math.max(day.round + ROUND, day.dawn - LEAD);
  const evening = Math.max(drums + .1, day.evening);
  return [
    { id: 'round', from: day.round, to: first },
    { id: 'dawnSet', from: first, to: day.dawn },
    { id: 'dawn', from: day.dawn, to: day.dawn + SERVICE.dawn },
    { id: 'breakfast', from: day.breakfast, to: day.breakfast + MEAL },
    { id: 'clean', from: day.breakfast + MEAL, to: day.breakfast + MEAL + CLEAN },
    { id: 'late', from: day.late, to: day.late + SERVICE.late },
    { id: 'lunch', from: day.lunch, to: day.lunch + MEAL },
    { id: 'work', from: TOGETHER[0], to: TOGETHER[1] },
    { id: 'supper', from: day.supper, to: day.supper + MEAL },
    { id: 'eveningSet', from: drums, to: evening },
    { id: 'evening', from: evening, to: evening + SERVICE.evening },
    { id: 'night', from: day.out, to: day.round + 24 },
  ].filter((p, i, all) => p.to > p.from && !(i && p.from < all[i - 1].from));
}

/** The part that is on at an hour, 0 to 24, or null in free time. A later part takes over from one that has not ended */
export function partAt(table, hour) {
  let on = null;
  for (const p of table) if ((hour >= p.from && hour < p.to) || (p.to > 24 && hour < p.to - 24)) on = p;
  return on;
}

/** The next part after an hour that anybody can hear or join, for the board */
export function nextOf(table, hour, ids) {
  const list = table.filter(p => ids.includes(p.id));
  return list.find(p => p.from > hour) || list[0];
}

/** Whether visitors are let in: 'open', 'closed', or 'quiet' where no hours are published and the temple sleeps */
export function gateAt({ day, said }, hour, winter) {
  if (said.includes('close')) {
    const close = winter && day.closeWinter ? day.closeWinter : day.close;
    return hour >= (day.open ?? day.breakfast) && hour < close ? 'open' : 'closed';
  }
  return hour >= day.out || hour < day.round ? 'quiet' : 'open';
}

export const clock = hour => {
  const m = Math.round(hour * 60);
  return `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`;
};
