// The notebook belongs inside the current body's existing visit save. Store
// only route identifiers and decisions. Never trust serialized stock or yield.
import { routes } from './seasons.js';
import { replay, report, capacity, full } from './harvest.js';

export function readBook(saved) {
  const best = {};
  if (saved?.version === 1) for (const route of routes) {
    const n = saved.best?.[route.id];
    if (!Number.isSafeInteger(n) || n <= 0 || n % 10 > capacity ||
      Math.floor(n / 10) % 10 > route.kit ||
      Math.floor(n / 100) > full * 2 * route.seasons.length) continue;
    best[route.id] = n;
  }
  const route = routes.find(r => r.id === saved?.run?.id);
  let current = null;
  if (saved?.version === 1 && route) {
    const { moves, z } = saved.run;
    if (Number.isFinite(z) && Math.abs(z) < 1e6) {
      const game = replay(route, z, moves);
      if (game && !report(game).done) current = { game, z };
    }
  }
  return { best, current };
}

export const movesOf = game => game.history.map(h => h.choices);

export function writeBook(best, game, z) {
  const { done, rank } = report(game);
  const id = game.route.id;
  const nextBest = { ...best };
  if (rank > (best[id] || 0)) nextBest[id] = rank;
  return { version:1, best:nextBest, run:done ? null : { id, z, moves:movesOf(game) } };
}

// Both a board in town and the allotment itself can open the same practice
// year. Decline a late write if another visit has already replaced this save.
export function notebook() {
  const god = globalThis.__god;
  const owner = god?.s;
  let snapshot = owner?.visit?.uses?.allotment;
  const book = readBook(snapshot);
  return {
    ...book,
    record(game, z) {
      const next = writeBook(book.best, game, z);
      book.best = next.best;
      book.current = next.run ? { game, z } : null;
      if (!owner || owner !== globalThis.__god?.s || owner.visit?.uses?.allotment !== snapshot ||
          (snapshot?.version && snapshot.version !== 1)) return false;
      owner.visit ||= {};
      owner.visit.uses ||= {};
      owner.visit.uses.allotment = snapshot = next;
      god.sv?.();
      return true;
    },
    progress:() => book,
  };
}
