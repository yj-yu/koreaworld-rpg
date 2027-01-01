import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph, fingerprint } from '../public/god/introductions/city-chain.js';
import { calendar } from '../public/god/introductions/city-calendar.js';
import { fieldSites } from '../public/god/introductions/field-course.js';
import {
  proofs, cheapest, edition, ink, readEdition, sampleProof, solveEdition,
} from '../public/god/introductions/field-press.js';

const data = key => JSON.parse(readFileSync(new URL('../public/data/npc/'+key+'.json',import.meta.url)));
const routines = data('routines');
const graph = cityGraph(data('seoul-citizens').citizens,routines.rel,[],calendar(routines));
const districts = [...new Set(graph.people.map(p => p.district))];
const sites = fieldSites(graph);
const make = (area,legs,scale) => proofs(sites,districts,area,legs,scale);
const read = code => readEdition(sites,districts,code);

test('all 400 press settings have a uniquely solvable example that survives an offline handoff',() => {
  const stamps = new Set();
  for (let area = 0; area < 25; area++) for (let legs = 2; legs <= 5; legs++) {
    for (let scale = 0; scale < 4; scale++) {
      const sheet = make(area,legs,scale);
      assert.equal(sheet.rows.length,[20,60,120,120][legs-2]);
      assert.equal(sheet.columns.length,legs*3-1);
      stamps.add(sheet.stamp);
      const row = sampleProof(sheet);
      const best = cheapest(sheet,row);
      assert.ok(best.cost > 0);
      assert.equal(ink(sheet,best.mask),best.cost);
      const paper = edition(sheet,row.path,best.mask);
      assert.ok(paper.code.length <= 180);
      const restored = read(paper.code);
      assert.deepEqual(restored.row.path,row.path);
      assert.deepEqual(restored.visible,paper.visible);
      const play = solveEdition(restored);
      assert.equal(play.push(0),false);
      for (const n of row.path.slice(1)) assert.ok(play.push(n));
      assert.ok(play.submit());
      assert.ok(play.view().done);
      assert.equal(play.undo(),false);
      assert.equal(play.submit(),false);
      assert.equal(play.inspect(),false);
      assert.equal(play.view().attempts,1);
      for (let rest = best.mask; rest; rest &= rest-1) {
        const less = edition(sheet,row.path,best.mask ^ (rest & -rest));
        assert.ok(less.alternatives.length);
        assert.equal(less.code,null);
        assert.equal(solveEdition(less),null);
      }
    }
  }
  assert.equal(stamps.size,400);
});

// Enumerate every subset without the solver's dominance reduction.
function brute(sheet,row,allowed) {
  let answer = null;
  for (let mask = 0; mask <= sheet.all; mask++) {
    if (mask & ~allowed) continue;
    const costs = [2,3,...Array(sheet.legs-1).fill([2,3,1]).flat()];
    const cost = costs.reduce((sum,v,i) => sum + ((mask >> i)&1)*v,0);
    if (answer && cost >= answer.cost) continue;
    const others = sheet.rows.some(r => r !== row &&
      r.cells.every((v,i) => !(mask & (1<<i)) || row.cells[i] === v));
    if (!others) answer = { mask,cost };
  }
  return answer;
}

test('minimum ink agrees with independent enumeration including forbidden columns and impossible routes',() => {
  for (const legs of [2,3,4,5]) {
    const sheet = make(legs,legs,3);
    for (const row of [sheet.rows[0],sampleProof(sheet),sheet.rows.at(-1)]) {
      for (const allowed of [sheet.all,sheet.all & 0xaaa,0]) {
        assert.deepEqual(cheapest(sheet,row,allowed),brute(sheet,row,allowed));
      }
    }
  }
});

test('a packet with a recomputed checksum still needs canonical fields and one local solution',() => {
  const sheet = make(1,3,0);
  const code = edition(sheet,sampleProof(sheet).path,sheet.all).code;
  function replace(index,value) {
    const parts = code.split('-').slice(0,-1);
    parts[index] = value;
    const body = parts.join('-');
    return body+'-'+fingerprint(body).toString(36);
  }
  for (const invalid of [null,[],NaN,'x'.repeat(181),code+'x',replace(0,'INK2'),replace(1,'01'),
    replace(1,25),replace(2,6),replace(3,4),replace(4,0),replace(5,'_._._._._._._._'),
    replace(5,'z.z.z.z.z.z.z.z'),replace(5,'1.2.3')]) assert.equal(read(invalid),null);
  assert.equal(read('  '+code+'\n').code,code);
  assert.equal(readEdition([],districts,code),null);
  for (const args of [[-1,2,0],[2,1,0],[2,4.5,1],[0,4,4]]) assert.equal(make(...args),null);
  assert.equal(edition(sheet,[0],1),null);
  assert.equal(edition(sheet,sheet.rows[0].path,sheet.all+1),null);
  assert.equal(cheapest(sheet,{},0),null);
});

test('a reader can distinguish a wrong leg from a consistent prefix with no legal continuation',() => {
  const sheet = make(0,3,1);
  const row = sampleProof(sheet);
  const paper = edition(sheet,row.path,cheapest(sheet,row).mask);
  const run = solveEdition(paper);
  assert.equal(run.inspect(),false);
  assert.equal(run.undo(),false);
  for (const n of [1.5,6,-1,'1',null]) assert.equal(run.push(n),false);
  const wrong = sheet.rows.find(r => r.path[1] !== row.path[1]);
  run.push(wrong.path[1]);
  assert.equal(run.push(wrong.path[1]),false);
  assert.equal(run.submit(),false);
  assert.equal(run.view().attempts,0);
  run.inspect();
  assert.equal(run.view().note.type,'dead');
  run.view().draft.length = 0;
  assert.equal(run.view().draft.length,2);
  for (const n of wrong.path.slice(2)) run.push(n);
  assert.equal(run.submit(),false);
  assert.equal(run.view().note.type,'miss');
  run.inspect();
  const note = run.view().note;
  assert.equal(note.type,'conflict');
  assert.notEqual(note.actual,paper.visible[note.column]);
  while (run.undo()) assert.equal(run.view().note,null);
  for (const n of row.path.slice(1)) run.push(n);
  run.inspect();
  assert.equal(run.view().note.type,'possible');
  assert.ok(run.submit());
  assert.equal(run.view().attempts,2);
  assert.equal(run.view().hints,3);
})
