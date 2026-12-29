import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { pageKeys } from '../scripts/regional-page-keys.mjs';
import { versionHtml } from '../scripts/vite-public-modules.mjs';

const prefix = 'data/heritage-kr/s_-2_';
const file = z => prefix + z + '.json';
const data = {
  [file(-3)]: '_abc-1', [file(-2)]: 'r2xxx-', [file(0)]: 'AAAAAA', [file(1)]: '-1234_',
  [file('01')]: 'padded', [file(12) + '.bak']: 'direct',
  'data/civic-kr/t_1_-1.json': 'sparse',
  'data/road-signs/0_2.json': 'short',
  'data/nature-search/00.json': '00file',
  'data/cycle-roads/0.json': 'first0',
  'data/cycle-roads/1.json': 'first1',
  'data/cycle-roads/2.json': 'first2',
  'data/cycle-roads/4.json': 'first4',
};
const { direct, packed } = pageKeys(data);
assert.deepEqual(Object.keys(packed), ['data/heritage-kr/s_-2_', 'data/cycle-roads/']);
assert.equal(Object.keys(direct).length, 5);

const page = 'https://example.com/game/sub/';
function install(entries) {
  const html = versionHtml('<meta charset="utf-8"><link rel="preload" href="./' + file(1) + '">',
    {modules:new Map(), classic:[], data:entries});
  assert.ok(html.includes(file(1) + '?-1234_'));
  const script = /<script>(\(\(\)=>\{const V=[^]*?)<\/script>/.exec(html)[1];
  const window = {};
  runInNewContext(script, { window, document:{baseURI:page}, URL, Request, fetch:u=>u });
  return window;
}
const client = install(data);
for (const [name, key] of Object.entries(data)) {
  const url = page + name + '?' + key;
  assert.equal(client.__koopKey(name), url);
  assert.equal(client.__koopKeyed(name), url);
  assert.equal(client.fetch(new Request(page + name)).url, url);
  if (key.length===6) assert.equal(client.__koopKey(url), url);
}
for (const name of [-4, -1, '-0', '00', 2, 99999].map(file).concat([
  'https://other.example/' + file(0), '../' + file(0), 'data/heritage-kr/s_-02_1.json',
  'data/cycle-roads/3.json', 'data/cycle-roads/01.json', 'data/cycle-roads/0_1.json',
  'data/civic-kr/t_1_0.json', 'data/heritage-kr/s_-2_2.json/extra',
])) assert.equal(client.__koopKey(name), name);
assert.equal(client.__koopKey(file(0) + '?mode=1'), page + file(0) + '?mode=1&AAAAAA');
const changed = install({...data, [file(-2)]:'new123'});
assert.equal(changed.__koopKey(file(-2)), page + file(-2) + '?new123');
assert.equal(changed.__koopKey(file(0)), client.__koopKey(file(0)));
console.log('Regional page slots, holes, preload, workers and Request versions passed');
