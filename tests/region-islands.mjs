import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildKR, decodeKCap, regionPopulation } from '../public/npc/region-pop.js';

const units = [
  { short: '인천', name: '옹진군', lat: 37.4, lon: 126.6, area: 170 },
  { short: '전남광주', name: '신안군', lat: 34.8, lon: 126.1, area: 650 }
];

function model(islands, tiles = [-1, -1, 0, -1]) {
  return buildKR({ units }, { gus: [] }, { provinces: ['서울', '인천', '전남'] }, { tiles, islands });
}

const island = [-1, -1, '인천', '옹진군'];
const capacity = n => [n, 40, 20, 2, 1];
const opts = {
  count: 64, seed: 42, RW: 28,
  toLL: () => [37.95, 124.7],
  tile: key => key === '-1_-1' ? new Map([[1023, capacity(120)]]) : undefined
};

test('a remote signed tile supplies its district even when the county seat is out of range', () => {
  const p = regionPopulation(model([island]), 0, -1, opts);
  assert.equal(p.region.label, '인천 옹진군');
  assert.equal(p.region.real, true);
  assert.equal(p.region.near.length, 1);
  assert.equal(p.N, 64);
  assert.equal(Math.round(p.realPerAgent * p.N), 120);
  assert.equal(p.region.unitOf[14 * 28 + 13], 0);
  assert.equal(p.region.unitOf[14 * 28 + 14], -1);
});

test('unmapped, unloaded, excluded or tiny remote settlements do not invent residents', () => {
  for (const kr of [model(), model([]), model([island], []), model([[-1, -1, '인천', '미상']])]) {
    assert.equal(regionPopulation(kr, 0, -1, opts), null);
  }
  for (const change of [
    { tile: () => undefined }, { skip: () => true },
    { tile: () => new Map([[1023, capacity(50)]]) }
  ]) assert.equal(regionPopulation(model([island]), 0, -1, { ...opts, ...change }), null);
});

test('neighbouring tiles use their own districts and weight the label by local residents', () => {
  const kr = model([island, [0, -1, '전남광주', '신안군']]);
  const p = regionPopulation(kr, 0, -1, {
    ...opts, tile: k => k === '0_-1' ? new Map([[992, capacity(320)]]) : opts.tile(k)
  });
  assert.equal(p.region.label, '전남 신안군');
  assert.equal(p.region.unitOf[14 * 28 + 13], 0);
  assert.equal(p.region.unitOf[14 * 28 + 14], 1);
  assert.equal(Math.round(p.realPerAgent * p.N), 440);
});

test('nearby centres preserve the ordinary model and a single tile is read once per window', () => {
  let reads = 0;
  const local = { ...opts, toLL: () => [37.4, 126.6], tile: k => { reads++; return opts.tile(k); } };
  const p = regionPopulation(model([island]), -14, -14, local);
  assert.equal(reads, 1);
  assert.deepEqual(p, regionPopulation(model(), -14, -14, local));
});

test('truncated capacity is discarded before reading any partial rows', () => {
  const bytes = new ArrayBuffer(24), view = new DataView(bytes);
  view.setUint32(0, 0x5041434b, true);
  view.setUint16(4, 2, true);
  assert.equal(decodeKCap(bytes).size, 0);
});
