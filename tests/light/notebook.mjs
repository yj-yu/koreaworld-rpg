import test from 'node:test';
import assert from 'node:assert/strict';
import {
  stops,indexOf,shelf,prefix,nextStop,courseCode,parseCourse,capacity,rooms
} from '../../public/journey/light/notebook.js';

function memory() {
  const data=new Map();
  return {
    data,
    getItem:key=>data.get(key)??null,
    setItem:(key,value)=>data.set(key,value),
    removeItem:key=>data.delete(key)
  };
}

test('each hall and scene has a separate ticket and browser draft',()=>{
  const storage=memory();
  const book=shelf(storage);
  assert.equal(stops.length,rooms.length*24);
  stops.forEach((s,i)=>{
    assert.equal(indexOf(s),i);
    assert.equal(book.save(s,{id:i}),true);
  });
  const next=shelf(storage);
  stops.forEach((s,i)=>{
    assert.deepEqual(next.status(s),{draft:{id:i},best:null});
    assert.deepEqual(parseCourse(courseCode([s])),[s]);
  });
  assert.equal(indexOf(next.resume()),stops.length-1);
});

test('read-only visits leave game saves untouched',()=>{
  const storage=memory();
  storage.setItem('player','old game');
  const book=shelf(storage);
  assert.ok(book.summary().every(s=>s.best===null&&!s.started));
  assert.equal(book.resume(),null);
  assert.equal(book.maker('shadow').restore,null);
  assert.deepEqual(book.course(),[]);
  assert.deepEqual([...storage.data],[['player','old game']]);
});

test('an incomplete replay keeps the previous best until the photo is submitted',()=>{
  const storage=memory();
  const first=stops[2];
  const tab=shelf(storage);
  tab.save(first,{dial:3});
  assert.deepEqual(tab.finish(first,6),{previous:null,best:6,moves:6});
  assert.equal(tab.resume(),null);
  tab.save(first,{dial:1});
  assert.equal(tab.status(first).best,6);
  const fresh=shelf(storage);
  assert.deepEqual(fresh.status(first).draft,{dial:1});
  assert.equal(fresh.finish(first,12).best,6);
  assert.equal(tab.finish(first,4).best,4);
  assert.equal(fresh.finish(first,0).best,0);
  assert.equal(tab.finish(first,1).best,0);
  assert.equal(fresh.status(first).draft,null);
});

test('another window can finish an unrelated stop without clearing the latest bookmark',()=>{
  const storage=memory();
  const a=shelf(storage),b=shelf(storage);
  a.save(stops[11],{turn:4});
  b.save(stops[43],{turn:5});
  a.finish(stops[11],4);
  assert.equal(indexOf(a.resume()),43);
  a.save(stops[7],{turn:7});
  a.save(stops[7],null);
  assert.equal(indexOf(b.resume()),43);
  b.finish(stops[43],5);
  assert.equal(a.resume(),null);
});

test('invalid coordinates and score payloads cannot create a slot',()=>{
  const store=memory(),book=shelf(store);
  for(const s of [null,{}, {...stops[0],room:'__proto__'}, {...stops[1],mode:-1},
    {...stops[2],level:8},{...stops[2],level:2.5},{...stops[0],mode:'0'}]) {
    assert.equal(indexOf(s),-1);
    assert.throws(()=>book.status(s),RangeError);
  }
  for(const value of [undefined,NaN,'3',-3,0.25,Infinity,1e9]) {
    assert.equal(book.finish(stops[1],value),null);
  }
  assert.equal(store.data.size,0);
});

test('damaged local values and unrecognised versions are not read as wins',()=>{
  const store=memory(),book=shelf(store);
  const place=stops[0];
  const key=prefix+place.room+'/0/0';
  for(const raw of ['null','{','[]','1','x'.repeat(21000),
    '{"version":5,"best":9}', '{"version":1,"best":"1","draft":true}']) {
    store.setItem(key,raw);
    assert.deepEqual(book.status(place),{best:null,draft:null});
    assert.equal(store.getItem(key),raw);
  }
  store.setItem(prefix+'last','01E2');
  assert.equal(book.resume(),null);
});

test('a failed or huge save does not destroy the last good checkpoint',()=>{
  const book=shelf(memory());
  const p=stops[9];
  const value={data:[2,3,4]};
  assert.ok(book.save(p,value));
  value.data.reverse();
  const cyclic={};
  cyclic.self=cyclic;
  for(const draft of [cyclic,{value:'?'.repeat(16384)},[],true,1,'x',undefined]) {
    assert.equal(book.save(p,draft),false);
    assert.deepEqual(book.status(p).draft,{data:[2,3,4]});
  }
  book.status(p).draft.data[1]=12;
  assert.equal(book.status(p).draft.data[1],3);
});

test('quota exhaustion retains in-visit progress and emits one warning',()=>{
  const storage=memory();
  let warnings=0;
  const book=shelf(storage,()=>warnings++);
  const setter=storage.setItem;
  storage.setItem=()=>{throw Error('quota')};
  book.save(stops[3],{turn:2});
  book.setCourse([stops[3]]);
  assert.equal(book.temporary,true);
  assert.equal(indexOf(book.resume()),3);
  assert.equal(warnings,1);
  assert.deepEqual(book.course(),[stops[3]]);
  storage.setItem=setter;
  book.finish(stops[3],5);
  assert.equal(shelf(storage).status(stops[3]).best,5);
});

test('each maker can be reopened without touching a hall result',()=>{
  const store=memory();
  const book=shelf(store);
  for(const room of rooms) book.maker(room).save({id:room});
  assert.equal(book.resume(),null);
  assert.ok(book.summary().every(s=>s.best===null && !s.started));
  for(const room of rooms) {
    assert.deepEqual(shelf(store).maker(room).restore,{id:room});
    assert.equal(book.maker(room).save('bad'),false);
    book.maker(room).save(null);
    assert.equal(book.maker(room).restore,null);
  }
  assert.throws(()=>book.maker('last'),RangeError);
});

test('a ticket encodes only the route and checks typing errors',()=>{
  const list=stops.filter((_,i)=>i%17===0).slice(0,capacity);
  const code=courseCode(list);
  assert.deepEqual(parseCourse(' '+code.toLowerCase()+' '),list);
  assert.deepEqual(parseCourse(code.slice(0,-1)+(code.endsWith('K')?'P':'K')),[]);
  for(const invalid of [null,[],{},'L1','L1-00-00','L1-ZZ-AA','L1-00-A','0'.repeat(1000)]) {
    assert.deepEqual(parseCourse(invalid),[]);
  }
  assert.throws(()=>courseCode([]));
  assert.throws(()=>courseCode([list[0],list[0]]));
  assert.throws(()=>courseCode(stops.slice(0,capacity+1)));
  const book=shelf(memory());
  book.setCourse(list);
  book.finish(list[0],10);
  assert.equal(courseCode(book.course()),code);
  book.setCourse([]);
  assert.deepEqual(book.course(),[]);
  assert.equal(book.status(list[0]).best,10);
});

test('the next ticket stop skips completed locations and wraps around once',()=>{
  const book=shelf(memory());
  const [a,b,c,d]=stops;
  const route=[c,b,a];
  assert.equal(nextStop(route,d,book.summary()),null);
  assert.equal(nextStop(route,b,book.summary()),a);
  book.finish(a,2);
  assert.equal(nextStop(route,b,book.summary()),c);
  book.finish(c,1);
  assert.equal(nextStop(route,b,book.summary()),null);
  assert.equal(nextStop([d],d,book.summary()),null);
});
