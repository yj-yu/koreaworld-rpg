// Run from the repository root with --write or --check.
// Source notes and which dimensions are estimates are in contributions/assets.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { sites, installTower } from './lib/teheran-sites.mjs';
import { gsTower } from './lib/yeoksam-tower.mjs';
import { dbTower } from './lib/daechi-tower.mjs';
import { siTower } from './lib/si-tower.mjs';
import { ajuTower } from './lib/aju-tower.mjs';

const builders={
  'gs-tower':gsTower,
  'db-financial-center':dbTower,
  'seoul-international-tower':siTower,
  'aju-building':ajuTower,
};

for (const site of sites) {
  const build=builders[site.id];
  const {asset,coll,far}=await build(site);
  // Quantized GLB for the contributor viewer and the game's normal HTTP transfer.
  assert.ok(asset.tris<16000 && asset.buffer.length<512*1024);
  assert.ok(gzipSync(asset.buffer).length<215*1024);
  installTower(site,asset,coll,far);
}
