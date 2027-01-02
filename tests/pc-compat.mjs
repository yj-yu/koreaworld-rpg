// This file is included by the existing CI sweep of tests/*.mjs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { encodeTexture, texturePack } from '../tools/pc/ue-textures.mjs';
import { NodeIO } from '@gltf-transform/core';
import { writeCurrents } from '../tools/pc/current.mjs';
import { surfaceAt, shoreChannels } from '../tools/pc/surface.mjs';
import { stageRules } from '../tools/pc/runtime.mjs';
import { checkShore, throwStone } from '../tools/pc/stone.mjs';
import { catalog, inspect, resolveAsset } from '../tools/pc/catalog.mjs';
import { authoredVariant, encodeMesh, toUE } from '../tools/pc/unreal.mjs';
import { toEditor, fromEditor } from '../tools/pc/layout.mjs';
import { webCandidate } from '../tools/pc/convert.mjs';
import { exportJourney, importJourney, snapshot, simulateDay } from '../tools/pc/bridge.mjs';
import { deflateRawSync } from 'node:zlib';
import { crc32, decode, encode } from '../public/journey/save-code.js';

// Each 150 m piece alone is too short to infer a current. Together the
// duplicate bank vertices form one reach. Only water UV1 may change.
{
  function channel(start, fall) {
    const n = 16, vertices = n*2, indices = (n-1)*6;
    const data = Buffer.alloc(16 + vertices*56 + indices*4);
    data.write('KWM1');
    [vertices, indices, 14].forEach((v,i) => data.writeUInt32LE(v, 4+4*i));
    let next = 16+vertices*56;
    for (let i = 0; i < n; i++) {
      const d = start + i*10;
      for (let j = 0; j < 2; j++) {
        const at = 16+(2*i+j)*56;
        data.writeFloatLE(-100*d, at);
        data.writeFloatLE(1000*j+10*d, at+4);
        data.writeFloatLE(3000-d*fall, at+8);
        data.writeFloatLE(.45, at+24);
      }
      if (i+1 < n) for (const k of [0,1,2,1,3,2]) {
        data.writeUInt32LE(i*2+k, next);
        next += 4;
      }
    }
    return data;
  }
  const a = channel(0, 1), b = channel(150, 1);
  const start = Buffer.from(a), end = Buffer.from(b);
  assert.deepEqual(writeCurrents([a]), []);
  assert.deepEqual(a, start);
  const [main] = writeCurrents([a,b]);
  assert.equal(main.moving, 62);
  assert.equal(main.seams, 2);
  const drift = (data,i) => [0,4].map(k => data.readFloatLE(16+56*i+32+k));
  assert.deepEqual(drift(a,30), drift(b,0));
  assert.deepEqual(drift(a,31), drift(b,1));
  for (const data of [a,b]) for (let i = 0; i < 32; i++) {
    const [x,z] = drift(data,i);
    assert.ok(z > .34 && x > 0 && x < .15);
  }
  writeCurrents([end,start]);
  assert.deepEqual([start,end],[a,b]);
  assert.throws(() => writeCurrents([a,b]), /occupied/);
  const upstream = channel(0,-1);
  writeCurrents([upstream,channel(150,-1)]);
  assert.ok(drift(upstream,15)[1] < 0);
  const pool = [channel(0,0),channel(150,0)];
  assert.deepEqual(writeCurrents(pool),[]);
  assert.deepEqual(drift(pool[0],15),[0,0]);
  const bad = channel(150,1);
  bad.writeFloatLE(6000,24);
  assert.throws(() => writeCurrents([channel(0,1),bad]), /seam/);
  assert.throws(() => writeCurrents([channel(0,1),bad],{streamed:true}), /seam/);
  const bank=channel(150,1),head=channel(0,1);
  bank.writeFloatLE(.12,16+24);
  assert.throws(() => writeCurrents([head,bank]), /seam/);
  const copy=Buffer.from(bank),startCopy=Buffer.from(head);
  writeCurrents([head,bank],{streamed:true});
  writeCurrents([copy,startCopy],{streamed:true});
  assert.deepEqual([head,bank],[startCopy,copy]);
  assert.deepEqual(drift(head,30),drift(bank,0));
  assert.equal(bank.readFloatLE(16+24),Math.fround(.12));
  console.log('[PASS] Connected, reversed, reordered and still water, including two tile seams');
}

const read = path => readFileSync(new URL('../' + path, import.meta.url));
// An optional pack may not exist on CI. Still catch a replaced base
// model before the next Blender export silently loses all of its tiers.
const variants = JSON.parse(read('tools/pc/variants.json'));
for (const [id, levels] of Object.entries(variants)) {
  const hash = createHash('sha256').update(read('public/' + id + '.glb')).digest('hex');
  for (const [tier, rule] of Object.entries(levels))
    assert.equal(rule.baseSha256, hash, 'Review ' + id + ' before upgrading ' + tier);
}

const input = JSON.parse(read('tools/pc/beon.json'));
const noon = snapshot(input);
assert.equal(noon.kst.hour, 12.5);
assert.ok(noon.citizens.length && noon.estimated);
assert.equal(new Set(noon.citizens.map(c => c.id)).size, noon.citizens.length);
const change = { week: 1, patch: { minWage: 12000 } };
const whatIf = snapshot({ ...input, timeline: [change] });
assert.equal(whatIf.economy.minWage, 12000);
assert.notEqual(whatIf.economy.meanWageMonth, noon.economy.meanWageMonth);
assert.deepEqual(snapshot(JSON.parse(JSON.stringify(input))), noon);
assert.throws(() => snapshot({ ...input, schema: 2 }), /schema/);
assert.throws(() => snapshot({ ...input, world: 'unknown' }), /world/);
assert.throws(() => snapshot({ ...input, timeline: [{ week: 1, patch: { minWage: NaN } }] }), /timeline/);
assert.throws(() => snapshot({ ...input, timeline: [null] }), /timeline/);
assert.throws(() => snapshot({ ...input, tile: [1000, 1000] }), /outside/);
const area = { anchor: [5000, 0, -8000], origin: JSON.parse(read('public/chunks/manifest.json')).origin };
const metadata = { ...area, world: input.world, schema: 1, tile: [5, -8] };
const weekday = simulateDay(input, metadata);
assert.equal(weekday.samples.length, 48);
assert.equal(weekday.sun.track.length, 48);
assert.ok(weekday.sun.track[0].sun.alt < 0 && weekday.sun.track[25].sun.alt > 25 &&
  weekday.sun.track[25].sun.alt < 32 && Math.abs(weekday.sun.track[25].sun.az - 180) < 4);
assert.ok(weekday.sun.track.every(({ moon, phase }) =>
  moon.az >= 0 && moon.az < 360 && Math.abs(moon.alt) <= 90 && phase >= 0 && phase <= 1));
assert.deepEqual(weekday.samples[25], noon);
assert.deepEqual(weekday.alternativeEconomy, whatIf.economy);
assert.ok(weekday.residents.length && weekday.residents.every(r => r.activity.length === 48 && r.activity.every(Boolean)));
const newYear = simulateDay(input, area, 17, 11500);
assert.equal(newYear.samples[0].kst.date, '2027-01-01');
assert.equal(newYear.samples[47].kst.hour, 23.5);
assert.equal(newYear.alternativeEconomy.minWage, 11500);
assert.deepEqual(newYear.residents.map(r => r.id), weekday.residents.map(r => r.id));
assert.throws(() => simulateDay(input, area, 0.25), /invalid/);
assert.throws(() => simulateDay({ ...input, utcMs: String(input.utcMs) }, area), /invalid utcMs/);
assert.throws(() => simulateDay({ ...input, tile: [11, -14] }, metadata), /tile/);
for (const patch of [
  { world: 'other' }, { schema: 2 }, { tile: [5, -7] }, { tile: ['5', -8] },
  { anchor: [5000, 0] }, { anchor: [5000, 0, -7000] },
  { origin: { ...area.origin, kx: 0 } }, { origin: { ...area.origin, kz: 1 } },
  { origin: { ...area.origin, lat: null } },
]) assert.throws(() => simulateDay(input, { ...metadata, ...patch }), /world|terrain/);

// Only the assumed wage should change, even when a later policy combines
// a wage and a tax change. Week zero precedes the experiment.
{
  const timeline = [
    { week: 0, patch: { minWage: 10500, baseRate: 4.25, vat: .12 } },
    { week: 1, patch: { smallBizSubsidy: 25000, minWage: 10990 } },
    { week: 1, patch: { basicPension: 360000 } },
    { week: 2, patch: { minWage: 11010, vat: .115 } },
    { week: 3, patch: { minWage: 11050 } },
  ];
  const custom = { ...input, timeline };
  const before = structuredClone(custom);
  const run = simulateDay(custom, area, 17, 12050);
  const replay = patchList => snapshot({ ...input, utcMs: run.samples[0].utcMs, timeline: patchList });
  assert.deepEqual(run.samples[0], replay(timeline));
  assert.equal(run.alternativeEconomy.rate, run.samples[0].economy.rate);
  assert.equal(run.alternativeEconomy.minWage, 12050);
  assert.deepEqual(run.alternativeEconomy, replay([
    timeline[0],
    { week: 1, patch: { smallBizSubsidy: 25000, minWage: 12050 } },
    timeline[2],
    { week: 2, patch: { vat: .115 } },
  ]).economy);
  assert.deepEqual(custom, before);
  assert.deepEqual(run.residents, newYear.residents);
  assert.deepEqual(run.sun, newYear.sun);
  const early = simulateDay({ ...input, utcMs: Date.parse(noon.bakedAt + 'T00:00:00+09:00'), timeline }, area);
  assert.deepEqual(early.alternativeEconomy, early.samples[0].economy);
}

// The browser records real switches and clears caps with null. Numeric
// switch values from older PC snapshots are accepted only as zero or one.
for (const patch of [{ autoRate: 5 }, { autoRate: null }, { baseRate: null }, { vat: false }, { unknown: 1 }]) {
  assert.throws(() => snapshot({ ...input, timeline: [{ week: 0, patch }] }), /timeline/);
}
const ratePath = autoRate => snapshot({ ...input, timeline: [
  { week: 0, patch: { autoRate, rentCapPct: 2, commRentCapPct: 1 } },
  { week: 1, patch: { rentCapPct: null, commRentCapPct: null } },
] }).economy;
assert.deepEqual(ratePath(true), ratePath(1));
assert.deepEqual(ratePath(false), ratePath(0));
assert.notEqual(ratePath(true).rate, ratePath(false).rate);

const stamps = {
  cities: { seoul: input.utcMs }, quiz: { river: 1 },
  tour: {
    active: { id: '광주', got: [2, 0], order: ['사직공원', '대인시장', '말바우시장'] },
    done: { 대구: input.utcMs },
  },
};
for (const compress of [true, false]) {
  // A newer client can add an SWJ1 field the current writer cannot emit.
  // Build that wire record independently so normalization cannot hide it.
  const next = {
    trips: { km: 42, n: 2, legs: ['서울', '대전'] },
    tour: { ...stamps.tour, mode: 'reverse', active: { ...stamps.tour.active, nextVisit: 3 } },
  };
  const bytes = Buffer.from(JSON.stringify(next));
  const body = compress ? deflateRawSync(bytes) : bytes;
  const code = 'SWJ1' + (compress ? 'z' : 'j') + '.' + body.toString('base64url') +
    '.' + crc32(bytes).toString(16).padStart(8, '0');
  const web = await decode(code);
  assert.deepEqual(web.data.tour, stamps.tour);
  assert.deepEqual(web.data.trips, { km: 42, n: 2, at: null });
  assert.deepEqual(web.dropped.sort(), ['tour.active.nextVisit', 'tour.mode', 'trips.legs']);
  await assert.rejects(importJourney(code), /unsupported journey fields.*trips\.legs/);
  const imported = await importJourney(await encode(stamps, { compress }));
  assert.deepEqual(imported.journey, stamps);
  const route = imported.journey.tour.active;
  await assert.rejects(exportJourney({
    ...imported, journey: { tour: { active: { ...route, future: true } } },
  }), /unsupported/);
  await assert.rejects(exportJourney({
    ...imported, journey: { tour: { active: { ...route, order: ['사직공원'] } } },
  }), /schema/);
  imported.journey.spots = { ui: input.utcMs };
  assert.deepEqual((await decode(await exportJourney(imported))).data, imported.journey);
  await assert.rejects(exportJourney({ ...imported, journey: { future: {} } }), /unsupported/);
  await assert.rejects(exportJourney({ ...imported, future: 1 }), /unsupported/);
  await assert.rejects(exportJourney({ ...imported, journey: { trips: { km: 2, n: 1, future: 1 } } }), /unsupported/);
}
await assert.rejects(importJourney('SWJ3j.e30.00000000'), /version/);

// The grade break is on the a-d diagonal. At a negative tile boundary
// the last point must remain valid. Outside the actual triangles stays dry.
const slope = { pos: [0,0,-10, 10,5,-10, 0,3,0, 10,0,0], idx: [0,2,3, 0,3,1] };
const at = surfaceAt(slope);
assert.equal(at(10, 0), 0);
assert.equal(at(5, -5), 0);
assert.equal(at(5, 0), 1.5);
assert.equal(at(10, -5), 2.5);
assert.equal(at(10.01, 0), null);
const lake = { pos: [0,1,-10, 10,1,-10, 5,1,-5], idx: [0,2,1] };
const projected = shoreChannels({ ...slope, lake });
assert.deepEqual([...projected.land], [1,1, -4,1, -2,0, -2,0]);
assert.deepEqual([...projected.stream], [1,1, -4,1, 1,1]);
assert.deepEqual(shoreChannels(slope), {});
assert.throws(() => surfaceAt({ pos: [0,0,0], idx: [0,1,2] }), /triangle/);

const profile = { place: 'seoul', origin: [318, 30, 410], direction: [0, 0, -1], spacing: 1, surface: Array(55).fill(30) };
const launch = throwStone(profile, 600, 999999, 4, 2);
assert.equal(launch.best, 12);
assert.equal(launch.throws, 3);
for (const [i, [t, x, y, z]] of launch.points.entries()) {
  if (!i) continue;
  const last = launch.points[i-1];
  assert.ok(t > last[0] && z < last[3] && z > 358 && x === 318 && y === 30);
}
for (const invalid of [[6001, 0, 1, 0], [-1, 0, 0, 0], [500, 1e6, 2, 0], [1, 0, 13, 0], [0, 0, 0, 1.1]])
  assert.throws(() => throwStone(profile, ...invalid), /invalid local throw/);

const bank = { ...profile, spacing: .25, surface: Array(209).fill(30), period: 1.2, limit: 6, maximum: 12 };
assert.deepEqual(throwStone(bank, 600, 999999, 4, 2), launch);
for (const patch of [
  { direction: [-1] }, { direction: [2, 0, -1] }, { direction: [0, 1, 0] },
  { origin: [318, null, 410] }, { spacing: 0 }, { surface: profile.surface.with(12, null) },
]) assert.throws(() => throwStone({ ...profile, ...patch }, 600, 999999, 4, 2), /profile/);
assert.throws(() => throwStone({ ...profile, surface: [30, 30] }, 600, 999999, 4, 2), /stream/);
for (const patch of [{ period: 0 }, { maximum: 1 }, { surface: bank.surface.slice(0, 65) }])
  assert.throws(() => checkShore({ ...bank, ...patch }, true), /profile/);

const rows = JSON.parse(read('public/chunks/bake_5_-8.json'));
const layout = toEditor(rows, 5, -8);
const back = instances => fromEditor(rows, 5, -8, { ...layout, instances });
assert.deepEqual(back(JSON.parse(JSON.stringify(layout.instances)).reverse()), rows);
const axes = toEditor([[4, 5020, 3, -7970, Math.PI / 2, .5, 2, 3]], 5, -8).instances[0];
assert.deepEqual(axes.location, [-3000, 2000, 300]);
assert.equal(axes.yaw, -90);
assert.deepEqual(axes.scale, [3, .5, 2]);
const [first, ...rest] = layout.instances;
const moved = back([{ ...first, location: [-2000, 1000, 350], scale: [2, 3, 4], yaw: 90 }, ...rest]);
assert.deepEqual(moved[0], [rows[0][0], 5010, 3.5, -7980, -Math.PI / 2, 3, 4, 2]);
assert.deepEqual(moved.slice(1), rows.slice(1));
for (const bad of [{ row: 1 }, { asset: 'missing' }, { location: [100, 0, 0] }, { yaw: Infinity },
  { scale: [-1, 1, 1] }, { pitch: 2 }]) assert.throws(() => back([{ ...first, ...bad }, ...rest]));
assert.throws(() => fromEditor(moved, 5, -8, layout), /stale/);
assert.throws(() => back(rest), /missing/);

const dir = mkdtempSync(join(tmpdir(), 'koop-pc-'));
try {
  // Execute only the shipped modules, from a path different from their
  // real path. An argv path comparison used to exit successfully with no data.
  stageRules(dir, { ...metadata, shore: bank });
  const alias = join(dir, '서울 #1');
  symlinkSync(join(dir, 'simulation'), alias, process.platform === 'win32' ? 'junction' : 'dir');
  try {
    const command = (name, args, data) => JSON.parse(execFileSync(process.execPath,
      [join(alias, 'tools/pc', name + '.mjs'), ...args], { cwd: dir, input: JSON.stringify(data) }));
    assert.deepEqual(command('bridge', ['snapshot'], input), noon);
    assert.deepEqual(command('day', ['17', '11500']), JSON.parse(JSON.stringify(newYear)));
    assert.deepEqual(command('throw', ['600', '999999', '4', '2']), launch);
  } finally {
    unlinkSync(alias);
  }
  const base = join(dir, 'public'), packs = join(dir, 'pc');
  const id = 'models/seoul-stream-path-light-illustrative-aperture-hood';
  const bytes = read('public/' + id + '.glb');
  const file = join(packs, 'detail', id + '.glb');
  mkdirSync(join(base, 'models'), { recursive: true });
  mkdirSync(join(packs, 'detail/models'), { recursive: true });
  writeFileSync(join(base, id + '.glb'), bytes);
  const load = file => readFileSync(join(dir, file.replace('out/', '')));
  const fallback = (await catalog(base, packs)).assets[id];
  assert.equal(resolveAsset(fallback, 'ultra', load).tier, 'base');
  const io = new NodeIO(), doc = await io.readBinary(bytes);
  const node = doc.getRoot().listScenes()[0].listChildren()[0];
  node.setTranslation([1, 0, 0]);
  writeFileSync(file, await io.writeBinary(doc));
  assert.match((await catalog(base, packs)).rejected[0].reason, /pivot/);
  writeFileSync(file, bytes);
  assert.equal((await catalog(base, packs, {})).rejected.length, 1);
  const good = await catalog(base, packs);
  assert.deepEqual(good.rejected, []);
  const asset = good.assets[id];
  assert.equal(resolveAsset(asset, 'ultra', load).tier, 'detail');
  assert.equal(resolveAsset(asset, 'base', load).tier, 'base');
  writeFileSync(file, 'broken');
  assert.equal(resolveAsset(asset, 'ultra', load).tier, 'base');
  assert.equal((await catalog(base, packs)).rejected.length, 1);
  assert.throws(() => resolveAsset(asset, 'detail', () => Buffer.from('bad')), /corrupt/);
  assert.deepEqual(load(asset.base.file), bytes);
  await assert.rejects(webCandidate(bytes), /vertex colours/);
  node.setTranslation([0, 0, 0]);
  const part = node.getMesh().listPrimitives()[0];
  const encoded = encodeMesh(node, part);
  assert.equal(encoded.toString('ascii', 0, 4), 'KWM1');
  const n = encoded.readUInt32LE(4);
  assert.equal(n, part.getAttribute('POSITION').getCount());
  assert.equal(encoded.length, 16 + n*56 + encoded.readUInt32LE(8)*4);
  const v = part.getAttribute('POSITION').getElement(0, []);
  assert.deepEqual([16, 20, 24].map(i => encoded.readFloatLE(i)), toUE(...v).map(Math.fround));
  assert.deepEqual(toUE(20, 3, 30), axes.location);
  node.setScale([-1, 1, 1]);
  const mirrored = encodeMesh(node, part), start = 16 + n*56;
  assert.equal(mirrored.readUInt32LE(start + 4), encoded.readUInt32LE(start + 8));
  node.setScale([1, 1, 1]);
  const rule = { baseSha256: asset.base.sha256, package: '/Game/KOOP/Art/Alley/SM_Light',
    credit: 'KO-OP', license: 'CC-BY-SA-4.0' };
  const custom = await authoredVariant(rule, 'ultra', bytes);
  assert.equal(custom.sourceHash, asset.base.sha256);
  assert.ok(Math.abs(custom.max[2] - 100 * asset.detail.bounds[4]) < .002 && custom.min[0] < custom.max[0]);
  for (const bad of [{ baseSha256: 'stale' }, { credit: '' }, { package: '/Game/KOOP/Art/../Oops' },
    { package: 'https://example.org/SM' }])
    await assert.rejects(authoredVariant({ ...rule, ...bad }, 'ultra', bytes), /invalid or stale/);
  await assert.rejects(authoredVariant(rule, 'base', bytes), /invalid or stale/);
  part.setAttribute('COLOR_0', null);
  const plain = await io.writeBinary(doc);
  const converted = await webCandidate(plain);
  assert.ok((await inspect(converted)).triangles > 0);
  assert.ok((await io.readBinary(converted)).getRoot().listMeshes()[0].listPrimitives()[0].getAttribute('COLOR_0'));
  // Deterministic, two pixels. Normal Y is inverted only for tangent data.
  const pixels = Buffer.from([26, 156, 244, 255, 65, 82, 233, 255]);
  const png = await sharp(pixels, { raw: { width: 2, height: 1, channels: 4 } }).png().toBuffer();
  const packed = await encodeTexture(png, 2, 33071, 33648);
  assert.equal(packed.toString('ascii', 0, 4), 'KWT1');
  assert.deepEqual([4, 8, 12, 16, 20].map(i => packed.readUInt32LE(i)), [2, 1, 2, 1, 2]);
  assert.deepEqual([...packed.subarray(24)], [244, 99, 26, 255, 233, 173, 65, 255]);
  await assert.rejects(encodeTexture(png, 3, 33071, 33648), /encoding/);
  const map = doc.createTexture().setMimeType('image/png').setImage(png);
  const material = doc.createMaterial().setBaseColorTexture(map).setMetallicRoughnessTexture(map)
    .setNormalTexture(map).setOcclusionTexture(map).setEmissiveTexture(map);
  const makeSurface = texturePack(dir);
  const primitive = doc.createPrimitive().setMaterial(material);
  await assert.rejects(makeSurface(primitive), /TEXCOORD/);
  const coord = doc.createAccessor().setType('VEC2').setArray(new Float32Array([0, 0, 0, 1, 1, 0]));
  primitive.setAttribute('TEXCOORD_0', coord).setAttribute('TEXCOORD_1', coord);
  const pbr = await makeSurface(primitive);
  assert.equal(pbr.maps.albedo.name, pbr.maps.glow.name);
  assert.equal(pbr.maps.ao.name, pbr.maps.orm.name);
  assert.equal(new Set(Object.values(pbr.maps).map(m => m.name)).size, 3);
  assert.deepEqual([...readFileSync(join(dir, 'Textures', pbr.maps.orm.name + '.kwt')).subarray(24, 28)], [244, 156, 26, 255]);
  material.getBaseColorTextureInfo().setTexCoord(1);
  assert.notEqual((await makeSurface(primitive)).surfaceKey, pbr.surfaceKey);
  material.getNormalTextureInfo().setTexCoord(1);
  await assert.rejects(makeSurface(primitive), /tangent normal/);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log('[PASS] PC asset fallback, PBR conversion,', rows.length, 'placements, KST replay, policy change and journey round-trip');
