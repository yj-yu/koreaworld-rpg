import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph, challenges, playChain, meetingLine, chainState } from '../public/god/introductions/city-chain.js';
import { routeLayer } from '../public/god/introductions/city-map.js';

const data = name => JSON.parse(readFileSync(new URL('../public/data/npc/' + name + '.json', import.meta.url)));
const cast = data('seoul-citizens').citizens;
const relations = data('routines').rel;
const graph = cityGraph(cast, relations);

// Independent relaxation using authored directed links. Compare both
// hop count and the shortest conversation among equal-length paths.
function reference(start, local) {
  const best = new Map([[start, { hops: 0, minutes: 0 }]]);
  for (let n = 0; n < 6; n++) {
    for (const [id, distance] of best) {
      if (distance.hops !== n) continue;
      for (const { to, minutes } of graph.links[id]) {
        if (local && graph.people[to].district !== graph.people[start].district) continue;
        const old = best.get(to);
        const sum = distance.minutes + minutes;
        if (!old || (old.hops === n + 1 && sum < old.minutes)) best.set(to, { hops: n + 1, minutes: sum });
      }
    }
  }
  return best;
}

test('all generated strangers require the advertised number of introductions and can be reached', () => {
  for (const local of [true, false]) {
    const distances = graph.people.map(person => reference(person.id, local));
    for (const count of local ? [3] : [4, 5, 6]) {
      const deck = challenges(graph, count, local);
      const expected = distances.flatMap(map => [...map.values()].filter(row => row.hops === count));
      assert.ok(deck.length);
      assert.equal(deck.length, expected.length);
      assert.equal(new Set(deck.map(m => m.start + '/' + m.target)).size, deck.length);
      for (const m of deck) {
        const book = playChain(graph, m);
        const optimal = distances[m.start].get(m.target);
        assert.equal(optimal.hops, count);
        for (let i = 0; i < count; i++) {
          const hint = book.hint();
          assert.equal(hint.rewind, 0);
          assert.equal(hint.finish, optimal.minutes);
          assert.ok(book.step(hint.next));
        }
        const end = book.snapshot();
        assert.equal(end.status, 'done');
        assert.equal(end.best, optimal.minutes);
        const points = meetingLine(graph, m, end.path.slice(1));
        assert.equal(points.length, count + 1);
        points.forEach((point, j) => {
          const p = graph.people[end.path[j]];
          assert.ok(p.places.some(q => q.lat === point.lat && q.lon === point.lon));
          if (local) assert.equal(p.district, m.district);
        });
      }
    }
  }
});

function neighbour(uuid, lon, district = 'A') {
  return {
    uuid, displayName: uuid, districtShort: district, age: 33,
    anchors: {
      home: { lat: 37.55, lon: lon + 0.001 },
      shelter: { lat: 37.55, lon, label: 'station' },
      leisure: { lat: 37.56, lon },
    },
  };
}

test('street relationships override baked links without inventing shortcuts from nearby homes', () => {
  const cast = [neighbour('A', 127), neighbour('B', 127.015), neighbour('C', 127.016),
    neighbour('D', 127.017), neighbour('E', 127.018, 'B')];
  const before = structuredClone(cast);
  const graph = cityGraph(cast, {
    A: [['D', 'c']], B: [['C', 'c'], ['A', 'f']], C: [['D', 'n']], E: [['D', 'f']],
  }, [{ uuid: 'A', rel: [['B', 'f'], ['B', 'n'], ['E', 'n'], ['X', 'n'], ['D', 'unknown']] }]);
  assert.deepEqual(cast, before);
  assert.deepEqual(graph.links[0].map(e => e.to), [1, 4]);
  assert.deepEqual(graph.links[3], []);
  assert.equal(graph.links[0][0].minutes, 1);
  assert.equal(graph.links[0][1].minutes, 3);
  assert.equal(challenges(graph, 3, false).length, 0);
  const mission = challenges(graph, 3, true)[0];
  assert.equal(mission.target, 3);
  assert.equal(meetingLine(graph, mission, [1]), null);
  assert.equal(chainState(graph, mission, [1, 0]), null);
  assert.equal(chainState(graph, mission, [4, 3]), null);
  assert.equal(chainState(graph, mission, [1, 2, 3]).status, 'done');
  assert.doesNotMatch(JSON.stringify(graph), /home|uuid|station|anchors/);
});

test('recover from a dead end, invalidate redo after branching and preserve a solved chain', () => {
  const roster = ['A', 'B', 'C', 'D', 'E'].map((id, i) => neighbour(id, 127 + i / 100));
  const g = cityGraph(roster, { A: [['B', 'c'], ['E', 'n']], B: [['C', 'n']], C: [['D', 'f']] });
  const book = playChain(g, challenges(g, 3, true)[0]);
  assert.equal(book.step(3), false);
  assert.ok(book.step(4));
  assert.equal(book.snapshot().status, 'blocked');
  assert.equal(book.hint().rewind, 1);
  assert.ok(book.seek(0));
  assert.ok(book.step(1));
  assert.equal(book.snapshot().redo, 0);
  assert.equal(book.seek(2), false);
  assert.ok(book.step(2));
  assert.ok(book.step(3));
  assert.ok(book.seek(0));
  assert.ok(book.step(4));
  assert.ok(book.recall());
  assert.deepEqual(book.snapshot().path, [0, 1, 2, 3]);
});

test('map layer installs once, projects the finished trail and removes only its own callback', () => {
  const other = () => {};
  const world = { __mapLayers: [other], __game: { manifest: { origin: { lat: 37, lon: 127, kx: 2, kz: 3 } } } };
  const layer = routeLayer(world);
  const points = [0, 1, 2, 3].map(i => ({ lat: 37 + i, lon: 127 + i }));
  assert.equal(layer.show(points.slice(0, 3)), false);
  assert.ok(layer.show(points));
  assert.ok(layer.show(points));
  points[1].lat = 0;
  assert.equal(world.__mapLayers.length, 2);
  const path = [];
  let depth = 0;
  const ctx = {
    canvas: { width: 400 }, save() { depth++; }, restore() { depth--; },
    moveTo(x, y) { path.push([x, y]); }, lineTo(x, y) { path.push([x, y]); },
    beginPath() {}, arc() {}, stroke() {}, fill() {},
  };
  world.__mapLayers[1](ctx, x => x + 1, z => z + 2);
  assert.deepEqual(path, [[1, 2], [3, -1], [5, -4], [7, -7]]);
  assert.equal(depth, 0);
  layer.hide();
  layer.hide();
  assert.equal(layer.visible(), false);
  assert.deepEqual(world.__mapLayers, [other]);
});
