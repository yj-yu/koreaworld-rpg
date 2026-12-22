// Run with --check to compare the shipped asset or --write to publish it.
import assert from 'node:assert/strict';
import { lotteStarCity, store } from './lib/lotte-star-city.mjs';
import { installHighrise } from './lib/highrise-site.mjs';

const {asset,coll,far,walls}=await lotteStarCity();
assert.ok(asset.tris<=9800 && asset.buffer.length<=330000,
  'Star City budget '+asset.tris+' triangles, '+asset.buffer.length+' bytes');
installHighrise(store,asset,coll,far,walls);
