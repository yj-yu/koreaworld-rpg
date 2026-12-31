// Keep only references. Never trust a destination or a reward from a prior save.
export const maxStops = 8;
const planKey = actor => 'seoulworld-rpg.journey.plan.v1.' + encodeURIComponent(actor);
const validId = id => typeof id === 'string' && id.length <= 70 &&
  /^(?:(?:rural|islands):[a-z0-9]+|trails:\d+-\d+-\d+)$/.test(id);

export function planStore(actor, storage) {
  const key = planKey(actor);
  const get = () => storage ?? globalThis.localStorage;
  let snapshot;
  function read() {
    try {
      const raw = get().getItem(key);
      if (raw !== null && raw.length > 1024) return null;
      const items = raw === null ? [] : JSON.parse(raw);
      if (!Array.isArray(items) || items.length > maxStops ||
          !items.every(validId) || new Set(items).size !== items.length) return null;
      snapshot = raw;
      return items;
    } catch { return null; }
  }

  function edit(action, id) {
    const expected = snapshot;
    const list = read();
    if (!list) return 'unavailable';
    if (snapshot !== expected) return 'conflict';
    if (action === 'reorder') {
      if (!Array.isArray(id) || id.length !== list.length ||
          !list.every(key => id.includes(key)) || id[0] !== list[0] ||
          id.at(-1) !== list.at(-1)) return 'invalid';
      return persist(id);
    }
    if (action === 'append') {
      // One write, including both banks of a crossing. A full itinerary or
      // stale tab must never leave half of a suggested trip in storage.
      if (!Array.isArray(id) || !id.length || id.length > maxStops ||
          !Array.from(id).every(validId)) return 'invalid';
      if (list.length + id.length > maxStops) return 'full';
      if (new Set([...list, ...id]).size !== list.length + id.length) return 'duplicate';
      list.push(...id);
      return persist(list);
    }
    if (!validId(id)) return 'invalid';
    const i = list.indexOf(id);
    if (action === 'add') {
      if (i !== -1) return 'duplicate';
      if (list.length >= maxStops) return 'full';
      list.push(id);
    } else if (action === 'remove' && i >= 0) {
      list.splice(i, 1);
    } else if (action === 'earlier' && i > 0) {
      [list[i - 1], list[i]] = [list[i], list[i - 1]];
    } else return 'invalid';
    return persist(list);
  }

  function persist(list) {
    try {
      const next = JSON.stringify(list);
      get().setItem(key, next);
      snapshot = next;
      return 'saved';
    } catch { return 'unavailable'; }
  }
  return { read, edit };
}

export function destination(kind, key) {
  if (typeof key !== 'string' || !validId(kind + ':' + key)) return;
  if (kind === 'rural') return { region:key };
  if (kind === 'islands') return { from:key };
  if (kind === 'trails') return { key };
}

// Same scale as the distance labels in the trade panel. Distances never
// imply a walkable path, especially across an inlet or national park.
export function offset(origin, point) {
  if (!origin || !point) return null;
  const east = (point.lon - origin.lon) * 111320 * Math.cos((point.lat + origin.lat) * Math.PI / 360);
  const north = (point.lat - origin.lat) * 111195;
  const distance = Math.hypot(east, north);
  if (!Number.isFinite(distance)) return null;
  return { east, north, distance };
}

export const normalize = text => text.toLowerCase().replace(/\s/g, '');

export function candidatePage(ranked, kind, query, page) {
  const needle = normalize(query);
  const start = page * 5;
  if (!kind && !needle) return { total:ranked.length, items:ranked.slice(start, start + 5) };
  const items = [];
  let total = 0;
  for (const item of ranked) {
    if (kind && item.point.kind !== kind || needle && !item.search.includes(needle)) continue;
    if (total >= start && items.length < 5) items.push(item);
    total++;
  }
  return { total, items };
}

// A trail can have many sections with the same name. Keep translations
// local to a single search so changing the language never leaves stale hits.
export function placeLabel(name, t, translations) {
  let label = translations.get(name);
  if (!label) {
    const text = t(name);
    label = { text, display:normalize(text), local:text === name ? '' : normalize(name) };
    translations.set(name, label);
  }
  return label;
}

export function candidates(points, selected, start, kind, query, t) {
  const needle = normalize(query);
  const matches = [];
  const translations = new Map();
  for (const point of points) {
    if (kind && point.kind !== kind || selected.includes(point.id)) continue;
    const label = placeLabel(point.name, t, translations);
    const name = label.text + (point.suffix || '');
    const suffix = point.suffix ? normalize(point.suffix) : '';
    // A normalized query cannot span the translated and local names.
    const search = label.local ? [label.display, suffix, '\n', label.local, suffix].join('')
      : label.display + suffix;
    if (needle && !search.includes(needle)) continue;
    const delta = offset(start, point);
    matches.push({ point, name, search, distance:delta?.distance ?? Infinity });
  }
  return matches.sort((a, b) => a.distance - b.distance || a.point.id.localeCompare(b.point.id));
}

export function buildIndex(regions, piers, rows) {
  const points = new Map();
  function add(kind, key, { name, lat, lon }, suffix = '') {
    const id = kind + ':' + key;
    if (!validId(id) || !Number.isFinite(lat) || !Number.isFinite(lon) ||
        lat < 32 || lat > 39 || lon < 124 || lon > 132 || !name) return;
    points.set(id, { id, kind, key, name, lat, lon, suffix });
  }
  for (const [key, place] of Object.entries(regions)) add('rural', key, place);
  for (const [key, place] of Object.entries(piers)) add('islands', key, place);
  for (const row of rows) add('trails', row.key, row, ' ' + row.run + '-' + row.part);
  return points;
}
