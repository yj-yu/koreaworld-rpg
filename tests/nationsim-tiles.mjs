// The two optional static demos ship a manifest and one binary pack per game hour.
// Catch partial rebuilds and a pack copied to the wrong hour or city.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decodeTile, unpackHour } from '../public/nationsim/nationsim-feed.js';
import { hasNumpy, python } from '../scripts/lib/python.mjs';
import { sampled } from './helpers/coverage.mjs';

const root = new URL('../', import.meta.url);
execFileSync(python, ['-B', 'research/nationsim/build_kosis.py', '--check'], { cwd: root, windowsHide: true });

// Invalid input used to remove the previous demo before population setup.
if (hasNumpy()) {
  const out = mkdtempSync(join(tmpdir(), 'nsim-bake-'));
  const pack = join(out, 'nsim_h0.bin');
  try {
    const original = readFileSync(new URL('public/nationsim/tiles/nsim_h0.bin', root));
    writeFileSync(pack, original);
    const failed = spawnSync(python, ['-B', 'research/nationsim/bake_seoul_tiles.py', '--agents', '-1', '--out', out],
      { cwd: root, windowsHide: true, encoding: 'utf8' });
    if (failed.error) throw failed.error;
    assert.equal(failed.status, 2, failed.stderr);
    assert.match(failed.stderr, /--agents must be positive/);
    assert.deepEqual(readFileSync(pack), original);
  } finally {
    rmSync(pack, { force: true });
    rmdirSync(out);
  }
} else {
  console.log('Skipping the optional failed rebuild check without NumPy');
}

const hours = Array.from({ length: 24 }, (_, i) => i);
for (const [dir, area] of [['tiles', 'demo'], ['tiles-busan', 'busan']]) {
  const base = new URL('public/nationsim/' + dir + '/', root);
  const m = JSON.parse(readFileSync(new URL('manifest.json', base), 'utf8'));
  assert.equal(m.area, area);
  assert.equal(m.calib, 'kosis');
  assert.equal(m.travel, 'table');
  assert.equal(m.files, hours.length);
  assert.equal(m.name, 'nsim_h{hour}.bin');
  assert.deepEqual(Object.keys(m.hours), hours.map(String));
  const packs = hours.map(hour => new URL(m.name.replace('{hour}', hour), base));
  assert.equal(packs.reduce((sum, url) => sum + statSync(url).size, 0), m.bytes, dir);

  const [x0, z0, x1, z1] = m.bbox;
  let paths = 0, trains = 0;
  for (const hour of sampled ? [0, 8, 19, 23] : hours) {
    const data = readFileSync(packs[hour]);
    const tiles = unpackHour(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), hour);
    assert.equal(tiles.size, m.hours[hour], dir + ' hour ' + hour);
    for (const [key, payload] of tiles) {
      const tile = decodeTile(payload);
      assert.equal(key, tile.tx + '_' + tile.tz);
      assert.equal(tile.snapMs, hour * 3_600_000, dir + ' hour ' + hour);
      assert.ok(tile.tx * m.tile_m >= x0 && tile.tx * m.tile_m < x1, key);
      assert.ok(tile.tz * m.tile_m >= z0 && tile.tz * m.tile_m < z1, key);
      for (const r of tile.recs) {
        assert.ok(r.id < m.agents && r.t1 >= r.t0 && Number.isFinite(r.hx), key);
        if (!r.path) continue;
        paths++;
        assert.equal(r.path.at(-1), 1);
        if (r.ug?.some(Boolean)) trains++;
      }
    }
  }
  assert.ok(paths > trains && trains > 0, dir + ' needs road and rail trips');
  console.log(dir, paths, 'paths,', trains, 'with a rail leg');
}
