import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph, fingerprint } from '../public/god/introductions/city-chain.js';
import { calendar } from '../public/god/introductions/city-calendar.js';
import { splitCase, readEnvelope, printEnvelope } from '../public/god/introductions/photo-split.js';
import { liveFilm, filmTables, filmPacket, filmFrame, resumeOffer } from '../public/god/introductions/photo-link.js';
import {
  filmSettings, filmSave, filmRestore, combineFilms, filmShelf, encodePicks, decodePicks,
} from '../public/god/introductions/photo-save.js';

const data = key => JSON.parse(readFileSync(new URL('../public/data/npc/' + key + '.json', import.meta.url)));
const graph = cityGraph(data('seoul-citizens').citizens, data('routines').rel, [], calendar(data('routines')));
const first = splitCase(graph, 0, 3, 0);
const aOnly = filmSave(first, 0, [[9], []]);
const bOnly = filmSave(first, 0, [[], [1]]);
const both = filmSave(first, 0, [[9], [1]]);
const options = { room: 970, index: 0 };

function pair() {
  const a = { id: 'new host', token: '', read: () => [b] };
  const b = { id: 'new guest', token: '', read: () => [a] };
  return [a, b];
}

test('every case fits the wire masks and restored clues reproduce both offline envelopes', () => {
  for (let index = 0; index < 225; index++) {
    const { area, length, edition } = filmSettings(index);
    const film = splitCase(graph, area, length, edition);
    const masks = encodePicks(film, film.sides);
    assert.deepEqual(decodePicks(film, masks), film.sides);
    const code = filmSave(film, index, film.sides);
    assert.match(code, /^ROLL1\/[0-9a-z.]+\/[0-9a-z]+$/);
    if (index % 16 !== 0) continue;
    const restored = filmRestore(graph, code);
    assert.ok(restored.unique);
    for (const side of [0,1]) {
      const packet = printEnvelope(restored.film, side, restored.picks[side]);
      assert.equal(readEnvelope(graph, packet).film.key, film.key);
    }
  }
});

test('merging split final packets is order independent, idempotent and billed once', () => {
  const merged = combineFilms(graph, aOnly, bOnly);
  assert.equal(merged.code, both);
  assert.equal(merged.total, first.minimum.cost);
  assert.equal(merged.remaining.length, 1);
  assert.equal(combineFilms(graph, bOnly, aOnly).code, both);
  assert.equal(combineFilms(graph, both, both).code, both);
  assert.equal(combineFilms(graph, both, bOnly).total, merged.total);
  const next = splitCase(graph, 0, 3, 1);
  assert.equal(combineFilms(graph, both, filmSave(next, 1, next.sides)), null);
});

test('host and guest change IDs and recover from one copy without carrying over confirmation', () => {
  for (const restore of [aOnly, bOnly, both]) {
    const [a,b] = pair();
    const host = liveFilm(graph, a, { ...options, restore });
    const { frame } = filmTables(b)[0];
    assert.ok(frame.resume);
    assert.equal(liveFilm(graph, b, { ...options, host: a.id }), null);
    const offer = resumeOffer(graph, frame);
    assert.deepEqual(offer.cards, filmRestore(graph, restore).picks[1]);
    assert.equal(offer.token, a.token);
    const guest = liveFilm(graph, b, { ...options, host: a.id, accept: offer.token });
    const echo = b.token;
    host.poll();
    guest.poll();
    host.poll();
    for (const client of [host, guest]) {
      assert.ok(client.view().connected);
      assert.deepEqual(client.view().signed, [false, false]);
      assert.equal(client.save(), restore);
    }
    if (restore === aOnly) assert.ok(guest.send(1));
    if (restore === bOnly) assert.ok(host.send(9));
    guest.poll();
    host.poll();
    assert.equal(host.save(), both);
    assert.equal(guest.save(), both);
    const fresh = b.token;
    b.token = echo;
    host.poll();
    assert.equal(host.save(), both);
    b.token = fresh;
    const p = first.puzzle;
    const offset = p.printed - p.rows[p.answer].log[p.frame].begin;
    assert.ok(host.confirm(offset));
    guest.poll();
    assert.equal(guest.view().solved, false);
    assert.equal(host.save(), both);
    assert.ok(guest.confirm(offset));
    host.poll();
    assert.ok(host.view().solved);
  }
});

test('a different offer or changed echo cannot accept a stale room', () => {
  const [a,b] = pair();
  const host = liveFilm(graph, a, { ...options, restore: both });
  const accept = a.token;
  a.token = filmPacket({ ...filmFrame(accept), mask: 0 });
  assert.equal(liveFilm(graph, b, { ...options, host: a.id, accept }), null);
  a.token = accept;
  const guest = liveFilm(graph, b, { ...options, host: a.id, accept });
  b.token = filmPacket({ ...filmFrame(b.token), mask: 0 });
  host.poll();
  assert.equal(host.view().connected, false);
  assert.equal(host.save(), both);
  guest.poll();
  assert.ok(guest.view().closed);
  const max = { side: 1, room: 1023, index: 224, version: 1023, target: 65535,
    mask: 2 ** 31 - 1, signed: false, resume: true };
  assert.deepEqual(filmFrame(filmPacket(max)), max);
  assert.equal(filmPacket({ ...max, signed: true }), null);
});

test('fresh checksums do not admit missing cases, invalid side bits or noncanonical encodings', () => {
  const pack = (i,x,y) => {
    const body = [i, fingerprint(first.key).toString(36), x, y].join('.');
    return 'ROLL1/' + body + '/' + fingerprint(body).toString(36);
  };
  for (const bad of [null, [], both + '0', both.repeat(5), pack(0,0,0), pack(0,0,'zzz'),
    pack(0,'01',0), pack(1,1,1), pack('zzz',0,0), pack(0,'zzz',0)]) {
    assert.equal(filmRestore(graph, bad), null);
  }
  assert.equal(filmSave(first, 1, first.sides), null);
  assert.equal(filmSave(first, 0, [[9,9], []]), null);
  assert.equal(liveFilm(graph, pair()[0], { ...options, index: 1, restore: both }), null);
  assert.equal(decodePicks(first, [0, -1]), null);
});

test('the shelf deduplicates immutable codes and bounds unfinished sessions', () => {
  const shelf = filmShelf(2);
  for (const code of [aOnly, bOnly, aOnly, both, null]) shelf.keep(code);
  assert.deepEqual(shelf.list(), [both, aOnly]);
  shelf.list().pop();
  assert.equal(shelf.remove(bOnly), false);
  assert.ok(shelf.remove(aOnly));
  assert.deepEqual(shelf.list(), [both]);
});
