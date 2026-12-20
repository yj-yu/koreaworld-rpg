// A portable, local view of the body's actual web save contract. This module
// takes explicit data, never the browser's global storage or the player's login.
import { SCOPE, STORE, BUDGET } from '../../public/god/body.js';

export const ACTIVE = 'seoulsim.nim.key.life';
export const RESUME = 'seoulworld-rpg.cont.v1';
export const QUEST = 'seoulworld.quests.v1';
export const PHONE = 'seoulworld-rpg.phone.v1';
const WORLD = 'seoulworld-rpg';
const FORMAT = 'koop-life';
const KEYS = Object.freeze([STORE, ACTIVE, RESUME, ...Object.keys(SCOPE)].sort());
const safeID = id => typeof id === 'string' && /^[a-zA-Z0-9_.:-]{1,160}$/.test(id) && !(id in Object.prototype);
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

function validateOwned(data) {
  check(object(data), 'invalid body data');
  for (const [k, value] of Object.entries(data)) {
    check(Object.hasOwn(SCOPE, k), 'unsupported body field');
    if (SCOPE[k] !== '*')
      check(object(value) && Object.keys(value).every(f => SCOPE[k].includes(f)), 'unexpected player-owned field');
  }
  if (data[QUEST] && Object.hasOwn(data[QUEST], 'won')) {
    const won = data[QUEST].won;
    check(Number.isSafeInteger(won) && won >= 0, 'invalid balance');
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
  let size = 0;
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
    else validateOwned(slot.d);
  }
  if (rows[RESUME] !== undefined) {
    const c = parse(rows[RESUME]);
    check(object(c) && id !== 'me' && c.u === id && Number.isSafeInteger(c.t) && c.t > 0 &&
      Number.isFinite(c.lat) && Math.abs(c.lat) <= 90 && Number.isFinite(c.lon) && Math.abs(c.lon) <= 180 &&
      Number.isFinite(c.h) && c.h >= 0 && c.h <= 24, 'invalid continuation');
  }
  return rows;
}

async function revision(rows) {
  // The digest only checks accidental changes and overlapping edits.
  const bytes = new TextEncoder().encode(JSON.stringify([FORMAT, 1, WORLD, Object.entries(SCOPE), rows]));
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}

export async function captureLife(records) {
  const rows = select(records);
  check(Object.keys(rows).length, 'no body state');
  return { format: FORMAT, version: 1, world: WORLD, revision: await revision(rows), rows };
}

export async function validateLife(file) {
  check(object(file) && file.format === FORMAT && file.version === 1 && file.world === WORLD &&
    Object.keys(file).length === 5, 'unsupported format or world');
  const copy = await captureLife(file.rows);
  check(file.revision === copy.revision && Object.keys(file.rows).length === Object.keys(copy.rows).length &&
    Object.keys(copy.rows).every(k => copy.rows[k] === file.rows[k]), 'changed records or scope');
  return copy;
}

// Three-way check against the last shared revision. Produce a separate map.
// The caller must handle persistence and any divergence outside this adapter.
export async function stageLife(file, local = {}, expected = null) {
  const incoming = await validateLife(file);
  const before = select(local);
  if (Object.keys(before).length) {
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
