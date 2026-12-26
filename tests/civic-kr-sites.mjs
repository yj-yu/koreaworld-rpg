// Nameless nationwide points as forecourt candidates of public/props/civic-sites.js (the est list of placeSites, fed by
// public/lib/civic-kr.js sitesOfChunk from public/data/civic-kr):
//  1. a community centre point in a building gives that building flagpoles and the stone sign 행정복지센터, a hospital point 병원
//  2. a real name on the same building wins: the sign follows the name, and the building is dressed once
//  3. without an est list the result is what it was before
// Run: node tests/civic-kr-sites.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as sp from '../src/street-props.js';
import { make, WORDS } from '../public/props/civic-sites.js';
import { siteRows, decodeTile, SITE_WORD } from '../public/lib/civic-kr-core.js';

const CS = make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, isBldg: sp.isBldg, mergeParts: sp.mergeParts, run: sp.run, warm: sp.warm });
// a 30 x 14 m block 12 m high with a street 12 m south of it (z from 26 to 34)
const block = (x0, z0) => ({ pts: [x0, z0, x0 + 30, z0, x0 + 30, z0 + 14, x0, z0 + 14], x0, z0, x1: x0 + 30, z1: z0 + 14, top: 12, k: 7 });
const rd = (x, z, pad = 0) => z > 26 - pad && z < 34 + pad, H = () => 0;
const place = (coll, o) => CS.placeSites({ coll, rd, H, ...o });
const words = items => items.filter(i => i.t === 1).map(i => WORDS[i.g]);

const tile = decodeTile('0_0', { hospital: [115, 7], dong_office: [15, 7] }), est = siteRows(tile, 0, 0);
assert.deepEqual(est, [[15, 7, 1, SITE_WORD.dong_office[1]], [115, 7, 0, SITE_WORD.hospital[1]]]);

const a = block(0, 0), b = block(100, 0), both = place([a, b], { est });
assert.deepEqual(words(both).sort(), ['병원', '행정복지센터'].sort());
assert.ok(both.filter(i => i.t === 0).length >= 12, 'poles, sign and paving are placed');
console.log(`[PASS] a community centre point and a hospital point dress their buildings (${both.length} boxes and letters)`);

const named = place([a, b], { est, signs: [[15, 7, 0, 3, '가좌동 주민센터']] });
assert.deepEqual(words(named).sort(), ['병원', '주민센터'].sort(), 'the real name wins over the estimated word');
assert.equal(words(named).length, 2, 'one sign a building');
console.log('[PASS] a named sign on the same building wins and the building is dressed once');

assert.deepEqual(place([a, b], {}), []);
assert.deepEqual(place([a, b], { signs: [[15, 7, 0, 3, '가좌동 주민센터']] }), place([a, b], { signs: [[15, 7, 0, 3, '가좌동 주민센터']], est: [] }));
console.log('[PASS] no est list: unchanged');
