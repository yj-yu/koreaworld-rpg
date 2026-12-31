import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {toWorld} from '../scripts/heritage-kr/ground.mjs';
import {museumRows, sources, themeMask} from '../public/journey/museum-directory-core.js';
import {catalogue as pieces, validItems} from '../public/journey/exhibit/collection-artifacts.js';
import {
  makeSites, signature, keyFor, createRun, seedFor, advance, total, catalogue,
  nextHosts, searchSites, themeIds, levels, stages,
} from '../public/journey/exhibit/programme.js';

assert.deepEqual(stages, ['collection','transit','layout','audience']);
assert.deepEqual(levels, [1,2,3]);
assert.equal(sources.length, 16);
const all = new Set();
const keys = new Set();
for (const [region, , file] of sources) {
  const data = JSON.parse(readFileSync(file));
  const load = position => museumRows(data, region, position, toWorld, v => 'EN ' + v);
  const rows = load({x:0,z:0});
  const sites = makeSites(rows, data.rows);
  assert.equal(sites.length, data.rows.length);
  assert.throws(() => makeSites(rows, data.rows.slice(1)), /Missing/);
  assert.throws(() => makeSites([rows[0], rows[0]], data.rows), /Duplicate/);
  const version = signature(sites);
  const far = sites.at(-1);
  const moved = makeSites(load(far), data.rows);
  assert.equal(moved[0].id, far.id);
  assert.equal(signature(moved), version);
  assert.notEqual(signature(sites.slice(1)), version);
  const original = JSON.stringify(sites);
  for (const [i, site] of sites.entries()) {
    assert.ok(!all.has(site.id));
    all.add(site.id);
    assert.equal(site.name, rows[i].name);
    assert.equal(site.en, 'EN ' + site.name);
    assert.equal(site.mask, themeMask(site.name));
    assert.deepEqual(toWorld(site.lat,site.lon), [site.x,site.z]);
    const theme = themeIds[i % themeIds.length];
    const history = [{venue:sites[0].id}];
    const matches = searchSites(sites, site.name, false, history);
    assert.ok(matches.includes(site));
    assert.deepEqual(searchSites(sites, site.name, true, history), matches.filter(s => s !== sites[0]));
    const hosts = nextHosts(sites, site, history, theme);
    assert.ok(hosts.length >= 1 && hosts.length <= 3);
    assert.equal(new Set(hosts.map(h => h.site.id)).size, hosts.length);
    assert.deepEqual(hosts, nextHosts(moved,site,history,theme));
    for (const [n, suggestion] of hosts.entries()) {
      const candidate = suggestion.site;
      assert.notEqual(candidate.id, site.id);
      assert.equal(suggestion.seen, candidate === sites[0]);
      assert.equal(suggestion.match, !!(candidate.mask & (1 << themeIds.indexOf(theme))));
      assert.equal(suggestion.metres, Math.round(Math.hypot(candidate.x-site.x, candidate.z-site.z)));
      if (n) assert.ok(hosts[n-1].metres <= suggestion.metres);
    }
    for (const level of levels) {
      const run = createRun(site, theme, level, -1, version);
      assert.equal(run.seed, 4294967295);
      assert.equal(run.version, version);
      assert.ok(!keys.has(keyFor(run)));
      keys.add(keyFor(run));
      assert.equal(seedFor(run), seedFor(JSON.parse(JSON.stringify(run))));
    }
  }
  assert.equal(JSON.stringify(sites), original);
}
assert.equal(all.size, 769);
assert.equal(keys.size, 769 * 3);

// A matching unvisited gallery beats a closer visited one. Another
// district gets a place even when three local stops are closer.
const venue = (id,x,district,mask) => ({id,x,z:0,district,mask,
  districtEn:district === '중구' ? 'Jung-gu' : 'Seo-gu',
  name:'전시관 ' + id, en:'Art Hall ' + id});
const [host, seen, fresh, far, near] = [
  venue('H',0,'중구',1), venue('A',1,'중구',1), venue('B',5,'중구',1),
  venue('C',10,'서구',0), venue('D',2,'중구',0),
];
const sites = [host,seen,fresh,far,near];
const history = [{venue:'A'}];
assert.deepEqual(nextHosts(sites,host,history,'art').map(h => h.site.id), ['D','B','C']);
assert.deepEqual(nextHosts([host],host,history,'art'), []);
assert.deepEqual(searchSites(sites,' JUNG_gu  전시관 ＨＡＬＬ.B ',false,history), [fresh]);
assert.deepEqual(searchSites(sites,'서구 hall B',false,history), []);
assert.deepEqual(searchSites(sites,'  ',true,history), [host,fresh,far,near]);

for (const theme of themeIds) for (const level of levels) {
  const ids = pieces(theme).slice(0,3).map(p => p.code);
  let run = createRun(host,theme,level,23,12);
  const key = keyFor(run);
  assert.equal(total(run), 0);
  assert.equal(advance(run,{stars:2,items:ids.slice(1)},validItems), null);
  assert.equal(advance(run,{stars:2,items:ids.map(() => ids[0])},validItems), null);
  const seeds = new Set();
  for (const [index,stars] of [1,2,3,2].entries()) {
    run.saved = {progress:1};
    const before = structuredClone(run);
    seeds.add(seedFor(run));
    for (const bad of [null,0,4,1.5,'2']) {
      assert.equal(advance(run,{stars:bad,items:ids},validItems),null);
    }
    const next = advance(run,{stars,items:index ? ['ignore'] : ids},validItems);
    assert.deepEqual(run,before);
    assert.deepEqual(next.items,ids);
    assert.notEqual(next.items,ids);
    assert.equal(next.saved,null);
    assert.equal(keyFor(next),key);
    assert.equal(next.scores.length,index+1);
    run = next;
  }
  assert.equal(seeds.size,4);
  assert.equal(total(run),8);
  assert.equal(advance(run,{stars:3},validItems),null);
}
for (const level of [-1,0,4,'1',1.5]) assert.throws(() => createRun(host,'art',level,0,0));
assert.throws(() => createRun(host,'unlisted',1,0,0));
assert.deepEqual(catalogue([]), {venues:0,themes:0,districts:0,best:0});
assert.deepEqual(catalogue([
  {venue:'A',theme:'art',district:'중구',scores:[1,2,2,3]},
  {venue:'A',theme:'history',district:'중구',scores:[3,3,3,3]},
  {venue:'B',theme:'art',district:'중구',scores:[2,2,2,2]},
]), {venues:2,themes:2,districts:1,best:12});
console.log('Exhibition programme verified', {venues:all.size, regions:sources.length, programmes:keys.size});
