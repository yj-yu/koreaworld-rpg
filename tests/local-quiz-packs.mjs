import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {load,provinces} from '../public/journey/local-quiz/load.js';
import {makeRound,townName} from '../public/journey/local-quiz/core.js';

const original = globalThis.fetch;
const districts = new Set(), sources = new Set();
const requests = [];
let largest = 0, total = 0, played = 0;
try {
  globalThis.fetch = async url=>{
    requests.push(url);
    const bytes = await readFile(url);
    largest = Math.max(largest,gzipSync(bytes).length);
    total += bytes.length;
    return {ok:true,json:async()=>JSON.parse(bytes)};
  };
  await assert.rejects(load('../bad'));
  assert.equal(requests.length,0);
  for (const {id,ko} of provinces) {
    const rows = await load(id);
    assert.equal(requests.at(-1).pathname.split('/').at(-1),id+'.json');
    const path = new URL('../data/journey/local-quiz/'+id+'.json',import.meta.url);
    const refs = JSON.parse(await readFile(path));
    const keys = new Set(refs.map(row=>JSON.stringify(row.slice(0,2))));
    assert.equal(keys.size,rows.length);
    const towns = new Set();
    for (const [city,kind,name,en,fact,english,src,ref] of rows) {
      assert(city.startsWith(ko+' '));
      assert.match(name,/[가-힣]/);
      assert.match(fact,/[가-힣]/);
      assert.doesNotMatch(english+en+townName(city,true),/[가-힣]/);
      assert(keys.delete(JSON.stringify([src,ref])));
      towns.add(city);
      sources.add(src);
      districts.add(city);
    }
    for (const en of [false,true]) {
      for (const cityId of [null,...towns]) {
        let n = 1025;
        const random = ()=>((n=n*16807%2147483647)/2147483647);
        const cards = makeRound(rows,{en,cityId,random});
        assert.equal(cards.length,cityId?3:5,cityId||id);
        assert.equal(new Set(cards.map(c=>c.key)).size,cards.length);
        for (const c of cards) {
          if (cityId) assert.equal(c.cityId,cityId);
          assert.equal(c.options.length,3);
          assert.equal(new Set(c.options).size,3);
          assert.ok(c.options[c.answer]);
          assert(rows.some(row=>row[0]===c.cityId && row[en?5:4]===c.fact));
          if (en) assert.doesNotMatch(c.question+c.options.join(''),/[가-힣]/);
          played++;
        }
      }
    }
  }
  assert.equal(requests.length,9);
  assert.equal(sources.size,8);
  assert.equal(districts.size,153);
  assert(largest<16384);
  globalThis.fetch = async()=>({ok:false});
  await assert.rejects(load('gw'));
  globalThis.fetch = async()=>({ok:true,json:()=>[['invalid']]});
  await assert.rejects(load('gw'));
  console.log({largest,total,played,districts:districts.size});
} finally {
  globalThis.fetch = original;
}
