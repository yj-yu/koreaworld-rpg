import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildPlaces} from '../scripts/local-quiz/place-build.mjs';
import {resolvePlace} from '../scripts/local-quiz/place-sources.mjs';
import {completedPlaces} from '../public/journey/local-quiz/places-data.js';
import {makeRound} from '../public/journey/local-quiz/core.js';

const base = new URL('../public/journey/local-quiz/',import.meta.url);
const cities = new Set(), points = new Set();
const packs = buildPlaces();
const original = globalThis.fetch;
const signal = new AbortController().signal;
const key = row=>JSON.stringify(row.slice(0,3));
let regular = 0, extra = 0;
try {
  for (const {id,text,bytes,gzip,rows} of packs) {
    const url = new URL('places/'+id+'.json',base);
    assert.equal(readFileSync(url,'utf8').replaceAll('\r\n','\n'),text,'Rebuild '+id);
    assert(bytes<=32768 && gzip<=10240);
    const wanted = new Set(rows.map(key));
    assert.equal(wanted.size,rows.length);
    for (const [city,,,,,x,z] of rows) {
      cities.add(city);
      assert(!points.has(x+','+z),city);
      points.add(x+','+z);
    }
    globalThis.fetch = async (urlIn,options)=>{
      assert.equal(urlIn.href,url.href);
      assert.equal(options.signal,signal);
      return new Response(text);
    };
    for (const dir of ['packs','extra']) {
      const deck = JSON.parse(readFileSync(new URL(dir+'/'+id+'.json',base)));
      const eligible = new Map();
      for (const [city,kind,ko,en,,,source,ref] of deck) {
        const k = JSON.stringify([city,source,ref]);
        if (!wanted.delete(k)) continue;
        eligible.set(k,{city,ko,en});
        if (dir==='packs') regular++;
        else extra++;
      }
      for (const en of [true,false]) for (const cityId of [null,...new Set(deck.map(row=>row[0]))]) {
        const round = makeRound(deck,{cityId,en,limit:cityId?3:5,random:()=>0.365});
        const result = await completedPlaces(id,round,signal);
        assert.deepEqual(result.map(({city,ko,en})=>({city,ko,en})),
          round.map(card=>eligible.get(card.key)).filter(Boolean),id+' '+dir+' '+cityId);
      }
    }
    assert.equal(wanted.size,0);
  }
  assert.equal(cities.size,153);
  assert.equal([...cities].filter(city=>city.endsWith('군')).length,76);
  assert(regular>=400 && extra>=420);
  const {rows} = packs.find(p=>p.id==='gw');
  const row = rows[0];
  const card = {cityId:row[0],source:row[1],key:key(row)};
  const load = ()=>completedPlaces('gw',[card],signal);
  for (const bad of [
    {v:1,id:'gg',rows:[row]}, {v:2,id:'gw',rows:[row]}, {v:1,id:'gw',rows:[row,row]},
    ...[row.with(0,'전남 해남군'),row.with(3,null),row.with(4,'<b>'),row.with(5,Infinity),
        row.with(6,550000),row.with(1,'test'),null].map(r=>({v:1,id:'gw',rows:[r]})),
  ]) {
    globalThis.fetch = async ()=>Response.json(bad);
    await assert.rejects(load());
  }
  globalThis.fetch = async ()=>new Response(' '.repeat(32769)+JSON.stringify({v:1,id:'gw',rows:[row]}));
  await assert.rejects(load(),/too large/);
  globalThis.fetch = async ()=>Response.json({v:1,id:'gw',rows:[rows[1]]});
  assert.deepEqual(await load(),[]);
  await assert.rejects(completedPlaces('gw',[card,card],signal));
  await assert.rejects(completedPlaces('../gg',[card],signal));
} finally {
  globalThis.fetch = original;
}

// A homonym in a neighbouring city must neither be picked nor hide this one.
const quiz = ['강원 영월군','museum','박물관','Museum','','','15017323','abc'];
const ref = quiz.slice(6);
const point = {x:123,z:234};
const wrong = {x:7,z:8};
const label = 'museum/박물관', cityLabel = quiz[0]+'/'+label;
const db = {
  boundaries:()=>({region:'gw',name:'영월군'}),
  source:new Map([[label,[point,wrong]]]),
  labels:new Map([[cityLabel,[point]],['강원 정선군/'+label,[wrong]]]),
  pins:new Map([['museum/123,234',[label]]]),
};
const match = ()=>resolvePlace(quiz,ref,db,()=>true);
assert.deepEqual(match(),[123,234]);
assert.equal(resolvePlace(quiz,ref,db,()=>false),undefined);
assert.throws(()=>resolvePlace(quiz,[],db,()=>true));
assert.equal(resolvePlace(quiz.with(1,'park'),ref,db,()=>true),undefined);
assert.equal(resolvePlace(quiz.with(2,'폐업 박물관'),ref,db,()=>true),undefined);
for (const group of [db.labels.get(cityLabel),db.pins.get('museum/123,234'),db.source.get(label)]) {
  group.push(group[0]);
  assert.equal(match(),undefined);
  group.pop();
}
db.boundaries = ()=>({region:'gw',name:'정선군'});
assert.equal(match(),undefined);
db.boundaries = ()=>({region:'gg',name:'영월군'});
assert.equal(match(),undefined);
console.log({cities:cities.size,points:points.size,regular,extra});

// KHS stores Jeonnam and Gwangju under one label. Keep the KHS code,
// registered county and independent SGIS polygon checks mandatory.
const stone = ['전남 강진군','heritage','강진 금곡사 삼층석탑','Pagoda','','','khs','1123608290000'];
const audit = ['khs',stone[7],'12','36','0008290000000'];
const monument = 'monument/강진금곡사삼층석탑';
const metadata = {province:'전남광주',county:'강진군',kind_code:'12',province_code:'36',number:audit[4]};
const heritage = {
  boundaries:()=>({region:'jn',name:'강진군'}),
  source:new Map([[monument,[{...point,metadata}]]]),
  labels:new Map([['전남 강진군/'+monument,[point]]]),
  pins:new Map([['monument/123,234',[monument]]]),
};
const matchStone = ()=>resolvePlace(stone,audit,heritage,()=>true);
assert.deepEqual(matchStone(),[123,234]);
metadata.province_code = '29';
assert.equal(matchStone(),undefined);
metadata.province_code = '36';
metadata.county = '해남군';
assert.equal(matchStone(),undefined);
metadata.county = '강진군';
heritage.boundaries = ()=>({region:'jn',name:'해남군'});
assert.equal(matchStone(),undefined);
