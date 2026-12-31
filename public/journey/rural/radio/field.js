import { distance, regions, route } from '../places.js';
import { clock } from '../daily.js';
import { ids, initial } from './desk.js';

// Use the same delivery locations as the freight game. These are fictional
// reporting assignments. They do not represent real recording facilities.
export const radius = 170;
export function spot(id, type) {
  if (!ids.includes(id)) return null;
  if (type === 'interview') return regions[id];
  if (type === 'record') return route(id, 'fair').at(-1);
  return null;
}

export function sample(ctx) {
  const position = ctx.position();
  return {
    ...clock(ctx.now()), actor: ctx.active(), position,
    near: (id, type) => distance(position, spot(id, type)) <= radius,
  };
}

// A single visit to a shared market may yield leads for multiple towns.
// Offer each recording separately so visiting a place never auto-awards it.
export function leads(state, position) {
  const items = [];
  for (const id of ids) {
    const row = state.stories[id] || initial();
    for (const [type, bit] of [['interview', 1], ['record', 2]]) {
      if (row.clues & bit) continue;
      const place = spot(id, type);
      const metres = distance(position, place);
      if (Number.isFinite(metres)) items.push({ id, type, place, metres });
    }
  }
  return items.sort((a, b) => a.metres - b.metres);
}
