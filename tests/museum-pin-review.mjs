import assert from 'node:assert/strict';
import test from 'node:test';
import {reviewedMuseums} from '../scripts/journey/museum-pin-review.mjs';

const name='고성박물관', alt='고성 박물관', q='Q142840781';
const row=[name,1,1];
const item=[q,alt,36,1,'Q33506'];
const key=JSON.stringify([alt,36,1]);
const city='경남 고성군';
const area={region:'gn',name:'고성군'};
const base={
  source:[row],
  wikidata:{endpoint:'https://query.wikidata.org/sparql',license:'CC0',items:[item]},
  index:new Map([[key,city]]),
  lookup:()=>area,
  project:(lat,lon)=>[lon,lat],
  dry:()=>true,
  cityOf:a=>a.region==='gn'?city:'강원 고성군',
};
const check=options=>reviewedMuseums({...base,...options});
const noMatch=options=>assert.deepEqual(check(options),[]);
test('the reviewed pin and source row remain distinct at 35 metres',()=>{
  const [record]=check({});
  assert.equal(record.distance,35);
  assert.deepEqual(record.record,row);
  assert.equal(record.qid,q);
  noMatch({source:[[name,1,0.999]]});
  noMatch({source:[[name,1,36]]});
});
test('Goseong County in Gangwon does not match Goseong County in Gyeongnam',()=>{
  noMatch({lookup:({lon})=>lon===1?{region:'gw',name:area.name}:area});
  noMatch({index:new Map([[key,'강원 고성군']])});
  noMatch({lookup:()=>null});
});
test('keep water and collisions out of the fallback',()=>{
  noMatch({dry:x=>x!==36});
  noMatch({dry:x=>x!==1});
  noMatch({source:[row,['다른 이름',1,1]]});
  noMatch({source:[row,[alt,1,3]]});
  noMatch({index:new Map([[key,city],[JSON.stringify(['다른 이름',36,1]),city]])});
  noMatch({index:new Map([[key,city],[JSON.stringify([name,39,1]),city]])});
  noMatch({index:new Map([[key,city],[JSON.stringify(['다른 이름',1,1]),city]])});
});
test('Wikidata must match the pinned review, type and the licence',()=>{
  const change=items=>noMatch({wikidata:{...base.wikidata,items}});
  change([item,item]);
  change([['Q1',alt,36,1,'Q33506']]);
  change([[q,alt,36,1,'Q5393308']]);
  change([[q,alt,35,1,'Q33506']]);
  noMatch({source:[['고성박물관 별관',1,1]]});
  assert.throws(()=>check({wikidata:{...base.wikidata,license:null}}));
});
