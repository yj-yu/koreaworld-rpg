import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EXTRA, RACE } from '../public/online/look-extra.js';
import { blockToken } from '../public/online/block-room.js';
import { cityGraph } from '../public/god/introductions/city-chain.js';
import { calendar } from '../public/god/introductions/city-calendar.js';
import { filmTables, liveFilm, filmPacket, filmFrame, filmSettings } from '../public/god/introductions/photo-link.js';

const data = key => JSON.parse(readFileSync(new URL('../public/data/npc/' + key + '.json', import.meta.url)));
const graph = cityGraph(data('seoul-citizens').citizens, data('routines').rel, [], calendar(data('routines')));
const options = { room: 255, index: 0 };
function channel(...ids) {
  const clients = ids.map(id => ({
    id, token: '', read: () => clients.filter(c => c.id !== id).map(c => ({ id: c.id, token: c.token })),
  }));
  return clients;
}

test('the two full-width packets fit Together without matching avatar, race or hide and seek', () => {
  for (const side of [0,1]) {
    const fields = { side, room: 1023, index: 224, version: 1023, target: 65535, mask: 2 ** 31 - 1, signed: true };
    const token = filmPacket(fields);
    assert.equal(token.length, 16);
    assert.deepEqual(filmFrame(token), fields);
    for (const re of [EXTRA, RACE, blockToken]) assert.equal(re.test(token), false);
    for (const patch of [{ mask: 2 ** 31 }, { mask: -1 }, { index: 225 }, { target: 0 }, { signed: 1 },
      { mask: 0 }, { version: 1024 }, { room: 1024 }, { side: 2 }]) {
      assert.equal(filmPacket({ ...fields, ...patch }), null);
    }
  }
  for (const bad of [null, {}, '', 'x'.repeat(16), 'h'.repeat(16), 'u' + 'z'.repeat(15)]) {
    assert.equal(filmFrame(bad), null);
  }
  assert.deepEqual(filmSettings(224), { area: 24, length: 5, edition: 2 });
});

test('three simultaneous requests result in one committed pair and no takeover after a drop', () => {
  const [a,b,c,d] = channel('a','b','c','d');
  const host = liveFilm(graph, a, options);
  assert.equal(filmTables(b).length, 1);
  const guests = [d,c,b].map(link => liveFilm(graph, link, { ...options, host: a.id }));
  assert.equal(guests[0].send(1), false);
  host.poll();
  for (const guest of guests) guest.poll();
  assert.ok(guests[2].view().connected);
  assert.ok(guests[1].view().lostSeat);
  assert.ok(guests[0].view().lostSeat);
  assert.equal(guests[0].send(1), false);
  guests[2].close();
  host.poll();
  assert.equal(host.view().connected, false);
  assert.equal(host.send(9), false);
  assert.equal(filmTables(b).length, 0);
  assert.equal(liveFilm(graph, b, { ...options, host: a.id }), null);
});

test('delayed snapshots cannot undo committed receipts or complete a room with only one signature', () => {
  const [a,b] = channel(14,29);
  const host = liveFilm(graph, a, options);
  const guest = liveFilm(graph, b, { ...options, host: a.id });
  const old = b.token;
  host.poll();
  guest.poll();
  assert.equal(host.send(1), false);
  assert.equal(host.confirm(0), false);
  assert.ok(guest.send(1));
  assert.equal(guest.send(1), false);
  const newer = b.token;
  host.poll();
  b.token = old;
  host.poll();
  assert.deepEqual(host.view().picks[1], [1]);
  b.token = newer;
  assert.ok(host.send(9));
  guest.poll();
  const p = host.film.puzzle;
  const shift = p.printed - p.rows[p.answer].log[p.frame].begin;
  assert.equal(host.confirm(shift ? 0 : 15), false);
  assert.equal(host.view().errors, 1);
  assert.ok(host.confirm(shift));
  guest.poll();
  assert.equal(guest.view().solved, false);
  assert.ok(guest.confirm(shift));
  host.poll();
  assert.ok(host.view().solved);
  assert.ok(guest.view().solved);
  assert.equal(host.view().total, host.film.minimum.cost);
  assert.equal(host.send(3), false);
  host.close();
  guest.close();
  assert.equal(a.token + b.token, '');
});

test('invalid rooms and foreign game tokens cannot replace the active look slot', () => {
  const [a,b] = channel('host','guest');
  const host = liveFilm(graph, a, options);
  assert.equal(liveFilm(graph, a, options), null);
  assert.equal(liveFilm(graph, b, { ...options, host: a.id, room: 12 }), null);
  const original = filmFrame(a.token);
  a.token = filmPacket({ ...original, version: (original.version + 1) % 1024 });
  assert.equal(liveFilm(graph, b, { ...options, host: a.id }), null);
  a.token = 'h' + '0'.repeat(15);
  host.poll();
  assert.ok(host.view().closed);
  host.close();
  assert.equal(a.token, 'h' + '0'.repeat(15));
  assert.equal(filmTables(b).length, 0);
});
