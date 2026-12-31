import test from 'node:test';
import assert from 'node:assert/strict';
import {hubUi} from '../public/airports/hub-ui.js';
import {connectionWindow,createTransferPass,transferPassStatus,cabinSafetyBriefing,transferGuidance} from '../public/airports/transfer-safety.js';

const f={at:100,dest:{code:'PUS'}};
const onward={at:100+60*70,number:'KO207',gate:'B3',dest:{code:'CJU'}};
const pass=createTransferPass({flight:f,onward,now:110});
assert.equal(pass.from,'PUS');
assert.equal(pass.to,'CJU');
assert.equal(pass.minutes,70);
assert.equal(pass.gate,'B3');
assert.equal(transferPassStatus(pass,1000),'valid');
assert.equal(transferPassStatus(pass,pass.expiresAt),'expired');
assert.equal(createTransferPass({flight:f,onward:{...onward,at:100+60*30}}),null);
assert.deepEqual(connectionWindow({arrival:100,departure:3700}),{minutes:60,minimum:45,valid:true});
assert.equal(cabinSafetyBriefing('roll',false).length,3);
assert.match(transferGuidance(pass,false).steps[1],/KO207/);
console.log('airport-transfer-safety: ok');

test('the boarding pass uses game seconds across midnight for onward guidance', t=>{
  const midnight=Date.parse('2027-01-01T00:00:00+09:00')/1000;
  const flight={...f,at:midnight-2700,number:'KO101',gate:1,slot:2,code:'PUS',name:'김해공항',en:'Gimhae'};
  const transfer=createTransferPass({flight,onward:{...onward,at:midnight+60},now:midnight-4800});
  const saved=globalThis.document;
  t.after(()=>{if(saved===undefined)delete globalThis.document;else globalThis.document=saved;});
  const notes=[];
  const element=tag=>({
    append(...items){for(const item of items)if(item.tag==='p')notes.push(item.textContent);},
    tag,setAttribute(){},showModal(){},focus(){},close(){},remove(){},
  });
  globalThis.document={head:element('head'),body:element('body'),documentElement:{},
    createElement:element,createElementNS:(_,tag)=>element(tag),getElementById:()=>null};
  const ui=hubUi();
  const render=(trip,now)=>{
    notes.length=0;
    ui.pass(trip,{},now);
    ui.close();
    return notes.join(' ');
  };
  for(const english of [false,true]){
    document.documentElement.lang=english?'en':'ko';
    const trip=english?{flight:{...flight,transfer:{pass:transfer}}}:{flight,transfer};
    assert.match(render(trip,midnight-1),/KO207.*B3/);
    assert.doesNotMatch(render({flight,transfer:{pass:null}},midnight-1),/undefined|null|KO207|B3/);
    const expired=render(trip,midnight);
    assert.doesNotMatch(expired,/KO207|B3/);
    assert.match(expired,english?/information desk/:/안내 데스크/);
    assert.doesNotMatch(render({flight},midnight),/information desk|안내 데스크/);
    assert.equal(transferGuidance(transfer,english,midnight-601).status,'valid');
    assert.equal(transferGuidance(transfer,english,midnight-600).status,'urgent');
    assert.equal(transferGuidance(transfer,english,midnight).status,'expired');
  }
});

test('international destinations enforce the longer window, including across midnight',()=>{
  const at=86400-3600;
  const first={...f,at};
  const abroad={...onward,dest:{code:'HND',abroad:true}};
  const issue=(seconds,international)=>createTransferPass({
    flight:first,onward:{...abroad,at:at+seconds},international,
  });
  assert.equal(issue(5399),null);
  assert.equal(issue(2700,false),null);
  assert.equal(issue(5400).minimum,90);
  assert.equal(issue(5400).international,true);
  assert.equal(createTransferPass({flight:first,onward:{...onward,at:at+2700}}).minimum,45);
  assert.equal(createTransferPass({flight:first,onward:{...onward,at:at+2700},international:true}),null);
});

test('missing schedules and damaged passes never advertise an onward gate',()=>{
  for(const at of [null,false,'','  ',NaN,Infinity]){
    assert.equal(connectionWindow({arrival:at,departure:7200}).valid,false);
    assert.equal(createTransferPass({flight:{...f,at},onward}),null);
  }
  assert.equal(createTransferPass({flight:f,onward:{...onward,number:''}}),null);
  assert.equal(createTransferPass({flight:f,onward:{...onward,dest:{}}}),null);
  assert.equal(createTransferPass({flight:f,onward,now:pass.expiresAt}),null);
  assert.equal(transferGuidance({pass:null}),null);
  for(const broken of [{expiresAt:NaN},{expiresAt:null},{minutes:44},{minimum:0},{onward:''},{to:null}]){
    const damaged={...pass,...broken};
    assert.equal(transferPassStatus(damaged,110),'invalid');
    for(const en of [false,true])assert.doesNotMatch(transferGuidance(damaged,en,110).steps.join(' '),/KO207|B3|undefined|null/);
  }
  assert.equal(transferPassStatus(pass,NaN),'unknown');
  assert.doesNotMatch(transferGuidance(pass,true,NaN).steps.join(' '),/KO207|B3/);
});
