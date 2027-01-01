import { test } from 'node:test';
import assert from 'node:assert/strict';
import { campaign, chapters, extras, canSend } from '../../public/journey/moving-day/campaign.js';
import { delivery } from '../../public/journey/moving-day/post/ledger.js';
import { badges, snapshot, report, resume } from '../../public/journey/moving-day/co-op/progress.js';

function setup() {
  const memory = new Map();
  const get = key=>memory.get(key);
  const put = (key,value)=>memory.set(key,value);
  const book = campaign(get,put);
  const mail = delivery(get,put,i=>canSend(book.progress(i)));
  const rows = ()=>snapshot(book,mail);
  function play(level,key,score=80) {
    const stage = book.stage(level,key);
    assert.ok(stage,key);
    assert.ok(stage.finish({score,moves:12}));
  }
  function move(level) {
    for (const key of chapters) play(level,key);
  }
  return {
    book,mail,rows,play,move,
    reload:()=>campaign(get,put),
    badge:id=>badges(rows()).find(item=>item.id===id)
  };
}

test('New player recommendations link to playable challenges and never skip stages',()=>{
  const {rows,play,book} = setup();
  for (const key of chapters) {
    const current = rows()[0];
    assert.equal(current.next,key);
    for (const entry of badges(rows())) {
      assert.ok(entry.title[1]);
      assert.ok(entry.goal[1]);
      assert.ok(entry.note[1]);
      assert.equal(entry.earned,entry.id==='first' && current.stats.played>=2);
      assert.ok(entry.pending.every(d=>book.stage(d.row.level,d.action)));
    }
    play(0,key);
  }
});

test('Each goal is reachable using only its suggested action',()=>{
  for (const {id} of badges(setup().rows())) {
    const {mail,play,book,badge} = setup();
    let count = 0;
    let goal = badge(id);
    while (!goal.earned && count++<160) {
      const {action,row} = goal.pending[0];
      if (action==='visit') {
        assert.ok(book.visit(row.level,row.house.district));
      } else if (action==='post') {
        const p = mail.describe(row.house.id);
        assert.ok(mail.act(p.carried?'give':'take',p.id,p.location.district));
      } else {
        play(row.level,action,100);
      }
      goal = badge(id);
    }
    assert.ok(goal.earned,id);
    assert.equal(goal.count,goal.total);
  }
});

test('Jobs from different districts cannot satisfy a paired objective together',()=>{
  const {move,play,badge} = setup();
  for (let i=0;i<4;i++) move(i);
  play(0,'mural');
  play(1,'lights');
  assert.equal(badge('art').count,0);
  play(1,'mural');
  assert.equal(badge('art').count,1);
  assert.equal(badge('art').pending[0].action,'lights');
  play(0,'lights');
  assert.equal(badge('art').earned,true);
  play(0,'market');
  play(1,'recycle');
  assert.equal(badge('reuse').count,0);
});

test('Improved routes are counted only once and never lost to a worse attempt',()=>{
  const {move,play,badge,rows} = setup();
  for (let i=0;i<5;i++) move(i);
  assert.equal(badge('route').count,0);
  for (let i=0;i<2;i++) play(0,'route',100);
  assert.equal(badge('route').count,1);
  play(0,'route',10);
  assert.equal(badge('route').count,1);
  for (let i=1;i<5;i++) play(i,'route',100);
  assert.equal(badge('route').count,4);
  assert.equal(report(rows(),'route').perfect,5);
});

test('Report excludes unplayed levels from its mean and shows locked, new and replayable games',()=>{
  const {move,play,rows} = setup();
  assert.equal(report(rows(),'meal').average,null);
  move(2);
  play(0,'lift',40);
  assert.equal(report(rows(),'lift').average,60);
  const cargo = report(rows(),'truck');
  assert.equal(cargo.scores[0].unlocked,true);
  assert.equal(cargo.scores[1].unlocked,false);
  assert.equal(cargo.scores[2].unlocked,true);
  assert.equal(cargo.scores[2].result.score,80);
  for (const key of extras) {
    assert.equal(report(rows(),key).scores[2].unlocked,true);
    assert.equal(report(rows(),key).scores[0].unlocked,true);
  }
});

test('Interrupted attempts may be resumed independently across families',()=>{
  const {move,rows,book,play} = setup();
  move(0);
  book.stage(0,'home').save({log:[1]});
  book.stage(1,'lift').save({version:1});
  book.stage(2,'lift').save({version:1});
  assert.deepEqual(resume(rows()),[
    {level:0,key:'home',replay:true},
    {level:1,key:'lift',replay:false},
    {level:2,key:'lift',replay:false}
  ]);
  play(1,'lift');
  assert.equal(resume(rows()).length,2);
  assert.equal(report(rows(),'lift').scores[1].resume,false);
});

test('Completed postage books persist independently of in-progress saved games',()=>{
  const {book,rows,move,play,reload} = setup();
  move(3);
  const sample = {v:1,level:3,mode:1,books:[{path:'DD',cursor:2,best:'DD'}]};
  const stage = book.stage(3,'stamps');
  stage.save(sample);
  assert.equal(resume(rows()).length,1);
  play(3,'stamps');
  assert.equal(resume(rows()).length,0);
  assert.deepEqual(reload().stage(3,'stamps').data,sample);
  assert.equal(reload().progress(3).results.stamps.score,80);
});

test('Any workshop can unlock mail on a fresh book without a move',()=>{
  for (const key of extras) {
    const {book,play,reload} = setup();
    assert.equal(canSend(book.progress(0)),false);
    play(0,key);
    const restored = reload();
    assert.equal(canSend(restored.progress(0)),true);
    assert.deepEqual(Object.keys(restored.progress(0).results),[key]);
    assert.equal(canSend(restored.progress(1)),false);
    assert.equal(restored.stage(0,'truck'),null);
  }
});

function sharedJournals() {
  const storage = new Map();
  const read = key=>storage.get(key);
  const write = (key,value)=>storage.set(key,value);
  function tab(put=write) {
    const book = campaign(read,put);
    const mail = delivery(read,put,i=>canSend(book.progress(i)),book.isCurrent);
    return {book,mail};
  }
  return {storage,tab,write};
}

test('A local-only garden result cannot leave permanent mail after two tabs diverge',()=>{
  const {tab} = sharedJournals();
  const first = tab();
  const second = tab();
  const result = {score:85,moves:8};
  first.book.stage(1,'crane').finish(result);
  second.book.stage(0,'garden').finish(result);
  assert.equal(second.book.problem,'changed');
  assert.ok(second.mail.act('take','flour','11440'));
  assert.deepEqual(second.mail.bag,['flour']);
  const restored = tab();
  assert.deepEqual(restored.mail.bag,[]);
  assert.equal(restored.mail.describe('flour').available,false);
  assert.deepEqual(restored.book.progress(1).results.crane,result);
});

test('The bag rechecks campaign ownership even without another workshop action',()=>{
  const {tab} = sharedJournals();
  const first = tab();
  first.book.stage(0,'garden').finish({score:77,moves:7});
  tab().book.stage(1,'crane').finish({score:80,moves:8});
  first.mail.act('take','flour','11440');
  assert.equal(first.book.problem,'changed');
  assert.deepEqual(tab().mail.bag,[]);
});

test('Campaign quota failure keeps the whole mail session temporary',()=>{
  const {tab,write} = sharedJournals();
  const {book,mail} = tab((key,value)=>{
    if (key==='koop.moving-day.v1') throw Error('quota');
    write(key,value);
  });
  book.stage(0,'garden').finish({score:88,moves:4});
  assert.equal(book.problem,'unavailable');
  assert.ok(mail.act('take','flour','11440'));
  assert.ok(mail.act('give','flour',mail.describe('flour').target.district));
  assert.equal(mail.count,1);
  assert.equal(tab().mail.count,0);
  assert.deepEqual(tab().mail.bag,[]);
});
