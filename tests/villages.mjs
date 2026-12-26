// Villages: certain names only, things of the season, and on real map tiles of every province nothing on a road, in a house, in a field or in water
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sculpt } from '../public/nature/kit.js';
import { regionAt } from '../public/nature/farmland-plan.js';
import * as shapes from '../public/villages/hamlet-shapes.js';
import { R, follows, sites } from '../public/villages/index.js';
import { villageName } from '../public/villages/names.js';
import { planVillage, villagesOf } from '../public/villages/plan.js';
import { dried, fire, hanging, hung, woodShare } from '../public/villages/season.js';
import { cellOf, xz } from '../scripts/lib/korea-cells.mjs';
import { mapWorld, stopsOf, wallD } from '../scripts/lib/village-world.mjs';

// ---- names ----
for (const [stop, name] of [
  ['신기마을', '신기마을'], ['용두2리', '용두2리'], ['한천리마을회관', '한천리'], ['용정마을회관', '용정마을'], ['지동경로당', '지동마을'], ['당리마을입구', '당리마을'],
  ['석적3리 마을회관', '석적3리'], ['대한리경로당(경산방향)', '대한리'],
  ['웅담리', '웅담리'], ['주유소사거리', ''], ['송림오거리', ''], ['농협로타리', ''], ['파인밸리', ''], ['초지', ''], ['봉림교', ''], ['새마을', ''], ['전원마을', ''], ['중앙초등학교', ''],
]) assert.equal(villageName(stop), name, stop);

// ---- season ----
const WINTER = 355;
assert(hanging(WINTER, '상주시', 36.4).persimmon > hanging(WINTER, '나주시', 35).persimmon);
assert.equal(hanging(WINTER, '철원군', 38.2).persimmon, 0, 'too cold for persimmons');
assert(hanging(WINTER, '양구군', 38.1).greens > .4);
assert(Object.values(hanging(200, '상주시', 36.4)).every(v => v === 0), 'nothing hangs in July');
assert.equal(hung(.99, hanging(WINTER, '상주시', 36.4)), '');
assert(dried(291) === 0 && dried(330) > .5 && dried(10) === 1);
assert(fire(19, -5, WINTER) === 1 && fire(13, -5, WINTER) < .2 && fire(19, 15, 200) === 0 && fire(19, null, 200) === 0);
assert(Math.abs(woodShare('나주시') - .043) < 1e-9);

// ---- real tiles, round towns of every province but Seoul, Daejeon, Gwangju and Jeju ----
const counties = JSON.parse(readFileSync('public/data/nature/farmland.json', 'utf8'));
const AT = {
  경기: [[37.28, 127.44], [37.0, 127.27], [38.03, 127.07]], 인천: [[37.7, 126.45]], 강원: [[37.49, 127.99], [38.1, 127.99], [37.38, 128.66]], 충북: [[36.17, 127.78], [36.49, 127.73]],
  충남: [[36.45, 126.8], [36.68, 126.85]], 세종: [[36.6, 127.25]], 전북: [[35.65, 127.52], [35.8, 126.88]], 전남: [[35.0, 126.71], [34.64, 126.77], [35.28, 127.29]],
  경북: [[36.41, 128.16], [36.35, 128.7], [36.57, 129.1]], 대구: [[36.24, 128.57]], 경남: [[35.52, 127.73], [35.4, 128.26], [35.0, 128.32]], 울산: [[35.62, 129.13]], 부산: [[35.32, 129.18]],
};
const NEED = { stone: 1.14, hexagon: 2.89, square: 2.89, shade: 3.39, platform: 1.44, persimmon: .34, meju: .34, greens: .34, stove: .34 };
const kinds = {};
let villages = 0;
let most = 0;
for (const [province, towns] of Object.entries(AT)) {
  let here = 0;
  for (const [lat, lon] of towns) {
    const [tx, tz] = xz(lon, lat);
    let n = 0;
    for (const v of villagesOf(stopsOf(Math.floor(tx / 16000), Math.floor(tz / 16000)))) {
      if (n >= 14) break;
      const county = regionAt(counties, v.x, v.z)?.name;
      if (!county) continue;
      const g = planVillage(mapWorld, v, { county, shares: hanging(WINTER, county, lat) });
      let r;
      do r = g.next(); while (!r.done);
      if (!r.value.length) continue;
      n++;
      here++;
      // counted anew on a square grid: fields near, houses thin, no town
      let field = 0;
      for (let a = -300; a <= 300; a += 60) for (let b = -300; b <= 300; b += 60) if (mapWorld.cover(v.x + a, v.z + b) === 11) field++;
      const around = mapWorld.houses(v.x, v.z, 200);
      assert(field >= 121 * .1, `${v.name}, ${province}: only ${field} of 121 points are farmland`);
      assert(around.length <= 61 && around.every(h => h.tall < 14), `${v.name}, ${province}: a town, ${around.length} buildings`);
      let tris = 0;
      for (const o of r.value) {
        kinds[o.kind] = (kinds[o.kind] || 0) + 1;
        // measured again without the rules of the plan
        const where = `${o.kind} of ${v.name}, ${province} at ${o.x.toFixed(0)}, ${o.z.toFixed(0)}`;
        const need = NEED[o.kind];
        assert((mapWorld.road(o.x, o.z, 9)?.d ?? 9) >= need, `on a road: ${where}`);
        assert(![3, 9, 10, 11].includes(mapWorld.cover(o.x, o.z)), `in a field or in water: ${where}`);
        for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) for (const P of cellOf(Math.floor((o.x - 40) / 500) + a, Math.floor((o.z - 40) / 500) + b).b) assert(wallD(o.x, o.z, P) >= need, `in a house: ${where}`);
        assert(Math.hypot(o.x - v.x, o.z - v.z) < 260);
        if (o.kind === 'stone') assert.equal(o.name, villageName(o.name));
        const out = { far: sculpt(), near: sculpt(), solid() {}, text() {} };
        if (o.kind === 'stone') shapes.stone(o, out, 0, 5);
        else if (o.kind === 'hexagon' || o.kind === 'square') shapes.pavilion(o, out, 0, o.kind === 'square' ? 4 : 6);
        else if (o.kind === 'platform') shapes.platform(o, out, 0, true);
        else if (o.kind === 'stove') shapes.stove(o, out, 0, 5);
        else if (o.kind !== 'shade') shapes.rack(o, out, 0, 5, .5);
        assert(out.far.tris <= 700 && out.near.tris <= 3400, `${o.kind}: ${out.far.tris} and ${out.near.tris} triangles`);
        tris += out.far.tris;
      }
      most = Math.max(most, tris);
      // things do not stand in each other
      r.value.forEach((a, i) => r.value.slice(i + 1).forEach(b => {
        if (![a.kind, b.kind].includes('shade')) assert(Math.hypot(a.x - b.x, a.z - b.z) > 1.4, `${a.kind} and ${b.kind} at ${v.name}`);
      }));
    }
  }
  assert(here > 0, `no village in ${province}`);
  villages += here;
}
for (const kind in NEED) assert(kinds[kind] > 0, `${kind} is never used`);
assert(kinds.stone > villages * .5, `${kinds.stone} stones in ${villages} villages`);
// lone stops in the middle of towns and at factories have none, whatever their name
for (const [town, lat, lon] of [['상주', 36.411, 128.159], ['나주', 35.016, 126.711], ['남원', 35.416, 127.39], ['영주', 36.806, 128.624], ['마공리', 36.3141, 128.1308], ['춘천', 37.881, 127.73]]) {
  const [x, z] = xz(lon, lat);
  const g = planVillage(mapWorld, { x, z, tx: 1, tz: 0, name: '시험마을' }, { county: '상주시', shares: hanging(WINTER, '상주시', 36.4) });
  let r;
  do r = g.next(); while (!r.done);
  assert.equal(r.value.length, 0, `${town} is a town`);
}
// the same place lays out the same way
const [s0] = villagesOf(stopsOf(...xz(128.16, 36.41).map(v => Math.floor(v / 16000))));
const again = () => { const g = planVillage(mapWorld, s0, { county: '상주시', shares: hanging(WINTER, '상주시', 36.4) }); let r; do r = g.next(); while (!r.done); return r.value; };
assert.deepEqual(again(), again());

assert(follows, 'the list of public/nature only drops sites with a prefix');

// ---- nothing in Seoul and on Jeju, not even a request ----
const env = { json() { throw Error('asked'); } };
assert.equal(sites(null, 500, 500, R, env).length + sites(null, 0, 45e4, R, env).length, 0);
console.log(`[OK] ${villages} villages in ${Object.keys(AT).length} provinces: ${JSON.stringify(kinds)}, at most ${most} triangles of a village from afar`);
