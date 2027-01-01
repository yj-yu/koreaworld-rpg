// Safari gets ordinary draws instead of draws chosen by the card, and few shaders at a time (src/webgpu/webkit.js). No browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { atOnce, cardCulls, isWebKit } from '../src/webgpu/webkit.js';

const kit = 'AppleWebKit/605.1.15 (KHTML, like Gecko)', blink = 'AppleWebKit/537.36 (KHTML, like Gecko)';
const webkit = [`Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) ${kit} Version/26.1 Mobile/15E148 Safari/604.1`,
  `Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) ${kit} CriOS/142.0.0.0 Mobile/15E148 Safari/604.1`,
  `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${kit} Version/26.1 Safari/605.1.15`];
const others = [`Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${blink} Chrome/142.0.0.0 Safari/537.36`,
  `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${blink} Chrome/142.0.0.0 Safari/537.36 Edg/142.0.0.0`,
  `Mozilla/5.0 (Linux; Android 15; SM-S921N) ${blink} Chrome/142.0.0.0 Mobile Safari/537.36`,
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:145.0) Gecko/20100101 Firefox/145.0', ''];
for (const ua of webkit) { assert.ok(isWebKit(ua), ua); assert.equal(cardCulls(ua, null), false); assert.equal(cardCulls(ua, '1'), true); assert.equal(atOnce(ua), 2); }
for (const ua of others) { assert.ok(!isWebKit(ua), ua); assert.equal(cardCulls(ua, null), true); assert.equal(cardCulls(ua, '0'), false); assert.equal(atOnce(ua), Infinity); }

// Without the store the pipelines still have to be built beside the picture, or every new object stops the page.
const pool = readFileSync('src/webgpu/cull/pool.js', 'utf8');
assert.ok(pool.indexOf('asyncPipelines(renderer, scene);') < pool.indexOf('if (!cull) return null;'));
console.log('webgpu webkit: ok');
