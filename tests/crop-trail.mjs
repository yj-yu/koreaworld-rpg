import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { collect, eligible, session, start } from '../public/journey/crops/progress.js';
import { countAt, ranked, validate } from '../public/journey/crops/trail.js';

execFileSync(process.execPath,['scripts/regional-services/crop-trail.mjs','--check']);
const raw = readFileSync('public/data/country/crop-trail.json');
const data = JSON.parse(raw);
const { labels, english, rows } = data;
const totals = validate(data);
assert.equal(rows.length,135);
assert.equal(rows.filter(row => row[0].endsWith('군')).length,79);
assert.equal(totals.length,128);
assert.equal(totals.reduce((n,x) => n+x,0),911);
assert(gzipSync(raw).length < 12000);
assert.equal(english[labels.indexOf('배')],'Pears');
assert.equal(english[labels.indexOf('밤')],'Chestnuts');
assert.equal(new Set(english).size,labels.length);
const source = JSON.parse(readFileSync('data/places/crop-register.json'));
assert.equal(source.records.length,984);
for (const [region,crop,count] of source.records) {
  const row = rows.find(r => r[0] === region);
  if (row) assert.equal(countAt(row,labels.indexOf(crop)),count);
}
for (const mutate of [
  item => item.version++,
  item => item.english.pop(),
  item => item.rows.push(rows[0]),
  item => item.rows[0][2] = Infinity,
  item => item.rows[0][3] = 999999,
  item => item.rows[0][4][0] = -1,
  item => item.rows[0][4][1] = 2,
  item => item.rows[0][4].push(0,3),
  item => item.rows[0][4].pop(),
]) {
  const item = structuredClone(data);
  mutate(item);
  assert.throws(() => validate(item));
}
const pos = { x:0,z:0 };
const st = { pos, mode:'walk' };
const identity = { uuid:'first' };
const game = { st, npc:() => ({ life:{ n:identity } }) };
const record = session(game);
const sizes = new Set();
for (const [id,total] of totals.entries()) {
  const goal = Math.min(3,total);
  sizes.add(goal);
  start(record, labels[id]);
  assert.equal(record.visits.length,0);
  for (let i=0; i<goal; i++) {
    const list = ranked(rows,id,pos,record.visits);
    assert.equal(list.length,total);
    const preferred = list[total-i-1].row;
    assert.equal(ranked(rows,id,pos,record.visits,preferred[0])[0].row,preferred);
    for (let j=1; j<total-i; j++) assert(list[j-1].d <= list[j].d);
    assert(list.slice(total-i).every(result => result.seen));
    const { row, seen } = list[0];
    assert(!seen);
    const enter = () => collect(st,record,row,labels,id,total);
    pos.x = row[2] + 35.01;
    pos.z = row[3];
    assert(!enter());
    pos.x = row[2] + 35;
    assert(eligible(st,row));
    for (const block of [{ mode:'drive' },{ metro:true },{ home:{ active:true } }]) {
      assert(!collect({ ...st,...block },record,row,labels,id,total));
    }
    assert(enter());
    assert(!enter());
    assert.equal(record.visits.length,i+1);
    assert.equal(session(game),record);
  }
  const extra = ranked(rows,id,pos,record.visits).find(item => !item.seen);
  if (extra) {
    pos.x = extra.row[2];
    pos.z = extra.row[3];
    assert(!collect(st,record,extra.row,labels,id,total));
  }
}
assert.deepEqual(sizes,new Set([1,2,3]));
assert.notEqual(session({ ...game, st:{ ...st } }),record);
identity.uuid = 'second';
assert.equal(session(game).crop,null);
assert.equal(session(game).visits.length,0);
console.log('District records and visit guards passed',raw.length,gzipSync(raw).length);
