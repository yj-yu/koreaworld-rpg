// Exercise the real menu, storage round trip and search visitor without the renderer.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import makeSearch from '../public/app-ext/search.js';
import { toRow } from '../public/app-ext/regional/place.js';

const elements = new Map(), storage = new Map();
function element() {
  return {
    dataset: {}, textContent: '', style: { setProperty() {} },
    classList: { toggle() {}, contains: () => false, remove() {} },
    querySelector() { return this; }, querySelectorAll: () => [],
    previousElementSibling: {}, nextElementSibling: {},
    addEventListener(type, fn) { this[type] = fn; },
    showModal() { this.open = true; }, close() { this.open = false; },
    setAttribute() {}, replaceChildren() {}, matches: () => false,
    focus() {}, select() {}
  };
}
const get = id => {
  if (!elements.has(id)) elements.set(id, element());
  return elements.get(id);
};
Object.assign(globalThis, {
  document: { body: element(), getElementById: get, createElement: element },
  window: {}, localStorage: { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) },
  addEventListener() {}, requestAnimationFrame() {}, setInterval() {},
  MutationObserver: class { observe() {} }
});
const { createUi } = await import('../public/ui/menu.js');
const origin = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const toLL = (x, z) => [origin.lat - z / origin.kz, origin.lon + x / origin.kx];
const toXZ = (lat, lon) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];
const state = { pos: { x: 0, z: 0 }, mode: 'walk' };
let recent = [], visit, route, flight;
const search = makeSearch({
  getSh: () => ({ ui: { srch: { ids: 'srch,inp,list,c,n,k,t' } } }),
  ldJ: () => recent, svJ: (_, rows) => { recent = structuredClone(rows); }
}).createSearchManager({
  manifest: { origin }, st: state, map: {},
  teleport: (x, z) => { visit = [x, z]; }
});
window.__game = {
  ensureSearch: async () => search,
  flyTo: p => { flight = p; },
  phone: async () => ({ setNav: p => { route = p; } })
};
function reset() {
  storage.clear();
  storage.set('seoulworld.ui.v1', JSON.stringify({ places: [], guide: 1, fx: 0 }));
  recent = [];
  state.mode = 'walk';
}
function reload() {
  return createUi({ env: { quality: 'low' }, st: state, P: state.pos, keys: new Set(),
    toLL, toXZ, toast() {}, map: {} });
}
function menu(dataset) {
  let input;
  const b = element();
  b.dataset = dataset;
  b.parentElement = { dataset: {}, firstElementChild: { replaceWith(el) { input = el; } } };
  get('ui-menu').click({ target: { closest: () => b } });
  return input;
}
async function go() {
  visit = null;
  menu({ go: '0' });
  get('up-go').onclick();
  await Promise.resolve();
  await Promise.resolve();
  return visit;
}
const read = key => JSON.parse(readFileSync('data/places/' + key + '-starts.json'));
const [isle, ix, iz, delta] = read('island').find(r => Array.isArray(r[3]));
const [name, x, z, kind, dx, dz] = read('shore')[0];

for (const [source, raw, offset] of [
  ['gate', ['마현2리 (근남면)', 48284, -78319, 'hamlet', 211, 26], [2, 0]],
  ['island', [isle, ix, iz, 'island', 1, delta], delta],
  ['shore', [name, x, z, kind, 1, { shore: [dx, dz] }], [dx, dz]]
]) {
  test(source + ' saved places preserve exact walking starts, pin and recent source', async () => {
    reset();
    const row = toRow(raw, {}, ['', '지역']);
    const [label, detail, , x, z] = row;
    const ui = reload();
    await search.visit(row);
    const original = structuredClone(recent[0]);
    ui.preview({ x, z, label, detail, arrival: row[6] }, () => {});
    get('up-save').onclick();
    get('ui-place').close();
    row[6][source][0]++;
    const restored = reload();
    const q = restored.settings.places[0];
    assert.deepEqual([q.lat, q.lon], toLL(x, z).map(n => +n.toFixed(5)));
    assert.notDeepEqual(toXZ(q.lat, q.lon), [x, z]);
    assert.deepEqual(await go(), [x + offset[0], z + offset[1]]);
    assert.deepEqual(recent[0], original);
    assert.equal(recent.length, 1);
    menu({ go: '0' });
    await get('up-route').onclick();
    assert.deepEqual([route.x, route.z], [x, z]);
    menu({ go: '0' });
    get('up-auto').onclick();
    assert.deepEqual([flight.x, flight.z], [x, z]);
    state.mode = 'fly';
    assert.deepEqual(await go(), [x, z]);
    assert.deepEqual(recent[0], original);
    state.mode = 'walk';
    q.lat += .002;
    assert.deepEqual(await go(), toXZ(q.lat, q.lon));
    q.lat -= .002;
    menu({ t: 'places' });
    const edit = menu({ rn: '0' });
    edit.value = '다른 이름';
    edit.onkeydown({ key: 'Enter' });
    assert.equal(reload().settings.places[0].pin, undefined);
    assert.deepEqual(await go(), toXZ(q.lat, q.lon));
  });
}

test('ordinary places and invalid offsets stay ordinary', async () => {
  for (const arrival of [undefined, { shore: [dx + 1, dz] }, { shore: [dx + 100, dz] },
    { island: [dx + 200, dz] }, { shore: [1.5, 1] }, { gate: [3, 1] }, { gate: [0, 0] },
    { gate: [1.5, 0] }, { bus: 'jeju/1_2' }]) {
    reset();
    const ui = reload();
    ui.preview({ label: name, detail: '장소', x, z, arrival }, () => {});
    get('up-save').onclick();
    get('ui-place').close();
    const q = reload().settings.places[0];
    assert.deepEqual(Object.keys(q), ['n', 'lat', 'lon']);
    assert.deepEqual(await go(), toXZ(q.lat, q.lon));
  }
});
