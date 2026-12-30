// Single things of streets and parks outside Seoul: the rules of the bake on made up places, their light, and every form built on level and rough ground
import assert from 'node:assert/strict';
import { packPoints } from '../public/grounds/format.js';
import { KINDS, NOTE, decodeThing, packThing } from '../public/grounds/points/format.js';
import * as lamps from '../public/grounds/points/lamps.js';
import { dark, litBy, rowOf, shine } from '../public/grounds/points/light.js';
import * as theme from '../public/grounds/points/theme.js';
import { placer } from '../scripts/lib/grounds/standing/across.mjs';
import { abroad } from '../scripts/lib/grounds/points/place.mjs';
import { toWay, turned, yawOf } from '../scripts/lib/grounds/points/turn.mjs';
import { wordsOf } from '../scripts/lib/grounds/points/words.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';
import { LANDS, withSolids } from './lib/grounds-shapes.mjs';

const near = (a, b, e = 1e-6) => assert(Math.abs(a - b) <= e, `${a} is not ${b}`);

// ---- rules ----

const looks = yaw => placer(0, 0, yaw)(0, 1);
for (const [degrees, x, z] of [[0, 0, -1], [90, 1, 0], [180, 0, 1], [270, -1, 0]]) looks(yawOf(degrees)).forEach((v, i) => near(v, [x, z][i]));
{
  const seed = () => .3;
  const [x, z] = looks(toWay({ x: 5, z: 5, way: { x: 3, z: -4 }, seed }));
  near(x, .6);
  near(z, -.8);
  const [a, b] = looks(toWay({ x: 5, z: 5, way: { x: 0, z: 0, ux: 1, uz: 0 }, seed }));
  near(a, 0);
  near(Math.abs(b), 1); // on its way: across it
  assert.equal(turned({ tags: { direction: '30;210' }, seed }).told, true);
  assert.equal(turned({ tags: { direction: '0-360' }, x: 0, z: 0, seed }).told, false);
}
assert.deepEqual(['포대능선 0.5km / 원도봉탐방지원센터 1.7km', '이정표', '김대중 대통령 생가 안내도', '에일린에뜰1단지정문', '番岳園地入口', 'Hiking Map', '등산로 위험경고 표지판', '하남위례길', undefined].map(wordsOf),
  ['포대능선 0.5km / 원도봉탐방지원센터 1.7km', '', '', '', '', '', '', '하남위례길', '']);
assert.deepEqual([[129.33, 34.4], [129.5, 33.35], [129.03, 35.1], [126.56, 33.25], [127.3, 34.03], [130.86, 37.5]].map(p => abroad(...xz(...p))), [true, true, false, false, false, false]);

// ---- forms ----

const [X, Z] = [1500, 2500]; // near the middle of the world: the plain numbers of a shape are 32 bits wide
const SIZES = {
  bench: [[1.7, .6, .45], [.8, .6, .45], [6, .6, .45]], stool: [[1.7, .45, .45], [6, .45, .45]], block: [[1.5, .45, .45], [9, 1.2, .45]], round: [[1.6, 1.6, .45], [5, 5, .45]], strip: [[21, .45, .45]],
  guide: [[.3, .3, 2.3]], board: [[1.5, .5, 2]], map: [[2, .7, 2.3]], heritage: [[1.3, .5, 1.5]], nature: [[.9, .5, .95]], trail: [[1.4, .5, 2.2]], marker: [[.2, .2, 1.3]],
  steel: [[.8, .8, 1.5], [1.6, 1.6, 4], [5, 5, 11]], figure: [[1.6, 1.6, 2.4], [1.6, 1.6, 4.5]], bust: [[.8, .8, 1.8]], pillar: [[1.6, 1.6, 2.6], [5, 5, 11]], stone: [[1.2, .84, 1.4], [5, 3.5, 5]],
  relief: [[3.2, .7, 1.8], [5, .7, 3]], frames: [[1.6, 1.6, 2.2], [5, 5, 4]],
  lamp: [[.3, .3, 4], [.3, .3, 7], [.3, .3, 12]],
  bin: [[.6, .45, 1]], rack: [[1.5, 1.9, .8], [9, 1.9, .8]], charger: [[2.6, 6.4, 1.8], [10.4, 6.4, 1.8]], postbox: [[.5, .45, 1.35]], vending: [[1.1, .8, 1.85]], paystation: [[.5, .4, 1.6]],
};
const LINE = [[-8, -3], [0, -1], [7, 4]];
const ARMS = [[90], [10, 100, 190, 280]];
const most = {};
for (const [where, H] of Object.entries(LANDS)) {
  const env = await testEnv({ H });
  for (const kind of KINDS) {
    const own = withSolids(kind === 'lamp' ? lamps : theme);
    for (const [wide, deep, high] of SIZES[kind]) {
      for (let look = 0; look < 64; look += where === 'level' ? 1 : 5) {
        const more = kind === 'guide' ? ARMS[look % 2] : kind === 'strip' ? packPoints(LINE.map(([u, v]) => [X + u, Z + v]), X, Z) : [];
        const name = look % 2 && ['guide', 'board', 'map', 'heritage', 'trail'].includes(kind) ? '포대능선 0.5km / 원도봉탐방지원센터 1.7km' : '';
        const site = decodeThing([0, 0, ...packThing({ kind, yaw: kind === 'strip' ? 0 : look, wide, deep, high, look, more, name })], X, Z);
        assert.deepEqual([site.kind, site.wide, site.high, site.look, site.name], [kind, wide, high, look, name || undefined]);
        site.watch = look % 3 === 0;
        const label = `${kind} ${wide} m, look ${look}, ${where}`;
        const a = checkSite(own, site, env, { high: high + 2, deep: 5, far: kind === 'lamp' ? 39 : 450 });
        most[kind] = a.tris.map((n, i) => Math.max(n, most[kind]?.[i] || 0));
        assert(a.tris[0] > 0, `${label}: nothing there`);
        a.shapes.forEach((g, i) => assert(outward(g) > .995, `${label}: ${outward(g)} of ${i ? 'near' : 'far'} look out`));
        assert(own.colls.length + a.solids.length > 0, `${label}: one can walk through it`);
        if (name && kind !== 'trail') assert(a.texts.length > 0, `${label}: its name`);
      }
    }
  }
}

// ---- where the arms of a guidepost point, the season of the trail boards, and what gives way ----

const env = await testEnv({ H: LANDS.level });
const make = thing => decodeThing([0, 0, ...packThing({ wide: 1, deep: 1, high: 2, ...thing })], X, Z);
for (const degrees of [0, 60, 135, 250]) {
  const { shapes: [g] } = buildSite(withSolids(theme), make({ kind: 'guide', yaw: 1, high: 2.3, look: 1, more: [degrees] }), env);
  let tip = [0, 0, 0];
  for (let i = 0; i < g.p.length; i += 3) {
    const [x, z] = [g.p[i] - X, g.p[i + 2] - Z];
    if (Math.hypot(x, z) > tip[0]) tip = [Math.hypot(x, z), x, z];
  }
  near(tip[1] / tip[0], Math.cos(degrees * Math.PI / 180), .06);
  near(tip[2] / tip[0], Math.sin(degrees * Math.PI / 180), .06);
}
{
  const site = make({ kind: 'trail', look: 2 });
  const versions = [80, 200, 320].map(day => {
    theme.sites({ near: () => [site] }, X, Z, 100, { day });
    return [site.version, buildSite(withSolids(theme), site, env).texts[0][0]];
  });
  assert.deepEqual(versions, [[1, '산불조심'], [0, '탐방로 안내'], [1, '산불조심']]);
}
assert.deepEqual(buildSite(withSolids(theme), make({ kind: 'board' }), await testEnv({ free: () => false })).tris, [0, 0], 'it gives way to what stands there');

// ---- light ----

{
  const street = { lamps: [{ x: X + 60, z: Z }], lowLamps: [[{ hx: X, hz: Z + 8 }], undefined] };
  assert.deepEqual([litBy(X + 50, Z, 12, street), litBy(X, Z, 12, street), litBy(X, Z - 10, 12, street), litBy(X, Z, 12, undefined)], [true, true, false, false]);
  globalThis.__game = { streetlights: street };
  const [lane, park] = [make({ kind: 'lamp', high: 5.5, notes: NOTE.lane }), make({ kind: 'lamp', high: 4 })];
  assert.deepEqual(buildSite(withSolids(lamps), lane, env).tris, [0, 0], 'the game has a lamp beside it');
  assert(!lane.row);
  buildSite(withSolids(lamps), park, env);
  assert.deepEqual(park.row, rowOf(X, env.H(X, Z), Z, 4));
  const all = lamps.sites({ near: () => [lane, park, make({ kind: 'bin' })] }, X + 50, Z, 200);
  assert.deepEqual(all, [lane, park]);
  const rows = street.areaFronts.get('grounds-points');
  assert.deepEqual(rows, [park.row]);
  // as street-glow.js reads it: over its own foot, as high as the lamp
  near(rows[0][2] - 2.9, env.H(X, Z));
  near(2.4 * rows[0][9], 4);
  shine(all, X + 50, Z);
  assert.equal(street.areaFronts.get('grounds-points'), rows, 'nothing is written anew while nothing changes');
  shine(all, X + 900, Z);
  assert(!street.areaFronts.has('grounds-points'), 'too far');
  shine(all, X, Z);
  dark();
  assert(!street.areaFronts.has('grounds-points'));
  delete globalThis.__game;
}
console.log('[OK] single things: rules, forms and light; most triangles far and near:', JSON.stringify(most));
