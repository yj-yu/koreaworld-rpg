import { letters } from './letters.js';
import { seaLetters } from './sea-letters.js';

export const commissions = [...letters, ...seaLetters];

export function chapter(state, story) {
  const events = state.log.filter(row => row.letter?.id === story.id);
  const stage = events.length;
  const first = events[0]?.letter.choice;
  const second = events[1]?.letter.choice;
  const destination = story.stops[stage];
  const present = state.at === destination;
  const receipts = state.log.filter(row => row.from === destination && row.day > (events.at(-1)?.day || 0));
  const street = receipts.some(row => row.action === 'street');
  const rest = receipts.some(row => row.action === 'mend');
  const performance = receipts.some(row => row.show);
  const ending = stage === 3 ? 2 * first + second : null;
  return {
    stage, first, second, destination, present, events, street, rest, performance, ending,
    text: stage === 0 ? story.opening : stage === 1 ? story.middle[first] :
      stage === 2 ? story.arrival : story.endings[ending],
  };
}

export function commission(state, arg) {
  if (typeof arg !== 'string') return null;
  const [id, round, route, extra] = arg.split('.');
  const story = commissions.find(item => item.id === id);
  if (!story || extra !== undefined || (route !== '0' && route !== '1')) return null;
  const step = chapter(state, story);
  if (!step.present || String(step.stage) !== round || step.stage >= 3) return null;
  const choice = Number(route);
  const letter = { id, stage: step.stage, choice };
  if (step.stage === 0) {
    const offer = story.offers[choice];
    return { income: -offer.cost, fame: Number(offer.cost > 0), letter };
  }
  if (step.stage === 1) {
    const task = story.tasks[choice];
    if (!step[task.need]) return { error: task.need };
    return { income: 6, guests: 4, fame: 1, letter };
  }
  if (choice !== 0) return null;
  if (!step.performance && !step.street) return { error: 'audience' };
  const paid = step.performance;
  return { income: paid ? 30 : 17, guests: paid ? 18 : 9, fame: paid ? 4 : 2, letter };
}

export function readLetter(row) {
  const { id, stage, choice } = row.letter;
  const story = commissions.find(item => item.id === id);
  if (stage === 0) return story.offers[choice].reply;
  if (stage === 1) return story.tasks[choice].clue;
  return story.keepsake;
}

// Preview one possible delivery assuming the troupe travels along
// available routes, rests, and busks as needed.
// Actual fares, wear and weather are decided by the same tour reducer.
export function itinerary(state, story, prefs, operations) {
  if (![0, 1].includes(prefs.offer) || ![0, 1].includes(prefs.task) ||
      !['fast', 'cheap'].includes(prefs.transport)) return null;
  let cursor = state;
  const { advance, routes, follow } = operations;
  const initial = chapter(cursor, story);
  const stops = [];
  const apply = command => {
    const next = advance(cursor, command);
    if (!next) return false;
    cursor = next;
    return true;
  };
  function earn() {
    if (apply('street')) return true;
    return apply('mend') && apply('street');
  }
  for (let i = initial.stage; i < 3; i++) {
    const target = story.stops[i];
    while (cursor.at !== target) {
      const options = routes(cursor).get(target);
      if (!options) {
        if (!earn()) return null;
        continue;
      }
      const trip = follow(cursor, options[prefs.transport], false);
      if (!trip || trip.day <= cursor.day) return null;
      cursor = trip;
    }
    const visit = chapter(cursor, story);
    const arrival = cursor.day;
    const select = i === 0 ? prefs.offer : i === 1 ? prefs.task : 0;
    if (i === 0) {
      while (cursor.coins < story.offers[select].cost) if (!earn()) return null;
    }
    if (i === 1) {
      const need = story.tasks[select].need;
      if (need === 'rest' && !visit.rest && !apply('mend')) return null;
      if (need === 'street' && !visit.street && !earn()) return null;
    }
    if (i === 2 && !visit.street && !visit.performance && !earn()) return null;
    if (!apply('letter:' + story.id + '.' + i + '.' + select)) return null;
    stops.push({ at: target, arrival, day: cursor.day - 1, balance: cursor.coins });
  }
  const actions = cursor.log.slice(state.log.length);
  return { stops, actions, end: cursor };
}
