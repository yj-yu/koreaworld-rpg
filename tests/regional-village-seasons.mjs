import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as village from '../public/countryside/village/index.js';
import { decodeVillages } from '../public/countryside/village-format.js';
import { buildSite } from './lib/countryside.mjs';

const read = name => readFileSync(new URL('../public/data/country/' + name, import.meta.url));
const { towns } = JSON.parse(read('index.json'));

// Real village layouts with level, free ground so the full meeting place fits.
function visit(tile, key, prefix = 'g') {
  const v = decodeVillages(...tile.split('_').map(Number), read('v_' + tile + '.bin')).find(v => v.key === key);
  const [sido, county, town] = towns[v.town].split('|');
  const env = {
    villages: { near: () => [v], town: () => ({ sido, county, town }) },
    H: () => 12, road: () => null, cover: () => 11, free: () => true,
    xz: lat => [0, (37.5665 - lat) * 110950],
    winter: false, year: 2028, day: 0, hour: 12,
  };
  const scan = (day, hour = 12) => {
    env.day = day;
    env.hour = hour;
    return village.sites(null, v.x, v.z, 400, env).find(s => s.k === prefix + key);
  };
  const draw = site => {
    const version = site.version;
    const scene = buildSite(village, site, env);
    assert.equal(scan(env.day, env.hour).version, version, 'building never invalidates its own job');
    return scene;
  };
  return { scan, draw, env };
}

test('Goseong name stone follows the game winter and local azaleas, keeping collision and text', () => {
  const { scan, draw } = visit('7_-7', '125536,-107903');
  const site = scan(58);
  const winter = draw(site);
  const v = site.version;
  assert.equal(scan(59).version, v, 'leap day is still in February');
  assert.notEqual(scan(60).version, v);
  const green = draw(site);
  const spring = site.version;
  assert.equal(scan(99).version, spring);
  assert.notEqual(scan(115).version, spring);
  const bloom = draw(site);
  assert.notDeepEqual(green.shapes[1].c, winter.shapes[1].c);
  assert.notDeepEqual(green.shapes[1].c, bloom.shapes[1].c);
  assert.deepEqual(bloom.texts, winter.texts);
  assert.deepEqual(bloom.solids, winter.solids);
  assert.deepEqual(draw(scan(340)).shapes, winter.shapes);
});

test('mainland cairns lose their white paper before the rope, Jeju towers stay put', () => {
  const { scan, draw } = visit('8_-7', '128022,-103025');
  const first = draw(scan(99));
  const rope = draw(scan(100));
  const bare = draw(scan(170));
  assert.ok(first.tris[1] > rope.tris[1] && rope.tris[1] > bare.tris[1]);
  const jeju = visit('-1_27', '-14270,444614');
  jeju.draw(jeju.scan(20));
  const prior = jeju.scan(20).version;
  assert.equal(jeju.scan(80).version, prior);
});

test('peppers follow daylight only on a drying platform; mats, fallen leaves and paths stay independent', () => {
  const { scan, draw } = visit('7_-7', '125381,-106255', 'c');
  const site = scan(230,8), mat = draw(site), first = site.version;
  assert.notEqual(scan(230,8.01).version, first);
  const peppers = draw(site), sunny = site.version;
  for (let i = 0; i < 100; i++) assert.equal(scan(230,8.1 + i / 10).version, sunny);
  assert.notDeepEqual(peppers.tris, mat.tris);
  assert.deepEqual(peppers.ways, mat.ways);
  assert.equal(scan(260,14).version, sunny, 'mat is hidden by peppers');
  assert.notEqual(scan(260,18.5).version, sunny);
  const empty = draw(site);
  assert.ok(empty.tris[1] < mat.tris[1]);
  assert.ok(draw(scan(331)).tris[1] > empty.tris[1]);
  assert.deepEqual(draw(scan(230,7)).shapes, mat.shapes);
  const busy = visit('7_-7', '127632,-97090', 'c');
  busy.draw(busy.scan(230,7));
  const night = busy.scan(230,7).version;
  assert.equal(busy.scan(230,12).version, night);
});
