import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph, fingerprint } from '../public/god/introductions/city-chain.js';
import { calendar } from '../public/god/introductions/city-calendar.js';
import { fieldSites } from '../public/god/introductions/field-course.js';
import {
  contactCase, narrowContact, shortestContact, replayContact, contactCode, readContact,
} from '../public/god/introductions/field-contact.js';
import { radioDesk } from '../public/god/introductions/field-radio.js';

const data = key => JSON.parse(readFileSync(new URL('../public/data/npc/' + key + '.json',import.meta.url)));
const routines = data('routines');
const graph = cityGraph(data('seoul-citizens').citizens,routines.rel,[],calendar(routines));
const districts = [...new Set(graph.people.map(p => p.district))];
const sites = fieldSites(graph);
const build = i => contactCase(sites,districts,i);
const decode = code => readContact(sites,districts,code);

function compatible(film,card,p) {
  const first = film.cells[p[card.a]][card.side];
  const actual = card.b ? Math.sign(film.cells[p[card.b]][card.side]-first) : first;
  return actual === card.result;
}

// Independent breadth-first search over masks of paths. Collapse two
// different calls only when they leave the same possibilities and turn.
function minimum(film) {
  const bits = film.paths.map((_,i) => 1n << BigInt(i));
  const all = bits.reduce((a,b) => a|b);
  const masks = [0,1].map(side => film.cards.filter(c => c.side === side).map(c =>
    film.paths.reduce((mask,p,i) => compatible(film,c,p) ? mask | bits[i] : mask,0n)));
  const queue = [[all,0,0]];
  const seen = [new Set(),new Set()];
  for (const [pool,turn,depth] of queue) {
    if (!(pool & (pool-1n))) return depth;
    for (const side of [turn,1-turn]) {
      let useful = false;
      for (const mask of masks[side]) {
        const next = mask & pool;
        assert.notEqual(next,0n);
        if (next === pool) continue;
        useful = true;
        if (seen[side].has(next)) continue;
        seen[side].add(next);
        queue.push([next,1-side,depth+1]);
      }
      if (useful) break;
    }
  }
  assert.fail('No solution');
}

test('225 contact sheets need both readers and shortest calls agree with independent search', () => {
  const answers = new Set();
  for (let i = 0; i < 225; i++) {
    const film = build(i);
    assert.equal(new Set(film.cells.map(c => c.join())).size,6);
    assert.equal(film.paths.length,[20,60,120][film.level]);
    for (const side of [0,1]) {
      const own = film.cards.filter(c => c.side === side).map(c => c.id);
      assert.ok(narrowContact(film,own).length >= 2);
    }
    const ids = shortestContact(film,narrowContact(film,[]));
    assert.equal(ids.length,minimum(film));
    const state = replayContact(film,ids);
    assert.equal(state.pool.length,1);
    const answer = film.paths[state.pool[0]];
    assert.notDeepEqual(answer,film.course.path);
    assert.ok(film.cards.every(c => compatible(film,c,answer)));
    assert.equal(state.turn,null);
    answers.add([film.area,film.level,...answer].join('/'));
    assert.deepEqual(decode(contactCode(film,ids)).ids,ids);
  }
  assert.equal(answers.size,225);
});

test('screen handoff conceals private clues and a shared proof still needs a correct reconstruction', () => {
  const film = build(224), desk = radioDesk(film);
  assert.equal(desk.advise(),null);
  assert.equal(desk.place(1),false);
  const start = desk.view().code;
  while (desk.view().side !== undefined) {
    const before = desk.view();
    assert.equal(before.privateCards.length,0);
    assert.equal(desk.send(0),false);
    assert.ok(desk.reveal());
    assert.ok(desk.view().privateCards.every(c => c.card.side === before.side));
    const id = desk.advise();
    assert.equal(desk.advise(),id);
    assert.equal(desk.view().hints,before.hints+1);
    assert.equal(desk.view().code,before.code);
    assert.ok(desk.send(id));
    assert.ok(desk.view().remaining < before.remaining);
    assert.equal(desk.view().recommendation,null);
    assert.equal(desk.view().open,false);
  }
  const copy = radioDesk(film);
  assert.ok(copy.receive(decode(desk.view().code)));
  assert.equal(copy.view().hints,0);
  assert.equal(copy.view().done,false);
  assert.equal(copy.view().best,undefined);
  assert.equal(copy.verify(),false);
  const answer = film.paths.find(p => film.cards.every(c => compatible(film,c,p)));
  for (const n of answer.slice(1).reverse()) assert.ok(copy.place(n));
  assert.equal(copy.verify(),false);
  assert.ok(copy.view().mistake);
  assert.equal(copy.verify(),false);
  assert.equal(copy.view().attempts,1);
  while (copy.erase()) assert.equal(copy.view().mistake,null);
  for (const n of answer.slice(1)) assert.ok(copy.place(n));
  assert.ok(copy.verify());
  assert.equal(copy.verify(),false);
  assert.equal(copy.erase(),false);
  assert.equal(copy.view().best,copy.view().optimum);
  copy.restart();
  assert.equal(copy.view().code,start);
  assert.equal(copy.view().best,copy.view().optimum);
});

test('only a strict continuation of the same public history can advance a desk', () => {
  const film = build(4), desk = radioDesk(film);
  const first = replayContact(film,[]).turn.options;
  const send = ids => decode(contactCode(film,ids));
  const one = send([first[0].id]);
  const fork = send([first[1].id]);
  assert.equal(desk.review(one),'extend');
  assert.ok(desk.receive(one));
  const snapshot = desk.view();
  for (const [packet,reason] of [[fork,'fork'],[one,'same'],[send([]),'old'],
    [decode(contactCode(build(5),[])),'other']]) {
    assert.equal(desk.review(packet),reason);
    assert.equal(desk.receive(packet),false);
    assert.deepEqual(desk.view(),snapshot);
  }
  const next = replayContact(film,one.ids).turn.options[0].id;
  assert.ok(desk.receive(send([...one.ids,next])));
});

test('malformed or stale packets and impossible broadcasts fail even with a fresh checksum', () => {
  const film = build(6);
  const encode = body => 'FRAME1/'+body+'/'+fingerprint(body).toString(36);
  const stem = '6.'+film.stamp.toString(36)+'.';
  const first = replayContact(film,[]).turn.options[0].id;
  const other = film.cards.find(c => c.side === 1).id.toString(36);
  for (const bad of [null,123,'','FRAME1/','x'.repeat(1000),contactCode(film,[])+'!',
    encode(stem+'z'),encode('0'+stem),encode(stem+first+first),encode(stem+other),
    encode('6.0.'),encode('zz.0.'),encode(stem+'1'.repeat(15))]) assert.equal(decode(bad),null);
  assert.equal(replayContact(film,[first,first]),null);
  assert.equal(contactCode(film,[-1]),null);
  assert.equal(build(-1),null);
  assert.equal(build(225),null);
});
