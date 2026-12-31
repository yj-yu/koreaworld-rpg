import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gyeonggiRoutes } from '../scripts/bus/lib.mjs';
import { confirmedTurn } from '../scripts/bus/turn-calls.mjs';
import { joinTiles } from '../public/traffic-ext/bus-net.js';
import { screens } from '../public/phone/transit/screens.js';

const read = file => JSON.parse(readFileSync(new URL('../' + file, import.meta.url)));

test('a missing intermediate position, repeated terminal or variant cannot displace a turn', () => {
  const route = { id: 'A', no: '7', turn: 1, from: 'Start', to: 'Market' };
  const stops = ['Start', 'Crossing', 'Market', 'Depot'].map((name, id) => ({ name, id, city: '이천시' }));
  const source = { id: 'A', no: '7', turn: 2, missing: 0, stops };
  assert.equal(confirmedTurn(route, stops, source), 2);
  assert.equal(confirmedTurn({ ...route, turn: 2 }, stops, source), 2);
  for (const patch of [{ missing: 1 }, { id: 'B' }, { no: '7-1' }, { turn: 3 }, { stops: stops.slice(1) }]) {
    assert.equal(confirmedTurn(route, stops, { ...source, ...patch }), 1);
  }
  const short = stops.slice(0, 3);
  assert.equal(confirmedTurn(route, short, { ...source, stops: short, missing: 1 }), 2);
  for (const patch of [{ name: 'Market' }, { id: 2 }, { city: '서울' }]) {
    const repeated = stops.map((s, i) => i === 3 ? { ...s, ...patch } : s);
    assert.equal(confirmedTurn(route, repeated, { ...source, stops: repeated }), 1);
  }
});

function board(pack, route, index) {
  const state = { pack, page: 0, origin: pack.routes[route].stops[index], screen: 'board',
    planner: { board: () => [{ route, index, depart: 600 }] } };
  let title;
  const ui = {
    P: pack.stops[state.origin], nm: String, dir: () => '', dist: () => '', esc: String,
    btn: () => '', card: () => '', arr: () => '', note: () => '',
    row(icon, text) { if (icon === '→') title = text; return ''; }
  };
  screens(ui, state, { minute: () => 580 });
  return title;
}

test('the city, road fragments and phone use the same outbound destination and return boundary', () => {
  const sources = new Map(gyeonggiRoutes().map(r => [r.id, r]));
  const region = 'gyeonggi-south';
  const wanted = new Map();
  // Only a subset of city routes is distributed in the phone packs.
  for (const [slug, count, phoneCount] of [
    ['icheon', 2, 2], ['yangpyeong', 28, 28], ['yeoju', 55, 55],
    ['ansan', 16, 16], ['anyang', 2, 0], ['gwangju', 11, 9], ['hwaseong', 17, 17],
    ['osan', 1, 1], ['pyeongtaek', 1, 0], ['seongnam', 21, 0], ['siheung', 9, 9],
    ['suwon', 31, 0], ['uiwang', 1, 1]
  ]) {
    const city = read('data/bus/routes/' + region + '/' + slug + '.json');
    const pack = phoneCount && read('public/data/regional-transit/kr-' + region + '-' + slug + '.json');
    const prefix = slug === 'gwangju' ? 'gwangju-gyeonggi-south' : slug;
    let phones = 0;
    const start = wanted.size;
    for (const r of city.routes) {
      const ref = sources.get(r.id);
      if (!ref || r.est?.includes('stops') || ref.turn < 2) continue;
      const stops = r.stops.map(i => city.stops[i]);
      const t = ref.turn;
      if (ref.missing && t !== stops.length - 1) continue;
      if (ref.no !== r.no || ref.stops.length !== stops.length ||
          ref.stops.some((s, i) => !s || s.id !== stops[i][0] || s.name !== stops[i][1] || s.city.includes('서울'))) continue;
      if (stops[t]?.[1] !== r.to || stops.filter(s => s[1] === r.to).length !== 1 ||
          stops[0][1] !== r.from || ![t - 1, t].includes(r.turn)) continue;
      assert.equal(r.turn, t, r.id);
      wanted.set(slug + ':' + r.id, { name: r.to, turn: t });
      if (!pack) continue;
      const index = pack.routes.findIndex(q => q.id === prefix + '-' + r.id);
      if (index < 0) continue;
      phones++;
      const line = pack.routes[index];
      assert.equal(line.turn, t);
      assert.equal(pack.stops[line.stops[t]].id, prefix + '-' + stops[t][0]);
      assert.equal(board(pack, index, t - 1), r.no + ' → ' + r.to);
      if (t + 1 < stops.length) assert.equal(board(pack, index, t), r.no + ' → ' + stops.at(-1)[1]);
    }
    assert.equal(phones, phoneCount, slug);
    assert.equal(wanted.size - start, count, slug);
  }
  const path = 'public/bus/' + region + '/';
  const pieces = [];
  for (const key of read(path + 'index.json')) {
    const tile = read(path + 't_' + key + '.json');
    tile.r = tile.r.filter(row => wanted.has(row[0]));
    if (!tile.r.length) continue;
    for (const row of tile.r) assert.equal(row[5], wanted.get(row[0]).turn, row[0]);
    pieces.push(tile);
  }
  const routes = joinTiles(pieces);
  for (const [id, { turn, name }] of wanted) {
    const r = routes.get(id);
    assert.equal(r.turn, turn);
    assert.equal(r.stops[turn].name, name);
  }
});
