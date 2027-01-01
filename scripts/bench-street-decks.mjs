// node scripts/bench-street-decks.mjs [path to a trusted local baseline checkout]
// 보행 충돌의 CPU 시간만 잰다. 비교할 로컬 작업 폴더를 주면 같은 경로에서 결과부터 대조한다.
// CPU time per query group on synthetic walks. No rendering, world streaming or FPS.
// steps = one slide, two feet and one head check. refresh also rebuilds the
// covers every 24 samples (0.4 s at 60 Hz). grip measures the lip query alone.
// steps는 몸, 양발과 머리 확인, refresh는 24번마다 재배치까지 포함, grip은 손잡이 탐색만 잰다.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as current from '../public/carjack/street-decks.js';

const base = process.argv[2];
if (base === '--help' || process.argv.length > 3) {
  console.log('node scripts/bench-street-decks.mjs [baseline checkout / 비교할 로컬 작업 폴더]');
  process.exitCode = process.argv.length > 3 ? 1 : 0;
} else {
  const modules = [current];
  if (base) modules.unshift(await import(pathToFileURL(resolve(base, 'public/carjack/street-decks.js'))));
  measure(modules);
}

function measure(modules) {
  let seed = 54;
  const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const kinds = [...current.streetCovers.keys()];
  const models = Array.from({length:96}, (_, i) => {
    const a = new Float64Array(16), angle = 6.28 * random(), sx = .65 + random(), sz = .65 + random();
    a[0] = Math.cos(angle) * sx; a[2] = -Math.sin(angle) * sx;
    a[8] = Math.sin(angle) * sz; a[10] = Math.cos(angle) * sz;
    a[5] = .82 + random() * .43;
    a[12] = i ? random() * 106 - 53 : 0; a[13] = i ? random() * 4 : 0; a[14] = i ? random() * 106 - 53 : 0;
    return { a, kind:kinds[i % kinds.length] };
  });
  const walk = Array.from({length:1100}, (_, i) => ({
    x:10 * Math.sin(i * .015), z:7 * Math.sin(i * .024), y:.1 + Math.sin(i * .03) * 1.4 + 1.4,
  }));
  const decks = modules.map(m => {
    const d = m.createStreetDecks(() => undefined, []);
    const sheets = models.map(({kind}) => m.streetCovers.get(kind));
    assert.ok(sheets.every(Boolean), 'Both checkouts must have the same roof profiles');
    function place(count) {
      d.clear();
      for (let i = 0; i < count; i++) d.cover(models[i].a, 0, false, null, sheets[i]);
    }
    return { d, place };
  });
  function run({d, place}, count, mode, repeats, trace) {
    place(count);
    const p = {x:0, y:0, z:0};
    let sum = 0;
    for (let r = 0; r < repeats; r++) for (let i = 0; i < walk.length; i++) {
      const {x,y,z} = walk[i];
      if (mode === 'refresh' && i % 24 === 0) place(count);
      if (mode === 'grip') {
        const l = d.lip({x,y,z}, .6, .8, .92);
        trace?.push(l?.edge, l?.rise, l?.now());
        sum += l?.edge || 0;
        continue;
      }
      p.x = x; p.y = y; p.z = z;
      d.slide(p, x - .057, z - .074, .26);
      const left = d.top(p.x, p.z, y + .26), right = d.top(p.x + .1, p.z - .09, y + .2);
      const ceiling = d.ceil(x, z, y, y + 1.7);
      trace?.push(p.x, p.z, left, right, ceiling);
      sum += p.x + p.z + (Number.isFinite(left) ? left : 0) + (Number.isFinite(right) ? right : 0)
        + (Number.isFinite(ceiling) ? ceiling : 0);
    }
    return sum;
  }
  console.log('Median microseconds per sample / 표본당 중앙값 (µs), 2 warmups, 7 measured');
  console.log('covers mode ' + (base ? 'base current' : 'current'));
  for (const n of [2,4,8,16,36,96]) for (const mode of ['steps','refresh','grip']) {
    const repeats = mode === 'grip' ? Math.max(2, Math.floor(160 / n)) : Math.max(6, Math.floor(530 / n));
    const trace = decks.map(d => { const values = []; run(d, n, mode, 1, values); return values; });
    if (base) assert.deepEqual(trace[1], trace[0], 'Contact mismatch for ' + n + ' covers, ' + mode);
    const times = decks.map(() => []), sums = [];
    for (let round = 0; round < 9; round++) {
      for (let j = 0; j < decks.length; j++) {
        const k = (j + round) % decks.length, start = performance.now();
        sums[k] = run(decks[k], n, mode, repeats);
        if (round >= 2) times[k].push((performance.now() - start) * 1000 / (walk.length * repeats));
      }
      if (base) assert.equal(sums[1], sums[0]);
    }
    console.log(n, mode, ...times.map(a => a.sort((x,y) => x-y)[3].toFixed(3)));
  }
}
