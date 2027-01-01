// Resolve surveyed turn records into stable edge-pair restrictions.
// Records accept edge ids as either from/to or in/out and may be scoped by node.
export const PAIR = 1000003;
export const REACH = 180;
const idOf = (value) => typeof value === 'object' ? value?.id : value;
const pairOf = (a, b) => idOf(a) * PAIR + idOf(b);

export function resolveTurns(records = [], graph = {}, fromEdge = null, fromNode = 0, extraBlocked = null) {
  const pairs = new Set();
  const fromId = idOf(fromEdge);
  for (const record of records || []) {
    const a = idOf(record.from ?? record.in ?? record.incoming);
    const b = idOf(record.to ?? record.out ?? record.outgoing);
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    if (record.node != null && record.node !== fromNode && record.node !== graph?.edgeNodes?.[a]?.v) continue;
    const key = pairOf(a, b);
    if (!extraBlocked || !extraBlocked(key)) pairs.add(key);
  }
  return { pairs, from: fromId, node: fromNode };
}

export function edgePair(from, to) { return pairOf(from, to); }
