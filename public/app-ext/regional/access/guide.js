import { checkAbort } from '../abort.js';
import { appendStop, candidates, copyStop, MAX_STOPS, RADII } from './plan.js';
import { categories, nearby, nextNearby } from './nearby.js';
import { bearing, choices, chooseOrigin, itinerary, types, unavailable } from './view.js';

let currentGuide;

function showMatches(state, context, radius) {
  const options = candidates(state.stops, state.result.rows, radius, state.landing);
  return choices({ ...state, radius, options, next: nextNearby(state.result, radius) }, context);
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
  checkAbort(signal);
  const [prefix, command, value, ...extra] = action.split(':');
  if (prefix !== 'access' || extra.length) throw Error('Invalid access action');
  if (command.startsWith('current')) {
    currentGuide ??= (await import('./current.js')).currentGuide;
    checkAbort(signal);
    return currentGuide(command, value, context);
  }
  if (command.startsWith('trip')) {
    const { tripGuide } = await import('./editor.js');
    checkAbort(signal);
    return tripGuide(command, value, context);
  }
  if (command === 'choose') {
    if (!previous?.rows?.length || previous.rows.length > 14 || previous.access) throw Error('Expected search results');
    const base = { head: previous.head, rows: previous.rows.map(copyStop) };
    if (previous.pager) base.pager = previous.pager;
    // Only the results view carries a bearing. Derive it again from game
    // coordinates since copyStop intentionally strips display-only text.
    const origin = base.pager?.current?.origin;
    if (origin) for (const row of base.rows) row[5] = bearing(row[3] - origin.x, row[4] - origin.z).trim();
    return chooseOrigin({ base, stops: [] }, context);
  }
  const state = previous.access;
  const { base, stops, landing } = state;
  if (command === 'results' || (!stops.length && command === 'back')) return base;
  if (!stops.length && command === 'start') {
    return itinerary({ base, stops: appendStop([], selected(base.rows, value)) }, context);
  }
  if (!stops.length) throw Error('Choose a starting point');
  if (command === 'back') return itinerary({ base, stops }, context);
  if (command === 'undo' && stops.length > 1) {
    return itinerary({ base, stops: stops.slice(0, -1) }, context);
  }
  if (command.startsWith('local')) {
    const { localGuide } = await import('./local-guide.js');
    checkAbort(signal);
    return localGuide(command, value, state, context);
  }
  if (['ferry', 'ferryleg', 'sail', 'sailto'].includes(command)) {
    const [guide, ports] = await Promise.all([import('./ferry.js'), import('../../../harbours/ports.js')]);
    checkAbort(signal);
    return guide.ferryGuide(command, value, state, context, ports);
  }
  if (command.startsWith('train')) {
    const { trainGuide } = await import('./train-guide.js');
    checkAbort(signal);
    return trainGuide(command, value, state, context);
  }
  if (command.startsWith('bongyang')) {
    const { bongyangNightGuide } = await import('./bongyang-night.js');
    checkAbort(signal);
    return bongyangNightGuide(command, value, state, context);
  }
  if (command.startsWith('link')) {
    const { linkGuide } = await import('./link-guide.js');
    checkAbort(signal);
    return linkGuide(command, value, state, context);
  }
  if (command.startsWith('coach')) {
    const { coachGuide } = await import('./coach.js');
    checkAbort(signal);
    return coachGuide(command, value, state, context);
  }
  if (command.startsWith('bus')) {
    const { busGuide } = await import('./bus.js');
    checkAbort(signal);
    return busGuide(command, value, state, context);
  }
  if (command.startsWith('rail')) {
    const { railGuide } = await import('./rail.js');
    checkAbort(signal);
    return railGuide(command, value, state, context);
  }
  if (stops.length >= MAX_STOPS) throw Error('Stop limit reached');
  // Onward sailings have a fixed 2 km range. Do not read faraway
  // pages that a land itinerary could use when changing the radius.
  const around = (kind, current) => nearby(landing || stops.at(-1), kind, context, current,
    landing ? RADII[0] : RADII.at(-1), current && state.result?.scope);
  if (command === 'types') return types({ base, stops, landing }, context);
  if (command === 'find' || (command === 'retry' && state.failed)) {
    const kind = command === 'retry' ? state.kind : value;
    if (!categories.includes(kind)) throw Error('Unknown place type');
    let result;
    try {
      result = await around(kind);
    } catch {
      checkAbort(signal);
      return unavailable({ base, stops, landing, kind, failed: true });
    }
    checkAbort(signal);
    return showMatches({ base, stops, landing, kind, result }, context, RADII[0]);
  }
  if (command === 'nearpage' && state.result) {
    const past = state.past || [];
    const forward = value === 'next';
    const current = forward ? state.next : value === 'prev' && past.at(-1);
    if (!current) throw Error('Invalid nearby page');
    const result = await around(state.kind, current);
    checkAbort(signal);
    const history = forward ? [...past, state.result.current] : past.slice(0, -1);
    return showMatches({ base, stops, landing, result, kind: state.kind, past: history }, context, state.radius);
  }
  if (command === 'radius' && state.result && !landing) return showMatches(state, context, Number(value));
  if (command === 'add' && state.options) {
    return itinerary({ base, stops: appendStop(stops, selected(state.options, value).row) }, context);
  }
  throw Error('Invalid access action');
}
