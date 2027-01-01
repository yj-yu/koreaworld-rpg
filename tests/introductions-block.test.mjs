import test from 'node:test';
import assert from 'node:assert/strict';
import {
  accuse, advance, beat, chances, crowd, duration, fresh, greenAt, hidden, marks,
  neighbours, orderIndex, outcome, signal,
} from '../public/god/introductions/block-game.js';
import { badges, hit, size } from '../public/god/introductions/block-map.js';
import { broadcast, match, openSeats, sendOrder, tables, unpack } from '../public/god/introductions/block-match.js';

function channel() {
  const rows = [];
  return id => {
    const peer = { id, token: '', read: () => rows.filter(r => r !== peer).map(({ id, token }) => ({ id, token })) };
    rows.push(peer);
    return peer;
  };
}

test('all 1024 seeds choose three distinct hiders and fill the street once at spawn', () => {
  const seen = new Set();
  for (let n = 0; n < 1024; n++) {
    const ids = hidden(n);
    assert.equal(new Set(ids).size, 3);
    assert.ok(ids.every(i => i >= 0 && i < 16));
    ids.forEach(i => seen.add(i));
    assert.equal(new Set(crowd(fresh(n)).map(p => p.from)).size, 16);
  }
  assert.equal(seen.size, 16);
});

test('every crossing has a four second entry window, no diagonal or skipped corner', () => {
  for (let i = 0; i < 16; i++) {
    for (const j of neighbours(i)) {
      assert.ok(neighbours(j).includes(i));
      const delta = Math.abs(i - j);
      assert.ok(delta === 1 || delta === 4);
      const road = delta === 1 ? Math.min(i, j) % 4 === 1 : Math.floor(Math.min(i, j) / 4) === 1;
      for (let t = 0; t < 48; t++) {
        const start = greenAt(i, j, t);
        if (!road) assert.equal(start, t);
        else {
          const allowed = at => [0, 1, 2, 3].every(n => signal(at + n) === (delta === 1 ? 'east' : 'south'));
          assert.ok(allowed(start));
          for (let at = t; at < start; at++) assert.equal(allowed(at), false);
        }
      }
    }
  }
});

test('full histories, extreme values and partial spectator snapshots fit one Together slot', () => {
  for (const seed of [0, 19, 1023]) for (const time of [-30, -1, 0, 29, 30, 299, 300]) {
    const f = fresh(seed);
    f.time = time;
    if (time >= 0) f.mask = 0xf800;
    f.orders.fill(2, 0, Math.max(0, Math.floor(time / beat)) * 3);
    const token = broadcast(f);
    assert.match(token, /^h[0-9a-z]{15}$/);
    assert.deepEqual(unpack(token), f);
  }
  for (const bad of [null, {}, '', 'h', 'h' + 'z'.repeat(15), 'j' + 'z'.repeat(15),
    'X' + '0'.repeat(15), 'h' + '0'.repeat(16), 'h' + '0'.repeat(14) + '!']) assert.equal(unpack(bad), null);
  const bad = fresh(1);
  bad.orders[26] = 2;
  assert.equal(unpack(broadcast(bad)), null);
  bad.orders[26] = 0;
  bad.mask = 1;
  assert.equal(unpack(broadcast(bad)), null);
  bad.time = 0;
  bad.mask = 63;
  assert.equal(unpack(broadcast(bad)), null);
  assert.equal(unpack(sendOrder('host', 44, 2, 0, 1)), null);
});

test('one host and three independent peers see identical positions for all 300 seconds, even with dropped frames', () => {
  const join = channel();
  const link = join('host');
  const host = match({ link, seed: 19 });
  const guests = [0, 1, 2].map(slot => {
    const guest = join('p' + slot);
    const table = tables(guest)[0];
    assert.equal(table.id, link.id);
    assert.deepEqual(openSeats(guest, table), [0, 1, 2].slice(slot));
    return match({ link: guest, slot, table });
  });
  const extra = join('extra');
  assert.equal(match({ link: extra, table: tables(extra)[0], slot: 1 }), null);
  assert.equal(host.point(0), false);
  const history = [];
  for (let second = 0; second <= duration; second++) {
    const now = (30 + second) * 1000;
    host.tick(now);
    const positions = crowd(host.frame);
    history.push(positions);
    for (const [i, guest] of guests.entries()) {
      if (i === 1 && second > 40 && second < 114) continue;
      guest.tick(now + 77 * i);
      assert.deepEqual(guest.frame, host.frame);
      assert.deepEqual(crowd(guest.frame), positions);
      assert.equal(guest.point(1), false);
      if (second % beat === 0 && second < duration - beat) {
        assert.ok(guest.choose(i));
        assert.equal(guest.intent, i);
      }
      if (second === 30) assert.equal(guest.frame.orders[i], i);
    }
  }
  assert.equal(host.seats, 3);
  assert.equal(tables(extra).length, 0);
  for (let t = 0; t < duration; t += 7) assert.deepEqual(crowd(host.frame, t), history[t]);
  for (const guest of guests) {
    assert.equal(guest.choose(1), false);
    guest.close();
  }
  host.close();
  assert.ok(extra.read().every(p => p.token === ''));
});

test('out of order broadcasts do not roll back a catch or change an already committed turn', () => {
  const join = channel(), a = join('seeker'), b = join('guest');
  const host = match({ link: a, seed: 711 });
  const guest = match({ link: b, table: tables(b)[0], slot: 0 });
  host.tick(30000);
  guest.tick(30000);
  guest.choose(1);
  const old = a.token;
  host.tick(61000);
  host.point(7);
  guest.tick(61000);
  assert.equal(guest.frame.orders[0], 1);
  a.token = old;
  guest.tick(62000);
  assert.equal(guest.frame.time, 31);
  a.token = broadcast({ ...host.frame, time: 32, mask: 0 });
  guest.tick(63000);
  assert.equal(guest.frame.mask, 128);
  const forged = structuredClone(host.frame);
  forged.time = 34;
  forged.orders[0] = 2;
  a.token = broadcast(forged);
  guest.tick(70000);
  assert.equal(guest.status, 'stale');
  assert.equal(guest.choose(2), false);
  host.tick(71000);
  guest.tick(71000);
  assert.equal(guest.status, 'ready');
  assert.equal(guest.frame.orders[0], 1);
  assert.equal(host.skip(30), false);
});

test('guest requests are scoped by host, seed and turn. One request never repeats', () => {
  const join = channel(), a = join('A'), b = join('B');
  const host = match({ link: a, seed: 2 });
  const guest = match({ link: b, table: tables(b)[0], slot: 0 });
  assert.equal(guest.choose(1), false);
  b.token = sendOrder('other', 2, 0, 0, 2);
  host.tick(60000);
  assert.equal(host.seats, 0);
  assert.notEqual(host.frame.orders[0], 2);
  b.token = sendOrder('A', 19, 0, 3, 2);
  host.tick(90000);
  assert.equal(host.seats, 0);
  assert.notEqual(host.frame.orders[3], 2);
  b.token = sendOrder('A', 2, 0, 6, 2);
  host.tick(180000);
  assert.equal(host.seats, 1);
  assert.equal(host.frame.orders[6], 2);
  assert.notEqual(host.frame.orders[9], 2);
  assert.equal(orderIndex(270, 0), -1);
  assert.equal(orderIndex(5, 3), -1);
});

test('a round stops after three correct marks or five distinct guesses. Practice skips keep the clock advancing', () => {
  const game = match({ now: 100, seed: 5 });
  assert.equal(game.frame.time, 0);
  assert.ok(game.skip(30));
  game.tick(2100);
  assert.equal(game.frame.time, 32);
  for (const id of hidden(5)) assert.ok(game.point(id));
  assert.ok(outcome(game.frame).won);
  game.tick(999999);
  assert.equal(game.frame.time, 32);
  const f = fresh(10);
  advance(f, 1, new Map());
  for (const bad of [-1, 16, '0', NaN, .5]) assert.equal(accuse(f, bad), false);
  for (const id of marks(65535).filter(i => !hidden(10).includes(i)).slice(0, chances)) {
    assert.ok(accuse(f, id));
    assert.equal(accuse(f, id), false);
  }
  assert.equal(outcome(f).won, false);
  assert.equal(outcome(f).over, true);
  assert.equal(accuse(f, hidden(10)[0]), false);
});

test('badges remain on screen and selectable even when people bunch up at a light', () => {
  for (let n = 0; n < 25; n++) {
    const f = fresh(n);
    advance(f, duration, new Map());
    for (let t = 0; t < duration; t += 4) {
      const labels = badges(crowd(f, t));
      for (const p of labels) {
        assert.ok(p.x >= 14 && p.x <= size - 14 && p.y >= 14 && p.y <= size - 14);
        assert.equal(hit(labels, p.x, p.y), p.id);
      }
    }
  }
  assert.equal(hit([], 1, 1), -1);
});
