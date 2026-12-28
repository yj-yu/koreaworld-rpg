import { appendStop, candidates, copyStop, MAX_STOPS, RADII } from './plan.js';
import { categories, nearby } from './nearby.js';
import { choices, chooseOrigin, itinerary, types, unavailable } from './view.js';

function showMatches(state, context, radius) {
  const options = candidates(state.stops, state.result.rows, radius);
  return choices({ ...state, radius, options }, context);
}

function selected(items, key) {
  if (!/^(0|[1-9]\d*)$/.test(key) || +key >= items.length) throw Error('Invalid place selection');
  return items[+key];
}

// An access session is owned by the currently visible search guide. Keep
// only the original results, current stops and the last bounded lookup.
// No reference chain to prior pages survives a new category or undo.
export async function accessGuide(action, context) {
  const { previous, signal } = context;
  signal.throwIfAborted();
  const [prefix, command, value, ...extra] = action.split(':');
  if (prefix !== 'access' || extra.length) throw Error('Invalid access action');
  if (command.startsWith('trip')) {
    const { tripGuide } = await import('./editor.js');
    signal.throwIfAborted();
    return tripGuide(command, value, context);
  }
  if (command === 'choose') {
    if (!previous?.rows?.length || previous.rows.length > 14 || previous.access) throw Error('Expected search results');
    const base = { head: previous.head, rows: previous.rows.map(copyStop) };
    if (previous.pager) base.pager = previous.pager;
    return chooseOrigin({ base, stops: [] }, context);
  }
  const state = previous.access;
  const { base, stops } = state;
  if (command === 'results' || (!stops.length && command === 'back')) return base;
  if (!stops.length && command === 'start') {
    return itinerary({ base, stops: appendStop([], selected(base.rows, value)) }, context);
  }
  if (!stops.length) throw Error('Choose a starting point');
  if (command === 'back') return itinerary({ base, stops }, context);
  if (command === 'undo' && stops.length > 1) {
    return itinerary({ base, stops: stops.slice(0, -1) }, context);
  }
  if (command.startsWith('train')) {
    const { trainGuide } = await import('./train-guide.js');
    signal.throwIfAborted();
    return trainGuide(command, value, state, context);
  }
  if (command.startsWith('link')) {
    const { linkGuide } = await import('./link-guide.js');
    signal.throwIfAborted();
    return linkGuide(command, value, state, context);
  }
  if (command.startsWith('coach')) {
    const { coachGuide } = await import('./coach.js');
    signal.throwIfAborted();
    return coachGuide(command, value, state, context);
  }
  if (command.startsWith('bus')) {
    const { busGuide } = await import('./bus.js');
    signal.throwIfAborted();
    return busGuide(command, value, state, context);
  }
  if (command.startsWith('rail')) {
    const { railGuide } = await import('./rail.js');
    signal.throwIfAborted();
    return railGuide(command, value, state, context);
  }
  if (stops.length >= MAX_STOPS) throw Error('Stop limit reached');
  if (command === 'types') return types({ base, stops }, context);
  if (command === 'find' || (command === 'retry' && state.failed)) {
    const kind = command === 'retry' ? state.kind : value;
    if (!categories.includes(kind)) throw Error('Unknown place type');
    let result;
    try {
      result = await nearby(stops.at(-1), kind, context);
    } catch {
      signal.throwIfAborted();
      return unavailable({ base, stops, kind, failed: true });
    }
    signal.throwIfAborted();
    return showMatches({ base, stops, kind, result }, context, RADII[0]);
  }
  if (command === 'radius' && state.result) return showMatches(state, context, Number(value));
  if (command === 'add' && state.options) {
    return itinerary({ base, stops: appendStop(stops, selected(state.options, value).row) }, context);
  }
  throw Error('Invalid access action');
}
