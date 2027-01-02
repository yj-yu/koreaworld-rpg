// Time-windowed regional road controls shared by vehicle navigation and the UI.
// Game time is supplied by the traffic manager; callers may persist snapshot() and restore().

const finite = Number.isFinite;
const keyOf = value => String(value ?? '').trim();
const edgeKey = edge => keyOf(edge?.closureId ?? edge?.roadId ?? edge?.roadName ?? edge?.name);

function activeAt(spec, now) {
  if (!spec) return false;
  if (spec.enabled === false) return false;
  const from = spec.from ?? -Infinity;
  const until = spec.until ?? Infinity;
  return now >= from && now < until;
}

export function createRoadClosureController({ now = () => 0 } = {}) {
  const closures = new Map();
  const turnBans = new Map();
  let revision = 0;
  let lastState = '';

  const touch = () => { revision++; lastState = ''; };
  const readNow = value => finite(value) ? value : Number(now()) || 0;
  const matches = (edge, spec) => {
    const k = edgeKey(edge);
    return !!k && (spec.edgeId == null || keyOf(spec.edgeId) === k || spec.roadIds?.map(keyOf).includes(k));
  };
  const closed = (edge, at = readNow()) => {
    for (const spec of closures.values()) if (matches(edge, spec) && activeAt(spec, at)) return spec;
    return null;
  };
  const turnKey = (from, to) => keyOf(from?.closureId ?? from?.roadId ?? from?.roadName ?? from?.name) + '>' +
    keyOf(to?.closureId ?? to?.roadId ?? to?.roadName ?? to?.name);
  const turnBlocked = (from, to, at = readNow()) => {
    const k = turnKey(from, to);
    const spec = turnBans.get(k);
    return activeAt(spec, at) ? spec : null;
  };

  return {
    set(id, spec = {}) {
      const k = keyOf(id);
      if (!k) return false;
      closures.set(k, { ...spec, id: k });
      touch();
      return true;
    },
    setTurnBan(fromId, toId, spec = {}) {
      const k = keyOf(fromId) + '>' + keyOf(toId);
      if (k === '>') return false;
      turnBans.set(k, { ...spec, id: k });
      touch();
      return true;
    },
    remove(id) {
      const changed = closures.delete(keyOf(id));
      if (changed) touch();
      return changed;
    },
    removeTurnBan(fromId, toId) {
      const changed = turnBans.delete(keyOf(fromId) + '>' + keyOf(toId));
      if (changed) touch();
      return changed;
    },
    clear() {
      if (!closures.size && !turnBans.size) return false;
      closures.clear(); turnBans.clear(); touch(); return true;
    },
    sync(source) {
      const rows = Array.isArray(source) ? source : source?.closures;
      if (!Array.isArray(rows)) return false;
      closures.clear();
      for (const row of rows) if (row?.id != null) closures.set(keyOf(row.id), { ...row, id: keyOf(row.id) });
      turnBans.clear();
      for (const row of source?.turnBans || []) {
        if (row?.from != null && row?.to != null) turnBans.set(keyOf(row.from) + '>' + keyOf(row.to), { ...row });
      }
      touch();
      return true;
    },
    isClosed(edge, at) { return !!closed(edge, at); },
    blocksTurn(from, to, at) { return !!turnBlocked(from, to, at); },
    reason(edge, at) {
      const spec = closed(edge, at);
      return spec?.label || spec?.reason || (spec ? 'road-closed' : '');
    },
    legal(edge, at) { return !closed(edge, at); },
    revision: () => revision,
    routeStamp(at) {
      const t = readNow(at);
      const rows = [...closures.values()].filter(s => activeAt(s, t)).map(s => [s.id, s.until ?? null]);
      const turns = [...turnBans.values()].filter(s => activeAt(s, t)).map(s => [s.id, s.until ?? null]);
      return JSON.stringify([rows, turns]);
    },
    snapshot() {
      return {
        version: 1,
        revision,
        closures: [...closures.values()].map(s => ({ ...s })),
        turnBans: [...turnBans.values()].map(s => ({ ...s, fromEdge: s.id.split('>')[0], toEdge: s.id.split('>')[1] })),
      };
    },
    restore(state) {
      if (!state || state.version !== 1) return false;
      closures.clear(); turnBans.clear();
      for (const row of state.closures || []) if (row?.id != null) closures.set(keyOf(row.id), { ...row });
      for (const row of state.turnBans || []) {
        const fromEdge = row?.fromEdge ?? (typeof row?.from === 'string' ? row.from : null);
        const toEdge = row?.toEdge ?? (typeof row?.to === 'string' ? row.to : null);
        if (fromEdge != null && toEdge != null) turnBans.set(keyOf(fromEdge) + '>' + keyOf(toEdge), { ...row });
      }
      revision = Number.isFinite(state.revision) ? state.revision : revision + 1;
      lastState = '';
      return true;
    },
    status(at) {
      const t = readNow(at);
      const active = [...closures.values()].filter(s => activeAt(s, t)).map(s => ({
        id: s.id, label: s.label || s.reason || s.id, until: s.until ?? null
      }));
      return { revision, active, routeStamp: this.routeStamp(t) };
    },
  };
}
