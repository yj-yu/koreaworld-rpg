import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {load,provinces} from '../public/journey/local-quiz/load.js';
import {makeRound} from '../public/journey/local-quiz/core.js';

const realFetch = globalThis.fetch;
let largest = 0, count = 0, cities = 0;
const key = row=>JSON.stringify(row.slice(6));
const plain = text=>text.normalize('NFKC').toLowerCase().replace(/[\p{P}\s]/gu,'');
try {
  globalThis.fetch = async url=>{
    const bytes = await readFile(url);
    if (url.pathname.includes('/extra/')) largest = Math.max(largest,gzipSync(bytes).length);
    return {ok:true,json:()=>JSON.parse(bytes)};
  };
  for (const {id} of provinces) {
    const first = await load(id);
    const second = await load(id,{extra:true});
    const path = new URL('../data/journey/local-quiz/extra/audit/'+id+'.json',import.meta.url);
    const refs = JSON.parse(await readFile(path));
    const evidence = new Set(refs.map(row=>JSON.stringify(row.slice(0,2))));
    const towns = new Set(first.map(row=>row[0]));
    assert.deepEqual(new Set(second.map(row=>row[0])),towns);
    assert.equal(second.length,towns.size*3);
    const seen = new Set(first.map(key));
    for (const row of second) {
      assert(!seen.has(key(row)),key(row));
      assert(evidence.delete(key(row)),key(row));
      assert.match(row[2],/[가-힣]/);
      assert.match(row[4],/[가-힣]/);
      assert.doesNotMatch(row[3]+row[5],/[가-힣]/);
      seen.add(key(row));
    }
    assert.equal(evidence.size,0);
    for (const cityId of towns) {
      for (const i of [2,3]) {
        const names = first.concat(second).filter(row=>row[0]===cityId).map(row=>plain(row[i]));
        assert.equal(new Set(names).size,6,cityId+' '+names.join(', '));
      }
      cities++;
    }
    for (const en of [false,true]) for (const cityId of [null,...towns]) {
      let seed = 193;
      const limit = cityId ? 3 : 5;
      const options = {en,cityId,limit,random:()=> (seed=seed*16807%2147483647)/2147483647};
      const a = makeRound(first,options), b = makeRound(second,options);
      assert.equal(b.length,limit,cityId||id);
      assert.equal(new Set([...a,...b].map(c=>c.key)).size,limit*2);
      for (const deck of [a,b]) {
        const clues = deck.filter(c=>c.question.includes('[?]'));
        // The Jeju replay deck has enough choices only for museum admission.
        const single = cityId || (id==='jj' && deck===b);
        assert.equal(clues.length,single ? 1 : 2,cityId || id);
        const subjects = new Set();
        for (const c of clues) {
          const [heading,note] = c.question.split('\n');
          const row = [...first,...second].find(r=>JSON.stringify([r[0],r[6],r[7]])===c.key);
          assert(heading.endsWith('] '+row[en?3:2]));
          assert(!subjects.has(row[1]));
          subjects.add(row[1]);
          assert.equal(note.replace('[?]',c.options[c.answer]),row[en?5:4]);
          assert.equal(note.split('[?]').length,2);
          assert.equal(c.fact,row[en?5:4]);
          assert.equal(c.source,row[6]);
          assert.equal(new Set(c.options).size,3);
          assert(!note.includes(c.options[c.answer]));
        }
      }
      for (const c of b) {
        if (cityId) assert.equal(c.cityId,cityId);
        assert.equal(new Set(c.options).size,3);
        assert(c.options[c.answer]);
        if (en) assert.doesNotMatch(c.question+c.options.join(''),/[가-힣]/);
      }
    }
    count += second.length;
  }
  assert.equal(cities,153);
  assert(largest<16384);
  console.log({cities,count,largest});
} finally {
  globalThis.fetch = realFetch;
}
