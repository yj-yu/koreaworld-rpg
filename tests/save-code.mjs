// 여정 저장 코드: 압축(deflate-raw)과 무압축 왕복, 판, CRC-32(글자 하나만 바뀌어도 거절), 잘림, 크기, 칸 모양 검사(프로토타입 오염 막기 포함), 모르는 칸 버림,
// 합치기 규칙(잃는 것 없음), 그 자리 적용(기능들이 붙잡은 안쪽 객체 그대로), 게임: 클립보드 복사, 붙여 넣기 창(덮어쓰기는 두 번), 영어
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { journeyActivities } from './helpers/journey-activities.mjs';

const ROOT = process.cwd();
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const SC = await import('../public/journey/save-code.js');
const { encode, decode, validate, merge, applyInPlace, crc32, SCHEMA, VERSION } = SC;
const rej = async (code, want) => { try { await decode(code); } catch (e) { assert.equal(e.code, want, `${String(code).slice(0, 40)}: ${e.code}`); return; } assert.fail('accepted: ' + String(code).slice(0, 60)); };
// 무압축 코드를 손으로(CRC 맞게): 모양 검사만 시험
const b64u = s => Buffer.from(s, 'utf8').toString('base64url');
const plain = (json, v = 1) => `SWJ${v}j.${b64u(json)}.${crc32(new TextEncoder().encode(json)).toString(16).padStart(8, '0')}`;

// 1. 왕복
const T0 = 1.76e12;
const full = {
  cities: { 부산: T0, 대구: T0 + 1 }, spots: { '부산/해운대해수욕장': T0 }, food: { '부산/자갈치시장': T0 }, photo: { 이기대: T0 }, rail: { 부산: T0 }, view: { 황령산: T0 },
  sun: { 정동진: T0 }, legend: { 'busan-yeonsan': T0 }, metro: { 'busan/연산': T0 }, souv: { 부산: T0 }, post: { 이기대: 2 }, quiz: { 부산: 1, 대구: 0, 광주: -1 },
  pass: { 대구: [T0, '503'] }, mktv: { 구포시장: '2026-12-10' }, festv: { 'busan-sea': '2026-12-10' }, trips: { km: 412.37, n: 5, at: [100.5, -20, '부산'] },
  tour: { active: { id: '부산', got: [0, 2] }, done: { 대구: T0 } }, quizOff: 1,
  week: { key: '2026-W50', ids: ['bus', 'trips', 'post'], city: '인천', base: { trips: 10 }, keys: { bus: ['인천'] }, val: { trips: 3 }, done: { bus: T0 }, all: 0, sub: { bus: { pass: { 인천: [T0, '9'] } } } },
};
assert.deepEqual(Object.keys(SCHEMA).sort(), Object.keys({ ...full, ...journeyActivities(T0) }).sort(), 'test covers every schema field');
const cz = await encode(full), cj = await encode(full, { compress: false });
assert.ok(cz.startsWith(`SWJ${VERSION}z.`) && cj.startsWith(`SWJ${VERSION}j.`)); assert.match(cz, /^[A-Za-z0-9._-]+$/, 'clipboard-safe characters');
assert.ok(cz.length < cj.length * 0.8, `compressed ${cz.length} < plain ${cj.length}`);
for (const c of [cz, cj, `  ${cz.slice(0, 50)}\n${cz.slice(50)} \n`]) { const d = await decode(c); assert.deepEqual(d.data, full); assert.deepEqual(d.dropped, []); assert.equal(d.version, 1); }
// A browser may expose compression streams but only accept gzip and
// wrapped deflate. Preserve the v1 plain export and distinguish an absent
// decoder from a broken compressed payload.
{
  const zip = globalThis.CompressionStream, unzip = globalThis.DecompressionStream;
  class Unsupported {
    constructor(format) {
      assert.equal(format, 'deflate-raw');
      throw new TypeError('unsupported compression format');
    }
  }
  try {
    for (const stream of [undefined, Unsupported]) {
      globalThis.CompressionStream = stream;
      globalThis.DecompressionStream = stream;
      assert.equal(await encode(full), cj);
      assert.deepEqual((await decode(cj)).data, full);
      await rej(cz, 'nozip');
      await assert.rejects(encode(full, { compress: true }), { code: 'nozip' });
    }
    globalThis.CompressionStream = zip;
    assert.equal(await encode(full), cj, 'default backups must reopen on this device');
    globalThis.DecompressionStream = unzip;
    globalThis.CompressionStream = Unsupported;
    assert.deepEqual((await decode(cz)).data, full);
  } finally {
    globalThis.CompressionStream = zip;
    globalThis.DecompressionStream = unzip;
  }
  const { deflateRawSync } = await import('node:zlib');
  const oversized = deflateRawSync(Buffer.alloc(SC.MAX_JSON + 1)).toString('base64url');
  await rej('SWJ1z.' + oversized + '.00000000', 'size');
  await rej('SWJ1z._w.00000000', 'damaged');
}
// Largest complete plain payload, then one more byte (base64 has no padding).
{
  const cities = Object.fromEntries(Array.from({ length: 2009 }, (_, i) => [String(i).padStart(107, '0'), 1]));
  const limit = Math.floor((SC.MAX_CODE - 15) * 3 / 4);
  const key = Object.keys(cities)[0];
  const delta = limit - JSON.stringify({ cities }).length;
  delete cities[key];
  const edge = 'x'.repeat(key.length + delta);
  cities[edge] = 1;
  const code = await encode({ cities }, { compress: false });
  assert.equal(code.length, SC.MAX_CODE - 1); // Unpadded base64 cannot have length 1 mod 4.
  assert.deepEqual((await decode(code)).data.cities, cities);
  delete cities[edge];
  cities[edge + 'x'] = 1;
  await assert.rejects(encode({ cities }, { compress: false }), { code: 'size' });
}
// 모르는 칸(더 새 게임 기록)은 버리고 알림
{ const d = await decode(plain(JSON.stringify({ cities: { 부산: 1 }, futureThing: { a: 1 } }))); assert.deepEqual(d.data, { cities: { 부산: 1 } }); assert.deepEqual(d.dropped, ['futureThing']); }
assert.deepEqual((await decode(await encode({ cities: { 부산: 1 }, junk: 5 }))).data, { cities: { 부산: 1 } }, 'export drops unknown fields too');

// 2. 거절
await rej('hello', 'format'); await rej('', 'format'); await rej(cz.replace('SWJ1', 'SWJ2'), 'version'); await rej(cz.replace('SWJ1', 'SWJ0'), 'format');
await rej(cz.slice(0, -1) + (cz.at(-1) === '0' ? '1' : '0'), 'damaged');
await rej(cz.slice(0, Math.floor(cz.length / 2)) + cz.slice(cz.lastIndexOf('.')), 'damaged');
await rej(cz.slice(0, cz.lastIndexOf('.')), 'format', 'no checksum');
// 몸통 글자 하나씩 바꾸기: 모두 거절(검사값 또는 압축 풀기)
const body0 = cz.indexOf('.') + 1, body1 = cz.lastIndexOf('.');
let flips = 0;
for (let i = body0; i < body1; i += Math.max(1, Math.floor((body1 - body0) / 60))) {
  const ch = cz[i] === 'A' ? 'B' : 'A', bad = cz.slice(0, i) + ch + cz.slice(i + 1);
  try { await decode(bad); assert.fail('accepted a flip at ' + i); } catch (e) { assert.ok(['damaged', 'format', 'json'].includes(e.code), e.code); flips++; }
}
assert.ok(flips >= 30);
await rej('SWJ1j.' + 'A'.repeat(SC.MAX_CODE) + '.00000000', 'size');
await rej(plain('[1,2]'), 'schema'); await rej(plain('{"cities":{"부산":"어제"}}'), 'schema'); await rej(plain('{"cities":{"부산":-5}}'), 'schema');
await rej(plain('{"quiz":{"부산":2}}'), 'schema'); await rej(plain('{"pass":{"대구":[1]}}'), 'schema'); await rej(plain('{"week":{"key":"이번주","ids":[]}}'), 'schema');
await rej(plain('{"trips":{"km":"멀리","n":1}}'), 'schema'); await rej(plain('{"tour":{"active":{"id":"부산","got":[99]}}}'), 'schema'); await rej(plain('{"quizOff":true}'), 'schema');
await rej(plain('{"cities":{"__proto__":{"polluted":1}}}'), 'schema'); await rej(plain('{"cities":{"constructor":1}}'), 'schema');
await rej(plain(JSON.stringify({ cities: Object.fromEntries(Array.from({ length: SC.MAX_ENTRIES + 1 }, (_, i) => ['c' + i, 1])) })), 'schema');
await rej(plain('{"cities":'), 'json');
assert.equal(({}).polluted, undefined, 'no prototype pollution');

// 3. 합치기: 잃는 것 없음
{
  const L = { cities: { 부산: 5, 대구: 9 }, post: { a: 1 }, quiz: { 부산: 0 }, pass: { 대구: [9, '1'] }, mktv: { m: 'L' }, trips: { km: 100, n: 2, at: null }, tour: { active: null, done: { x: 3 } }, week: { key: '2026-W50', ids: ['bus'], done: {} } };
  const I = { cities: { 부산: 7, 광주: 1 }, post: { a: 3, b: 1 }, quiz: { 부산: 1 }, pass: { 대구: [4, '2'], 울산: [1, '3'] }, mktv: { m: 'I', n: 'I' }, trips: { km: 80, n: 7, at: [1, 2, '부산'] }, tour: { active: { id: '부산', got: [] }, done: { x: 8, y: 1 } }, week: { key: '2026-W49', ids: ['tour'], done: { tour: 1 } }, quizOff: 1 };
  const M = merge(L, I);
  assert.deepEqual(M.cities, { 부산: 5, 대구: 9, 광주: 1 }, 'union, earliest stamp');
  assert.deepEqual(M.post, { a: 3, b: 1 }); assert.deepEqual(M.quiz, { 부산: 1 }, 'right beats wrong');
  assert.deepEqual(M.pass, { 대구: [4, '2'], 울산: [1, '3'] }); assert.deepEqual(M.mktv, { m: 'L', n: 'I' });
  assert.deepEqual(M.trips, { km: 100, n: 7, at: [1, 2, '부산'] }); assert.deepEqual(M.tour, { active: { id: '부산', got: [] }, done: { x: 8, y: 1 } });
  assert.equal(M.week.key, '2026-W50', 'newer week kept'); assert.equal(M.quizOff, 1);
  assert.equal(merge(L, { week: { key: '2026-W50', ids: ['bus'], done: { bus: 1 } } }).week.done.bus, 1, 'same week: more finished wins');
  assert.deepEqual(L.cities, { 부산: 5, 대구: 9 }, 'inputs untouched');
}
// 4. 그 자리 적용: 안쪽 객체 참조 그대로
{
  const saved = { cities: { 부산: 1 }, sun: { 정동진: 1 }, week: { key: '2026-W50', ids: [] } }, refC = saved.cities, refS = saved.sun, refW = saved.week;
  applyInPlace(saved, { cities: { 대구: 2 }, week: { key: '2026-W51', ids: ['bus'] }, quizOff: 1 });
  assert.equal(saved.cities, refC); assert.deepEqual(refC, { 대구: 2 }); assert.equal(saved.sun, refS); assert.deepEqual(refS, {}, 'replace empties missing maps');
  assert.equal(saved.week, refW); assert.equal(refW.key, '2026-W51'); assert.equal(saved.quizOff, 1);
}

// Route names keep visited stops stable across changes in the route data.
{
  const active = { id: '부산', order: ['시장', '역', '공원'], got: [2, 0] };
  const saved = { tour: { active, done: {} } };
  for (const compress of [true, false]) {
    const result = await decode(await encode(saved, { compress }));
    assert.deepEqual(result.data, saved);
  }
  const copy = validate(saved).data;
  copy.tour.active.order.reverse();
  assert.equal(active.order[0], '시장');
  for (const order of [null, '시장', [], ['역', '역', '공원'], ['역', '시장'],
    ['시장', 1, '공원'], ['시장', '', '공원'], ['시장', '역', 'x'.repeat(SC.MAX_STR + 1)],
    Array.from({ length: 21 }, (_, i) => String(i))]) {
    await rej(plain(JSON.stringify({ tour: { active: { ...active, order } } })), 'schema');
  }
}

// The plain transport can exceed the clipboard cap well before MAX_JSON.
{
  const cities = Object.fromEntries(Array.from({ length: 2000 }, (_, i) => ['x'.repeat(120) + i, i]));
  await assert.rejects(encode({ cities }, { compress: false }), { code: 'size' });
  const compressed = await encode({ cities });
  assert.deepEqual((await decode(compressed)).data.cities, cities);
}

// A union must still be exportable. Neither input should change on failure.
{
  const cities = Object.fromEntries(Array.from({ length: SC.MAX_ENTRIES }, (_, i) => ['c' + i, i]));
  const local = { cities }, incoming = { cities: { extra: 1 } };
  assert.throws(() => merge(local, incoming), { code: 'schema' });
  assert.equal(Object.keys(cities).length, SC.MAX_ENTRIES);
  assert.deepEqual(incoming.cities, { extra: 1 });
  const overlap = merge(local, { cities: { c1: 0 } });
  assert.equal(overlap.cities.c1, 0);
  assert.equal(cities.c1, 1);
}

{
  const input = { cities: { toString: 2 }, post: { valueOf: 5 }, pass: { hasOwnProperty: [3, 'bus'] } };
  const merged = merge({ cities: {}, post: {}, pass: {} }, input);
  assert.deepEqual(merged, input);
  merged.pass.hasOwnProperty[0] = 10;
  assert.equal(input.pass.hasOwnProperty[0], 3);
  applyInPlace(input, input);
  assert.equal(input.cities.toString, 2);
}

// A valid outer object alone is insufficient for a playable weekly record.
for (const bad of [{ keys: { metro: 1 } }, { keys: { bus: [{}] } },
  { val: { trips: -1 } }, { base: { post: 'two' } }, { done: { market: [] } },
  { key: ['2026-W50'] }, { city: {} }]) {
  await rej(plain(JSON.stringify({ week: { ...full.week, ...bad } })), 'schema');
}

// 5. 게임
const listeners = {}, made = [];
const el = tag => {
  const cls = new Set(), q = {}, e = { tag, children: [], classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle() {}, contains: c => cls.has(c) }, setAttribute() {}, style: {}, innerHTML: '', dataset: {}, value: '',
    querySelector: s => (q[s] ||= el(s)), addEventListener: (t, f) => { (listeners[t] ||= []).push(f); }, remove() { e.removed = true; }, focus() {}, select() {} };
  made.push(e); return e;
};
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setInterval = () => ({ unref() {} });
let clip = '';
Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText: async t => { clip = t; }, readText: async () => clip } }, configurable: true });
const warns = []; const cw = console.warn; console.warn = (...a) => warns.push(a.join(' '));
mem.set('koreaCityStamps', JSON.stringify({ cities: { 대구: T0 }, spots: {}, food: {}, sun: {}, trips: { km: 5, n: 1, at: null } }));
const G = { st: { mode: 'walk', pos: { x: 0, z: 0 } }, env: {}, map: { dest: null } };
Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) });
const toasts = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G });
const sunRef = cd.sun.saved;
// The public trip summary never includes the letter. Exporting a private
// save asks before the clipboard changes, even while the letter is sealed.
{
  const letter = journeyActivities(T0).capsule;
  const oldConfirm = globalThis.confirm, previousClip = clip;
  cd.core.saved.capsule = letter;
  try {
    const summary = await cd.copyShare();
    assert.ok(!summary.includes(letter.note));
    globalThis.confirm = () => false;
    assert.equal(await cd.exportCode(), null);
    assert.equal(clip, summary);
    globalThis.confirm = () => true;
    const exported = await cd.exportCode();
    assert.equal(clip, exported);
    assert.deepEqual((await decode(exported)).data.capsule, letter);
  } finally {
    if (oldConfirm === undefined) delete globalThis.confirm;
    else globalThis.confirm = oldConfirm;
    delete cd.core.saved.capsule;
    clip = previousClip;
  }
}
// Export records made through the live game and resume on another device.
// The shelf is a derived display, rebuilt by the shelf core.
{
  cd.skip.press('부산', T0);
  cd.skip.press('부산', T0 + 600);
  cd.haggle.haggle('구포시장', '2026-12-10');
  cd.album.add('beach', '해운대', '📮', T0);
  cd.railLog.add(37.5);
  assert.deepEqual(validate(cd.core.saved).dropped, ['shelf']);
  const recorded = await cd.exportCode();
  const original = mem.get('koreaCityStamps');
  mem.delete('koreaCityStamps');
  const fresh = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G: { st: G.st, env: {} } });
  assert.notEqual(fresh, cd);
  const live = fresh.railLog.saved;
  const restored = await fresh.importCode(recorded, 'replace');
  assert.ok(restored.ok, restored.msg);
  assert.equal(fresh.railLog.saved, live);
  assert.equal(fresh.railLog.km, 37.5);
  assert.equal(fresh.skip.throws, 1);
  assert.ok(fresh.haggle.haggle('구포시장', '2026-12-10').again);
  assert.ok(fresh.album.has('beach'));
  const persisted = JSON.parse(mem.get('koreaCityStamps'));
  for (const field of ['skips', 'hag', 'hagLog', 'album', 'railKm']) {
    assert.deepEqual(persisted[field], cd.core.saved[field]);
  }
  fresh.railLog.add(1.1);
  assert.equal((await decode(await fresh.exportCode())).data.railKm.km, 38.6);
  mem.set('koreaCityStamps', original);
}
// 복사
const code = await cd.exportCode();
assert.equal(clip, code); assert.ok(toasts.at(-1).startsWith(`📤 여정 코드를 복사했어요 (${code.length}자)`));
assert.equal((await decode(code)).data.cities.대구, T0);
// 다른 브라우저 코드 합치기: 해돋이 기능이 붙잡은 객체에 바로 보임, 저장됨
const other = await encode(full);
// A full or unavailable browser store must reject imports without replacing
// any live maps or emitting a success notification.
{
  const storageWrite = localStorage.setItem;
  const persisted = mem.get('koreaCityStamps');
  const live = JSON.stringify(cd.core.saved);
  const notices = toasts.length;
  try {
    for (const mode of ['merge', 'replace']) {
      for (const failure of ['QuotaExceededError', 'SecurityError']) {
        localStorage.setItem = () => { throw new DOMException('Cannot persist', failure); };
        const result = await cd.importCode(other, mode);
        assert.equal(result.ok, false, mode + ' reported success after ' + failure);
        assert.equal(mem.get('koreaCityStamps'), persisted);
        assert.equal(JSON.stringify(cd.core.saved), live);
        assert.equal(cd.sun.saved, sunRef);
        assert.equal(toasts.length, notices);
      }
    }
  } finally {
    localStorage.setItem = storageWrite;
  }
}
const r = await cd.importCode(other, 'merge');
assert.ok(r.ok, r.msg); assert.equal(cd.sun.saved, sunRef); assert.ok(sunRef.정동진, 'sun core sees the merged stamp');
assert.equal(r.msg, `📥 여정을 합쳤어요: 도시 2곳, 발견 1곳, 맛 지도 1곳, 철도 역 1곳`); assert.equal(toasts.at(-1), r.msg);
const st = JSON.parse(mem.get('koreaCityStamps'));
assert.deepEqual(Object.keys(st.cities).sort(), ['대구', '부산']); assert.equal(st.trips.km, 412.37); assert.ok(st.souv.대구 && st.souv.부산, 'souvenirs granted for imported cities');
// 틀린 코드: 아무것도 안 바뀜
const before = mem.get('koreaCityStamps');
assert.deepEqual(await cd.importCode(other.slice(0, -2) + 'ff', 'merge'), { ok: false, msg: '❌ 코드가 잘렸거나 바뀌었어요 (검사값이 안 맞음)' });
assert.equal((await cd.importCode('SWJ9z.AAAA.00000000')).msg, '❌ 더 새 게임판에서 만든 코드예요. 게임을 새로 고친 뒤 다시');
assert.equal(mem.get('koreaCityStamps'), before, 'nothing saved on a bad code');
// 붙여 넣기 창: 클립보드에서 채움, 덮어쓰기는 두 번
clip = await encode({ cities: { 광주: 1 }, spots: {}, food: {} });
const box = cd.openImport(); await new Promise(r => queueMicrotask(r)); await Promise.resolve();
const ta = box.querySelector('textarea'), msg = box.querySelector('.jc-msg');
assert.equal(box.id, 'journey-code'); assert.equal(ta.value, clip, 'prefilled from the clipboard');
// A newly opened dialog cannot receive the previous dialog's click.
const click = async m => { for (const f of [...listeners.click]) await f({ target: { dataset: { m } } }); };
await click('replace'); assert.ok(msg.textContent.startsWith('⚠️ 덮어쓰면'), 'replace needs a second press'); assert.ok(JSON.parse(mem.get('koreaCityStamps')).cities.부산);
// The first press only applies to the code the player saw at that point.
ta.value = other;
for (const fn of listeners.input || []) fn({ target: ta });
assert.equal(msg.textContent, '');
await click('replace');
assert.ok(msg.textContent.startsWith('⚠️'));
assert.equal(mem.get('koreaCityStamps'), before);
ta.value = clip; // programmatic change, with no input event
await click('replace');
assert.ok(!box.removed);
assert.equal(mem.get('koreaCityStamps'), before);
await click('replace');
assert.deepEqual(Object.keys(JSON.parse(mem.get('koreaCityStamps')).cities), ['광주'], 'replaced'); assert.ok(box.removed, 'box closed');
assert.ok(toasts.at(-1).startsWith('📥 여정을 덮어썼어요: 도시 1곳'));
assert.deepEqual(sunRef, {}, 'replaced in place: sun stamps gone from the same object');
// A minimal v1 replacement should be playable and exportable immediately.
assert.deepEqual(cd.trips.saved, { km: 0, n: 0, at: null });
assert.deepEqual(cd.tour.saved, { active: null, done: {} });
assert.equal(cd.tour.active, null);
cd.trips.seed(0, 0, '서울');
assert.deepEqual(cd.trips.step(6000, 0, '인천'), { km: 6 });
const resumed = (await decode(await encode(cd.core.saved))).data;
assert.deepEqual(resumed.trips, { km: 6, n: 1, at: [6000, 0, '인천'] });

// Imported regional guides and city tours share one map destination.
{
  const original = mem.get('koreaCityStamps');
  mem.delete('koreaCityStamps');
  const clipboard = clip;
  const map = { dest: null };
  const session = createCityDiscovery({ toast() {}, toXZ, G: { st: G.st, env: {}, map } });
  const active = { id: session.tour.tours[0].id, got: [] };
  const city = await encode({ tour: { active, done: {} } });
  const passTrip = { category: 'tourism', id: 'tourism-buyeo', index: 1 };
  const regional = await encode({ passTrip, passFavorites: [passTrip.id] });
  const persisted = () => JSON.parse(mem.get('koreaCityStamps'));
  assert.ok((await session.importCode(regional, 'replace')).ok);
  const { setTimeout: delay } = await import('node:timers/promises');
  for (let i = 0; i < 100 && !map.dest; i++) await delay(10);
  const pin = map.dest;
  assert.ok(pin);
  assert.equal(pin.label, '부여 정림사지 오층석탑');
  const write = localStorage.setItem;
  try {
    localStorage.setItem = () => { throw new Error('storage full'); };
    assert.equal((await session.importCode(city, 'replace')).ok, false);
    assert.equal(map.dest, pin);
    assert.deepEqual(persisted().passTrip, passTrip);
  } finally {
    localStorage.setItem = write;
  }
  assert.ok((await session.importCode(city)).ok);
  assert.equal(session.tour.active, null);
  assert.deepEqual(persisted().passTrip, passTrip);
  assert.ok((await session.importCode(city, 'replace')).ok);
  assert.equal(session.tour.active.id, active.id);
  assert.equal(persisted().passTrip, undefined);
  assert.equal((await decode(await session.exportCode())).data.passTrip, undefined);
  assert.deepEqual(persisted().passFavorites, [passTrip.id]);
  assert.ok((await session.importCode(regional)).ok);
  assert.equal(session.tour.active.id, active.id);
  assert.equal(persisted().passTrip, undefined);
  clip = clipboard;
  mem.set('koreaCityStamps', original);
}

// Import into a running game, then compare with loading the persisted state.
{
  const { createTourCore } = await import('../public/journey/tour-core.js');
  const [a, b] = cd.tour.tours;
  const previous = { x: 10, z: 20, label: 'home' };
  G.map.dest = previous;
  cd.startTour(a.id);
  const ref = cd.tour.saved;
  const order = b.stops.map(stop => stop.name).reverse();
  const active = { id: b.id, order, got: [0] };
  const replacement = await encode({ tour: { active, done: { [a.id]: T0 } } });
  assert.ok((await cd.importCode(replacement, 'replace')).ok);
  assert.equal(cd.tour.saved, ref);
  assert.equal(cd.tour.active, b);
  assert.deepEqual(cd.tour.got, [b.stops.length - 1]);
  assert.equal(G.map.dest.label, b.stops[0].name);
  const dest = G.map.dest, route = ref.active, currentWeek = cd.weekly.state;
  const store = localStorage.setItem;
  try {
    localStorage.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); };
    const result = await cd.importCode(clip, 'replace');
    assert.equal(result.ok, false);
    assert.equal(G.map.dest, dest);
    assert.equal(cd.tour.active, b);
    assert.equal(cd.tour.saved.active, route);
    assert.equal(cd.weekly.state, currentWeek);
  } finally {
    localStorage.setItem = store;
  }
  const reload = createTourCore(cd.tour.tours, JSON.parse(mem.get('koreaCityStamps')));
  assert.deepEqual(cd.tour.saved, reload.saved);
  assert.deepEqual(cd.tour.next(), reload.next());
  const exported = (await decode(await encode(cd.core.saved))).data;
  assert.deepEqual(exported.tour, reload.saved);

  // A merge keeps the local tour. Continuing it must update the live save.
  const otherTour = { id: a.id, got: [1] };
  const legacy = await encode({ tour: { active: otherTour, done: {} } });
  assert.ok((await cd.importCode(legacy)).ok);
  assert.equal(cd.tour.active, b);
  const stop = cd.tour.next().stop;
  cd.tour.step(stop.x, stop.z, T0 + 1);
  assert.deepEqual(cd.tour.saved.active.got, cd.tour.got);
  assert.ok(cd.tour.got.includes(0));

  assert.ok((await cd.importCode(clip, 'replace')).ok);
  assert.equal(cd.tour.active, null);
  assert.equal(cd.tour.next(), null);
  assert.equal(G.map.dest, previous);
  assert.ok((await cd.importCode(legacy)).ok);
  assert.equal(cd.tour.active, a);
  assert.equal(G.map.dest, previous, 'keep an unrelated destination');
  assert.deepEqual(cd.tour.saved.active.order, a.stops.map(s => s.name));
}

// Completing a newly started tour after a sparse replace needs a writable
// completion map, even if the imported game had never started a tour.
{
  assert.ok((await cd.importCode(clip, 'replace')).ok);
  const t = cd.tour.tours[0];
  cd.tour.start(t.id);
  for (const stop of t.stops) cd.tour.step(stop.x, stop.z, T0);
  assert.equal(cd.tour.active, null);
  assert.equal(cd.tour.saved.done[t.id], T0);
  const saved = await decode(await encode(cd.core.saved));
  assert.equal(saved.data.tour.done[t.id], T0);
}

// Reject a combined map over the limit before mutating memory or storage.
{
  const post = Object.fromEntries(Array.from({ length: SC.MAX_ENTRIES }, (_, i) => ['p' + i, i]));
  assert.ok((await cd.importCode(await encode({ post }), 'replace')).ok);
  const persisted = mem.get('koreaCityStamps');
  const before = JSON.stringify(cd.core.saved);
  const result = await cd.importCode(await encode({ post: { overflow: 1 } }));
  assert.equal(result.ok, false);
  assert.equal(mem.get('koreaCityStamps'), persisted);
  assert.equal(JSON.stringify(cd.core.saved), before);
}

// Sparse same-week records need defaults before new progress is reported.
{
  const week = { key: cd.weekly.state.key, ids: ['market', 'trips'], done: {} };
  assert.ok((await cd.importCode(await encode({ week }), 'replace')).ok);
  cd.weekly.mark('market', 'first');
  cd.weekly.report('trips', 10);
  cd.weekly.report('trips', 15);
  assert.deepEqual(cd.weekly.tasks().map(t => t.got), [1, 5]);
  assert.deepEqual(cd.weekly.sub('metro'), {});
  const roundTrip = await decode(await encode(cd.core.saved));
  assert.deepEqual(roundTrip.data.week, cd.weekly.state);
}

// Keep unrecognized weekly tasks opaque during a same-week transfer.
{
  const week = {
    key: cd.weekly.state.key, ids: ['market', 'futureTask'],
    done: { futureTask: T0 }, keys: { market: ['first'] },
  };
  const incoming = await encode({ week });
  assert.ok((await cd.importCode(incoming, 'replace')).ok);
  assert.deepEqual(cd.weekly.tasks().map(t => t.id), ['market']);
  assert.equal(cd.weekly.active('futureTask'), false);
  assert.equal(cd.weekly.mark('futureTask', 'x'), null);
  assert.equal(cd.weekly.tasks()[0].got, 1);
  const exported = (await decode(await encode(cd.core.saved))).data;
  assert.deepEqual(exported.week.ids, week.ids);
  assert.deepEqual(exported.week.done, week.done);
}

// A pending decode belongs to this dialog and this edit only.
{
  const persisted = mem.get('koreaCityStamps'), live = JSON.stringify(cd.core.saved);
  const count = toasts.length;
  listeners.click = []; listeners.input = [];
  const stale = cd.openImport(other);
  const reading = click('merge');
  const newBox = cd.openImport(clip);
  await reading;
  assert.ok(stale.removed && !newBox.removed);
  listeners.click = []; listeners.input = [];
  const editing = cd.openImport(other);
  const pending = click('merge');
  const field = editing.querySelector('textarea');
  field.value = clip;
  for (const fn of listeners.input) fn({ target: field });
  await pending;
  assert.ok(!editing.removed);
  assert.equal(mem.get('koreaCityStamps'), persisted);
  assert.equal(JSON.stringify(cd.core.saved), live);
  assert.equal(toasts.length, count);
  const readingAgain = click('merge');
  field.value = other; // a programmatic edit need not fire an input event
  await readingAgain;
  assert.ok(!editing.removed);
  assert.equal(mem.get('koreaCityStamps'), persisted);
  field.value = clip;
  const write = localStorage.setItem;
  try {
    localStorage.setItem = () => { throw new DOMException('Blocked', 'SecurityError'); };
    await click('replace');
    await click('replace');
    assert.ok(!editing.removed);
    assert.equal(editing.querySelector('.jc-msg').textContent, '❌ 저장 실패. 남은 공간과 권한을 확인하세요');
    assert.equal(field.value, clip);
    assert.equal(mem.get('koreaCityStamps'), persisted);
    assert.equal(JSON.stringify(cd.core.saved), live);
    assert.equal(toasts.length, count);
  } finally {
    localStorage.setItem = write;
  }
  await click('replace');
  assert.ok(!editing.removed, 'a failed attempt must consume the confirmation');
  let writes = 0;
  try {
    localStorage.setItem = (key, value) => { if (key === 'koreaCityStamps') writes++; write(key, value); };
    await Promise.all([click('replace'), click('replace')]);
  } finally {
    localStorage.setItem = write;
  }
  assert.equal(writes, 1);
  assert.ok(editing.removed);
  assert.equal(toasts.length, count + 1);
  assert.deepEqual(JSON.parse(mem.get('koreaCityStamps')), JSON.parse(JSON.stringify(cd.core.saved)));
}
// 붙여 넣기 창 틀린 코드는 창에 알림
listeners.click = []; const box2 = cd.openImport('엉뚱한 글'); await click('merge');
assert.equal(box2.querySelector('.jc-msg').textContent, '❌ 저장 코드 모양이 아니에요'); assert.ok(!box2.removed);
// 카드
const card = cd.saveCard();
assert.equal(card.title, '💾 여정 저장 코드'); assert.deepEqual(card.btns.map(b => b[0]), ['📤 코드 복사', '📥 코드 붙여 넣기']);
assert.deepEqual(warns, []); console.warn = cw;
assert.ok(fs.readFileSync(path.join(ROOT, 'public/quests/quests.js'), 'utf8').includes('if (cd.saveCard) {'));
const srcCd = fs.readFileSync(path.join(ROOT, 'public/journey/save-code.js'), 'utf8');
assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket/.test(srcCd), 'no network');

// 6. 영어
const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/i18n/en.json'), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ictx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'public/i18n/i18n.js'), 'utf8'), ictx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
const errs = ['format', 'version', 'damaged', 'json', 'size', 'nozip'];
const errMsgs = [];
for (const c of errs) { const m = await cd.importCode(c === 'format' ? 'x' : c === 'version' ? 'SWJ7j.AA.00000000' : c === 'damaged' ? other.slice(0, -1) + '0' : c === 'json' ? plain('{"cities":') : c === 'size' ? 'SWJ1j.' + 'A'.repeat(SC.MAX_CODE) + '.00000000' : null); if (m) errMsgs.push(m.msg); }
for (const x of [...toasts, ...errMsgs, '❌ 저장 실패. 남은 공간과 권한을 확인하세요', card.title, ...card.btns.map(b => b[0]), '📤 여정 코드 (직접 골라 복사하세요)', '📥 여정 코드 붙여 넣기', '⚠️ 덮어쓰면 이 브라우저의 여정이 코드 내용으로 바뀌어요. 한 번 더 누르면 덮어써요', '❌ 이 브라우저는 압축된 코드를 못 풀어요', '합치기', '덮어쓰기', '닫기']) assert.ok(!/[가-힣]/.test(tr(x)), `${x} => ${tr(x)}`);
console.log(`[PASS] save code: deflate-raw + base64url + CRC-32 v${VERSION} (full journey ${cz.length} chars vs ${cj.length} plain), every single-character flip rejected, version/size/schema/prototype checks, unknown fields dropped, lossless merge, in-place apply keeps feature references, clipboard copy, paste box (replace needs two presses), no network, English`);
