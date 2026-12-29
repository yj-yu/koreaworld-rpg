import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { regions, postalGroups } from '../public/countryside/town/postal-pages.js';
import { deal } from '../public/countryside/town/postal-order.js';
import { towns } from '../scripts/postal-game/towns.mjs';

const sites = towns();
assert.equal(sites.length,255);
assert.equal(sites.filter(([,district]) => district.endsWith('군')).length,143);
assert.deepEqual(sites.find(([,county]) => county === '울릉군'),['경북','울릉군','북면']);
const expected = new Set(sites.map(([province,county]) => province+'|'+county));
const files = regions.map(([,url]) => url.pathname.split('/').at(-1));
assert.deepEqual(readdirSync('public/data/parcel-codes').sort(),files.sort());
let offices = 0, rural = 0, packed = 0, raw = 0;
const keys = new Set();
for (const [province,url] of regions) {
  const file = readFileSync(url);
  packed = Math.max(packed,gzipSync(file,{ level:9 }).length);
  raw = Math.max(raw,file.length);
  const data = JSON.parse(file);
  const groups = postalGroups(data,province);
  assert.deepEqual(Object.keys(data),['version','province','groups']);
  for (const [district,records] of groups) {
    const key = province+'|'+district;
    assert(!keys.has(key));
    keys.add(key);
    offices += records.length;
    if (district.endsWith('군')) rural += records.length;
    assert.equal(new Set(records.map(row => row.join('|'))).size,records.length);
    for (const [office] of records) {
      assert.match(office,/^[가-힣A-Za-z0-9]+(?:우체국|취급국)$/);
      assert.doesNotMatch(office,/중지|사령부|군사|출장소|교도소/);
    }
    for (const n of [0,.42,.9999]) {
      const round = deal(records,() => n);
      assert(round.cards.length >= 2 && round.cards.length <= 5);
      const codes = round.cards.map(row => row[1]);
      assert.equal(new Set(codes).size,codes.length);
      assert.notDeepEqual(codes,[...codes].sort());
      assert.equal(round.pick(-1),undefined);
      const maximum = codes.indexOf([...codes].sort().at(-1));
      assert.equal(round.pick(maximum),false);
      assert.equal(round.misses,1);
      assert.equal(round.count,0);
      for (const code of [...codes].sort()) {
        const i = codes.indexOf(code);
        assert.equal(round.hint(),i);
        assert.equal(round.pick(i),true);
        assert.equal(round.pick(i),undefined);
      }
      assert(round.done);
      assert.equal(round.hint(),undefined);
    }
  }
}
assert.deepEqual(keys,expected);
assert.deepEqual([keys.size,offices,rural],[121,1751,723]);
assert(raw < 11000 && packed < 3000);
const valid = { version:1, province:'강원', groups:[['고성군',[['A','00001'],['B','12345']]]] };
assert.equal(postalGroups(valid,'강원')[0][1][0][1],'00001');
assert.throws(() => postalGroups(valid,'경남'));
assert.throws(() => postalGroups({ ...valid, version:2 },'강원'));
assert.throws(() => postalGroups({ ...valid, groups:[...valid.groups,...valid.groups] },'강원'));
for (const code of ['00001',10000,'3333','333332','0000x']) {
  const broken = structuredClone(valid);
  broken.groups[0][1][1][1] = code;
  assert.throws(() => postalGroups(broken,'강원'));
}
assert.throws(() => deal([['A','00001'],['B','00001']]));
console.log('Postal sorting and town layouts verified', { offices, rural, raw, packed });
