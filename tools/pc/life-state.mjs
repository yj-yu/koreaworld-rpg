// A portable, local view of the body's actual web save contract. This module
// takes explicit data, never the browser's global storage or the player's login.
import { SCOPE, STORE, ER_DEBT, BUDGET, bodyFieldsFit } from '../../public/god/body.js';
import { SPEND } from '../../public/lib/spend-log.js';
import { LOTTO } from '../../public/lib/lotto.js';
import { valid as household } from '../../public/life/own-rules.js';

export const ACTIVE = 'seoulsim.nim.key.life';
export const RESUME = 'seoulworld-rpg.cont.v1';
export const QUEST = 'seoulworld.quests.v1';
export const PHONE = 'seoulworld-rpg.phone.v1';
export const PASS = 'seoulworld-rpg.kpass.v1', TICKETS = 'seoulworld-rpg.lotto.v1', OWN = 'seoulworld-rpg.own.v1';
const WORLD = 'seoulworld-rpg';
const FORMAT = 'koop-life';
// Freeze the old layouts, including their field order, so an update to a
// web slot cannot silently change a previous checkpoint's revision.
const layout = Object.entries(SCOPE);
const homes = layout.filter(([k]) => k !== ER_DEBT);
const travel = homes.filter(([k]) => k !== OWN);
const monthly = travel.filter(([k]) => k !== PASS && k !== TICKETS);
const scopes = { 1: monthly.filter(([k]) => k !== SPEND.monthKey), 2: monthly, 3: travel, 4: homes, 5: layout };
const versionOf = data => Object.hasOwn(data, ER_DEBT) ? 5 :
  Object.hasOwn(data, OWN) ? 4 : Object.hasOwn(data, PASS) || Object.hasOwn(data, TICKETS) ? 3 :
  Object.hasOwn(data, SPEND.monthKey) ? 2 : 1;
const KEYS = Object.freeze([STORE, ACTIVE, RESUME, ...Object.keys(SCOPE)].sort());
export { KEYS as lifeKeys, parse as parseGameRecord };
// A Korean street cast includes its atlas district verbatim, including
// spaces in 부산진구 서면 and the comma in 제주시 조천,함덕. This is a map
// key, never a filename. Keep unrelated slots on the original alphabet.
export function safeID(id) {
  if (typeof id !== 'string' || id.length > 160 || id in Object.prototype) return false;
  if (id.startsWith('kr:')) return /^kr:[가-힣]{1,12}:[가-힣0-9A-Za-z]+(?:[ ,][가-힣0-9A-Za-z]+)*:(?:local:)?[a-f0-9]{32}$/u.test(id);
  return /^[a-zA-Z0-9_.:-]+$/.test(id) || /^sim:r-?\d{1,6},-?\d{1,6}:\d{1,10}$/.test(id);
}
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function check(ok, reason) {
  if (!ok) throw Error('KO-OP life: ' + reason);
}

function parse(text) {
  let result;
  try {
    result = JSON.parse(text, (name, v) => {
      if (['__proto__', 'prototype', 'constructor'].includes(name) ||
          (typeof v === 'number' && (!Number.isFinite(v) || (Number.isInteger(v) && !Number.isSafeInteger(v)))))
        throw Error();
      return v;
    });
  } catch {
    throw Error('KO-OP life: unreadable record');
  }
  return result;
}

function owned(o, fields) {
  check(object(o), 'mixed record must be an object');
  return Object.fromEntries(fields.filter(k => Object.hasOwn(o, k)).map(k => [k, o[k]]));
}

const count = n => Number.isSafeInteger(n) && n >= 0;
const month = s => typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
const shape = (o, keys) => object(o) && Object.keys(o).every(k => keys.includes(k));

function spending(v) {
  if (!shape(v, ['m', 'n', 'by', 'prev']) || !month(v.m) || !count(v.n) || !object(v.by)) return false;
  if (!Object.entries(v.by).every(([icon, amount]) => icon.length <= 4 && count(amount))) return false;
  if (!count(Object.values(v.by).reduce((a,b) => a+b, 0))) return false;
  const p = v.prev;
  return p === undefined || (shape(p, ['m', 'won', 'n']) && month(p.m) && count(p.won) && count(p.n));
}

function tickets(rows) {
  if (!Array.isArray(rows) || rows.length > 10000) return false;
  const byDraw = new Map();
  for (const t of rows) {
    if (!shape(t, ['d', 'n']) || !count(t.d) || !count(t.n) || !t.n) return false;
    const n = (byDraw.get(t.d) ?? 0) + t.n;
    if (n * LOTTO.price > LOTTO.limit) return false;
    byDraw.set(t.d, n);
  }
  return true;
}

function validateOwned(data) {
  check(bodyFieldsFit(data), 'unsupported body fields');
  if (data[QUEST] && Object.hasOwn(data[QUEST], 'won')) {
    const won = data[QUEST].won;
    check(Number.isSafeInteger(won) && won >= 0, 'invalid balance');
  }
  if (Object.hasOwn(data, SPEND.monthKey))
    check(spending(data[SPEND.monthKey]), 'invalid monthly spending');
  if (Object.hasOwn(data, PASS)) {
    const v = data[PASS];
    check(shape(v, ['m', 'won', 'metro', 'seoul', 'trips']) && month(v.m) &&
      count(v.won) && typeof v.metro === 'boolean' && (v.seoul === undefined || typeof v.seoul === 'boolean') &&
      Array.isArray(v.trips) && v.trips.length <= 200 && v.trips.every(r =>
        Array.isArray(r) && r.length === 2 && count(r[0]) && (r[1] === 0 || r[1] === 1)), 'invalid transit history');
    // kpassAdd keeps only the first 200 fares and continues adding to won.
    const recorded = v.trips.reduce((sum, [fare]) => sum + fare, 0);
    check(v.trips.length === 200 ? v.won >= recorded : v.won === recorded, 'invalid transit total');
  }
  if (Object.hasOwn(data, OWN)) check(household(data[OWN]), 'invalid cars or home');
  if (Object.hasOwn(data, TICKETS)) {
    // The original shop loops over n when collecting a due ticket.
    check(tickets(data[TICKETS]), 'invalid ticket history');
  }
}

// Pass the input explicitly, after the web client has flushed its body modules.
// Do not enumerate device storage, SDK settings or account keys.
export function sampleStorage(storage) {
  return Object.fromEntries(KEYS.map(k => [k, storage.getItem(k)]).filter(([, value]) => value !== null));
}

function select(input) {
  check(object(input) && Object.keys(input).every(k => KEYS.includes(k)), 'unrecognized storage key');
  const rows = {}, state = {};
  let size = 0, version = versionOf(input);
  for (const k of KEYS) {
    if (!Object.hasOwn(input, k)) continue;
    const raw = input[k];
    check(typeof raw === 'string' && (size += raw.length) <= 5_242_880, 'incomplete or oversized export');
    if (k === ACTIVE) { rows[k] = raw; continue; }
    const value = parse(raw);
    if (Array.isArray(SCOPE[k])) {
      const scoped = owned(value, SCOPE[k]);
      if (Object.keys(scoped).length) rows[k] = JSON.stringify(scoped);
    } else rows[k] = raw;
    if (rows[k] !== undefined && Object.hasOwn(SCOPE, k)) state[k] = parse(rows[k]);
  }
  validateOwned(state);
  const id = rows[ACTIVE] ?? 'me';
  check(safeID(id) && rows[ACTIVE] !== 'me', 'invalid actor');
  const store = rows[STORE] === undefined ? { v: 1, cur: 'me', by: {} } : parse(rows[STORE]);
  check(object(store) && store.v === 1 && store.cur === id && object(store.by), 'actor and slots disagree');
  check((rows[STORE]?.length || 0) <= BUDGET, 'slot budget exceeded');
  if (id !== 'me') check(Object.hasOwn(store.by, id), 'active slot missing');
  for (const [who, slot] of Object.entries(store.by)) {
    check(safeID(who) && object(slot) && Number.isSafeInteger(slot.t) && slot.t >= 0, 'invalid body slot');
    if (who === id) check(slot.d === null, 'duplicate active slot data');
    else {
      validateOwned(slot.d);
      version = Math.max(version, versionOf(slot.d));
    }
  }
  if (rows[RESUME] !== undefined) {
    const c = parse(rows[RESUME]);
    check(object(c) && id !== 'me' && c.u === id && Number.isSafeInteger(c.t) && c.t > 0 &&
      Number.isFinite(c.lat) && Math.abs(c.lat) <= 90 && Number.isFinite(c.lon) && Math.abs(c.lon) <= 180 &&
      Number.isFinite(c.h) && c.h >= 0 && c.h <= 24, 'invalid continuation');
  }
  return { rows, version };
}

async function revision({ rows, version }) {
  // The digest only checks accidental changes and overlapping edits.
  const bytes = new TextEncoder().encode(JSON.stringify([FORMAT, version, WORLD, scopes[version], rows]));
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}

export async function captureLife(records) {
  const state = select(records);
  check(Object.keys(state.rows).length, 'no body state');
  return { format: FORMAT, world: WORLD, revision: await revision(state), ...state };
}

export async function validateLife(file) {
  check(object(file) && file.format === FORMAT && [1,2,3,4,5].includes(file.version) && file.world === WORLD &&
    Object.keys(file).length === 5, 'unsupported format or world');
  const copy = await captureLife(file.rows);
  check(file.version === copy.version && file.revision === copy.revision && Object.keys(file.rows).length === Object.keys(copy.rows).length &&
    Object.keys(copy.rows).every(k => copy.rows[k] === file.rows[k]), 'changed records or scope');
  return copy;
}

// Three-way check against the last shared revision. Produce a separate map.
// The caller must handle persistence and any divergence outside this adapter.
export async function stageLife(file, local = {}, expected = null) {
  const incoming = await validateLife(file);
  const before = select(local);
  if (Object.keys(before.rows).length) {
    check(incoming.version >= before.version, 'scope conflict, keep both saves');
    const current = await revision(before);
    if (current === incoming.revision) return { ...local };
    check(current === expected, 'conflict, keep both saves');
  } else check(expected === null, 'missing prior save');
  const output = { ...incoming.rows };
  for (const key of Object.keys(SCOPE)) {
    const fields = SCOPE[key];
    if (!Array.isArray(fields) || !Object.hasOwn(local, key)) continue;
    const other = parse(local[key]);
    for (const f of fields) delete other[f];
    if (output[key]) Object.assign(other, parse(output[key]));
    if (Object.keys(other).length) output[key] = JSON.stringify(other);
  }
  check((await captureLife(output)).revision === incoming.revision, 'restored data differs');
  return output;
}
