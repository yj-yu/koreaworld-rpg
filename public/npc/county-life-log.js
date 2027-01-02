// The follow-up to a neighborhood stamp is a multi-day observation journal.
// No route, NPC, meal, relationship or reward is fabricated by this module.
// A district is the same key as district-stories.js, including its province;
// a centre-name fallback without a verified district is not an observation.
export const VERSION = 2;
export const MAX_DISTRICTS = 256;
export const MAX_SAVE_BYTES = 320000;
export const CHAPTERS = ['talk', 'meal', 'walk'];
const validText = s => typeof s === 'string' && s.length > 0 && s.length <= 128;
const dayValid = d => Number.isSafeInteger(d) && Math.abs(d) <= 100000000;
const districtValid = id => validText(id) && /^district:[^\s]+ .+/.test(id);
const pairValid = p => Array.isArray(p) && p.length === 2 &&
  validText(p[0]) && validText(p[1]) && p[0] < p[1];
const eventType = e => e === 'lead' ? 'talk' : e;
const pairOf = (a, b) => a < b ? [a, b] : [b, a];
const equal = (a, b) => a[0] === b[0] && a[1] === b[1];

function validRow(row) {
  if (!row || !Number.isInteger(row.stage) || row.stage < 1 || row.stage > 7 ||
      !dayValid(row.day)) return false;
  // Odd stages hold the first pair of the chapter until we witness a
  // different pair on another day. No citizen identifiers remain in a
  // finished chapter or completed district.
  if (row.stage < 7 && row.stage % 2) return pairValid(row.pair);
  return row.pair == null;
}

export function createCountyLog(snapshot = null) {
  const rows = new Map();
  if (snapshot != null) {
    if (snapshot.version !== VERSION || !Array.isArray(snapshot.districts) ||
        snapshot.districts.length > MAX_DISTRICTS) throw new Error('county-life format');
    for (const item of snapshot.districts) {
      if (!Array.isArray(item) || item.length !== 2) throw new Error('county-life district');
      const [id, row] = item;
      if (!districtValid(id) || rows.has(id) || !validRow(row)) throw new Error('county-life row');
      rows.set(id, copyRow(row));
    }
  }
  // Compute the next row without changing the map. The controller commits
  // it only after the storage lease and save have both succeeded.
  function plan(region, day, a, b, event) {
    const id = region?.id, name = region?.name, kind = eventType(event);
    if (!districtValid(id) || !validText(name) || !dayValid(day) ||
        !validText(a) || !validText(b) || a === b) return null;
    const old = rows.get(id), stage = old?.stage ?? 0;
    if (stage >= 7 || (!old && rows.size >= MAX_DISTRICTS)) return null;
    // Every step after the first is a different game day. A later callback
    // from a previous day (or the same event twice) cannot carry progress.
    if (old && day <= old.day) return null;
    const wanted = stage === 6 ? 'talk' : CHAPTERS[Math.floor(stage / 2)];
    if (kind !== wanted) return null;
    const pair = pairOf(a, b);
    if (stage % 2 && equal(old.pair, pair)) return null;
    const next = {stage: stage + 1, day};
    if (next.stage < 7 && next.stage % 2) next.pair = pair;
    return {id, name, old, next};
  }
  function apply(change) {
    if (!change || rows.get(change.id) !== change.old) return false;
    rows.set(change.id, change.next);
    return true;
  }
  function snapshotWith(change) {
    const entries = Array.from(rows, ([id, row]) => [id, copyRow(id === change?.id ? change.next : row)]);
    if (change && !rows.has(change.id)) entries.push([change.id, copyRow(change.next)]);
    // Preserve unknown fields in the known format and the immutable legacy
    // receipt. A future version is rejected by the constructor instead.
    return {...snapshot, version: VERSION, districts: entries};
  }
  const stage = id => rows.get(id)?.stage ?? 0;
  const completed = () => {
    let n = 0;
    for (const row of rows.values()) if (row.stage === 7) n++;
    return n;
  };
  return {plan, apply, snapshot: snapshotWith, stage, completed};
}

function copyRow(row) {
  return {...row, ...(row.pair ? {pair: [...row.pair]} : {})};
}
