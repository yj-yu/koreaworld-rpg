// 여정 저장 코드 (DOM 없음, node 테스트 가능): localStorage 'koreaCityStamps'(도장 저장 객체)를 짧은 글자 코드로 바꿔 다른 브라우저로 옮김. 네트워크 없음.
// 코드: 'SWJ' + 판(1) + 방식('z' deflate-raw 압축, 'j' 압축 없음) + '.' + base64url(바이트) + '.' + CRC-32(원래 JSON, 16진 8자리)
// 읽기: 모양, 판(더 새 판이면 거절), 크기, CRC(글자 하나만 틀려도 거절), JSON, 칸마다 모양 검사. 모르는 칸은 버리고 알려 줌(더 새 게임의 기록)
import { arrivalOrder, createTourCore, MAX_STOPS } from './tour-core.js';
import { activityFields } from './save-activities.js';

export const VERSION = 1, PREFIX = 'SWJ', MAX_CODE = 300000, MAX_JSON = 1000000, MAX_ENTRIES = 5000, MAX_STR = 160;

const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export const crc32 = bytes => { let c = 0xffffffff; for (let i = 0; i < bytes.length; i++) c = crcT[(c ^ bytes[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const enc = s => new TextEncoder().encode(s), dec = b => new TextDecoder('utf-8', { fatal: true }).decode(b);
const b64u = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (t.length % 4)) % 4)), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
// Constructor presence alone does not tell us which formats work.
function rawStream(Stream) {
  if (typeof Stream !== 'function') return null;
  try { return new Stream('deflate-raw'); }
  catch (e) {
    if (e instanceof TypeError || e?.name === 'NotSupportedError') return null;
    throw e;
  }
}

async function pipe(bytes, stream, limit) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const parts = [];
  let n = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      n += value.length;
      if (n > limit) {
        await reader.cancel().catch(() => {});
        throw new SaveCodeError('size');
      }
      parts.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const out = new Uint8Array(n);
  let offset = 0;
  for (const part of parts) { out.set(part, offset); offset += part.length; }
  return out;
}
export class SaveCodeError extends Error { constructor(code, detail = '') { super(`${code}${detail ? ': ' + detail : ''}`); this.code = code; } }

const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const okKey = k => typeof k === 'string' && k.length > 0 && k.length <= MAX_STR && k !== '__proto__' && k !== 'constructor' && k !== 'prototype';
const okStr = v => typeof v === 'string' && v.length <= MAX_STR;
const num = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const activities = activityFields({
  maxEntries: MAX_ENTRIES, validKey: okKey, validString: okStr,
  invalid(path) { throw new SaveCodeError('schema', path); },
});

// 칸 모양: stamp(이름 → 시각 수), count(이름 → 0 이상 수), quiz(이름 → -1|0|1), pass(이름 → [시각, 노선 글]), day(이름 → 날짜 글),
// trips, tour, week, flag(1)
export const SCHEMA = {
  cities: 'stamp', spots: 'stamp', food: 'stamp', photo: 'stamp', rail: 'stamp', view: 'stamp', sun: 'stamp', legend: 'stamp', metro: 'stamp', souv: 'stamp',
  post: 'count', quiz: 'quiz', pass: 'pass', mktv: 'day', festv: 'day', trips: 'trips', tour: 'tour', trailJournal: 'trail', week: 'week', quizOff: 'flag',
  ...Object.fromEntries(Object.keys(activities).map(k => [k, 'activity'])),
};
function mapOf(v, ok, path) {
  if (!isObj(v)) throw new SaveCodeError('schema', path);
  const ks = Object.keys(v); if (ks.length > MAX_ENTRIES) throw new SaveCodeError('schema', path + ' too many');
  const out = {}; for (const k of ks) { if (!okKey(k) || !ok(v[k])) throw new SaveCodeError('schema', `${path}.${k}`); out[k] = Array.isArray(v[k]) ? [...v[k]] : v[k]; }
  return out;
}
// Fixed records can gain fields in a newer client. Report omitted fields
// before returning a normalized copy, including fields on a running tour.
// Stamp and counter maps have user-defined keys and stay open-ended.
function checkedRecord(raw, result, path, dropped) {
  for (const key of Object.keys(raw)) {
    if (!Object.hasOwn(result, key)) dropped.push(path + '.' + key);
  }
  return result;
}

const CHECK = {
  stamp: (v, p) => mapOf(v, num, p),
  count: (v, p) => mapOf(v, x => num(x) && x <= 1e6, p),
  quiz: (v, p) => mapOf(v, x => x === -1 || x === 0 || x === 1, p),
  pass: (v, p) => mapOf(v, x => Array.isArray(x) && x.length === 2 && num(x[0]) && okStr(x[1]), p),
  day: (v, p) => mapOf(v, okStr, p),
  flag: (v, p) => { if (v !== 1) throw new SaveCodeError('schema', p); return 1; },
  trips(v, p, dropped) {
    if (!isObj(v) || !num(v.km) || !num(v.n)) throw new SaveCodeError('schema', p);
    const at = v.at == null ? null : Array.isArray(v.at) && v.at.length === 3 && Number.isFinite(v.at[0]) && Number.isFinite(v.at[1]) && (v.at[2] === null || okStr(v.at[2])) ? [...v.at] : undefined;
    if (at === undefined) throw new SaveCodeError('schema', p + '.at');
    return checkedRecord(v, { km: v.km, n: v.n, at }, p, dropped);
  },
  tour(v, p, dropped) {
    if (!isObj(v)) throw new SaveCodeError('schema', p);
    const done = v.done == null ? {} : mapOf(v.done, num, p + '.done');
    let active = null;
    if (v.active != null) {
      const a = v.active;
      if (!isObj(a) || !okKey(a.id) || !Array.isArray(a.got) || a.got.length > 20 || !a.got.every(i => Number.isInteger(i) && i >= 0 && i < 20)) throw new SaveCodeError('schema', p + '.active');
      active = { id: a.id, got: [...a.got] };
      // Older v1 codes have indices only. Keep names when present so that a
      // changed route can be reconciled by the same logic used on startup.
      if (a.order !== undefined) {
        const names = a.order;
        if (!Array.isArray(names) || !names.length || names.length > 20 ||
            !names.every(name => okStr(name) && name.length > 0) ||
            new Set(names).size !== names.length || a.got.some(i => i >= names.length)) {
          throw new SaveCodeError('schema', p + '.active.order');
        }
        active.order = [...names];
      }
    }
    if (active) checkedRecord(v.active, active, p + '.active', dropped);
    const tour = { active, done };
    if (v.paused !== undefined) {
      tour.paused = mapOf(v.paused, names =>
        Array.isArray(names) && names.length > 0 && names.length < MAX_STOPS &&
        names.every(n => okStr(n) && n.length > 0) && new Set(names).size === names.length, p + '.paused');
      if (active && Object.hasOwn(tour.paused, active.id)) throw new SaveCodeError('schema', p + '.paused');
    }
    return checkedRecord(v, tour, p, dropped);
  },
  week(v, p) {
    if (!isObj(v) || !Object.keys(v).every(okKey) || typeof v.key !== 'string' || !/^\d{4}-W\d{2}$/.test(v.key) ||
        !Array.isArray(v.ids) || v.ids.length > 5 || new Set(v.ids).size !== v.ids.length ||
        !v.ids.every(id => okKey(id) && !Object.hasOwn(Object.prototype, id))) {
      throw new SaveCodeError('schema', p);
    }
    // 안쪽(진행, 과제별 기록)은 JSON 으로 다시 만들어 깊은 복사(크기는 위에서 이미 막음)
    const w = JSON.parse(JSON.stringify(v));
    for (const k of ['base', 'keys', 'val', 'done', 'sub']) if (w[k] != null && !isObj(w[k])) throw new SaveCodeError('schema', `${p}.${k}`);
    for (const k of ['base', 'val', 'done']) {
      if (w[k] != null) w[k] = mapOf(w[k], num, p + '.' + k);
    }
    if (w.keys != null) {
      w.keys = mapOf(w.keys, list => Array.isArray(list) &&
        list.length <= MAX_ENTRIES && list.every(okStr) && new Set(list).size === list.length, p + '.keys');
    }
    // The weekly collectors run on the same records as the lifetime
    // versions. Check their known shapes and retain future task payloads.
    if (w.sub != null) {
      for (const [id, field] of [['bus', 'pass'], ['sun', 'sun'], ['metro', 'metro']]) {
        const sub = w.sub[id];
        if (sub == null) continue;
        if (!isObj(sub)) throw new SaveCodeError('schema', p + '.sub.' + id);
        if (sub[field] != null) sub[field] = CHECK[SCHEMA[field]](sub[field], p + '.sub.' + id + '.' + field);
      }
    }
    if (w.all != null && !num(w.all)) throw new SaveCodeError('schema', p + '.all');
    if (w.city != null && !okStr(w.city)) throw new SaveCodeError('schema', p + '.city');
    return w;
  },
};


function trailScore(v, p) {
  if (!isObj(v)) throw new SaveCodeError('schema', p);
  const out = {};
  for (const key of ['river', 'people', 'stone']) {
    const n = v[key] ?? 0;
    if (!num(n) || n > 1000) throw new SaveCodeError('schema', p + '.' + key);
    out[key] = n;
  }
  return out;
}
function trailStrings(v, p) {
  if (!Array.isArray(v) || v.length > 9 || !v.every(okStr)) throw new SaveCodeError('schema', p);
  return [...v];
}
function trailChoices(v, p) {
  if (!Array.isArray(v) || v.length > 9 || !v.every(i => Number.isInteger(i) && i >= 0 && i <= 2)) throw new SaveCodeError('schema', p);
  return [...v];
}
function trailRecord(v, p, dropped) {
  if (!isObj(v) || !okKey(v.routeId) || !okStr(v.region) ||
      !['river', 'people', 'stone'].includes(v.ending) || !num(v.at) ||
      !Array.isArray(v.notes) || !Array.isArray(v.choices) ||
      v.notes.length > 9 || v.choices.length > 9) throw new SaveCodeError('schema', p);
  const out = {
    routeId: v.routeId, region: v.region, ending: v.ending,
    score: trailScore(v.score, p + '.score'),
    notes: trailStrings(v.notes, p + '.notes'),
    choices: trailChoices(v.choices, p + '.choices'),
    at: v.at,
  };
  return checkedRecord(v, out, p, dropped);
}
function trailJournal(v, p, dropped) {
  if (!isObj(v)) throw new SaveCodeError('schema', p);
  const endings = {};
  if (!isObj(v.endings) || Object.keys(v.endings).length > MAX_ENTRIES) throw new SaveCodeError('schema', p + '.endings');
  for (const [key, at] of Object.entries(v.endings)) {
    if (!okKey(key) || !num(at)) throw new SaveCodeError('schema', p + '.endings.' + key);
    endings[key] = at;
  }
  const completed = {};
  if (!isObj(v.completed) || Object.keys(v.completed).length > MAX_ENTRIES) throw new SaveCodeError('schema', p + '.completed');
  for (const [route, records] of Object.entries(v.completed)) {
    if (!okKey(route) || !Array.isArray(records) || records.length > 50) throw new SaveCodeError('schema', p + '.completed.' + route);
    completed[route] = records.map((record, i) => trailRecord(record, p + '.completed.' + route + '[' + i + ']', dropped));
  }
  let active = null;
  if (v.active != null) {
    const a = v.active;
    if (!isObj(a) || !okKey(a.routeId) || !okStr(a.region) ||
        !Number.isInteger(a.segment) || a.segment < 0 || a.segment > 9) throw new SaveCodeError('schema', p + '.active');
    active = {
      routeId: a.routeId, region: a.region, segment: a.segment,
      score: trailScore(a.score, p + '.active.score'),
      notes: trailStrings(a.notes, p + '.active.notes'),
      choices: trailChoices(a.choices, p + '.active.choices'),
    };
    checkedRecord(a, active, p + '.active', dropped);
  }
  const last = v.last == null ? null : trailRecord(v.last, p + '.last', dropped);
  return checkedRecord(v, { endings, completed, active, last }, p, dropped);
}
CHECK.trail = trailJournal;

// 알려진 칸만 검사해 새 객체로. 돌려줌 { data, dropped: [모르는 칸] }
export function validate(obj) {
  if (!isObj(obj)) throw new SaveCodeError('schema', 'root');
  const data = {}, dropped = [];
  for (const k of Object.keys(obj)) {
    if (!Object.hasOwn(SCHEMA, k)) { dropped.push(k); continue; }
    data[k] = SCHEMA[k] === 'activity' ? activities[k].read(obj[k], k) : CHECK[SCHEMA[k]](obj[k], k, dropped);
  }
  return { data, dropped };
}

// SWJ1j. or SWJ1z. followed by unpadded base64url, a dot and 8 hex digits.
const MAX_BODY = Math.floor((MAX_CODE - 15) * 3 / 4);
export async function encode(saved, { compress } = {}) {
  const { data } = validate(saved), json = JSON.stringify(data), raw = enc(json);
  if (raw.length > MAX_JSON) throw new SaveCodeError('size');
  // Automatic backups must round-trip locally. A caller explicitly asking
  // for compression can still target a different device.
  const zip = compress === false ? null : rawStream(globalThis.CompressionStream);
  if (compress && !zip) throw new SaveCodeError('nozip');
  const useZip = zip && (compress || rawStream(globalThis.DecompressionStream));
  const body = useZip ? await pipe(raw, zip, MAX_BODY) : raw;
  if (body.length > MAX_BODY) throw new SaveCodeError('size');
  const code = `${PREFIX}${VERSION}${useZip ? 'z' : 'j'}.${b64u(body)}.${crc32(raw).toString(16).padStart(8, '0')}`;
  return code;
}

export async function decode(code) {
  const t = String(code ?? '').replace(/\s+/g, '');
  if (t.length > MAX_CODE) throw new SaveCodeError('size');
  const m = /^SWJ(\d{1,3})([zj])\.([A-Za-z0-9_-]+)\.([0-9a-f]{8})$/.exec(t);
  if (!m) throw new SaveCodeError('format');
  if (Number(m[1]) > VERSION) throw new SaveCodeError('version', m[1]);
  if (Number(m[1]) < 1) throw new SaveCodeError('format');
  let body; try { body = unb64u(m[3]); } catch { throw new SaveCodeError('format'); }
  let raw;
  if (m[2] === 'z') {
    const unzip = rawStream(globalThis.DecompressionStream);
    if (!unzip) throw new SaveCodeError('nozip');
    try { raw = await pipe(body, unzip, MAX_JSON); } catch (e) { throw e instanceof SaveCodeError ? e : new SaveCodeError('damaged'); }
  } else raw = body;
  if (raw.length > MAX_JSON) throw new SaveCodeError('size');
  if (crc32(raw).toString(16).padStart(8, '0') !== m[4]) throw new SaveCodeError('damaged');
  let obj; try { obj = JSON.parse(dec(raw)); } catch { throw new SaveCodeError('json'); }
  return { ...validate(obj), version: Number(m[1]) };
}

// Weekly counters are deltas from lifetime totals. Combining devices changes
// those totals even while standing still. Carry the selected task's progress
// across that change without turning older trips or postcards into new ones.
function totalFor(data, id) {
  if (id === 'trips') return data.trips?.km;
  if (id === 'post' && data.post) return Object.values(data.post).reduce((sum, n) => sum + n, 0);
}

function progress(data, id) {
  const w = data.week, total = totalFor(data, id);
  const pending = total != null && w.base?.[id] != null ? total - w.base[id] : 0;
  const value = w.val?.[id] ?? 0;
  return id === 'trips' || id === 'post' ? Math.max(value, pending) : Math.max(value, w.keys?.[id]?.length ?? 0);
}


function mergeTrail(local, incoming) {
  const out = {
    endings: { ...(local?.endings || {}) },
    completed: {},
    active: local?.active || incoming?.active || null,
    last: local?.last || incoming?.last || null,
  };
  for (const [key, at] of Object.entries(incoming?.endings || {})) {
    out.endings[key] = Object.hasOwn(out.endings, key) ? Math.min(out.endings[key], at) : at;
  }
  const keyOf = record => JSON.stringify([record.routeId, record.ending, record.at, record.choices]);
  for (const source of [local, incoming]) {
    for (const [route, records] of Object.entries(source?.completed || {})) {
      const list = out.completed[route] || (out.completed[route] = []);
      const seen = new Set(list.map(keyOf));
      for (const record of records) if (!seen.has(keyOf(record))) {
        list.push(record); seen.add(keyOf(record));
      }
      list.sort((a, b) => a.at - b.at);
      if (list.length > 50) list.splice(0, list.length - 50);
    }
  }
  const lastAt = r => r?.at || 0;
  if (lastAt(incoming?.last) > lastAt(out.last)) out.last = incoming.last;
  return trailJournal(out, 'trailJournal', []);
}

function mergeTours(local, incoming, done) {
  // Only bonus walks are single-use. Check the combined stamps before
  // choosing a destination, or restore will discard the winning walk and
  // the other device's active route will have already been displaced.
  const finishedOnce = id => (id.startsWith('district:walk:') || id.startsWith('district:link:')) && Object.hasOwn(done, id);
  const playable = trip => trip && !finishedOnce(trip.id) ? trip : null;
  const active = playable(local.active) ?? playable(incoming.active);
  const paused = {};
  const keep = (id, names) => {
    if (!names?.length || names.length >= MAX_STOPS || finishedOnce(id)) return;
    if (!Object.hasOwn(paused, id) || paused[id].length <= names.length) paused[id] = names.slice();
  };
  for (const source of [incoming, local]) {
    for (const [id, names] of Object.entries(source.paused || {})) keep(id, names);
    const trip = source.active;
    if (trip?.order && trip !== active) keep(trip.id, [...new Set(trip.got.map(i => trip.order[i]))]);
  }
  const result = { active, done };
  if (active && Object.hasOwn(paused, active.id)) {
    if (active.order) {
      // A revised intercity route can have the same stops in a different
      // order. Compare playable prefixes before discarding either device.
      const indices = paused[active.id].map(n => active.order.indexOf(n)).filter(i => i >= 0);
      const got = arrivalOrder(active.id, indices);
      const current = arrivalOrder(active.id, active.got);
      if (got.length > current.length && got.length < active.order.length) result.active = { ...active, got };
    }
    delete paused[active.id];
  }
  if (Object.keys(paused).length) result.paused = paused;
  return result;
}

function mergeWeek(local, incoming, merged) {
  const a = local.week, b = incoming.week;
  const completed = w => w.ids.filter(id => w.done?.[id]).length;
  const useIncoming = !a || (b && (b.key > a.key || (b.key === a.key && completed(b) > completed(a))));
  const primary = useIncoming ? incoming : local, other = useIncoming ? local : incoming;
  const w = primary.week, alt = other.week;
  const same = alt && alt.key === w.key && w.ids.length === alt.ids.length &&
    w.ids.every(id => alt.ids.includes(id)) && (!w.ids.includes('bus') || w.city === alt.city);
  const out = { ...w };
  if (same && alt.all && !w.all) out.all = alt.all;
  for (const id of w.ids) {
    // Use a real snapshot of each task. Combining partial key lists could
    // invent a completion, or separate the collector state from its keys.
    let source = primary;
    if (same && !w.done?.[id] && (alt.done?.[id] || progress(other, id) > progress(primary, id))) {
      source = other;
      for (const k of ['done', 'keys', 'sub', 'val', 'base']) {
        if (!out[k] && !alt[k]) continue;
        out[k] = { ...out[k] };
        if (Object.hasOwn(alt[k] || {}, id)) out[k][id] = alt[k][id];
        else delete out[k][id];
      }
    }
    const total = totalFor(merged, id);
    if (total == null || (total === totalFor(source, id) && out.base?.[id] != null)) continue;
    if (out.base?.[id] == null && out.val?.[id] == null) continue;
    out.base = { ...out.base, [id]: Math.max(0, total - progress(source, id)) };
  }
  return out;
}

// 합치기: 두 기록을 잃지 않게. 도장은 이른 시각, 횟수,거리는 큰 값, 퀴즈는 맞힘 > 틀림 > 넘김, 날짜 기록,진행 중 투어는 지금 것 먼저,
// 주간 도전은 더 나중 주, 같은 과제면 완료 기록과 과제별 진행을 유지
export function merge(local, inc, tours) {
  const L = validate(local).data, I = validate(inc).data, out = { ...L };
  // Recover legacy stop names using each device's own stamps before comparing progress.
  if (tours && L.tour && I.tour) {
    createTourCore(tours, L);
    createTourCore(tours, I);
  }
  const minMap = (a = {}, b = {}) => { const o = { ...a }; for (const k in b) o[k] = Object.hasOwn(o, k) ? Math.min(o[k], b[k]) : b[k]; return o; };
  const maxMap = (a = {}, b = {}) => { const o = { ...a }; for (const k in b) o[k] = Object.hasOwn(o, k) ? Math.max(o[k], b[k]) : b[k]; return o; };
  for (const k of Object.keys(I)) {
    if (k === 'week') continue; // Requires the final counters, regardless of field order.
    const kind = SCHEMA[k], a = out[k], b = I[k];
    if (a == null) { out[k] = b; continue; }
    if (kind === 'activity') out[k] = activities[k].merge(a, b);
    else if (kind === 'stamp') out[k] = minMap(a, b);
    else if (kind === 'count' || kind === 'quiz') out[k] = maxMap(a, b);
    else if (kind === 'pass') { const o = { ...a }; for (const c in b) if (!Object.hasOwn(o, c) || b[c][0] < o[c][0]) o[c] = b[c]; out[k] = o; }
    else if (kind === 'day') out[k] = { ...b, ...a };
    else if (kind === 'flag') out[k] = 1;
    else if (kind === 'trips') out[k] = { km: Math.max(a.km, b.km), n: Math.max(a.n, b.n), at: a.at ?? b.at };
    else if (kind === 'tour') out[k] = mergeTours(a, b, maxMap(a.done, b.done));
    else if (kind === 'trail') out[k] = mergeTrail(a, b);
  }
  if (L.week || I.week) out.week = mergeWeek(L, I, out);
  // Two individually valid maps may exceed the per-field limit together.
  return validate(out).data;
}

// next is a detached result of decode or merge, owned by this import.
// Only clone local fields still needed by the draft. Copying all stamps
// and photos before clearing them can double the temporary storage cost.
export function importDraft(saved, next) {
  const retained = { ...saved };
  for (const key of Object.keys(next)) {
    if (Object.hasOwn(SCHEMA, key)) delete retained[key];
  }
  return applyInPlace(JSON.parse(JSON.stringify(retained)), next);
}

// 저장 객체를 그 자리에서 바꿈: 여러 기능이 안쪽 객체(saved.cities 등)를 붙잡고 있으므로 안쪽 객체는 비우고 다시 채움(참조 그대로)
export function applyInPlace(saved, next) {
  for (const k of Object.keys(SCHEMA)) {
    const a = saved[k], b = next[k];
    // Original v1 exports had no activity fields. Their absence cannot
    // wipe newer progress or empty the maps held by a running minigame.
    if (a === b || (b === undefined && SCHEMA[k] === 'activity')) continue;
    if (b === undefined) { if (isObj(a)) { for (const x of Object.keys(a)) delete a[x]; } else delete saved[k]; continue; }
    if (isObj(a) && isObj(b)) { for (const x of Object.keys(a)) delete a[x]; Object.assign(a, b); }
    else saved[k] = b;
  }
  return saved;
}

// 요약(알림,확인용)
export const summary = d => ({
  cities: Object.keys(d.cities || {}).length, spots: Object.keys(d.spots || {}).length, food: Object.keys(d.food || {}).length,
  photo: Object.keys(d.photo || {}).length, rail: Object.keys(d.rail || {}).length, km: Math.round(d.trips?.km || 0),
});
