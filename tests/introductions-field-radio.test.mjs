import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { blockToken, filmToken, radioToken } from '../public/online/block-room.js';
import { EXTRA, RACE } from '../public/online/look-extra.js';
import { cityGraph } from '../public/god/introductions/city-chain.js';
import { calendar } from '../public/god/introductions/city-calendar.js';
import { fieldSites } from '../public/god/introductions/field-course.js';
import { contactCase, replayContact } from '../public/god/introductions/field-contact.js';
import { contactCode, shortestContact } from '../public/god/introductions/field-contact.js';
import { radioShelf, relation, previewOffer, previewCode } from '../public/god/introductions/field-radio-recovery.js';
import { radioRoom } from '../public/god/introductions/field-radio-room.js';
import {
  encodeCalls, decodeCalls, radioPacket, readRadio, radioOffers,
} from '../public/god/introductions/field-radio-wire.js';

const data = key => JSON.parse(readFileSync(new URL('../public/data/npc/'+key+'.json',import.meta.url)));
const routines = data('routines');
const graph = cityGraph(data('seoul-citizens').citizens,routines.rel,[],calendar(routines));
const districts = [...new Set(graph.people.map(p => p.district))];
const sites = fieldSites(graph);
const roll = index => contactCase(sites,districts,index);

test('largest radio packet fits the optional slot and other activities ignore it', () => {
  for (const side of [0,1]) {
    const frame = { side,room:2047,index:224,stamp:1023,target:65535,calls:2**31-1,done:true };
    const token = radioPacket(frame);
    assert.equal(token.length,16);
    assert.ok(radioToken.test(token));
    for (const pattern of [EXTRA,RACE,blockToken,filmToken]) assert.ok(!pattern.test(token));
    assert.deepEqual(readRadio(token),frame);
    for (const change of [{ side:2 },{ index:225 },{ room:-1 },{ calls:2**31 },{ target:0 },
      { calls:0 },{ done:1 },{ stamp:1024 }]) assert.equal(radioPacket({ ...frame,...change }),null);
  }
  for (const bad of ['f','g'+'z'.repeat(15),'h'+'0'.repeat(15),null,{}]) assert.equal(readRadio(bad),null);
});

test('all sheets preserve the order and authors of useful calls across skipped turns', () => {
  let skipped = 0;
  for (let i = 0; i < 225; i++) {
    const film = roll(i);
    for (let strategy = 0; strategy < 3; strategy++) {
      const ids = [], authors = [];
      for (;;) {
        const code = encodeCalls(film,ids);
        assert.ok(Number.isInteger(code) && code < 2**31);
        const { turn } = replayContact(film,ids);
        assert.deepEqual(decodeCalls(film,code),{ ids,authors,value:code,unique:!turn });
        if (!turn) break;
        const opts = turn.options;
        const move = strategy === 0 ? opts[0] : strategy === 1 ? opts.at(-1) :
          opts.sort((a,b) => b.left.length-a.left.length)[0];
        if (authors.at(-1) === turn.side) skipped++;
        ids.push(move.id);
        authors.push(turn.side);
      }
      assert.equal(encodeCalls(film,[...ids,ids[0]]),null);
    }
    assert.equal(decodeCalls(film,2**31-1),null);
  }
  assert.ok(skipped);
});

function network() {
  const clients = [];
  function add(id) {
    const link = { id,token:'',online:true,read:() => clients.filter(c => c.online && c !== link) };
    clients.push(link);
    return link;
  }
  return add;
}

function pair(index) {
  const add = network(), film = roll(index);
  const a = add('a'), b = add('b');
  const host = radioRoom(a,film,10);
  const guest = radioRoom(b,film,10,radioOffers(b)[0]);
  host.poll();
  guest.poll();
  return { a,b,host,guest,film,add };
}

test('two independent desks agree on every call and both must reconstruct the final route', () => {
  for (const i of [0,5,27,105,224]) {
    const { a,b,host,guest,film } = pair(i);
    const desks = [host,guest];
    const links = [a,b];
    while (host.view().remaining > 1) {
      const side = host.view().side;
      const active = desks[side], waiting = desks[1-side];
      assert.equal(waiting.act('reveal'),false);
      const before = links[side].token;
      assert.ok(active.act('reveal'));
      const id = active.act('advise');
      assert.equal(links[side].token,before);
      assert.ok(active.act('send',id));
      waiting.poll();
      assert.equal(guest.view().code,host.view().code);
      assert.equal(waiting.view().privateCards.length,0);
    }
    const answer = film.paths.find((_,i) => film.cards.every(c => c.matches[i]));
    for (const desk of desks) {
      for (const n of answer.slice(1)) assert.ok(desk.act('place',n));
      assert.ok(desk.act('verify'));
    }
    assert.equal(host.view().complete,false);
    host.poll();
    guest.poll();
    assert.ok(host.view().complete && guest.view().complete);
    host.close();
    guest.close();
    assert.equal(a.token+b.token,'');
  }
});

test('loss, old packets and dropped intermediate calls never erase or invent a local choice', () => {
  const { a,b,host,guest } = pair(0);
  const original = b.token;
  assert.ok(host.act('reveal'));
  assert.ok(host.act('send',2));
  guest.poll();
  assert.ok(guest.act('reveal'));
  assert.ok(guest.act('send',3));
  const partial = b.token;
  assert.ok(guest.act('reveal'));
  assert.ok(guest.act('send',4));
  const last = b.token;
  b.online = false;
  host.poll();
  assert.equal(host.view().connected,false);
  assert.equal(host.act('place',1),false);
  b.online = true;
  host.poll();
  const done = host.view().code;
  assert.equal(host.view().remaining,1);
  for (const token of [partial,original,last]) {
    b.token = token;
    host.poll();
    assert.equal(host.view().code,done);
  }
  a.token = 'other activity';
  host.poll();
  host.close();
  assert.equal(a.token,'other activity');
  assert.ok(host.view().closed);
});

test('reject a forged local turn, a premature answer and a conflicting branch', () => {
  const { host,guest,b,film } = pair(0);
  const offer = readRadio(b.token);
  for (const [ids,done] of [[[2],false],[[2],true]]) {
    b.token = radioPacket({ ...offer,calls:encodeCalls(film,ids),done });
    host.poll();
    assert.ok(host.view().conflict);
    assert.equal(host.view().publicCards.length,0);
  }
  b.token = radioPacket(offer);
  host.poll();
  assert.ok(host.act('reveal'));
  assert.ok(host.act('send',2));
  guest.poll();
  b.token = radioPacket({ ...offer,calls:encodeCalls(film,[0]) });
  host.poll();
  assert.equal(host.view().publicCards[0].id,2);
  assert.ok(host.view().conflict);
});

test('simultaneous guests do not replace an absent reader or seize a busy slot', () => {
  const add = network(), film = roll(50);
  const a = add('a'), c = add('c'), b = add('b'), d = add('d');
  const host = radioRoom(a,film,0);
  const offer = radioOffers(c)[0];
  const late = radioRoom(c,film,0,offer);
  const first = radioRoom(b,film,0,offer);
  assert.equal(radioRoom(a,film,9),null);
  host.poll();
  first.poll();
  late.poll();
  assert.ok(late.view().taken && !late.view().connected);
  assert.ok(first.view().connected);
  assert.equal(radioRoom(d,film,0,offer),null);
  b.online = false;
  host.poll();
  assert.equal(host.view().connected,false);
  assert.equal(radioOffers(d).length,0);
  b.online = true;
  host.poll();
  assert.ok(host.view().connected);
});

function recover(film,ids) {
  return previewCode(sites,districts,contactCode(film,ids));
}

test('all 225 rolls can resume a reviewed prefix without accepting a stale or changed preview', () => {
  for (let i = 0; i < 225; i++) {
    const film = roll(i), add = network(), a = add('a'), b = add('b');
    const turn = replayContact(film,[]).turn;
    const resume = recover(film,[turn.options[0].id]);
    const other = recover(film,[turn.options[1].id]);
    const host = radioRoom(a,film,90,null,resume);
    const offer = radioOffers(b)[0];
    const preview = previewOffer(film,offer);
    assert.equal(preview.code,resume.code);
    assert.equal(preview.remaining,resume.remaining);
    assert.equal(radioRoom(b,film,90,offer),null);
    assert.equal(radioRoom(b,film,90,offer,other),null);
    assert.equal(b.token,'');
    const guest = radioRoom(b,film,90,offer,preview);
    assert.ok(guest);
    const echo = b.token;
    b.token = radioPacket({ ...readRadio(echo),calls:0 });
    host.poll();
    assert.equal(host.view().paired,false);
    b.token = echo;
    host.poll();
    guest.poll();
    for (const reader of [host,guest]) {
      const v = reader.view();
      assert.ok(v.connected && v.paired);
      assert.equal(v.code,resume.code);
      assert.equal(v.side,resume.next);
      assert.equal(v.done,false);
      assert.deepEqual(v.draft,[0]);
    }
    guest.close();
    host.close();
    assert.ok(radioRoom(a,film,90,null,other));
    assert.equal(radioRoom(b,film,90,offer,preview),null);
    assert.equal(b.token,'');
  }
});

test('resume at the answer prompt with neither previous drafts nor confirmation bits', () => {
  const film = roll(224);
  const ids = shortestContact(film,replayContact(film,[]).pool);
  const saved = recover(film,ids);
  assert.equal(saved.remaining,1);
  const add = network(), a = add('a'), b = add('b');
  const first = radioRoom(a,film,4,null,saved);
  const offer = radioOffers(b)[0];
  const second = radioRoom(b,film,4,offer,previewOffer(film,offer));
  const approval = b.token;
  b.token = radioPacket({ ...readRadio(approval),done:true });
  first.poll();
  assert.equal(first.view().connected,false);
  b.token = approval;
  first.poll();
  second.poll();
  assert.equal(second.view().side,undefined);
  assert.equal(first.view().complete,false);
  const correct = film.paths[replayContact(film,ids).pool[0]];
  for (const id of correct.slice(1)) first.act('place',id);
  assert.ok(first.act('verify'));
  second.poll();
  assert.ok(second.view().confirmed && !second.view().done);
  assert.ok(second.act('place',correct[1]));
  first.close();
  second.close();
  const restored = radioRoom(a,film,5,null,saved);
  const nextOffer = radioOffers(b)[0];
  const partner = radioRoom(b,film,5,nextOffer,saved);
  restored.poll();
  partner.poll();
  for (const reader of [restored,partner]) {
    const v = reader.view();
    assert.equal(v.confirmed || v.done || v.complete,false);
    assert.deepEqual(v.draft,[0]);
    assert.equal(v.attempts,0);
    assert.equal(v.code,saved.code);
  }
});

test('a receiver can miss the first targeted reply without losing the reviewed opening', () => {
  const film = roll(7), add = network(), a = add('a'), b = add('b');
  const ids = shortestContact(film,replayContact(film,[]).pool);
  const saved = recover(film,ids.slice(0,2));
  assert.equal(saved.next,0);
  const host = radioRoom(a,film,91,null,saved);
  const guest = radioRoom(b,film,91,radioOffers(b)[0],saved);
  host.poll();
  assert.ok(host.act('reveal'));
  assert.ok(host.act('send',ids[2]));
  guest.poll();
  assert.equal(guest.view().code,host.view().code);
  assert.equal(guest.view().publicCards.length,3);
});

test('a local shelf keeps forks, ignores delayed prefixes, and retires only solved timelines', () => {
  const shelf = radioShelf(), film = roll(0);
  const add = (packet,complete = false) => shelf.retain(packet.film,{
    code:packet.code, complete, publicCards:packet.history,
  });
  const a = recover(film,[2]), b = recover(film,[2,3]), c = recover(film,[0]);
  assert.equal(relation(a,b),'behind');
  assert.equal(relation(c,b),'branch');
  add(a);
  add(b);
  add(a);
  add(c);
  assert.deepEqual(shelf.list().map(x => x.code),[c.code,b.code]);
  assert.equal(shelf.compare(a),'ahead');
  add(recover(film,[2,3,4]),true);
  assert.deepEqual(shelf.list().map(x => x.code),[c.code]);
  shelf.remove(c.code);
  assert.deepEqual(shelf.list(),[]);
  for (let i = 0; i < 8; i++) {
    const f = roll(i);
    add(recover(f,[replayContact(f,[]).turn.options[0].id]));
  }
  assert.deepEqual(shelf.list().map(x => x.film.index),[7,6,5,4,3,2]);
});

test('no table is advertised for empty, damaged or incompatible histories', () => {
  const film = roll(0), add = network(), a = add('a');
  for (const input of [null,'bad',' '.repeat(100),contactCode(film,[]),contactCode(film,[2])+'!']) {
    assert.equal(previewCode(sites,districts,input),null);
  }
  for (const packet of [{ film,ids:[] },{ film,ids:[2,2] },{ film,ids:[-1] },recover(roll(1),[2])]) {
    assert.equal(radioRoom(a,film,5,null,packet),null);
    assert.equal(a.token,'');
  }
});
