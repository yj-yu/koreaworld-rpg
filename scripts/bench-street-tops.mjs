// node scripts/bench-street-tops.mjs [trusted local checkout / 비교할 로컬 작업 폴더]
// Compare identical synthetic walks with the same collider. CPU time per
// footingAt, including idle ground checks, raised feet and repeat placement.
// 같은 경로의 발판 높이를 먼저 비교한다. 단위는 발판 조회당 마이크로초다.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ChunkCollider } from '../src/streamer.js';
import * as current from '../public/carjack/street-tops.js';

const base = process.argv[2];
if (base === '--help' || process.argv.length > 3) {
  console.log('node scripts/bench-street-tops.mjs [baseline checkout / 비교할 로컬 작업 폴더]');
  process.exitCode = process.argv.length > 3 ? 1 : 0;
} else {
  const versions = [current];
  if (base) versions.unshift(await import(pathToFileURL(resolve(base, 'public/carjack/street-tops.js'))));
  measure(versions);
}

// The four corners use the same local order as the street prop instances.
function obstacle(kind, i) {
  const [cx, cz, hx, hz, height] = current.THINGS[kind].box;
  const c = Math.cos(i * .31), s = Math.sin(i * .31), pts = [];
  for (const [u, v] of [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]]) {
    const x = (cx + u) * (.7 + i % 3 * .3), z = cz + v;
    pts.push(5 + i % 5 * 5 + c * x + s * z, 5 + Math.floor(i / 5) * 5 - s * x + c * z);
  }
  const x = pts.filter((_, k) => !(k % 2)), z = pts.filter((_, k) => k % 2);
  return { kind, pts, base: 0, top: height * (.7 + i % 4 * .25),
    x0: Math.min(...x), x1: Math.max(...x), z0: Math.min(...z), z1: Math.max(...z) };
}

function measure(versions) {
  const kinds = Object.keys(current.THINGS);
  for (const version of versions) assert.deepEqual(version.THINGS, current.THINGS, 'Expected the same profiles');
  const walk = Array.from({ length: 48 * 48 }, (_, i) => ({
    x: 4 + i % 48 * .49, z: 4 + Math.floor(i / 48) * .49, y: i % 3 ? 1.23 : .26,
  }));
  console.log('Median µs per query / 조회당 중앙값, 2 warmups, 7 measured');
  console.log('scene props contacts ' + (base ? 'base current' : 'current'));
  for (const [kind, count] of [['mix', 1], ['sedge-planter', 12], ['mix', 12], ['mix', 24],
    ['plaza-fountain-round', 3], ['replace', 12]]) {
    const props = Array.from({ length: count }, (_, i) =>
      obstacle(kind === 'mix' || kind === 'replace' ? kinds[i % kinds.length] : kind, i));
    const runs = versions.map(version => {
      const c = new ChunkCollider();
      c.propObstacles = props;
      c.streetTops = version;
      return (repeats, trace) => {
        let sum = 0;
        for (let r = 0; r < repeats; r++) for (let i = 0; i < walk.length; i++) {
          // Replace box identities every 32 samples as a layout refresh would.
          if (kind === 'replace' && !(i % 32)) c.propObstacles = props.map(b => ({ ...b }));
          const p = walk[i], y = c.footingAt(p, 0, p.y);
          trace?.push(y);
          if (Number.isFinite(y)) sum += y;
        }
        return sum;
      };
    });
    const traces = runs.map(run => { const a = []; run(1, a); return a; });
    if (base) assert.deepEqual(traces[0], traces[1], 'Contact mismatch for ' + kind);
    const hits = traces[0].filter(Number.isFinite).length;
    assert.ok(hits && hits < walk.length);
    const times = runs.map(() => []), repeats = Math.ceil(96 / count);
    for (let round = 0; round < 9; round++) {
      const sums = [];
      for (let j = 0; j < runs.length; j++) {
        const i = (round + j) % runs.length, t = performance.now();
        sums[i] = runs[i](repeats);
        if (round >= 2) times[i].push((performance.now() - t) * 1000 / (walk.length * repeats));
      }
      if (base) assert.equal(sums[0], sums[1]);
    }
    console.log(kind, count, hits, ...times.map(a => a.sort((x, y) => x - y)[3].toFixed(3)));
  }
}
