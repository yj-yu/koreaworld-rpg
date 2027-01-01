import test from 'node:test';
import assert from 'node:assert/strict';
import {script,check,plan,resume,change,rewind,position,smear,times} from '../../public/journey/light/night/finale/capture.js';
import {scenes,progress,sceneAt,programme} from '../../public/journey/light/night/guide.js';
import {shelf,stops} from '../../public/journey/light/notebook.js';
import {labs,paths} from '../../public/journey/light/catalog.js';

function records() {
  const items=new Map();
  return shelf({
    getItem:k=>items.get(k)??null,
    setItem:(k,v)=>items.set(k,v),
    removeItem:k=>items.delete(k)
  });
}

test('the programme covers each instrument hall once and labels every stop in both languages',()=>{
  assert.equal(scenes.length,16);
  assert.deepEqual(programme.flatMap(ch=>ch.rooms).sort(),Object.keys(labs).sort());
  const pairs=scenes.flatMap(s=>[s.title,s.chapter.descriptions[s.level]]);
  for(const lab of Object.values(labs)) {
    assert.equal(lab.titles.length,3);
    assert.equal(lab.descriptions.length,3);
    pairs.push(lab.label,lab.maker,...lab.titles,...lab.descriptions);
  }
  for(const [ko,en] of pairs) {
    assert.match(ko,/[가-힣]/);
    assert.ok(en.length>0);
    assert.doesNotMatch(en,/[가-힣]/);
  }
  for(const path of paths) {
    assert.equal(new Set(path.stops).size,path.stops.length);
    assert.ok(path.stops.length<=12);
    for(const n of path.stops) assert.ok(stops[n]);
  }
  assert.throws(()=>sceneAt(-1));
  assert.throws(()=>sceneAt(scenes.length));
});

test('out of order scene completions lead to one premiere and preserve each best',()=>{
  const book=records();
  const order=[15,9,1,11,12,6,0,4,8,2,14,7,10,3,5,13];
  order.forEach((id,n)=>{
    assert.equal(progress(book).complete,n);
    const slot=book.show(id);
    assert.equal(slot.save({before:n}),true);
    assert.equal(progress(book).start,id);
    assert.equal(slot.finish(9).best,9);
    assert.equal(slot.finish(15).best,9);
    assert.deepEqual(slot.status(),{best:9,draft:null});
    const next=progress(book).next(id);
    assert.ok(next===null?n===15:!order.slice(0,n+1).includes(next));
  });
  const end=progress(book);
  assert.deepEqual(end.awards,[4,4,4,4]);
  assert.equal(end.complete,16);
  assert.equal(end.next(13),null);
  assert.equal(end.start,0);
  assert.ok(book.summary().every(item=>item.best===null));
  assert.equal(book.resume(),null);
});

test('a replay can be resumed independently of a studio and a regular experiment',()=>{
  const book=records();
  book.show(7).finish(3);
  book.show(7).save({step:1});
  book.save(stops[7],{step:2});
  book.maker('camera').save({step:3});
  assert.deepEqual(book.show(7).status(),{draft:{step:1},best:3});
  assert.deepEqual(book.status(stops[7]).draft,{step:2});
  assert.deepEqual(book.maker('camera').restore,{step:3});
  assert.equal(book.show(7).finish(-1),null);
  assert.equal(book.show(7).save([]),false);
  assert.equal(book.show(7).finish(1).best,1);
  assert.throws(()=>book.show('7'));
});

test('three stills can meet all four requirements after each dial is saved and restored',()=>{
  for(let level=0;level<4;level++) {
    const scene=script(level);
    let state=resume(scene);
    assert.ok(check(scene,state.dials).some(s=>!s.ok));
    for(let i=0;i<5;i++) {
      const suggestion=plan(scene,state.dials);
      const key=Object.keys(suggestion).find(k=>suggestion[k]!==state.dials[k]);
      if(!key) break;
      const next=change(scene,state,key,suggestion[key]);
      assert.deepEqual(rewind(next),state);
      state=resume(scene,{...JSON.parse(JSON.stringify(next)),v:1,level});
      assert.deepEqual(state,next);
    }
    const strip=check(scene,state.dials);
    assert.equal(strip.length,3);
    for(const s of strip) {
      assert.equal(s.ev,0);
      assert.equal(s.error,0);
      assert.ok(Math.abs(s.relative)<=scene.zone);
      assert.ok(s.blur<=0.5);
      assert.ok(s.ok);
    }
  }
});

test('the blur calculation includes turning points within the open shutter',()=>{
  for(const level of [1,2,3]) {
    const scene=script(level);
    const planAt=plan(scene,scene.start);
    for(const s of check(scene,planAt)) {
      for(const shutter of [0,2,4]) {
        let lo=Infinity,hi=-Infinity;
        for(let i=0;i<=256;i++) {
          const t=s.time+(i/256-0.5)*times[shutter];
          const x=position(scene,t,planAt.pan,planAt.offset/4).relative;
          lo=Math.min(lo,x);
          hi=Math.max(hi,x);
        }
        assert.ok(Math.abs(smear(scene,s.time,planAt.pan,shutter)-(hi-lo))<1e-8);
      }
    }
  }
});

test('wrong film and illegal settings cannot be restored',()=>{
  const scene=script(2);
  const initial=resume(scene);
  const changed=change(scene,initial,'pan',50);
  const save={...changed,v:1,level:2};
  for(const bad of [{v:2},{level:3},{dials:{gain:12}},{history:[{}]},{moves:-1}]) {
    assert.deepEqual(resume(scene,{...save,...bad}),initial);
  }
  assert.equal(change(scene,initial,'__proto__',0),initial);
  assert.equal(change(scene,initial,'gain',999),initial);
  assert.throws(()=>script(-1));
});
