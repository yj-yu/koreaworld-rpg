import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { bakeMuseums } from '../scripts/journey/museum-bake.mjs';
import { distinctMuseums, matchMuseum } from '../scripts/journey/museum-source.mjs';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { englishSite, provinces, provinceLoader } from '../public/journey/heritage-directory-core.js';
import { findMuseums, museumRows, themes, themeMask, sources } from '../public/journey/museum-directory-core.js';

const root = fileURLToPath(new URL('../',import.meta.url));
const read = path=>readFileSync(new URL('../public/'+path,import.meta.url),'utf8');
const dict = JSON.parse(read('i18n/en.json'));
assert.equal(dict['박물관과 미술관'],'Museums and galleries');
assert.match(read('quests/quests.js'),/guide\('박물관과 미술관',[\s\S]{0,140}openMuseumDirectory/);
const win = {__i18nStrict:false,__i18nDict:Promise.resolve({ok:true,json:async()=>dict})};
const context = vm.createContext({
  window:win, URL, fetch:()=>win.__i18nDict,
  document:{documentElement:{lang:'en',nodeType:0},baseURI:'http://localhost/'},
  MutationObserver:class { observe() {} disconnect() {} takeRecords() {return [];} },
});
vm.runInContext(read('i18n/i18n.js'),context);
await win.__i18n.enable();
const english = s=>englishSite(s,win.__i18n);
const pos = {x:0,z:0};
const packs = bakeMuseums(root);
const recovered = [
  ['경남','고성군','고성공룡박물관'], ['경남','고성군','고성박물관'],
  ['경북','예천군','예천박물관'], ['경기','연천군','전곡선사박물관'],
];
for (const [region,district,name] of recovered) {
  const pack = packs.find(p=>p.name===region);
  assert.equal(pack.rows.filter(([d,n])=>d===district && n===name).length,1,name);
}
assert.deepEqual(sources.slice(0,provinces.length).map(s=>s[0]),provinces.map(p=>p[0]));
assert.equal(new Set(sources.map(s=>s[0])).size,packs.length);
let total=0, county=0;
const districts = new Set(), counties = new Set();
for (const {name,rows,text,bytes,gzip} of packs) {
  const file = sources.find(s=>s[0]===name)[2];
  assert.equal(readFileSync(file,'utf8').replaceAll('\r\n','\n'),text);
  assert.ok(bytes<=12288 && gzip<=4096);
  const list = museumRows(JSON.parse(text),name,pos,toWorld,english);
  total += rows.length;
  assert.equal(list.length,rows.length);
  let last = -1;
  const reached = new Set();
  for (const row of list) {
    assert.ok(row.distance>=last);
    last = row.distance;
    const district = name+' '+row.area.name;
    districts.add(district);
    if (district.endsWith('군')) { county++; counties.add(district); }
    assert.ok(row.mask);
    assert.doesNotMatch(row.area.en,/[가-힣]/,district);
    assert.doesNotMatch(row.en,/[가-힣]/,row.name);
    assert.ok(findMuseums(list,{query:row.name}).includes(row),row.name);
    assert.ok(findMuseums(list,{query:row.en}).includes(row),row.en);
    assert.ok(findMuseums(list,{query:row.area.name+row.name}).includes(row),row.name);
    const short = row.area.name.slice(0,-1)+row.name.replaceAll(' ','');
    assert.ok(findMuseums(list,{query:short}).includes(row),short);
    const initials = row.name.replaceAll(' ','').replace(/[가-힣]/g,
      ch=>'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((ch.charCodeAt(0)-0xac00)/588)]);
    assert.ok(findMuseums(list,{query:initials}).includes(row),initials);
  }
  for (const [theme] of themes) {
    for (const row of findMuseums(list,{theme})) reached.add(row);
  }
  assert.equal(reached.size,rows.length);
}
assert.ok(total>=600 && county>=190 && counties.size>=65);
const tests = [['옥천군','가산박물관',36.3,127.6],['음성군','어린이 과학관',36.9,127.6]];
const source = {v:1,province:'충북',rows:tests};
// Opening and Korean searches need no romanization. English labels and
// folded searches share the same translation, only for this open list.
const translated = [];
const lazy = museumRows(source,'충북',pos,toWorld,value=>{
  translated.push(value);
  return english(value);
});
assert.equal(findMuseums(lazy,{query:'옥천군ㄱㅅㅂㅁㄱ'})[0].name,'가산박물관');
assert.equal(findMuseums(lazy,{query:'가산박물관'}).length,1);
assert.deepEqual(translated,[]);
const first = lazy[0];
assert.equal(first.en,english(first.name));
assert.ok(first.search);
assert.deepEqual(translated,[first.name]);
assert.ok(findMuseums(lazy,{query:first.en}).includes(first));
const count = translated.length;
assert.ok(findMuseums(lazy,{query:first.en}).includes(first));
assert.equal(translated.length,count);
const rows = museumRows(source,'충북',pos,toWorld,english);
for (const theme of ['science','children']) {
  assert.deepEqual(findMuseums(rows,{theme}).map(r=>r.name),['어린이 과학관']);
}
assert.equal(findMuseums(rows,{theme:'other'})[0].name,'가산박물관');
assert.deepEqual(findMuseums(rows,{query:'음성가산박물관'}),[]);
assert.equal(findMuseums(rows,{query:'옥천ㄱㅅㅂㅁㄱ'})[0].name,'가산박물관');
assert.equal(findMuseums(rows,{query:'옥천군ㄱㅅㅂㅁㄱ'})[0].name,'가산박물관');
assert.deepEqual(findMuseums(rows,{district:'옥천군',query:'과학관'}),[]);
assert.deepEqual(findMuseums(rows,{query:'음성군가산박물관'}),[]);
assert.deepEqual(findMuseums(rows,{theme:'missing'}),[]);
assert.equal(themeMask('문학기념관') & themeMask('기념관'),themeMask('기념관'));
for (const bad of [null,{...source,v:3},{...source,province:'충남'},
  {...source,rows:[tests[0],tests[0]]},{...source,rows:[['옥천군','<img>',36,127]]},
  {...source,rows:[['옥천군','미술관',0,127]]}]) {
  assert.throws(()=>museumRows(bad,'충북',pos,toWorld,english));
}
const point={region:'gw',district:'고성군',name:'고성박물관',x:5,z:6};
const other={...point,region:'gn',x:100,z:200};
assert.deepEqual(distinctMuseums([point,other,point]),[point,other]);
assert.deepEqual(distinctMuseums([point,{...point,name:'다른 이름'}]),[]);
const [x,z]=toWorld(38,128);
const index = new Map([[JSON.stringify([point.name,Math.round(x),Math.round(z)]),'강원 고성군']]);
const lookup=region=>()=>({region,name:'고성군'});
assert.ok(matchMuseum([point.name,38,128],index,lookup('gw'),()=>true));
assert.equal(matchMuseum([point.name,38,128],index,lookup('gn'),()=>true),undefined);
assert.equal(matchMuseum([point.name,38,128],index,lookup('gw'),()=>false),undefined);
const controller = new AbortController();
const calls=[], displayed=[];
const load = provinceLoader(controller.signal,async (url,{signal})=>{
  calls.push({url,signal});
  return {ok:true,json:async()=>url.pathname};
},sources);
await Promise.all(['전남','강원'].map(p=>load(p,v=>displayed.push(v),()=>assert.fail())));
assert.equal(calls[0].signal.aborted,true);
assert.equal(displayed.length,1);
assert.ok(displayed[0].endsWith('/museum-local/gw.json'));
controller.abort();
await load('경기',()=>assert.fail(),()=>assert.fail());
assert.equal(calls.length,2);
console.log('Museum directory',total,'places in',districts.size,'municipalities,',county,'in',counties.size,'counties');
