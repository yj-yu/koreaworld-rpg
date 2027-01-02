// Nationwide heritage layer: the registers read into sites, tiles that stay small, placing on open ground, notice boards, and one build of
// every kind through the module that the nature system loads. The kinds themselves are tested in heritage-kr-*.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sculpt } from '../public/nature/kit.js';
import { classify } from '../scripts/heritage-kr/classify.mjs';
import { readCsv } from '../scripts/heritage-kr/csv.mjs';
import { catalogue, tileReader } from '../public/heritage-kr/tiles.js';
import { downhill, frame, lowest, slope, stand, toWay } from '../public/heritage-kr/place.js';
import { lines } from '../public/heritage-kr/board.js';
import { KINDS } from '../public/heritage-kr/kinds.js';
import * as layer from '../public/heritage-kr/index.js';
import { plantCrowns, treeMatrix } from '../public/heritage-kr/trees/crowns.js';

const DATA = 'public/data/heritage-kr/', J = f => JSON.parse(fs.readFileSync('public/data/' + f, 'utf8'));
const finish = g => { let r; do r = g.next(); while (!r.done); return r.value; };

{ // names say what stands there; works kept indoors and living traditions have no place outdoors
  const of = (name, group = '보물') => classify(name, group);
  for (const [name, kind, n] of [['충주 미륵리 오층석탑', 'pagoda', 5], ['정선 정암사 수마노탑', 'pagoda', 0], ['안동 조탑리 오층전탑', 'brickpagoda', 5], ['여주 고달사지 승탑', 'stupa', 0], ['화순 쌍봉사 철감선사탑비', 'stele', 0],
    ['보은 법주사 쌍사자 석등', 'lantern', 0], ['청주 용두사지 철당간', 'flagpole', 0], ['괴산 삼방리 마애여래좌상', 'cliff', 0], ['고흥용산리석조보살좌상', 'buddha', 0], ['통영 문화동 벅수', 'guardian', 0], ['옥천 석탄리 선돌', 'menhir', 0],
    ['고창 죽림리 지석묘군', 'dolmen', 0], ['남해 설흘산 봉수대', 'beacon', 0], ['청도 석빙고', 'icehouse', 0], ['진주향교', 'school', 0], ['보은 삼년산성', 'wall', 0], ['함양군자정', 'pavilion', 0], ['진천 김덕숭 효자각', 'gate', 0]]) {
    const c = of(name); assert.ok(c, name); assert.equal(c.kind, kind, name); assert.equal(c.n, n, name);
  }
  for (const name of ['안심사소장동종', '이운룡장군영정', '심지백 개국원종공신녹권', '의병장 김도현 칼', '사천 백천사 아미타후불탱', '김선치의 벼루']) assert.equal(of(name), null, name);
  assert.equal(of('강릉단오제', '국가무형유산'), null);
  const quoted = '/tmp/heritage-quoted.csv'; fs.writeFileSync(quoted, 'a,b\n"x, ""y""",2\n'); assert.deepEqual(readCsv(quoted), [{ a: 'x, "y"', b: '2' }]); fs.rmSync(quoted);
}

const index = J('heritage-kr/index.json'), files = fs.readdirSync(DATA).filter(f => f !== 'index.json');
{ // every tile is listed, small, inside the country, and its rows are whole
  assert.deepEqual(files.sort(), [...index.s.map(k => `s_${k}.json`), ...index.t.map(k => `t_${k}.json`)].sort());
  let sites = 0, trees = 0; const seoul = J('korea-atlas.json') && [[-13000, 16500], [-15500, 15000]];
  for (const f of files) {
    const bytes = fs.statSync(DATA + f).size, rows = J('heritage-kr/' + f), [tx, tz] = f.slice(2, -5).split('_').map(Number);
    assert.ok(bytes < 12000, `${f}: ${bytes} bytes for one tile`);
    assert.ok(!/[\u2013\u2014\u00b7]/.test(fs.readFileSync(DATA + f, 'utf8')), f + ': punctuation');
    for (const r of rows) {
      assert.ok(r[1] >= 0 && r[1] <= index.tile && r[2] >= 0 && r[2] <= index.tile, f);
      if (f[0] === 's') { sites++; assert.ok(KINDS[index.kinds[r[0]]] && r[3] && index.classes[r[4]], `${f}: ${r}`); } else { trees++; assert.ok(index.forms[r[0]] && r[6] >= 1 && r[6] <= 9 && r[7] && (r[4] === 0 || r[4] >= 60 && r[4] <= 1450), `${f}: ${r}`); }
    }
    assert.ok(tx > -30 && tx < 30 && tz > -12 && tz < 36 && seoul, f);
  }
  assert.ok(sites > 5500 && trees > 8000, `${sites} sites, ${trees} trees`);
  console.log(`[PASS] heritage tiles: ${sites} sites and ${trees} old trees in ${files.length} tiles`);
}

const H = (x, z) => 40 - z * .08 + Math.sin(x / 11);
const world = over => ({ H, cover: () => 1, free: () => true, road: () => null, bare: true, winter: true, low: false, json: async f => J(f), ...over });
{ // placing: the point itself when it is open, else the nearest open ground, nothing when there is none
  assert.deepEqual(finish(stand(world(), 5, 6, 2, 20)), [5, 6]);
  const beyond = finish(stand(world({ free: x => x > 14 }), 5, 6, 2, 30)); assert.ok(beyond[0] > 14 && Math.hypot(beyond[0] - 5, beyond[1] - 6) < 16, String(beyond));
  assert.equal(finish(stand(world({ free: () => false }), 5, 6, 2, 30)), null);
  const lot = finish(stand(world({ cover: x => x < 20 ? 14 : x < 24 ? 18 : 1 }), 5, 6, 2, 30)); assert.ok(lot[0] >= 26, 'clear of the car park');
  assert.equal(finish(stand(world({ H: x => x * 3 }), 5, 6, 2, 12, 1)), null, 'too steep everywhere');
  assert.ok(Math.abs(downhill(world({ H: x => -x }), 0, 0) - Math.PI / 2) < 1e-6 && downhill(world({ H: () => 3 }), 0, 0) === 0);
  const way = { pts: [[-20, 10], [20, 10]], w: 4 }; assert.ok(Math.abs(toWay(world({ road: () => ({ way, d: 8 }) }), 0, 0)) < 1e-6);
  assert.ok(lowest(world(), 0, 0, 6, 6, .7) <= H(0, 0) && slope(world({ H: x => x }), 0, 0, 2) === 4);
  const F = frame(world(), 10, 20, Math.PI / 2, 0), [x, z] = F.at(0, 3); assert.ok(Math.abs(x - 13) < 1e-9 && Math.abs(z - 20) < 1e-9, 'front of the frame');
}
{ // boards break a long name at a space
  assert.deepEqual(lines('청도 석빙고'), ['청도 석빙고']);
  const two = lines('사천 세종대왕자태실지와 단종태실지'); assert.equal(two.length, 2); assert.equal(two.join(' '), '사천 세종대왕자태실지와 단종태실지');
}
{ // the reader keeps few tiles on a long drive and gives the same objects again
  const env = world(), reader = tileReader(await catalogue(env), 's', (row, x, z, k) => ({ k, x, z, r: 2 })), start = index.s[0].split('_').map(v => (+v + .5) * index.tile);
  reader.near(env, ...start, 9000, []); await Promise.all([...reader.held.values()].map(s => s.ready));
  const once = reader.near(env, ...start, 9000, []), again = reader.near(env, ...start, 9000, []); assert.ok(once.length && once[0] === again[0]);
  for (const key of index.s) reader.near(env, ...key.split('_').map(v => (+v + .5) * index.tile), 100, []);
  assert.ok(reader.held.size <= 8, `${reader.held.size} tiles kept`);
}
{ // the module: each kind once, through load, sites and build
  const env = world(), D = await layer.load(env), seen = new Map(), most = {};
  for (const key of index.s) {
    if (seen.size === index.kinds.length) break;
    const [x, z] = key.split('_').map(v => (+v + .5) * index.tile);
    layer.sites(D, x, z, 11400, env); await Promise.all([...D.reader.held.values()].map(s => s.ready));
    layer.sites(D, x, z, 11400, env); for (let i = 0; i < 40 && [...D.makers.values()].includes(undefined); i++) await new Promise(r => setTimeout(r, 5));
    for (const s of layer.sites(D, x, z, 11400, env)) if (!seen.has(s.kind)) seen.set(s.kind, s);
  }
  for (const [kind, s] of seen) {
    const words = [], out = { far: sculpt(), near: sculpt(), text(...a) { words.push(a); }, solid(...a) { assert.ok(a.every(Number.isFinite), kind); }, path() {}, crown() {} };
    finish(layer.build(s, env, out)); most[kind] = out.far.tris + out.near.tris;
    assert.ok(words.some(w => s.name.startsWith(w[0])), `${kind}: the board carries the name`);
    for (const g of [out.far.done(), out.near.done()]) assert.ok(g.p.every(Number.isFinite), kind);
  }
  for (const kind of index.kinds) assert.ok(seen.has(kind), kind + ' never came up');
  assert.ok(Math.max(...Object.values(most)) <= 3300, JSON.stringify(most));
  console.log('[PASS] heritage kinds built through the module:', JSON.stringify(most));
}
{ // crowns: height, width and lean of a tree matrix, one planting for each pool, and the way back
  const m = treeMatrix(['zelk', 1, 2, 3, 10, .5, 0, .1, 0]); assert.deepEqual([m[0], m[5], m[4], m[12], m[13], m[14]], [5, 10, 1, 1, 2, 3]);
  let up = 0; const streamer = { addTrees(pool, mats, bounds) { assert.ok(mats.length % 16 === 0 && bounds.every(Number.isFinite) && bounds[3] > 5); up++; return () => up--; } };
  const free = plantCrowns(streamer, [['zelk', 0, 0, 0, 12, 1, 0, 0, 0], ['pine', 4, 0, 0, 9, 1, 1, 0, 0], ['zelk', 2, 0, 0, 8]]); assert.equal(up, 2); free.forEach(f => f()); assert.equal(up, 0); assert.deepEqual(plantCrowns(null, [[]]), []);
}
console.log('[PASS] nationwide heritage layer');
