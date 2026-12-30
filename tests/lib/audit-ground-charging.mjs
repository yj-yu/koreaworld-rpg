// Model coverage, not a claim that every pad survives live obstacle checks.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { boundaryTowns } from '../../scripts/lib/country/town-boundaries.mjs';
import { ChunkCollider } from '../../src/streamer.js';
import { decodeTile, TILE } from '../../public/grounds/format.js';
import { KINDS, decodeThing } from '../../public/grounds/points/format.js';
import { beginSite, siteJob } from '../../public/nature/index.js';
import { groundEv, groundStations } from '../../public/lib/ev-charge.js';
import { decodeRests } from '../../public/props/rest-survey/codec.js';
import { lotOf } from '../../public/props/rest-survey/lot.js';
import * as points from '../../public/grounds/points/theme.js';

const dir = new URL('../../public/', import.meta.url);
const read = path => readFileSync(new URL(path, dir));
const files = path => readdirSync(new URL(path, dir)).filter(f => f.endsWith('.bin'));
const label = boundaryTowns();
const provinces = new Set(), districts = new Set(), towns = new Set(), rural = new Set();
const built = new Map(), drawn = new Map(), collider = new ChunkCollider();
const game = { scene: { userData: { nature: { built } } } };
const env = { H: () => 0, shown: new Set(), free: () => true };
const show = () => { for (const f of env.shown) f(built, drawn); };
const osm = read('data/fuel-osm.bin'), roadside = [];
for (let i = 0; i < osm.readUInt32LE(8); i++) {
  const j = 12 + i * 11;
  if (osm[j + 10] & 8) roadside.push([osm.readInt32LE(j) / 10, osm.readInt32LE(j + 4) / 10]);
}
const surveyed = [];
for (const tile of files('props/rest-survey/tiles/')) {
  for (const s of decodeRests(read('props/rest-survey/tiles/' + tile))) {
    const lot = lotOf(s, [], () => true);
    if (lot.evAt) surveyed.push(lot.evAt);
  }
}
// Deliberately exclude a 500 m margin around each estimated expressway
// origin since the exact position depends on buildings in the running game.
const estimated = JSON.parse(read('props/rest-areas.json')).sites.map(s => s.o);
const far = (list, site, distance) => list.every(([x, z]) => Math.hypot(x - site.x, z - site.z) > distance);
let count = 0, pads = 0, ruralSites = 0, remote = 0, remoteRural = 0, distinct = 0;
for (const file of files('data/grounds/')) {
  const tile = /^points_(-?\d+)_(-?\d+)\.bin$/.exec(file);
  if (!tile) continue;
  for (const row of decodeTile(read('data/grounds/' + file))) {
    if (KINDS[row[2]] !== 'charger') continue;
    const site = decodeThing(row, +tile[1] * TILE + row[0] / 10, +tile[2] * TILE + row[1] / 10);
    const area = label(site.x, site.z);
    const township = /[읍면]$/.test(area);
    if (area) {
      const [sido, district] = area.split('|');
      assert.notEqual(sido, '서울');
      provinces.add(sido);
      districts.add(sido + '|' + district);
      towns.add(area);
      if (township) { ruralSites++; rural.add(area); }
    }
    assert.ok(far(roadside, site, 60));
    if (far(surveyed, site, 150) && far(estimated, site, 500)) distinct++;
    if (far(roadside, site, 3000) && far(surveyed, site, 3150) && far(estimated, site, 3500)) {
      remote++;
      if (township) remoteRural++;
    }
    const key = points.id + ':' + site.k;
    const job = siteJob(points, site, key);
    beginSite(job, env);
    for (const _ of job.gen) {}
    const { coll, far: mesh } = job.out;
    const model = mesh.done(site.x, site.z);
    built.set(key, { coll, far: model });
    drawn.set(key, model);
    show();
    collider.extra.push(...coll);
    const bays = Math.round(site.wide / 2.6);
    assert.equal(coll.length, bays);
    for (let i = 0; i < bays; i++) {
      const angle = site.yaw, u = (i + .5) * 2.6 - site.wide / 2;
      const x = site.x + Math.cos(angle) * u + Math.sin(angle) * .8;
      const z = site.z - Math.sin(angle) * u + Math.cos(angle) * .8;
      assert.ok(groundEv(game, x, z, 1, 0).d < .001, key);
      assert.ok(!collider.hits({ x, z }, 1), key);
      assert.ok(collider.hits({ x: x - Math.sin(angle) * 3.65, z: z - Math.cos(angle) * 3.65 }, .3), key);
    }
    count++; pads += bays;
    collider.extra.length = 0;
    drawn.clear(); built.clear(); show();
    assert.equal(env.shown.size, 0);
    assert.equal(groundStations.has(built), false);
  }
}
assert.ok(count >= 430 && provinces.size === 16 && remote >= 120);
console.log({ count, pads, provinces: provinces.size, districts: districts.size, towns: towns.size,
  rural: rural.size, ruralSites, distinct, remote, remoteRural, roadside: roadside.length, surveyed: surveyed.length });
