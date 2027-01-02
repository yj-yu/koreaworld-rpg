// Keep live regional road controls synchronized with the vehicle route.
// The map/phone may expose either a feed object or a plain controls array;
// this adapter gives both forms the same replace-and-replan semantics.
const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));

function rowsOf(value) {
  if (Array.isArray(value)) return value;
  if (value && Array.isArray(value.controls)) return value.controls;
  return null;
}

function readSource(source) {
  try { return typeof source === 'function' ? source() : source; } catch { return null; }
}

function signature(rows) {
  return JSON.stringify(rows.map(row => clone(row)).sort((a, b) => String(a?.id ?? '').localeCompare(String(b?.id ?? ''))));
}

export function createRegionalControlFeedSync(guidance, { now = () => Date.now() } = {}) {
  if (!guidance?.replaceControlFeed) throw new TypeError('A regional guidance controller is required');
  let remembered = null;
  let last = null;

  const remember = feed => {
    const rows = rowsOf(feed);
    if (!rows) return false;
    remembered = { feed: clone(feed), signature: signature(rows) };
    last = remembered.signature;
    return true;
  };

  const sync = ({ map = null, game = null } = {}) => {
    const candidates = [
      readSource(map?.regionalControlFeed),
      readSource(map?.regionalControls),
      readSource(game?.regionalControlFeed),
      readSource(game?.regionalControls),
    ];
    const feed = candidates.find(value => rowsOf(value));
    if (!feed) return { changed: false, removed: [], accepted: [], rejected: [] };
    const rows = rowsOf(feed), next = signature(rows);
    if (next === last) return { changed: false, removed: [], accepted: [], rejected: [] };
    const result = guidance.replaceControlFeed(feed, now());
    guidance.persist?.();
    last = next;
    remembered = { feed: clone(feed), signature: next };
    return { changed: true, ...result };
  };

  sync.remember = remember;
  sync.reset = () => { last = null; remembered = null; };
  sync.lastFeed = () => clone(remembered?.feed);
  return sync;
}
