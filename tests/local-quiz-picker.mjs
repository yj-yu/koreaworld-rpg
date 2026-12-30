import assert from 'node:assert/strict';
import { chooseDistrict } from '../public/journey/local-quiz/selection.js';
import { makeRound } from '../public/journey/local-quiz/core.js';

const provinces = [
  {id:'gw',ko:'강원',en:'Gangwon'},
  {id:'gn',ko:'경남',en:'Gyeongnam'},
];
const current = '강원 강릉시';
const gangwon = [current,'강원 고성군','강원 춘천시'].flatMap((city,i)=>
  ['heritage','market','library'].map((kind,j)=>
    [city,kind,'명소 '+i+j,'Place '+i+j,'설명','Fact','khs','source-'+i+j]));
const south = gangwon.slice(0,3).map(r=>['경남 고성군',...r.slice(1)]);

function picker(en,city) {
  let revision = 0, open = true;
  const body = {nodes:[]};
  const requests = [], rounds = [];
  const reset = ()=>{body.nodes=[];return ++revision;};
  const valid = token=>open && token===revision;
  const el = (tag,textContent,css,parent=body)=>{
    const n = {tag,textContent,style:{cssText:css},nodes:[],setAttribute(k,v){this[k]=v;}};
    parent.nodes.push(n);
    return n;
  };
  const button = (title,fn,parent,primary)=>{
    const b = el('button',title,'',parent);
    Object.assign(b,{onclick:fn,primary});
    return b;
  };
  const note = value=>el('p',value,'');
  const load = id=>new Promise((resolve,reject)=>requests.push({id,resolve,reject}));
  const start = (rows,id,province)=>rounds.push({rows,id,province});
  const back = ()=>{reset();note('home');};
  chooseDistrict({en,body,el,button,note,reset,valid,load,start,provinces,current:city,back});
  const tree = n=>[n,...n.nodes.flatMap(tree)];
  const buttons = ()=>tree(body).filter(n=>n.tag==='button');
  const text = ()=>tree(body).map(n=>n.textContent).join(' ');
  const find = title=>{
    const b = buttons().find(n=>n.textContent===title);
    assert.ok(b && !b.disabled,title+' missing in '+text());
    return b;
  };
  return {requests,rounds,buttons,text,find,click:title=>find(title).onclick(),close(){open=false;}};
}

// Only the current province should load. Keep the full catalogue for
// cross-town aliases, even when a player only wants the three local cards.
const here = picker(false,current);
assert.equal(here.requests.length,0);
const quick = here.find('현재 위치 강릉시 3문제');
const attempt = quick.onclick();
quick.onclick();
assert.deepEqual(here.requests.map(r=>r.id),['gw']);
here.requests[0].reject(Error('offline'));
await attempt;
const retry = here.find('다시 시도');
const again = retry.onclick();
retry.onclick();
assert.equal(here.requests.length,2);
here.requests[1].resolve(gangwon);
await again;
assert.deepEqual(here.rounds,[{rows:gangwon,id:current,province:provinces[0]}]);
assert.equal(makeRound(here.rounds[0].rows,{cityId:current,limit:3,random:()=>0.2}).length,3);

const list = picker(true,null);
assert.equal(list.buttons().length,3);
const first = list.click('Gangwon');
list.requests[0].resolve(gangwon);
await first;
assert.doesNotMatch(list.text(),/[가-힣]/);
assert.equal(list.buttons().filter(n=>n.textContent==='Gangneung').length,1);
assert.ok(list.find('Goseong, Gangwon'));
const all = list.find('Gangwon (5 questions)');
all.onclick();
all.onclick();
assert.deepEqual(list.rounds,[{rows:gangwon,id:null,province:provinces[0]}]);
assert.equal(makeRound(gangwon,{en:true,random:()=>0.4}).length,5);

// Navigate away before the first province resolves, then open the
// other Goseong. A delayed response must not start the original town.
const race = picker(true,'강원 고성군');
const early = race.click('Practise in Goseong, Gangwon (3 questions)');
race.click('‹ Regions');
const later = race.click('Gyeongnam');
race.requests[1].resolve(south);
await later;
race.requests[0].resolve(gangwon);
await early;
assert.equal(race.rounds.length,0);
race.click('Goseong, Gyeongnam');
assert.deepEqual(race.rounds,[{rows:south,id:'경남 고성군',province:provinces[1]}]);

const missing = picker(false,'강원 정선군');
const pending = missing.click('현재 위치 정선군 3문제');
missing.requests[0].resolve(gangwon);
await pending;
assert.equal(missing.rounds.length,0);
assert.match(missing.text(),/다른 지역/);
missing.click('‹ 권역 선택');
missing.click('‹ 돌아가기');
assert.match(missing.text(),/home/);

const closed = picker(true,'서울');
assert.equal(closed.buttons().length,3);
const late = closed.click('Gangwon');
closed.close();
closed.requests[0].reject(Error('offline'));
await late;
assert.doesNotMatch(closed.text(),/Retry/);
console.log('[PASS] Quiz districts, local and province rounds, retry, double taps and stale responses');
