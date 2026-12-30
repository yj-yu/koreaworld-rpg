import assert from 'node:assert/strict';
import {createPass} from '../public/journey/regional-pass/progress.js';
import {showAccess} from '../public/journey/regional-pass/access/sheet.js';
import {districtRows} from '../public/journey/regional-pass/access/packs.js';

const old = {label:'previous marker'};
const map = {dest:old};
const saved = {};
let writes = 0;
const ctx = {
  map:()=>map, english:()=>false, saved, save:()=>writes++,
  toXZ:(lat,lon)=>[(lon-127)*88237,(37.5-lat)*110950]
};
const pass = createPass(ctx);
const route = {id:'test',name:'Example',en:'Example',stops:[
  ['A','A',36,127],['B','B',36.01,127],['C','C',36.02,127]
]};
assert.ok(pass.start('relay',route));
const initial = structuredClone(saved);
assert.ok(pass.detour(36,127.01,'Library'));
assert.equal(map.dest.label,'Library');
assert.equal(pass.step(map.dest.x,map.dest.z),false);
assert.equal(writes,1);
assert.deepEqual(saved,initial);
assert.ok(pass.detour(36,127.02,'Parking'));
pass.point(true);
assert.equal(map.dest.label,'A');
assert.ok(pass.step(map.dest.x,map.dest.z));
assert.equal(map.dest.label,'B');
assert.ok(pass.detour(36,127.04,'Information'));
pass.stop();
assert.equal(map.dest,old);
assert.ok(!saved.passMail);
assert.equal(pass.detour(NaN,127,'invalid'),false);
assert.equal(map.dest,old);
assert.ok(pass.start('relay',route));
assert.ok(pass.detour(36,127.01,'Library'));
const manual = map.dest = {label:'Manual destination'};
pass.stop();
assert.equal(map.dest,manual,'never clear a user destination');
assert.ok(pass.detour(36,127.02,'Parking'));
assert.equal(map.dest.label,'Parking');
assert.equal(pass.active,null);
assert.equal(createPass({...ctx,map:()=>null}).detour(36,127,'x'),false);

// Returning to the list invalidates its former detail button, even though
// the dialog stays open and the facility request is still current.
{
  const body = [], d = {open:true,close(){this.open=false;}};
  const el = (tag,textContent)=> {
    const node = {tag,textContent,parentNode:body,setAttribute(){}};
    body.push(node);
    return node;
  };
  const reset = ()=>{ for (const b of body.splice(0)) b.parentNode = null; };
  const action = (text,click)=>Object.assign(el('button',text),{click});
  const ui = {body,d,en:true,el,action,note:t=>el('p',t),t:(_,en)=>en};
  const byStop = [[['q42056','library','Library',36,127.01]],[],[]];
  const controller = new AbortController();
  showAccess({route,ui,pass,ctx,index:0,byStop,reset,signal:controller.signal});
  const open = ()=> {
    const button = body.find(b=>b.point);
    button.click({currentTarget:button});
    return body.find(b=>b.textContent==='Mark facility');
  };
  const retired = open(), prior = map.dest;
  body.find(b=>b.textContent==='‹ Facilities').click();
  retired.click();
  assert.equal(map.dest,prior);
  assert.ok(d.open);
  const pending = open();
  controller.abort();
  pending.click();
  assert.equal(map.dest,prior);
  assert.ok(d.open);
  pass.stop({dispose:true});
  assert.equal(pass.detour(36,127.01,'old detour'),false);
  assert.equal(map.dest,prior);
}

const province = {id:'gw',districts:[{id:'q42056'}]};
const row = ['q42056','library','Main Library',37,127];
const data = {version:1,rows:[
  row,['other','library','Out of district',37,127],
  ['q42056','toilet','Missing coordinate',null,127],
  ['q42056','unknown','Not supported',37,127],null
]};
const options = {load: async url=>{
  assert.ok(url.pathname.endsWith('/access/packs/q42056.json'));
  return data;
}};
assert.deepEqual(await districtRows(province,'q42056',options),[row]);
await assert.rejects(districtRows(province,'q42057',options),/Unknown district/);
await assert.rejects(districtRows({...province,id:'constructor'},'q42056',options),/Unknown/);
await assert.rejects(districtRows(province,'q42056',{load:async()=>({version:2})}),/Unrecognized/);
await assert.rejects(districtRows({id:'gw',districts:[{id:'../q42056'}]},'../q42056',options),/Unknown/);
const controller = new AbortController();
const pending = districtRows(province,'q42056',{...options,signal:controller.signal});
controller.abort();
await assert.rejects(pending,{name:'AbortError'});
assert.deepEqual(await districtRows(province,'q42056',options),[row]);

// A valid district needs no second array. Never mutate cached loader
// responses, even when invalid rows are interleaved with usable points.
const frozen = Object.freeze([Object.freeze(row)]);
const loadRows = rows => districtRows(province,'q42056',{load:async()=>({version:1,rows})});
assert.equal(await loadRows(frozen),frozen);
const mixed = Object.freeze([null,row,undefined,row,null]);
assert.deepEqual(await loadRows(mixed),[row,row]);
assert.deepEqual(await loadRows(mixed),[row,row]);
assert.deepEqual(await loadRows([null,1,false]),[]);

console.log('Detour markers, user overrides, district isolation and cancelled loads passed');
