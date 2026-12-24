// Boot preload links (scripts/vite-boot-preload.mjs) must use the same URL as the app's fetch, or the browser downloads the file twice
// and warns "preloaded but not used". The shader file carries a version query in src/seoul-boot.js.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bootPreloadLinks, shaderQuery } from '../scripts/vite-boot-preload.mjs';

const boot = fs.readFileSync('src/seoul-boot.js', 'utf8');
const q = shaderQuery(boot);
assert.match(q, /^\?paint=\d+$/, 'the shader version query is read from src/seoul-boot.js');
assert.equal(shaderQuery("getJ(assetUrl('data/streamer-shaders.json') + '?paint=7')"), '?paint=7');
const links = bootPreloadLinks('', null);
assert.ok(links.includes('./data/streamer-shaders.json' + q), 'the shader preload carries the same query as the fetch');
assert.ok(!links.some(h => /streamer-shaders\.json$/.test(h)), 'no shader preload without the query');
assert.ok(links.includes('./' + fs.readFileSync('src/districts.js', 'utf8').match(/PROD \? '([^']+)'/)[1]), 'the landmark table preload is the file the built app asks for');
console.log('[PASS] boot preload: shader link', './data/streamer-shaders.json' + q);
