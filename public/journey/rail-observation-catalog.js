import { observation, observationBadge, observationState } from './rail-expedition-observation.js';

export function observationCatalog(routes, storage, english = false) {
  return routes.map(route => {
    const state = observationState(storage, route);
    const stops = route.stops.map((station, index) => {
      const q = observation(route, index, english);
      return { station, index, id: q.id, prompt: q.prompt, found: !!state.value.found[q.id], misses: state.value.misses[q.id] || 0 };
    });
    return { route, stops, found: state.found, total: state.total, badge: observationBadge(storage, route) };
  });
}

export function catalogTotals(entries) {
  return entries.reduce((sum, entry) => ({
    found: sum.found + entry.found,
    total: sum.total + entry.total,
    badges: sum.badges + (entry.badge ? 1 : 0)
  }), { found: 0, total: 0, badges: 0 });
}

export function catalogTitle(english = false) {
  return english ? 'Field clue atlas' : '현장 단서 도감';
}

export function catalogStateLabel(entry, english = false) {
  const progress = entry.found + ' / ' + entry.total;
  return english ? 'Discovered ' + progress : '발견 ' + progress;
}
