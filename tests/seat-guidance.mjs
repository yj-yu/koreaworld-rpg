import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seats, exits } from '../public/airports/cabin.js';
import { cabinPrompt, targetSeat } from '../public/airports/seats.js';
import { seatDirection, seatHint } from '../public/airports/seat-guidance.js';

const en=JSON.parse(readFileSync(new URL('../public/i18n/en.json',import.meta.url)));
const tr=key=>{
  assert.ok(en[key], 'Missing translation for '+key);
  return en[key];
};
const find=label=>seats.find(s=>s.label===label);
const taken=new Set(), plan={busy:seat=>taken.has(seat)};

for(const seat of seats){
  const near=targetSeat(0,seat.z,0,plan);
  assert.equal(seatDirection(seat,0), '기체 뒤쪽');
  assert.equal(seatDirection(seat,near.z,near), '이 줄');
  assert.equal(seatDirection(seat,seat.z+1), '기체 앞쪽');
  assert.equal(seatDirection(seat,undefined),undefined);
  for(const z of [0,near.z,seat.z+1]){
    const hint=seatHint(seat,seatDirection(seat,z),tr);
    assert.ok(hint.includes(seat.label));
    assert.ok(hint.includes(tr(seat.side===1?'기체 왼쪽':'기체 오른쪽')));
    const expected={A:'창가',B:'가운데',C:'통로',D:'통로',E:'가운데',F:'창가'};
    assert.ok(hint.includes(tr(expected[seat.letter])));
  }
}
assert.equal(seatDirection(null,0),undefined);
assert.equal(seatDirection(find('12A'),exits[0]),'기체 뒤쪽');

// Every cabin class has a different number of seats on each side.
// Looking down the aisle should never present only disabled buttons
// when the other side of this row has a free seat.
for(const seat of seats){
  const row=seats.filter(s=>s.row===seat.row);
  for(const s of row)if(s!==seat)taken.add(s);
  for(const yaw of [0,Math.PI]){
    assert.equal(targetSeat(-.15*seat.side,seat.z,yaw,plan),seat);
  }
  const facingFull=targetSeat(0,seat.z,-seat.side*Math.PI/2,plan);
  assert.ok(taken.has(facingFull) && facingFull.side===-seat.side);
  taken.add(seat);
  const full=targetSeat(0,seat.z,0,plan);
  assert.ok(taken.has(full),'a full row cannot borrow a seat from a different row');
  taken.clear();
}

// A minimal HUD fixture counts button replacement and exercises the same
// activation callback used by mobile, without opening the world renderer.
let replacements=0;
function element(tag){
  return {
    tag,style:{},children:[],classList:{contains:()=>false},
    append(child){this.children.push(child);},
    replaceChildren(){replacements++;this.children=[];},
    blur(){},remove(){this.removed=true;}
  };
}
const originalDoc=globalThis.document, originalLang=globalThis.__i18n;
try{
  const body=element('body'), choice=find('8A');
  globalThis.document={body,createElement:element};
  globalThis.__i18n={on:false,tr:key=>key};
  let chosen;
  const prompt=cabinPrompt(seat=>{chosen=seat;},plan,'8A');
  const box=body.children[0], [hint,actions]=box.children;
  prompt.offer(undefined,true,null,0);
  assert.ok(!box.hidden && !hint.hidden && hint.textContent.includes(choice.label));
  assert.equal(actions.children.length,0);
  const z=choice.z, near=targetSeat(0,z,0,plan);
  assert.equal(near,choice,'the printed seat is the default in this row');
  assert.equal(targetSeat(0,z,-Math.PI/2,plan).side,-1,'looking across the aisle overrides the pass');
  assert.notEqual(targetSeat(0,z-1,0,plan),choice,'a pass cannot select a distant row');
  prompt.offer(choice.cls.sit,true,near,z);
  const before=replacements;
  for(let i=0;i<100;i++)prompt.offer(choice.cls.sit,true,near,z+i*.001);
  assert.equal(replacements,before);
  assert.equal(actions.children.length,3);
  actions.children[1].onclick({stopPropagation(){}});
  assert.equal(chosen,find('8B'),'manual choice wins');
  taken.add(choice);
  const alternate=targetSeat(0,z,0,plan);
  assert.notEqual(alternate,choice);
  prompt.offer(choice.cls.sit,true,alternate,z);
  assert.ok(actions.children[0].disabled);
  assert.match(hint.textContent,/사용 중/);
  globalThis.__i18n={on:true,tr};
  prompt.offer(choice.cls.sit,true,alternate,z);
  assert.equal(hint.textContent,'8A / '+en['사용 중 / 빈자리 선택']);
  taken.add(find('8B'));taken.add(find('8C'));
  body.classList.contains=key=>key==='mb-touch';
  const across=targetSeat(0,z,0,plan);
  assert.equal(across,find('8D'));
  prompt.offer(choice.cls.sit,true,across,z);
  assert.equal(actions.children.length,3);
  const aisle=actions.children[0];
  assert.ok(!aisle.disabled && aisle.textContent.startsWith('8D'));
  aisle.onclick({stopPropagation(){}});
  assert.equal(chosen,across);
  const updates=replacements;
  for(let i=0;i<80;i++)prompt.offer(choice.cls.sit,true,targetSeat(0,z,0,plan),z);
  assert.equal(replacements,updates,'the alternate half-row keeps its touch targets');
  taken.clear();
  prompt.offer('일어나기',false,null,z);
  assert.ok(hint.hidden && !box.hidden);
  prompt.offer(undefined,true,null,undefined);
  assert.ok(box.hidden,'pilot mode suppresses guidance');
  prompt.dispose();
  assert.ok(box.removed && !plan.preferred);
  const walkUp=cabinPrompt(()=>{},plan);
  walkUp.offer(undefined,true,null,0);
  assert.ok(body.children.at(-1).hidden,'a walk-up has no assigned seat');
  walkUp.dispose();
  // Walk both ways through every class with one prompt. Crossing the
  // aisle changes button order and must never leave a stale seat action.
  const touch=cabinPrompt(seat=>{chosen=seat;},plan,'24F');
  assert.equal(plan.preferred,find('24F'));
  const buttons=body.children.at(-1).children.at(-1);
  for(const near of [...seats,...seats.slice().reverse()]){
    const expected=seats.filter(s=>s.row===near.row&&s.side===near.side).sort((a,b)=>b.x-a.x);
    touch.offer(near.cls.sit,true,near,near.z);
    assert.deepEqual(buttons.children.map(b=>b.textContent.split(' ')[0]),expected.map(s=>s.label));
    chosen=null;
    buttons.children[expected.indexOf(near)].onclick({stopPropagation(){}});
    assert.equal(chosen,near);
  }
  touch.dispose();
}finally{
  if(originalDoc===undefined)delete globalThis.document;else globalThis.document=originalDoc;
  if(originalLang===undefined)delete globalThis.__i18n;else globalThis.__i18n=originalLang;
}
console.log('[PASS] Kiosk seat wayfinding across all rows, touch choice and occupied seat fallback');
