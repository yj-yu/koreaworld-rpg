import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REGIONS } from '../public/app-ext/regional/access/local-cells.js';
import { decodeRoad } from '../public/app-ext/regional/access/local-board.js';
import { COUNT, bucket } from '../public/app-ext/regional/access/bus-page.js';

const bytes = path => readFileSync(new URL('../public/' + path + '.json', import.meta.url));
const read = path => JSON.parse(bytes(path));
const key = (...args) => JSON.stringify(args);
const safe = s => typeof s === 'string' && s.trim() && s.length <= 100 && !/[<>\p{Cc}\p{Cf}]/u.test(s);

// Reconstruct each route on its absolute call index, independently of
// the compiler and joinTiles. Never bridge a missing or invalid position.
function expected(region, shelters) {
  const routes = new Map(), boards = new Map();
  for (const cell of read('bus/' + region + '/index')) {
    const tile = read('bus/' + region + '/t_' + cell);
    const points = tile.s.map(([x, z, , , name]) =>
      ({ name, cell, x: Math.round(x / 10), z: Math.round(z / 10) }));
    for (const [id, no, , , , , flags, , , , parts] of tile.r) {
      if (!routes.has(id)) routes.set(id, { no, estimated: flags & 1, calls: [] });
      const route = routes.get(id);
      assert.equal(route.no, no);
      assert.equal(route.estimated, flags & 1);
      for (const [offset, , ...ids] of parts) {
        for (let i = 0; i < ids.length; i++) {
          assert.equal(route.calls[offset + i], undefined, 'overlapping sequence ' + id);
          route.calls[offset + i] = points[ids[i]];
        }
      }
    }
  }
  for (const { no, estimated, calls } of routes.values()) {
    if (!safe(no)) continue;
    for (let i = 1; i < calls.length; i++) {
      const a = calls[i - 1], b = calls[i];
      if (!a || !b || !safe(a.name) || !safe(b.name) || (a.x === b.x && a.z === b.z)) continue;
      if (shelters.has(key(a.name, a.x, a.z))) continue;
      const from = key(a.name, a.x, a.z, region + '/' + a.cell);
      if (!boards.has(from)) boards.set(from, new Map());
      const targets = boards.get(from);
      const to = key(b.name, b.x, b.z, region + '/' + b.cell);
      if (!targets.has(to)) targets.set(to, new Map());
      const lines = targets.get(to);
      if (!lines.has(no) || !estimated) lines.set(no, estimated);
    }
  }
  return boards;
}

test('every road board preserves adjacent calls, source tiles and service confidence across all regions', t => {
  const shelters = new Set(), packed = new Map();
  let largest = 0;
  for (let i = 0; i < COUNT; i++) {
    for (const [name, x, z, exits] of read('korea/bus-links/' + i)) if (exits.length) shelters.add(key(name, x, z));
    const page = bytes('korea/bus-links/road_' + i);
    largest = Math.max(largest, page.length);
    assert.ok(page.length <= 32768, 'oversized page ' + i);
    const rows = JSON.parse(page);
    assert.ok(rows.length <= 256);
    for (const [name, x, z, links, source] of rows) {
      const from = key(name, x, z, source);
      assert.equal(bucket(x, z), i);
      assert.ok(!shelters.has(key(name, x, z)), 'duplicate shelter ' + from);
      assert.ok(!packed.has(from), 'duplicate board ' + from);
      assert.ok(links.length && links.length <= 40);
      const anchor = [name, '버스 정류장, 추정 위치', 'p', x, z, '', { bus: source }];
      const decoded = decodeRoad(rows, anchor);
      assert.equal(decoded.length, links.length);
      packed.set(from, JSON.stringify(decoded.map(({ row, lines, confirmed }) =>
        [row[0], row[3], row[4], row[6].bus, lines.slice(0, confirmed), lines.slice(confirmed), row[6].roadOnly === true])));
    }
  }

  const totals = { boards: packed.size, destinations: 0, lines: 0, crossed: 0, newlyLinked: 0, directReads: 0, largest };
  for (const region of REGIONS) {
    const boards = expected(region, shelters);
    let reached = 0;
    for (const [from, targets] of boards) {
      assert.ok(packed.has(from), 'missing board ' + from);
      const links = JSON.parse(packed.get(from));
      packed.delete(from);
      const source = JSON.parse(from)[3];
      let count = 0, crossings = 0;
      for (const [name, x, z, destination, known, estimated, roadOnly] of links) {
        const to = key(name, x, z, destination);
        // The shortcut must never hide a shelter or advertise a terminal
        // with no onward service, even at rounded tile boundaries.
        assert.equal(roadOnly, boards.has(to) && x % 8000 !== 0 && z % 8000 !== 0);
        if (roadOnly) {
          assert.ok(!shelters.has(key(name, x, z)));
          totals.directReads++;
        }
        const lines = targets.get(to);
        assert.ok(lines, 'unexpected direction ' + from + ' -> ' + to);
        targets.delete(to);
        assert.equal(known.length + estimated.length, lines.size);
        for (const no of known) { assert.equal(lines.get(no), 0); lines.delete(no); }
        for (const no of estimated) { assert.equal(lines.get(no), 1); lines.delete(no); }
        assert.equal(lines.size, 0);
        count += known.length + estimated.length;
        if (destination !== source) crossings++;
      }
      assert.equal(targets.size, 0, 'missing direction ' + from);
      assert.ok(count <= 512);
      totals.destinations += links.length;
      totals.lines += count;
      totals.crossed += crossings;
      if (crossings === links.length) reached++;
    }
    assert.ok(reached > 0, 'no new routes across tile boundaries in ' + region);
    totals.newlyLinked += reached;
  }
  assert.equal(packed.size, 0, 'unsourced road boards');
  t.diagnostic(JSON.stringify(totals));
});
