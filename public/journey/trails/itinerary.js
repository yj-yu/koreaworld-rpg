import { distance } from './line.js';
import { finished } from './journal.js';

const compact = text => text.toLowerCase().replace(/[\s()-]/g, '');
export function searchable(rows, pos, t, legs) {
  const translated = new Map();
  return rows.map(row => {
    const entry = legs[row.key];
    const done = finished(row, entry);
    const started = entry?.revision === row.revision && !done;
    if (!translated.has(row.name)) translated.set(row.name, t(row.name));
    const name = translated.get(row.name);
    return {
      row, done, started, name,
      search: compact(row.name + ' ' + name),
      range: pos ? distance(pos, row) : null,
      at: done ? row.length : started ? Math.min(row.length, entry.at) : 0
    };
  });
}

export function results(index, { group = 'all', query = '', order = 'near' } = {}) {
  const tokens = query.toLowerCase().trim().split(/\s+/).map(compact).filter(Boolean);
  const items = index.filter(item => {
    if (!tokens.every(s => item.search.includes(s))) return false;
    switch (group) {
      case 'all': return true;
      case 'open': return item.started;
      case 'done': return item.done;
      case 'new': return !item.done && !item.started;
      case 'lookout': return item.row.views > 0;
      case 'short': return item.row.length <= 2000;
      case 'linked': return item.row.parts > 1 && item.row.part === 1;
      default: return item.row.group === group;
    }
  });
  // Stable ties preserve the original route order. No coordinate projection
  // or translation work in sort comparisons or as the user types.
  switch (order) {
    case 'near': return items.sort((a,b) => a.range - b.range);
    case 'length': return items.sort((a,b) => a.row.length - b.row.length);
    case 'climb': return items.sort((a,b) => b.row.gain - a.row.gain);
    case 'views': return items.sort((a,b) => b.row.views - a.row.views);
    default: return items;
  }
}

// Retain only the short connected chain while the handset is closed.
// Two parts of the same named route can have a large unmapped gap.
export function itinerary(rows, row) {
  const id = row.key.split('-')[0];
  return rows.filter(r => r.key.split('-')[0] === id && r.run === row.run)
    .sort((a,b) => a.part - b.part);
}

export function nextLeg(line, chain) {
  const { row } = line;
  const next = chain.find(r => r.part === row.part + 1);
  if (!next || next.run !== row.run || next.name !== row.name ||
      next.key !== row.key.replace(/-\d+$/, '-' + next.part) ||
      distance(next, line.points.at(-1)) > 1.5) return null;
  return next;
}

export function chainStatus(chain, legs) {
  let total = 0, walked = 0, count = 0;
  for (const r of chain) {
    const e = legs[r.key];
    total += r.length;
    if (finished(r, e)) {
      walked += r.length;
      count++;
    } else if (e?.revision === r.revision) {
      walked += Math.min(e.at, r.length);
    }
  }
  return { total, walked, count };
}
