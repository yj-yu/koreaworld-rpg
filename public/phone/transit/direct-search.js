// A compound search narrows a single service, never a chain of transfers.
// Keep separators in public line names (e.g. 인제-01). A bare number can
// be a platform ID, so only 번 or @ explicitly introduces a line.
export function parseDirect(text) {
  const parts = text.trim().split(/->|→/);
  if (parts.length > 2) return null;
  const toward = parts.length === 2;
  const end = toward ? parts[1].trim() : '';
  if (toward && !end) return null;
  const start = parts[0].trim();
  const at = start.indexOf('@');
  if (at >= 0) {
    const line = start.slice(0, at).trim();
    const place = start.slice(at + 1).trim();
    return line && place ? { line, place, end } : null;
  }
  const numbered = /^(.+?번)\s+(.+)$/u.exec(start);
  if (numbered) return { line: numbered[1], place: numbered[2], end };
  if (!toward) return null;
  if (start.endsWith('번')) return { line: start, place: '', end };
  return { line: '', place: start, end };
}

// Store only the final usable visit for each matching variant. A loop
// can serve the same boarding sign on both sides of the requested exit.
// Weak keys also let the old timetable go when the player changes area.
function accepts(cutoffs) {
  return (route, visit) => visit < cutoffs.get(route);
}

export function directCalls(pack, acceptsLine, target, canExit, mark) {
  const flags = new Uint8Array(pack.stops.length);
  const cutoffs = new WeakMap();
  // 0 unknown, 1 no match, 2 match. Translate each sign at most once
  // even on an arterial road shared by hundreds of branches.
  const matches = new Uint8Array(pack.stops.length);
  for (const route of pack.routes || []) {
    if (!acceptsLine(route)) continue;
    const calls = route.stops;
    for (let i = calls.length - 1; i > 0; i--) {
      const stop = calls[i];
      if (!matches[stop]) matches[stop] = canExit(stop) && target(pack.stops[stop]) ? 2 : 1;
      if (matches[stop] !== 2) continue;
      if (mark(flags, route, i)) cutoffs.set(route, i);
      break;
    }
  }
  return { flags, accept: accepts(cutoffs) };
}
