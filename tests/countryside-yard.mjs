// Farmyards: a free way to the house, things that do not stand in each other, the right things at the right time in the right province, solid shapes
import assert from 'node:assert/strict';
import { sculpt } from '../public/nature/kit.js';
import * as yard from '../public/countryside/yard/index.js';
import { KINDS, WAY, layYard } from '../public/countryside/yard/layout.js';
import { JARS, on, regionOf } from '../public/countryside/yard/regions.js';
import { crop, firewood, hangs, kimjang, persimmons, spread, sunny } from '../public/countryside/yard/seasons.js';
import { jar, setJars, terrace } from '../public/countryside/yard/jars.js';
import { wash } from '../public/countryside/yard/laundry.js';
import { tray, wheel } from '../public/countryside/yard/parts.js';
import { handcart, tiller, wheelbarrow } from '../public/countryside/yard/machines.js';
import { boiler, gas, kennel, tap, woodpile } from '../public/countryside/yard/stores.js';
import { frame } from '../public/countryside/yard/drying.js';
import { patch, persimmon } from '../public/countryside/yard/garden.js';
import { buildSite, checkSite, outward, testEnv, villagesAt } from './lib/countryside.mjs';

const TOWNS = {
  yangpyeong: { sido: '경기', county: '양평군' },
  hongcheon: { sido: '강원', county: '홍천군' },
  sangju: { sido: '경북', county: '상주시' },
  uiseong: { sido: '경북', county: '의성군' },
  namhae: { sido: '경남', county: '남해군' },
  haenam: { sido: '전남', county: '해남군' },
  jeju: { sido: '제주', county: '서귀포시' },
};
const yards = Array.from({ length: 900 }, (_, i) => ({ x: i * 37 - 9000, z: 41000 + i * 53, yaw: i, half: [3.5, 2.75, 2][i % 3] }));

// ---- plan ----

{
  const seen = {};
  for (const town of Object.values(TOWNS)) {
    const looks = new Set();
    for (const y of yards) {
      const things = layYard(y, town);
      looks.add(things.map(t => t.kind + t.x.toFixed(1) + t.z.toFixed(1)).join());
      const boxes = things.map(t => ({ x0: t.x - t.d / 2, x1: t.x + t.d / 2, z0: t.z - t.l / 2, z1: t.z + t.l / 2 }));
      for (const [i, a] of boxes.entries()) {
        seen[things[i].kind] = (seen[things[i].kind] || 0) + 1;
        assert(Math.min(Math.abs(a.x0), Math.abs(a.x1)) >= WAY - 1e-9 && a.x0 * a.x1 > 0, `${things[i].kind} in the way`);
        assert(Math.max(-a.x0, a.x1) <= y.half + 1e-9 && a.z0 >= -y.half && a.z1 <= y.half, `${things[i].kind} outside the yard`);
        for (const b of boxes.slice(0, i)) assert(a.x1 <= b.x0 || b.x1 <= a.x0 || a.z1 < b.z0 - .1 || b.z1 < a.z0 - .1, 'two things in one place');
      }
    }
    assert(looks.size > yards.length * .6, `only ${looks.size} different yards of ${yards.length}`);
  }
  for (const kind of Object.keys(KINDS)) assert(seen[kind] > 60, `${kind} is hardly ever there: ${seen[kind]}`);
}
const having = (kind, town) => yards.filter(y => layYard(y, town).some(t => t.kind === kind)).length;
assert.equal(having('tree', TOWNS.hongcheon), 0, 'no persimmons in the cold inland of Gangwon');
assert(having('tree', TOWNS.sangju) > having('tree', TOWNS.jeju) * 2);
assert(having('wood', TOWNS.hongcheon) > having('wood', TOWNS.jeju) * 3);
assert.equal(having('boiler', TOWNS.jeju), 0);

// ---- year ----

const regions = Object.fromEntries(Object.entries(TOWNS).map(([k, t]) => [k, regionOf(t)]));
const hung = (region, day) => new Set(Array.from({ length: 50 }, (_, i) => hangs(day, regions[region], i / 50)));
const sees = (region, m, d, what) => hung(region, on(m, d)).has(what);
assert(sees('sangju', 11, 20, 'gotgam') && sees('sangju', 12, 26, 'gotgam') && !sees('sangju', 9, 20, 'gotgam') && !sees('sangju', 3, 1, 'gotgam'));
assert(!sees('uiseong', 11, 20, 'gotgam'));
assert(sees('namhae', 5, 28, 'garlic') && !sees('uiseong', 5, 28, 'garlic'), 'garlic of the south comes first');
assert(sees('uiseong', 6, 25, 'garlic') && !sees('uiseong', 10, 1, 'garlic'));
assert(sees('hongcheon', 9, 10, 'corn') && !sees('haenam', 9, 10, 'corn'));
for (const r of Object.keys(regions)) {
  assert(!sees(r, 7, 30, 'meju') && !sees(r, 7, 30, 'siraegi') && !sees(r, 5, 1, 'siraegi'), r);
  assert(r === 'sangju' || (sees(r, 1, 20, 'meju') && sees(r, 1, 20, 'siraegi')), r);
}
assert.equal(spread(on(9, 1), .2), 'pepper');
assert(spread(on(7, 1), .2) === null && spread(on(1, 15), .1) === null);
assert(sunny(on(8, 1), 17) && !sunny(on(12, 26), 17) && !sunny(on(8, 1), 21) && !sunny(on(8, 1), 5));
const busy = (region, day) => Array.from({ length: 70 }, (_, i) => kimjang(day, regions[region], i / 70)).filter(Boolean).length;
assert(busy('hongcheon', on(11, 20)) > 20 && busy('haenam', on(11, 20)) === 0 && busy('haenam', on(12, 15)) > 20);
assert(Object.keys(regions).every(r => busy(r, on(10, 1)) === 0 && busy(r, on(2, 1)) === 0));
const beds = (region, day) => new Set(Array.from({ length: 50 }, (_, i) => crop(day, regions[region], i / 50)));
assert(beds('yangpyeong', on(7, 1)).has('pepper') && !beds('yangpyeong', on(1, 10)).has('pepper') && !beds('yangpyeong', on(4, 10)).has('pepper'));
assert(beds('yangpyeong', on(11, 1)).has('cabbage') && !beds('yangpyeong', on(12, 5)).has('cabbage') && beds('haenam', on(12, 5)).has('cabbage'));
assert(beds('haenam', on(1, 20)).has('garlic') && !beds('hongcheon', on(1, 20)).has('garlic'));
assert(persimmons(on(10, 20)) === 1 && persimmons(on(12, 1)) > 0 && persimmons(on(12, 1)) < .5 && persimmons(on(6, 1)) === 0);
for (let d = 1; d < 366; d++) assert(Math.abs(firewood(d) - firewood(d - 1)) < .02 && firewood(d) >= .3 && firewood(d) <= 1, `firewood on day ${d}`);

// ---- shapes ----

/** Volume enclosed by the triangles, positive when they face outwards */
function volume(g) {
  let sum = 0;
  for (let i = 0; i < g.p.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = g.p.subarray(i, i + 9);
    sum += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
  }
  return sum / 6;
}
const shaped = draw => { const S = sculpt(); draw(S); return S.done(); };
const near = (a, b, share, what) => assert(Math.abs(a / b - 1) < share, `${what}: ${a} for ${b}`);
near(volume(shaped(S => wheel(S, 0, 0, 0, .3, .2, [0, 0, 0], 24))), Math.PI * .09 * .2, .05, 'wheel');
near(volume(shaped(S => tray(S, 0, 0, 0, 2, .5, 1, { t: .05, col: [0, 0, 0] }))), 2 * 1 * .5 - 1.9 * .9 * .45, .02, 'open box');

const slim = s => Math.max(...JARS[s].line.map(p => p[0]));
const mouth = s => JARS[s].line.at(-1)[0] / slim(s);
assert(slim('middle') < slim('west') && slim('west') < slim('south'), 'Gyeonggi slim, Gyeongsang round');
assert(mouth('south') < mouth('west') && mouth('west') < mouth('middle'));
assert(Math.max(...Object.keys(JARS).map(s => JARS[s].line[0][0])) === JARS.jeju.line[0][0], 'the foot is widest on Jeju');
for (const style of Object.keys(JARS)) {
  const g = shaped(S => jar(S, 0, 0, 0, 1, style, { sides: 12 }));
  assert(outward(g) > .99, style);
  const v = volume(g);
  assert(v > .25 && v < .75, `${style}: a jar of 1 m holds ${v} m3`);
  for (const l of [1.7, 2.2, 2.7]) {
    for (let seed = 0; seed < 40; seed++) {
      const set = setJars(l, 1.35, style, seed).map(p => ({ ...p, r: p.h * slim(style) }));
      assert(set.length >= 4, `${set.length} jars`);
      for (const [i, a] of set.entries()) {
        assert(Math.abs(a.u) + a.r < l / 2 && Math.abs(a.v) + a.r < 1.35 / 2, 'on the base');
        assert(a.h > .2 && a.h < 1.1, `jar of ${a.h} m`);
        for (const b of set.slice(0, i)) assert(Math.hypot(a.u - b.u, a.v - b.v) > a.r + b.r - .005, `${style}: jars in each other`);
      }
    }
  }
}

for (let day = 0; day < 40; day++) {
  const line = wash(3.1, 5, day);
  assert(line.length >= 4 && line.filter(p => p.kind === 'blanket').length < 2);
  for (const p of line) assert(Math.abs(p.u) + p.w / 2 < 1.55);
  for (const v of new Set(line.map(p => p.v))) {
    const row = line.filter(p => p.v === v);
    row.slice(1).forEach((p, i) => assert(p.u - p.w / 2 > row[i].u + row[i].w / 2, 'clothes over each other'));
  }
}

// every thing alone on flat ground: stays on its place, stands on the ground, keeps to the triangles the plan counts with
const DAYS = [on(1, 15), on(4, 20), on(6, 20), on(8, 1), on(9, 20), on(10, 25), on(11, 21), on(12, 15)];
const alone = {
  jars: terrace, frame, boiler, gas, patch, tap, tiller, cart: handcart, barrow: wheelbarrow, wood: woodpile, dog: kennel, tree: persimmon,
};
for (const [kind, shape] of Object.entries(alone)) {
  const K = KINDS[kind];
  const most = [0, 0];
  for (const region of Object.values(regions)) {
    for (const day of DAYS) {
      for (let q = 0; q < 12; q++) {
        const t = { kind, l: Array.isArray(K.l) ? K.l[q % 2] : K.l, d: K.d, draw: (q + .5) / 12 };
        const at = { x: 0, y: 0, z: 0, yaw: 0, world: (u, v) => [u, v], ground: () => 0 };
        const out = { far: sculpt(), near: sculpt(), solids: [], solid(...a) { this.solids.push(a); } };
        shape(out, at, t, { region, day, bare: day > 320 || day < 95, winter: day > 333, load: hangs(day, region, t.draw), full: firewood(day), heap: true, cargo: 'sacks' });
        most[0] = Math.max(most[0], out.far.tris);
        most[1] = Math.max(most[1], out.near.tris);
        const [reach, over] = kind === 'tree' ? [2.2, 2.2] : [t.l / 2 + .06, t.d / 2 + .1];
        let foot = 9;
        for (const S of [out.far, out.near]) {
          const { p } = S.done();
          for (let i = 0; i < p.length; i += 3) {
            assert(Math.abs(p[i]) < reach && Math.abs(p[i + 2]) < over, `${kind} on ${day}: ${p[i].toFixed(2)}, ${p[i + 2].toFixed(2)} beyond ${reach}, ${over}`);
            foot = Math.min(foot, p[i + 1]);
          }
        }
        assert(foot < .01 && foot > -.25, `${kind}: its foot is at ${foot}`);
        if (kind !== 'patch') assert(out.solids.length, `${kind} can be walked through`);
        for (const [x, z, r] of out.solids) assert(Math.abs(x) + r <= t.l / 2 + .01 && Math.abs(z) + r <= t.d / 2 + .01, `${kind}: solid beyond its place`);
      }
    }
  }
  if (process.argv[2]) console.log(kind, most);
  assert(process.argv[2] || most[0] <= K.far && most[1] <= K.near, `${kind}: ${most} triangles, planned ${K.far}, ${K.near}`);
}

// ---- real villages ----

const PLACES = { sangju: [36.45, 128.1], haenam: [34.55, 126.6], jeju: [33.3, 126.7], hongcheon: [37.69, 127.89] };
for (const [name, [lat, lon]] of Object.entries(PLACES)) {
  let most = [0, 0];
  for (const [day, hour] of [[on(9, 5), 13], [on(11, 21), 12], [on(12, 26), 11], [on(6, 20), 14]]) {
    const env = await testEnv({ day, hour, bare: day > 320, winter: day > 333 });
    const villages = (await villagesAt(env, lat, lon)).slice(0, 8);
    assert(villages.length > 2, `no village near ${name}`);
    for (const v of villages) {
      const list = yard.sites(null, v.x, v.z, yard.R + 40, env);
      assert.deepEqual(list.map(s => s.k), yard.sites(null, v.x, v.z, yard.R + 40, env).map(s => s.k));
      assert.equal(new Set(list.map(s => s.k)).size, list.length);
      for (const s of list) {
        const { tris, solids } = checkSite(yard, s, env, { high: 6 });
        most = most.map((n, i) => Math.max(n, tris[i]));
        // the way to the house: no solid within half a metre of it
        for (const [x, z, r] of solids) {
          const across = Math.cos(s.yard.yaw) * (x - s.x) - Math.sin(s.yard.yaw) * (z - s.z);
          assert(Math.abs(across) - r > .5, `${s.k}: the way is blocked`);
        }
      }
    }
  }
  console.log(`     ${name}: at most ${most} triangles`);
}

{
  const [lat, lon] = PLACES.haenam;
  const at = async over => {
    const env = await testEnv({ day: on(9, 5), hour: 13, ...over });
    const [v] = await villagesAt(env, lat, lon);
    return { env, list: yard.sites(null, v.x, v.z, 900, env) };
  };
  const sun = list => list.filter(s => s.k.startsWith(yard.follows)).length;
  const { list } = await at({});
  const yards = list.length - sun(list);
  assert(sun(list) > yards * .15 && sun(list) < yards, `things out in the sun in ${sun(list)} of ${yards} yards`);
  assert.equal(sun((await at({ hour: 22 })).list), 0, 'taken in at night');
  globalThis.__game = { weather: { mode: 'rain' } };
  assert.equal(sun((await at({})).list), 0, 'taken in when it rains');
  delete globalThis.__game;
  // nothing where the ground is taken or too steep
  for (const over of [{ free: () => false }, { H: x => x * .6 }]) {
    const { env, list } = await at(over);
    for (const s of list) assert.deepEqual(buildSite(yard, s, env).tris, [0, 0]);
  }
}
console.log('[OK] farmyards');
