// node tests/regional-pass-transit-routes.mjs [regional-transit snapshot directory]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { decodeTransit } from '../public/journey/regional-pass/transit-extra.js';
import { routes as base } from '../public/journey/regional-pass/bus.js';
import { createPass, reach } from '../public/journey/regional-pass/progress.js';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { inspectLegs, project, landReader } from '../scripts/regional-pass/heritage-geo.mjs';
import { sources, verifyPack } from '../scripts/regional-pass/transit-sources.mjs';
import { trips } from '../scripts/regional-pass/transit-trips.mjs';
import { bake, checkpoints } from '../scripts/regional-pass/transit-build.mjs';

const raw = readFileSync(new URL('../public/data/regional-pass/transit-bus.json', import.meta.url), 'utf8')
  .replaceAll('\r\n', '\n');
if (process.argv[2]) assert.equal(bake(process.argv[2]), raw);
const pack = JSON.parse(raw);
const routes = decodeTransit(pack);
const dry = landReader();
assert.equal(routes.length, 46);
assert.equal(new Set(routes.map(r => r.area)).size, 8);
assert.ok(gzipSync(raw).length < 8192);
assert.ok(Buffer.byteLength(raw) < 20000);

const points = new Set(base.flatMap(route => route.stops.map(stop => stop.slice(2).join())));
const keys = new Set(base.map(route => route.id));
let count = 0;
for (const [city, selections] of Object.entries(trips)) {
  const source = sources[city];
  const [south, north, west, east] = source.bounds;
  assert.ok(selections.length >= 5);
  assert.deepEqual(pack.areas[city], [source.area, source.areaEn, source.files.map(f => f[0])]);
  for (const [tripId, slug, number, numberEn, selected] of selections) {
    const id = 'transit-extra-' + city + '-' + slug;
    assert.ok(!keys.has(id));
    keys.add(id);
    const route = routes.find(item => item.id === id);
    assert.ok(route.name.includes(number));
    assert.ok(route.en.includes(numberEn));
    assert.match(route.source, /data\.go\.kr/);
    assert.equal(route.stops.length, selected.length);
    assert.deepEqual(decodeTransit(pack, id), [route]);
    const world = route.stops.map(([ko, en, lat, lon], i) => {
      const [sequence, expected, translated] = selected[i];
      assert.ok(Number.isInteger(sequence) && sequence > (selected[i-1]?.[0] ?? -1));
      assert.deepEqual([ko, en], [expected, translated], tripId);
      assert.ok(lat >= south && lat <= north && lon >= west && lon <= east);
      assert.ok(!points.has([lat, lon].join()), 'Duplicate platform ' + ko);
      points.add([lat, lon].join());
      count++;
      return {name: ko, ...project(lat, lon)};
    });
    assert.ok(inspectLegs(world, dry, reach).every(leg => leg.length <= 4200));

    // Follow the projected marker in order, including a persisted mid-trip reload.
    const saved = {}, map = {};
    const create = () => createPass({
      saved, save() {}, map: () => map, toXZ: toWorld, english: () => true,
    });
    let pass = create();
    assert.ok(pass.start('bus', route));
    for (const [i, {x, z}] of world.entries()) {
      assert.equal(saved.passTrip.index, i);
      if (i === 2) {
        delete map.dest;
        pass = create();
        assert.ok(pass.start('bus', decodeTransit(pack, saved.passTrip.id)[0], i, true));
      }
      assert.equal(map.dest.label, route.stops[i][1]);
      assert.equal(pass.step(x, z), true);
      assert.equal(pass.step(x, z), false);
    }
    assert.deepEqual(saved.passStamps, [id]);
    assert.equal(saved.passTrip, undefined);
  }
}
assert.equal(count, 229);

// A source update cannot silently change a trip into an inferred line or
// route a visitor to a newly renumbered stop on a different platform.
const source = sources.pyeongchang;
const [trip] = trips.pyeongchang;
const example = routes[0];
const line = {id: trip[0], name: trip[2], orderEstimated: false, kind: 'rural', stops: []};
trip[4].forEach(([index], i) => { line.stops[index] = i; });
const fixture = {
  id: source.file,
  sources: source.files.map(([key, date]) => ({
    license: '이용허락범위 제한 없음', date,
    url: 'https://www.data.go.kr/data/' + key + '/fileData.do',
  })),
  routes: [line],
  stops: example.stops.map(([name, , lat, lon], id) => ({id: String(id), name, lat, lon})),
};
verifyPack(fixture, source);
const extract = data => checkpoints(data, trip, source, dry);
assert.deepEqual(extract(fixture).at(-1), example.stops);
for (const change of [
  d => { d.sources[0].license = 'unknown'; },
  d => { d.sources[0].date = 'changed'; },
  d => { d.sources[0].url = 'https://example.org/'; },
  d => d.sources.pop(),
]) {
  const copy = structuredClone(fixture);
  change(copy);
  assert.throws(() => verifyPack(copy, source), /Review source/);
}
for (const change of [
  d => { d.routes[0].orderEstimated = true; },
  d => { d.routes[0].kind = 'rail'; },
  d => d.routes.push(line),
  d => { d.stops[0].lat = 37; },
  d => { d.stops[0].name = 'changed'; },
  d => d.routes[0].stops.reverse(),
]) {
  const copy = structuredClone(fixture);
  change(copy);
  assert.throws(() => extract(copy));
}
console.log({routes: routes.length, checkpoints: count, gzip: gzipSync(raw).length});
