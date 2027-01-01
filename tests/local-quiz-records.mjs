import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeRound,recordQuestion} from '../public/journey/local-quiz/core.js';
import {provinces} from '../public/journey/local-quiz/load.js';

const read = path => JSON.parse(readFileSync(new URL('../'+path+'.json', import.meta.url)));
const key = row => JSON.stringify([row[0], ...row.slice(6)]);
const cities = new Set(), sites = new Set(), topics = new Set();

// Decode the audit records independently of the bilingual game text.
function measures([source, , a, b, c, d, year]) {
  switch (source) {
    case 'khs': return {year,heritage:d};
    case '15012894': return {year:a, days:b === '매일' ? null :
      b.split('+').map(day=>parseInt(day,10)%10).join(' or ')};
    case '15012890': return {area:a, year:c, park:b};
    case '15013109': return {books:a, seats:b};
    case '15013111': return {capacity:d};
    case '15021141': return {parking:c};
    case '15017323': return {adult:c,child:d,family:c === undefined ? null : c + "/" + d};
    default: return {};
  }
}

const terms = {
  사적:'a Historic Site', 문화유산자료:'Cultural Heritage Material', 명승:'a Scenic Site',
  보물:'a Treasure', 시도유형문화유산:'Provincial Tangible Cultural Heritage',
  시도기념물:'a Provincial Monument', 국보:'a National Treasure',
  소공원:'pocket park', 근린공원:'neighborhood park', 역사공원:'historical park',
  문화공원:'cultural park', 수변공원:'waterfront park', 체육공원:'sports park',
};
function value(text) {
  if (text.includes('모두 무료') || text.startsWith('free admission')) return '0/0';
  if (text.startsWith('어른 관람료는') || text.startsWith('fees of')) {
    return text.replaceAll(',','').match(/\d+/g).join('/');
  }
  return terms[text] ?? text.replaceAll(',','').replace(' 또는 ',' or ');
}
for (const {id} of provinces) for (const pack of ['packs','extra']) {
  const rows = read('public/journey/local-quiz/'+pack+'/'+id);
  const audit = read('data/journey/local-quiz/'+(pack==='packs'?'':'extra/audit/')+id);
  const facts = new Map(audit.map(r=>[JSON.stringify(r.slice(0,2)), measures(r)]));
  const places = rows.map(row=>({row,key:key(row),source:row[6],town:row[0],name:row[2],fact:row[4]}));
  for (const p of places) for (const seed of [0,0.4,0.7,0.99]) {
    const ko = recordQuestion(p,places,false,()=>seed);
    const en = recordQuestion({...p,name:p.row[3],fact:p.row[5]},places,true,()=>seed);
    assert.equal(!!ko,!!en,p.key);
    if (!ko) continue;
    sites.add(p.key);
    assert.equal(value(ko.correct),value(en.correct));
    assert.deepEqual(ko.wrong.map(value),en.wrong.map(value));
    assert.equal(ko.question.split('\n')[1].replace('[?]',ko.correct),p.fact);
    assert.equal(en.question.split('\n')[1].replace('[?]',en.correct),p.row[5]);
    const fields = facts.get(JSON.stringify(p.row.slice(6)));
    const topic = Object.keys(fields).find(k=>value(String(fields[k]))===value(ko.correct));
    assert.ok(topic,p.key+' '+ko.correct);
    topics.add(topic);
    assert.equal(new Set([ko.correct,...ko.wrong].map(value)).size,3);
    for (const option of ko.wrong) {
      assert.ok([...facts.values()].some(m=>value(String(m[topic]))===value(option) ||
        (topic==='adult' && String(m.child)===value(option))),p.key+' '+option);
    }
  }
  for (const cityId of [null,...new Set(rows.map(r=>r[0]))]) for (const en of [false,true]) {
    const limit = cityId ? 3 : 5;
    const cards = makeRound(rows,{cityId,en,limit,random:()=>0.37});
    assert.equal(cards.length,limit);
    assert.equal(new Set(cards.map(c=>c.key)).size,limit);
    const notes = cards.filter(c=>c.question.includes('[?]'));
    assert.equal(notes.length,cityId || (id==='jj' && pack==='extra') ? 1 : 2);
    assert.equal(new Set(notes.map(c=>c.source)).size,notes.length);
    for (const card of notes) {
      if (cityId) cities.add(cityId);
      assert.equal(card.question.split('\n')[1].replace('[?]',card.options[card.answer]),card.fact);
      const row = rows.find(r=>key(r)===card.key);
      assert.equal(card.fact,row[en?5:4]);
      if (en) assert.doesNotMatch(card.question+card.options.join(''),/[가-힣]/);
    }
  }
}
assert.equal(cities.size,153);
assert.ok(sites.size>=772);
assert.equal(topics.size,11);
console.log({towns:cities.size,sites:sites.size,topics:[...topics]});

// Refuse to guess if a translator or a register changes only one value.
const sample = read('public/journey/local-quiz/packs/jj').filter(r=>r[1]==='market'||r[1]==='heritage');
const candidates = sample.map(row=>({row,source:row[6],fact:row[4],key:key(row),name:row[2],town:row[0]}));
const target = candidates.find(p=>p.row[1]==='heritage');
assert.ok(recordQuestion(target,candidates,false,()=>0));
assert.equal(recordQuestion(target,[target,target],false,()=>0),undefined);
const mismatch = {...target,row:target.row.slice()};
mismatch.row[5] = mismatch.row[5].replace(/\d{4}/,'1900');
assert.equal(recordQuestion(mismatch,candidates,false,()=>0),undefined);
assert.equal(recordQuestion(mismatch,candidates,true,()=>0),undefined);

// Equal fees reveal the adult answer in the child clause. Ask for the
// pair instead, and drop the pair if only the child translation changes.
const museums = read('public/journey/local-quiz/extra/gg').filter(row=>row[1]==='museum')
  .map(row=>({row,source:row[6],fact:row[4],key:key(row),name:row[2],town:row[0]}));
const same = museums.find(p=>p.name==='고양어린이박물관');
const inconsistent = {...same,row:same.row.slice()};
inconsistent.row[5] = same.row[5].replace('5,000 won for children','500 won for children');
for (const en of [false,true]) {
  const localized = p=>({...p,name:p.row[en?3:2],fact:p.row[en?5:4]});
  const pair = recordQuestion(localized(same),museums,en,()=>0);
  assert.equal(value(pair.correct),'5000/5000');
  assert.doesNotMatch(pair.question,/5,000/);
  assert.equal(recordQuestion(localized(inconsistent),museums,en,()=>0),undefined);
}
