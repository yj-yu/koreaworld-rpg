import * as entrances from '../public/metro/metro-entrance.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pointInPoly as pip, quadsOf, fmt, segProj, getSh, colGeo, n3 } from '../src/streamer.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
import make from '../public/app-ext/subway.js';
import { railLines } from '../public/metro/intercity.js';

import { registerHooks } from 'node:module';
import { regionalStations, createRailNetwork } from '../public/metro/metro-path.js';
import { regionalServices } from '../public/metro/metro-service.js';
import { METRO_DATA } from '../public/journey/metro-data.js';

const json = file => JSON.parse(fs.readFileSync('public/' + file));
const { origin, mapRoads, mapW } = json('chunks/manifest.json');
const stationsRaw = json('data/subway-stations.json');
const M = json('data/subway-meta.json');
const hooks = registerHooks({ load(url, ctx, next) {
  if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
  return next(url, ctx);
} });
const { matchKorean } = await import('../src/search/index.js').finally(() => hooks.deregister());
const stops = regionalStations(METRO_DATA, json('props-ext/regional-metro.json'));
const network = createRailNetwork(stops, regionalServices(METRO_DATA, stops));
const find = name => stops.find(s => s.name === name);
const ids = getSh().ui.sub.id;
let modal, input, current;
function mkEl(tag, props, parent) {
  const children = [], parts = new Map();
  const el = {
    children, style: {}, dataset: {}, classList: { add() {}, remove() {}, contains() { return false; } },
    parentElement: {}, nextElementSibling: {}, appendChild() {}, setAttribute() {}, remove() {},
    getBoundingClientRect: () => ({ top: 0 }), querySelectorAll: () => [],
    querySelector(key) {
      if (key.includes('chosen')) return null;
      if (!parts.has(key)) parts.set(key, mkEl(key));
      return parts.get(key);
    },
    set innerHTML(v) { this.html = v; children.length = 0; },
    set textContent(v) { this.text = v; this.html = ''; },
  };
  if (props?.id === ids[1]) modal = el;
  if (tag === 'input') input = el;
  parent?.children?.push(el);
  return Object.assign(el, props);
}
const mkCv = () => [{}, new Proxy({}, { get: (o, k) => o[k] ?? (() => {}) })];
globalThis.document = { body: mkEl() };
const metro = make({ entrances, THREE, mergeGeometries, SEOUL_ORIGIN: origin, pip, quadsOf, fmt, segProj, getSh, colGeo,
  mkCv, mkEl, n3, matchKorean, J: { 'data/subway-meta.json': async () => ({ ok: true, json: async () => M }) },
  capitalNetwork: raw => raw,
  createMetroWalk: () => ({
    rail: { lines: railLines, stations: [], services: [] },
    get active() { return current && { station: current }; },
    get catalog() { return current ? stops.filter(s => s.city === current.city) : view.stations; },
    refreshExterior() {}, dispose() {},
  }),
});
await metro.loadSubwayMeta();
const view = metro.createSubwaySystem({ walk: {}, scene: new THREE.Scene(), stationsRaw, origin, mapRoads, mapW, heightAt: () => 0 });
const svg = modal.querySelector(ids[3]), list = modal.querySelector(ids[4]);
function open(station) {
  current = station;
  view.toggleModal(true);
}
function search(q) {
  input.value = q;
  input.oninput();
  return list.children.map(el => el.dataset.station);
}

try {
  open(null);
  assert(svg.html.length > 1000);
  const capital = svg.html.length;
  open(find('부산역'));
  assert(search('해운대역').includes(find('해운대').id));
  assert.equal(svg.html, '', 'do not build the hidden capital network');
  assert.equal(modal.querySelector('.sm-title').text, '부산역');
  assert(search('ㅎㅇㄷ').includes(find('해운대').id));
  assert(search('부산 2호선 해운대').includes(find('해운대').id));
  assert.deepEqual(search('반월당'), []);
  const chip = modal.querySelector(ids[2]).children.find(b => b.text === '부산 1호선');
  chip.onclick();
  assert.deepEqual(search('해운대'), [], 'respect a pinned line');
  open(find('대구역'));
  assert(search('성서산업단지').includes(find('성서산업단지').id));
  assert.equal(modal.querySelector('.sm-title').text, '대구역');

  // Every searchable pair must belong to this city's actual walk network.
  const totals = {};
  for (const start of stops) {
    open(start);
    const local = stops.filter(s => s.city === start.city);
    const direct = local.filter(s => s.lines.some(l => start.lines.includes(l)));
    assert.deepEqual(search('   '), direct.map(s => s.id));
    assert.deepEqual(search(start.gu), local.map(s => s.id));
    assert.equal(svg.html, '');
    for (const dest of local) if (!direct.includes(dest)) {
      const legs = network.route(start, dest);
      assert.equal(legs.length, 2);
      assert.equal(legs[0].to.id, legs[1].from.id);
      totals[start.city] = (totals[start.city] || 0) + 1;
    }
  }
  assert(totals.busan && totals.daegu);
  open(null);
  assert.equal(svg.html.length, capital, 'restore the capital map on return');
  console.log('Regional metro search passed', { stations: stops.length, transfers: totals, capitalSvgChars: capital });
} finally {
  view.dispose();
  delete globalThis.document;
}
