// Real public workplaces for citizens outside Seoul: public/npc/civic-work-core.js, public/npc/civic-work.js,
// fed by public/lib/civic-kr-core.js and public/lib/civic-kr.js (tiles in public/data/civic-kr), hooked in public/npc/regional-citizen.js and public/npc/npc.js
//  1. core: nearest point over several kinds (radius, tie, missing kind)
//  2. rules: which jobs get a public workplace, and which are left alone
//  3. a real town: the Mokpo pool, built as the game builds it, moves its public workers onto real points and marks them estimated
//  4. fallback: no answer, a failed download or a point out of reach keeps the hashed workplace
//  5. budget: a lookup asks for no tile its circle does not touch, a whole town needs at most four, a second visit none
//  6. hook: the pool callback fires once per pool, npc.js loads the module lazily, the labels have English
// Run: node tests/civic-work.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { nearestAny, decodeTile, tilesAround, tileKey } from '../public/lib/civic-kr-core.js';
import * as civic from '../public/lib/civic-kr.js';
import { RULES, LABEL, ruleOf, plan, settle } from '../public/npc/civic-work-core.js';
import { upgrade } from '../public/npc/civic-work.js';
import { regionPool, regionPlaces, createRegionalCitizens } from '../public/npc/regional-citizen.js';
import { hashString } from '../public/npc/core.js';
import { SENIOR_JOB } from '../public/lib/kr-occupation.js';

const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const O = read('public/chunks/manifest.json').origin, atlas = read('public/data/korea-atlas.json');
const xz = (lat, lon) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz], ll = (x, z) => ({ lat: O.lat - z / O.kz, lon: O.lon + x / O.kx });
const asked = [];
const disk = f => { asked.push(f); return Promise.resolve(read('public/data/civic-kr/' + f)); };
civic.setSource(disk);

// 1. core
{
  const t = [decodeTile('0_0', { school: [100, 0, 900, 0], library: [100, 0, 50, 0], gu_office: [5, 5, 5] })];
  assert.deepEqual(nearestAny(t, ['school', 'library'], 0, 0, 1000), { x: 50, z: 0, d: 50, kind: 'library' });
  assert.equal(nearestAny(t, ['school', 'library'], 100, 0, 1000).kind, 'school', 'same distance: the kind named first');
  assert.equal(nearestAny(t, ['library', 'school'], 100, 0, 1000).kind, 'library');
  assert.equal(nearestAny(t, ['school'], 0, 0, 99), null, 'outside the radius');
  assert.equal(nearestAny(t, ['police', 'gu_office'], 0, 0, 1000), null, 'a kind without points, and a broken row');
  assert.equal(nearestAny([], ['school'], 0, 0), null);
  console.log('[PASS] 1. nearest of several kinds: radius, tie and missing kinds');
}

// 2. rules
{
  const who = occupation => ({ occupation, anchors: { home: { lat: 35, lon: 127 }, work: { lat: 35, lon: 127 } } });
  for (const o of ['공공행정 사무원', '공공행정 사무', '공공행정 관리자', '공공행정 전문가']) assert.equal(ruleOf(who(o))?.id, 'office', o);
  assert.equal(ruleOf(who(SENIOR_JOB))?.id, 'senior');
  // police and fire officers (data/bases has their stations), teachers and nurses (the job does not say public or private), everybody else
  for (const o of ['공공행정 서비스', '공공행정 단순노무', '교육 전문가', '보건복지 전문가', '관세행정 사무원', '119 구조대원', '농림어업 숙련 종사자', '무직', '']) assert.equal(ruleOf(who(o)), null, o);
  assert.equal(ruleOf({ occupation: SENIOR_JOB, anchors: { home: { lat: 35, lon: 127 } } }), null, 'no workplace to move');
  assert.equal(ruleOf({ ...who(SENIOR_JOB), anchors: { work: { civic: 'school' } } }), null, 'already moved');
  for (const r of RULES) { assert.ok(r.max > 0 && r.max <= 3000 && ['home', 'work'].includes(r.from)); for (const k of r.kinds) assert.ok(LABEL[k], k); }
  assert.ok(!RULES.some(r => r.kinds.some(k => ['police', 'fire', 'police_hq', 'hospital'].includes(k))), 'emergency kinds stay with data/bases');
  console.log('[PASS] 2. public administration clerks and senior public service get a rule, other jobs do not');
}

// 3. a real town, built the way npc.js builds it (work-day.js attachRoutine renames the senior jobs first)
const T = read('public/data/npc/templates.json'), jobs = read('public/data/npc/routines.json').jobs;
const citizens = read('public/data/npc/seoul-citizens.json').citizens.map(c => (jobs[c.uuid] ? { ...c, occupation: jobs[c.uuid] } : c));
const places = regionPlaces(atlas.places.map(([name, , kind, lat, lon]) => ({ name, kind, lat, lon })));
const town = (sido, sigungu) => { const r = atlas.regions.find(q => q[0] === sido && q[1] === sigungu); return regionPool(citizens, { sido, sigungu, lat: r[2], lon: r[3] }, places, T, hashString, () => []); };
{
  const pool = town('전남', '목포시'), todo = plan(pool, xz), before = new Map(pool.map(n => [n.uuid, { ...n.anchors.work }]));
  assert.ok(todo.length >= 3 && todo.length <= 12, `a handful of lookups per town (${todo.length})`);
  const moved = await upgrade(pool, O);
  assert.ok(moved >= 3 && moved <= todo.length);
  const clerk = pool.find(n => n.occupation === '공공행정 사무원'), w = clerk.anchors.work;
  assert.equal(w.civic, 'gu_office'); assert.equal(w.est, true); assert.equal(w.label, '목포시 청사 근무지');
  // Mokpo City Hall stands at about 34.8118 N, 126.3922 E
  const [cx, cz] = xz(34.8118, 126.3922), [wx, wz] = xz(w.lat, w.lon);
  assert.ok(Math.hypot(wx - cx, wz - cz) < 500, 'the clerk works at the city hall point');
  let seniors = 0;
  for (const n of pool) {
    const a = n.anchors.work, b = before.get(n.uuid);
    if (!a.civic) { assert.deepEqual(a, b, 'everybody else keeps the workplace'); continue; }
    const r = RULES.find(q => q.kinds.includes(a.civic)), from = r.from === 'work' ? b : n.anchors.home, [fx, fz] = xz(from.lat, from.lon), [ax, az] = xz(a.lat, a.lon);
    assert.ok(Math.hypot(ax - fx, az - fz) <= r.max + 1, 'within the radius of the rule');
    assert.ok(a.est === true && a.label.startsWith('목포시 ') && !a.label.includes('{0}'));
    if (n.occupation === SENIOR_JOB) { seniors++; assert.ok(['school', 'library', 'health_center'].includes(a.civic)); }
  }
  assert.ok(seniors >= 2);
  assert.equal(plan(pool, xz).length, todo.length - moved, 'a moved citizen is not asked about again');
  console.log(`[PASS] 3. Mokpo: ${moved} of ${todo.length} public workers moved to real points (city hall clerk, ${seniors} senior helpers), all marked estimated`);
}

// 4. fallback
{
  const pool = town('경남', '진주시'), was = JSON.stringify(pool.map(n => n.anchors));
  assert.equal(await upgrade(pool, O, () => Promise.resolve(null)), 0);
  assert.equal(await upgrade(pool, O, () => Promise.reject(Error('offline'))), 0);
  assert.equal(await upgrade(pool, null), 0);
  assert.equal(JSON.stringify(pool.map(n => n.anchors)), was, 'nothing found: every hashed workplace stays');
  assert.equal(settle(pool[0], { x: 0, z: 0, kind: 'cafe' }, ll), false);
  // a hamlet far from any point: the radius holds
  const far = [{ occupation: SENIOR_JOB, districtShort: '울릉군', anchors: { home: { lat: 37.24, lon: 131.87 }, work: { lat: 37.24, lon: 131.87, label: 'x' } } }];
  assert.equal(await upgrade(far, O), 0); assert.equal(far[0].anchors.work.label, 'x');
  console.log('[PASS] 4. no answer, a failed download or nothing in reach keeps the hashed workplace');
}

// 5. budget
{
  civic.setSource(disk); asked.length = 0;
  const pool = town('경북', '안동시'), todo = plan(pool, xz);
  const need = new Set(todo.flatMap(j => tilesAround(j.x, j.z, j.max)));
  await upgrade(pool, O);
  const got = asked.filter(f => f !== 'index.json').map(f => f.slice(2, -5));
  assert.equal(asked.filter(f => f === 'index.json').length, 1, 'the index once');
  assert.equal(new Set(got).size, got.length, 'no tile twice');
  for (const k of got) assert.ok(need.has(k), `tile ${k} is touched by a lookup circle`);
  assert.ok(got.length >= 1 && got.length <= 4, `a town needs ${got.length} tiles`);
  const n0 = asked.length; await upgrade(town('경북', '안동시'), O);
  assert.equal(asked.length, n0, 'the town again: answered from the cache');
  // one lookup in the middle of a tile touches that tile only, and the cache stays bounded on a long trip
  civic.setSource(disk); asked.length = 0;
  const [x, z] = [8000 + 16000 * 3, 8000 + 16000 * 12];
  await civic.nearestOfAny(['school', 'library'], x, z, 1500);
  assert.deepEqual(asked.filter(f => f !== 'index.json'), read('public/data/civic-kr/index.json').tiles[tileKey(x, z)] ? [`t_${tileKey(x, z)}.json`] : []);
  for (const [sido, sigungu] of atlas.regions.filter(r => r[0] !== '서울').filter((_, i) => i % 9 === 0)) await upgrade(town(sido, sigungu), O);
  assert.ok(civic.held().length <= 9, 'at most nine tiles stay decoded');
  console.log(`[PASS] 5. Andong asked for ${got.length} tile(s) of ${need.size} touched, nothing on the second visit, cache bounded`);
}

// 6. hook
{
  const seen = [];
  const rc = createRegionalCitizens({ hash: hashString, trait: () => [], T });
  rc.onPool = p => seen.push(p);
  const reg = { sido: '경남', sigungu: '진주시' }, regions = atlas.regions.map(([sido, sigungu, lat, lon]) => ({ sido, sigungu, lat, lon }));
  const a = rc.poolAt(reg, citizens, regions, []), b = rc.poolAt(reg, citizens, regions, []);
  assert.ok(a === b && seen.length === 1 && seen[0] === a.pool, 'once per pool, with the pool');
  assert.doesNotThrow(() => createRegionalCitizens({ hash: hashString, trait: () => [], T }).poolAt(reg, citizens, regions, []));
  const npc = fs.readFileSync('public/npc/npc.js', 'utf8');
  assert.ok(/import\('\.\/civic-work\.js'\)/.test(npc) && !/^import .*civic-work/m.test(npc) && /regCit\.onPool = civicWork;/.test(npc), 'npc.js loads it on demand');
  assert.ok(!/from '\.\.\/lib\/civic-kr\.js'/.test(fs.readFileSync('public/npc/civic-work.js', 'utf8')), 'the tile loader is fetched only when somebody has such a job');
  const en = read('public/i18n/en.json');
  for (const l of Object.values(LABEL)) assert.ok(en[l]?.includes('{0}'), `English for ${l}`);
  console.log('[PASS] 6. one callback per pool, lazy imports, English labels');
}
