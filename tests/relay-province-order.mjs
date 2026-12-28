import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REGIONS } from '../public/journey/regional-pass/relay/directory.js';
import { orderPack, recommend } from '../public/journey/regional-pass/relay/dispatch.js';
import { validate } from '../public/journey/regional-pass/relay/packs.js';

// Compare complete, paginated province listings against the bounded selector.
// Exercise mixed completion, a missing player position and repeated pickup cells.
for (const region of REGIONS) {
  const url = new URL('../public/journey/regional-pass/relay/packs/'+region.id+'.json', import.meta.url);
  const routes = Object.freeze(JSON.parse(readFileSync(url, 'utf8')));
  assert.ok(validate(region,routes));
  const partial = routes.filter((_,i)=>i%3===0).map(r=>r.id);
  for (const done of [new Set(), new Set(partial), new Set(routes.map(r=>r.id))]) {
    for (const mode of ['near','short','daily']) {
      for (const origin of [null,[35.17,128.1]]) {
        const options = {done, mode, origin, day:'2026-12-28', limit:routes.length};
        const list = orderPack(routes,options);
        assert.deepEqual(list,recommend(routes,options),region.id+' '+mode);
        assert.equal(list.length,routes.length);
      }
    }
  }
}
console.log('Verified full delivery listings for',REGIONS.length,'provinces');
