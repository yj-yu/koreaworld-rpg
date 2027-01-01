import assert from 'node:assert/strict';
import { test } from 'node:test';
import { trimLandHints } from '../src/tile-files.js';

function scan(hints, tx, tz, span) {
  for (let x = tx - span; x <= tx + span; x++) {
    for (let z = tz - span; z <= tz + span; z++) {
      const key = x + ',' + z;
      if (!hints.has(key)) hints.set(key, { tx: x, tz: z, kr: 1, sFile: 1 });
    }
  }
}

test('a long flight keeps the local window and owners of remote tiles', () => {
  const hints = new Map();
  const owners = Array.from({ length: 6 }, () => new Map());
  const held = owners.map((owner, i) => {
    const key = i + ',900';
    const tile = { tx: i, tz: 900, reach: [0, 0, 750, 800] };
    owner.set(key, {});
    hints.set(key, tile);
    return [key, tile];
  });
  const span = 4, width = 2 * span + 1;
  // Scan every cell, including corners which never become resident.
  for (let z = -80; z < 820; z++) {
    const previous = hints.get('-30,' + z);
    trimLandHints(hints, -30, z, span, ...owners);
    scan(hints, -30, z, span);
    if (previous) assert.equal(hints.get('-30,' + z), previous);
    assert.ok(hints.size <= width * width * 4 + width + held.length);
  }
  for (const [key, tile] of held) assert.equal(hints.get(key), tile);
  assert.ok(!hints.has('-30,-80'));

  for (const owner of owners) owner.clear();
  for (let i = 0; i < 4; i++) scan(hints, 120, -20 - 10 * i, span);
  scan(hints, 210, 300, span);
  trimLandHints(hints, 210, 300, span, ...owners);
  assert.equal(hints.size, width * width);
  for (const [key] of held) assert.ok(!hints.has(key));
});
