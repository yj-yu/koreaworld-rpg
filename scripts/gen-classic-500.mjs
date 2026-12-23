// Rebuild the two wings from source. With no flag, report changes only.
import assert from 'node:assert/strict';
import { classic500, classicSite } from './lib/classic-500.mjs';
import { installHighrise } from './lib/highrise-site.mjs';

const {asset,coll,far,walls}=await classic500();
assert.ok(asset.tris<=4882 && asset.buffer.length<=210000,
  'Classic 500 budget '+asset.tris+' triangles, '+asset.buffer.length+' bytes');
installHighrise(classicSite,asset,coll,far,walls);
