import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeVillages, encodeVillages } from '../public/countryside/village-format.js';
import { createTowns } from '../scripts/lib/country/towns.mjs';
import { boundaryTowns } from '../scripts/lib/country/town-boundaries.mjs';
import { membership } from '../scripts/lib/country/village-membership.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';

const root = new URL('../public/data/country/', import.meta.url);
const { towns } = JSON.parse(readFileSync(new URL('index.json', root)));
const locate = boundaryTowns();
const nearest = createTowns();

// Packed quarter-metre centres and original town names from 391150709b.
// Keep this test runnable in a shallow checkout with no Git history.
const corrections = [
  ['1_-5', 26094.75, -68104, '강원|철원군|동송읍', '경기|포천시|관인면'],
  ['1_-5', 23797.5, -66356.75, '경기|포천시|관인면', '강원|철원군|동송읍'],
  ['4_2', 67458, 40644.75, '경기|여주시|점동면', '충북|충주시|앙성면'],
  ['0_4', 12469.5, 66495.5, '경기|평택시|신평동', '충남|천안시 서북구|성환읍'],
  ['0_5', 14288.5, 94837.75, '충남|천안시 동남구|풍세면', '세종|세종시|소정면'],
  ['4_6', 79356.5, 101169, '충북|괴산군|청천면', '경북|상주시|화북면'],
  ['2_7', 35858.75, 119045.75, '세종|세종시|부강면', '대전|유성구|구즉동'],
  ['0_9', 3431.5, 157557, '충남|논산시|강경읍', '전북|익산시|망성면'],
  ['8_9', 135481.25, 149281, '경북|구미시|산동읍', '대구|군위군|소보면'],
  ['4_11', 78699.75, 184608, '전북|무주군|무풍면', '경남|거창군|고제면'],
  ['11_12', 188424.25, 206859, '경북|경주시|내남면', '울산|울주군|두서면'],
  ['-1_14', -7073.25, 236825.5, '전북|순창군|복흥면', '전남|장성군|북하면'],
  ['12_15', 201625.5, 242055, '울산|울주군|서생면', '부산|기장군|장안읍'],
  ['-2_16', -20530.5, 256867, '전남|장성군|황룡면', '광주|광산구|임곡동'],
  ['7_-7', 127041.5, -99794, '강원|고성군|거진읍', '강원|고성군|현내면']
];

function replay(join, [tile, x, z, before, polygon], expected) {
  const [gx, gz] = tile.split('_').map(Number);
  const bytes = readFileSync(new URL('v_' + tile + '.bin', root));
  const hits = decodeVillages(gx, gz, bytes).filter(v => v.x === x && v.z === z);
  const label = tile + ' (' + x + ', ' + z + ')';
  assert.equal(hits.length, 1, label);
  const [village] = hits;
  assert.equal(nearest.at(x, z), before, label);
  assert.equal(locate(x, z), polygon, label);
  assert.equal(towns[village.town], expected, label);
  const oldId = towns.indexOf(before);
  assert.ok(oldId >= 0, label);
  const original = encodeVillages(gx, gz, [{ ...village, town: oldId }]);
  const corrected = join.tile(gx, gz, original);
  assert.deepEqual(decodeVillages(gx, gz, corrected), [village], label);
}

test('real settlement corrections work in both directions across province lines', () => {
  const join = membership(towns, locate);
  for (const row of corrections) replay(join, row, row[4]);
  assert.equal(join.stats.corrected, corrections.length);
  assert.equal(join.stats.provinceChanged, 14);
  assert.equal(join.stats.countyChanged, 14);
});

test('coastal gaps and an unregistered Incheon district retain the original reference', () => {
  const join = membership(towns, locate);
  const unresolved = [
    ['21_0', 345441.25, 2826, '경북|울릉군|북면', null],
    ['-3_2', -40576.5, 34243.5, '인천|옹진군|영흥면', null],
    ['-2_-1', -27654.25, -7136.75, '인천|서구|불로대곡동', '인천|검단구|불로대곡동']
  ];
  for (const row of unresolved) replay(join, row, row[3]);
  assert.equal(join.stats.outside, 2);
  assert.equal(join.stats.absent, 1);
  assert.equal(join.stats.corrected, 0);
});

test('a shared SGIS vertex resolves only after stepping to either side', () => {
  const [x, z] = xz(127.187896, 38.18825);
  assert.equal(locate(x, z), null);
  assert.equal(locate(x, z - 20), '강원|철원군|철원읍');
  assert.equal(locate(x, z + 20), '경기|포천시|관인면');
});
